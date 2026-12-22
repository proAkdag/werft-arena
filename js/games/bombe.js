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
// Punkte auf der Bühne: Plätze im Kreis, ich sitze immer unten. Liefert [links %, oben %] je Platz.
function boPlatz(i,n){const w=i/n*2*Math.PI;return [50-Math.sin(w)*40,49+Math.cos(w)*36];}
const gBombe={
  buehne:'form',title:'💣 Zahlenbombe',
  L:null,gen:0,loop:0,_seq:'',_r:0,_knall:0,_ende:false,hostAnt:null,_s:-1,
  mitL:[],hostMit:[],seit:0,fertigSeq:-1,urteilSeq:-1,tickT:0,pktAlt:{},
  auf:{},lat:{},still:{},wach:{},ids:[],
  leiter(){const g=isHost?this.L:players['0'];return (g&&g.id==='bombe'&&g.gen===this.gen)?g:null;},
  allein(){return typeof soloAllein!=='undefined'&&!!soloAllein;},
  init(){
    this.gen=spielGen();this._seq='';this._r=0;this._knall=0;this._ende=false;this.hostAnt=null;this._s=-1;
    this.mitL=[];this.hostMit=[];this.seit=0;this.fertigSeq=-1;this.urteilSeq=-1;this.tickT=0;this.pktAlt={};
    this.auf={};this.lat={};this.still={};this.wach={};this.ids=[];this.neuDa=false;
    if(typeof botBombe==='function')botBombe=botBombeMit;   // der Bot, der mitrechnet, steht unten in dieser Datei
    if(isHost){this.L={id:'bombe',gen:this.gen,r:0,phase:'start',t:now(),pkt:{},seq:0,mit:0,ok:[]};this.pub();}
    else publishG({id:'bombe',gen:this.gen,fr:2,seq:-1,ant:null});
    $('bo-input').value='';$('bo-input').disabled=true;$('bo-aufg').textContent='';$('bo-halter').textContent='';
    $('bo-runde').textContent='';$('bo-info').textContent='Gleich geht es los …';
    $('bo-ein').className='boein aus';$('g-bombe').className='';$('bo-bombe').className='bobombe weg';boBild();this.sitze({pkt:{},ok:[]});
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
    const L=this.L;L.auf=boAufgabe(n);L.seq++;L.zt=now();L.ok=[];L.mit=this.mitErlaubt()?1:0;
    this.auf[L.seq]={erg:L.auf.erg,h:L.halter,ms:{},grenze:null};
    this.gutschrift=this.leitung(L.halter);L.gut=(L.gut||0)+this.gutschrift;
  },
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
        const A=Array.isArray(x)&&this.auf[x[0]];if(!A||A.h===j||A.ms[j]!=null||+x[1]!==A.erg)continue;
        A.ms[j]=x[2]>=0?+x[2]:0;this.still[j]=0;this.wach[j]=1;neu=true;
        if(x[0]===L.seq)L.ok.push(j);
        if(A.grenze!=null&&A.ms[j]<=A.grenze)L.pkt[j]=(L.pkt[j]||0)+1;}   // kam über die Leitung erst nach dem Weiterflug
    }
    return neu;
  },
  aufgabeZu(grenze){                                   // die laufende Aufgabe ist vorbei: Mitrechner bis zu dieser Rechenzeit bekommen ihren Punkt
    const L=this.L,A=this.auf[L.seq];if(!A||A.grenze!=null)return;
    A.grenze=grenze;for(const j in A.ms)if(A.ms[j]<=grenze)L.pkt[j]=(L.pkt[j]||0)+1;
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
      if(g&&g.id==='bombe'&&g.gen===L.gen&&g.seq===L.seq&&g.ant!=null&&g.ant!==''){this.werte(+g.ant,g.ms,t);return;}
      this.frist(t);
    }
    if(L.phase==='knall'&&t-L.t>3500){
      if(L.r>=BO_RUNDEN){L.phase='ende';L.seq++;this.pub();}
      else this.neueRunde();
    }
  },
  werte(ant,ms,t){
    const L=this.L,wer=L.halter,richtig=ant===L.auf.erg,a=L.auf,A=this.auf[L.seq]||{ms:{},grenze:0};
    if(wer!==myJid&&wer!=='bot'&&ms>=0){                // Leitung messen und die Gutschrift dieses Zugs berichtigen
      const l=Math.max(0,Math.min(5000,t-L.zt-ms));this.lat[wer]=this.lat[wer]==null?l:(this.lat[wer]+l)/2;L.gut+=l-(this.gutschrift||0);}
    this.still[wer]=0;this.wach[wer]=1;
    this.aufgabeZu((ms>=0?ms:t-L.zt)+BO_KNAPP);
    if(richtig){L.pkt[wer]=(L.pkt[wer]||0)+1;L.halter=this.naechster(wer);}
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
    if(orderIds().length>1)for(const j of orderIds())if(j!==L.halter&&this.da(j)&&(this.still[j]||0)<2){L.pkt[j]=(L.pkt[j]||0)+BO_SICHER;L.sicher.push(j);}
    this.pub();
  },
  // ── alle ──
  folge(){
    const L=this.leiter();if(!L)return;
    const ok=L.ok||[],key=L.seq+'/'+L.phase+(L.heiss?1:0)+ok.join()+JSON.stringify(L.pkt)+orderIds().join()+(L.mit||0);   // Glühen, Punkte und Mitrechner kommen ohne neue seq (die würde die offene Antwort entwerten)
    if(key===this._seq)return;
    this._seq=key;
    const neuSeq=L.seq!==this._s;this._s=L.seq;
    const ich=L.halter===myJid,lauf=L.phase==='lauf',mit=lauf&&!ich&&!!L.mit&&orderIds().includes(myJid),info=$('bo-info');
    if(L.r)$('bo-runde').textContent='Runde '+L.r+' von '+BO_RUNDEN;
    $('g-bombe').className=(L.heiss&&lauf?'bo-heiss ':'')+(ich&&lauf?'bo-ich ':'')+(L.phase==='knall'?'bo-knall':'');
    this.sitze(L);
    if(lauf){
      if(neuSeq){
        this.seit=now();$('bo-input').value='';
        $('bo-aufg').textContent=L.auf.n+' '+L.auf.op+' '+L.auf.b+' = ?';
        if(L.letzt)this.urteil(L.letzt);
        else info.textContent=L.wink?(L.wink.weg?(L.wink.j===myJid?'Deine Bombe ist weitergeflogen.':'Weiter geht es bei '+(ich?'dir':nameOf(L.halter))+'!'):L.wink.auf.n+' '+L.wink.auf.op+' '+L.wink.auf.b+' = '+L.wink.auf.erg+'. Neue Aufgabe!')
          :this.allein()?'Schnell rechnen, bevor es knallt!':ich?'Rechne schnell und wirf sie weiter!':mit?'Rechne mit. Jede richtige Aufgabe zählt!':'Pass auf, gleich kommt sie zu dir!';
        if(ich&&L.letzt&&L.letzt.wer!==myJid)Klang.zug();
        if(this._r!==L.r){this._r=L.r;Klang.countdown(true);}
      }
      const fertig=this.fertigSeq===L.seq||ok.includes(myJid);
      $('bo-halter').textContent=ich?'Du hast die Bombe!':nameOf(L.halter)+' hat die Bombe';
      $('bo-input').disabled=!(ich||mit)||fertig;
      $('bo-ein').className='boein'+(ich?' halter':mit?' mit':' aus')+(fertig?' fertig':'');
      this.bombeZu(L.halter,L);
    }
    if(L.phase==='knall'&&this._knall!==L.r){
      this._knall=L.r;
      $('bo-ein').className='boein aus';$('bo-input').disabled=true;$('bo-input').value='';
      this.bombeZu(L.halter,L);
      $('bo-aufg').textContent='💥 PUFF!';$('bo-halter').textContent='';
      const s=L.sicher||[];
      info.textContent=ich?'Bei dir geplatzt. Nur Ruß, keine Sorge!':'Bei '+nameOf(L.halter)+' geplatzt.'+(s.includes(myJid)?' Du bist in Sicherheit: +'+BO_SICHER:'');
      Klang.crash();Saft.blitz&&Saft.blitz();BotFig.pech(L.halter);
      this.zucken($('bo-ring'),'bo-beben');
    }
    if(L.phase==='ende'&&!this._ende)this.schluss(L);
  },
  urteil(x){                                           // was eben geschah; das eigene Ergebnis war schon beim Tippen zu hören
    const info=$('bo-info'),a=x.auf,gehoert=this.urteilSeq===this._s-1;
    if(this.fertigSeq===this._s-1&&x.wer!==myJid&&x.ok&&!x.ok.includes(myJid)){info.textContent='Knapp! '+nameOf(x.wer)+' war schneller.';Klang.tipp();return;}
    if(x.richtig){
      if(x.wer===myJid){if(!gehoert)Klang.richtig();}else Klang.tipp();
      BotFig.punkt(x.wer);
      info.textContent=x.wer===myJid?(this.allein()?'Richtig! Weiter damit!':'Richtig! Weg ist sie!'):nameOf(x.wer)+' wirft weiter!';
    }else{
      if(x.wer===myJid&&!gehoert)Klang.daneben();
      info.textContent=(x.wer===myJid?'Fast! ':'')+a.n+' '+a.op+' '+a.b+' = '+a.erg+(x.wer===myJid?'':'. Neue Aufgabe!');
    }
  },
  schluss(L){
    this._ende=true;clearInterval(this.loop);this.loop=0;
    const st=orderIds().map(j=>({j,p:L.pkt[j]||0})).sort((a,b)=>b.p-a.p),best=st[0];
    if(this.allein()){                                 // v16.55: allein zählt die Bestmarke
      const p=best?best.p:0,f=n=>n+(n===1?' Aufgabe':' Aufgaben'),b=alleinBestmarke('geloest',p,f);
      setTimeout(()=>{if(game===gBombe)showOverlay(b.neu&&b.alt>0?'🎉 Neue Bestmarke!':'💣 '+f(p)+' gelöst!',(b.neu&&b.alt>0?f(p)+' gelöst. ':'')+b.text);},600);
      return;}
    setTimeout(()=>{if(game!==gBombe)return;           // v16.60 (S1): Gleichstand fair
      ergebnisRang(st,'Du hast die meisten Punkte!',n=>n+' hat die meisten Punkte!',
        st.map(x=>(x.j===myJid?'Du':nameOf(x.j))+': '+x.p).join(', '),L.gen);},600);
  },
  // Plätze im Kreis: Farbe, Name, Punkte, Haken für alle, die die laufende Aufgabe schon haben
  reihe(){const ids=orderIds(),i=Math.max(0,ids.indexOf(myJid));return ids.slice(i).concat(ids.slice(0,i));},
  sitze(L){
    const R=this.reihe(),ok=L.ok||[],alt=this.pktAlt;let h='';
    R.forEach((j,i)=>{const [x,y]=boPlatz(i,R.length),p=(L.pkt||{})[j]||0,plus=p-(alt[j]||0);
      h+='<div class="bositz'+(j===myJid?' ich':'')+(L.halter===j&&L.phase!=='start'?' halter':'')+'" style="left:'+x.toFixed(1)+'%;top:'+y.toFixed(1)+'%;--c:'+colorOf(j)+'">'
        +'<i class="bokopf">'+(ok.includes(j)&&L.phase==='lauf'?'✓':L.phase==='knall'&&L.halter===j?'💨':'')+'</i>'
        +'<b class="boname">'+(j===myJid?'Du':esc(nameOf(j)))+'</b><span class="bopkt">'+p+'</span>'
        +(plus>0&&this.neuDa?'<em class="boplus">+'+plus+'</em>':'')+'</div>';alt[j]=p;});
    $('bo-sitze').innerHTML=h;this.neuDa=!!L.r;           // beim Einstieg (Neuladen, Nachzügler) keine „+Stand“-Zahlen
  },
  bombeZu(j,L){
    const R=this.reihe(),i=Math.max(0,R.indexOf(j)),[x,y]=boPlatz(i,R.length),b=$('bo-bombe'),knall=L.phase==='knall';
    b.style.left=x.toFixed(1)+'%';b.style.top=y.toFixed(1)+'%';
    b.className='bobombe'+(L.heiss&&!knall?' heiss':'')+(j===myJid?' bei-mir':'')+(knall?' knall':'');
    if(!knall&&this._bei!=null&&this._bei!==j&&b.animate&&!SAFT_RUHIG)b.animate([{scale:1},{scale:1.45},{scale:1}],{duration:380,easing:'ease-out'});   // im Flug näher
    this._bei=j;
  },
  zucken(e,k){if(!e||!e.classList)return;e.classList.remove(k);void e.offsetWidth;e.classList.add(k);},
  ticken(){                                            // die Zündschnur ist zu hören; glüht die Bombe, tickt sie schneller
    const L=this.leiter();if(!L||L.phase!=='lauf')return;
    const t=now();if(t-this.tickT<(L.heiss?320:900))return;
    this.tickT=t;const ich=L.halter===myJid;Klang.ton(L.heiss?1250:920,0.03,'square',ich?0.035:0.015);
  },
  abgeben(){
    const L=this.leiter();if(!L||L.phase!=='lauf'||this.fertigSeq===L.seq)return;
    const e=$('bo-input'),v=e.value.trim();if(!/^\d{1,4}$/.test(v))return;
    const ant=+v,richtig=ant===L.auf.erg;
    if(L.halter===myJid){
      this.fertigSeq=this.urteilSeq=L.seq;e.disabled=true;$('bo-ein').classList.add('fertig');
      if(richtig)Klang.richtig();else{Klang.daneben();this.zucken($('bo-ein'),'bo-nein');}
      const ms=now()-this.seit;
      // Gastgeber hält selbst: sein myG ist der Leiter-Zustand → Antwort in eigenem Feld, leite() liest sie dort
      if(isHost){this.hostAnt={gen:this.gen,seq:L.seq,ant,ms};this.leite();this.folge();}
      else publishG({id:'bombe',gen:this.gen,fr:2,seq:L.seq,ant,ms,mit:this.mitL});
      return;}
    if(!L.mit||!orderIds().includes(myJid))return;
    if(!richtig){Klang.daneben();e.value='';this.zucken($('bo-ein'),'bo-nein');return;}   // beim Mitrechnen darf man es noch einmal versuchen
    this.fertigSeq=L.seq;e.disabled=true;$('bo-ein').classList.add('fertig');Klang.richtig();$('bo-info').textContent='Richtig! Schon fertig.';
    this.mitL=this.mitL.concat([[L.seq,ant,now()-this.seit]]).slice(-6);
    if(isHost){this.hostMit=this.mitL;this.leite();this.folge();}
    else publishG({id:'bombe',gen:this.gen,fr:2,seq:-1,ant:null,mit:this.mitL});
  },
  onSnap(){},
  onLeave(){},                                         // leite() sieht jeden Abgang an der Raumliste; Gäste lesen alles aus dem Zustand
  destroy(){clearInterval(this.loop);this.loop=0;}
};
// Der Bot hält und rechnet mit (ersetzt botBombe aus solo.js). Zeit je Aufgabe in ms, Anteil richtiger Antworten.
// Gemessen mit _tests/bombe_sim.js; Fehler mit Charakter wie bisher (botBombeFehler).
const BO_BOT=[null,{ms:[5500,9500],klug:0.6},{ms:[4600,7600],klug:0.95},{ms:[2600,5200],klug:0.72},{ms:[3000,4600],klug:0.9},{ms:[2700,4300],klug:0.97}];
function botBombeMit(t){
  const m=botMerk,L=gBombe.L,P=BO_BOT[soloStufe]||BO_BOT[2];
  if(!L||L.phase!=='lauf')return;
  if(m.bSeq!==L.gen+'.'+L.seq){m.bSeq=L.gen+'.'+L.seq;m.bVon=t;m.bAt=t+P.ms[0]+Math.random()*(P.ms[1]-P.ms[0]);m.bDone=false;}
  if(m.bDone||t<m.bAt)return;
  m.bDone=true;const klug=Math.random()<P.klug;
  if(L.halter==='bot')botUp({id:'bombe',gen:L.gen,fr:2,seq:L.seq,ms:t-m.bVon,ant:klug?L.auf.erg:botBombeFehler(L.auf,soloStufe),mit:m.bMit||[]});
  else if(klug&&L.mit){m.bMit=(m.bMit||[]).concat([[L.seq,L.auf.erg,t-m.bVon]]).slice(-6);botUp({id:'bombe',gen:L.gen,fr:2,seq:-1,ant:null,mit:m.bMit});}
}
$('bo-ein').addEventListener('submit',e=>e.preventDefault());
bindNumpad('bo-pad','bo-input',()=>gBombe.abgeben());

// v16.21: Bombe aus Blender (12 Bilder: Funken an der Lunte), Wippen bleibt CSS; ohne Bild das Emoji
function boBild(){const b=$('bo-bombe'),n=Bild.img('bo_bombe_bogen')&&Bild.src('bo_bombe_bogen');if(!n||b.querySelector('.bobild'))return;
  b.innerHTML='<i class="bobild"></i>';b.style.setProperty('--bo-n','url('+n+')');
  b.style.setProperty('--bo-h','url('+(Bild.src('bo_bombe_heiss_bogen')||n)+')');
  if(Bild.src('bo_puff'))b.style.setProperty('--bo-p','url('+Bild.src('bo_puff')+')');}
registerGame('bombe',gBombe);
