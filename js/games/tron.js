/* ════════════════ SPIEL 5 · LICHTSPUR (2–4 · Realtime) ══════
   Jedes Gerät fährt nur die eigene Spur und urteilt nur über sich; der Gastgeber zählt die Runden.
   Nachrichten: tp Position (alle 50 ms und an jeder Ecke) · td ausgeschieden (s = gefahrene Strecke) · tw Rundenurteil
   (w Sieger oder null, p Stand, n Rundennummer, v versetzter Start, k kurze Pause, kn knapp, al Runde ohne Gegner) · th „bin da“ (neues oder neu geladenes Gerät)
   · tz Lage vom Gastgeber (p, n, v, W Feldgröße, zu = wer diese Runde zuschaut) · tx stummes Gerät scheidet aus.
   Bis v16.98 gibt es nur tp, td und tw{w}. Alle anderen Felder dürfen fehlen; v und k setzt der Gastgeber erst, wenn jedes
   Gerät sich mit th gemeldet hat, sonst gelten die alten Startplätze und die alte Pause.
   Bahnen (22.12.): th.b Gerät kann Bahnen · tz.s Takt der laufenden Runde · tz.b und tw.b gewählte Bahn (0 Klassisch) · tz.alt Geräte, die sie noch nicht können ·
   tp.u Austritt aus einem Lichttor (Sprung). Die Bahn lebt im Takt der gefahrenen Strecke s: Alle fahren gleich schnell, darum sieht
   und urteilt jedes Gerät gleich, ganz ohne eigene Pakete.
   Eine Spur ist ein Streckenzug {x,y,s,u}: u = hierher gesprungen, davor ist keine Wand. Start, Ecken, Kopf. s = gefahrene Strecke, bei gleichem Tempo also die Zeit. */
const TR_SCHRITT=1.5,TR_NAH=3.2,TR_KURVE=7,TR_FREI=8;   // Teilschritt · Treffer-Abstand · Mindestweg zwischen zwei Kurven · eigene jüngste Strecke
const TR_WARTE=300,TR_GLEICH=12,TR_STUMM=3000;           // ms auf späte td · Pixel Unterschied, ab dem ein knappes Ende entschieden ist · ms ohne Lebenszeichen
const TR_V=[[0,-1],[1,0],[0,1],[-1,0]],TR_TORF=['#ff9be8','#ffe27a'];   // Farben der Torpaare: links/rechts, oben/unten
const TR_BAHN=[
  {id:'L1',name:'Klassisch',kapitel:'Bahnen',ohneSterne:true,text:'Berühre keine Spur und keinen Rand!'},
  {id:'L2',name:'Lichttore',kapitel:'Bahnen',ohneSterne:true,ab:16101,text:'Durch ein Tor kommst du gegenüber wieder heraus.'},
  {id:'L3',name:'Enge Halle',kapitel:'Bahnen',ohneSterne:true,ab:16101,text:'Die Wände rücken näher. Bleib innen!'},
];
// Halbe Öffnung der vier Lichttore bei Strecke s: offen, schließt sichtbar von den Seiten, zu, springt auf (138 Pixel sind eine Sekunde)
const TR_TOR={halb:.17,offen:480,zuT:150,zu:90,aufT:40};
function trTor(W,s){const T=TR_TOR,q=s%(T.offen+T.zuT+T.zu+T.aufT),v=W*T.halb;
  return q<T.offen?v:q<T.offen+T.zuT?v*(1-(q-T.offen)/T.zuT):q<T.offen+T.zuT+T.zu?0:v*(q-T.offen-T.zuT-T.zu)/T.aufT;}
// Enge Halle: So weit sind die Wände bei Strecke s hereingerückt. voraus: wohin sie als Nächstes rücken
const TR_EIN={start:690,takt:310,weg:80,schritt:.075,stufen:5,warn:200};
function trStufe(s){return Math.max(0,Math.min(TR_EIN.stufen,Math.floor((s-TR_EIN.start)/TR_EIN.takt)+1));}
function trEin(W,s){const E=TR_EIN,n=trStufe(s);return n?W*E.schritt*(n-1+Math.min(1,(s-E.start-(n-1)*E.takt)/E.weg)):0;}
// v10.1: Startpositionen aus der Feldgröße abgeleitet (vorher hart 320). versetzt: niemand startet frontal auf den anderen zu
function tronStarts(W,H,versetzt){const M=30,a=versetzt?.34:.5,b=1-a;
  return [{x:M,y:H*a,d:1},{x:W-M,y:H*b,d:3},{x:W*b,y:M,d:2},{x:W*a,y:H-M,d:0}];}
