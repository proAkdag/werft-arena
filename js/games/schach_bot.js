/* ════════════ SCHACH · DER BOT RECHNET (22.12.2026) ════════════
   Fünf Gegner auf einer echten Leiter. Bis v16.98 zogen Pieps bis Robo ohne Blick auf die Antwort und setzten nie matt
   (Bot gegen Bot rund 90 % ohne Matt). Hier: Alpha-Beta mit Schlagsuche auf einem Zahlenbrett. Schwächere Bots
   sehen weniger weit (tiefe), schätzen ungenau (streu, in Hundertstel Bauern) und übersehen öfter die Antwort (patzer).
   schachBot(t) rufen solo.js (botTick) und paare.js (paarBotTick). */
const SCH_STUFEN={
  1:{tiefe:1,streu:170,patzer:0,blind:.8},             // Pieps: zieht oft einfach irgendwas (blind), nimmt mit, was dasteht
  2:{tiefe:2,streu:120,patzer:.5,blind:.2},            // Kuno: bedächtig, schützt meist seine Figuren
  3:{tiefe:2,streu:130,patzer:.6,blind:.3,forsch:25}, // Flinka: schnell, schlägt und droht gern, übersieht mehr
  4:{tiefe:2,streu:80,patzer:.27,blind:.03},           // Robo: rechnet meist sauber
  5:{tiefe:3,streu:60,patzer:.22,blind:0}};            // Omega: rechnet am weitesten
const SCH_KNOTEN=9000,SCH_KOENIG=100000,SCH_MATT=30000;
const SCH_FW=[0,100,320,330,500,900,0];                // Bauer, Springer, Läufer, Turm, Dame, König
const SCH_NR={p:1,n:2,b:3,r:4,q:5,k:6};
const SCH_ZIEL=(()=>{                                  // je Figurenart und Feld die erreichbaren Felder, für Linien in Laufrichtung
  const Z=[[],[],[],[],[],[],[]],lin=(D,f,weit)=>{const o=[];for(const [dr,dc] of D){const s=[];let r=(f>>3)+dr,c=(f&7)+dc,n=0;
    while(r>=0&&r<8&&c>=0&&c<8&&n++<weit){s.push(r*8+c);r+=dr;c+=dc;}if(s.length)o.push(s);}return o;};
  const T=[[-1,0],[1,0],[0,-1],[0,1]],L=[[-1,-1],[-1,1],[1,-1],[1,1]];
  for(let f=0;f<64;f++){Z[2].push(lin(SCH_NJ,f,1));Z[3].push(lin(L,f,8));Z[4].push(lin(T,f,8));Z[5].push(lin(T.concat(L),f,8));Z[6].push(lin(SCH_KJ,f,1));}
  return Z;})();
const SCH_ORT=(()=>{                                   // Wert des Feldes, aus Sicht von Weiß: Mitte, Entwicklung, Bauern nach vorn
  const O=[[],[],[],[],[],[],[]];
  for(let f=0;f<64;f++){const r=f>>3,c=f&7,mitte=3.5-Math.max(Math.abs(r-3.5),Math.abs(c-3.5)),vor=6-r;
    O[1].push(vor*vor*2+(c>1&&c<6?vor*4:0));O[2].push(mitte*13-24-(r===7?8:0));O[3].push(mitte*7-10-(r===7?10:0));
    O[4].push(r===1?18:(r===7&&(c===3||c===4)?6:0));O[5].push(mitte*3);O[6].push(r===7?(c===6||c===2||c===1?26:c===7||c===0?14:0):-22*(7-r>2?2:1));}
  return O;})();
