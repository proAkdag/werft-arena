/* ═ blick.js · Teil 3 von 4 aus blick.js (Z109): Host: Raum eröffnen, Plätze, Antworten, Kamera, QR lesen
   Nur verschoben, nicht geändert; Reihenfolge in build.py JS_ORDER. */
// ═══ HOST ═══
async function blickHostStart(){
  blickStop();
  const run=++blickLauf;
  blick={run,cert:null,slots:{},cam:null,camBusy:0};
  if(loadCfg().boost!==false)await ensureBoost(true);  // echte WLAN-Adresse in den Code (sonst nur .local)
  // v16.38 (Zero 15.12.: „Wenn man einen Raum erstellt, kommt manchmal die Kamera nicht für den Host“):
  // Kamera VOR Zertifikat und ICE-Sammeln starten, nah am Antippen. Vorher kam sie erst Sekunden später;
  // Safari hält dann ein stummes Video in einem unsichtbaren Kasten an. Antworten vor den Plätzen ignoriert blickAntwort.
  blickKamera(run);
  try{blick.cert=await RTCPeerConnection.generateCertificate({name:'ECDSA',namedCurve:'P-256'});}
  catch(e){nlog('Blick: gemeinsames Zertifikat nicht möglich —',e.message||e);}
  await Promise.all(Array.from({length:BLICK_SLOTS},(_,i)=>blickSlotNeu(i+1,run)));
  if(!blick||blick.run!==run)return;
  const fps=Object.values(blick.slots).map(s=>s.fp);
  nlog('Blick-Raum bereit ·',BLICK_SLOTS,'Plätze · Zertifikat',fps.every(f=>f===fps[0])?'geteilt':'je Platz',
    '·',candSummary(Object.values(blick.slots)[0]?Object.values(blick.slots)[0].pc.localDescription.sdp:''));
  blickZeigen();
  {const S0=Object.values(blick.slots)[0];               // v16.58: Raum ohne echte IP → Host warnen
    if(S0&&/ip 0 /.test(candSummary(S0.pc.localDescription.sdp)))freigabeHinweis(true);}
}
async function blickSlotNeu(k,run){
  const alt=blick.slots[k];if(alt){try{alt.pc.close()}catch(e){}}
  let pc;
  try{pc=new RTCPeerConnection(blick.cert?{iceServers:[],certificates:[blick.cert]}:blickRtc());}
  catch(e){pc=new RTCPeerConnection(blickRtc());}
  const dc=pc.createDataChannel('game');
  const S={pc,dc,state:'neu',n:Math.random().toString(36).slice(2,4),jid:'',t:0};
  blick.slots[k]=S;
  await pc.setLocalDescription(await pc.createOffer());
  await waitForICE(pc);
  if(!blick||blick.run!==run||blick.slots[k]!==S){try{pc.close()}catch(e){}return;}
  const sdp=pc.localDescription.sdp;
  S.u=feld(sdp,/a=ice-ufrag:([^\r\n]+)/);S.p=feld(sdp,/a=ice-pwd:([^\r\n]+)/);
  S.fp=fpAusSdp(sdp);S.cands=hostKandidaten(sdp);S.state='frei';
  dc.onopen=()=>{
    if(blick.slots[k]!==S)return;
    S.state='verbunden';const P=peers[S.jid];
    if(P){P.mode='p2p';P.lastSeen=now();P.dc=dc;P.dcs=schnellKanal(pc,m=>hostOnMsg(S.jid,m));}   // v16.44: schneller Kanal
    nlog('⚡ Blick: Platz',k,'verbunden');
    rebuildRoster();sendSnap();blickZeigen();
    toast('✓ '+(P?P.name:'Mitspieler')+' ist drin!');
  };
  dc.onclose=()=>{
    if(blick&&blick.slots[k]===S&&S.state==='verbunden'){onPeerLost(S.jid);blickSlotNeu(k,blick.run).then(blickZeigen);}
  };
  dc.onmessage=ev=>{try{hostOnMsg(S.jid,JSON.parse(ev.data));}catch(err){}};
}
async function blickAntwort(txt){
  const f=(txt||'').trim().split('|');
  if(f[0]!==BA||f.length<6)return;
  const k=+f[1],S=blick&&blick.slots[k];
  if(!S||S.u===undefined)return;
  if(S.state!=='frei'){
    // v16.59 (Befund Codex 16.12.: zufällige Platzwahl, 5 Gäste auf 7 Plätzen → 85 % mindestens eine Doppelwahl):
    // Platzkonflikt eindeutig melden, je fremder Antwort einmal (die Kamera liest denselben Code mehrmals je Sekunde),
    // mit dem Namen des Kindes, und im Protokoll getrennt von WLAN-Fehlern. Der Raum-Code zeigt den belegten Platz
    // schon nicht mehr; neu scannen führt auf einen freien Platz.
    if(S.antwort!==txt){S.konflikt=S.konflikt||{};
      if(!S.konflikt[txt]){S.konflikt[txt]=1;
        let wer='';try{wer=safeName(decodeURIComponent(f[5]||''));}catch(e){}
        wer=wer||'Ein Mitspieler';
        // Gemessen 16.12. (Probe k_mess): Scannt ein zweites Kind denselben Platz, kommt auch das erste nicht durch
        // (ICE beim Kind „connected“, Kanal öffnet nie). Darum: Ist das erste noch nicht verbunden, den Platz neu
        // bauen und BEIDE neu scannen lassen; ist es schon drin, nur das zweite.
        const P0=peers[S.jid],erster=(P0&&P0.name)||'';
        if(S.state==='belegt'){
          nlog('Platzkonflikt: Platz',k,'doppelt gewählt · Platz neu, beide scannen neu (kein WLAN-Fehler)');
          delete peers[S.jid];
          raumHinweis=(erster?erster+' und ':'')+wer+' haben denselben Platz erwischt. Scannt den Raum-Code neu.';
          blickSlotNeu(k,blick.run).then(blickZeigen);
        }else{
          nlog('Platzkonflikt: Platz',k,'war schon verbunden · zweite Antwort abgewiesen (kein WLAN-Fehler)');
          raumHinweis=wer+' hat einen besetzten Platz erwischt. '+wer+' soll den Raum-Code neu scannen.';
        }
        toast(raumHinweis,9000);rebuildRoster();}}
    return;
  }
  if(activePeerCount()>=MAXPLAYERS-1){toast('Der Raum ist voll.');return;}
  let name='';try{name=safeName(decodeURIComponent(f[5]||''));}catch(e){}
  S.state='belegt';S.antwort=txt;S.t=now();S.jid='b'+k+S.n;
  const P={pc:S.pc,dc:null,name:name||'Spieler',mode:'connecting',lastSeen:now(),born:now(),oid:'b'};
  peers[S.jid]=P;
  S.pc.oniceconnectionstatechange=()=>nlog('Blick Platz',k,'ICE',S.pc.iceConnectionState);
  try{await S.pc.setRemoteDescription({type:'answer',sdp:sdpBau('a',f[2],f[3],f[4],[])});}
  catch(e){nlog('Blick: Antwort unlesbar',e.message||e);delete peers[S.jid];await blickSlotNeu(k,blick.run);blickZeigen();return;}
  nlog('Blick: Antwort für Platz',k,'übernommen');
  rebuildRoster();blickZeigen();
  const run=blick.run;
  // v16.56: Nach 8 s ohne Verbindung sagt der Host, welcher Weg trägt (Feldbefund: „blieb bei warte auf Mitspieler
  // stecken“). Der Platz bleibt bis 25 s reserviert, damit eine langsame Verbindung noch aufgehen kann.
  setTimeout(()=>{
    if(!blick||blick.run!==run||blick.slots[k]!==S||S.state!=='belegt')return;
    netScheitern(S.pc,'Blick Platz '+k,null);   // null: Adresse des Kindes nur über dessen Prüfanfragen
    nlog('Diagnose Blick Platz',k,':',/ip 0 /.test(candSummary(S.pc.localDescription&&S.pc.localDescription.sdp))
      ?'keine echte IP beim Host (nur .local, Freigabe fehlt)':'Rückscan gelesen, Kind nie gehört (WLAN oder Zeitfrist)');
    raumHinweis=blickHostHinweis(P.name);
    toast(raumHinweis,9000);rebuildRoster();
  },BLICK_HOST_HINWEIS_MS);
  setTimeout(()=>{                                     // kam nicht durch → Platz wieder frei
    if(!blick||blick.run!==run||blick.slots[k]!==S||S.state!=='belegt')return;
    nlog('Blick: Platz',k,'kam nicht zustande · Platz wieder frei');
    delete peers[S.jid];rebuildRoster();
    blickSlotNeu(k,run).then(blickZeigen);
  },25000);
}
function blickHostHinweis(name){
  const wer=name||'Ein Mitspieler';
  if(!blickMode&&roomCode&&anmeldbar())              // angemeldeter Host: der Raum-Code trägt über das Glossar
    return wer+' kommt nicht direkt rein. '+SCHUL_WLAN+' '+wer+(istPwa()?' soll sich mit Logineo anmelden und den Code ':' soll sich im Moodle-Kurs anmelden und den Code ')+roomCode+' eingeben.';
  return wer+' kommt nicht direkt rein. '+blickHinweisText();
}
// „Nächster Platz“: für ein Kind, das gescannt hat und nicht wiederkommt, oder wenn zwei zugleich anstehen.
function blickNaechsterKnopf(){
  const qr=$('room-qr');if(!qr||!BLICK_SERIELL)return;
  let b=$('btn-naechster-platz');
  if(!b){b=document.createElement('button');b.id='btn-naechster-platz';b.type='button';b.className='btn btn-ghost';
    b.textContent='⏭ Nächster Platz';qr.insertAdjacentElement('afterend',b);
    b.onclick=()=>{if(!blick)return;
      const frei=Object.keys(blick.slots).filter(k=>blick.slots[k].state==='frei').map(Number).sort((a,b)=>a-b);
      if(frei.length<2){toast('Es gibt keinen weiteren freien Platz.');return;}
      const jetzt=(blick.zeiger&&frei.indexOf(blick.zeiger)>=0)?blick.zeiger:frei[0];
      blick.zeiger=frei[(frei.indexOf(jetzt)+1)%frei.length];
      nlog('Nächster Platz: QR zeigt jetzt Platz',blick.zeiger);blickZeigen();};}
  b.style.display=$('room-qr').style.display==='none'?'none':'';
}
function blickZeigen(){
  if(!blick)return;
  $('blick-wrap').style.display='flex';
  const ein=$('btn-einladen');                         // v16.57: Link nur mit Schule, sonst nur der Code
  if(ein){const raum=!blickMode&&!!roomCode,link=!!blickLinkBasis();
    ein.style.display=(raum||link)?'':'none';
    ein.textContent=link?'📤 Einladen (Link teilen)':'📤 Einladen (Code teilen)';}
  const code=blickRaumCode();
  if(!code){$('room-qr').style.display='none';$('blick-voll').style.display='block';return;}
  $('blick-voll').style.display='none';
  // Ein Link statt des rohen Codes (31.12., Zeros Familientest): Die Kamera-App jedes Geräts öffnet ihn, der Gast braucht in der
  // Arena keine Kamerafreigabe mehr. „Beitreten“ in der Arena liest beides (scanQR, seit v16.45).
  zeichneQR('room-qr',blickLinkBasis()?blickLink(code):code,520,'L');   // L: gröbere Kästchen, vom Bildschirm leichter zu lesen
  blickNaechsterKnopf();
}
// Dauer-Scan; Standard ist die Rückkamera (Zero 17.12.), „Kamera wechseln“ merkt sich die Wahl je Gerät
async function blickKamera(run){
  const v=$('room-cam'),knopf=$('room-cam-start');
  let cam;
  try{
    cam=await navigator.mediaDevices.getUserMedia({video:{facingMode:kameraSeite('raum','environment')}});
  }catch(e){
    $('room-cam-wrap').style.display='none';
    nlog('Blick: Kamera',kameraVerboten(e)?'abgelehnt':'nicht verfügbar',e.name||e.message);   // v16.57
    if(kameraVerboten(e))kameraHilfe();
    else toast('Kamera nicht verfügbar — Antwort-Codes können nicht gelesen werden.');return;
  }
  if(!blick||blick.run!==run||started){cam.getTracks().forEach(t=>t.stop());return;}   // Raum inzwischen neu/zu oder schon im Spiel
  blick.cam=cam;const lauf=blick.camLauf=(blick.camLauf||0)+1;v.srcObject=cam;kameraGenutzt=true;   // v16.58: Kamera gibt die echte IP frei
  $('room-cam-wrap').style.display='flex';blickKameraText();   // v16.38: ERST sichtbar, dann abspielen
  knopf.style.display='none';
  // Abspielen scheitert ohne frische Geste nicht an der Erlaubnis (die ist erteilt) → Knopf statt Einstellungs-Hilfe
  const brauchtGeste=()=>{if(!blick||blick.run!==run||blick.camLauf!==lauf)return;nlog('Blick: Kamerabild steht — Knopf „Kamera starten“');
    knopf.style.display='block';knopf.onclick=()=>{   // v16.73: frische Kamera in der Geste, play() allein weckte ein stehendes Bild am iPad nicht
      knopf.style.display='none';nlog('Blick: Kamera neu gestartet (Knopf)');try{((blick&&blick.cam)||cam).getTracks().forEach(t=>t.stop());}catch(e){}   // v16.77: den Strom beenden, der gerade läuft (nach einem Wechsel ein anderer)
      if(blick&&blick.run===run){blick.cam=null;blickKamera(run);}};};
  v.play().catch(e=>{nlog('Blick: Kamera-Abspielen',e.name||e.message);brauchtGeste();});
  setTimeout(()=>{if(blick&&blick.run===run&&blick.camLauf===lauf&&(v.paused||v.readyState<2))brauchtGeste();},3000);
  let det=null;
  if('BarcodeDetector' in window){try{det=new BarcodeDetector({formats:['qr_code']});}catch(e){}}
  const cv=$('room-cam-cv'),ctx=cv.getContext('2d',{willReadFrequently:true});
  const tick=async()=>{
    if(!blick||blick.run!==run||blick.camLauf!==lauf||!blick.cam)return;   // v16.77: der Lauf zählt, nicht der Strom; „Kamera wechseln“ liest weiter
    if(v.readyState>=2&&now()-blick.camBusy>250){
      blick.camBusy=now();
      const txt=await qrLesen(v,cv,ctx,det);
      if(txt&&txt.indexOf(BA+'|')===0)await blickAntwort(txt);
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
function blickKameraText(){const t=$('room-cam-text');
  {const v=$('room-cam');if(v&&v.style)v.style.transform=kameraSeite('raum','environment')==='user'?'scaleX(-1)':'none';}   // v16.75: nur die Frontkamera spiegeln
 if(t)t.innerHTML=kameraSeite('raum','environment')==='user'
  ?'<b>2</b> Dann halten sie ihren Antwort-Code vor diese Kamera':'<b>2</b> Dann richte die Kamera auf ihren Antwort-Code';}
// v16.80: Raum während des Wechsels verlassen (blick ist dann ein anderer oder keiner): den neuen Strom schließen statt zuweisen.
// Prüfer v16.78 Befund 8: Ist der Wechsel überholt („Kamera starten“ oder ein zweiter Wechsel kam dazwischen, erkennbar an einem
// anderen blick.cam oder Lauf), wird der verspätete Strom geschlossen, und das Bild behält den gültigen Strom blick.cam.
// Nachtrag: nur ein Wechsel zugleich (Doppeltipp). Scheitert play() in kameraWechseln, hängt der neue Strom schon am Bild,
// blick.cam ist aber der alte, gestoppte: dann übernimmt blick.cam den neuen Strom (sonst bliebe er nach dem Verlassen offen).
async function blickKameraWechseln(){if(!blick||!blick.cam||blick.camWechsel)return;const b=blick,v=$('room-cam'),alt=b.cam,lauf=b.camLauf;
  b.camWechsel=1;let s;
  try{s=await kameraWechseln('raum','environment',alt,v);}
  catch(e){const w=v&&v.srcObject;
    if(w&&w!==alt&&w!==b.cam){if(blick===b&&b.cam===alt&&b.camLauf===lauf){b.cam=w;blickKameraText();}
      else{try{w.getTracks().forEach(t=>t.stop());}catch(x){}v.srcObject=(blick===b&&b.cam)||null;}}
    throw e;}
  finally{b.camWechsel=0;}
  const zu=()=>{try{s&&s.getTracks().forEach(t=>t.stop());}catch(e){}};
  if(blick!==b){zu();if(v&&v.srcObject===s)v.srcObject=null;return;}
  if(b.cam!==alt||b.camLauf!==lauf){zu();if(v&&v.srcObject===s){v.srcObject=b.cam||null;if(b.cam)v.play().catch(()=>{});}return;}
  blick.cam=s;blickKameraText();}
async function qrLesen(video,cv,ctx,det){
  const w=video.videoWidth,h=video.videoHeight;if(!w||!h)return null;
  const sc=Math.min(1,640/Math.max(w,h));
  cv.width=Math.floor(w*sc);cv.height=Math.floor(h*sc);
  ctx.drawImage(video,0,0,cv.width,cv.height);
  if(det){try{const cs=await det.detect(cv);if(cs.length)return cs[0].rawValue;}catch(e){}}
  if(window.jsQR){
    const d=ctx.getImageData(0,0,cv.width,cv.height);
    const c=jsQR(d.data,d.width,d.height,{inversionAttempts:'attemptBoth'});
    if(c)return c.data;
  }
  return null;
}
// Im Spiel liest niemand mehr Antwort-Codes. Bis v16.102 lief die Kamera weiter: Die QR-Suche hielt das Gerät des Gastgebers
// alle 250 ms an, und weil es für alle rechnet, stotterte das Spiel bei jedem (Probe: _tests/kamera_aus_probe.py).
function blickKameraAus(){
  if(!blick||!blick.cam)return;
  try{blick.cam.getTracks().forEach(t=>t.stop());}catch(e){}
  blick.cam=null;blick.camLauf=(blick.camLauf||0)+1;
  const v=$('room-cam');if(v)v.srcObject=null;
}
function blickStop(){
  if(blick){
    if(blick.cam){try{blick.cam.getTracks().forEach(t=>t.stop());}catch(e){}}
    for(const k in blick.slots){const S=blick.slots[k];if(S.state!=='verbunden'){try{S.pc.close()}catch(e){}}}
  }
  blick=null;
  const w=$('blick-wrap');if(w)w.style.display='none';
  const c=$('room-cam-wrap');if(c)c.style.display='none';
}
// Raum ohne Moodle eröffnen (Start-Bildschirm)
function blickHostOhneMoodle(){
  blickMode=true;guestMode=true;isHost=true;myJid='0';
  myName=startName();
  roster=[['0',myName]];players={};started=false;peers={};
  $('room-code-wrap').style.display='none';
  $('btn-start').style.display='block';$('btn-start').disabled=true;
  $('room-channel').textContent='';
  setStatus('room-status','Warte auf Mitspieler …','info');
  show('room');renderChips('room-chips');
  hostStartSnapLoop();startRtt();
  blickHostStart().catch(e=>{nlog('Blick-Raum Fehler',e.message||e);toast('Raum konnte nicht öffnen: '+(e.message||e));});
}

