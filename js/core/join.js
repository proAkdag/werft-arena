// ═══ JOINER: erst ruhig rein (Glossar), dann Blitz im Hintergrund ═══
// v16.0 (PLAN_ARENA_V16 V1): Früher kam der ruhige Weg erst NACH zwei
// gescheiterten Blitz-Versuchen (bis ~45 s) und blieb dann für immer — ein
// einziges 🐢-Gerät sperrte die Echtzeit-Spiele für den ganzen Raum. Jetzt:
// Beitritt sofort über das Glossar (≈2 s), der Blitz-Aufbau läuft daneben und
// übernimmt, sobald der DataChannel steht. Scheitert er, kommt ein neuer Versuch
// (0 · 30 · 60 · 120 s …). Reißt er ab, fällt das Gerät auf den ruhigen Weg
// zurück, statt den Raum zu verlassen (WLAN-Wechsel, kurz gesperrtes iPad).
async function joinFlow(){
  // v13.8 (Codex A2): Identität liegt im NAMEN — School-jids heißen u<uid>, der
  // Host prüft den Server-Autor dagegen (Muster join_<uid>/glOwned). Damit kann
  // auch der ERSTE sichtbare Slot eine fremde jid nicht mehr belegen.
  myJid=myUserId?('u'+myUserId):Math.random().toString(36).slice(2,6);
  let found=null;
  for(let n=1;n<=4&&!found;n++){                       // mit Wiederholung — Host schreibt evtl. gerade
    setStatus('room-status','<span class="dot"></span> Suche den Raum … ('+n+')','info');
    found=await glFindRoom(n>=2);                        // v16.61 Z59: ab dem 2. Versuch auch alte Form (älterer Host)
    if(!found)await sleep(1800);
  }
  if(!found){nlog('Raum',roomCode,'nicht gefunden');
    setStatus('room-status','Raum nicht gefunden — stimmt der Code? Seid ihr auf demselben 🌐 Server? Hat der Host schon eröffnet?','err');return;}
  $('room-channel').textContent='🌐 Server: '+glName();       // auf welchem Server gefunden?
  nlog('Raum',roomCode,'gefunden · beitreten über das Glossar');
  const run=++p2pRun;p2pTry=0;p2pUp=false;
  joinPollMode(false);                                  // sofort ruhig rein
  p2pLoop(run,true);                                    // Blitz daneben
}
// Blitz-Schleife: läuft, bis der DataChannel steht oder der Raum verlassen wird.
async function p2pLoop(run,erster){
  if(erster&&loadCfg().boost!==false)await ensureBoost(true);   // V3: Blitz-Freigabe gleich beim Beitreten
  const pausen=[30000,60000,120000];
  let k=0;
  while(run===p2pRun&&!p2pUp&&roomCode){
    p2pTry++;
    let ok=false;
    try{ok=await joinAttempt(p2pTry,run);}
    catch(e){nlog('Blitz-Versuch',p2pTry,'Fehler:',e.message||e);}
    if(ok===true||run!==p2pRun)return;
    if(ok==='full'||ok==='blocked')return;
    const w=pausen[Math.min(k++,pausen.length-1)];
    nlog('Blitz-Versuch',p2pTry,'ohne Erfolg · nächster in',w/1000,'s');
    const t0=now();
    while(run===p2pRun&&!p2pUp&&roomCode&&now()-t0<w)await sleep(1000);
  }
}
async function joinAttempt(att,run){
  if(hostPC){try{hostPC.close()}catch(e){}}
  const pc=new RTCPeerConnection(rtcConfig());
  const dc=pc.createDataChannel('game');
  hostPC=pc;hostDC=dc;hostDCs=null;
  const oid='o'+now();
  let iceFailed=false;
  pc.oniceconnectionstatechange=()=>{                  // 'failed' ist endgültig → nicht 20 s warten
    nlog('Blitz',att,'ICE',pc.iceConnectionState);
    if(pc.iceConnectionState==='failed')iceFailed=true;
  };
  dc.onopen=()=>{
    if(run!==p2pRun||hostDC!==dc){try{pc.close()}catch(e){}return;}
    p2pUp=true;joinConnected=true;lastHostMsg=now();
    hostDCs=schnellKanal(pc,joinOnMsg);                  // v16.44: schneller Kanal, zählt auch als Lebenszeichen
    if(pollTimer){clearInterval(pollTimer);pollTimer=null;}   // Blitz trägt jetzt — Glossar entlasten
    pairInfo(pc).then(t=>nlog('⚡ Blitz offen (Versuch '+att+') ·',t));
    onJoined();
  };
  dc.onclose=()=>{if(hostDC===dc&&p2pUp)onJoinDcLost(run);};
  dc.onmessage=ev=>{try{joinOnMsg(JSON.parse(ev.data));}catch(err){}};
  const offer=await pc.createOffer();await pc.setLocalDescription(offer);
  await waitForICE(pc);
  if(run!==p2pRun){try{pc.close()}catch(e){}return false;}
  const angebot=candSummary(pc.localDescription.sdp);
  nlog('Blitz',att,'Angebot ·',angebot,'· echte IP durch',freigabeQuelle(),'· Sammlung',pc.iceGatheringState);
  if(/ip 0 /.test(angebot))freigabeHinweis(false);     // v16.58: nur .local → über Teilnetze kein Blitz (Messung Zero 16.12.)
  await glWrite('sig_o_'+myJid,{oid,att,sdp:pc.localDescription.sdp,name:myName,room:roomCode});
  const deadline=now()+20000;
  let answered=false,fremdSdp='';
  while(now()<deadline&&run===p2pRun){
    if(p2pUp)return true;
    if(iceFailed)break;
    if(!answered){
      // Läuft der ruhige Weg, liest er den Raum ohnehin alle 0,9 s — mitlesen statt doppelt fragen.
      const room=(pollTimer&&lastRoomMap)?lastRoomMap:await glReadRoom().catch(()=>null);
      // v10.7 Freigabe-Sonde: der eigene sig_o-Eintrag kommt mit approved:false
      // zurück → für alle anderen unsichtbar, jeder weitere Versuch ist blind.
      const mine=room&&room['sig_o_'+myJid];
      if(mine&&mine._ap===false){setStatus('room-status',
        '⚠ Deine Einträge brauchen erst Lehrer-Freigabe — der Raum kann dich nicht sehen. Glossar auf „immer ohne Prüfung" stellen.','err');return 'blocked';}
      const a=room&&room['sig_a_'+myJid];
      if(a&&a.oid===oid&&a.room===roomCode){
        if(a.full){setStatus('room-status','Der Raum ist voll (max. '+MAXPLAYERS+' Spieler).','err');return 'full';}
        answered=true;fremdSdp=a.sdp;
        nlog('Blitz',att,'Antwort ·',candSummary(a.sdp));
        await pc.setRemoteDescription({type:'answer',sdp:a.sdp});
      }
    }
    await sleep(answered?400:1300);
  }
  if(p2pUp)return true;
  nlog('Blitz',att,iceFailed?'ICE gescheitert':(answered?'Antwort da, ICE kam nicht zustande':'keine Antwort vom Host'));
  if(answered){await netScheitern(pc,'Blitz '+att,fremdSdp);blitzLinkHinweis(/ip 0 /.test(angebot));}   // v16.56 · v16.57/58 Rahmen-Hinweis
  if(hostDC===dc){try{pc.close()}catch(e){}hostPC=null;hostDC=null;hostDCs=null;}
  return false;
}
// Blitz-Verbindung riss ab → ruhiger Weg, später neuer Blitz-Versuch.
function onJoinDcLost(run){
  p2pUp=false;rttMs=0;
  nlog('Blitz abgerissen — weiter auf dem ruhigen Weg ·',sichtText());   // v16.58: Hintergrund ja/nein
  try{hostPC&&hostPC.close()}catch(e){}
  hostPC=null;hostDC=null;hostDCs=null;
  if(run!==p2pRun||!roomCode)return;
  toast('Verbindung wackelt — es geht ruhig weiter.');
  joinPollMode(true);
  setTimeout(()=>{if(run===p2pRun&&!p2pUp&&roomCode)p2pLoop(run,false);},5000);
}
// v16.58 (Messung Zero 16.12.: „protokoll a kopiert dann war es im hintergrund“ → Blitz abgerissen):
// Geht eine Seite in den Hintergrund, sagt sie es der Gegenseite ('pause'); deren Stille-Wächter wartet dann 60 s
// statt 8–10 s. Kommt die Seite zurück, startet der Gast SOFORT einen neuen Blitz-Versuch, ohne die Pausen
// 30/60/120 s abzuwarten. Der Host baut nie selbst auf (Stern: der Gast bietet an); er setzt nur seine Stille-Uhren neu.
const PAUSE_MS=60000;
let hostPause=0,sichtWechsel=0;
function sichtText(){
  return 'Seite '+(document.hidden?'im Hintergrund':'vorn')+(sichtWechsel?' (Wechsel vor '+Math.round((now()-sichtWechsel)/1000)+' s)':'');
}
if(typeof document!=='undefined'&&document.addEventListener)document.addEventListener('visibilitychange',()=>{   // Test-Gerüste ohne DOM
  const weg=!!document.hidden;sichtWechsel=now();
  if(!roomCode&&!blickMode)return;
  nlog(weg?'Seite im Hintergrund':'Seite wieder vorn');
  const msg=JSON.stringify({type:weg?'pause':'weiter'});
  if(isHost){for(const j in peers){const P=peers[j];if(P.mode==='p2p'&&kanalOffen(P.dc)){try{P.dc.send(msg);}catch(e){}}}}
  else if(kanalOffen(hostDC)){try{hostDC.send(msg);}catch(e){}}
  if(weg)return;
  if(isHost){for(const j in peers)peers[j].lastSeen=now();return;}   // eigene Pause zählt nicht als Stille der anderen
  lastHostMsg=now();
  if(roomCode&&!guestMode&&!p2pUp&&pollTimer){
    nlog('Zurück im Vordergrund · Blitz sofort neu');
    const run=++p2pRun;p2pTry=0;p2pLoop(run,false);
  }
});
function joinOnMsg(m){
  lastHostMsg=now();                                    // v16.0: Lebenszeichen für den Stille-Wächter (rtc.js)
  if(m.type==='pause'){hostPause=now();return;}         // v16.58
  if(m.type==='weiter'){hostPause=0;return;}
  if(m.type==='snap'){applySnap(m.s);return;}
  if(m.type==='rtf'){if(paarDarf(m.from)&&rtFrisch(m.from,m)&&game&&game.onRt)game.onRt(m.from,m.d);return;}   // Stufe P: nur Nachrichten des eigenen (oder beobachteten) Paars
  if(m.type==='ping'){if(hostDC&&hostDC.readyState==='open')hostDC.send(JSON.stringify({type:'pong',t:m.t}));return;}
  if(m.type==='pong'){rttMs=rttSample(rttMs,now()-m.t);refreshBadge();}   // v12.0: eigene RTT zum Host
}
const GAST_HB=10000;                                    // v16.61 Z59 (vorher 4000)
function joinPollMode(wieder){
  joinConnected=true;
  if(pollTimer)return;                                  // läuft schon
  if(!wieder){roomTp='poll';myG=null;}                 // beim Rückfall den eigenen Spielzustand behalten
  myDirty=true;
  let inflight=false,lastHello=0;
  // v10.6: Host-Verlust erkennen — der Host schreibt bei Poll-Betrieb laufend
  // Snapshots mit wachsender seq. Stagniert die seq >30 s (Host weg, Tab zu,
  // iPad gesperrt), hing der Poll-Spieler vorher für immer im Warteraum.
  let lastSeq=-1,lastSeqT=now();
  const fullTold={v:false};
  pollTimer=setInterval(async()=>{
    if(inflight||p2pUp)return;inflight=true;
    try{
      // Heartbeat: unter der Reap-Schwelle des Hosts (35 s). v16.61 Z59: 10 s statt 4 s (ein Schreiben = add + delete).
      // Reserve: 10 s Takt + ein hängender Aufruf (15 s Abbruch) + Lesetakt des Hosts ≈ 27 s < 35 s.
      if(myDirty||now()-lastHello>GAST_HB){
        myDirty=false;lastHello=now();
        try{await glWrite('st_o_'+myJid,{n:myName,g:paarNetzG(myG),v:APP_VERSION,kf:KW_FORMAT,pf:1});}   // Stufe P: pf = kann „alle gleichzeitig“
        catch(e){myDirty=true;throw e;}}                 // v16.61: gescheitert → nächster Takt schreibt sofort neu (Zug nicht erst nach 10 s)
      const room=await glReadRoom();
      lastRoomMap=room;
      if(!joinAck&&room){
        // v16.0: Absagen auch auf dem ruhigen Weg sichtbar (früher nur beim Blitz-Versuch)
        const mine=room['st_o_'+myJid];
        if(mine&&mine._ap===false){setStatus('room-status',
          '⚠ Deine Einträge brauchen erst Lehrer-Freigabe — der Raum kann dich nicht sehen. Glossar auf „immer ohne Prüfung" stellen.','err');}
        const a=room['sig_a_'+myJid];
        if(a&&a.full&&a.room===roomCode&&glAge(a)<60000&&!fullTold.v){   // nur frische Absage zähltfullTold.v=true;p2pRun++;
          setStatus('room-status','Der Raum ist voll (max. '+MAXPLAYERS+' Spieler).','err');
          clearInterval(pollTimer);pollTimer=null;return;}
      }
      const s=room&&room.all;
      if(s){
        if(s.seq!==lastSeq){lastSeq=s.seq;lastSeqT=now();}
        applySnap(s);
      }
      if(joinAck&&now()-lastSeqT>30000&&!p2pUp){
        nlog('Host antwortet seit 30 s nicht — Raum verloren');
        clearInterval(pollTimer);pollTimer=null;
        onHostLost();return;
      }
    }catch(e){nlog('ruhiger Weg: Fehler',e.message||e);}
    finally{inflight=false;}
  },900);
  if(wieder)return;
  // v10.3: KEIN voreiliges „Drin!" — Bestätigung erst, wenn die eigene jid
  // im Host-Snapshot auftaucht (applySnap).
  setStatus('room-status','<span class="dot"></span> Melde mich beim Raum an …','info');
  publishG(myG);
  setTimeout(()=>{
    if(!joinAck&&!started&&roomCode)setStatus('room-status',
      'Der Raum sieht dich noch nicht. Moodle-Tipp: Glossar-Freigabe („ohne Prüfung") und Gruppenmodus prüfen.','warn');
  },15000);
}
function onJoined(){
  joinAck=true;                                          // p2p: DC offen = Host hat mich
  if(!started)setStatus('room-status','✓ Drin! Warte, bis der Raum startet …','ok');
  publishG(myG);                                        // hello
  startRtt();                                            // v12.0: eigene Latenz messen
}
function onHostLost(){
  toast('Verbindung zum Raum verloren.');
  leaveToHome();
}
function applySnap(s){
  if(!s||typeof s.seq!=='number'||s.seq<=snapSeen)return;
  snapSeen=s.seq;
  const pBot=players.bot;                                // Stufe P: Übungs-Bot lebt nur auf diesem Gerät
  roster=s.roster||[];players=s.pl||{};
  if(paarBot){paarBotRoster();if(pBot)players.bot=pBot;}
  if(!isHost&&!joinAck&&roster.some(r=>r[0]===myJid)){   // v10.3: Poll-Beitritt bestätigt
    joinAck=true;
    if(!started)setStatus('room-status','✓ Drin! Warte, bis der Raum startet …','ok');
  }else if(!isHost&&joinAck&&pollTimer&&!roster.some(r=>r[0]===myJid)){
    // v10.7: Der Host hat uns gereapt (Netz-Hänger) — „✓ Drin!" wäre ab jetzt
    // gelogen (Host sah den Spieler nicht mehr, Spieler glaubte sich verbunden).
    // Rückweg: neu anmelden, der nächste Poll-Tick schreibt sofort ein Hello.
    joinAck=false;myDirty=true;
    if(!started)setStatus('room-status','<span class="dot"></span> Verbindung stockte — melde mich neu an …','warn');
  }
  if(!isHost&&verGemeldet!==roomCode&&(s.v!==APP_VERSION||kwFormat(s.v,s.kf)!==KW_FORMAT)){   // v16.54: einmal je Raum
    verGemeldet=roomCode;
    const t=verHinweis('Der Raum hat',s.v),hf=kwFormat(s.v,s.kf);
    nlog(t);
    if(hf!==KW_FORMAT)fassungKarteGast(hf);else toast(t,9000);   // v16.73: Formatgrenze → Karte, sonst ruhig wie bisher
    if(!started)setStatus('room-status',t,'warn');
  }
  if(Array.isArray(s.nw)&&!isHost&&(s.nw[0]!==wegeZahl[0]||s.nw[1]!==wegeZahl[1])){wegeZahl=s.nw;wegeAnzeigen();}   // v16.58: nur bei Änderung
  const tpNeu=!!(s.tp&&s.tp!==roomTp);
  if(tpNeu){roomTp=s.tp;refreshBadge();}
  renderChips('room-chips');renderChips('menu-chips');renderChips('play-chips');
  if(s.started&&!started){started=true;enterMenu();}
  if(s.ctrl&&s.ctrl.seq>ctrlSeen){ctrlSeen=s.ctrl.seq;applyCtrl(s.ctrl);ctrlNachMerken(s.ctrl);}
  else if(tpNeu&&ctrlNach&&s.ctrl&&s.ctrl.seq===ctrlNach.seq&&gameId!==ctrlNach.g){applyCtrl(ctrlNach);ctrlNachMerken(ctrlNach);}   // v16.87
  if(game&&game.onSnap)game.onSnap();
  if(paarTab)paarRosterPruef();                        // Stufe P: Gegner weg? Übersicht frisch
}

