/* ═ blick.js · Teil 4 von 4 aus blick.js (Z109): Gast: Raum scannen und beitreten
   Nur verschoben, nicht geändert; Reihenfolge in build.py JS_ORDER. */
// ═══ JOINER ═══
function blickBeitreten(){
  myName=myUserId?($('my-name').value.trim()||myName||'Spieler'):startName();
  scanQR(txt=>blickRaumGescannt(txt),[BR]);
}
async function blickRaumGescannt(txt){
  txt=blickLinkLesen(txt);                             // v16.45: auch Einladungs-Links (z. B. eingefügt oder gescannt)
  if(txt===null){toast('Der Einladungs-Link ist beschädigt — bitte neu schicken lassen.');return;}
  const R=blickRaumLesen(txt);
  if(!R){toast('Das war kein Raum-Code.');return;}
  // v16.56: Trägt der Code einen Raum, geht der Beitritt über das Glossar (Zero 16.12.: „Der Logineo weg war stabiler“).
  // v16.63 (SCHULWEG_PLAN Punkt 6): Trägt der Code einen Kurs, entscheidet der Kurs. Im Kurs → Glossar. Nicht im Kurs
  // oder nicht angemeldet (PWA) → direkt über das WLAN, mit Satz. Ohne Kurs-Feld (älterer Host) wie bis v16.62.
  let warum='';
  if(R.room&&myUserId){
    if(R.kurs&&typeof glKursSetzen==='function'){
      if(await glKursSetzen(R.kurs)&&glId){blickNachGlossar(R.room);return;}
      nlog('QR-Raum',R.room,'· Kurs passt nicht · direkter Weg');
      if(!R.slots.length){toast('Der Raum gehört zu einem anderen Kurs. Bitte um einen neuen QR-Code.');return;}
      warum='Du bist nicht in diesem Kurs. Du kommst direkt über das WLAN rein.';
    }else if(glId){blickNachGlossar(R.room);return;}
  }
  if(R.room&&!myUserId&&anmeldbar()&&(!istPwa()||!R.slots.length)){blickAnmeldungAnbieten(R);return;}   // SCORM: erst anmelden
  if(R.room&&!myUserId&&!warum)warum='Du bist nicht angemeldet. Du kommst direkt über das WLAN rein.';
  if(!R.slots.length){toast('Alle Plätze sind belegt.');return;}
  if(warum){nlog('QR-Raum',R.room,'· direkter Weg:',myUserId?'nicht im Kurs':'nicht angemeldet');toast(warum,7000);}
  // Nicht angemeldet: Meldet sich das Kind danach doch an (Hinweis nach 10 s), tritt afterLogin über das Glossar bei.
  if(R.room&&!myUserId)blickWartRaum={code:R.room,host:R.host||'',kurs:R.kurs||0,t:now()};
  const S=R.slots[Math.floor(Math.random()*R.slots.length)];
  if(hostPC){try{hostPC.close()}catch(e){}}
  blickMode=true;guestMode=true;isHost=false;started=false;roster=[];players={};joinAck=false;
  const run=(blickJoin&&blickJoin.run||0)+1;
  blickJoin={run,host:R.host,k:S.k};
  myJid='b'+S.k+S.n;
  const pc=new RTCPeerConnection(blickRtc());hostPC=pc;hostDCs=null;
  pc.oniceconnectionstatechange=()=>nlog('Blick-Beitritt ICE',pc.iceConnectionState);
  pc.ondatachannel=e=>{
    const dc=e.channel;hostDC=dc;
    dc.onopen=()=>{
      if(!blickJoin||blickJoin.run!==run)return;
      joinConnected=true;joinAck=true;lastHostMsg=now();blickWartRaum=null;   // v16.63: direkt drin, kein Glossar-Beitritt mehr
      hostDCs=schnellKanal(pc,joinOnMsg);              // v16.44: schneller Kanal
      nlog('⚡ Blick-Beitritt offen · Platz',S.k);
      $('room-code-wrap').style.display='none';$('btn-start').style.display='none';
      $('room-channel').textContent='';
      setStatus('room-status','✓ Drin! Warte, bis '+esc(R.host||'der Host')+' startet …','ok');
      show('room');publishG(myG);startRtt();
    };
    dc.onclose=()=>{if(joinConnected&&blickJoin&&blickJoin.run===run){
      // v16.61: Ohne Glossar gibt es keinen Weg für einen neuen Handschlag; der Platz ist weg. Klar sagen, was hilft.
      nlog('Blick-Verbindung abgerissen ·',sichtText());
      leaveToHome('Die Verbindung zum Raum ist weg. Tippe auf Beitreten und scanne den Raum-Code neu.');}};
    dc.onmessage=ev=>{try{joinOnMsg(JSON.parse(ev.data));}catch(err){}};
  };
  try{
    await pc.setRemoteDescription({type:'offer',sdp:sdpBau('o',S.u,S.p,S.fp,S.cands)});
    await pc.setLocalDescription(await pc.createAnswer());
  }catch(e){nlog('Blick-Beitritt: Code unlesbar',e.message||e);toast('Code unlesbar — bitte nochmal scannen.');return;}
  const sdp=pc.localDescription.sdp;
  const antwort=[BA,S.k,feld(sdp,/a=ice-ufrag:([^\r\n]+)/),feld(sdp,/a=ice-pwd:([^\r\n]+)/),fpAusSdp(sdp),encodeURIComponent(myName||'')].join('|');
  blickJoin.antwort=antwort;                           // v16.45: für „Antwort teilen“
  nlog('Blick-Beitritt: Platz',S.k,'· Antwort',antwort.length,'Zeichen · Host-Adressen',S.cands.map(c=>/\.local$/i.test(c.a)?'.local':'ip').join('+'));
  $('blick-host').textContent=R.host||'dem Host';
  setStatus('blick-status','Halte dein Gerät mit dem Bildschirm vor die Kamera von '+esc(R.host||'dem Host')+'.','info');
  show('blick');zeichneQR('blick-qr',antwort,440);
  // v16.56: früh und klar (≤ 10 s ab dem Antwort-Code). Das Kind sieht nicht, wann der Host scannt;
  // darum bleibt der Antwort-Code stehen und der Hinweis sagt nur, welcher Weg sicher trägt.
  const offerSdp=sdpBau('o',S.u,S.p,S.fp,S.cands);
  setTimeout(()=>{
    if(!blickJoin||blickJoin.run!==run||joinConnected)return;
    nlog('Diagnose Blick-Beitritt:',S.cands.length&&S.cands.every(c=>/\.local$/i.test(c.a))
      ?'keine echte IP beim Host (nur .local)':'Rückscan fehlt oder WLAN trennt (am Host prüfen)');
    netScheitern(pc,'Blick-Beitritt Platz '+S.k,offerSdp,'Host hat noch nicht gescannt oder WLAN trennt die Geräte; die Zeile am Host entscheidet');
    setStatus('blick-status','Noch nicht drin? Scanne den Raum-Code neu. Vielleicht war dein Platz schon besetzt. '+blickHinweisText(),'warn');   // v16.59
  },BLICK_HINWEIS_MS);
}
function blickJoinStop(){blickJoin=null;}
// v16.56: Angemeldetes Kind hat einen Raum-Code mit Raum gescannt → ruhig über das Glossar hinein, Blitz nebenher (joinFlow).
function blickNachGlossar(code){
  nlog('QR-Raum',code,'· angemeldet · Beitritt über das Glossar');
  cleanupRoom();blickMode=false;guestMode=false;
  myName=$('my-name').value.trim()||myName||'Spieler';
  joinerJoinRoom(code);
}
// v16.56: Nicht angemeldet im Moodle-Bau → Anmeldung anbieten; nach der Anmeldung tritt afterLogin() bei.
function blickAnmeldungAnbieten(R){
  nlog('QR-Raum',R.room,'· nicht angemeldet · Anmeldung angeboten');
  cleanupRoom();blickMode=false;guestMode=false;
  blickWartRaum={code:R.room,host:R.host||'',kurs:R.kurs||0,t:now()};
  show('login');$('login-karte').style.display='block';
  setStatus('login-status','Melde dich mit deinem Logineo-Zugang an. Dann kommst du in den Raum von '+esc(R.host||'deinem Mitspieler')+'.','info');
  try{$('cfg-user').focus();}catch(e){}
}
// v16.57: Blitz scheitert im Rahmen oder in der Moodle-App ohne Mikrofon-Freigabe → Weg in die PWA zeigen (nur mit Schule).
// Spur Orchestrator 16.12.: ohne Freigabe bietet Safari nur .local an; die PWA läuft oben und kann die Freigabe bekommen.
let blitzLinkGezeigt=false;
function blitzLinkHinweis(ohneIp){
  // v16.58 (Zero 16.12.: die Moodle-App fragt nach dem Mikrofon, sie ist kein Hindernis): nur im Browser-Rahmen ohne echte IP
  if(!RAHMEN_ZUR_PWA||!PWA_SCHULE||blitzLinkGezeigt||boostDone||!ohneIp||!imRahmen()||moodleApp())return;   // Z56: aus
  const basis=blickLinkBasis();if(!basis||basis.indexOf(ARENA_PWA)!==0)return;
  blitzLinkGezeigt=true;
  const b=$('btn-blitz-link');
  if(b){b.style.display='';b.onclick=()=>{try{window.open(basis,'_blank');}catch(e){}};}
  nlog('Hinweis: Blitz im Rahmen ohne Freigabe gescheitert, Link zur Arena gezeigt');
  toast('Hier klappt nur die ruhige Verbindung. Für schnelle Spiele öffne die Arena über den Link.',9000);
}
// v16.58 (Messung Zero 16.12., zwei Teilnetze im Schul-WLAN): Mit Freigabe (Mikrofon ODER Kamera) gibt es echte IPs,
// die der Schulrouter zwischen den Teilnetzen weiterleitet; ohne sie nur .local, und mDNS endet an der Teilnetzgrenze.
// Darum: Hat das eigene Angebot keine echte IP, ein Knopf im Raum mit dem Satz und dem Weg zum Erlauben.
let kameraGenutzt=false,freigabeHinweisGezeigt=false;
function freigabeQuelle(){return boostDone?'Mikrofon':(kameraGenutzt?'Kamera':'keine');}
const FREIGABE_SATZ='Für schnelle Spiele: Mikrofon erlauben. Es wird nichts aufgenommen.';
function freigabeHinweis(alsHost){
  if(freigabeHinweisGezeigt)return;freigabeHinweisGezeigt=true;
  nlog('Hinweis: keine echte IP im Angebot (nur .local) · Freigabe',freigabeQuelle());
  const b=$('btn-mik-hilfe');
  if(b){b.textContent='🎤 '+FREIGABE_SATZ;b.style.display='';
    b.onclick=async()=>{
      await ensureBoost(false);                         // fragt, falls noch nicht entschieden
      if(!boostDone){kameraHilfe('Mikrofon');return;}
      b.style.display='none';toast('Danke! Jetzt geht es schneller.');
      if(!isHost&&roomCode&&!guestMode&&!p2pUp&&pollTimer){const run=++p2pRun;p2pTry=0;p2pLoop(run,false);}
      else if(isHost&&blick&&activePeerCount()===0)blickHostStart().catch(()=>{});   // neuer Raum-Code mit echter IP
    };}
  toast((alsHost?'Ohne Freigabe finden dich nur Geräte aus deinem Netzbereich. ':'')+FREIGABE_SATZ,9000);
}
function blickWartRaumBetreten(){                       // aus afterLogin()
  if(!blickWartRaum)return false;
  const W=blickWartRaum;blickWartRaum=null;
  if(W.t&&now()-W.t>BLICK_WART_MS){nlog('Wartender Raum',W.code,'verfallen');return false;}   // v16.63: alter Scan führt nicht mehr in den Raum
  if(!glId&&!W.kurs)return false;
  // v16.63: trägt der Raum einen Kurs, erst den Kurs setzen (wählt das Raum-Glossar); nicht im Kurs → klar sagen
  (async()=>{
    if(W.kurs&&typeof glKursSetzen==='function'&&!(await glKursSetzen(W.kurs))){
      nlog('Wartender Raum',W.code,'· nicht im Kurs');
      toast('Du bist nicht im Kurs von '+(W.host||'deinem Mitspieler')+'. Scanne den Raum-Code. Dann geht es direkt über das WLAN.',8000);return;}
    if(!glId)return;
    blickJoinStop();blickNachGlossar(W.code);
  })();
  return true;
}

