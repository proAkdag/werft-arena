// ── Events ───────────────────────────────────────────────────
$('btn-login').onclick=async()=>{
  const user=$('cfg-user').value.trim(),pass=$('cfg-pass').value;
  if(!user||!pass){setStatus('login-status','Benutzername und Passwort eingeben.','err');return;}
  const base=loginBasis();if(!base)return;              // v16.63 (verbindung, Freigabe Orchestrator): PWA aus dem Schulcode (blick.js), sonst Adressfeld/moodleBase wie bisher
  cfg={base,token:''};
  setStatus('login-status','Melde an …','info');
  const btn=$('btn-login');btn.disabled=true;
  try{
    cfg.token=await fetchToken(base,user,pass);
    $('cfg-pass').value='';
    const info=await wsCall('core_webservice_get_site_info',{});
    myUserId=info.userid;myFullname=info.fullname||info.username||'';
    saveCfg({...loadCfg(),base,token:cfg.token,user});
    await afterLogin();
  }catch(e){
    setStatus('login-status',await loginFehlerText(e),'err');   // v16.63 (verbindung): blick.js, Schulcode/WLAN/Zugang
  }finally{btn.disabled=false;}
};
async function afterLogin(){
  $('my-name').value=(myFullname||'').split(' ')[0]||'';
  await loadGlossaries();
  glSweepStale(null).catch(()=>{});
  show('home');
  myName=$('my-name').value.trim()||'Spieler';
  startLobby();                                        // v12.1: Home IST die Lobby
  if(!blickWartRaumBetreten())blickLinkStart();        // v16.56: gescannter Raum wartete · v16.57: oder ein Einladungs-Link
}
$('btn-logout').onclick=()=>{
  stopLobbyAll();glSweepMine().catch(()=>{});          // v12.1: Presence aufräumen
  const s=loadCfg();cfg={};
  saveCfg({base:s.base,user:s.user,solo:s.solo});     // Token verwerfen · Base/Name/Solo-Tafel behalten
  if(s.schule)saveCfg({...loadCfg(),schule:s.schule});   // v16.58: gemerkte Schule bleibt (eigener Schritt: Quelltext-Vertrag solo_c_test)
  $('cfg-pass').value='';
  setStatus('login-status','Melde dich mit deinem Logineo-Zugang an.','info');
  show('login');
};
$('btn-host').onclick=()=>{
  myName=$('my-name').value.trim()||'Spieler 1';
  if(typeof glKursWahlNoetig==='function'&&glKursWahlNoetig()){toast('Wähle zuerst oben deinen Kurs.');return;}   // v16.63: Lehrkraft in mehreren Kursen
  if(!glId){toast('Kein Glossar im Kurs gefunden — bitte eins anlegen.');return;}
  roomPrivat=$('host-privat').checked;                 // v14.0 (Zero): privater Raum
  hostOpenRoom();
};
// v14.0 (Zero): Code-Eingabe hat einen eigenen Knopf (war als Aufklapp-Detail zu versteckt)
$('btn-code-zeigen').onclick=()=>{
  const r=$('code-reihe');
  const auf=r.style.display==='none';
  r.style.display=auf?'block':'none';
  if(auf)$('join-code').focus();
};
$('btn-join').onclick=()=>{
  myName=$('my-name').value.trim()||'Spieler';
  const code=$('join-code').value.trim();
  if(!/^\d{5}$/.test(code)){toast('Gib den 5-stelligen Code ein.');return;}
  if(typeof glKursWahlNoetig==='function'&&glKursWahlNoetig()){toast('Wähle zuerst oben deinen Kurs.');return;}   // v16.63: Lehrkraft in mehreren Kursen
  if(!glId){toast('Kein Glossar im Kurs gefunden.');return;}
  joinerJoinRoom(code);
};
$('btn-start').onclick=()=>{
  if(roster.length<2)return;
  started=true;snapDirty=true;sendSnap();
  if(pollPeerCount()>0){lastSnapWrite=0;hostWriteSnap();}
  lbWriteHb();                                         // v12.1: Angebot raus, Status 'spiel'
  enterMenu();
};
$('btn-room-cancel').onclick=()=>leaveToHome();
$('btn-menu-leave').onclick=()=>leaveToHome();
document.querySelectorAll('.tile').forEach(t=>{
  t.onclick=()=>{
    if(typeof HAELFTE!=='undefined'&&HAELFTE&&t.dataset.g==='imp'){Klang.tipp();window.parent.Geteilt.imposter();return;}   // ein Gerät geht reihum
    if(!isHost){toast(nameOf('0')+' wählt das Spiel.');return;}
    startGame(t.dataset.g,false);
  };
  // v13.6 (Codex D2): Kacheln sind Bedienelemente — Tab-Fokus + Enter/Leertaste
  t.tabIndex=0;t.setAttribute('role','button');
  t.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();t.click();}};
});
$('btn-rematch').onclick=()=>{if(kampagneHat(gameId)&&levelZuNeu(kpgLevel(gameId,levelWahl())))return;restartGame(false);};
$('btn-ov-weiter').onclick=()=>kampagneWeiter();       // v16.36
$('lv-zurueck').onclick=()=>{$('lvwahl').style.display='none';};
$('btn-ov-leave').onclick=()=>leaveToHome('Du hast den Raum verlassen.');
// v12.7 (Zero-Fund Schachmatt): Overlay beiseite, Stellung in Ruhe ansehen, zurückholen.
$('btn-ov-peek').onclick=()=>{$('overlay').classList.remove('active');$('ov-back').style.display='block';};
$('ov-back').onclick=()=>{$('ov-back').style.display='none';$('overlay').classList.add('active');};
$('btn-ov-modus').onclick=()=>{if(isHost&&gameId)kampagneWahl(gameId);};   // ende.js
$('btn-ov-gegner').onclick=()=>endeGegenStart();
$('btn-tomenu').onclick=()=>{if(isHost)sanft(()=>publishCtrl({c:'menu'}));};
// v10.8: Exit aus der laufenden Runde — Zweitklick-Sicherung (Muster Schach-Aufgeben):
// erster Tap zeigt Klartext, was passieren würde; zweiter Tap binnen 3 s führt aus.
// Kein Versehens-Abbruch mitten im Duell, aber ein IMMER erreichbarer Ausweg.
let exitArm=0;
$('btn-exit').onclick=()=>{
  const b=$('btn-exit');
  if(now()-exitArm>3000){
    exitArm=now();
    b.classList.add('arm');
    b.textContent=paarWahlWeg()?'Zurück zur Wahl?':isHost||(typeof HAELFTE!=='undefined'&&HAELFTE)?(typeof soloMode!=='undefined'&&soloMode?'Zurück ins Menü?':'Alle ins Menü?'):'Raum verlassen?';   // Stufe P (Prüfer N2)
    setTimeout(()=>{exitArm=0;b.classList.remove('arm');Sym.text(b,'✕');},3000);   // Zustand MIT Optik entschärfen
    return;
  }
  exitArm=0;b.classList.remove('arm');Sym.text(b,'✕');
  if(paarWahlWeg()){paarWahlZeigen();return;}           // Stufe P: wer übt oder zuschaut, kommt zur Wahl zurück; die anderen Paare spielen weiter
  if(isHost)sanft(()=>publishCtrl({c:'menu'}));
  else if(typeof HAELFTE!=='undefined'&&HAELFTE)window.parent.Geteilt.w('a').publishCtrl({c:'menu'});   // Oranges Hälfte des gemeinsamen Bretts
  else leaveToHome('Du hast den Raum verlassen.');
};
$('btn-gear').onclick=()=>{
  $('set-ver').textContent=APP_VERSION+' — Kanal: Glossar #'+glId;
  $('set-boost').checked=loadCfg().boost!==false;     // v16.0: Standard an (nur ein bewusstes Aus zählt)
  $('set-netz').textContent=netZustand();
  $('set-klang').checked=loadCfg().klang!==false;     // v16.2
  $('set-lautst').value=Klang.lautst();$('set-lautst-w').textContent=Klang.lautst()+' %';   // v16.5
  $('btn-schule-weg').style.display=schuleBase()?'':'none';   // v16.57
  $('settings').style.display='flex';};
