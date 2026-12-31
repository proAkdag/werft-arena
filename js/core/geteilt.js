/* ═ geteilt.js · Zu zweit an einem Gerät (Zero 31.12.: „Am ipad sollte es auch möglich sein lokal multiplayer an einem Gerät zu spielen“)
   Zwei gewöhnliche Arena-Geräte laufen als zwei Hälften (iframes) derselben Seite: a ist Gastgeber, b ist Gast. Statt WebRTC trägt
   ein direkter Draht dieselben Texte wie der Datenkanal. Die Spiele merken davon nichts; kein WLAN, kein Code, keine Kamera.
   Drei Lagen je Spiel:
   · split: jedes Kind hat seine Bildhälfte mit eigener Bedienung.
   · feld:  ein großes Feld (Hälfte a), Finger rechts der Mitte reisen als Zeiger-Ereignisse in Hälfte b, die darunter liegt.
   · brett: ein großes Brett, zu sehen ist immer die Hälfte des Kindes, das dran ist.
   Sitzordnung (Zero 31.12.: „Man sitzt eher gegenüber beim gegeneinander spielen“): Blau und Orange sitzen an den kurzen Seiten, quer links und
   rechts, hochkant Blau unten und Orange oben. Bildhälften drehen sich zu ihrem Kind (gegen). Bretter liegen fest
   (Zero 31.12.: „soll das Feld sich nicht bei Mühle Schach etc drehen“); der Schalter „Drehen“ in der Kopfzeile dreht sie zu dem Kind, das dran
   ist, und steht bei jedem Start auf aus (Zero 31.12.: „über einen leicht erreichbaren Knopf …, Standardmäßig off“). Teamspiele, PC und die Wahl
   „Nebeneinander“ bleiben aufrecht. Hochkant dreht sich auch das eine große Feld um 90° (dreh). Bildhälften bekommen ein Maß, für das die Spiele
   gebaut sind (halbMass), und werden vergrößert. Am PC teilen sich beide die Tastatur (taste): links W A S D, rechts die Pfeile.
   Nicht dabei: Spiele mit Geheimnis (Flottenjagd), das Wortspiel (zwei Textfelder zugleich gehen nicht) und Spiele ab drei Kindern. Imposter hat einen eigenen Weg (imp_reihum.js).
   HAELFTE ('a', 'b' oder '') steht in state.js. Proben: _tests/geteilt_probe.py */
const GETEILT={hockey:'feld',pong:'feld',vier:'brett',mu:'brett',schach:'brett',
  run:'split',bombe:'split',bojen:'split',leucht:'split',schaetz:'split',waage:'split',team:'split',
  koop:'split',panzer:'split',stern:'split',schlange:'split',tron:'split'};
const GETEILT_KLEIN=600;                               // schmaler als so viele CSS-Pixel: nur große Felder und Bretter, keine Bildhälften
function geteiltKlein(){let w=window;try{if(HAELFTE)w=window.parent;}catch(e){}return Math.min(w.innerWidth,w.innerHeight)<GETEILT_KLEIN;}
// Maß einer Bildhälfte. Gemessen 31.12. an allen Spielen: quer passt bis 500 px Höhe, darüber erst ab 720; hoch passt unter 640 px Breite
// ab 790 px Höhe oder ab 1000 px Höhe. Dazwischen fehlte die letzte Tastenreihe (Rechnen) oder Texte lagen übereinander (Bombe).
function halbMass(w,h){
  if(w>h)return h>500&&h<720?{v:w*489/h,h:489,s:h/489}:{v:w,h,s:1};
  if(h>=1000||(w<640&&h>=790))return {v:w,h,s:1};
  let s=Math.max(1,w/636);if(h/s<790)s=h/790;
  return {v:Math.min(636,w/s),h:h/s,s};}