// ═══ EINLADEN PER LINK (v16.45 · Zero 15.12.: „wenn man drauf klickt, dass die passende Teilen-Oberfläche kommt“) ═══
// Muster aus dem Stundenverlauf (`austausch.mjs`: Link teilen, Empfang über location.hash, danach Hash löschen).
// Teilen-Blatt trägt am iPad auch im Logineo-SCORM-Rahmen (Messung Informatik 17.09.: sh=1 in Moodle-App und Safari).
// Der Link zeigt auf diese Seite, wenn sie selbst eine Adresse hat; aus dem SCORM-Rahmen (iframe/file) auf die PWA.
const ARENA_PWA='https://proakdag.github.io/werft-arena/';
function linkPruef(s){let h=0x811c9dc5;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)>>>0;}
  return (h>>>0).toString(36).slice(-4).padStart(4,'0');}   // FNV-1a, 4 Zeichen: Tippfehler und abgeschnittene Links
// Adresse der Arena ohne Raum und ohne Schule: zum Weitergeben (Startbild)
function arenaLink(){return location.protocol==='https:'&&window.top===window&&!/logineonrw-lms\.de$/.test(location.hostname)?location.origin+location.pathname.replace(/index\.html$/,''):ARENA_PWA;}
function blickLinkBasis(){
  let oben=false;try{oben=window.top===window;}catch(e){}
  const nr=schulNr();
  // v16.57: aus dem Rahmen (SCORM, Moodle-App) in die PWA nur, wenn die Schule mitreist; ohne sie kein Link nach draußen
  let b=(oben&&/^https?:$/.test(location.protocol))?location.origin+location.pathname:((istPwa()||(RAHMEN_ZUR_PWA&&PWA_SCHULE&&nr))?ARENA_PWA:'');   // Z56: kein Link vom Rahmen in die PWA
  // v16.63: nur ein bestätigter Schulcode reist mit (angemeldet); ein vertippter, ungeprüfter bliebe sonst beim Gast hängen
  if(PWA_SCHULE&&nr&&myUserId&&b&&!/logineonrw-lms\.de\//.test(b))b+='?schule='+nr;   // Schule reist mit, außer zur Logineo selbst
  return b;
}
// v16.46 (Befund Antigravity A1): Code als Base64url (nur A–Z a–z 0–9 - _), damit kein Teilen-Weg „|“, „~“ oder „%20“
// im Namen umschreibt (teilweise Kodierung brach die Prüfsumme). Alte Links mit rohem „|“ bleiben lesbar.
const b64u=s=>btoa(unescape(encodeURIComponent(s))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const ub64u=s=>decodeURIComponent(escape(atob(s.replace(/-/g,'+').replace(/_/g,'/')+'==='.slice((s.length+3)%4))));
function blickLink(code){return blickLinkBasis()+'#raum='+b64u(code)+'.'+linkPruef(code);}
// Liefert den Raum-Code aus Link, Hash oder rohem Code; null bei falscher Prüfsumme. Ein roher Code geht unverändert durch.
function blickLinkLesen(txt){
  txt=(txt||'').trim();const i=txt.indexOf('#raum=');
  if(i<0)return txt;
  const r=txt.slice(i+6),p=r.lastIndexOf('.');if(p<0)return null;
  let code=r.slice(0,p);const sum=r.slice(p+1);
  if(/^[A-Za-z0-9_-]+$/.test(code)){try{code=ub64u(code);}catch(e){return null;}}
  else if(code.indexOf('|')<0){try{code=decodeURIComponent(code);}catch(e){return null;}}   // Altform v16.45, ganz kodiert
  return linkPruef(code)===sum?code:null;
}
async function teilenOderKopieren(daten,kopiert){
  if(navigator.share){try{await navigator.share(daten);return 'geteilt';}catch(e){if(e&&e.name==='AbortError')return 'abgebrochen';}}
  const t=daten.url||daten.text;
  try{await navigator.clipboard.writeText(t);toast(kopiert);return 'kopiert';}catch(e){prompt('Markieren und kopieren:',t);return 'angezeigt';}
}
function blickEinladen(){
  if(!blick)return;
  const basis=blickLinkBasis(),code=blickRaumCode();
  if(!blickMode&&roomCode){                            // angemeldeter Host: der Raum-Code reist immer mit
    const wer='Komm in den Raum von '+(myName||'mir')+'.';
    const d=(basis&&code)?{title:'Werft-Arena',text:wer+' Gib sonst den Code '+roomCode+' ein.',url:blickLink(code)}
      :{title:'Werft-Arena',text:wer+' Öffne die Werft-Arena im Moodle-Kurs. Gib den Code '+roomCode+' ein.'};
    return teilenOderKopieren(d,'Einladung kopiert! Per Nachricht schicken.');
  }
  if(!code){toast('Alle Plätze sind belegt.');return;}
  if(!basis){toast('Zeig den Code zum Scannen.');return;}
  return teilenOderKopieren({title:'Werft-Arena',text:'Komm in den Raum von '+(myName||'mir')+':',url:blickLink(code)},
    'Link kopiert! Per AirDrop oder Nachricht schicken.');
}
function blickAntwortTeilen(){
  if(!blickJoin||!blickJoin.antwort)return;
  return teilenOderKopieren({text:blickJoin.antwort},'Antwort kopiert! An '+(blickJoin.host||'den Host')+' schicken.');
}
async function blickAntwortEinfuegen(){
  let t='';
  try{t=await navigator.clipboard.readText();}catch(e){}
  if(!t||t.indexOf(BA+'|')!==0)t=prompt('Antwort-Code einfügen:','')||'';
  t=t.trim();if(!t)return;
  if(t.indexOf(BA+'|')!==0){toast('Das ist kein Antwort-Code.');return;}
  await blickAntwort(t);
}
// Start mit #raum=… (geteilter Link, Kamera-App): einmal übernehmen, Hash löschen, sofort beitreten
function blickLinkStart(){
  if((location.hash||'').indexOf('#raum=')!==0)return false;   // Test-Gerüste ohne location.hash (Befund kristall 15.12.)
  const code=blickLinkLesen(location.hash);
  try{history.replaceState(null,'',location.pathname+location.search);}catch(e){}
  if(!code){toast('Der Einladungs-Link ist beschädigt — bitte neu schicken lassen.');return false;}
  if(myUserId){blickRaumGescannt(code);return true;}   // v16.57: angemeldet (Auto-Login) → Glossar-Weg
  {const R0=blickRaumLesen(code);if(R0&&R0.room&&anmeldbar()&&(!istPwa()||!R0.slots.length)){blickRaumGescannt(code);return true;}}   // v16.58: erst anmelden (SCORM), kein Namensfeld
  if(!($('start-name').value||'').trim()&&!loadCfg().gname){   // v16.46 (Befund Antigravity B1): erster Besuch → Name statt „Spieler“
    let n='';try{n=(prompt('Wie heißt du?','')||'').trim();}catch(e){}
    if(n)$('start-name').value=n;
  }
  myName=startName();blickRaumGescannt(code);return true;
}
// ── gemeinsam ──
function startName(){
  const n=($('start-name').value||'').trim()||loadCfg().gname||'Spieler';
  $('start-name').value=n;saveCfg({...loadCfg(),gname:n});
  return safeName(n);
}
function zeichneQR(id,text,px,stufe){
  const cv=$(id);
  try{
    const qr=qrcode(0,stufe||'M');qr.addData(text);qr.make();
    const n=qr.getModuleCount();
    const S=Math.max(3,Math.floor(px/n)),pad=4*S;
    cv.width=cv.height=n*S+2*pad;
    const x=cv.getContext('2d');
    x.fillStyle='#fff';x.fillRect(0,0,cv.width,cv.height);
    x.fillStyle='#000';
    for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(qr.isDark(r,c))x.fillRect(pad+c*S,pad+r*S,S,S);
    cv.style.display='block';
  }catch(e){nlog('QR-Fehler:',e.message||e);cv.style.display='none';}
}
