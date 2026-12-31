/* ════════════ SPIEL · SCHLANGEN-ARENA (2–8 · braucht Blitz) ══════════════════
   v16.16 (Zero 13.12.: „arbeite durch“, PLAN_ARENA_V16 Teil 3, Echtzeit-Gruppe).
   Raster 32×24, der Host rechnet alle 110 ms einen Schritt (snSchritt, rein und
   testbar), alle anderen schicken nur ihre Richtung ({t:'sd',d}). Zustand an
   alle ({t:'ss'}). Niemand scheidet aus: wer verunglückt, zerfällt zu Futter
   und kommt nach 3 s mit einer kleinen Schlange zurück. Gezählt werden
   gefressene Äpfel in 90 s.
   Nachtauftrag 22.12.: Tipps kommen in eine Reihe (snTipp/snZug), damit zwei schnelle Abbiegungen beide gelten; vor einem
   Hindernis hält die Schlange einen Schritt an (st.gn), nach der Rückkehr steht sie kurz (st.steh). Zerfallen gibt nur die
   angefressenen Glieder frei. Über das Netz reist nichts Neues: alte und neue Geräte spielen zusammen. */
// v16.61: Joypad über einen Alias, damit Suiten diese Datei auch ohne js/fx/joypad.js laden (stille Attrappe)
const snJp=typeof Joypad!=='undefined'?Joypad:{an:()=>false,ein(){},aus(){},stick:()=>({reset(){}}),kreuz:()=>({}),wischen(){},beiWechsel(){}};
const SN_C=32,SN_R=24,SN_TAKT=110,SN_ZEIT=90000,SN_ZURUECK=3000,SN_FUTTER=5,SN_START=3,SN_STEH=6,SN_REIHE=3;
const SN_DIR=[[0,-1],[1,0],[0,1],[-1,0]];
const SN_PUNKT=[.1,7.5],SN_STREIF=[7,8],SN_TORSTRICH=[6,5],SN_OHNE=[];   // Strichmuster, einmal angelegt
const snX=i=>(i%SN_C+.5)*15,snY=i=>(Math.floor(i/SN_C)+.5)*15;           // Feldmitte im Bild
const snNah=(a,b)=>Math.abs(a%SN_C-b%SN_C)+Math.abs(Math.floor(a/SN_C)-Math.floor(b/SN_C))===1;
/* v16.62 ARENEN (Auftrag Orchestrator, Liste S11 Codex P2: „Schlange mit Portalen und Engstellen“). Muster Panzer-Arenen:
   im Raum wählt der Host, im Solo kleine Level mit Sternen nach gefressenen Äpfeln. Die Karte steht nur hier,
   über das Netz reisen lv (Arena) und n (Schrittzähler, daraus die Torphase).
   w: Mauern [c,r,breite,höhe] · p: Portalpaare [[c,r],[c,r]] (Kopf auf dem einen Feld kommt auf dem anderen heraus,
   Richtung bleibt) · t: zwei Tore [c,r,breite,höhe], abwechselnd zu, Wechsel alle SN_TOR_TAKT Schritte. */
const SN_TOR_TAKT=60,SN_TOR_WARN=15;                     // 60 × 110 ms ≈ 6,6 s je Phase, die letzten 15 Schritte blinkt das Tor
const SN_LEVEL=[
  {id:'S1',name:'Offenes Feld',text:'Viel Platz, kein Hindernis',kapitel:'Arenen',frei:true,sterne:[6,10,15]},
  {id:'S2',name:'Engstelle',text:'Eine Mauer mit drei Lücken',kapitel:'Arenen',frei:true,sterne:[5,9,13],
   w:[[16,0,1,4],[16,6,1,5],[16,13,1,5],[16,20,1,4]]},
  {id:'S3',name:'Portale',text:'Hier hinein, dort wieder heraus',kapitel:'Arenen',frei:true,sterne:[6,10,15],
   w:[[13,10,6,4]],p:[[[3,3],[28,20]],[[28,3],[3,20]]]},
  {id:'S4',name:'Wechselnde Wege',text:'Goldene Tore gehen auf und zu',kapitel:'Arenen',frei:true,sterne:[5,9,13],
   w:[[4,8,8,1],[20,8,8,1],[4,15,8,1],[20,15,8,1]],t:[[12,8,8,1],[12,15,8,1]]},
];
const SN_KARTEN={};
function snKarte(lv){
  if(SN_KARTEN[lv])return SN_KARTEN[lv];
  const L=SN_LEVEL[lv]||SN_LEVEL[0],feld=(c,r,b,h,set)=>{for(let y=r;y<r+h;y++)for(let x=c;x<c+b;x++)set.add(y*SN_C+x);return set;};
  const wand=new Set(),tore=(L.t||[]).map(t=>feld(t[0],t[1],t[2],t[3],new Set())),portal=new Map();
  (L.w||[]).forEach(w=>feld(w[0],w[1],w[2],w[3],wand));
  (L.p||[]).forEach(([a,b])=>{const i=a[1]*SN_C+a[0],j=b[1]*SN_C+b[0];portal.set(i,j);portal.set(j,i);});
  const tabu=new Set([...wand,...portal.keys()]);tore.forEach(t=>t.forEach(i=>tabu.add(i)));   // nie Start oder Futter
  return SN_KARTEN[lv]={wand,tore,portal,tabu};
}
const snTorZu=(st,k)=>Math.floor((st.n||0)/SN_TOR_TAKT)%2===k;   // Phase 0: Tor 0 zu, Tor 1 offen; Phase 1 umgekehrt
function snGesperrt(st,i){const K=snKarte(st.lv|0);
  return K.wand.has(i)||K.tore.some((t,k)=>snTorZu(st,k)&&t.has(i));}
// Nachbarfeld in Richtung d: -1 = Rand oder Mauer/geschlossenes Tor; ein Portalfeld führt auf sein Gegenstück
function snZiel(st,i,d){
  const c=i%SN_C+SN_DIR[d][0],r=Math.floor(i/SN_C)+SN_DIR[d][1];
  if(c<0||c>=SN_C||r<0||r>=SN_R)return -1;
  let n=r*SN_C+c;const K=snKarte(st.lv|0);if(K.portal.has(n))n=K.portal.get(n);
  return snGesperrt(st,n)?-1:n;
}
// Sterne im Solo: gefressene Äpfel gegen die Schwellen des Levels
function snSterne(lv,aepfel){const L=SN_LEVEL[lv]||SN_LEVEL[0];return L.sterne.filter(z=>aepfel>=z).length;}
function snFrei(st,belegt,i){return i>=0&&i<SN_C*SN_R&&!belegt.has(i);}
// Startplatz: 3 freie Felder in einer Reihe, weit weg von anderen Köpfen
function snSpawn(st,rnd){
  rnd=rnd||Math.random;
  const belegt=new Set(snKarte(st.lv|0).tabu);Object.values(st.sn).forEach(k=>k.forEach(i=>belegt.add(i)));
  let best=null,bestW=-1;
  for(let v=0;v<60;v++){
    const d=Math.floor(rnd()*4),c=3+Math.floor(rnd()*(SN_C-6)),r=3+Math.floor(rnd()*(SN_R-6));
    const [dx,dy]=SN_DIR[d],k=[0,1,2].map(n=>(r-dy*n)*SN_C+(c-dx*n));
    if(!k.every(i=>snFrei(st,belegt,i))||belegt.has((r+dy)*SN_C+c+dx)||belegt.has((r+2*dy)*SN_C+c+2*dx))continue;   // v16.62: zwei Felder Luft vor dem Kopf
    let lauf=0;for(let x=c+dx,y=r+dy;lauf<10&&x>=0&&x<SN_C&&y>=0&&y<SN_R&&!belegt.has(y*SN_C+x);x+=dx,y+=dy)lauf++;   // freie Strecke vor dem Kopf
    let w=16;Object.values(st.sn).forEach(o=>{if(!o.length)return;const h=o[0];w=Math.min(w,Math.abs(h%SN_C-c)+Math.abs(Math.floor(h/SN_C)-r));});
    w+=lauf*3;if(w>bestW){bestW=w;best={k,d};}
  }
  return best;
}
function snFutterNeu(st,rnd){
  rnd=rnd||Math.random;
  const belegt=new Set([...st.f,...snKarte(st.lv|0).tabu]);Object.values(st.sn).forEach(k=>k.forEach(i=>belegt.add(i)));
  for(let v=0;v<200&&st.f.length<SN_FUTTER+Math.ceil(Object.keys(st.sn).length/2);v++){
    const i=Math.floor(rnd()*SN_C*SN_R);if(!belegt.has(i)){st.f.push(i);belegt.add(i);}
  }
}
const snNeu=lv=>({sn:{},dir:{},tot:{},f:[],pk:{},lv:lv|0,n:0,gn:{},steh:{}});
// Darf j jetzt nach w lenken? Nicht dieselbe Richtung, keine Umkehr, nicht in den eigenen Hals (wichtig, solange die Schlange steht)
function snLenkbar(st,j,w){const k=st.sn[j];return !!k&&k.length>0&&w>=0&&w<4&&w!==st.dir[j]&&(w+2)%4!==st.dir[j]&&snZiel(st,k[0],w)!==k[1];}
// Tipp einreihen: geprüft gegen den letzten eingereihten; die Gegenrichtung dazu heißt „doch andersherum“ und ersetzt ihn
function snTipp(st,reihe,j,d){
  if(!(d>=0&&d<4))return;const q=reihe[j]||(reihe[j]=[]),n=q.length;
  if(n&&q[n-1]===d)return;
  if(n&&(q[n-1]+2)%4===d){q[n-1]=d;return;}
  if(!n&&st.dir[j]!=null&&(d===st.dir[j]||(d+2)%4===st.dir[j]))return;
  if(n<SN_REIHE)q.push(d);
}
// Je Schritt und Schlange den nächsten gültigen Tipp holen → {jid:d}; ohne Schlange verfällt die Reihe. Eine einzelne Zahl gilt als Reihe.
function snZug(st,reihe){const w={};
  for(const j in reihe){const q=Array.isArray(reihe[j])?reihe[j]:(reihe[j]=[reihe[j]]);if(!st.sn[j]||!st.sn[j].length){q.length=0;continue;}
    while(q.length){const d=q.shift();if(snLenkbar(st,j,d)){w[j]=d;break;}}}
  return w;}