function schZahlen(bd){const a=new Int8Array(64);for(let i=0;i<64;i++){const p=bd[i];if(p!=='.')a[i]=schIsW(p)?SCH_NR[p.toLowerCase()]:-SCH_NR[p];}return a;}
const schSuche={
  a:null,n:0,stark:0,
  // Stellungswert aus Sicht der Seite s (1 Weiß, -1 Schwarz)
  wert(s){
    const a=this.a;let v=0,mw=0,ms=0,kw=0,kb=0;
    for(let f=0;f<64;f++){const p=a[f];if(!p)continue;
      if(p>0){if(p===6)kw=f;else mw+=SCH_FW[p];if(p!==6)v+=SCH_FW[p]+SCH_ORT[p][f];}
      else{if(p===-6)kb=f;else ms+=SCH_FW[-p];if(p!==-6)v-=SCH_FW[-p]+SCH_ORT[-p][f^56];}}
    const rand=f=>Math.max(Math.abs((f>>3)-3.5),Math.abs((f&7)-3.5));
    const nah=7-Math.max(Math.abs((kw>>3)-(kb>>3)),Math.abs((kw&7)-(kb&7)));
    if(ms<900&&mw>ms+300)v+=rand(kb)*22+nah*9;         // Endspiel: den König an den Rand treiben, den eigenen heranführen
    else if(mw<900&&ms>mw+300)v-=rand(kw)*22+nah*9;
    else{if(ms>1300)v+=SCH_ORT[6][kw];if(mw>1300)v-=SCH_ORT[6][kb^56];}
    return s*v;},
  zuege(s,nurSchlag){                                  // Pseudozüge als Zahl: Ordnung<<12 | von<<6 | nach
    const a=this.a,o=[];
    for(let f=0;f<64;f++){const q=a[f]*s;if(q<=0)continue;
      if(q===1){const d=-8*s,r=f>>3,c=f&7,t=f+d;
        if(t<0||t>63)continue;
        const um=(t>>3)===(s>0?0:7);
        if(!a[t]&&(!nurSchlag||um)){o.push((um?900:0)<<12|f<<6|t);if(!nurSchlag&&r===(s>0?6:1)&&!a[t+d])o.push(f<<6|(t+d));}
        if(c>0&&a[t-1]*s<0)o.push((SCH_FW[-a[t-1]*s]+(um?900:0)+(a[t-1]*s===-6?20000:0)+90)<<12|f<<6|(t-1));
        if(c<7&&a[t+1]*s<0)o.push((SCH_FW[-a[t+1]*s]+(um?900:0)+(a[t+1]*s===-6?20000:0)+90)<<12|f<<6|(t+1));
      }else for(const L of SCH_ZIEL[q][f])for(const t of L){const z=a[t]*s;
        if(z>0)break;
        if(z<0){o.push((z===-6?20000:SCH_FW[-z]+Math.max(1,95-q*15))<<12|f<<6|t);break;}
        if(!nurSchlag)o.push(f<<6|t);}}
    return o.sort((x,y)=>y-x);},
  ruhe(s,al,be,h){
    this.n++;let v=this.wert(s);if(v>=be||h<=0)return v;if(v>al)al=v;
    const a=this.a;
    for(const m of this.zuege(s,true)){const f=m>>6&63,t=m&63,p=a[f],z=a[t];
      if(z===6||z===-6)return SCH_KOENIG;
      a[f]=0;a[t]=(p===1&&t<8)?5:(p===-1&&t>55)?-5:p;const w=-this.ruhe(-s,-be,-al,h-1);a[f]=p;a[t]=z;
      if(w>v){v=w;if(w>al)al=w;if(al>=be)break;}}
    return v;},
  bedroht(s){                                          // Steht der König der Seite s im Schach?
    const a=this.a,k=a.indexOf(6*s);
    for(let q=2;q<7;q++)for(const L of SCH_ZIEL[q][k])for(const t of L){if(a[t]){if(a[t]===-q*s)return true;break;}}
    const r=(k>>3)-s,c=k&7;return r>=0&&r<8&&((c>0&&a[r*8+c-1]===-s)||(c<7&&a[r*8+c+1]===-s));},
  such(s,d,al,be,ab){                                  // ab: Halbzüge seit der Wurzel (ein früheres Matt ist besser)
    if(d<=0||this.n>SCH_KNOTEN)return this.ruhe(s,al,be,5);
    this.n++;const a=this.a;let v=-SCH_KOENIG*2;
    for(const m of this.zuege(s,false)){const f=m>>6&63,t=m&63,p=a[f],z=a[t];
      if(z===6||z===-6)return SCH_KOENIG;
      a[f]=0;a[t]=(p===1&&t<8)?5:(p===-1&&t>55)?-5:p;const w=-this.such(-s,d-1,-be,-al,ab+1);a[f]=p;a[t]=z;
      if(w>v){v=w;if(w>al)al=w;if(al>=be)break;}}
    if(v<=-SCH_KOENIG)return this.bedroht(s)?-SCH_MATT+ab:0;   // jeder Zug verliert den König: Matt oder Patt
    return v;},
  /* Wahl an der Wurzel: Züge und Folgestellungen kommen aus den echten Regeln (schGen, schApply). */
  wahl(st,stufe,zufall){
    let S=SCH_STUFEN[stufe]||SCH_STUFEN[2];
    if(stufe>1&&!(st.w?/[qrbnp]/:/[QRBNP]/).test(st.bd))S={tiefe:4,streu:2,patzer:0,blind:0};   // nur noch der König gegenüber: zu Ende bringen statt kreisen
    const R=zufall||Math.random,s=st.w?1:-1,Z=schGen(st);
    if(Z.length<2)return Z[0]||null;
    if(R()<S.blind)return Z[Math.floor(R()*Z.length)];
    const K=Z.map(z=>{const n=schApply(st,z);this.a=schZahlen(n.bd);this.n=0;return {z,a:this.a,h:schHash(n),ende:schEnd(n),v:-this.ruhe(-s,-1e6,1e6,2)};});
    for(const k of K)if(k.ende)k.v=k.ende.endsWith('#')?SCH_MATT:0;
    const jetzt=(this.a=schZahlen(st.bd),this.wert(s)),patzer=R()<S.patzer;
    if(S.tiefe>1&&!patzer)for(let d=1,n=0;d<S.tiefe&&n<SCH_KNOTEN*1.6;d++){   // Tiefe für Tiefe, damit die besten Züge zuerst kommen
      K.sort((x,y)=>y.v-x.v);let best=-1e6;n=0;const neu=[];
      for(const k of K){if(k.ende){neu.push(k.v);if(k.v>best)best=k.v;continue;}
        if(n>SCH_KNOTEN*3){neu.push(Math.min(k.v,best-1));continue;}
        this.a=k.a;this.n=0;const v=-this.such(-s,d,-1e6,-(best-S.streu*3-1),1);n+=this.n;neu.push(v);if(v>best)best=v;}
      K.forEach((k,i)=>k.v=neu[i]);if(best>SCH_MATT-50)break;
    }else if(S.tiefe===1||patzer)for(const k of K)if(!k.ende){this.a=k.a;k.v=this.wert(s);}   // sieht die Antwort nicht
    let best=null,bv=-1e9;
    for(const k of K){
      let v=k.v;
      if(Math.abs(v)<SCH_MATT-50)v+=(R()+R()-1)*S.streu*(patzer?2.5:1);
      if(S.forsch&&(st.bd[k.z.t]!=='.'||schAtt(schApply(st,k.z).bd,schKing(st.bd,!st.w),st.w)))v+=S.forsch;
      if(jetzt>150){const w=st.hist.filter(h=>h===k.h).length;if(w)v-=120*w;}   // wer vorn liegt, wiederholt nicht
      if(v>bv){bv=v;best=k.z;}}
    return best;}
};
function schachBot(t){
  const m=botMerk,g=gSchach,hg=myG&&myG.id==='schach'?myG:null;   // Wahrheit des Leiters = eigener Zustand des Kindes
  if(!hg)return;
  if(m.schGen!==hg.gen){                               // neue Partie: gen übernehmen, noch nicht bereit
    m.schGen=hg.gen;m.schDenk=0;m.schSeq=0;m.schRdy=0;
    botUp({id:'schach',gen:hg.gen,rdy:0,mode:null,st:null});return;}
  if(hg.mode!=null&&m.schRdy!==hg.gen){m.schRdy=hg.gen;botUp({id:'schach',gen:hg.gen,rdy:hg.gen,mode:null,st:null});return;}
  const st=g.st;
  if(!st||st.res||g.ph!=='play'||st.w!==(g.whiteJid==='bot')||st.seq===m.schSeq)return;
  if(!m.schDenk){                                      // mit knapper Uhr zieht der Bot schneller
    const rest=g.mode>0?(st.w?st.cw:st.cb):1e9;m.schDenk=t+Math.min(botRnd(...botP().denkMs),rest/25);return;}
  if(t<m.schDenk)return;
  m.schDenk=0;
  const zug=schSuche.wahl(st,soloStufe);if(!zug)return;
  const nst=schZug(st,zug,g.mode>0?Math.max(0,now()-st.t):0);
  m.schSeq=nst.seq;
  botUp({id:'schach',gen:hg.gen,rdy:hg.gen,mode:null,st:nst});
}