// ── Gemeinsamer Bus ──────────────────────────────────────────
function publishG(g){
  if(paarTab)g=paarMit(g);                              // Stufe P: Meldung (Ergebnis, Wahl, Zuschau-Ziel) reist am Zustand
  myG=g;
  const netz=paarNetzG(g);                              // Übungsspiel: das Netz sieht nur die Meldung
  if(paarBot){const t=JSON.stringify(netz);if(t===paarNetzAlt)return;paarNetzAlt=t;}   // … und nur, wenn sie sich ändert (Prüfer N3)
  if(isHost){players['0']=netz;snapDirty=true;if(game&&game.onSnap)game.onSnap();}
  else if(hostDC&&hostDC.readyState==='open')hostDC.send(JSON.stringify({type:'up',g:netz,v:APP_VERSION,kf:KW_FORMAT,pf:1}));   // pf: kann „alle gleichzeitig“
  else myDirty=true;
}
function rtSend(d){                                    // zuverlässig + geordnet: Ereignisse, Eingaben bei Änderung
  if(paarBot)return;                                   // Stufe P: Übungsspiel bleibt auf dem Gerät
  if(isHost)hostBroadcastRt(d);
  else if(kanalOffen(hostDC))hostDC.send(JSON.stringify({type:'rt',d,e:RT_EPOCHE,q:++rtQ}));
}
// ── v16.44 Schneller Kanal (Z38 · Stabilität Stufe 1, gemessen in _arbeit/pwa/STABIL.md) ──
// Auf 'game' (zuverlässig, geordnet) wartet nach einem verlorenen Paket alles Folgende —
// im WLAN stauen sich Schnappschüsse bis ~400 ms. Darum ein zweiter Kanal 'schnapp'
// (ungeordnet, ohne Neuübertragung) nur für Zustände, bei denen „der neueste gewinnt“.
// negotiated + feste id: beide Seiten legen ihn selbst an, sobald 'game' offen ist —
// Angebot, Antwort und QR-Codes bleiben unverändert (keine neue Signalisierung).
// Jede rt-Nachricht trägt Epoche e (je Seitenaufruf) und Laufnummer q des Senders,
// zuverlässige wie schnelle aus EINEM Zähler. Der Empfänger verwirft einen schnellen
// Schnappschuss, wenn er älter ist als der neueste gleicher Art ODER als die letzte
// zuverlässige Nachricht desselben Senders (sonst könnte z. B. ein später Zustand nach
// dem Rundenende die Runde wieder anlaufen lassen). Zuverlässiges wird nie verworfen.
const RT_EPOCHE=Math.random().toString(36).slice(2,6);
let rtQ=0;
const rtStand={};                                       // Absender → {e, z: höchste q zuverlässig, t: Art → höchste q schnell}
function kanalOffen(k){return !!(k&&k.readyState==='open');}
// Benutzt wird der schnelle Kanal erst, wenn auf ihm schon etwas von der Gegenseite ankam (k.drin):
// „offen“ meldet er auch dann, wenn die Gegenseite ihn nie angelegt hat (ältere Version, Fehler) —
// alles darauf Gesendete verschwände still. Bis dahin tauschen beide Seiten ein kleines 'hallo'.
function schnellBereit(k){return kanalOffen(k)&&k.drin===true;}
const SCHNELL_HALLO='{"type":"hallo"}';
function schnellHallo(k){if(kanalOffen(k)&&!k.drin){try{k.send(SCHNELL_HALLO);}catch(e){}}}   // auch aus dem 2-s-Takt (rtc.js)
function schnellKanal(pc,an){
  try{
    const k=pc.createDataChannel('schnapp',{negotiated:true,id:5,ordered:false,maxRetransmits:0});
    k.drin=false;
    k.onopen=()=>schnellHallo(k);
    k.onmessage=ev=>{
      k.drin=true;
      let m;try{m=JSON.parse(ev.data);}catch(e){return;}
      if(m.type==='hallo'){if(!m.r){try{k.send('{"type":"hallo","r":1}');}catch(e){}}return;}   // Antwort, damit auch die Gegenseite „drin“ wird
      try{an(m);}catch(e){}
    };
    return k;
  }catch(e){nlog('Schneller Kanal nicht möglich — bleibt beim zuverlässigen:',e.message||e);return null;}
}
function rtSendSchnell(d){                              // nur Zustände/laufende Eingaben: Verlust ist erlaubt
  if(paarBot)return;                                   // Stufe P: Übungsspiel bleibt auf dem Gerät
  if(isHost){hostBroadcastRt(d,true);return;}
  const k=schnellBereit(hostDCs)?hostDCs:hostDC;         // Rückfall: alter Kanal
  if(kanalOffen(k))k.send(JSON.stringify({type:'rt',d,e:RT_EPOCHE,q:++rtQ,f:1}));
}
function rtFrisch(von,m){                               // true = an das Spiel geben
  if(m.q==null)return true;                             // Sender ohne Laufnummer (ältere Version)
  let S=rtStand[von];
  if(!S||S.e!==m.e)S=rtStand[von]={e:m.e,z:0,t:{}};      // neuer Seitenaufruf des Senders
  if(!m.f){if(m.q>S.z)S.z=m.q;return true;}
  const art=m.d&&m.d.t;
  if(m.q<=S.z||m.q<=(S.t[art]||0))return false;
  S.t[art]=m.q;return true;
}
// v16.87 (Prüfer v16.86, Befund 1): Der Schnappschuss trägt nur den letzten Befehl. War das „rem“ (Nochmal, Neues Wort!)
// oder „go“ (alle bereit), fand ein Nachzügler ohne offenes Spiel nichts zu tun und blieb im Menü. Beide tragen jetzt
// Spiel, Level und Duell; der Empfänger ohne dieses Spiel startet es wie bei „game“. Ältere Geräte lesen die Felder nicht.
const CTRL_MIT_SPIEL=['rem','go'];
function publishCtrl(c){
  if(!isHost)return;                                    // Steuerung liegt beim Host
  if(CTRL_MIT_SPIEL.includes(c.c)&&gameId&&c.g==null)c={...c,g:gameId,lv:levelNr|0,duell:duell||null};
  lastCtrl={seq:++ctrlSeq,...c};snapDirty=true;sendSnap();
  if(pollPeerCount()>0){lastSnapWrite=0;hostWriteSnap();}
  applyCtrl(lastCtrl);                                  // lokal sofort
}
// Nummer des Befehls, der die laufende Partie begann („game“ oder „rem“), auf allen Geräten gleich. Schach erkennt daran,
// ob der Zustand des Leiters noch aus der vorigen Partie stammt (der Schnappschuss mit dem Befehl geht vor dessen Neustart hinaus).
let spielStartSeq=0;
function applyCtrl(c){
  if(c.c==='game'||c.c==='rem')spielStartSeq=c.seq|0;
  if(c.c==='paare'){paarAnwenden(c);return;}           // Stufe P: alle spielen gleichzeitig (Zustand, kein Ereignis)
  if(['game','auf','tbaum','menu'].includes(c.c))paarEnde(true);   // Stufe P: Paarbetrieb und Übungsspiel enden freundlich
  if(c.c==='game'||nachzuegler(c)){if(c.c!=='game')paarEnde(true);if(typeof aufEnde==='function')aufEnde();duell=c.duell||null;levelNr=c.lv|0;startGame(c.g,true);   // v16.9: Duell reist mit · v16.36: Level auch
    if(c.c!=='go'||gameId!==c.g||c.g==='schach')return;   // v16.87: Schach holt die laufende Stellung selbst aus dem Zustand des Gastgebers (adopt)
    if(game.onSnap)game.onSnap();if(game.onGo)game.onGo(c);   // „go“: erst übernehmen (Team-Race: Level des Gastgebers), dann starten
    if(c.ende&&game.deadline===0)game.deadline=c.ende;return;}   // Team-Race: die gemeinsame Frist, die das Übernehmen zurücksetzt
  if(c.c==='auf'){aufStart(c.g);return;}               // v16.9: Aufstellung für ein Zweierspiel
  if(c.c==='tbaum'){if(typeof rtZeigen==='function')rtZeigen(c.baum);return;}   // v16.9: Raum-Turnier
  if(c.c==='rem'){restartGame(true);return;}
  if(c.c==='menu'){enterMenu();return;}
  if(c.c==='go'){if(game&&game.onGo)game.onGo(c);return;}   // alle bereit → Countdown überall · v13.8: Payload (z. B. team-Deadline) reist mit
}
// v16.87: Nachzügler (spät gekommen, neu geladen, ruhig übersprungen): „rem“ oder „go“ für ein Spiel, das hier nicht offen ist
function nachzuegler(c){return CTRL_MIT_SPIEL.includes(c.c)&&typeof c.g==='string'&&!!GAMES[c.g]&&gameId!==c.g;}
// v16.87: Scheitert der Start (Echtzeit-Kachel gesperrt, weil der Blitz noch fehlt), wäre der Befehl verbraucht. Er wird
// einmal je Wechsel des Verbindungswegs nachgeholt, solange der Gastgeber keinen neuen gegeben hat.
let ctrlNach=null;
function ctrlNachMerken(c){ctrlNach=(c.c==='game'||nachzuegler(c))&&gameId!==c.g&&!paarAktiv()?c:null;}