// Ein Schritt. st={sn:{jid:[kopf,…]},dir:{jid:d},tot:{jid:msBisZurueck},f:[…],pk:{jid:n}}
// st.gn (Gnadenschritt) und st.steh (Stillstand nach der Rückkehr) gelten nur, wenn der Zustand sie trägt (snNeu)
function snSchritt(st,wunsch,dt,rnd){
  const ev=[],ids=Object.keys(st.sn);
  ids.forEach(j=>{const w=wunsch[j];if(w!=null&&snLenkbar(st,j,w))st.dir[j]=w;});
  const neu={},waechst={};st.n=(st.n||0)+1;            // v16.62: Schrittzähler (Torphase)
  ids.forEach(j=>{const k=st.sn[j];if(!k.length)return;
    if(st.steh&&st.steh[j]>0){st.steh[j]--;return;}     // steht noch: nicht in neu, Körper bleibt liegen
    neu[j]=snZiel(st,k[0],st.dir[j]);                   // Rand, Mauer, geschlossenes Tor: -1 · Portal: Gegenstück
    waechst[j]=neu[j]>=0&&st.f.includes(neu[j]);});
  let belegt,kopfZahl;const stoesst=j=>neu[j]<0||belegt.has(neu[j])||kopfZahl.get(neu[j])>1;
  for(let nochmal=true;nochmal;){                       // hält eine Schlange an, bleibt ihr Schwanz liegen: Belegung neu rechnen
    belegt=new Set();kopfZahl=new Map();nochmal=false;
    ids.forEach(j=>{const k=st.sn[j],rueckt=(j in neu)&&!waechst[j];k.forEach((i,n)=>{if(!(rueckt&&n===k.length-1))belegt.add(i);});});
    Object.values(neu).forEach(i=>kopfZahl.set(i,(kopfZahl.get(i)||0)+1));
    if(st.gn){const halt=ids.filter(j=>j in neu&&!st.gn[j]&&stoesst(j));
      halt.forEach(j=>{st.gn[j]=1;delete neu[j];waechst[j]=false;});nochmal=halt.length>0;}
  }
  const sterben=ids.filter(j=>j in neu&&stoesst(j));
  ids.forEach(j=>{if(!(j in neu)||sterben.includes(j))return;
    const k=st.sn[j];k.unshift(neu[j]);if(st.gn)st.gn[j]=0;
    if(waechst[j]){st.f.splice(st.f.indexOf(neu[j]),1);st.pk[j]=(st.pk[j]||0)+1;ev.push(['iss',j,neu[j]]);}
    else k.pop();});
  sterben.forEach(j=>{const k=st.sn[j];ev.push(['tot',j,k[0]]);
    k.forEach((i,n)=>{if(n%2===0&&n<k.length-SN_START&&!st.f.includes(i))st.f.push(i);});   // nur Angefressenes wird Futter, ein Unfall schenkt nichts
    st.sn[j]=[];st.tot[j]=SN_ZURUECK;if(st.gn)st.gn[j]=0;});
  ids.forEach(j=>{if(st.sn[j].length||!(st.tot[j]>0)||sterben.includes(j))return;   // Uhr läuft erst ab dem nächsten Schritt
    st.tot[j]-=dt;if(st.tot[j]<=0){const p=snSpawn(st,rnd);if(p){st.sn[j]=p.k;st.dir[j]=p.d;st.tot[j]=0;if(st.steh)st.steh[j]=SN_STEH;ev.push(['da',j]);}else st.tot[j]=200;}});
  snFutterNeu(st,rnd);
  return ev;
}
// ── Runde 2: Bild und Ton. Alles ab hier liest den Stand nur, Regeln und Netz bleiben unberührt. ──
const SN_RAND=16;                                        // so weit reicht der Boden über das Feld hinaus, damit ein Stoß keinen Streifen freilegt
const SN_LEITER=[1,1.122,1.26,1.498,1.682,2];            // Bisse in Serie steigen diese Tonleiter hinauf
const snTonwert={};                                      // Farbe abdunkeln (k<0) oder aufhellen (k>0), einmal gerechnet
function snFarbe(hex,k){const s=hex+k;if(snTonwert[s])return snTonwert[s];
  const n=parseInt(String(hex).slice(1).length===3?String(hex).slice(1).replace(/./g,'$&$&'):String(hex).slice(1),16)||0;
  const f=v=>Math.round(k<0?v*(1+k):v+(255-v)*k);return snTonwert[s]='rgb('+f(n>>16)+','+f(n>>8&255)+','+f(n&255)+')';}
