// ── WebRTC (Star: Joiner → Host) ─────────────────────────────
function rtcConfig(){return {iceServers:[{urls:'stun:stun.l.google.com:19302'}]};}
let boostDone=false;
async function ensureBoost(explain){
  if(boostDone)return;
  try{
    if(explain)toast('Gleich fragt das Gerät nach dem Mikrofon — es wird nichts aufgenommen!');
    const s=await Promise.race([
      navigator.mediaDevices.getUserMedia({audio:true}),
      new Promise((_,rej)=>setTimeout(()=>rej(new Error('timeout')),9000))]);
    s.getTracks().forEach(t=>t.stop());
    boostDone=true;saveCfg({...loadCfg(),boost:true});
    clog('Boost aktiv');
  }catch(e){clog('Boost nicht möglich:',e.name||e.message);}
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
      if(p2pUp&&!guestMode&&now()-lastHostMsg>8000){
        nlog('Blitz still seit',Math.round((now()-lastHostMsg)/1000),'s — gilt als abgerissen');
        const run=p2pRun;try{hostPC&&hostPC.close()}catch(e){}
        onJoinDcLost(run);
      }
    }
  },2000);
}
function stopRtt(){if(rttTimer){clearInterval(rttTimer);rttTimer=null;}rttMs=0;}

