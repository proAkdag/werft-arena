// ── Raum-Flow ────────────────────────────────────────────────
async function pickRoomCode(){
  // 5-stellig (90 000 Codes) + Kollisionsprüfung: Code nur nehmen, wenn im
  // Glossar keine Einträge unter diesem Präfix liegen. Kurs-übergreifend können
  // viele Räume parallel existieren — reiner Zufall ohne Prüfung reicht nicht.
  let code='';
  for(let t=0;t<5;t++){
    code=(''+(10000+Math.floor(Math.random()*90000)));
    try{
      const m=await glReadRoom(code);
      if(!Object.keys(m||{}).length)return code;      // Präfix unbenutzt → nehmen
      clog('Code-Kollision',code,'— würfle neu');
    }catch(e){return code;}                            // Lesefehler → Code trotzdem nehmen
  }
  return code;                                         // 5× belegt: praktisch unmöglich
}
async function hostOpenRoom(){
  isHost=true;myJid='0';
  stopLobbyPoll();                                     // v12.1: im Raum pollt nur der Raum
  roster=[['0',myName]];players={};
  $('room-code-wrap').style.display='block';
  $('room-code').textContent='…';
  $('btn-start').style.display='block';$('btn-start').disabled=true;
  setStatus('room-status','Eröffne Raum …','info');
  $('room-channel').textContent='🌐 Server: '+glName();       // Falsch-Server sofort sichtbar
  show('room');
  roomCode=await pickRoomCode();
  nlog('Raum',roomCode,'eröffnet');
  $('room-code').textContent=roomCode;
  lbWriteHb();                                         // v12.1: Raum-Angebot sofort in die Lobby
  // Raum-Anker SOFORT schreiben — ohne ihn findet der Joiner den Raum nicht
  // (v2.0-Bug: gedrehtes Signaling ließ das Glossar leer, bis ein Joiner schrieb)
  lastAnchorW=now();deadSeen={};
  glWrite('room',{room:roomCode,host:myName,t:now()})
    .then(async()=>{
      setStatus('room-status','Warte auf Mitspieler …','info');
      // v10.7 Freigabe-Sonde: verlangt das Glossar Lehrer-Freigabe, sieht nur der
      // AUTOR seinen Eintrag (approved:false) — Mitspieler finden den Raum nie.
      // Erklärt „einige sehen sich, andere nicht" sofort statt nie.
      try{
        const m=await glReadRoom();
        if(m.room&&m.room._ap===false)setStatus('room-status',
          '⚠ Dieses Glossar braucht Lehrer-Freigabe — Mitspieler finden den Raum NICHT. Glossar-Einstellung „immer ohne Prüfung" aktivieren.','err');
      }catch(e){}
    })
    .catch(e=>setStatus('room-status',String(e&&e.message||e)==='nicht angemeldet'
      ?'Du bist nicht mehr angemeldet. Mitspieler kommen über den QR-Code dazu. Für die Kurs-Lobby melde dich neu an.'
      :'Raum-Anker fehlgeschlagen: '+(e.message||e),'err'));
  glSweepStale(roomCode).catch(()=>{});
  if(loadCfg().boost!==false)ensureBoost(true);       // v16.0 (V3): Blitz-Freigabe einmal beim Eröffnen, nie mehr in der Signaling-Schleife
  hostStartSignaling();hostStartSnapLoop();
  blickHostStart().catch(e=>nlog('Blick-Raum Fehler',e.message||e));   // v16.1: derselbe Raum auch per Raum-Code (QR)
  startRtt();                                          // v12.0: RTT je Peer (Fairness-Fundament)
  renderChips('room-chips');
}
function joinerJoinRoom(code){
  isHost=false;roomCode=code;started=false;
  stopLobbyPoll();lbWriteHb();                         // v12.1: Status 'raum' sofort sichtbar
  $('room-code-wrap').style.display='none';
  $('btn-start').style.display='none';
  show('room');
  nlog('Beitritt zu Raum',code);
  joinFlow().catch(e=>setStatus('room-status','Hoppla: '+(e.message||e),'err'));
}

