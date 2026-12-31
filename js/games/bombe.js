/* ════════════ SPIEL · ZAHLENBOMBE (2–8 · ruhiger Weg reicht) ══════════════
   v16.12 (Zero 12.12.: „Ja, weiter“ zu den neuen Spielen, PLAN_ARENA_V16 Teil 3), Umbau Nacht 22.12.2026.
   Eine Kopfrechen-Kette: Wer die Bombe hält, rechnet mit der letzten Zahl weiter („19 − 4 = ?“). Richtig → +1, die
   Bombe fliegt zum Nächsten. Daneben → die richtige Zahl wird gezeigt, neue Aufgabe, die Bombe bleibt.
   Alle anderen rechnen dieselbe Aufgabe mit: richtig, bevor sie weiterfliegt → ebenfalls +1.
   Die Zündschnur (25–45 s) kennt nur der Gastgeber; gegen Ende glüht die Bombe. Beim Knall verliert niemand etwas,
   aber wer sie gerade nicht hält, ist in Sicherheit: +5. 3 Runden.
   Netz: Der Gastgeber trägt Halter, Aufgabe, seq, pkt und ok (wer die laufende Aufgabe schon hat). Gäste senden
   {fr:2, seq, ant, ms} als Halter und mit:[[seq,ant,ms],…] als Mitrechnende; ms = Rechenzeit auf ihrem Gerät. Was über ms
   hinaus verging, war die Leitung: Sie brennt nicht an der Zündschnur (lauf). Sitzt ein Gerät ohne fr im Raum (bis
   v16.98), rechnet niemand mit (L.mit 0), es gilt die alte Reihe; ein alter Gastgeber kennt mit nicht, dann ebenso. */
const BO_RUNDEN=3,BO_SICHER=5,BO_KNAPP=600,BO_FRIST=20000,BO_FRIST_NEU=12000,BO_FRIST_KURZ=5000;
// Frist: so lange darf eine Aufgabe liegen, wenn mindestens zwei Kinder da sind. NEU gilt, solange ein Gerät noch nie geantwortet hat,
// KURZ, wenn es danach weiter schweigt. Wer schon gerechnet hat, denkt vielleicht nur nach und behält die lange Frist.
function boAufgabe(n){                                  // nächste Aufgabe aus der Kettenzahl n (0–100)
  const ops=[];
  for(let k=0;k<3;k++){const b=2+Math.floor(Math.random()*11);if(n+b<=100)ops.push(['+',b]);if(n-b>=0)ops.push(['−',b]);}
  if(n>=2&&n<=50)ops.push(['·',2]);
  if(n>=2&&n%2===0)ops.push([':',2]);
  if(n>=3&&n<=33&&Math.random()<.4)ops.push(['·',3]);
  const [op,b]=ops[Math.floor(Math.random()*ops.length)]||['+',3];
  const erg=op==='+'?n+b:op==='−'?n-b:op==='·'?n*b:n/b;
  return {n,op,b,erg};
}
// Spielart „Leicht oder schwer?“ (Zero 22.12.): Zu jeder Zahl gehören zwei Aufgaben, jedes Kind nimmt eine davon, auch wer nur mitrechnet.
// Leicht 1 Punkt, schwer 3, in Sicherheit +10. Die Werte sind so gewählt, dass keine Wahl immer die bessere ist (_tests/bombe_sim.js wahl).
// Netz: L.auf ist die leichte, L.auf2 die schwere Aufgabe; Antworten tragen dahinter w (1 = schwer).
const BO_WAHL_P=[1,3],BO_WAHL_SICHER=10,BO_SCHWER_MAL=2.7;   // SCHWER_MAL: so viel länger rechnen Bots und Modellkinder an der schweren
const BOMBE_LEVEL=[{id:'B1',name:'Klassisch',text:'Rechnen und schnell weitergeben',kapitel:'Spielart',ohneSterne:true},
  {id:'B2',name:'Leicht oder schwer?',ab:16101,text:'Leicht 1 Punkt, schwer 3 Punkte',kapitel:'Spielart',ohneSterne:true}];