// Spur bis (x,y) verlängern. Fehlt die Ecke dazwischen (Gerät mit v16.98), wird sie rechtwinklig ergänzt. Gibt den Index der ersten neuen Strecke zurück.
function trWeiter(tr,x,y,d0,sprung){
  const k=tr[tr.length-1],v=k.u?null:tr[tr.length-2],dx=x-k.x,dy=y-k.y;
  if(sprung){tr.push({x,y,s:k.s||0,u:1});return tr.length-1;}
  if(Math.abs(dx)>.5&&Math.abs(dy)>.5){
    const waag=v?Math.abs(k.x-v.x)>Math.abs(k.y-v.y):d0===1||d0===3,ab=trWeiter(tr,waag?x:k.x,waag?k.y:y,d0);
    trWeiter(tr,x,y,d0);return ab;}
  const l=Math.hypot(dx,dy);if(l<.01)return Math.max(1,tr.length-1);
  if(v&&(k.x-v.x)*dx+(k.y-v.y)*dy>.99*l*Math.hypot(k.x-v.x,k.y-v.y)){k.x=x;k.y=y;k.s=(k.s||0)+l;return tr.length-1;}   // geradeaus: nur der Kopf wandert
  tr.push({x,y,s:(k.s||0)+l});return tr.length-1;
}
// Abstand von (x,y) zur Spur, höchstens bis; ohne: jüngste Strecke, die nicht zählt (eigene Spur)
function trAbstand(tr,x,y,bis,ohne){
  const n=tr.length;if(!n)return bis;
  if(n===1)return ohne?bis:Math.min(bis,Math.hypot(x-tr[0].x,y-tr[0].y));
  const ende=(tr[n-1].s||0)-(ohne||0);let m=bis;
  for(let i=0;i<n-1;i++){
    if(tr[i+1].u)continue;                             // Sprung durch ein Lichttor: dazwischen steht keine Wand
    const a=tr[i];let bx=tr[i+1].x,by=tr[i+1].y;
    if(ohne){if((a.s||0)>=ende)break;const sb=tr[i+1].s||0;if(sb>ende){const f=(ende-a.s)/(sb-a.s);bx=a.x+(bx-a.x)*f;by=a.y+(by-a.y)*f;}}
    const ex=bx-a.x,ey=by-a.y,q=ex*ex+ey*ey,u=q?Math.max(0,Math.min(1,((x-a.x)*ex+(y-a.y)*ey)/q)):0;
    const d=Math.hypot(x-a.x-ex*u,y-a.y-ey*u);if(d<m)m=d;
  }
  return m;
}
// v16.61: Joypad über einen Alias, damit Suiten diese Datei auch ohne js/fx/joypad.js laden (stille Attrappe)
const trJp=typeof Joypad!=='undefined'?Joypad:{an:()=>false,ein(){},aus(){},stick:()=>({reset(){}}),kreuz:()=>({}),wischen(){},beiWechsel(){}};
const gTron={
  ohneEinen:true,buehne:'feld',title:'🌀 Lichtspur',
  level:TR_BAHN,levelFrei(){return true;},               // Bahnwahl vor dem Start (Vertrag kampagne.js), alle offen
  bahn:0,wunsch:0,kann:{},uhrS:0,
  W:320,H:320,SP:2.3,starts:null,
  me:null,dir:1,nextDir:1,q:[],seitKurve:99,trails:{},pos:{},alive:{},wins:{},
  roundOn:false,raf:0,lastPub:0,lastFrame:0,ended:false,
  runde:0,urteil:0,versetzt:false,warte:false,neu:{},spaet:{},ende:{},letzt:{},meldung:null,startT:0,
  uhrT:0,neuT:0,                                       // Zeitgeber: Rundenurteil, nächste Runde
  init(){
    // v10.1: Feld wächst mit der Spielerzahl — 2:320 · 3:380 · 4:440.
    // Konsistent auf allen Geräten: roster steht beim Start-Ctrl bereits fest. Nachzügler bekommen W vom Gastgeber (tz).
    this.W=this.H=Math.min(440,320+60*Math.max(0,playerCount()-2));
    const cv=$('tron-cv');cv.width=this.W;cv.height=this.H;
    this.knoepfe();                                    // fein B7: Richtungsknöpfe, größeres Feld, Hinweis je Gerät
    this.wins={};roster.forEach(([jid])=>this.wins[jid]=0);
    clearTimeout(this.uhrT);clearTimeout(this.neuT);
    this.ended=false;this.runde=0;this.urteil=0;this.neu={};this.spaet={};this.warte=false;this.meldung=null;
    this.kann={};this.wunsch=TR_BAHN[levelNr]?levelNr:0;this.bahn=isHost?this.bahnJetzt():0;this.knoepfe();
    this.versetzt=this.alleNeu();                      // allein mit Pieps sofort; im Raum erst, wenn alle sich gemeldet haben
    if(this.raf)cancelAnimationFrame(this.raf);
    const loop=()=>{this.tick();this.raf=requestAnimationFrame(loop);};this.raf=requestAnimationFrame(loop);
    this.resetRound();
    if(!isHost)rtSend({t:'th',b:1});
  },
  // Die Bahnwahl sperrt neue Bahnen, solange ein altes Gerät im Raum ist (ab, kampagne.js). Kommt eines erst später dazu,
  // fährt der Raum ab der nächsten Runde Klassisch, bis es geht oder neu lädt
  altGeraete(){return this.spieler().filter(j=>j!==myJid&&j!=='bot'&&!this.kann[j]);},
  bahnJetzt(){return this.wunsch&&!this.altGeraete().length?this.wunsch:0;},
  bahnPruefen(){                                       // kurz vor dem ersten LOS: Wer hat sich nicht als neu gemeldet?
    if(!isHost||!this.wunsch||this.bahn)return;
    const alt=this.altGeraete();if(!alt.length)return;this.bahnSagen(alt);this.sendeLage(alt);},
  bahnSagen(alt){if(!alt||!alt.length)return;
    toast(alt.map(j=>j===myJid?'Du':nameOf(j)).join(' und ')+(alt.length>1?' haben':' hat')+' noch die alte Fassung. Lade dort die Seite neu, dann geht „'+TR_BAHN[this.wunsch].name+'“. Bis dahin fahrt ihr Klassisch.',7000);},
  spieler(){return roster.map(([j])=>j).filter(j=>idxOf(j)<4);},   // ein fünftes Gerät schaut zu
  alleNeu(){return this.spieler().every(j=>j===myJid||j==='bot'||this.neu[j]);},
  // Startplatz. Ab drei Spielern wandern alle je Runde einen Platz weiter: Zu dritt gewann ein Platz rund 40 statt 33 Prozent.
  // urteil zählt der Gastgeber für alle; mit einem Gerät v16.98 im Raum (versetzt aus) bleiben die festen Plätze.
  platz(j){const n=this.spieler().length;return this.starts[(this.versetzt&&n>2?(idxOf(j)+this.urteil)%n:idxOf(j))%4];},
  aufstellen(){
    this.starts=tronStarts(this.W,this.H,this.versetzt);
    this.trails={};this.pos={};this.alive={};this.letzt={};
    this.spieler().forEach(jid=>{
      const st=this.platz(jid);
      this.pos[jid]={x:st.x,y:st.y};
      this.trails[jid]=[{x:st.x,y:st.y,s:0}];
      this.alive[jid]=true;
      if(jid===myJid){this.me=this.pos[jid];this.dir=st.d;this.nextDir=st.d;this.q=[];this.seitKurve=99;}
    });
  },
  resetRound(kurz){
    if(this.bahnNeu!=null){if(this.bahnNeu!==this.bahn){this.bahn=this.bahnNeu;this.knoepfe();}this.bahnNeu=null;}
    this.uhrS=0;
    this.fxTot={};this.fx={aus:{},wi:{},nah:0,sieg:null,spruch:0};Saft.reset();   // v16.2
    this.ende={};this.spaet={};this.warte=false;this.runde++;this.meldung=null;
    this.aufstellen();
    this.roundOn=false;this.lastFrame=0;this.score();
    // 3, 2, 1, LOS! Beim „LOS!“ geht es wirklich los. 2400 ms wie in v16.98, damit alte Geräte im selben Augenblick starten.
    const takt=kurz?450:800,el=$('count');let k=3;this.fx.lade=[performance.now(),takt*3];
    el.style.display='flex';el.textContent='3';Klang.countdown(false);
    clearInterval(countT);
    countT=setInterval(()=>{k--;
      if(k>0){el.textContent=k;Klang.countdown(false);if(k===1&&this.runde===1&&game===gTron)this.bahnPruefen();return;}
      if(k===0){el.textContent='LOS!';Klang.countdown(true);
        if(game===gTron&&!this.ended){this.roundOn=true;this.startT=performance.now();this.anzug();if(document.hidden)this.die();}return;}
      clearInterval(countT);countT=null;el.style.display='none';
    },takt);
  },
  // Lenken: bis zu zwei Kurven warten, damit zwei schnelle Tipps (hoch, zurück) beide gelten
  turn(d){
    this.knopfLicht(d);
    if(!this.roundOn){if((d+2)%4!==this.dir){this.q=[d];this.nextDir=d;}return;}   // vor dem Start: erste Richtung wählen
    const vor=this.q.length?this.q[this.q.length-1]:this.dir;
    if(d===vor||(d+2)%4===vor||this.q.length>=2)return;
    this.q.push(d);this.nextDir=d;
  },
  // fein B7 (Betatest 2A): dieselben ◀ ▲ ▼ ▶ wie in der Schlangen-Arena (Klasse snpad), aus JS gebaut,
  // weil shell.html geteilt ist. Die Anzeigegröße regelt games.css (Gewerk mobil, Betatest T1: kein Inline-Stil,
  // er schlug die Querformat-Regeln); die Feldgröße für die Logik (this.W) bleibt.
  knoepfe(){
    const g=$('g-tron'),cv=$('tron-cv');if(!g||!cv||!g.querySelector)return;
    if(!$('tron-pad')&&document.createElement){
      const pad=document.createElement('div');pad.className='snpad';pad.id='tron-pad';   // v16.61: Steuerkreuz (Joypad) statt Knopfreihe
      trJp.kreuz(pad,{onDir:d=>{if(gameId==='tron')gTron.turn(d);}});
      trJp.beiWechsel(()=>{if(game===gTron)gTron.knoepfe();});
      const h=g.querySelector('.hint');if(h&&h.parentNode===g)g.insertBefore(pad,h);else g.appendChild(pad);
    }
    const h=g.querySelector('.hint');if(!h)return;
    h.textContent=(trJp.an()?'Lenke mit dem Steuerkreuz oder wische auf dem Feld.':'Pfeiltasten oder W A S D lenken.')
      +' '+TR_BAHN[this.bahn].text;
  },
  knopfLicht(d){
    const b=document.querySelector&&document.querySelector('#tron-pad [data-d="'+d+'"]');
    if(!b||!b.animate)return;
    b.animate([{background:'rgba(255,209,102,.55)',borderColor:'#ffd166'}],{duration:SAFT_RUHIG?120:260,easing:'ease-out'});
  },
  tick(){
    const t=performance.now(),luecke=this.lastFrame?t-this.lastFrame:16.67,ms=Math.min(120,luecke);this.lastFrame=t;
    if(luecke>1000)for(const j in this.letzt)this.letzt[j]=t;   // hier stand das Bild still: das Schweigen der anderen zählt neu
    if(this.roundOn&&!this.ended){
      if(this.alive[myJid])this.fahre(ms/16.67*this.SP,t);
      if(isHost)this.stumme(t);
    }
    this.draw(t);
  },
  // In Teilschritten fahren: so rutscht auch bei ruckelndem Bild niemand durch eine Spur
  fahre(weg,t){
    const tr=this.trails[myJid],me=this.me;
    while(weg>0){
      if(this.q.length&&this.seitKurve>=TR_KURVE){
        const d=this.q.shift();
        if(d!==this.dir){this.dir=d;this.seitKurve=0;this.lastPub=t;rtSend({t:'tp',x:me.x,y:me.y});   // Ecke genau melden
          if(this.startT&&t-this.startT>50)this.kurveFx();}
      }
      const l=Math.min(TR_SCHRITT,weg);weg-=l;this.seitKurve+=l;
      me.x+=TR_V[this.dir][0]*l;me.y+=TR_V[this.dir][1]*l;trWeiter(tr,me.x,me.y,this.dir);
      if(this.bahn===1)this.durchTor(tr,t);
      if(this.hit()){this.die();return;}
    }
    this.pos[myJid]=me;
    if(t-this.lastPub>50){this.lastPub=t;rtSend({t:'tp',x:me.x,y:me.y});this.knapp();}
  },
  // Lichttor: Ist p bei Strecke s in einem offenen Tor, springt es auf die andere Seite (auch für den Bot)
  tor(p,s){
    if(this.bahn!==1)return false;const W=this.W,h=trTor(W,s);if(h<4)return false;
    for(const [a,b] of [['x','y'],['y','x']])if((p[a]<3||p[a]>W-3)&&Math.abs(p[b]-W/2)<h){p[a]=p[a]<3?W-3:3;return true;}
    return false;
  },
  durchTor(tr,t){
    const m=this.me,x=m.x,y=m.y;if(!this.tor(m,this.strecke(myJid)))return;
    rtSend({t:'tp',x,y});trWeiter(tr,m.x,m.y,this.dir,1);rtSend({t:'tp',x:m.x,y:m.y,u:1});this.lastPub=t;this.torFx(x,y,m.x,m.y,1);
  },
  wand(x,y,s){const r=3+(this.bahn===2?trEin(this.W,s):0);return x<r||x>this.W-r||y<r||y>this.H-r;},
  hit(){
    const m=this.me;
    if(this.wand(m.x,m.y,this.strecke(myJid)))return true;
    for(const jid in this.trails)if(trAbstand(this.trails[jid],m.x,m.y,TR_NAH,jid===myJid?TR_FREI:0)<TR_NAH)return true;
    return false;
  },
  // ── Gefühl (Runde 2): ab hier nur Bild und Ton, nichts davon ändert Regeln oder Netz ──
  seite(x){return (x/this.W*2-1)*.7;},                 // Ort auf dem Feld → links oder rechts im Ton
  anzug(){                                             // LOS: Der Ladering platzt, alle Läufer stoßen sich ab
    for(const j in this.pos){const p=this.pos[j],v=TR_V[this.platz(j).d];
      if(j!==myJid)Saft.ring(p.x,p.y,colorOf(j),30,20,4);Saft.splitter(p.x-v[0]*6,p.y-v[1]*6,[colorOf(j),'#ffffff'],7,{winkel:Math.atan2(-v[1],-v[0]),streu:.9,tempo:3.4,leben:20,g:0,gross:3.4});}
    const v=TR_V[this.dir];if(this.me&&this.trails[myJid]){Saft.stoss(-v[0]*3,-v[1]*3);Klang.fein('anzug',{vol:.7,pan:this.seite(this.me.x)});}
  },
  kurveFx(){                                           // sehr häufig, darum klein: kurzer Klick, Splitter fliegen nach außen
    const m=this.me,v=TR_V[this.richtung(myJid)];Saft.anstoss('kurve',.4);
    Saft.splitter(m.x,m.y,[colorOf(myJid),'#ffffff'],4,{winkel:Math.atan2(v[1],v[0]),streu:1,tempo:2.2,leben:14,g:0,gross:2.6});
    Klang.fein('kurve',{vol:.5,pan:this.seite(m.x),ab:70});
  },
  knapp(){                                             // dicht an einer fremden Spur entlang: Funken von dort, Ton steigt; heil heraus: Lob
    const m=this.me,F=this.fx;let d=9,nx=0,ny=0;
    for(const j in this.trails){if(j===myJid)continue;const tr=this.trails[j];
      for(let i=1;i<tr.length;i++){if(tr[i].u)continue;const a=tr[i-1],b=tr[i],x=Math.max(Math.min(a.x,b.x),Math.min(Math.max(a.x,b.x),m.x)),y=Math.max(Math.min(a.y,b.y),Math.min(Math.max(a.y,b.y),m.y)),e=Math.hypot(m.x-x,m.y-y);
        if(e<d){d=e;nx=x;ny=y;}}}
    if(d<9){const v=TR_V[this.dir];F.nah++;
      Saft.splitter(nx,ny,['#ffe9a8','#ffffff'],2,{winkel:Math.atan2(-v[1],-v[0]),streu:1.1,tempo:3.2,leben:13,g:0,gross:2.8});
      if(F.nah>1)Klang.fein('funken',{vol:.25+.05*Math.min(6,F.nah),hoehe:1+.05*Math.min(8,F.nah),pan:this.seite(m.x),ab:190});
    }else{
      if(F.nah>=4&&performance.now()-F.spruch>1500){F.spruch=performance.now();Saft.text(Math.max(48,Math.min(this.W-48,m.x)),Math.max(44,m.y-14),'Haarscharf!','#ffe9a8',Math.max(15,15*320/($('tron-cv').clientWidth||320))*this.W/320);
        Klang.fein('knapp',{vol:.6,pan:this.seite(m.x)});}
      F.nah=0;}
  },
  strecke(j){const tr=this.trails[j];return tr&&tr.length?tr[tr.length-1].s||0:0;},
  die(s){
    if(!this.alive[myJid])return;
    this.alive[myJid]=false;if(s==null)s=this.strecke(myJid);this.ende[myJid]=s;
    if(this.me)rtSend({t:'tp',x:this.me.x,y:this.me.y});
    rtSend({t:'td',s:Math.round(s*10)/10});
    this.gleichUrteil();
  },
  gleichUrteil(){if(!isHost)return;clearTimeout(this.uhrT);const n=this.runde;this.uhrT=setTimeout(()=>{if(game===gTron&&this.runde===n)this.settle();},TR_WARTE);},
  // Gastgeber: Wer drei Sekunden schweigt (App im Hintergrund, Netz weg), darf nicht durch Stehenbleiben gewinnen
  stumme(t){
    for(const j in this.alive){
      if(!this.alive[j]||j===myJid||j==='bot')continue;
      if(t-Math.max(this.startT,this.letzt[j]||0)<TR_STUMM)continue;
      this.alive[j]=false;this.ende[j]=this.strecke(j);rtSend({t:'tx',j});this.gleichUrteil();
    }
  },
  onRt(from,d){
    if(this.ended)return;
    if(d.t==='tp'){this.fremd(from,d);return;}
    if(d.t==='td'){this.alive[from]=false;this.ende[from]=d.s;if(isHost)this.gleichUrteil();return;}
    if(isHost){if(d.t==='th')this.gemeldet(from,d.b);return;}
    if(from!=='0')return;
    if(d.t==='tw'){                                    // v13.5: Host-Urteil übernehmen
      if(d.p){if(d.n<=this.urteil)return;this.urteil=d.n;}
      this.settleApply(d.w,d);return;}
    if(d.t==='tx'){this.alive[d.j]=false;return;}
    if(d.t==='tz')this.lage(d);
  },
  fremd(j,d){
    const tr=this.trails[j];if(!tr||!this.alive[j])return;
    this.letzt[j]=performance.now();
    const st=this.starts&&this.platz(j);
    // Erstes Lebenszeichen weit weg vom Startplatz (nachgekommenes Gerät, andere Fassung): Spur dort beginnen, kein Strich quer übers Feld
    if(tr.length===1&&Math.abs(d.x-tr[0].x)+Math.abs(d.y-tr[0].y)>45){tr[0].x=d.x;tr[0].y=d.y;}
    else{const ab=trWeiter(tr,d.x,d.y,st?st.d:1,d.u);if(d.u&&tr.length>1){const v=tr[tr.length-2];this.torFx(v.x,v.y,d.x,d.y);}
      if(this.roundOn&&this.alive[myJid])this.gekreuzt(tr,ab);}
    this.pos[j]={x:d.x,y:d.y};
  },
  // Die Spur des anderen kommt über das Netz etwas später an. Kreuzt ihr neues Stück meine Spur hinter mir, war einer von uns
  // zuerst da: Auf beiden Geräten zählt dieselbe Strecke s, darum scheidet genau der Zweite aus.
  gekreuzt(tr,ab){
    const m=this.trails[myJid];if(!m||!this.me)return;
    for(let i=Math.max(1,ab);i<tr.length;i++){const a=tr[i-1],b=tr[i];if(b.u)continue;const bw=Math.abs(b.x-a.x)>Math.abs(b.y-a.y);
      for(let k=m.length-1;k>0;k--){const p=m[k-1],q=m[k];if(q.u)continue;const mw=Math.abs(q.x-p.x)>Math.abs(q.y-p.y);if(mw===bw)continue;
        const x=bw?p.x:a.x,y=bw?a.y:p.y,W=bw?[a,b,p,q]:[p,q,a,b];   // W: erst die waagerechte, dann die senkrechte Strecke
        if(x<Math.min(W[0].x,W[1].x)||x>Math.max(W[0].x,W[1].x)||y<Math.min(W[2].y,W[3].y)||y>Math.max(W[2].y,W[3].y))continue;
        const ich=p.s+Math.abs(x-p.x)+Math.abs(y-p.y),er=a.s+Math.abs(x-a.x)+Math.abs(y-a.y);
        if(ich>er){this.me.x=x;this.me.y=y;this.die(ich);return;}
      }
    }
  },
  // Gastgeber: ein Gerät meldet sich. Beim ersten Countdown ist das der Normalfall; später ist es neu geladen oder nachgekommen.
  gemeldet(j,b){
    if(b)this.kann[j]=1;else delete this.kann[j];
    const start=this.runde===1&&!this.roundOn&&!this.urteil&&!this.neu[j];
    this.neu[j]=1;
    if(start){if(!this.alleNeu())return;
      const b=performance.now()-this.fx.lade[0]<1600?this.bahnJetzt():this.bahn;   // danach käme die Nachricht erst nach dem LOS an: nächste Runde
      if(!this.versetzt||b!==this.bahn){this.versetzt=true;if(b!==this.bahn){this.bahn=b;this.knoepfe();}this.aufstellen();this.sendeLage();}else if(this.bahn)this.sendeLage();return;}
    if(this.wins[j]==null)this.wins[j]=0;
    this.spaet[j]=1;this.alive[j]=false;delete this.trails[j];delete this.pos[j];delete this.fxTot[j];
    this.sendeLage();this.score();if(this.roundOn)this.gleichUrteil();
  },
  sendeLage(alt){rtSend({t:'tz',s:Math.round(this.uhrS),b:this.bahn,w:this.wunsch,...(alt?{alt}:{}),p:this.wins,n:this.urteil,v:this.versetzt?1:0,W:this.W,zu:Object.keys(this.spaet)});},
  lage(d){
    if(d.p)this.wins={...d.p};
    const zu=(d.zu||[]).includes(myJid),v=!!d.v,anders=v!==this.versetzt||(d.W&&d.W!==this.W);
    if(d.w!=null)this.wunsch=TR_BAHN[d.w]?d.w:0;
    if(d.b!=null&&d.b!==this.bahn&&TR_BAHN[d.b]&&(!this.roundOn||zu)){this.bahn=d.b;this.knoepfe();}
    this.bahnSagen(d.alt);
    this.versetzt=v;if(d.W)this.W=this.H=d.W;this.urteil=Math.max(this.urteil,d.n||0);
    if(!this.roundOn&&anders)this.aufstellen();
    if(zu){this.uhrS=d.s||0;this.warte=true;this.roundOn=false;this.aufstellen();clearInterval(countT);countT=null;$('count').style.display='none';}
    (d.zu||[]).forEach(j=>{this.alive[j]=false;delete this.trails[j];delete this.pos[j];delete this.fxTot[j];});
    this.score();
  },
  settle(){
    // v13.5 (Codex 2.5): NUR der Host wertet die Runde — vorher urteilte jedes
    // Gerät 450 ms nach seinem lokalen Kenntnisstand, spät eintreffende td-Pakete
    // ließen die Clients auseinanderlaufen (Sieger hier, Wiederholung dort).
    if(this.ended||!this.roundOn||!isHost)return;
    const dabei=this.spieler().filter(j=>!this.spaet[j]),living=dabei.filter(j=>this.alive[j]);
    if(living.length>1)return;                        // noch mehrere am Leben → weiter
    let w=living[0]||null,knapp=0;
    if(!w&&dabei.length>1){                            // beide kurz nacheinander: wer länger fuhr, gewinnt
      const r=dabei.map(j=>({j,s:this.ende[j]!=null?this.ende[j]:this.strecke(j),alt:this.ende[j]==null})).sort((a,b)=>b.s-a.s);
      if(r[0].s-r[1].s>=(r[0].alt||r[1].alt?30:TR_GLEICH)){w=r[0].j;knapp=1;}   // Gerät mit v16.98 meldet keine Strecke: gröber urteilen
    }
    const allein=dabei.length<2&&Object.keys(this.spaet).length>0;if(allein)w=null;   // alle anderen laden gerade neu: Runde zählt nicht
    const neu=this.alleNeu(),d={t:'tw',w,n:++this.urteil,v:neu?1:0,k:neu?1:0,kn:knapp,al:allein?1:0};
    d.p={...this.wins};if(w)d.p[w]=(d.p[w]||0)+1;
    d.b=this.bahnJetzt();
    rtSend(d);                                        // EIN Urteil für alle
    this.settleApply(w,d);
  },
  settleApply(w,d){
    d=d||{};
    if(this.ended||(!this.roundOn&&!d.p))return;
    this.roundOn=false;clearInterval(countT);countT=null;$('count').style.display='none';
    if(d.p)this.wins={...d.p};else if(w)this.wins[w]=(this.wins[w]||0)+1;
    this.versetzt=!!d.v;this.bahnNeu=TR_BAHN[d.b|0]?d.b|0:0;
    if(w){this.fx.sieg={w,t:performance.now()};Klang.fein(w===myJid?'runde':'runde_andere',{vol:w===myJid?.85:.6,start:.12,streu:0,sonst:()=>Klang.punkt()});}   // Rundensieg: Licht läuft durch die Siegerspur, der Rand nimmt ihre Farbe an
    this.fx.nah=0;
    this.meldung={w,oben:d.kn?'Um Haaresbreite!':'',text:w?(w===myJid?'Runde für dich!':'Runde für '+nameOf(w)+'!'):d.al?'Jetzt sind alle da. Los geht es!':'Alle gleichzeitig! Noch einmal.',f:w?colorOf(w):'#ffd166',t:performance.now()};
    this.score(w);
    clearTimeout(this.neuT);
    if(w&&this.wins[w]>=3){
      this.ended=true;
      const iWin=w===myJid;
      setTimeout(()=>{if(game===gTron&&this.ended)showOverlay(iWin?'🏆 Du gewinnst!':'✨ '+nameOf(w)+' gewinnt!',
        this.spieler().map(j=>(j===myJid?'Du':nameOf(j))+': '+(this.wins[j]||0)).join(', '),null,{art:iWin?'sieg':'andere',gewinner:[w],runde:null,stand:this.spieler().map(j=>({j,p:this.wins[j]||0})).sort((a,b)=>b.p-a.p)});},900);
    }else this.neuT=setTimeout(()=>{if(game===gTron)this.resetRound(!!d.k);},1100);
  },
  score(neu){                                             // drei Lichter je Spieler: Wer alle anhat, gewinnt
    const el=$('tron-score');el.innerHTML='';
    this.spieler().forEach(jid=>{
      const d=document.createElement('div'),n=this.wins[jid]||0;d.className='chip'+(n===2?' trball':'');
      d.innerHTML='<span class="cd" style="background:'+colorOf(jid)+'"></span>'
        +'<span class="nmk">'+(jid===myJid?'Du':esc(nameOf(jid)))+'</span><b class="trpunkte" role="img" aria-label="'+n+' von 3 Runden">'
        +[0,1,2].map(i=>'<i'+(i<n?' class="an" style="background:'+colorOf(jid)+'"':'')+'></i>').join('')+'</b>';
      el.appendChild(d);
      if(jid===neu&&n&&typeof Regung!=='undefined'&&d.querySelectorAll){const l=d.querySelectorAll('.trpunkte i')[n-1];if(l)Regung.los(l,'plopp');}   // das neue Licht springt an
    });
  },
  // Zeichnen (Runde 2, 22.12.2026): dunkler, polierter Boden mit Lichtlinien · Spuren als Lichtwände mit Schatten, vorn weißglühend,
  // nach hinten abkühlend · Läufer mit Lampe, die den Boden beleuchtet · Rand, der bei Gefahr aufleuchtet. Kein shadowBlur.
  // Ereignisse aus dem alive-Wechsel erkannt, darum je Aufprall genau einmal, auch bei doppelten Paketen.
  fxTot:{},fx:{aus:{},wi:{},nah:0,sieg:null,spruch:0},zT:0,
  aufprall(jid,t){
    const p=this.pos[jid],ich=jid===myJid,f=colorOf(jid);this.fx.aus[jid]=t;
    if(!p){Klang.crash();return;}
    const v=TR_V[ich?this.dir:this.richtung(jid)],zurueck=Math.atan2(-v[1],-v[0]);
    Saft.splitter(p.x,p.y,[f,'#ffffff',f],ich?26:16,{winkel:zurueck,streu:2.6,tempo:ich?5:3.6,leben:40,g:0,gross:5.5});
    Saft.funken(p.x,p.y,f,ich?14:8,2.4,30);
    Saft.ring(p.x,p.y,'#ffffff',26,14,5);Saft.ring(p.x,p.y,f,ich?78:52,30,4);
    if(ich)Saft.stoss(v[0]*9,v[1]*9);else Saft.stoss(v[0]*3,v[1]*3);
    this.fx.welle={x:p.x,y:p.y,t,r:ich?150:95};
    Klang.fein('aufprall',{vol:ich?1:.6,hoehe:ich?1:1.14,pan:this.seite(p.x),ab:90,sonst:()=>Klang.crash()});
  },
  richtung(jid){const tr=this.trails[jid],n0=tr?tr.length:0,n=n0>2&&tr[n0-1].u?n0-1:n0;if(n<2)return this.starts?this.platz(jid).d:1;
    const dx=tr[n-1].x-tr[n-2].x,dy=tr[n-1].y-tr[n-2].y;return Math.abs(dx)>Math.abs(dy)?(dx>0?1:3):(dy>0?2:0);},
  // Pfad des Spurstücks, das a bis b Pixel hinter dem Kopf p liegt
  stueck(ctx,tr,p,a,b){
    let weg=0,x=p.x,y=p.y,an=false;ctx.beginPath();
    for(let i=tr.length-1;i>=0&&weg<b;i--){
      const q=tr[i],l=Math.hypot(q.x-x,q.y-y);if(l<.01)continue;
      if(weg+l>a){const u=Math.max(0,(a-weg)/l),w=Math.min(1,(b-weg)/l);
        if(!an){ctx.moveTo(x+(q.x-x)*u,y+(q.y-y)*u);an=true;}
        ctx.lineTo(x+(q.x-x)*w,y+(q.y-y)*w);}
      weg+=l;x=q.x;y=q.y;
      if(q.u&&i>0){x=tr[i-1].x;y=tr[i-1].y;if(an)ctx.moveTo(x,y);}}
    return an;
  },
  draw(t){
    const W=this.W,H=this.H,ctx=buehneScharf($('tron-cv'),W,H),F=this.fx,schmuck=!SAFT_RUHIG&&!Saft.sparsam;
    const ms=Math.min(100,Math.max(0,t-this.zT));this.zT=t;
    for(const jid in this.alive){                       // Aufprall erkennen (eigener + fremder)
      if(this.fxTot[jid]===true&&this.alive[jid]===false)this.aufprall(jid,t);
      this.fxTot[jid]=this.alive[jid];
    }
    ctx.globalAlpha=1;
    ctx.save();Saft.ruckAnwenden(ctx);
    this.takt(ms);
    this.boden(ctx,W,H,t,schmuck);
    if(this.bahn===1)this.tore(ctx,W,t);
    ctx.lineCap='round';ctx.lineJoin='round';
    const vor=!this.roundOn&&!this.meldung&&!this.ended&&!this.warte;
    if(!Saft.sparsam)for(const jid in this.pos)if(this.alive[jid]){const p=this.kopf(jid,t);if(p)this.schein(ctx,p,colorOf(jid),jid===myJid?50:40);}   // Lampe beleuchtet den Boden
    for(const jid in this.trails)this.spur(ctx,jid,t,schmuck);
    if(this.bahn===2)this.halle(ctx,W,t);
    for(const jid in this.pos){
      const p=this.kopf(jid,t),f=colorOf(jid);if(!p)continue;
      if(!this.alive[jid]){                             // Rest des Läufers glüht nach
        const q=F.aus[jid]?Math.min(1,(t-F.aus[jid])/700):1;
        ctx.fillStyle='#39445f';ctx.beginPath();ctx.arc(p.x,p.y,4.4,0,7);ctx.fill();
        if(q<1){ctx.globalAlpha=1-q;ctx.fillStyle='#ffffff';ctx.beginPath();ctx.arc(p.x,p.y,4.4+5*(1-q),0,7);ctx.fill();ctx.globalAlpha=1;}
        continue;}
      if(vor)this.ladering(ctx,jid,p,f,t);
      this.laeufer(ctx,jid,p,f,ms);
      if(vor)this.startschild(ctx,jid,p,f,t);
      else if(jid===myJid&&this.roundOn&&t-this.startT<650){const a=(t-this.startT)/650;   // „das bin ich“: Ring läuft nach dem Start auseinander
        ctx.globalAlpha=.7*(1-a);ctx.strokeStyle='#ffffff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(p.x,p.y,9+26*Ease.raus(a),0,7);ctx.stroke();ctx.globalAlpha=1;}
    }
    this.rand(ctx,W,H,t);
    Saft.zeichne(ctx,1,W,H);
    ctx.restore();
    if(vor)this.kopfzeile(ctx,W);
    if(this.meldung)this.ansage(ctx,W,H*.46,this.meldung.oben,this.meldung.text,this.meldung.f,SAFT_RUHIG?1:(t-this.meldung.t)/300);
    else if(this.warte)this.ansage(ctx,W,H*.1,'','Gleich fährst du mit!','#ffd166',1);
  },
  // Anzeige-Takt der Bahn: meine eigene Strecke, nach dem Ausscheiden und beim Zuschauen die des Weitesten, der noch fährt
  takt(ms){
    if(!this.bahn||!(this.roundOn||this.warte)){if(!this.meldung)this.uhrS=0;return;}
    if(this.warte)this.uhrS+=ms/16.67*this.SP;          // nachgekommen: Der Gastgeber hat die Uhr gestellt (tz.s)
    else if(this.alive[myJid]&&this.trails[myJid])this.uhrS=this.strecke(myJid);
    else{let w=0;for(const j in this.alive)if(this.alive[j])w=Math.max(w,this.strecke(j));this.uhrS=Math.max(w,this.uhrS+(this.uhrS<w+12?ms/16.67*this.SP:0));}
    if(this.bahn!==2)return;
    const n=trStufe(this.uhrS),F=this.fx,w=n<TR_EIN.stufen&&this.uhrS>TR_EIN.start+n*TR_EIN.takt-TR_EIN.warn?n+1:0;
    if(F.stufe!==undefined&&n===F.stufe+1){Klang.fein('zu',{vol:.75,hoehe:1+.05*n,streu:0});Saft.schuettel(2.5);}
    if(F.warn!==undefined&&w&&w!==F.warn)Klang.fein('zaehlen',{vol:.45,hoehe:.8,streu:0});
    F.stufe=n;F.warn=w;                                 // beim ersten Blick (nachgekommen) nur merken
  },
  torFx(x,y,x2,y2,ich){
    const f=x!==x2?TR_TORF[0]:TR_TORF[1];
    for(const [a,b] of [[x,y],[x2,y2]]){Saft.ring(a,b,f,ich?34:24,18,4);Saft.splitter(a,b,[f,'#ffffff'],ich?8:4,{winkel:Math.atan2(this.H/2-b,this.W/2-a),streu:1.6,tempo:3,leben:18,g:0,gross:3});}
    Klang.fein('tor',{vol:ich?.75:.3,pan:this.seite(x2),ab:90});
  },
  // Lichttore: Gegenüberliegende haben dieselbe Farbe, Pfeile laufen hinaus. Beim Schließen schieben sich Blenden von den Seiten zu
  tore(ctx,W,t){
    const h=trTor(W,this.uhrS),v=W*TR_TOR.halb,q=this.uhrS%(TR_TOR.offen+TR_TOR.zuT+TR_TOR.zu+TR_TOR.aufT),eilig=q>TR_TOR.offen-60&&q<TR_TOR.offen+TR_TOR.zuT;
    ctx.lineCap='butt';
    for(let i=0;i<4;i++){
      const f=TR_TORF[i%2];ctx.save();ctx.translate(W/2,W/2);ctx.rotate(i*Math.PI/2);ctx.translate(W/2,0);      // jetzt ist rechts außen, y läuft am Rand entlang
      ctx.fillStyle='#050914';ctx.fillRect(-3.6,-v,20,2*v);
      if(h>0){ctx.fillStyle=f;ctx.globalAlpha=.24;ctx.fillRect(-15,-h,15,2*h);
        const z=SAFT_RUHIG?0:(t/90)%8;ctx.globalAlpha=.85-z*.06;ctx.strokeStyle=f;ctx.lineWidth=2.6;ctx.beginPath();   // alle Pfeile in einem Zug
        for(let y=-Math.floor((h-6)/16)*16;y<=h-6;y+=16){ctx.moveTo(-15+z,y-4.5);ctx.lineTo(-10+z,y);ctx.lineTo(-15+z,y+4.5);}
        ctx.stroke();ctx.globalAlpha=1;}
      ctx.fillStyle=eilig&&(SAFT_RUHIG||t%300<170)?'#ffd166':'#7ff0ff';                                            // Blenden: tödlich wie der Rand
      if(h<v){ctx.fillRect(-3.4,-v,3.4,v-h);ctx.fillRect(-3.4,h,3.4,v-h);}
      ctx.fillStyle=f;ctx.fillRect(-9,-v-3.5,9,3.5);ctx.fillRect(-9,v,9,3.5);ctx.restore();                         // Pfosten
    }
    ctx.globalAlpha=1;ctx.lineCap='round';
  },
  // Enge Halle: Was hinter der Wand liegt, ist dunkel. Der nächste Streifen glimmt gelb, bevor die Wand nachrückt
  halle(ctx,W,t){
    const s=this.uhrS,e=trEin(W,s),n=trStufe(s),b=W*TR_EIN.schritt,rahmen=(a,c,f)=>{ctx.fillStyle=f;ctx.fillRect(a,a,W-2*a,c-a);ctx.fillRect(a,W-c,W-2*a,c-a);ctx.fillRect(a,c,c-a,W-2*c);ctx.fillRect(W-c,c,c-a,W-2*c);};
    const bis=TR_EIN.start+n*TR_EIN.takt-s;
    if(n<TR_EIN.stufen&&bis<TR_EIN.warn&&this.roundOn){
      const q=1-bis/TR_EIN.warn;ctx.globalAlpha=(.14+.24*q)*(SAFT_RUHIG?1:.75+.25*Math.sin(t/70));rahmen(e,b*(n+1),'#ffb84d');
      ctx.globalAlpha=.55+.4*q;rahmen(b*(n+1)-.9,b*(n+1)+.9,'#ffd166');ctx.globalAlpha=1;}
    if(e<=0)return;
    rahmen(-16,e-4,'#04070f');rahmen(e-4.5,e-2,'#123f4c');rahmen(e-2,e+2,'#1f7f95');rahmen(e-.8,e+.8,'#d8fbff');   // nur deckende Rechtecke: Striche und Transparenz kosteten hier das Doppelte
  },
  spur(ctx,jid,t,schmuck){
    const tr=this.trails[jid],lebt=this.alive[jid],p=this.kopf(jid,t),f=colorOf(jid),F=this.fx;if(tr.length<2||!p)return;
    const laenge=tr[tr.length-1].s||0,weg=()=>{ctx.beginPath();ctx.moveTo(tr[0].x,tr[0].y);for(let i=1;i<tr.length;i++)if(tr[i].u)ctx.moveTo(tr[i].x,tr[i].y);else ctx.lineTo(tr[i].x,tr[i].y);ctx.lineTo(p.x,p.y);};
    const aus=lebt||!F.aus[jid]?0:Math.min(laenge,(t-F.aus[jid])*.9);   // nach dem Aufprall erlischt sie vom Kopf her
    if(!Saft.sparsam){ctx.save();ctx.translate(1.8,2.6);weg();ctx.strokeStyle='#01030a';ctx.globalAlpha=.55;ctx.lineWidth=4.4;ctx.stroke();ctx.restore();}   // Schatten: die Wand steht auf dem Boden
    weg();ctx.strokeStyle=f;
    ctx.globalAlpha=lebt?.2:.13;ctx.lineWidth=10;ctx.stroke();        // Schein
    ctx.globalAlpha=lebt||aus<laenge?1:.6;ctx.lineWidth=3.6;ctx.stroke();   // Kern (auch ausgeschieden noch tödlich, darum gut sichtbar)
    if(!lebt&&aus>0&&aus<laenge&&this.stueck(ctx,tr,p,0,aus)){ctx.globalAlpha=.5;ctx.strokeStyle='#0a1020';ctx.lineWidth=3.8;ctx.stroke();
      if(this.stueck(ctx,tr,p,aus,aus+14)){ctx.globalAlpha=1;ctx.strokeStyle='#ffffff';ctx.lineWidth=3;ctx.stroke();}}
    if(lebt){
      ctx.strokeStyle='#ffffff';
      if(jid===myJid){weg();ctx.globalAlpha=.55;ctx.lineWidth=1.1;ctx.stroke();}   // weißer Kern: das ist meine Spur
      if(schmuck)for(const [b,a,d] of [[46,.4,2.5],[16,.75,3.1]])if(this.stueck(ctx,tr,p,0,b)){ctx.globalAlpha=a;ctx.lineWidth=d;ctx.stroke();}   // frisch gezogen glüht sie, dahinter kühlt sie ab
      for(let i=tr.length-2;i>0;i--){const q=(laenge-tr[i].s)/46;if(!(q<1))break;   // frische Ecke: Knoten blitzt auf
        ctx.globalAlpha=(1-q)*.9;ctx.fillStyle='#ffffff';ctx.beginPath();ctx.arc(tr[i].x,tr[i].y,2.2+3*(1-q),0,7);ctx.fill();}
    }
    if(F.sieg&&F.sieg.w===jid&&!SAFT_RUHIG){              // Rundensieg: zwei Lichter laufen vom Start zum Kopf
      for(const v of [0,260]){const q=(t-F.sieg.t-v)/620;if(q<0||q>1)continue;const m=laenge*(1-Ease.beide(q));
        if(this.stueck(ctx,tr,p,Math.max(0,m-22),m+22)){ctx.globalAlpha=.35;ctx.strokeStyle=f;ctx.lineWidth=15;ctx.stroke();ctx.globalAlpha=1;ctx.strokeStyle='#ffffff';ctx.lineWidth=4.4;ctx.stroke();}}}
    ctx.globalAlpha=1;
  },
  // Läufer von oben: Rumpf in der Spielerfarbe, helle Kanzel, Lichtkegel nach vorn. Die Nase liegt auf der Stelle, die zählt.
  laeufer(ctx,jid,p,f,ms){
    const ich=jid===myJid,d=ich?(this.roundOn?this.dir:this.nextDir):this.richtung(jid),ziel=(d-1)*Math.PI/2;
    let w=this.fx.wi[jid];if(w===undefined||SAFT_RUHIG)w=ziel;
    let u=ziel-w;u=Math.atan2(Math.sin(u),Math.cos(u));w+=u*(1-Math.exp(-ms/32));this.fx.wi[jid]=w;
    const s=ich?Saft.feder('kurve',240):0,k=ich?1:.88;
    ctx.save();ctx.translate(p.x,p.y);ctx.rotate(w);
    ctx.fillStyle=f;ctx.globalAlpha=.10;ctx.beginPath();ctx.moveTo(2,0);ctx.lineTo(44,-15);ctx.lineTo(44,15);ctx.fill();
    ctx.globalAlpha=.14;ctx.beginPath();ctx.moveTo(2,0);ctx.lineTo(27,-8);ctx.lineTo(27,8);ctx.fill();ctx.globalAlpha=1;
    ctx.scale(k*(1+s*.5),k*(1-s*.5));
    ctx.fillStyle='rgba(1,3,10,.6)';this.kapsel(ctx,-13,-4.4,20,12);      // Schatten
    ctx.fillStyle='#0b1326';this.kapsel(ctx,-14,-6.4,20.5,12.8);           // dunkler Rahmen trennt ihn von jeder Spur
    ctx.fillStyle=f;this.kapsel(ctx,-13,-5.4,18.5,10.8);
    ctx.fillStyle='rgba(255,255,255,.45)';this.kapsel(ctx,-11.5,-4.4,13,2.6);
    ctx.fillStyle='#ffffff';this.kapsel(ctx,ich?-5.5:-1.5,-2.6,ich?9.5:5.5,5.2);
    ctx.restore();
  },
  kapsel(ctx,x,y,b,h){const r=h/2;ctx.beginPath();ctx.arc(x+r,y+r,r,Math.PI/2,Math.PI*1.5);ctx.arc(x+b-r,y+r,r,-Math.PI/2,Math.PI/2);ctx.fill();},
  ladering(ctx,jid,p,f,t){                             // Countdown: der Ring um jeden Läufer füllt sich, bei LOS ist er voll
    const l=this.fx.lade;if(!l)return;const q=Math.max(0,Math.min(1,(t-l[0])/l[1]));
    ctx.lineWidth=2.4;ctx.strokeStyle='rgba(160,190,230,.22)';ctx.beginPath();ctx.arc(p.x,p.y,15,0,7);ctx.stroke();
    ctx.strokeStyle=f;ctx.beginPath();ctx.arc(p.x,p.y,15,-Math.PI/2,-Math.PI/2+Math.PI*2*q);ctx.stroke();
  },
  // Weicher Lichtfleck je Farbe: einmal gemalt, dann nur kopiert
  flecken:{},
  schein(ctx,p,f,r){
    let c=this.flecken[f];
    if(!c){c=document.createElement('canvas');c.width=c.height=96;const x=c.getContext&&c.getContext('2d');if(!x||!x.createRadialGradient)return;
      const g=x.createRadialGradient(48,48,2,48,48,48);g.addColorStop(0,f);g.addColorStop(.45,f+'55');g.addColorStop(1,f+'00');x.fillStyle=g;x.fillRect(0,0,96,96);this.flecken[f]=c;}
    ctx.globalAlpha=.34;ctx.drawImage(c,p.x-r,p.y-r,2*r,2*r);ctx.globalAlpha=1;
  },
  // Boden und Rand ändern sich nie: in der Auflösung der Leinwand vorgezeichnet, danach nur noch kopiert. hell: dieselben Linien, leuchtend
  bodenBild:null,
  bodenMalen(px,W,H){
    const k=px/W,r=Math.ceil(16*k),R=r/k,blatt=o=>{const c=document.createElement('canvas');c.width=px+2*r;c.height=Math.round(H*k)+2*r;const x=c.getContext&&c.getContext('2d',o);if(!x||!x.createLinearGradient)return null;x.scale(k,k);x.translate(R,R);return [c,x];};
    const A=blatt({alpha:false}),B=blatt();if(!A||!B)return null;const x=A[1],y=B[1];
    x.fillStyle='#050914';x.fillRect(-R,-R,W+2*R,H+2*R);
    let g=x.createLinearGradient(0,0,W,H);g.addColorStop(0,'#142444');g.addColorStop(.45,'#0a1430');g.addColorStop(1,'#060b1c');x.fillStyle=g;x.fillRect(0,0,W,H);   // Licht von links oben
    for(let i=0;i*40<W;i++)for(let j=0;j*40<H;j++){const n=(i*7+j*13+i*j*3)%5;x.fillStyle=n<2?'rgba(140,185,255,.020)':n===4?'rgba(0,0,10,.14)':'rgba(0,0,0,0)';x.fillRect(i*40+1,j*40+1,38,38);}   // Platten, jede etwas anders
    const linien=(c,a,b)=>{for(let i=20;i<W;i+=20){c.strokeStyle=i%40?a:b;c.lineWidth=i%40?.7:1.1;c.beginPath();c.moveTo(i,0);c.lineTo(i,H);c.moveTo(0,i);c.lineTo(W,i);c.stroke();}};
    linien(x,'rgba(100,170,255,.07)','rgba(100,180,255,.17)');linien(y,'rgba(130,215,255,.35)','rgba(170,235,255,.85)');
    for(let i=40;i<W;i+=40)for(let j=40;j<H;j+=40){x.fillStyle='rgba(150,215,255,.32)';x.fillRect(i-1.2,j-1.2,2.4,2.4);}
    g=x.createLinearGradient(0,0,0,22);g.addColorStop(0,'rgba(82,219,238,.20)');g.addColorStop(1,'rgba(82,219,238,0)');   // der Rand wirft Licht auf den Boden
    for(let i=0;i<4;i++){x.save();x.translate(W/2,H/2);x.rotate(i*Math.PI/2);x.translate(-W/2,-H/2);x.fillStyle=g;x.fillRect(0,0,W,22);x.restore();}
    x.strokeStyle='rgba(82,219,238,.22)';x.lineWidth=9;x.strokeRect(1,1,W-2,H-2);   // der Rand ist so tödlich wie eine Spur: er leuchtet
    x.strokeStyle='#1f7f95';x.lineWidth=4.4;x.strokeRect(1.6,1.6,W-3.2,H-3.2);
    x.strokeStyle='#d8fbff';x.lineWidth=1.5;x.strokeRect(1.4,1.4,W-2.8,H-2.8);
    return {cv:A[0],hell:B[0],px,W,R};
  },
  boden(ctx,W,H,t,schmuck){
    const px=$('tron-cv').width;let b=this.bodenBild;
    if(!b||b.px!==px||b.W!==W){b=this.bodenMalen(px,W,H);if(!b){ctx.fillStyle='#050914';ctx.fillRect(0,0,W,H);return;}this.bodenBild=b;}
    const R=b.R;ctx.drawImage(b.cv,-R,-R,W+2*R,H+2*R);
    if(!schmuck)return;
    for(let i=0;i<4;i++){                                // leise Lichtpunkte wandern auf den Linien: Die Bahn ist wach, auch wenn niemand fährt
      const z=t/(5200+i*900)+i*.37,q=z%1,n=Math.floor(z),e=40*(1+(n*5+i*3)%(Math.ceil(W/40)-1)),a=((n+i)%2?1-q:q)*(W+60)-30,l=(n+i)%2?26:-26;
      ctx.strokeStyle='#8fe6ff';ctx.lineWidth=1.3;ctx.globalAlpha=.16;ctx.beginPath();if(i%2){ctx.moveTo(e,a);ctx.lineTo(e,a+l);}else{ctx.moveTo(a,e);ctx.lineTo(a+l,e);}ctx.stroke();
      ctx.globalAlpha=.42;ctx.beginPath();if(i%2){ctx.moveTo(e,a);ctx.lineTo(e,a+l*.35);}else{ctx.moveTo(a,e);ctx.lineTo(a+l*.35,e);}ctx.stroke();ctx.globalAlpha=1;}
    const w=this.fx.welle;if(!w)return;const q=(t-w.t)/520;if(!(q<1)){this.fx.welle=null;return;}
    const r=w.r*Ease.raus(q),k=b.px/W,x0=Math.max(0,w.x-r),y0=Math.max(0,w.y-r),x1=Math.min(W,w.x+r),y1=Math.min(H,w.y+r);   // Aufprall: die Linien leuchten als Welle auf
    ctx.save();ctx.beginPath();ctx.arc(w.x,w.y,r,0,7);ctx.arc(w.x,w.y,Math.max(0,r-34),0,7,true);ctx.clip();ctx.globalAlpha=(1-q)*.9;
    if(x1-x0>1&&y1-y0>1)ctx.drawImage(b.hell,(x0+R)*k,(y0+R)*k,(x1-x0)*k,(y1-y0)*k,x0,y0,x1-x0,y1-y0);ctx.restore();
  },
  rand(ctx,W,H,t){                                     // Vorwarnung: Die Wand vor mir glüht, je näher ich komme · Rundensieg: Rand in der Farbe des Siegers
    const m=this.me,s=this.fx.sieg;
    if(s){const q=(t-s.t)/900;if(q<1){ctx.globalAlpha=(SAFT_RUHIG?.5:Math.sin(Math.PI*Math.min(1,q*1.15+.05)))*.85;if(ctx.globalAlpha>0){ctx.strokeStyle=colorOf(s.w);ctx.lineWidth=6;ctx.strokeRect(2,2,W-4,H-4);}ctx.globalAlpha=1;}}
    if(!this.roundOn||!m||!this.alive[myJid])return;
    const v=TR_V[this.dir],i=this.bahn===2?trEin(W,this.uhrS):0,d=(v[0]>0?W-m.x:v[0]<0?m.x:v[1]>0?H-m.y:m.y)-i;if(d>52||d<0)return;
    if(this.bahn===1&&Math.abs((v[0]?m.y:m.x)-W/2)<trTor(W,this.uhrS+d))return;   // Das Tor ist noch offen, wenn ich dort bin
    const a=1-d/52,l=12+34*a,x=v[0]>0?W-2-i:v[0]<0?2+i:m.x,y=v[1]>0?H-2-i:v[1]<0?2+i:m.y,z=v[0]?[0,1]:[1,0];
    ctx.strokeStyle='#ffd166';ctx.lineWidth=3+3*a;ctx.globalAlpha=.25+.7*a;ctx.beginPath();ctx.moveTo(x-z[0]*l,y-z[1]*l);ctx.lineTo(x+z[0]*l,y+z[1]*l);ctx.stroke();ctx.globalAlpha=1;
  },
  // Anzeige-Ort des Kopfes: fremde Köpfe laufen zwischen zwei Paketen (50 ms) gleichmäßig weiter, statt zu springen
  zeig:{x:0,y:0},
  kopf(jid,t){
    const p=this.pos[jid],tr=this.trails[jid];if(!p||jid===myJid||!this.alive[jid]||!this.roundOn||!tr||tr.length<2)return p;
    const b=tr[tr.length-1],r=TR_V[this.richtung(jid)],v=Math.max(0,Math.min(60,t-(this.letzt[jid]||t)))/16.67*this.SP;
    this.zeig.x=Math.max(3,Math.min(this.W-3,b.x+r[0]*v));this.zeig.y=Math.max(3,Math.min(this.H-3,b.y+r[1]*v));return this.zeig;
  },
  schrift(ctx,px){px=Math.max(px,14*320/($('tron-cv').clientWidth||320));ctx.font='800 '+px*this.W/320+'px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';},
  startschild(ctx,jid,p,f,t){                          // vor dem Start: Name und Richtung an jedem Kopf
    const ich=jid===myJid,d=ich?this.nextDir:this.platz(jid).d,v=TR_V[d],h=24+(ich?2.5*Math.sin(t/140):0),k=this.W/320;
    const x=p.x+v[0]*h,y=p.y+v[1]*h;
    ctx.fillStyle=ich?'#ffffff':f;ctx.beginPath();ctx.moveTo(x+v[0]*9,y+v[1]*9);ctx.lineTo(x-v[1]*6,y+v[0]*6);ctx.lineTo(x+v[1]*6,y-v[0]*6);ctx.fill();
    this.schrift(ctx,ich?13:10);const n=ich?'Du':nameOf(jid),b=Math.min(90*k,ctx.measureText(n).width||0)/2+4;
    ctx.fillStyle=ich?'#ffffff':f;ctx.fillText(n,Math.max(b,Math.min(this.W-b,p.x)),p.y+(p.y>this.H-60?-24:24)*k,90*k);
  },
  kopfzeile(ctx,W){                                    // zwischen den Runden: worum es geht
    const b=this.spieler().filter(j=>(this.wins[j]||0)===2),k=W/320;
    const s=b.length>1?'Diese Runde entscheidet!':b.length?(b[0]===myJid?'Dir fehlt noch eine Runde!':nameOf(b[0])+' fehlt noch eine Runde!'):this.runde===1?'Drei Runden bis zum Sieg':'Runde '+this.runde;
    if(this.bahn){const L=TR_BAHN[this.bahn];this.schrift(ctx,17);ctx.fillStyle='#ffffff';ctx.fillText(L.name,W/2,W*.13,W*.8);
      if(this.runde<3){this.schrift(ctx,12);ctx.fillStyle='#bfeefa';ctx.fillText(L.text,W/2,W*.195,W*.94);}}
    this.schrift(ctx,13);ctx.fillStyle=b.length?'#ffd166':'rgba(233,239,252,.85)';ctx.fillText(s,W/2,W*.27,W*.8);
  },
  ansage(ctx,W,y,oben,text,f,q){                       // Band klappt auf, der Text federt hinein (q: 0 bis 1)
    q=Math.max(0,Math.min(1,q));const k=W/320,h=30*k*Ease.raus(Math.min(1,q*1.8));ctx.fillStyle='rgba(5,9,20,.84)';ctx.fillRect(0,y-h,W,2*h);
    ctx.fillStyle=f;ctx.fillRect(0,y-h,W,1.8*k);ctx.fillRect(0,y+h-1.8*k,W,1.8*k);
    if(q<.2)return;const g=q<1?.7+.3*Ease.feder((q-.2)/.8):1;ctx.save();ctx.translate(W/2,y);ctx.scale(g,g);ctx.translate(-W/2,-y);
    if(oben){this.schrift(ctx,11);ctx.fillStyle='#ffd166';ctx.fillText(oben,W/2,y-15*k,W*.9);}
    this.schrift(ctx,21);ctx.fillStyle='#ffffff';ctx.fillText(text,W/2,y+(oben?7*k:0),W*.92);ctx.restore();
  },
  onLeave(jid){delete this.kann[jid];delete this.trails[jid];delete this.pos[jid];this.alive[jid]=false;delete this.neu[jid];
    this.score();this.settle();},
  destroy(){if(this.raf)cancelAnimationFrame(this.raf);this.raf=0;clearTimeout(this.uhrT);clearTimeout(this.neuT);
    clearInterval(countT);countT=null;$('count').style.display='none';}
};
// Wer die App verlässt, fährt nicht weiter: Die Spur endet, statt stehen zu bleiben und so die Runde zu gewinnen
if(typeof document.addEventListener==='function')document.addEventListener('visibilitychange',()=>{if(document.hidden&&game===gTron&&gTron.roundOn&&!gTron.ended)gTron.die();});
addEventListener('keydown',e=>{
  if(gameId!=='tron')return;
  const k=String(e.key||''),m={ArrowUp:0,ArrowRight:1,ArrowDown:2,ArrowLeft:3,w:0,d:1,s:2,a:3}[k.length===1?k.toLowerCase():k];   // v16.61: auch mit Feststelltaste
  if(m!==undefined){gTron.turn(m);e.preventDefault();}
});
(function(){                                          // v16.61 Joypad: Wischen ohne Abheben (der Anker wandert mit)
  const cv=$('tron-cv');
  if(typeof Joypad==='undefined'||!cv||typeof cv.addEventListener!=='function')return;
  trJp.wischen(cv,{schwelle:18,aktiv:()=>gameId==='tron',onDir:d=>gTron.turn(d)});
})();

registerGame('tron',gTron);
// ── Bot (v16.62 aus solo.js hierher verlegt, Muster v16.36; gehört dem Gewerk joypad) ──
// 22.12.2026: Bis v16.98 schaute jeder Bot nur geradeaus (tronLook); Omega drehte am frühesten ab, sperrte sich selbst ein und
// war der schwächste (Kind-Modell: 60 % der Runden gegen Omega, 6 % gegen Kuno). Jetzt entscheidet diese Tabelle, gemessen mit
// _tests/tron_sim.js. sicht: Pixel bis zur Gefahr · takt: ms zwischen zwei Blicken · irrt: Anteil falscher Kurven ·
// raum: Anteil der Kurven mit Blick auf den freien Platz (sonst nur auf die gerade Strecke) · lust: Kurven ohne Not je Blick
//  Pieps: schaut kurz und selten, dreht oft falsch · Kuno: weite Sicht, ruhig · Flinka: fährt knapp und wild
//  Robo: genau, kaum Umwege · Omega: sieht fast immer, wo Platz ist
const TRON_BOT={1:{sicht:26,takt:200,irrt:.30,raum:0,lust:.03},2:{sicht:60,takt:190,irrt:.22,raum:.2,lust:.01},
  3:{sicht:24,takt:90,irrt:.12,raum:.4,lust:.07},4:{sicht:34,takt:90,irrt:.08,raum:.8,lust:.02},5:{sicht:34,takt:85,irrt:.06,raum:.85,lust:.02}};
function botTronFrei(x,y,s){                           // frei? (Wand + alle Spuren, wie hit()); s = Strecke, bei der er dort ist
  if(gTron.wand(x,y,s===undefined?gTron.strecke('bot'):s))return false;
  for(const jid in gTron.trails)if(trAbstand(gTron.trails[jid],x,y,TR_NAH,jid==='bot'?TR_FREI:0)<TR_NAH)return false;
  return true;
}
function botTronRay(x,y,d,max,s0){                     // freie Strecke in Richtung d (px), auch durch ein Lichttor und mit Blick darauf, wo die Wand dann steht
  const v=TR_V[d],p={x,y};if(s0===undefined)s0=gTron.strecke('bot');
  for(let s=4;s<=max;s+=4){p.x+=v[0]*4;p.y+=v[1]*4;gTron.tor(p,s0+s);if(!botTronFrei(p.x,p.y,s0+s))return s-4;}
  return max;
}
const TR_ZELLE=10;
function botTronPlatz(x,y,d){                          // freie Zellen (10 px), die man nach der Kurve erreichen kann
  const n=Math.ceil(gTron.W/TR_ZELLE),voll=new Uint8Array(n*n),z=w=>Math.max(0,Math.min(n-1,Math.floor(w/TR_ZELLE)));
  const s0=gTron.strecke('bot'),e=gTron.bahn===2?Math.ceil((trEin(gTron.W,s0+150))/TR_ZELLE):0,h=gTron.bahn===1?trTor(gTron.W,s0+60)/TR_ZELLE-1:0;
  if(e)for(let c=0;c<n;c++)for(let r=0;r<n;r++)if(c<e||r<e||c>=n-e||r>=n-e)voll[r*n+c]=1;
  for(const j in gTron.trails){const tr=gTron.trails[j];
    for(let i=1;i<tr.length;i++){if(tr[i].u)continue;const a=tr[i-1],b=tr[i],x1=z(Math.max(a.x,b.x)),y1=z(Math.max(a.y,b.y));
      for(let c=z(Math.min(a.x,b.x));c<=x1;c++)for(let r=z(Math.min(a.y,b.y));r<=y1;r++)voll[r*n+c]=1;}}
  const s=z(y+TR_V[d][1]*TR_ZELLE)*n+z(x+TR_V[d][0]*TR_ZELLE);if(voll[s])return 0;
  const Q=[s];voll[s]=1;
  for(let i=0;i<Q.length;i++){const c=Q[i]%n,r=(Q[i]-c)/n;
    for(const v of TR_V){let c2=c+v[0],r2=r+v[1];
      if(h>0){if((c2<0||c2>=n)&&Math.abs(r+.5-n/2)<h)c2=(c2+n)%n;if((r2<0||r2>=n)&&Math.abs(c+.5-n/2)<h)r2=(r2+n)%n;}
      const k=r2*n+c2;if(c2>=0&&r2>=0&&c2<n&&r2<n&&!voll[k]){voll[k]=1;Q.push(k);}}}
  return Q.length;
}
function botTronWahl(b,P){                             // nach links, nach rechts oder geradeaus?
  const L=(b.dir+3)%4,R=(b.dir+1)%4,l=botTronRay(b.x,b.y,L,200,b.s),r=botTronRay(b.x,b.y,R,200,b.s);
  if(Math.max(l,r)<8)return b.dir;                     // beidseits zu: geradeaus bis zum Schluss
  if(Math.min(l,r)<8)return l>r?L:R;
  let z=l===r?(Math.random()<0.5?L:R):l>r?L:R;
  if(Math.random()<P.raum){const pl=botTronPlatz(b.x,b.y,L),pr=botTronPlatz(b.x,b.y,R);if(Math.abs(pl-pr)>4)z=pl>pr?L:R;}
  return Math.random()<P.irrt?(z===L?R:L):z;
}
function botTron(t){
  const m=botMerk,g=gTron;
  if(g.ended)return;
  if(!g.roundOn){                                      // vor dem Start: auf Startplatz syncen
    const p=g.pos&&g.pos['bot'];
    if(p&&g.starts&&!g.meldung){m.tron={x:p.x,y:p.y,dir:g.starts[idxOf('bot')%4].d,dead:false,kurve:99,blick:0,s:0};m.tronT=0;}
    return;
  }
  if(!m.tron||m.tron.dead||!g.alive['bot'])return;
  const P=TRON_BOT[soloStufe]||TRON_BOT[2],b=m.tron;
  let weg=(m.tronT?Math.min(200,t-m.tronT):60)/16.67*g.SP;m.tronT=t;   // genau so schnell wie das Kind, auch wenn der Takt schwankt
  if(b.kurve==null)b.kurve=99;if(b.s==null)b.s=g.strecke('bot');
  while(weg>0){
    if(b.kurve>=TR_KURVE&&t>=(b.blick||0)){
      b.blick=t+P.takt*(.7+Math.random()*.6);
      if(botTronRay(b.x,b.y,b.dir,P.sicht,b.s)<P.sicht-3||(Math.random()<P.lust&&b.kurve>40)){
        const d=botTronWahl(b,P);
        if(d!==b.dir){b.dir=d;b.kurve=0;botRt({t:'tp',x:b.x,y:b.y});}
      }
    }
    const l=Math.min(TR_SCHRITT,weg);weg-=l;b.kurve+=l;
    b.x+=TR_V[b.dir][0]*l;b.y+=TR_V[b.dir][1]*l;b.s+=l;
    if(g.bahn===1){const x=b.x,y=b.y;if(g.tor(b,b.s)){botRt({t:'tp',x,y});botRt({t:'tp',x:b.x,y:b.y,u:1});}}
    if(!botTronFrei(b.x,b.y,b.s)){                         // ehrlich gestorben — wie ein echter Peer
      b.dead=true;botRt({t:'tp',x:b.x,y:b.y});botRt({t:'td',s:g.strecke('bot')});return;
    }
  }
  botRt({t:'tp',x:b.x,y:b.y});
}