// Tasten für zwei: e.code → was das Spiel versteht. Rechnen: links die Zahlenreihe, rechts der Ziffernblock
const GT_RECHNEN={run:1,team:1,bombe:1,schaetz:1};
const GT_LINKS={KeyW:'ArrowUp',KeyA:'ArrowLeft',KeyS:'ArrowDown',KeyD:'ArrowRight',Space:' ',KeyB:'b'};
const GT_RECHTS={ArrowUp:'ArrowUp',ArrowLeft:'ArrowLeft',ArrowDown:'ArrowDown',ArrowRight:'ArrowRight',Enter:' ',NumpadEnter:' ',KeyL:'b',KeyI:'1',KeyO:'2',KeyP:'3'};
function geteiltTaste(code,g){                         // → [Hälfte, Taste] oder null
  const n=/^(Digit|Numpad)([0-9])$/.exec(code),rechnen=!!GT_RECHNEN[g];
  if(n)return [n[1]==='Digit'?'a':'b',n[2]];
  if(rechnen){if(code==='Space')return ['a','Enter'];if(code==='Enter'||code==='NumpadEnter')return ['b','Enter'];
    if(code==='KeyQ')return ['a','Backspace'];if(/^(NumpadDecimal|NumpadComma|NumpadSubtract|Backspace)$/.test(code))return ['b','Backspace'];}
  if(GT_LINKS[code])return ['a',GT_LINKS[code]];
  if(GT_RECHTS[code])return ['b',GT_RECHTS[code]];
  return null;}
const GT_HILFE={run:['Zahlen oben, Leertaste fertig, Q löscht','Ziffernblock, Enter fertig, Komma löscht'],leucht:['1 bis 5','Ziffernblock 1 bis 5'],waage:['Leertaste','Enter'],
  bojen:['W S zielen, A D Kraft, Leertaste','Pfeile zielen, Enter wirft'],koop:['W A S D, Kräfte 1 2 3, B Laden','Pfeile, Kräfte I O P, L Laden'],panzer:['W A S D, Leertaste schießt','Pfeile, Enter schießt'],
  pong:['W und S','Pfeil hoch und runter'],stern:['A und D','Pfeil hoch und runter'],sonst:['W A S D','Pfeiltasten']};
const geteiltPc=()=>{try{return matchMedia('(hover: hover) and (pointer: fine)').matches;}catch(e){return false;}};
function geteiltSperre(g){if(g==='imp'&&typeof impReihum==='function')return '';   // Imposter wird herumgereicht: Geteilt.imposter()
  return !GETEILT[g]?'Nicht an einem Gerät.':(GETEILT[g]==='split'&&geteiltKlein()?'Braucht einen größeren Bildschirm.':'');}

// ── In der Hälfte ──
const Halb={
  dranVon:{vier:()=>GAMES.vier.myTurn(),mu:()=>GAMES.mu.myTurn(),schach:()=>GAMES.schach.dran()},
  rein(s){const m=JSON.parse(s);if(isHost)hostOnMsg('b1',m);else joinOnMsg(m);},
  draht(ziel){return {readyState:'open',bufferedAmount:0,drin:true,close(){this.readyState='closed';},
    send(s){if(this.readyState==='open')setTimeout(()=>{try{ziel.rein(s);}catch(e){clog('Draht',e.message||e);}},0);}};},
  koppeln(name,andere,ziel){                           // andere: Name des anderen Kindes, ziel: dessen Halb
    blickMode=true;guestMode=true;players={};myName=name;
    if(HAELFTE==='a'){
      isHost=true;myJid='0';started=true;
      peers={b1:{pc:null,dc:this.draht(ziel),dcs:this.draht(ziel),name:andere,mode:'p2p',lastSeen:now(),born:now(),oid:'b'}};
      rebuildRoster();hostStartSnapLoop();
    }else{
      isHost=false;myJid='b1';started=false;roster=[];
      hostDC=this.draht(ziel);hostDCs=this.draht(ziel);joinConnected=true;joinAck=true;lastHostMsg=now();publishG(myG);
    }
    startRtt();},
  neuZeichnen(){GAMES.schach.render();},
  los(){snapDirty=true;sendSnap();enterMenu();},
  knopf(){return [...document.querySelectorAll('#s-play [id$="-ready"]')].find(e=>e.getClientRects().length&&!e.disabled)||null;},
  lage(){let dran=false;try{dran=!!(this.dranVon[gameId]&&this.dranVon[gameId]());}catch(e){}
    return {spiel:gameId,dran,ende:$('overlay').classList.contains('active'),knopf:!!this.knopf()};},
};
function halbStart(){                                  // aus init.js statt des normalen Starts
  document.documentElement.classList.add('haelfte','haelfte-'+HAELFTE);
  $('btn-menu-leave').textContent='Beenden';
  window.leaveToHome=()=>{try{window.parent.Geteilt.ende();}catch(e){}};   // „Beenden“ schließt beide Hälften
  // Beide Hälften hören dasselbe Tor: Klingt derselbe Ton drüben gerade schon, schweigt diese Hälfte
  ['probe','fein','ton','rauschen'].forEach(n=>{const o=Klang[n];if(typeof o!=='function')return;
    Klang[n]=function(x){let doppelt=false;try{doppelt=window.parent.Geteilt.tonDoppelt(n+':'+x,HAELFTE);}catch(e){}
      return doppelt?true:o.apply(this,arguments);};});
  // Tasten gehen immer erst an die Seite darum: Sie weiß, welchem Kind sie gehören
  ['keydown','keyup'].forEach(t=>addEventListener(t,e=>{if(e.isTrusted)try{window.parent.Geteilt.taste(e,t);}catch(x){}},true));
  addEventListener('storage',()=>{Klang.pegel();tonKnopf();});   // Ton in der anderen Hälfte umgestellt
  $('btn-dreh').onclick=()=>{const G=window.parent.Geteilt,an=!G.drehen;Klang.tipp();G.drehenSetzen(an);
    toast(an?'Das Brett dreht sich zu dem Kind, das dran ist.':'Das Brett bleibt liegen.');};
  window.Halb=Halb;window.halbBereit=true;
}