$('btn-schule-weg').onclick=()=>{schuleVergessen();toast('Schule vergessen.');setTimeout(()=>location.reload(),600);};
$('set-klang').onchange=function(){Klang.setzen(this.checked);if(this.checked){Klang.entsperren();Klang.richtig();}};
// v16.5: Lautstärke — beim Ziehen Wert zeigen, beim Loslassen Probeton
$('set-lautst').oninput=function(){const v=+this.value;$('set-lautst-w').textContent=v+' %';Klang.setzen(undefined,v);};
$('set-lautst').onchange=function(){Klang.entsperren();if(+this.value>0){Klang.setzen(true);$('set-klang').checked=true;Klang.richtig();}};
$('btn-ton').onclick=()=>{                             // Stumm-Knopf im Spiel: ein Tipp
  const an=!Klang.an();
  if(an&&Klang.lautst()===0)Klang.setzen(true,60);else Klang.setzen(an);
  if(an){Klang.entsperren();Klang.tipp();}
  toast(an?'🔊 Ton an':'🔇 Ton aus');};
tonKnopf();
// v16.6 Vollbild (Zero: „Moodle … kein Vollbild“): nur zeigen, wenn der Browser es hier erlaubt
(function(){
  const d=document,el=d.documentElement,b=$('btn-voll');
  const geht=(d.fullscreenEnabled||d.webkitFullscreenEnabled)&&(el.requestFullscreen||el.webkitRequestFullscreen);
  if(!geht||!b)return;
  b.style.display='';
  const istVoll=()=>!!(d.fullscreenElement||d.webkitFullscreenElement);
  const zeigen=()=>{Sym.text(b,istVoll()?'🗗':'⛶');   // v16.60: Symbol
   b.title=istVoll()?'Vollbild verlassen':'Vollbild';};
  b.onclick=()=>{try{
    if(istVoll())(d.exitFullscreen||d.webkitExitFullscreen).call(d);
    else (el.requestFullscreen||el.webkitRequestFullscreen).call(el);
  }catch(e){toast('Vollbild geht hier nicht.');}};
  d.addEventListener('fullscreenchange',zeigen);d.addEventListener('webkitfullscreenchange',zeigen);
})();
// v16.0 (V4): Netz-Check · Protokoll · Glossar aufräumen
$('btn-netcheck').onclick=async function(){
  this.disabled=true;$('set-netz').textContent='Prüfe … (bis 10 s)';
  try{await netCheck();}catch(e){nlog('Netz-Check Fehler:',e.message||e);}
  this.disabled=false;
  const b=netBericht();$('set-netz').textContent=b;$('set-netz').scrollTop=1e6;};