function boPaar(n){                                     // [leicht, schwer] aus derselben Kettenzahl, mit verschiedenen Ergebnissen
  const w=(a,b)=>a+Math.floor(Math.random()*(b-a+1)),mach=(op,b)=>({n,op,b,erg:op==='+'?n+b:op==='−'?n-b:op==='·'?n*b:n/b}),aus=O=>O[Math.floor(Math.random()*O.length)];
  const L=[],S=[];
  for(let b=2;b<=9;b++){if(n+b<=100)L.push(['+',b]);if(n-b>=0)L.push(['−',b]);}
  if(n>=2&&n<=20)L.push(['·',2],['·',2]);if(n>=2&&n<=20&&n%2===0)L.push([':',2],[':',2]);
  for(let b=13;b<=68;b++){if(b%10===0)continue;           // schwer: zweistellig mit Übertrag, dazu Einmaleins-Schritte
    if(n+b<=100&&n%10+b%10>10)S.push(['+',b]);if(n-b>=0&&n%10<b%10)S.push(['−',b]);}
  for(const b of[3,4,5,6])if(n*b<=100&&n>10)S.push(['·',b],['·',b],['·',b]);
  for(const b of[3,4,6,7,8])if(n>24&&n%b===0)S.push([':',b],[':',b],[':',b]);
  if(!S.length)for(let b=w(13,19);b<=68&&!S.length;b++){if(b%10&&n+b<=100)S.push(['+',b]);else if(b%10&&n-b>=0)S.push(['−',b]);}
  const s=mach(...aus(S));let l=mach(...aus(L));for(let i=0;l.erg===s.erg&&i<20;i++)l=mach(...aus(L));
  return [l,s];
}
// Punkte auf der Bühne: Plätze im Kreis, ich sitze immer unten. Liefert [links %, oben %] je Platz.
function boPlatz(i,n){const w=i/n*2*Math.PI;return [50-Math.sin(w)*40,49+Math.cos(w)*36];}
const gBombe={
  buehne:'form',title:'💣 Zahlenbombe',level:BOMBE_LEVEL,levelFrei:()=>true,alleinLevel:()=>true,
  w:0,                                                 // meine Wahl (0 leicht, 1 schwer), bleibt stehen, bis ich umschalte
  L:null,gen:0,loop:0,_seq:'',_r:0,_knall:0,_ende:false,hostAnt:null,_s:-1,
  mitL:[],hostMit:[],seit:0,fertigSeq:-1,urteilSeq:-1,tickT:0,pktAlt:{},
  auf:{},lat:{},still:{},wach:{},ids:[],
  pl:[],_plaetze:'',heissT:0,_bei:null,serie:0,     // Runde 2, nur Bild und Ton: Köpfe am Tisch, seit wann es glüht, bei wem die Bombe liegt, eigene Serie
  leiter(){const g=isHost?this.L:players['0'];return (g&&g.id==='bombe'&&g.gen===this.gen)?g:null;},
  allein(){return typeof soloAllein!=='undefined'&&!!soloAllein;},
  init(){
    this.gen=spielGen();this._seq='';this._r=0;this._knall=0;this._ende=false;this.hostAnt=null;this._s=-1;
    this.mitL=[];this.hostMit=[];this.seit=0;this.fertigSeq=-1;this.urteilSeq=-1;this.tickT=0;this.pktAlt={};
    this.auf={};this.lat={};this.still={};this.wach={};this.ids=[];this.neuDa=false;
    this.pl=[];this._plaetze='';this.heissT=0;this._bei=null;this.serie=0;this.w=0;
    if(typeof botBombe==='function')botBombe=botBombeMit;   // der Bot, der mitrechnet, steht unten in dieser Datei
    if(isHost){this.L={id:'bombe',gen:this.gen,r:0,phase:'start',t:now(),pkt:{},seq:0,mit:0,ok:[],...(levelWahl()===1?{wahl:1}:{})};this.pub();}
    else publishG({id:'bombe',gen:this.gen,fr:2,seq:-1,ant:null});
    $('bo-input').value='';$('bo-input').disabled=true;$('bo-aufg').textContent='';$('bo-halter').textContent='';
    $('bo-runde').textContent='';$('bo-info').textContent='Gleich geht es los …';
    $('bo-ein').className='boein aus';$('g-bombe').className='';$('bo-bombe').className='bobombe weg';$('bo-licht').style.opacity=0;boBild();this.sitze({pkt:{},ok:[]});
    clearInterval(this.loop);this.loop=setInterval(()=>this.takt(),150);
  },
  takt(){if(isHost)this.leite();this.folge();this.ticken();},
  // ── Gastgeber ──
  pub(){const L={...this.L};delete L.zuend;delete L.glut;publishG({...L,ok:L.ok.slice(),pkt:{...L.pkt}});},   // die Zündzeit bleibt hier
  gast(j){return j===myJid||j==='bot'?null:players[j];},
  mitErlaubt(){return !this.allein()&&!orderIds().some(j=>{const g=this.gast(j);return g&&g.id==='bombe'&&g.gen===this.L.gen&&!g.fr;});},
  leitung(j){                                          // geschätzte Laufzeit hin und zurück in ms
    if(j===myJid||j==='bot')return 0;
    if(this.lat[j]!=null)return this.lat[j];
    const P=typeof peers!=='undefined'&&peers[j];return P&&P.mode==='poll'?3000:0;
  },
  neueAufgabe(n){
    const L=this.L;if(L.wahl)[L.auf,L.auf2]=boPaar(n);else L.auf=boAufgabe(n);L.seq++;L.zt=now();L.ok=[];L.mit=this.mitErlaubt()?1:0;
    this.auf[L.seq]={erg:L.auf.erg,erg2:L.wahl?L.auf2.erg:null,h:L.halter,ms:{},w:{},grenze:null};
    this.gutschrift=this.leitung(L.halter);L.gut=(L.gut||0)+this.gutschrift;
  },
  wert(w){return this.L.wahl?BO_WAHL_P[w?1:0]:1;},
  sicherP(L){return L.wahl?BO_WAHL_SICHER:BO_SICHER;},
  lauf(t){return t-this.L.t-(this.L.gut||0);},         // so lange brennt die Zündschnur schon, ohne Leitungszeit
  da(j){const g=this.gast(j);return !g||(g.id==='bombe'&&g.gen===this.L.gen);},   // sitzt wirklich im Spiel
  naechster(wer){                                      // im Kreis weiter; wer den Platz verließ oder woanders ist, wird übersprungen
    const ids=orderIds(),alt=this.ids.includes(wer)?this.ids:ids,i=alt.indexOf(wer);
    const reihe=alt.slice(i+1).concat(alt.slice(0,Math.max(0,i))).filter(j=>ids.includes(j));
    return reihe.find(j=>this.da(j))||reihe[0]||(ids.includes(wer)?wer:ids[0]);
  },
  neueRunde(){
    const L=this.L,ids=orderIds();
    L.r++;L.phase='lauf';L.t=now();L.gut=0;L.zuend=25000+Math.random()*20000;L.glut=L.zuend*(0.6+Math.random()*0.18);L.heiss=false;
    this.auf={};this.ids=ids.slice();
    const wach=ids.filter(j=>!this.still[j]);
    L.halter=(wach.length?wach:ids)[Math.floor(Math.random()*(wach.length||ids.length))];
    L.letzt=null;L.wink=null;this.neueAufgabe(5+Math.floor(Math.random()*40));
    this.pub();
  },
  // Mitrechnen: jede Aufgabe zählt je Kind einmal. Den Haken gibt es sofort, den Punkt, wenn die Aufgabe vorbei ist: Es zählt die
  // Rechenzeit auf dem Gerät gegen die des Halters, nicht die Ankunft. So hat der ruhige Weg (Sekunden) keinen Nachteil.
  zaehleMit(){
    const L=this.L;let neu=false;
    for(const j of orderIds()){
      const g=j===myJid?{gen:L.gen,mit:this.hostMit}:players[j];
      if(!g||g.gen!==L.gen||!Array.isArray(g.mit))continue;
      for(const x of g.mit){
        const A=Array.isArray(x)&&this.auf[x[0]];const w=A&&A.erg2!=null&&x[3]===1?1:0;if(!A||A.h===j||A.ms[j]!=null||+x[1]!==(w?A.erg2:A.erg))continue;
        A.w[j]=w;A.ms[j]=x[2]>=0?+x[2]:0;this.still[j]=0;this.wach[j]=1;neu=true;
        if(x[0]===L.seq)L.ok.push(j);
        if(A.grenze!=null&&A.ms[j]<=A.grenze)L.pkt[j]=(L.pkt[j]||0)+this.wert(w);}   // kam über die Leitung erst nach dem Weiterflug
    }
    return neu;
  },
  aufgabeZu(grenze){                                   // die laufende Aufgabe ist vorbei: Mitrechner bis zu dieser Rechenzeit bekommen ihren Punkt
    const L=this.L,A=this.auf[L.seq];if(!A||A.grenze!=null)return;
    A.grenze=grenze;for(const j in A.ms)if(A.ms[j]<=grenze)L.pkt[j]=(L.pkt[j]||0)+this.wert(A.w[j]);
  },
  leite(){
    const L=this.L;if(!L)return;const t=now();
    if(L.phase==='start'&&t-L.t>1500){this.neueRunde();return;}
    if(L.phase==='lauf'||L.phase==='knall'){
      if(L.phase==='lauf'&&L.mit&&!this.mitErlaubt()){L.mit=0;this.pub();}
      if(this.zaehleMit())this.pub();
    }
    if(L.phase==='lauf'){
      const ids=orderIds();
      if(!ids.includes(L.halter)){                      // Halter ging weg: die Aufgabe geht im Kreis weiter
        L.halter=this.naechster(L.halter);L.letzt=null;this.neueAufgabe(L.auf.n);this.pub();return;}
      if(ids.some(j=>!this.ids.includes(j)))this.ids=ids.slice();
      if(!L.heiss&&this.lauf(t)>L.glut){L.heiss=true;this.pub();}
      if(this.lauf(t)>=L.zuend){this.knall(t);return;}
      const g=L.halter===myJid?(this.hostAnt&&{id:'bombe',...this.hostAnt}):players[L.halter];
      if(g&&g.id==='bombe'&&g.gen===L.gen&&g.seq===L.seq&&g.ant!=null&&g.ant!==''){this.werte(+g.ant,g.ms,t,L.wahl&&g.w===1?1:0);return;}
      this.frist(t);
    }
    if(L.phase==='knall'&&t-L.t>3500){
      if(L.r>=BO_RUNDEN){L.phase='ende';L.seq++;this.pub();}
      else this.neueRunde();
    }
  },
  werte(ant,ms,t,w){
    const L=this.L,wer=L.halter,a=w?L.auf2:L.auf,richtig=ant===a.erg,A=this.auf[L.seq]||{ms:{},w:{},grenze:0};
    if(wer!==myJid&&wer!=='bot'&&ms>=0){                // Leitung messen und die Gutschrift dieses Zugs berichtigen
      const l=Math.max(0,Math.min(5000,t-L.zt-ms));this.lat[wer]=this.lat[wer]==null?l:(this.lat[wer]+l)/2;L.gut+=l-(this.gutschrift||0);}
    this.still[wer]=0;this.wach[wer]=1;
    this.aufgabeZu((ms>=0?ms:t-L.zt)+BO_KNAPP);
    if(richtig){L.pkt[wer]=(L.pkt[wer]||0)+this.wert(w);L.halter=this.naechster(wer);}
    L.letzt={wer,richtig,auf:a,ant,ok:Object.keys(A.ms).filter(j=>A.ms[j]<=A.grenze)};L.wink=null;
    this.neueAufgabe(a.erg);this.pub();
  },
  // Antwortet niemand (Gerät schläft, Kind träumt), gibt es nach der Frist eine neue Aufgabe, danach fliegt die Bombe weiter
  frist(t){
    const L=this.L,wer=L.halter,ids=orderIds();if(ids.filter(j=>j!=='bot').length<2)return;
    const s=this.still[wer]||0,fremd=!this.da(wer),max=fremd?BO_FRIST_KURZ:this.wach[wer]?BO_FRIST:s>1?BO_FRIST_KURZ:BO_FRIST_NEU;
    if(t-L.zt-this.leitung(wer)<max)return;
    this.aufgabeZu(1e9);this.still[wer]=s+1;L.letzt=null;L.wink={j:wer,weg:!!(s||fremd),auf:L.auf};
    if(s||fremd)L.halter=this.naechster(wer);
    this.neueAufgabe(L.auf.erg);this.pub();
  },
  knall(t){
    const L=this.L;this.aufgabeZu(1e9);L.phase='knall';L.t=t;L.seq++;L.sicher=[];
    if(orderIds().length>1)for(const j of orderIds())if(j!==L.halter&&this.da(j)&&(this.still[j]||0)<2){L.pkt[j]=(L.pkt[j]||0)+this.sicherP(L);L.sicher.push(j);}
    this.pub();
  },
  // ── alle ──
  folge(){
    const L=this.leiter();if(!L)return;
    const ok=L.ok||[],key=L.seq+'/'+L.phase+(L.heiss?1:0)+ok.join()+JSON.stringify(L.pkt)+orderIds().join()+(L.mit||0);   // Glühen, Punkte und Mitrechner kommen ohne neue seq (die würde die offene Antwort entwerten)
    if(key===this._seq)return;
    this._seq=key;
    const neuSeq=L.seq!==this._s,alt=this._s===-1&&L.seq>0;this._s=L.seq;   // alt: Neuladen oder Nachzügler, für Vergangenes kein Ton und kein Feuerwerk
    const ich=L.halter===myJid,lauf=L.phase==='lauf',mit=lauf&&!ich&&!!L.mit&&orderIds().includes(myJid),info=$('bo-info');
    if(L.r)$('bo-runde').textContent='Runde '+L.r+' von '+BO_RUNDEN;
    $('g-bombe').className=(L.wahl&&lauf?'bo-zwei ':'')+(L.heiss&&lauf?'bo-heiss ':'')+(ich&&lauf?'bo-ich ':'')+(L.phase==='knall'?'bo-knall':'');
    this.sitze(L);
    if(lauf){
      if(neuSeq){
        this.seit=now();$('bo-input').value='';
        $('bo-aufg').textContent=L.auf.n+' '+L.auf.op+' '+L.auf.b+' = ?';Regung.los($('bo-aufg'),'plopp',{dauer:220});
        if(L.wahl){this.karten(L);Regung.los($('bo-wahl'),'plopp',{dauer:220});}
        if(L.letzt)this.urteil(L.letzt);
        else info.textContent=L.wink?(L.wink.weg?(L.wink.j===myJid?'Deine Bombe ist weitergeflogen.':'Weiter geht es bei '+(ich?'dir':nameOf(L.halter))+'!'):L.wink.auf.n+' '+L.wink.auf.op+' '+L.wink.auf.b+' = '+L.wink.auf.erg+'. Neue Aufgabe!')
          :L.wahl?(ich?'Du entscheidest. Die Lunte brennt!':'Such dir eine aus und rechne mit!'):this.allein()?'Schnell rechnen, bevor es knallt!':ich?'Rechne schnell und wirf sie weiter!':mit?'Rechne mit. Jede richtige Aufgabe zählt!':'Pass auf, gleich kommt sie zu dir!';
        if(ich)Regung.los($('bo-halter'),'puls');
        if(this._r!==L.r){this._r=L.r;this.heissT=0;this._bei=null;if(!alt)this.zuenden(L.halter);}
      }
      const fertig=this.fertigSeq===L.seq||ok.includes(myJid);
      $('bo-halter').textContent=ich?'Du hast die Bombe!':nameOf(L.halter)+' hat die Bombe';
      $('bo-input').disabled=!(ich||mit)||fertig;
      if(L.heiss&&!this.heissT){this.heissT=now();if(!alt){Klang.fein('zuend',{vol:0.5,hoehe:1.25,sonst:()=>Klang.tipp()});Regung.los($('bo-bombe'),'plopp');}}
      $('bo-ein').className='boein'+(ich?' halter':mit?' mit':' aus')+(fertig?' fertig':'');
      this.bombeZu(L.halter,L);
    }
    if(L.phase==='knall'&&this._knall!==L.r){
      this._knall=L.r;
      $('bo-ein').className='boein aus';$('bo-input').disabled=true;$('bo-input').value='';
      $('bo-aufg').textContent='💥 PUFF!';$('bo-halter').textContent='';
      const s=L.sicher||[];
      info.textContent=ich?'Bei dir geplatzt. Nur Ruß, keine Sorge!':'Bei '+nameOf(L.halter)+' geplatzt.'+(s.includes(myJid)?' Du bist in Sicherheit: +'+this.sicherP(L):'');
      BotFig.pech(L.halter);this.knallen(L,alt);
    }
    if(L.phase==='ende'&&!this._ende)this.schluss(L);
  },
  urteil(x){                                           // was eben geschah; das eigene Ergebnis war schon beim Tippen zu hören
    const info=$('bo-info'),a=x.auf,gehoert=this.urteilSeq===this._s-1;
    if(this.fertigSeq===this._s-1&&x.wer!==myJid&&x.ok&&!x.ok.includes(myJid)){info.textContent='Knapp! '+nameOf(x.wer)+' war schneller.';return;}
    if(x.richtig){
      if(x.wer===myJid&&!gehoert)this.klangRichtig();
      BotFig.punkt(x.wer);
      info.textContent=x.wer===myJid?(this.allein()?'Richtig! Weiter damit!':'Richtig! Weg ist sie!'):nameOf(x.wer)+' wirft weiter!';
    }else{
      if(!gehoert)this.verpuffen(x.wer===myJid);
      info.textContent=(x.wer===myJid?'Fast! ':'')+a.n+' '+a.op+' '+a.b+' = '+a.erg+(x.wer===myJid?'':'. Neue Aufgabe!');
    }
  },
  schluss(L){
    this._ende=true;clearInterval(this.loop);this.loop=0;
    const st=orderIds().map(j=>({j,p:L.pkt[j]||0})).sort((a,b)=>b.p-a.p),best=st[0];
    if(this.allein()){                                 // v16.55: allein zählt die Bestmarke
      const p=best?best.p:0,f=n=>n+(L.wahl?(n===1?' Punkt':' Punkte'):n===1?' Aufgabe':' Aufgaben'),b=alleinBestmarke(L.wahl?'wahl':'geloest',p,f);
      setTimeout(()=>{if(game===gBombe)showOverlay(b.neu&&b.alt>0?'🎉 Neue Bestmarke!':'💣 '+f(p)+(L.wahl?'!':' gelöst!'),(b.neu&&b.alt>0?f(p)+(L.wahl?'. ':' gelöst. '):'')+b.text);},600);
      return;}
    setTimeout(()=>{if(game!==gBombe)return;           // v16.60 (S1): Gleichstand fair
      ergebnisRang(st,'Du hast die meisten Punkte!',n=>n+' hat die meisten Punkte!',
        st.map(x=>(x.j===myJid?'Du':nameOf(x.j))+': '+x.p).join(', '),L.gen);},600);
  },
  // Plätze im Kreis: Kopf in der Farbe des Kindes, Name, Punkte, Haken für alle, die die laufende Aufgabe schon haben.
  // Die Elemente bleiben stehen und ändern nur, was sich ändert; so läuft jede Bewegung zu Ende.
  reihe(){const ids=orderIds(),i=Math.max(0,ids.indexOf(myJid));return ids.slice(i).concat(ids.slice(0,i));},
  sitze(L){
    const R=this.reihe(),ok=L.ok||[],alt=this.pktAlt,key=R.map(j=>j+nameOf(j)+colorOf(j)).join('|'),knall=L.phase==='knall';
    if(key!==this._plaetze){
      this._plaetze=key;
      $('bo-sitze').innerHTML=R.map((j,i)=>{const [x,y]=boPlatz(i,R.length);
        return '<div class="bositz'+(j===myJid?' ich':'')+'" style="left:'+x.toFixed(1)+'%;top:'+y.toFixed(1)+'%;--c:'+colorOf(j)+';--z:'+(i*0.73%4).toFixed(2)+'s">'
          +'<i class="bokopf"><i class="boaugen"><i></i><i></i></i><i class="bomund"></i><i class="bohat">✓</i></i>'
          +'<b class="boname">'+(j===myJid?'Du':esc(nameOf(j)))+'</b><span class="bopkt">'+((L.pkt||{})[j]||0)+'</span></div>';}).join('');
      this.pl=[...($('bo-sitze').children||[])];
    }
    const h=Math.max(0,R.indexOf(L.halter)),[hx,hy]=boPlatz(h,R.length);
    R.forEach((j,i)=>{
      const p=(L.pkt||{})[j]||0,plus=p-(alt[j]||0),e=this.pl[i];alt[j]=p;if(!e||!e.classList)return;
      const hat=ok.includes(j)&&L.phase==='lauf',hatte=e.classList.contains('hat'),bei=L.halter===j&&L.phase!=='start';
      e.classList.toggle('halter',bei);e.classList.toggle('hat',hat);e.classList.toggle('bang',!!L.heiss&&L.phase==='lauf');
      e.classList.toggle('russ',knall&&bei);e.classList.toggle('froh',knall&&(L.sicher||[]).includes(j));
      if(hat&&!hatte)Regung.los(e.querySelector('.bohat'),'plopp');
      const [x,y]=boPlatz(i,R.length),d=Math.hypot(hx-x,hy-y)||1;   // Blick zur Bombe; wer sie hält, schaut zu ihr hinauf
      e.style.setProperty('--ax',(bei?0:(hx-x)/d).toFixed(2));e.style.setProperty('--ay',(bei?-0.9:(hy-y)/d).toFixed(2));
      const z=e.querySelector('.bopkt');if(z.textContent!==String(p))z.textContent=p;
      if(plus>0&&this.neuDa){Regung.los(z,'plopp');const m=e.querySelector('.boplus');if(m)m.remove();z.insertAdjacentHTML('afterend','<em class="boplus">+'+plus+'</em>');}
    });
    this.neuDa=!!L.r;                                  // beim Einstieg (Neuladen, Nachzügler) keine „+Stand“-Zahlen
  },
  sitz(j){return this.pl[Math.max(0,this.reihe().indexOf(j))];},
  ort(j){const R=this.reihe();return boPlatz(Math.max(0,R.indexOf(j)),R.length);},
  seite(j){return (this.ort(j)[0]-50)/50*0.8;},        // links am Tisch klingt links
  klangRichtig(w){if(w)Klang.fein('richtig',{vol:0.45,streu:0,hoehe:1.5,ab:0,start:0.12});Klang.fein('richtig',{vol:0.6,streu:0,hoehe:[1,1.122,1.26,1.335,1.5][Math.min(4,this.serie)],sonst:()=>Klang.richtig()});this.serie++;},
  verpuffen(ich){                                      // daneben: die Lunte zischt, die Bombe schüttelt sich
    if(ich)this.serie=0;Klang.fein('fehl',{vol:ich?0.6:0.2,sonst:()=>Klang.daneben()});Regung.los($('bo-bombe'),'nein');
  },
  zuenden(j){                                          // neue Runde: die Bombe fällt auf den Tisch, die Lunte brennt an
    Klang.fein('zuend',{vol:0.7,streu:0,pan:this.seite(j),sonst:()=>Klang.countdown(true)});
    this.gleich(()=>{Regung.los($('bo-bombe'),'fallen');},0);
  },
  gleich(f,ms){const g=this.gen;setTimeout(()=>{if(game===gBombe&&this.gen===g)f();},ms);},
  bombeZu(j,L){
    const [x,y]=this.ort(j),b=$('bo-bombe'),li=$('bo-licht'),von=this._bei;
    b.style.left=li.style.left=x.toFixed(1)+'%';b.style.top=li.style.top=y.toFixed(1)+'%';li.style.opacity='';b.style.setProperty('--hc',colorOf(j));
    b.className='bobombe'+(L.heiss?' heiss':'')+(j===myJid?' bei-mir':'')+(von===j&&b.classList.contains('flug')?' flug':'');
    this._bei=j;if(von!=null&&von!==j)this.fliegen(von,j);
  },
  // Wurf außen am Tischrand entlang, damit die neue Aufgabe in der Mitte frei bleibt: Der Werfer holt aus, die Bombe dreht sich und zieht Funken, wer fängt, geht in die Knie
  fliegen(von,j){
    const ring=$('bo-ring'),b=$('bo-bombe'),W=ring.clientWidth||0,H=ring.clientHeight||0,R=this.reihe(),D=430,mir=j===myJid||von===myJid;
    Klang.fein('wurf',{vol:mir?0.5:0.22,pan:this.seite(von),sonst:()=>Klang.tipp()});
    this.gleich(()=>{if(this._bei!==j)return;Klang.fein('fang',{vol:j===myJid?0.75:0.28,pan:this.seite(j),sonst:()=>{if(j===myJid)Klang.zug();}});
      const e=this.sitz(j);if(e)Regung.los(e.querySelector('.bokopf'),'druck',{dauer:260});},D-20);
    if(!R.includes(von)||!Regung.geht(b)||!W||SAFT_RUHIG)return;
    const n=R.length,i0=R.indexOf(von);let di=((R.indexOf(j)-i0)%n+n)%n;if(di>n/2)di-=n;   // kürzerer Weg um den Tisch, bei gegenüber mit der Reihe
    const z=this.ort(j),bahn=q=>{const s=boPlatz(i0+di*q,n),v=1+0.13*Math.sin(Math.PI*q);return [(50+(s[0]-50)*v-z[0])/100*W,(49+(s[1]-49)*v-z[1])/100*H-26*Math.sin(Math.PI*q)];};
    const dr=di>0?-360:360,K=[],Q=[];
    for(let i=0;i<=10;i++){const q=i/10,[x,y]=bahn(q);K.push({translate:x+'px '+y+'px',rotate:dr*q+'deg',scale:1+0.24*Math.sin(Math.PI*q)});Q.push({translate:x+'px '+y+'px'});}
    b.classList.add('flug');this.gleich(()=>b.classList.remove('flug'),D-30);
    b.animate(K,{duration:D,easing:'cubic-bezier(.35,.2,.55,1)'});
    $('bo-licht').animate(Q,{duration:D,easing:'cubic-bezier(.35,.2,.55,1)'});
    const s=this.sitz(von);if(s)Regung.los(s.querySelector('.bokopf'),'huepf',{dauer:300});
    const r=ring.getBoundingClientRect(),x0=r.left+z[0]/100*W,y0=r.top+z[1]/100*H-b.offsetHeight*0.8;
    for(let i=1;i<7;i++)this.gleich(()=>{const [x,y]=bahn(i/7);this.funke(x0+x+(Math.random()-0.5)*18,y0+y,26);},i*D/7);
  },
  funke(x,y,weit){                                     // ein Funken von der Lunte, fällt und verglüht
    const g=3+Math.random()*4,a=Math.random()*6.3;
    Regung.stueck('width:'+g+'px;height:'+g+'px;border-radius:9px;background:'+(Math.random()<0.5?'#fff3c4':'#ffb84d'),
      [{transform:'translate('+x+'px,'+y+'px)',opacity:1},{transform:'translate('+(x+Math.cos(a)*weit)+'px,'+(y+Math.sin(a)*weit*0.6+weit)+'px) scale(.2)',opacity:0}],{duration:380+Math.random()*260,easing:'cubic-bezier(.2,.6,.5,1)'});
  },
  // Knall: Das Ticken setzt aus, die Bombe bläht sich, einen Wimpernschlag später Blitz, Schlag und Rauch zugleich
  knallen(L,alt){
    const b=$('bo-bombe'),j=L.halter,vor=alt||SAFT_RUHIG?0:120;this.bombeZu(j,{...L,heiss:true});this.serie=0;
    if(!alt)Klang.fein('knall',{vol:0.95,streu:0.02,pan:this.seite(j)*0.5,start:vor/1000,sonst:()=>Klang.crash()});
    if(!alt&&(L.sicher||[]).includes(myJid))Klang.fein('sicher',{vol:0.5,streu:0,start:0.75});
    if(vor&&Regung.geht(b))b.animate([{scale:1,filter:'brightness(1)'},{scale:1.35,filter:'brightness(2.2)'}],{duration:vor,easing:'ease-in'});
    const puff=()=>{b.className='bobombe knall';if(alt||SAFT_RUHIG||!Regung.geht(b))return;
      this.zucken($('bo-ring'),'bo-beben');Regung.los($('bo-aufg'),'plopp');
      const r=$('bo-ring').getBoundingClientRect(),[px,py]=this.ort(j),x=r.left+px/100*r.width,y=r.top+py/100*r.height-20,m=Saft.sparsam?0.5:1,mitte=(k,v)=>'translate('+x+'px,'+y+'px) translate(-50%,-50%) scale('+k+')';
      Regung.stueck('width:300px;height:300px;border-radius:50%;background:radial-gradient(closest-side,#fff,#ffe08a 34%,rgba(255,138,60,.55) 62%,transparent)',[{transform:mitte(0.2),opacity:1},{transform:mitte(1.5),opacity:0.9,offset:0.3},{transform:mitte(1.9),opacity:0}],{duration:420,easing:'ease-out'});
      Regung.stueck('width:220px;height:220px;border-radius:50%;border:9px solid #ffe9b8;box-sizing:border-box',[{transform:mitte(0.3),opacity:0.9},{transform:mitte(3.4),opacity:0}],{duration:620,easing:'cubic-bezier(.1,.6,.3,1)'});
      for(let i=0;i<9*m;i++){const a=Math.random()*6.3,w=40+Math.random()*90,g=46+Math.random()*50;   // Rauch steigt auf
        Regung.stueck('width:'+g+'px;height:'+g+'px;border-radius:50%;background:radial-gradient(circle at 38% 32%,#a9a4bd,#5b5673 70%)',
          [{transform:'translate('+(x-g/2)+'px,'+(y-g/2)+'px) scale(.4)',opacity:0.85},{transform:'translate('+(x-g/2+Math.cos(a)*w)+'px,'+(y-g/2+Math.sin(a)*w*0.7-50)+'px) scale(1.7)',opacity:0}],{duration:900+Math.random()*600,easing:'cubic-bezier(.1,.7,.3,1)'});}
      for(let i=0;i<22*m;i++){const a=Math.random()*6.3,w=110+Math.random()*190,g=4+Math.random()*8,f=['#2a2638','#4b4560','#ffb84d','#ff8a5f','#fff3c4'][i%5];   // Ruß und Glut
        Regung.stueck('width:'+g+'px;height:'+g+'px;border-radius:'+(i%5<2?2:9)+'px;background:'+f,[{transform:'translate('+x+'px,'+y+'px)',opacity:1},{transform:'translate('+(x+Math.cos(a)*w)+'px,'+(y+Math.sin(a)*w)+'px) rotate('+w*3+'deg)',opacity:1,offset:0.6},
          {transform:'translate('+(x+Math.cos(a)*w*1.15)+'px,'+(y+Math.sin(a)*w+70)+'px) rotate('+w*4+'deg)',opacity:0}],{duration:650+Math.random()*450,easing:'cubic-bezier(.1,.7,.4,1)'});}
      const R=this.reihe();R.forEach((k,i)=>{const e=this.pl[i];if(k===j||!e)return;const q=this.ort(k),d=Math.hypot(q[0]-px,q[1]-py)||1,kopf=e.querySelector('.bokopf');   // alle zucken weg, dann freuen sie sich
        if(kopf&&kopf.animate)kopf.animate([{translate:'0 0'},{translate:(q[0]-px)/d*16+'px '+(q[1]-py)/d*16+'px',offset:0.25},{translate:'0 0'}],{duration:420,easing:'ease-out'});
        if((L.sicher||[]).includes(k))Regung.los(kopf,'huepf',{nach:640+i*70});});
    };
    if(vor)this.gleich(puff,vor);else puff();
  },
  // Leicht oder schwer: zwei Karten, ein Tipp schaltet um, auch mitten im Rechnen
  karten(L){[L.auf,L.auf2].forEach((a,i)=>{const k=$('bo-k'+i);k.querySelector('b').textContent=a.n+' '+a.op+' '+a.b;k.setAttribute('aria-pressed',this.w===i?'true':'false');});},
  waehle(w){
    const L=this.leiter();if(!L||!L.wahl||L.phase!=='lauf'||this.w===w||this.fertigSeq===L.seq)return;
    this.w=w;$('bo-input').value='';this.karten(L);Regung.los($('bo-k'+w),'druck');Klang.fein('tick',{vol:0.5,hoehe:w?1.25:0.9,sonst:()=>Klang.tipp()});
  },
  zucken(e,k){if(!e||!e.classList)return;e.classList.remove(k);void e.offsetWidth;e.classList.add(k);},
  // Die Uhr in der Bombe: gleichmäßig, leise, beim Halter etwas lauter. Glüht sie, tickt sie nach und nach schneller; das folgt nur der Zeit
  // seit dem Glühen, nie der geheimen Zündzeit. Der Takt läuft alle 150 ms, darum wird der nächste Schlag auf den Punkt vorbestellt.
  ticken(){
    const L=this.leiter();if(!L||L.phase!=='lauf'){this.tickT=0;return;}
    const t=now(),ich=L.halter===myJid,heiss=L.heiss&&this.heissT?t-this.heissT:-1,abstand=heiss<0?900:Math.max(240,470-heiss*0.019);
    if(t-this.tickT>2*abstand)this.tickT=t-abstand;    // Rundenbeginn oder Pause: neu ansetzen
    const wann=this.tickT+abstand-t;if(wann>150)return;
    this.tickT+=abstand;
    Klang.fein('tick',{vol:(ich?0.3:0.14)*(heiss<0?1:1.5),hoehe:heiss<0?1:1.12+Math.min(0.28,heiss/40000),streu:0.01,pan:this.seite(L.halter)*0.6,start:Math.max(0,wann)/1000,sonst:()=>Klang.ton(L.heiss?1250:920,0.03,'square',ich?0.035:0.015)});
    if(heiss>=0&&!SAFT_RUHIG&&!Saft.sparsam){const r=$('bo-bombe').getBoundingClientRect&&$('bo-bombe').getBoundingClientRect();if(r&&r.width)for(let i=0;i<2;i++)this.funke(r.left+r.width*0.62,r.top+r.height*0.16,34);}
  },
  abgeben(){
    const L=this.leiter();if(!L||L.phase!=='lauf'||this.fertigSeq===L.seq)return;
    const e=$('bo-input'),v=e.value.trim();if(!/^\d{1,4}$/.test(v))return;
    const ant=+v;let w=L.wahl?this.w:0;
    if(L.wahl&&ant!==(w?L.auf2:L.auf).erg&&ant===(w?L.auf:L.auf2).erg)w=1-w;   // wer die andere Aufgabe gelöst hat, bekommt die andere
    const richtig=ant===(w?L.auf2:L.auf).erg,mitW=L.wahl?{w}:{};
    if(L.halter===myJid){
      this.fertigSeq=this.urteilSeq=L.seq;e.disabled=true;$('bo-ein').classList.add('fertig');
      if(richtig)this.klangRichtig(w);else{this.verpuffen(true);this.zucken($('bo-ein'),'bo-nein');}
      const ms=now()-this.seit;
      // Gastgeber hält selbst: sein myG ist der Leiter-Zustand → Antwort in eigenem Feld, leite() liest sie dort
      if(isHost){this.hostAnt={gen:this.gen,seq:L.seq,ant,ms,...mitW};this.leite();this.folge();}
      else publishG({id:'bombe',gen:this.gen,fr:2,seq:L.seq,ant,ms,...mitW,mit:this.mitL});
      return;}
    if(!L.mit||!orderIds().includes(myJid))return;
    if(!richtig){this.serie=0;Klang.fein('fehl',{vol:0.4,sonst:()=>Klang.daneben()});e.value='';this.zucken($('bo-ein'),'bo-nein');return;}   // beim Mitrechnen darf man es noch einmal versuchen
    this.fertigSeq=L.seq;e.disabled=true;$('bo-ein').classList.add('fertig');this.klangRichtig(w);$('bo-info').textContent='Richtig! Schon fertig.';
    this.mitL=this.mitL.concat([[L.seq,ant,now()-this.seit,...(L.wahl?[w]:[])]]).slice(-6);
    if(isHost){this.hostMit=this.mitL;this.leite();this.folge();}
    else publishG({id:'bombe',gen:this.gen,fr:2,seq:-1,ant:null,mit:this.mitL});
  },
  onSnap(){},
  onLeave(){},                                         // leite() sieht jeden Abgang an der Raumliste; Gäste lesen alles aus dem Zustand
  destroy(){clearInterval(this.loop);this.loop=0;Regung.leeren();}
};
// Der Bot hält und rechnet mit (ersetzt botBombe aus solo.js). Zeit je Aufgabe in ms, Anteil richtiger Antworten.
// Gemessen mit _tests/bombe_sim.js; Fehler mit Charakter wie bisher (botBombeFehler).
const BO_BOT=[null,{ms:[5500,9500],klug:0.6},{ms:[4600,7600],klug:0.95},{ms:[2600,5200],klug:0.72},{ms:[3000,4600],klug:0.9},{ms:[2700,4300],klug:0.97}];
const BO_BOT_MUT=[0,0,0.4,0.9,0.6,1];                    // wie oft der Bot zur schweren Aufgabe greift, solange sie kalt ist
function botBombeMit(t){
  const m=botMerk,L=gBombe.L,P=BO_BOT[soloStufe]||BO_BOT[2];
  if(!L||L.phase!=='lauf')return;
  if(m.bSeq!==L.gen+'.'+L.seq){m.bSeq=L.gen+'.'+L.seq;m.bVon=t;m.bDone=false;
    m.bW=L.wahl&&soloStufe>1&&!L.heiss&&Math.random()<BO_BOT_MUT[soloStufe]?1:0;   // schwer nur, solange sie kalt ist
    m.bAt=t+(P.ms[0]+Math.random()*(P.ms[1]-P.ms[0]))*(m.bW?BO_SCHWER_MAL:1);}
  if(m.bDone||t<m.bAt)return;
  m.bDone=true;const klug=Math.random()<P.klug,a=m.bW?L.auf2:L.auf,z=L.wahl?{w:m.bW}:{};
  if(L.halter==='bot')botUp({id:'bombe',gen:L.gen,fr:2,seq:L.seq,ms:t-m.bVon,ant:klug?a.erg:botBombeFehler(a,soloStufe),...z,mit:m.bMit||[]});
  else if(klug&&L.mit){m.bMit=(m.bMit||[]).concat([[L.seq,a.erg,t-m.bVon,...(L.wahl?[m.bW]:[])]]).slice(-6);botUp({id:'bombe',gen:L.gen,fr:2,seq:-1,ant:null,mit:m.bMit});}
}
$('bo-ein').addEventListener('submit',e=>e.preventDefault());
bindNumpad('bo-pad','bo-input',()=>gBombe.abgeben());
[0,1].forEach(i=>$('bo-k'+i).addEventListener('pointerdown',e=>{e.preventDefault();gBombe.waehle(i);}));
document.addEventListener('keydown',e=>{if(game===gBombe&&(e.key==='ArrowLeft'||e.key==='ArrowRight'))gBombe.waehle(e.key==='ArrowRight'?1:0);});

// v16.21: Bombe aus Blender (12 Bilder: Funken an der Lunte), Wippen bleibt CSS; ohne Bild das Emoji
function boBild(){const b=$('bo-bombe'),n=Bild.img('bo_bombe_bogen')&&Bild.src('bo_bombe_bogen');if(!n||b.querySelector('.bobild'))return;
  b.innerHTML='<i class="bobild"></i><i class="bohand"></i><i class="bohand r"></i>';b.style.setProperty('--bo-n','url('+n+')');
  b.style.setProperty('--bo-h','url('+(Bild.src('bo_bombe_heiss_bogen')||n)+')');
  if(Bild.src('bo_puff'))b.style.setProperty('--bo-p','url('+Bild.src('bo_puff')+')');}
registerGame('bombe',gBombe);