// ── Die Seite darum ──
const Geteilt={
  offen:false,uhr:0,sicht:'a',toene:{},art:'menu',dreh:false,drehen:false,
  tonDoppelt(k,h){const t=performance.now(),v=this.toene[k];if(v&&v[1]!==h&&t-v[0]<140)return true;this.toene[k]=[t,h];return false;},
  // Schon auf dem Namensbild laden beide Hälften unsichtbar; gezeigt werden sie erst, wenn in beiden die Spieleliste steht
  // (Zero 31.12.: „dauert das ein wenig bis es lädt. Zunächst kommt man in das Hauptmenü der App“)
  vorladen(gleich){
    if(this.kasten||location.protocol==='file:')return;
    window.__geteilt=true;
    const k=this.kasten=document.createElement('div');k.id='geteilt';k.className='laedt';
    k.innerHTML='<div id="gt-dreh"><iframe id="gt-b" title="Hälfte 2" allow="autoplay" tabindex="-1"></iframe><iframe id="gt-a" title="Hälfte 1" allow="autoplay" tabindex="-1"></iframe><div id="gt-finger"></div></div>'
      +'<div id="gt-wer" aria-live="polite"></div><div class="gt-hilfe" id="gt-ha"></div><div class="gt-hilfe" id="gt-hb"></div>'
      +'<div id="gt-vorhang" aria-hidden="true"><b></b><span>und</span><b></b></div>';
    document.body.appendChild(k);
    this.f={a:k.querySelector('#gt-a'),b:k.querySelector('#gt-b')};this.lagen='';this.artWar='';this.ordnen('menu');
    const holen=()=>{if(this.kasten===k)for(const h of ['a','b'])this.f[h].src=location.pathname+'?haelfte='+h;};
    if(gleich){k.classList.add('wartet');requestAnimationFrame(()=>requestAnimationFrame(holen));}else holen();   // sofort getippt: erst die Namen zeigen, dann laden
    this.finger();
  },
  bald(ms){clearTimeout(this.baldT);this.baldT=setTimeout(()=>{if($('s-geraet').classList.contains('active'))this.vorladen();},ms);},   // erst der Bildwechsel, dann die Arbeit
  start(na,nb){
    if(this.offen)return;
    if(location.protocol==='file:'){toast('Das geht nur in der Arena im Browser.');return;}
    this.vorladen(true);const k=this.kasten;clearTimeout(this.baldT);
    this.offen=true;this.drehen=false;this.sicht='a';this.lagen='';this.artWar='';this.endeWar=false;this.toene={};this.wechselT=0;this.art='menu';this.spiel='';this.hilfeFuer='';this.namen={a:na,b:nb};
    k.querySelectorAll('#gt-vorhang b').forEach((e,i)=>{e.textContent=[na,nb][i];});
    const t0=now(),liste=h=>{const s=this.w(h).document.querySelector('.screen.active');return !!s&&s.id==='s-menu';};
    const warte=()=>{if(!this.offen||this.kasten!==k)return;
      let da=false;try{da=this.w('a').halbBereit&&this.w('b').halbBereit;}catch(e){}
      if(da&&!this.H){const A=this.w('a'),B=this.w('b');this.H={a:A.Halb,b:B.Halb};
        A.Halb.koppeln(na,nb,B.Halb);B.Halb.koppeln(nb,na,A.Halb);A.Halb.los();
        this.uhr=setInterval(()=>{try{this.takt();}catch(e){clog('geteilt',e.message||e);}},80);}
      if(da&&liste('a')&&liste('b')){k.classList.remove('laedt','wartet');return;}
      if(now()-t0>20000){this.ende();toast('Das hat nicht geklappt. Bitte noch einmal versuchen.');return;}
      if(now()-t0>400)k.classList.add('wartet');       // die Namen sieht nur, wer schneller tippt, als die Hälften laden
      setTimeout(warte,30);};
    let bereit=false;try{bereit=this.w('a').halbBereit&&this.w('b').halbBereit;}catch(e){}
    if(!bereit)k.classList.add('wartet');
    this.ordnen('menu');setTimeout(warte,bereit?0:30);
  },
  w(h){return this.f[h].contentWindow;},
  imposter(){                                          // aus der Spieleliste: Das Gerät geht reihum, danach steht die Liste wieder da
    if(!this.offen||document.getElementById('imp-reihum'))return;
    this.kasten.style.visibility='hidden';impReihum({fertig:()=>{if(this.kasten)this.kasten.style.visibility='';}});},
  ende(){clearInterval(this.uhr);clearTimeout(this.baldT);this.offen=false;window.__geteilt=false;if(this.kasten)this.kasten.remove();this.kasten=null;this.H=null;this.bald(900);},   // noch auf dem Namensbild: die nächste Partie lädt schon
  takt(){
    const a=this.H.a.lage(),b=this.H.b.lage(),art=a.spiel?GETEILT[a.spiel]||'split':'menu';
    this.art=art;this.spiel=a.spiel;this.zuEnde=a.ende;
    if(a.spiel!==this.hilfeFuer){this.hilfeFuer=a.spiel;this.hilfe(a.spiel,art);}
    if(art==='brett'||art==='feld'){if(b.knopf&&!a.knopf&&!a.ende){const k=this.H.b.knopf();if(k)k.click();}}   // Hälfte b ist verdeckt: a drückt „Bereit“ für beide
    let soll='a';
    if(art==='brett'&&!a.ende)soll=b.dran&&!a.dran?'b':a.dran?'a':this.sicht;
    if(soll!==this.sicht){                             // erst landet der Stein, dann ist das andere Kind dran
      if(!this.wechselT)this.wechselT=performance.now()+(a.ende?0:650);
      if(performance.now()>=this.wechselT){this.blende([soll]);this.sicht=soll;this.wechselT=0;if(art==='brett'&&!a.ende)this.wer(soll);}
    }else this.wechselT=0;
    this.ordnen(art,a.ende);
  },
  gegen(art){if(geteiltPc())return false;
    return art==='brett'?this.drehen&&!this.zuEnde:art==='split'&&!SIEG_GEMEINSAM[this.spiel]&&loadCfg().gtSitz!=='neben';},
  kannDrehen(art){return art==='brett'&&(!geteiltPc()||this.spiel==='schach');},   // am PC sitzen beide davor: nur Schach tauscht dort die Seiten
  drehKnopf(){for(const h of ['a','b'])this.w(h).document.getElementById('btn-dreh').setAttribute('aria-checked',String(this.drehen));},
  drehenSetzen(an){this.drehen=an;this.drehKnopf();
    if(this.spiel==='schach')for(const h of ['a','b'])this.H[h].neuZeichnen();
    this.ordnen(this.art,this.zuEnde);this.blende([this.sicht]);},
  blende(H){H.forEach(h=>{const f=this.f[h];if(typeof f.animate==='function')f.animate([{opacity:0},{opacity:1}],{duration:320,easing:'ease-out'});});},   // neue Lage: weich statt hart
  sitz(h){const quer=innerWidth>=innerHeight;return h==='a'?(quer?90:0):(quer?270:180);},   // Drehung der Hälfte zu ihrem Kind
  wer(h){const e=this.kasten.querySelector('#gt-wer');e.style.rotate=(this.gegen(this.art)?this.sitz(h):0)+'deg';e.textContent=this.namen[h]+' ist dran';e.className=h;void e.offsetWidth;e.classList.add('an');
    clearTimeout(this.werT);this.werT=setTimeout(()=>e.classList.remove('an'),1000);},
  hilfe(g,art){                                        // am PC: welche Tasten gehören wem?
    const da=!!g&&(art==='split'||art==='feld')&&geteiltPc();clearTimeout(this.hilfeT);
    ['a','b'].forEach((h,i)=>{const e=this.kasten.querySelector('#gt-h'+h);e.classList.toggle('an',da);e.classList.toggle('oben',!!GT_RECHNEN[g]);   // beim Rechnen liegen unten die Tasten
      try{this.w(h).document.documentElement.classList.toggle('haelfte-pc',da);}catch(x){}
      if(da)e.textContent=this.namen[h]+': '+(GT_HILFE[g]||(GT_RECHNEN[g]?GT_HILFE.run:GT_HILFE.sonst))[i];});
    if(da)this.hilfeT=setTimeout(()=>this.kasten&&this.kasten.querySelectorAll('.gt-hilfe').forEach(e=>e.classList.remove('an')),12000);},
  taste(e,typ){
    if(!this.offen||!this.H||this.zuEnde||(this.art!=='split'&&this.art!=='feld')||e.ctrlKey||e.metaKey||e.altKey)return false;
    const z=geteiltTaste(e.code,this.spiel);if(!z)return false;
    e.preventDefault();e.stopImmediatePropagation();
    const [h,k]=z,w=this.w(h);
    if(typ==='keydown'&&!e.repeat&&(k===' '||k==='Enter')){const b=this.H[h].knopf();if(b){b.click();return true;}}   // „Bereit“
    w.document.body.dispatchEvent(new w.KeyboardEvent(typ,{key:k,code:e.code,repeat:e.repeat,bubbles:true,cancelable:true}));
    return true;},
  ordnen(art,ende){
    const W=innerWidth,H=innerHeight,quer=W>=H,gegen=this.gegen(art),schluessel=[art,this.sicht,W,H,!!ende,gegen].join();
    if(art==='feld')this.fingerLage(ende);
    if(schluessel===this.lagen)return;this.lagen=schluessel;
    if(art!==this.artWar||!!ende!==this.endeWar){this.artWar=art;this.endeWar=!!ende;this.blende(['a','b']);}
    const dreh=this.dreh=art==='feld'&&!quer&&!ende,D=this.kasten.querySelector('#gt-dreh').style;   // hochkant: Feld längs, Blau unten, Orange oben
    D.width=(dreh?H:W)+'px';D.height=(dreh?W:H)+'px';D.transform=dreh?'translateY('+H+'px) rotate(-90deg)':'none';
    const setz=(h,l,o,b,ho,z)=>{                       // Hälfte h füllt das Rechteck l, o, b, ho, gedreht zu ihrem Kind
      const r=gegen?this.sitz(h):0,q=r%180!==0,b0=q?ho:b,h0=q?b:ho,m=art==='split'?halbMass(b0,h0):{v:b0,h:h0,s:1},s=this.f[h].style;
      s.left=s.top='0';s.width=m.v+'px';s.height=m.h+'px';s.zIndex=z;
      s.transform='translate('+(r===90||r===180?l+b:l)+'px,'+(r>=180?o+ho:o)+'px) rotate('+r+'deg) translate('+(b0-m.v*m.s)/2+'px,'+(h0-m.h*m.s)/2+'px) scale('+m.s+')';};
    if(art==='split'){const q=quer?Math.floor(W/2)-2:Math.floor(H/2)-2;
      if(quer){setz('a',0,0,q,H,1);setz('b',W-q,0,q,H,1);}else{setz('a',0,gegen?H-q:0,W,q,1);setz('b',0,gegen?0:H-q,W,q,1);}
    }else{const w=dreh?H:W,h=dreh?W:H;setz('a',0,0,w,h,this.sicht==='a'?2:1);setz('b',0,0,w,h,this.sicht==='b'?2:1);}
    this.kasten.classList.toggle('hoch',!quer);
    try{this.w('b').document.documentElement.classList.toggle('haelfte-brett',art==='brett');}catch(e){}   // Orange ist dran: Ton und Beenden bleiben stehen
    try{for(const h of ['a','b'])this.w(h).document.documentElement.classList.toggle('haelfte-drehbar',this.kannDrehen(art));this.drehKnopf();}catch(e){}
    if(art!=='feld')this.kasten.querySelector('#gt-finger').style.display='none';
  },
  // ── Ein Feld, zwei Finger ──
  leinwand(h){return this.w(h).document.querySelector('#s-play canvas.bn-feld:not([hidden])')&&[...this.w(h).document.querySelectorAll('#s-play canvas')].find(c=>c.getClientRects().length);},
  fingerLage(ende){const f=this.kasten.querySelector('#gt-finger'),c=!ende&&this.leinwand('a'),knopf=this.H.a.lage().knopf;
    if(!c||knopf){f.style.display='none';return;}
    const r=c.getBoundingClientRect(),s=f.style;s.display='block';s.left=r.left+'px';s.top=r.top+'px';s.width=r.width+'px';s.height=r.height+'px';},
  finger(){
    const f=this.kasten.querySelector('#gt-finger'),wem={};
    const ort=e=>{const r=f.getBoundingClientRect();     // Lage im Feld 0…1, auch im gedrehten
      return this.dreh?[1-(e.clientY-r.top)/r.height,(e.clientX-r.left)/r.width]:[(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height];};
    const weiter=(e,typ,h)=>{if(!h)return;const c=this.leinwand(h);if(!c)return;
      const z=c.getBoundingClientRect(),o=ort(e);let u=o[0];
      if(h==='b'&&this.w('b').gHockeySpiegel&&this.w('b').gHockeySpiegel())u=1-u;   // Hockey zeigt dem Gast das Feld gespiegelt
      const unten=typ==='pointerdown'||(typ==='pointermove'&&!!wem[e.pointerId]);
      c.dispatchEvent(new (this.w(h).PointerEvent)(typ,{clientX:z.left+u*z.width,clientY:z.top+o[1]*z.height,pointerId:e.pointerId,
        pointerType:e.pointerType==='mouse'?'mouse':'touch',isPrimary:true,buttons:unten?1:0,pressure:unten?0.5:0,bubbles:true,cancelable:true}));};
    f.addEventListener('pointerdown',e=>{const h=wem[e.pointerId]=ort(e)[0]<0.5?'a':'b';
      try{f.setPointerCapture(e.pointerId);}catch(x){}weiter(e,'pointerdown',h);e.preventDefault();});
    // Maus ohne gedrückte Taste führt den Schläger der Seite, auf der sie steht (wie im Spiel zu zweit an zwei Geräten)
    f.addEventListener('pointermove',e=>weiter(e,'pointermove',wem[e.pointerId]||(e.pointerType==='mouse'?(ort(e)[0]<0.5?'a':'b'):null)));
    ['pointerup','pointercancel'].forEach(t=>f.addEventListener(t,e=>{const h=wem[e.pointerId];delete wem[e.pointerId];weiter(e,t,h);}));
  },
};
window.Geteilt=Geteilt;
if(typeof addEventListener==='function'&&typeof document!=='undefined')['keydown','keyup'].forEach(t=>addEventListener(t,e=>{if(e.isTrusted&&Geteilt.offen)Geteilt.taste(e,t);},true));
function gHockeySpiegel(){return gameId==='hockey'&&GAMES.hockey.spiegel();}

// ── Startbild „An einem Gerät“ ──
if(typeof document!=='undefined'&&$('btn-geraet')){
  $('btn-geraet').onclick=()=>{const c=loadCfg();$('geraet-n1').value=($('start-name').value||'').trim()||c.gname||'';$('geraet-n2').value=c.gname2||'';sitzZeigen();show('geraet');Geteilt.bald(350);};
  const sitzZeigen=()=>document.querySelectorAll('#gt-sitz button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.sitz===(loadCfg().gtSitz==='neben'?'neben':'gegen'))));
  document.querySelectorAll('#gt-sitz button').forEach(b=>{b.onclick=()=>{saveCfg({...loadCfg(),gtSitz:b.dataset.sitz});Klang.tipp();sitzZeigen();};});
  $('btn-geraet-back').onclick=()=>{show('login');Geteilt.ende();};
  $('btn-geraet-zwei').onclick=()=>{
    const a=safeName(($('geraet-n1').value||'').trim())||'Blau';let b=safeName(($('geraet-n2').value||'').trim())||'Orange';if(b===a)b+=' 2';
    saveCfg({...loadCfg(),gname2:($('geraet-n2').value||'').trim()});
    Klang.tipp();Geteilt.start(a,b);};
  if(typeof impReihum==='function')$('btn-geraet-imp').onclick=()=>{Geteilt.ende();clearTimeout(Geteilt.baldT);impReihum({fertig(){show('geraet');Geteilt.bald(350);}});};
  else $('btn-geraet-imp').style.display='none';
}