$('btn-netcopy').onclick=async()=>{
  const b=netBericht();$('set-netz').textContent=b;
  try{await navigator.clipboard.writeText(b);toast('Protokoll kopiert — z. B. in eine Mail einfügen.');}
  catch(e){                                            // ohne Zwischenablage-Recht: markieren lassen
    const r=document.createRange();r.selectNodeContents($('set-netz'));
    const s=getSelection();s.removeAllRanges();s.addRange(r);
    toast('Text ist markiert — jetzt „Kopieren" wählen.');}};
$('btn-glclean').onclick=async function(){
  if(!cfg||!cfg.token||!glId){toast('Erst anmelden.');return;}
  if(!this.dataset.armed){this.dataset.armed='1';this.textContent='Wirklich? Löscht alte Arena-Einträge';
    setTimeout(()=>{delete this.dataset.armed;Sym.text(this,'🧹 Glossar aufräumen');},4000);return;}
  delete this.dataset.armed;this.disabled=true;this.textContent='Räume auf …';
  try{
    const r=await glAufraeumen((ok,nein,n)=>{this.textContent='Räume auf … '+(ok+nein)+'/'+n;});
    toast(r.ok+' alte Einträge gelöscht'+(r.nein?'; '+r.nein+' nicht erlaubt (nur mit Lehrerkonto)':'')+'.');
  }catch(e){toast('Aufräumen fehlgeschlagen: '+(e.message||e));}
  this.disabled=false;Sym.text(this,'🧹 Glossar aufräumen');
  $('set-netz').textContent=netZustand();};