const snKlang=(n,o,sonst)=>{if(Klang.fein)Klang.fein(n,Object.assign({sonst},o));else if(sonst)sonst();};
const snPan=i=>(i%SN_C/(SN_C-1)*2-1)*.6;
// Punkt in der Entfernung s vom Kopf auf dem Streckenzug
function snBei(P,s){for(let n=1;n<P.length;n++){const a=P[n-1],b=P[n],d=b.l-a.l;if(s<=b.l)return b.sprung?null:[a.x+(b.x-a.x)*(s-a.l)/(d||1),a.y+(b.y-a.y)*(s-a.l)/(d||1)];}return null;}
const gSchlange={
  ohneEinen:true,buehne:'feld',title:'🐍 Schlangen-Arena',
  level:SN_LEVEL,                                       // v16.62: Arenen (Vertrag kampagne.js), alle offen, der Host wählt
  levelFrei(){return true;},
  st:null,wunsch:{},meinD:null,raf:0,takt:0,lauf:false,over:false,start:0,ende:0,
  init(){
    const ids=orderIds();
    this.st=snNeu(Math.max(0,Math.min(SN_LEVEL.length-1,levelWahl()|0)));this.wunsch={};this.vor={};this.seit={};this.plus=[];this.bildNeu();this.erster=null;this.tSchritt=0;this.sek=-1;this.rest=SN_ZEIT;this.meinD=null;this.over=false;this.lauf=false;Saft.reset();
    if(isHost){ids.forEach(j=>{this.st.sn[j]=[];this.st.tot[j]=0;this.st.pk[j]=0;});
      ids.forEach(j=>{const p=snSpawn(this.st);if(p){this.st.sn[j]=p.k;this.st.dir[j]=p.d;}});snFutterNeu(this.st);this.senden(null,true);}
    if(this.raf)cancelAnimationFrame(this.raf);
    const loop=()=>{this.zeichne();this.raf=requestAnimationFrame(loop);};this.raf=requestAnimationFrame(loop);
    clearInterval(this.takt);
    runCountdown(()=>{if(game!==gSchlange)return;this.lauf=true;this.start=now();this.ende=this.start+SN_ZEIT;
      if(isHost)this.takt=setInterval(()=>this.schritt(),SN_TAKT);});
    this.punkte();this.hinweis();this.uhr(SN_ZEIT);
  },
  senden(rest,sicher){(sicher?rtSend:rtSendSchnell)({t:'ss',s:{sn:this.st.sn,f:this.st.f,pk:this.st.pk,tot:this.st.tot,dir:this.st.dir,lv:this.st.lv,n:this.st.n},r:rest==null?SN_ZEIT:rest});},   // v16.44: laufender Takt schnell
  schritt(){
    if(!this.lauf||this.over)return;
    orderIds().forEach(j=>{if(!(j in this.st.sn)){this.st.sn[j]=[];this.st.tot[j]=1;this.st.pk[j]=0;}});   // spät Hinzugekommene
    Object.keys(this.st.sn).forEach(j=>{if(!orderIds().includes(j)){delete this.st.sn[j];delete this.st.dir[j];}});
    this.merken();
    const ev=snSchritt(this.st,snZug(this.st,this.wunsch),SN_TAKT);
    this.ereignisse(ev);this.regung();
    const rest=Math.max(0,this.ende-now());
    this.senden(rest);
    if(rest<=0)this.fertig();
  },
  richtung(d){
    if(this.over||!this.st)return;                       // schon im Countdown erlaubt: der frühe Tipp gilt ab „LOS!“
    this.knopfLicht(d);if(this.hoch)d=(d+3)%4;            // gedrehtes Feld: Schirmrichtung → Feldrichtung
    this.meinD=d;
    if(isHost)this.tipp(myJid,d);else rtSend({t:'sd',d});
  },
  tipp(j,d){if(!this.lauf)this.wunsch[j]=[];snTipp(this.st,this.wunsch,j,d);},   // im Countdown gilt nur der letzte Tipp
  // fein B9 (Betatest 2A): der gedrückte Richtungsknopf leuchtet kurz gold auf, auch bei Taste und Wischen
  knopfLicht(d){
    const b=document.querySelector&&document.querySelector('#sn-pad [data-d="'+d+'"]');
    if(!b||!b.animate)return;
    b.animate([{background:'rgba(255,209,102,.55)',borderColor:'#ffd166'}],{duration:SAFT_RUHIG?120:260,easing:'ease-out'});
  },
  hinweis(){const g=$('g-schlange'),h=g&&g.querySelector&&g.querySelector('.hint');if(!h)return;
    h.textContent=snJp.an()?'Lenke mit dem Steuerkreuz oder wische auf dem Feld.':'Lenke mit den Pfeiltasten oder W A S D.';},   // v16.61: Kreuz nur bei Berührung
  // Lage vor dem Schritt merken (Kopf, Schwanz, Länge): daraus gleitet das Bild zwischen zwei Feldern
  merken(){const sn=this.st&&this.st.sn||{};for(const j in sn){const k=sn[j],v=this.vor[j]||(this.vor[j]=[-1,-1,0,null]);
      v[0]=k.length?k[0]:-1;v[1]=k.length?k[k.length-1]:-1;v[2]=k.length;v[3]=k;}
    this.tSchritt=performance.now();},
  bildNeu(){this.sicht={};this.zerfall=[];this.happs=[];this.apfel=new Map();this.schritte=0;this.serie=0;this.tBiss=-1e9;this.tKrone=-1e9;this.tKroneTon=-1e9;this.torPhase=null;this.tTor=-1e9;this.sekWeg=0;this.tSekWeg=0;},
  // Je Schlange, was nur das Bild braucht: Blickwinkel, Beulen, letzter Biss, letzter Stups
  sichtVon(j){return this.sicht[j]||(this.sicht[j]={d:null,von:0,zu:0,t:-1e9,beulen:[],biss:-1e9,stups:-1e9});},
  // Nach jedem neuen Stand (Gastgeber und Gast): was hat sich bewegt? Doppelte Pakete ändern nichts und lösen darum nichts aus.
  regung(){
    const st=this.st,t=performance.now();this.schritte++;
    for(const j in st.sn){const k=st.sn[j],v=this.vor[j],z=this.sichtVon(j),d=(st.dir||{})[j]||0,ich=j===myJid;
      if(!k.length){z.d=null;continue;}
      if(z.d===null){z.d=d;z.von=z.zu=(d-1)*Math.PI/2;}
      else if(z.d!==d){z.von=this.winkel(z,t);let w=(d-1)*Math.PI/2;while(w-z.von>Math.PI+.01)w-=Math.PI*2;while(z.von-w>Math.PI+.01)w+=Math.PI*2;z.zu=w;z.t=t;z.d=d;
        if(ich&&this.lauf)snKlang('dreh',{vol:.3,ab:120,pan:snPan(k[0]),streu:.08});
        if(ich&&this.lauf){const D=SN_DIR[d];Saft.splitter(snX(k[1]===undefined?k[0]:k[1])-D[0]*8,snY(k[1]===undefined?k[0]:k[1])-D[1]*8,['#6fae88','#4f8a6c'],3,{winkel:Math.atan2(-D[1],-D[0]),streu:1.4,tempo:1.3,leben:18,gross:3,g:.04});}}   // Gras spritzt nach außen
      if(!v||v[0]<0)continue;
      if(v[0]===k[0]){                                   // Nase angestoßen: der eine Schritt Aufschub, in dem man noch ausweichen kann
        if(this.lauf&&t-(this.seit[j]||-1e9)>1000){z.stups=t;Saft.anstoss('sn'+j,-.34);const D=SN_DIR[d],x=snX(k[0])+D[0]*9,y=snY(k[0])+D[1]*9;
          Saft.splitter(x,y,['#dfe9f5','#9fb3c8'],ich?5:3,{winkel:Math.atan2(-D[1],-D[0]),streu:2,tempo:1.6,leben:18,gross:3,g:.05});
          if(ich){Saft.stoss(D[0]*2,D[1]*2);snKlang('stups',{vol:.7,pan:snPan(k[0])});}}
      }else if(!snNah(k[0],v[0])){                       // durch ein Portal
        [v[0],k[0]].forEach(i=>Saft.ring(snX(i),snY(i),'#cfe6ff',24,20,3));
        if(ich)snKlang('portal',{vol:.7,pan:snPan(k[0])},()=>Klang.zug());}
    }
    if((SN_LEVEL[st.lv|0]||SN_LEVEL[0]).t){const ph=Math.floor((st.n||0)/SN_TOR_TAKT)%2;
      if(this.torPhase!==null&&ph!==this.torPhase){this.tTor=t;snKlang('tor',{vol:.5});}this.torPhase=ph;}
  },
  winkel(z,t){return z.von+(z.zu-z.von)*(SAFT_RUHIG?1:Ease.raus(Math.min(1,(t-z.t)/130)));},
  onRt(from,d){
    if(d.t==='sd'&&isHost){if(this.st)this.tipp(from,d.d);return;}
    if(d.t==='ss'&&!isHost){
      const alt=this.st,neu=!(d.s.n>0&&d.s.n===alt.n);if(neu)this.merken();this.st=d.s;this.rest=d.r;   // doppeltes Paket: das Gleiten läuft weiter
      // Ereignisse aus dem Unterschied (Ton/Funken auch beim Gast)
      const ev=[];Object.keys(d.s.pk).forEach(j=>{if(j in (alt.pk||{})&&(d.s.pk[j]||0)>(alt.pk[j]||0))ev.push(['iss',j,d.s.sn[j]&&d.s.sn[j][0]]);});
      Object.keys(d.s.sn).forEach(j=>{if(alt.sn&&alt.sn[j]&&alt.sn[j].length&&!d.s.sn[j].length)ev.push(['tot',j,alt.sn[j][0]]);
        if(alt.sn&&alt.sn[j]&&!alt.sn[j].length&&d.s.sn[j].length)ev.push(['da',j]);});
      this.ereignisse(ev);if(neu)this.regung();if(Object.keys(d.s.pk).length!==Object.keys(alt.pk||{}).length)this.punkte();
      if(!this.lauf&&d.r<SN_ZEIT){this.lauf=true;}
      if(d.r<=0)this.fertig();
      return;
    }
    if(d.t==='sw'&&!isHost){this.st.pk=d.pk;this.fertig();}
  },
  ereignisse(ev){
    const t=performance.now(),satt=[];
    ev.forEach(([art,j,i])=>{
      const ich=j===myJid,x=snX(i),y=snY(i),z=this.sichtVon(j);
      if(art==='iss'){satt.push(j);BotFig.punkt(j);z.biss=t;z.beulen.push(t+60);if(z.beulen.length>6)z.beulen.shift();
        this.happs.push([x,y,t]);Saft.anstoss('sn'+j,.24);
        Saft.splitter(x,y,['#ff6b6b','#ffe3d6','#7fd069'],ich?8:4,{tempo:1.9,leben:24,gross:3,g:.09});
        if(ich){this.serie=t-this.tBiss<2600?this.serie+1:0;this.tBiss=t;this.plus.push([x,y,t,this.serie]);
          if(this.serie>1)Saft.ring(x,y,'#ffd166',20+this.serie*4,20,3);
          snKlang('biss',{hoehe:SN_LEITER[Math.min(this.serie,SN_LEITER.length-1)],streu:.02,pan:snPan(i)},()=>Klang.punkt());}}
      if(art==='da'){this.seit[j]=t;z.beulen=[];const k=this.st.sn[j]||[];
        if(k.length){Saft.splitter(snX(k[0]),snY(k[0]),['#7fc79a','#4f8a6c','#a8dcb8'],ich?12:5,{tempo:2.4,leben:30,gross:4,g:.08});if(ich)snKlang('da',{vol:.8,pan:snPan(k[0])},()=>Klang.zug());}}
      if(art==='tot'&&i!=null){const v=this.vor[j],D=SN_DIR[(this.st.dir||{})[j]||0],k=v&&v[3]&&v[3].length?v[3].slice():[i];
        BotFig.pech(j);z.beulen=[];this.zerfall.push({k,t,n:0,f:colorOf(j),g:Math.min(34,480/k.length)});if(this.zerfall.length>8)this.zerfall.shift();
        Saft.ring(x+D[0]*7,y+D[1]*7,ich?'#ffffff':colorOf(j),ich?46:28,ich?24:18,ich?5:3);
        Saft.splitter(x+D[0]*7,y+D[1]*7,[colorOf(j),snFarbe(colorOf(j),.5),'#ffffff'],ich?14:7,{winkel:Math.atan2(-D[1],-D[0]),streu:2.6,tempo:3,leben:32,gross:4});
        if(ich){Saft.stoss(D[0]*9,D[1]*9);Saft.schuettel(3);}
        snKlang('krach',{vol:ich?.95:.32,hoehe:ich?1:1.12,ab:ich?0:140,pan:snPan(i)},()=>Klang.crash());}
    });
    if(satt.length)this.punkte(satt);
  },
  punkte(satt){
    const pk=this.st.pk||{},vorn=this.erster;
    let best=0;this.erster=null;orderIds().forEach(j=>{const p=pk[j]||0;if(p>best){best=p;this.erster=j;}else if(p===best)this.erster=null;});   // Krone nur bei alleiniger Führung
    if(satt&&this.erster&&this.erster!==vorn){const t=performance.now();this.tKrone=t;                  // sie wechselt: fällt von oben auf den Kopf
      if(this.erster===myJid&&best>1&&t-this.tKroneTon>4000){this.tKroneTon=t;snKlang('krone',{vol:.75,start:.12});}}
    const reihe=orderIds().map(j=>({j,p:pk[j]||0})).sort((a,b)=>b.p-a.p);
    $('sn-stand').innerHTML=reihe.map(x=>'<div class="chip"><span class="cd" style="background:'+colorOf(x.j)+'"></span>'+'<span class="nmk">'+(x.j===myJid?'Du':esc(nameOf(x.j)))+'</span>'+'<b>'+x.p+'</b>'+'</div>').join('');
    const el=$('sn-stand').children;if(satt&&el&&typeof Regung!=='undefined')reihe.forEach((x,n)=>{if(satt.includes(x.j)&&el[n])Regung.los(el[n],'huepf',{dauer:260});});
  },
  uhr(ms){                                             // große Uhr neben dem Feld, die letzten 10 s gold, die letzten 5 s mit Ton
    const n=Math.ceil(ms/1000);if(n===this.sek)return;this.sek=n;
    const u=$('sn-uhr');if(!u)return;u.textContent=n;u.classList.toggle('knapp',n<=10);
    if(this.lauf&&n>0&&n<=5)Klang.countdown(false);},
  fertig(){
    if(this.over)return;const echt=this.lauf&&this.schritte>5;this.over=true;this.lauf=false;clearInterval(this.takt);this.uhr(0);
    if(echt){snKlang('schluss',{vol:.9,streu:0});const k=this.erster&&(this.st.sn||{})[this.erster];   // nicht nach dem Neuladen einer fertigen Partie
      if(k&&k.length)[0,1,2].forEach(n=>Saft.ring(snX(k[0]),snY(k[0]),'#ffd166',34+n*26,26+n*8,5-n));}
    if(isHost)rtSend({t:'sw',pk:this.st.pk});
    this.punkte();
    const st=orderIds().map(j=>({j,p:this.st.pk[j]||0})).sort((a,b)=>b.p-a.p);
    kampagneErgebnis(snSterne(this.st.lv|0,this.st.pk[myJid]||0));   // v16.62: Sterne nach eigenen Äpfeln (nur Solo gespeichert)
    if((typeof soloAllein!=='undefined'&&soloAllein)){                          // v16.55: allein zählt die Bestmarke
      const p=st[0]?st[0].p:0,f=n=>n+(n===1?' Apfel':' Äpfel'),b=alleinBestmarke('aepfel',p,f);
      setTimeout(()=>{if(game===gSchlange)showOverlay(b.neu&&b.alt>0?'🎉 Neue Bestmarke!':'🐍 '+f(p)+' gefressen!',(b.neu&&b.alt>0?f(p)+'. ':'')+b.text);},700);
      return;}
    // Codex P0 (16.12.): Gleichstand an der Spitze ist Gleichstand, nie ein Sieger nach der Reihenfolge der Plätze (ergebnisRang, ui.js)
    setTimeout(()=>{if(game===gSchlange)ergebnisRang(st,'Du hast am meisten gefressen!',n=>n+' hat am meisten gefressen!',
      st.map(x=>(x.j===myJid?'Du':nameOf(x.j))+': '+x.p).join(', '));},700);
  },
  // Ein Feld ist 15 × 15. Der Kopf gleitet im Takt vom vorigen aufs neue Feld (this.tSchritt), der Schwanz ebenso.
  zeichne(){
    // Handy hochkant (g_schlange.css macht die Leinwand hoch): Das Feld liegt um 90° gedreht und füllt den Schirm. Regeln und Netz merken nichts
    const cv=$('sn-cv'),W=SN_C*15,H=SN_R*15,hoch=this.hoch=cv.clientHeight>cv.clientWidth,x=hoch?buehneScharf(cv,H,W):buehneScharf(cv,W,H),st=this.st,t=performance.now(),p=Math.min(1,(t-this.tSchritt)/SN_TAKT);
    if(this.lauf&&!this.over)this.uhr(isHost?Math.max(0,this.ende-now()):(this.rest||0));
    x.save();if(hoch)x.transform(0,1,-1,0,H,0);Saft.ruckAnwenden(x);
    const schrift=(X,Y,f)=>{x.save();x.translate(X,Y);if(hoch)x.rotate(-Math.PI/2);f();x.restore();};   // Schrift bleibt aufrecht
    this.bodenZeichnen(x,cv,st.lv|0,W,H);
    this.zeichneTore(x,st,t);
    this.aepfel(x,st,t);
    this.zerfallen(x,t);
    const ids=orderIds();let glieder=0;for(const j in st.sn)glieder+=st.sn[j].length;this.schlicht=Saft.sparsam||glieder>130||ids.length>4;   // volles Feld: fremde Schlangen ohne Schatten und Glanz, die eigene behält beides
    for(let n=0;n<ids.length;n++)if(ids[n]!==myJid)this.schlange(x,st,ids[n],n,p,t);
    this.schlange(x,st,myJid,ids.indexOf(myJid),p,t);    // die eigene liegt obenauf
    if(!SAFT_RUHIG&&!Saft.sparsam)this.gluehen(x,W,H,t);
    x.textAlign='center';
    for(let n=this.plus.length-1;n>=0;n--){const q=this.plus[n],a=(t-q[2])/600;if(a>=1){this.plus.splice(n,1);continue;}
      const px=Math.round((17+Math.min(5,q[3]||0)*1.6)*(SAFT_RUHIG?1:.5+.5*Ease.feder(Math.min(1,a*3.5))));
      x.globalAlpha=Math.min(1,(1-a)*2);x.font='900 '+px+'px system-ui';x.lineJoin='round';x.lineWidth=3;x.strokeStyle='rgba(6,14,20,.75)';x.fillStyle='#ffd166';
      const auf=(this.erster===myJid?20:12)+Ease.raus(a)*18,X=hoch?Math.max(18,q[0]-auf):Math.max(14,Math.min(W-14,q[0])),Y=hoch?Math.max(14,Math.min(H-14,q[1])):Math.max(18,q[1]-auf);
      schrift(X,Y,()=>{x.strokeText('+1',0,0);x.fillText('+1',0,0);});}
    x.globalAlpha=1;
    if((st.tot||{})[myJid]>0&&this.lauf){                // fein B9: sichtbarer Countdown 3, 2, 1 bis zum Wiedererscheinen
      const sek=Math.max(1,Math.ceil(st.tot[myJid]/1000));
      x.fillStyle='rgba(255,255,255,.8)';x.font='800 18px system-ui';
      schrift(W/2,H/2,()=>x.fillText('Gleich bist du wieder da!',0,-34));
      if(sek!==this.sekWeg){this.sekWeg=sek;this.tSekWeg=t;}
      x.fillStyle='#ffd166';x.font='900 '+Math.round(56*(SAFT_RUHIG?1:.7+.3*Ease.feder(Math.min(1,(t-this.tSekWeg)/300))))+'px system-ui';schrift(W/2,H/2,()=>x.fillText(String(sek),0,30));}
    Saft.zeichne(x,1,W,H);
    x.restore();
  },
  // Boden bildpunktgenau kopieren (skaliert kostet er mehrere ms je Bild), er reicht SN_RAND über das Feld hinaus
  bodenZeichnen(x,cv,lv,W,H){
    const c=this.grund(this.hoch?{width:cv.height,height:cv.width}:cv,lv,W,H),R=this._grund.rand,m=typeof x.getTransform==='function'?x.getTransform():null;
    if(!m||typeof m.e!=='number'){x.drawImage(c,-SN_RAND,-SN_RAND,W+2*SN_RAND,H+2*SN_RAND);return;}
    x.save();if(this.hoch)x.setTransform(0,1,-1,0,Math.round(m.e)+R,Math.round(m.f)-R);else x.setTransform(1,0,0,1,Math.round(m.e)-R,Math.round(m.f)-R);x.drawImage(c,0,0);x.restore();
  },
  // Äpfel: neue wachsen aus dem Gras, liegende wiegen sich, gefressene verschwinden erst, wenn das Maul da ist
  aepfel(x,st,t){
    const f=st.f||[],A=this.apfel,bild=Bild.img('sn_apfel'),alle=A.size===0;
    if(A.size>f.length+6)for(const i of A.keys())if(!f.includes(i))A.delete(i);
    for(let n=0;n<f.length;n++)if(!A.has(f[n]))A.set(f[n],alle?-1e9:t+(f[n]*7%5)*28);
    for(const i of A.keys())if(!f.includes(i))A.delete(i);
    const eins=(cx,cy,g,w)=>{
      x.fillStyle='rgba(2,8,12,.34)';x.beginPath();x.ellipse(cx+(this.hoch?6.5:2.5),cy+(this.hoch?-2.5:6.5),6.4*g,2.8*g,this.hoch?Math.PI/2:0,0,7);x.fill();
      if(!bild){x.fillStyle='#ff6b6b';x.beginPath();x.arc(cx,cy,5.5*g,0,7);x.fill();return;}
      x.save();if(this.hoch){x.translate(cx+6,cy);x.rotate(w-Math.PI/2);}else{x.translate(cx,cy+6);x.rotate(w);}x.drawImage(bild,-9*g,-15*g,18*g,18*g);x.restore();};
    for(let n=0;n<f.length;n++){const a=(t-A.get(f[n]))/340,g=SAFT_RUHIG||a>=1?1:.4+.6*Ease.feder(Math.max(0,a));
      eins(snX(f[n]),snY(f[n])-(SAFT_RUHIG||a>=1||a<0?0:7*Math.sin(a*Math.PI)),g,SAFT_RUHIG?0:Math.sin(t/520+f[n])*.09);}
    for(let n=this.happs.length-1;n>=0;n--){const q=this.happs[n],a=(t-q[2])/80;if(a>=1){this.happs.splice(n,1);continue;}eins(q[0],q[1],1-.45*a*a,0);}
  },
  // Nach dem Zusammenstoß zerplatzt der Körper Glied um Glied vom Kopf bis zum Schwanz
  zerfallen(x,t){
    for(let n=this.zerfall.length-1;n>=0;n--){const z=this.zerfall[n],l=z.k.length;if(t-z.t>l*z.g+260){this.zerfall.splice(n,1);continue;}
      for(let i=l-1;i>=0;i--){const a=(t-z.t-i*z.g)/240,X=snX(z.k[i]),Y=snY(z.k[i]);if(a>=1)continue;
        if(a>0&&i>=z.n){z.n=i+1;if(i%2===0)Saft.staub(X,Y,snFarbe(z.f,.35),1,{r:3,leben:20});}
        const r=a<=0?6.8:6.8+(SAFT_RUHIG?0:3.5*Ease.raus(a));x.globalAlpha=a<=0?1:1-a;
        x.fillStyle=snFarbe(z.f,-.45);x.beginPath();x.arc(X+1,Y+1.3,r,0,7);x.fill();x.fillStyle=z.f;x.beginPath();x.arc(X-.3,Y-.4,r-.4,0,7);x.fill();}
      x.globalAlpha=1;}
  },
  // Glühwürmchen: langsam, klein, unter dem Lärm des Spiels
  gluehen(x,W,H,t){
    for(let n=0;n<9;n++){const X=W*(.5+.47*Math.sin(t/(9000+n*1300)+n*2.4)),Y=H*(.5+.46*Math.cos(t/(7600+n*1100)+n*1.7)),a=.5+.5*Math.sin(t/(700+n*90)+n);
      x.globalAlpha=.10*a;x.fillStyle='#d9ff9e';x.beginPath();x.arc(X,Y,5,0,7);x.fill();x.globalAlpha=.65*a;x.beginPath();x.arc(X,Y,1.1,0,7);x.fill();}
    x.globalAlpha=1;
  },
  // Ein weicher Körper aus einem Strich mit runden Ecken und einem spitzen Schwanz. Licht von links oben: dunkle Unterseite, heller Rücken.
  // Muster je Platz (Punkte oder Streifen), damit ähnliche Farben unterscheidbar bleiben; die eigene hat den weißen Rand.
  schlange(x,st,j,platz,p,t){
    const k=(st.sn||{})[j];if(!k||!k.length)return;
    const v=this.vor[j],l=k.length,bewegt=!!v&&v[0]>=0&&v[0]!==k[0]&&l>1&&p<1,ich=j===myJid,farbe=colorOf(j),z=this.sichtVon(j);
    if(z.d===null){z.d=(st.dir||{})[j]||0;z.von=z.zu=(z.d-1)*Math.PI/2;}   // schon im Countdown schaut der Kopf nach vorn
    let hx=snX(k[0]),hy=snY(k[0]);
    if(bewegt&&snNah(k[0],k[1])){const a=snX(k[1]),b=snY(k[1]);hx=a+(hx-a)*p;hy=b+(hy-b)*p;}
    // Streckenzug vom Kopf zum Schwanz: l = Weg ab Kopf, sprung = hier liegt ein Portal dazwischen
    const P=[{x:hx,y:hy,l:0,sprung:false}],dazu=(X,Y,sprung)=>{const a=P[P.length-1],o=P[P.length-2];
      if(o&&!sprung&&!a.sprung&&(Math.abs(o.x-a.x)<.01&&Math.abs(X-a.x)<.01||Math.abs(o.y-a.y)<.01&&Math.abs(Y-a.y)<.01)){a.l+=Math.abs(X-a.x)+Math.abs(Y-a.y);a.x=X;a.y=Y;return;}   // gerade weiter: ein Strich statt vieler
      P.push({x:X,y:Y,sprung,l:a.l+(sprung?15:Math.abs(X-a.x)+Math.abs(Y-a.y))});};
    for(let n=1;n<l;n++)dazu(snX(k[n]),snY(k[n]),!snNah(k[n],k[n-1]));
    if(bewegt&&v[2]===l&&v[1]!==k[l-1]&&snNah(v[1],k[l-1])){const a=snX(k[l-1]),b=snY(k[l-1]);dazu(a+(snX(v[1])-a)*(1-p),b+(snY(v[1])-b)*(1-p),false);}
    const weg=P[P.length-1].l,dick=s=>2+Math.min(1,s/36)*3.5;
    let m=0;                                             // bis Punkt m volle Dicke, die letzten 36 werden spitz
    if(weg>36.5){const L=weg-36;while(P[m+1].l<L)m++;const a=P[m],b=P[m+1];
      if(!b.sprung&&b.l-L>.5&&L-a.l>.5){const q=(L-a.l)/(b.l-a.l);P.splice(m+1,0,{x:a.x+(b.x-a.x)*q,y:a.y+(b.y-a.y)*q,l:L,sprung:false});}m++;}
    const N=P.length;
    const da=(t-(this.seit[j]||-1e9))/340,auf=!SAFT_RUHIG&&da<1;
    if(auf){const g=Math.max(.05,Ease.feder(da));x.save();x.translate(hx,hy);x.scale(g,g);x.translate(-hx,-hy);}
    const eigen=typeof Path2D==='function',S=eigen?new Path2D():x,F=eigen?new Path2D():x,U=eigen?new Path2D():x,rand=ich?2:1.5;   // S Strich, F Schwanz und Beulen, U ihr Rand
    if(!eigen)x.beginPath();
    S.moveTo(hx,hy);
    for(let n=1;n<=m;n++){const a=P[n-1],b=P[n],c=P[n+1];
      if(b.sprung){S.moveTo(b.x,b.y);S.lineTo(b.x+.01,b.y);continue;}
      const eck=c&&!c.sprung&&(b.x-a.x)*(c.y-b.y)-(b.y-a.y)*(c.x-b.x)!==0;
      if(eck&&n<m)S.arcTo(b.x,b.y,c.x,c.y,Math.min(7,b.l-a.l,c.l-b.l));
      else if(eck){const q=Math.min(6,(b.l-a.l)/2)/((b.l-a.l)||1);S.lineTo(b.x+(a.x-b.x)*q,b.y+(a.y-b.y)*q);}else S.lineTo(b.x,b.y);}
    const kreis=(X,Y,r)=>{F.moveTo(X+r,Y);F.arc(X,Y,r,0,Math.PI*2);r+=rand;U.moveTo(X+r,Y);U.arc(X,Y,r,0,Math.PI*2);};
    const keil=(B,ax,ay,q,X,Y,r,u,w)=>{B.moveTo(ax+w*q,ay-u*q);B.lineTo(X+w*r,Y-u*r);B.lineTo(X-w*r,Y+u*r);B.lineTo(ax-w*q,ay+u*q);B.closePath();};   // Umlaufsinn wie bei arc, sonst entstehen Löcher
    let vor=null;const glied=(X,Y,L,sprung)=>{const r=dick(weg-L);kreis(X,Y,r);
      if(vor&&!sprung){const d=Math.hypot(X-vor[0],Y-vor[1]),q=vor[2];if(d>.1){const u=(X-vor[0])/d,w=(Y-vor[1])/d;keil(F,vor[0],vor[1],q,X,Y,r,u,w);keil(U,vor[0],vor[1],q+rand,X,Y,r+rand,u,w);}}
      vor=[X,Y,r];};
    for(let n=m;n<N;n++){const b=P[n],a=P[n-1],c=P[n+1];
      if(a&&c&&!b.sprung&&!c.sprung&&(b.x-a.x)*(c.y-b.y)-(b.y-a.y)*(c.x-b.x)!==0){   // Ecke im Schwanz: ebenso rund
        const e=Math.min(6,(b.l-a.l)/2,(c.l-b.l)/2),i=e/((b.l-a.l)||1),o=e/((c.l-b.l)||1),x1=b.x+(a.x-b.x)*i,y1=b.y+(a.y-b.y)*i,x2=b.x+(c.x-b.x)*o,y2=b.y+(c.y-b.y)*o;
        for(let h=0;h<1.01;h+=1/3){const g=1-h;glied(g*g*x1+2*g*h*b.x+h*h*x2,g*g*y1+2*g*h*b.y+h*h*y2,b.l-e+2*e*h);}}
      else glied(b.x,b.y,b.l,b.sprung);}
    const licht=[];                                       // die Beule: ein Apfel wandert vom Kopf zum Schwanz
    for(let n=z.beulen.length-1;n>=0;n--){const s=6+(t-z.beulen[n])*.2;if(s>weg+4){z.beulen.splice(n,1);continue;}if(s<6)continue;
      const q=snBei(P,Math.min(s,weg));if(q){const r=dick(weg-s)+3*Math.min(1,s/14);kreis(q[0],q[1],r);licht.push(q);}}
    const zug=(w,f,ox,oy)=>{x.strokeStyle=f;x.fillStyle=f;x.translate(ox,oy);
      x.lineWidth=w;eigen?x.stroke(S):x.stroke();if(eigen)x.fill(w>11?U:F);x.translate(-ox,-oy);};
    x.lineCap='round';x.lineJoin='round';
    const fein=ich?!Saft.sparsam:!this.schlicht;
    if(fein)zug(12,'rgba(2,8,12,.3)',2.4,3.6);   // Schatten im Gras
    zug(ich?15:14,ich?'#fff':'rgba(3,7,14,.8)',0,0);
    zug(11,farbe,0,0);
    if(fein){x.strokeStyle=snFarbe(farbe,-.42);x.lineWidth=2;x.translate(3,3.6);eigen?x.stroke(S):x.stroke();x.translate(-3,-3.6);}   // Unterseite im Schatten
    x.strokeStyle=snFarbe(farbe,-.28);x.lineWidth=platz>3?6:4.5;x.setLineDash(platz>3?SN_STREIF:SN_PUNKT);eigen?x.stroke(S):x.stroke();x.setLineDash(SN_OHNE);
    if(fein){x.strokeStyle='rgba(255,255,255,.42)';x.lineWidth=1.7;x.translate(-1.9,-2.4);eigen?x.stroke(S):x.stroke();x.translate(1.9,2.4);}
    x.fillStyle='rgba(255,255,255,.5)';for(let n=0;n<licht.length;n++){x.beginPath();x.arc(licht[n][0]-2.6,licht[n][1]-3.2,1.9,0,7);x.fill();}
    this.kopf(x,st,j,z,hx,hy,t,ich,farbe,platz,fein);
    if(auf)x.restore();
    const D=SN_DIR[(st.dir||{})[j]||0];
    if(j===this.erster){const fall=SAFT_RUHIG?1:Ease.prall(Math.min(1,(t-this.tKrone)/460)),ky=(hy<24?hy+17:hy-13)-(1-fall)*26;       // Krone der alleinigen Führung, am oberen Rand darunter
      x.fillStyle='#ffd166';x.strokeStyle='#3a2a05';x.lineWidth=.8;x.beginPath();x.moveTo(hx-7,ky+3);x.lineTo(hx-8,ky-5);x.lineTo(hx-3.5,ky-1.5);x.lineTo(hx,ky-7);
      x.lineTo(hx+3.5,ky-1.5);x.lineTo(hx+8,ky-5);x.lineTo(hx+7,ky+3);x.closePath();x.fill();x.stroke();
      x.fillStyle='#fff3c4';x.beginPath();x.arc(hx-3.6,ky+.8,1,0,7);x.fill();}
    if(ich&&(t-(this.seit[j]||-1e9)<1100||!this.lauf&&!this.over)){   // „Hier bist du“: vor dem Start und nach der Rückkehr
      const w=(t%700)/700,ax=hx+D[0]*24,ay=hy+D[1]*24;x.strokeStyle=x.fillStyle='#ffd166';x.globalAlpha=1-w;x.lineWidth=2.5;x.beginPath();x.arc(hx,hy,12+w*22,0,7);x.stroke();x.globalAlpha=1;
      x.beginPath();x.moveTo(ax+D[0]*8,ay+D[1]*8);x.lineTo(ax+D[1]*7,ay+D[0]*7);x.lineTo(ax-D[1]*7,ay-D[0]*7);x.fill();}
  },
  // Der Kopf lebt: Er dreht sich weich, schaut zum nächsten Apfel, reißt davor das Maul auf, blinzelt, züngelt und erschrickt am Hindernis.
  kopf(x,st,j,z,hx,hy,t,ich,farbe,platz,fein){
    const w=this.winkel(z,t),D=SN_DIR[z.d===null?0:z.d],R=ich?8.8:8,f=st.f||[],s=Saft.feder('sn'+j,300);
    let auf=0,nah=1e9,bx=D[0],by=D[1];
    for(let n=0;n<f.length;n++){const dx=snX(f[n])-hx,dy=snY(f[n])-hy;if(dx>110||dx<-110||dy>110||dy<-110)continue;const d=Math.hypot(dx,dy);
      if(d<nah){nah=d;if(d<110&&d>1){bx=dx/d;by=dy/d;}}
      if(d<44&&(dx*D[0]+dy*D[1])>d*.95)auf=Math.max(auf,1-Math.max(0,d-14)/30);}
    const biss=t-z.biss,schreck=t-z.stups<420;
    if(biss<150)auf=biss<70?1:1-(biss-70)/80;
    const cos=Math.cos(w),sin=Math.sin(w),lx=bx*cos+by*sin,ly=-bx*sin+by*cos,mund=auf*.72;   // Blick in Kopfrichtung umgerechnet
    x.save();x.translate(hx,hy);x.rotate(w);x.scale(1+s,1-s);
    const form=r=>{x.beginPath();if(mund>.04){x.moveTo(r*.15,0);x.arc(0,0,r,mund,Math.PI*2-mund);x.closePath();}else x.arc(0,0,r,0,7);};
    const zeit=(t+platz*700)%2300;
    if(fein&&auf<.05&&zeit<260){const a=Math.sin(zeit/260*Math.PI)*6;x.strokeStyle='#ff5d7a';x.lineWidth=1.5;x.beginPath();x.moveTo(R,0);x.lineTo(R+a,0);x.lineTo(R+a+2,-1.8);x.moveTo(R+a,0);x.lineTo(R+a+2,1.8);x.stroke();}
    if(mund>.04){x.fillStyle='#5c1226';x.beginPath();x.arc(0,0,R-.8,0,7);x.fill();x.fillStyle='#ff7d92';x.beginPath();x.arc(R*.42,0,R*.3,0,7);x.fill();}
    x.lineWidth=ich?4:3.4;x.strokeStyle=ich?'#fff':'rgba(3,7,14,.8)';form(R);x.stroke();
    if(!fein){x.fillStyle=farbe;form(R);x.fill();}
    else{x.fillStyle=snFarbe(farbe,-.42);form(R);x.fill();
    x.fillStyle=farbe;x.save();x.translate(-.8*(cos+sin),-.8*(cos-sin));form(R-.9);x.fill();x.restore();
    x.fillStyle='rgba(255,255,255,.4)';x.beginPath();x.arc(-3.2*(cos+sin)*.8,-3.6*(cos-sin)*.8,1.9,0,7);x.fill();}
    const zu=(t+platz*1130)%3400<110?.12:1,g=schreck?3.7:3;
    for(let e=-1;e<2;e+=2){const ey=e*(4.1+mund*1.5),ex=1-mund*2.4;
      x.fillStyle='#fff';x.strokeStyle='rgba(8,14,26,.75)';x.lineWidth=.8;x.beginPath();x.ellipse(ex,ey,g,g*zu,0,0,7);x.fill();x.stroke();
      if(zu===1){x.fillStyle='#0b1220';x.beginPath();x.arc(ex+lx*1.25,ey+ly*1.25,schreck?1.1:1.75,0,7);x.fill();}}
    x.restore();
  },
  // Ein Garten bei Mondlicht (Licht von links oben): Boden, Gras, Steine, Mauern und Portale einmal zeichnen und als Bild behalten
  grund(cv,lv,W,H){
    const boden=Bild.img('sn_boden'),G=this._grund;
    if(G&&G.lv===lv&&G.w===cv.width&&G.h===cv.height&&G.boden===!!boden)return G.c;
    const f=cv.width/W,rand=Math.round(SN_RAND*f),c=G?G.c:document.createElement('canvas');c.width=cv.width+2*rand;c.height=cv.height+2*rand;
    const x=c.getContext('2d'),K=snKarte(lv);this._grund={c,lv,w:cv.width,h:cv.height,boden:!!boden,rand};
    x.setTransform(f,0,0,cv.height/H,rand,rand);x.fillStyle='#0b1a1c';x.fillRect(-SN_RAND,-SN_RAND,W+2*SN_RAND,H+2*SN_RAND);
    if(boden)x.drawImage(boden,0,0,W,H);
    else{x.fillStyle='rgba(90,167,255,.06)';for(let r=0;r<SN_R;r++)for(let q=(r%2);q<SN_C;q+=2)x.fillRect(q*15,r*15,15,15);}
    const m=x.createRadialGradient(W*.2,-H*.1,10,W*.2,-H*.1,W*.95);m.addColorStop(0,'rgba(176,220,214,.22)');m.addColorStop(.5,'rgba(110,170,160,.07)');m.addColorStop(1,'rgba(0,6,12,.3)');x.fillStyle=m;x.fillRect(0,0,W,H);
    let saat=7+lv*13;const zf=()=>(saat=(saat*16807)%2147483647)/2147483647;x.lineCap='round';
    for(let n=0;n<95;n++){const a=zf()*W,b=8+zf()*(H-8),h=4+zf()*5;x.strokeStyle=n%3?'rgba(108,176,134,.3)':'rgba(66,128,104,.42)';x.lineWidth=1.1;   // Grasbüschel
      for(let e=-1;e<2;e++){x.beginPath();x.moveTo(a+e*1.4,b);x.quadraticCurveTo(a+e*2,b-h*.6,a+e*3.4,b-h*(e?.8:1));x.stroke();}}
    for(let n=0;n<16;n++){const a=zf()*W,b=zf()*H,r=1.6+zf()*2;x.fillStyle='rgba(0,6,10,.3)';x.beginPath();x.ellipse(a+1,b+1.2,r*1.4,r,0,0,7);x.fill();x.fillStyle='rgba(126,150,160,.38)';x.beginPath();x.ellipse(a,b,r*1.3,r*.85,0,0,7);x.fill();}
    for(let n=0;n<15;n++){const a=zf()*W,b=zf()*H;x.fillStyle='rgba(190,208,255,.34)';for(let e=0;e<5;e++){x.beginPath();x.arc(a+Math.cos(e*1.257)*1.7,b+Math.sin(e*1.257)*1.7,1.05,0,7);x.fill();}x.fillStyle='rgba(255,240,190,.5)';x.beginPath();x.arc(a,b,.8,0,7);x.fill();}
    x.strokeStyle='rgba(2,8,10,.55)';x.lineWidth=7;x.strokeRect(0,0,W,H);x.strokeStyle='rgba(150,204,186,.55)';x.lineWidth=2;x.strokeRect(1,1,W-2,H-2);   // die Kante des Feldes ist zu sehen
    x.fillStyle='rgba(2,8,12,.42)';K.wand.forEach(i=>x.fillRect(i%SN_C*15+4,Math.floor(i/SN_C)*15+5,15,15));
    K.wand.forEach(i=>{const a=i%SN_C*15,b=Math.floor(i/SN_C)*15,h=(i*37%5-2)*4;x.fillStyle='#24324c';x.fillRect(a,b,15,15);
      x.fillStyle='rgb('+(88+h)+','+(108+h)+','+(146+h)+')';x.fillRect(a+.7,b+.7,13.6,13.2);x.fillStyle='rgba(214,230,255,.42)';x.fillRect(a+.7,b+.7,13.6,2.2);x.fillRect(a+.7,b+.7,1.6,13.2);
      x.fillStyle='rgba(12,20,36,.4)';x.fillRect(a+.7,b+11.6,13.6,2.3);if(i*53%7<2){x.fillStyle='rgba(98,166,120,.55)';x.beginPath();x.ellipse(a+5+i%4,b+2.2,3.6,1.6,0,0,7);x.fill();}});
    this.jePortal(lv,(cx,cy,f)=>{const g=x.createRadialGradient(cx,cy,2,cx,cy,17);g.addColorStop(0,f);g.addColorStop(1,'rgba(0,0,0,0)');
      x.globalAlpha=.6;x.fillStyle=g;x.beginPath();x.arc(cx,cy,17,0,7);x.fill();x.globalAlpha=1;x.fillStyle='#060a14';x.beginPath();x.arc(cx,cy,7,0,7);x.fill();x.strokeStyle=f;x.lineWidth=2.5;x.stroke();});
    return c;
  },
  jePortal(lv,f){const P=(SN_LEVEL[lv]||SN_LEVEL[0]).p||SN_OHNE;
    for(let n=0;n<P.length;n++)for(let e=0;e<2;e++)f((P[n][e][0]+.5)*15,(P[n][e][1]+.5)*15,n?'#ff8a5f':'#5aa7ff');},
  // Tore: gold gefüllt (zu) oder nur umrandet (offen); in den letzten SN_TOR_WARN Schritten vor dem Schließen blinkt das offene
  zeichneTore(x,st,t){
    const lv=st.lv|0,T=(SN_LEVEL[lv]||SN_LEVEL[0]).t||SN_OHNE;
    const blink=SN_TOR_TAKT-((st.n||0)%SN_TOR_TAKT)<=SN_TOR_WARN&&Math.floor(t/180)%2===0;
    const zug=SAFT_RUHIG?1:Ease.raus(Math.min(1,(t-this.tTor)/240));       // schiebt sich von beiden Seiten zu; gesperrt ist es ab dem ersten Bild
    for(let k=0;k<T.length;k++){const a=T[k][0]*15,b=T[k][1]*15,w=T[k][2]*15,h=T[k][3]*15;
      if(snTorZu(st,k)){x.fillStyle='rgba(255,209,102,.45)';x.fillRect(a,b+1,w,h-2);
        const m=w/2*zug;x.fillStyle='rgba(2,8,12,.4)';x.fillRect(a+2,b+4,w,h-2);
        for(let e=0;e<2;e++){const l=e?a+w-m:a;x.fillStyle='#e0ac3c';x.fillRect(l,b+1,m,h-2);x.fillStyle='#ffe09a';x.fillRect(l,b+1,m,3);x.fillStyle='#8f6718';x.fillRect(l,b+h-4,m,3);}
        x.fillStyle='rgba(60,40,0,.45)';for(let q=a+4;q<a+w;q+=15)if(q-a+7<m||a+w-q<m)x.fillRect(q,b+4,7,h-8);}
      else{x.strokeStyle=blink?'#ffd166':'rgba(255,209,102,.4)';x.lineWidth=blink?3:1.5;x.setLineDash(SN_TORSTRICH);x.strokeRect(a+1.5,b+1.5,w-3,h-3);x.setLineDash(SN_OHNE);}}
    this.jePortal(lv,(cx,cy)=>{const w=t/300;x.strokeStyle='#fff';x.lineWidth=1.8;x.beginPath();x.arc(cx,cy,4.2,w,w+2);x.stroke();x.beginPath();x.arc(cx,cy,4.2,w+3.14,w+5.14);x.stroke();});
  },
  onLeave(){this.punkte();},
  destroy(){if(this.raf)cancelAnimationFrame(this.raf);this.raf=0;clearInterval(this.takt);this.takt=0;}
};
addEventListener('keydown',e=>{
  if(gameId!=='schlange')return;
  const k=String(e.key||''),m={ArrowUp:0,ArrowRight:1,ArrowDown:2,ArrowLeft:3,w:0,d:1,s:2,a:3}[k.length===1?k.toLowerCase():k];   // v16.61: auch mit Feststelltaste
  if(m!==undefined){if(!e.repeat)gSchlange.richtung(m);e.preventDefault();}
});
(function(){                                          // v16.61 Joypad: Wischen ohne Abheben, Steuerkreuz statt Knopfreihe
  const cv=$('sn-cv'),pad=$('sn-pad');
  if(typeof Joypad==='undefined'||!cv||typeof cv.addEventListener!=='function')return;
  snJp.wischen(cv,{schwelle:16,aktiv:()=>gameId==='schlange',onDir:d=>gSchlange.richtung(d)});
  if(pad&&pad.classList&&typeof pad.classList.add==='function')snJp.kreuz(pad,{onDir:d=>{if(gameId==='schlange')gSchlange.richtung(d);}});
  snJp.beiWechsel(()=>{if(game===gSchlange)gSchlange.hinweis();});
})();

