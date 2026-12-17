// ── WebRTC (Star: Joiner → Host) ─────────────────────────────
function rtcConfig(){return {iceServers:[{urls:'stun:stun.l.google.com:19302'}]};}
let boostDone=false,boostLauf=null;
// v16.73: ein Lauf zur Zeit. Mit Anmeldung riefen room.js und blick.js gleichzeitig (zwei Mikrofon-Anfragen); Vermutung zu
// Zeros Befund 17.12.: Das hielt am iPad das Kamerabild des Gastgebers an. Der zweite Aufruf wartet jetzt auf den ersten.
function ensureBoost(explain){
  if(boostDone)return Promise.resolve();
  if(!boostLauf)boostLauf=ensureBoostLauf(explain).finally(()=>{boostLauf=null;});
  return boostLauf;
}
async function ensureBoostLauf(explain){
  if(boostDone)return;
  const t0B=now();
  try{
    if(explain)toast('Gleich fragt das Gerät nach dem Mikrofon — es wird nichts aufgenommen!');
    // v16.59 (Befund Codex 16.12.): Jeder Stream wird am ursprünglichen getUserMedia-Versprechen beendet, auch wenn
    // er erst nach dem 9-s-Timeout oder nach einem Raumwechsel kommt (sonst blieb das Mikrofon offen, iPad zeigt den Punkt).
    // Ein spätes Ergebnis setzt nichts mehr (kein boostDone, keine Anzeige); es steht nur im Protokoll.
    const st={zuSpaet:false};
    const gum=navigator.mediaDevices.getUserMedia({audio:true});
    gum.then(s=>{try{s.getTracks().forEach(t=>t.stop());}catch(x){}
      if(st.zuSpaet)nlog('Blitz-Freigabe kam spät, nach',(now()-t0B)+' ms','· Mikrofon sofort wieder aus');},()=>{});
    await Promise.race([gum,new Promise((_,rej)=>setTimeout(()=>{st.zuSpaet=true;rej(new Error('timeout'));},9000))]);
    boostDone=true;saveCfg({...loadCfg(),boost:true});
    clog('Boost aktiv');
  }catch(e){
    // v16.57/58 (Feldprotokoll Zero 16.12.): ins Protokoll statt nur in die Konsole. Ablehnung durch das Kind und
    // Sperre per Richtlinie (MDM) sind im Fehler nicht zu trennen; Dauer und Erlaubnis-Stand helfen beim Deuten
    // (sofort und „denied“ ohne sichtbare Nachfrage spricht für Sperre oder frühere Ablehnung). Der Hinweis fürs Kind
    // kommt erst, wenn das Angebot wirklich keine echte IP hat (freigabeHinweis, blick.js); die Kamera gibt sie auch.
    const ab=kameraVerboten(e);let stand='?';
    try{if(navigator.permissions&&navigator.permissions.query)stand=(await navigator.permissions.query({name:'microphone'})).state;}catch(x){}
    nlog('Blitz-Freigabe (Mikrofon)',ab?'abgelehnt':'nicht möglich',e.name||e.message,'nach',(now()-t0B)+' ms',   // v16.58: „abgelehnt“ (Zero: auch auf Schüler-iPads änderbar)
      '· Erlaubnis-Stand',stand,'· im Rahmen',imRahmen()?'ja':'nein','· Moodle-App',moodleApp()?'ja':'nein');
  }
}
function waitForICE(p){
  return new Promise(res=>{
    if(p.iceGatheringState==='complete')return res();
    p.addEventListener('icegatheringstatechange',function h(){
      if(p.iceGatheringState==='complete'){p.removeEventListener('icegatheringstatechange',h);res();}});
    setTimeout(res,4000);
  });
}

// ── v12.0 RTT-Messung (Fairness-Stufe F0: erst messen, dann tunen) ──
// Beide Seiten pingen alle 2 s über den DataChannel; die Gegenseite echot.
// Joiner: rttMs (eigene Latenz zum Host, sichtbar am ⚡-Badge).
// Host: peers[jid].rtt je Peer (Grundlage für spätere Input-Delay-Symmetrie).
let rttTimer=null;
function rttSample(prev,ms){return prev?prev*0.7+ms*0.3:ms;}   // EWMA — glättet Ausreißer
function startRtt(){
  stopRtt();
  rttTimer=setInterval(()=>{
    const t=now();
    if(isHost){
      for(const jid in peers){const P=peers[jid];
        if(P.mode==='p2p'&&P.dc&&P.dc.readyState==='open'){
          P.dc.send(JSON.stringify({type:'ping',t}));schnellHallo(P.dcs);}}   // v16.44: bis die Gegenseite auf 'schnapp' antwortet
    }else if(hostDC&&hostDC.readyState==='open'){
      hostDC.send(JSON.stringify({type:'ping',t}));schnellHallo(hostDCs);
      // v16.0 Wächter: Ein WLAN-Wechsel schließt den Kanal oft NICHT — er wird nur
      // still. Kommt seit 8 s nichts vom Host (er pingt selbst alle 2 s und schickt
      // Snapshots), gilt der Blitz als abgerissen → ruhiger Weg.
      if(p2pUp&&!guestMode&&now()-lastHostMsg>(hostPause?PAUSE_MS:8000)){   // v16.58: Host im Hintergrund → 60 s
        nlog('Blitz still seit',Math.round((now()-lastHostMsg)/1000),'s — gilt als abgerissen ·',sichtText(),hostPause?'· Host pausiert':'');
        const run=p2pRun;try{hostPC&&hostPC.close()}catch(e){}
        onJoinDcLost(run);
      }
    }
  },2000);
}
function stopRtt(){if(rttTimer){clearInterval(rttTimer);rttTimer=null;}rttMs=0;}