$('btn-set-close').onclick=()=>{$('settings').style.display='none';};
$('set-glossary').onchange=function(){onServerPick(this.value);};
$('home-glossary').onchange=function(){onServerPick(this.value);};
$('set-boost').onchange=function(){saveCfg({...loadCfg(),boost:this.checked});};
// ── Solo-Handler (v12.6 · v13.2: Liga/Tafel rendern + Geist) ─
$('btn-weitergeben').onclick=()=>{const u=arenaLink();zeichneQR('weiter-qr',u,360);$('weiter-link').textContent=u;show('weitergeben');};
$('btn-weiter-back').onclick=()=>show('login');
$('btn-weiter-teilen').onclick=()=>teilenOderKopieren({title:'Werft-Arena',text:'Spiel mit mir in der Werft-Arena:',url:arenaLink()},'Link kopiert! Per Nachricht schicken.');
$('btn-solo').onclick=()=>{renderSolo();show('solo');};
$('btn-solo-back').onclick=()=>show('login');
document.querySelectorAll('[data-solo]').forEach(b=>b.onclick=()=>soloStart(parseInt(b.dataset.solo)));
$('btn-geist').onclick=()=>soloStartGeist();
$('btn-allein').onclick=()=>soloStartAllein();          // v16.55: allein ohne Bot (solo.js)
// ── Notfall-P2P-Handler ──────────────────────────────────────
$('btn-guestmode').onclick=()=>guestStart();           // v16.36: Pfeil statt Verweis — in dev.html lädt guest.js erst nach events.js
// v16.1 Blick-Beitritt (Zero 12.12.: „jedes Gerät soll autonom einen Weg haben, sich mit mehreren zu verbinden“)
$('btn-blick-host').onclick=blickHostOhneMoodle;
$('btn-blick-join').onclick=blickBeitreten;
$('btn-blick-join2').onclick=blickBeitreten;
$('btn-einladen').onclick=()=>blickEinladen();          // v16.45: Teilen-Blatt mit Einladungs-Link
$('btn-antwort-teilen').onclick=()=>blickAntwortTeilen();
$('btn-antwort-einfuegen').onclick=()=>blickAntwortEinfuegen();
$('btn-blick-neu').onclick=()=>{if(hostPC){try{hostPC.close()}catch(e){}}blickJoinStop();blickBeitreten();};
$('btn-blick-abbr').onclick=()=>leaveToHome();
$('btn-login-zeigen').onclick=()=>{const k=$('login-karte');const auf=k.style.display==='none';
  k.style.display=auf?'block':'none';if(auf)$('cfg-user').focus();};
$('btn-guestmode2').onclick=()=>guestStart();
$('btn-guest-back').onclick=()=>{guestMode=false;show('login');};
$('btn-guest-host').onclick=async()=>{
  myName=guestName();isHost=true;myJid='0';guestRole='host';
  roster=[['0',myName]];players={};started=false;
  show('hand');
  hostStartSnapLoop();                                 // Snapshot-Verteiler (nur DCs, kein Glossar)
  startRtt();                                          // v12.0
  await guestHostNewPeer();
};
$('btn-guest-join').onclick=()=>{
  myName=guestName();isHost=false;guestRole='join';
  roster=[];players={};started=false;
  show('hand');guestJoinUI();
};
$('hand-scan').onclick=()=>scanQR(txt=>{
  if(guestRole==='host')guestHostTakeAnswer(txt);else guestJoinTakeOffer(txt);
});
$('hand-take').onclick=()=>{
  const t=$('hand-paste').value.trim();
  if(!t){toast('Erst den Code einfügen.');return;}
  $('hand-paste').value='';
  if(guestRole==='host')guestHostTakeAnswer(t);else guestJoinTakeOffer(t);
};
$('hand-share').onclick=()=>shareText(handPayload);
$('hand-copy').onclick=async()=>{try{await navigator.clipboard.writeText(handPayload);
  toast('Kopiert!');}catch(e){prompt('Code markieren und kopieren:',handPayload);}};
$('hand-next').onclick=()=>{$('hand-next').style.display='none';guestHostNewPeer();};
$('hand-start').onclick=()=>{
  if(roster.length<2)return;
  started=true;snapDirty=true;sendSnap();
  enterMenu();
};
$('hand-cancel').onclick=()=>leaveToHome();
$('scan-cancel').onclick=()=>stopScan();
$('scan-wechsel').onclick=()=>scanWechseln().catch(()=>{});
$('room-cam-wechsel').onclick=()=>blickKameraWechseln().catch(()=>{});



// v16.27 (Liste C2): Zufallsspiel aus den gerade spielbaren Kacheln (nur wer Spiele startet, also Host oder Solo)
$('btn-zufall').onclick=()=>{
  if(!isHost){toast(nameOf('0')+' wählt die Spiele aus.');return;}
  const frei=[...document.querySelectorAll('#s-menu .tile[data-g]')].filter(t=>!t.classList.contains('locked')&&t.offsetParent&&!(typeof HAELFTE!=='undefined'&&HAELFTE&&t.dataset.g==='imp'));   // zu zweit kein Imposter
  if(!frei.length){toast('Gerade passt kein Spiel zur Spielerzahl.');return;}
  const t=frei[Math.floor(Math.random()*frei.length)];Klang.tipp();t.click();
};