registerGame('schlange',gSchlange);
// ── Bot (v16.62 Charakter je Kader, S10; Nachtauftrag 22.12.: denkt in jedem Schritt) ──
// Vorher entschied der Bot nur alle 120 bis 700 ms und fuhr dadurch am Apfel vorbei: Robo fraß 4 Äpfel in 90 s.
// Jetzt sieht er den Weg in jedem Schritt, und die Stufe zeigt sich in menschlichen Fehlern:
//  such: so viele Schritte schaut er nach einem Apfel umher und fährt geradeaus · spaet: Anteil verspäteter Abbiegungen ·
//  blind: Anteil übersehener Abbiegungen (3 Schritte) · raum: meidet Sackgassen · abstand: hält so viele Felder von fremden Köpfen
//  Pieps: Tunnelblick, träumt und stößt an · Kuno: gemächlich, vorsichtig · Flinka: flott und riskant · Robo: präzise ·
//  Omega: passt sich an, hinten fährt er ohne Pausen, vorn vorsichtig
const SN_BOT_ART={1:{such:110,spaet:.35,blind:.25},2:{such:42,spaet:.12,blind:.03,raum:1,abstand:4},3:{such:24,spaet:.22,blind:.08},
  4:{such:19,spaet:.05,blind:.01,raum:1},5:{hinten:{such:9,spaet:.05,blind:.01,raum:1},vorn:{such:14,spaet:.03,blind:.005,raum:1,abstand:3}}};
// Weg über freie Felder (Mauern, Tore, Portale wie im Spiel): Richtung zum nächsten erreichbaren Apfel, sonst zum meisten Raum
function snWeg(st,j,P,ohneFutter){
  const k=st.sn[j],zu=new Set(),erst=new Map(),q=[],f=new Set(ohneFutter?[]:st.f);let ziel=-1;
  for(const o in st.sn){const b=st.sn[o];for(let n=0;n<b.length-1;n++)zu.add(b[n]);
    if(P.abstand&&o!==j&&b.length)for(let i=0;i<SN_C*SN_R;i++)if(Math.abs(i%SN_C-b[0]%SN_C)+Math.abs(Math.floor(i/SN_C)-Math.floor(b[0]/SN_C))<P.abstand-1)zu.add(i);}
  [0,1,3].forEach(n=>{const d=(st.dir[j]+n)%4,i=snZiel(st,k[0],d);if(i>=0&&!zu.has(i)&&!erst.has(i)){erst.set(i,d);q.push(i);}});
  for(let a=0;a<q.length&&a<400;a++){const i=q[a],e=erst.get(i);
    if(ziel<0&&f.has(i))ziel=e;if(ziel>=0)break;
    for(let d=0;d<4;d++){const n=snZiel(st,i,d);if(n>=0&&!zu.has(n)&&!erst.has(n)){erst.set(n,e);q.push(n);}}}
  if(ziel>=0&&!P.raum)return ziel;
  // Platz hinter jeder Richtung einzeln fluten: Wer hineinfährt, muss mit seiner ganzen Länge Platz haben
  const platz=d=>{const a=snZiel(st,k[0],d);if(a<0||zu.has(a))return 0;const g=new Set([a]),s=[a],soll=k.length+4;
    while(s.length&&g.size<soll){const i=s.shift();for(let e=0;e<4;e++){const n=snZiel(st,i,e);if(n>=0&&!zu.has(n)&&!g.has(n)){g.add(n);s.push(n);}}}return Math.min(g.size,soll);};
  if(ziel>=0&&platz(ziel)>k.length)return ziel;
  let best=st.dir[j],w=platz(best);[1,3].forEach(n=>{const d=(st.dir[j]+n)%4,r=platz(d);if(r>w){w=r;best=d;}});return best;
}
function botSchlange(){
  const m=botMerk,st=gSchlange.st;
  if(!gSchlange.lauf||gSchlange.over||!st||!st.sn||!st.sn.bot||!st.sn.bot.length)return;
  if(m.snN===st.n)return;m.snN=st.n;                    // einmal je Schritt
  const k=st.sn.bot,d0=st.dir.bot,ich=st.pk.bot||0;let P=SN_BOT_ART[soloStufe]||SN_BOT_ART[2];
  if(P.vorn){let max=0;for(const j in st.pk)if(j!=='bot')max=Math.max(max,st.pk[j]||0);P=ich>max?P.vorn:P.hinten;}
  if(ich>(m.snPk||0))m.snSuch=P.such;m.snPk=ich;
  if(m.snSpaet>0){m.snSpaet--;return;}
  const vor=snZiel(st,k[0],d0);let frei=vor>=0;for(const j in st.sn)if(frei&&st.sn[j].indexOf(vor)>=0)frei=false;
  let d=d0;
  if(m.snSuch>0){m.snSuch--;if(!frei)d=snWeg(st,'bot',P,true);}else d=snWeg(st,'bot',P);
  if(d===d0)return;
  if(Math.random()<P.blind){m.snSpaet=3;return;}
  if(Math.random()<P.spaet){m.snSpaet=Math.random()<.7?0:1;return;}
  botRt({t:'sd',d});
}
