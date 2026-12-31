/* ════════════════ NOTFALL-P2P (v10) — Gastmodus ohne Moodle ══════════════
   Signaling = QR-Code ODER Teilen/Einfügen (AirDrop, Chat, USB — egal).
   SDP-KOMPRESSION: statt ~2000 Zeichen nur ufrag|pwd|fingerprint|candidates
   (~200 Zeichen) — der Rest ist Schablone, die beide Seiten rekonstruieren.
   Host = Hub (Star wie gehabt): pro Mitspieler EIN Code-Tausch.
   Offline-Grenze: kein schwarzes Brett → kein Poll-Fallback. Scheitert die
   Direktverbindung (Client-Isolation), scheitert der Modus ehrlich. */
const GP='W1';
function packSDP(role,sdp,name,jid){
  const g=re=>{const m=sdp.match(re);return m?m[1]:'';};
  const ufrag=g(/a=ice-ufrag:([^\r\n]+)/),pwd=g(/a=ice-pwd:([^\r\n]+)/);
  const fphex=g(/a=fingerprint:sha-256 ([0-9A-F:]+)/i).replace(/:/g,'');
  const fp=btoa((fphex.match(/../g)||[]).map(h=>String.fromCharCode(parseInt(h,16))).join(''));
  const cands=[];const cre=/a=candidate:\S+ 1 udp \d+ (\S+) (\d+) typ (host|srflx)/g;let m;
  while((m=cre.exec(sdp)))cands.push(m[3][0]+'~'+m[1]+'~'+m[2]);
  return [GP,role,ufrag,pwd,fp,cands.slice(0,4).join(','),
    encodeURIComponent(name||''),jid||''].join('|');
}
function unpackSDP(str){
  const p=(str||'').trim().split('|');
  if(p[0]!==GP||p.length<8)return null;
  let fp='';
  try{
    const hex=[...atob(p[4])].map(c=>c.charCodeAt(0).toString(16).padStart(2,'0')).join('').toUpperCase();
    fp=(hex.match(/../g)||[]).join(':');
  }catch(e){return null;}
  if(!p[2]||!p[3]||!fp)return null;
  let lines='';
  p[5].split(',').filter(Boolean).forEach((c,i)=>{
    const seg=c.split('~');if(seg.length!==3)return;
    lines+='a=candidate:'+(i+1)+' 1 udp '+(2130706431-i)+' '+seg[1]+' '+seg[2]
      +' typ '+(seg[0]==='s'?'srflx raddr 0.0.0.0 rport 0':'host')+' generation 0\r\n';
  });
  const sdp='v=0\r\no=- '+now()+' 2 IN IP4 127.0.0.1\r\ns=-\r\nt=0 0\r\n'
    +'a=group:BUNDLE 0\r\na=extmap-allow-mixed\r\na=msid-semantic: WMS\r\n'
    +'m=application 9 UDP/DTLS/SCTP webrtc-datachannel\r\nc=IN IP4 0.0.0.0\r\n'+lines
    +'a=ice-ufrag:'+p[2]+'\r\na=ice-pwd:'+p[3]+'\r\na=ice-options:trickle\r\n'
    +'a=fingerprint:sha-256 '+fp+'\r\na=setup:'+(p[1]==='o'?'actpass':'active')+'\r\n'
    +'a=mid:0\r\na=sctp-port:5000\r\na=max-message-size:262144\r\n';
  let nm='';try{nm=decodeURIComponent(p[6]||'');}catch(e){}   // v10.6: kaputtes %-Encoding ≠ Crash
  return {type:p[1]==='o'?'offer':'answer',sdp,name:safeName(nm),jid:p[7]||''};
}
function guestRtc(){return {iceServers:[]};}          // offline: kein STUN — null Drittkontakt
// v10.7: trägt ein gepackter Code NUR .local-Kandidaten (mDNS-Verschleierung,
// ohne 🎤-Turbo der Normalfall), scheitert die Auflösung in Schul-WLANs mit
// Multicast-Filter — der gemessene Grund für „einige iPads sehen sich nicht".
function sdpOnlyLocal(payload){
  const f=(payload||'').split('|')[5]||'';
  const cs=f?f.split(','):[];
  return !cs.length||cs.every(c=>((c.split('~')[1]||'').endsWith('.local')));
}
async function guestBoostMaybe(){
  if($('guest-boost')&&$('guest-boost').checked)await ensureBoost(true);
}
// ── QR anzeigen ──────────────────────────────────────────────
function showHandQR(text){
  const cv=$('hand-qr');                              // v10.7: vor try — der catch braucht cv
  try{
    const qr=qrcode(0,'M');qr.addData(text);qr.make();
    const n=qr.getModuleCount();
    const S=Math.max(3,Math.floor(560/n)),pad=4*S;
    cv.width=cv.height=n*S+2*pad;
    const x=cv.getContext('2d');
    x.fillStyle='#fff';x.fillRect(0,0,cv.width,cv.height);
    x.fillStyle='#000';
    for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(qr.isDark(r,c))x.fillRect(pad+c*S,pad+r*S,S,S);
    cv.style.display='block';
  }catch(e){clog('QR-Fehler:',e.message||e);cv&&(cv.style.display='none');}
}
// ── Scanner (BarcodeDetector nativ, sonst jsQR) ─────────────
// v16.33 (Zero: „die option geben kamera zu wechseln“; der Host las fest mit der Frontkamera): beide Scanner
// wechseln zwischen Front- und Rückkamera; die Wahl bleibt je Scanner auf dem Gerät gespeichert.
function kameraSeite(ort,std){try{return localStorage.getItem('werft_kamera_'+ort)||std;}catch(e){return std;}}
async function kameraWechseln(ort,std,altStream,video){
  const alt=kameraSeite(ort,std),neu=alt==='user'?'environment':'user';
  if(altStream){try{altStream.getTracks().forEach(t=>t.stop());}catch(e){}}
  let s=null;
  try{s=await navigator.mediaDevices.getUserMedia({video:{facingMode:neu}});try{localStorage.setItem('werft_kamera_'+ort,neu);}catch(e){}}
  catch(e){if(kameraVerboten(e)){kameraHilfe();throw e;}toast('Diese Kamera ist nicht verfügbar.');s=await navigator.mediaDevices.getUserMedia({video:{facingMode:alt}});}
  video.srcObject=s;await video.play();return s;
}
// v16.33 (Zero: „wenn man fälschlich auf kamera nicht erlauben klickt sollte dann der hinweis kommen wie man es
// wieder aktivieren kann“): bei verweigerter Kamera ein Kasten mit den Schritten für das jeweilige Gerät.
function kameraVerboten(e){return !!e&&(e.name==='NotAllowedError'||e.name==='SecurityError'||e.name==='PermissionDeniedError');}
function kameraHilfe(art){
  art=art||'Kamera';                                   // v16.57: auch 'Mikrofon' (Blitz-Freigabe)
  const ua=navigator.userAgent||'',app=/MoodleMobile/i.test(ua),
    ios=/iPad|iPhone|iPod/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1),android=/Android/i.test(ua);
  // Zero 13.12.: Auf Tablet und Smartphone erlaubt man die Kamera über die Einstellungen des Geräts:
  // die App wählen und die Berechtigung geben (Moodle wie Browser).
  const appName=app?'Moodle':/CriOS|Chrome/.test(ua)?'Chrome':/FxiOS|Firefox/.test(ua)?'Firefox':/EdgiOS|EdgA/.test(ua)?'Edge'
    :/SamsungBrowser/.test(ua)?'Samsung Internet':ios?'Safari':'deinen Browser';
  let schritte;
  // v16.57 (Orchestrator 16.12.): Moodle-App über die Geräte-Einstellungen; Safari zuerst über aA → Website-Einstellungen
  // (eine dort gesperrte Seite heilt die Geräte-Einstellung nicht), dann über die Geräte-Einstellungen.
  if(ios&&!app&&appName==='Safari')schritte=['Tippe in der Adresszeile auf aA.','Tippe auf Website-Einstellungen.','Stelle '+art+' auf Erlauben.',
    'Hilft das nicht? Öffne die Einstellungen des Geräts. Tippe auf Apps und dann auf Safari. Erlaube '+art+'.','Lade die Seite neu.'];
  else if(ios)schritte=['Öffne die Einstellungen des Geräts.','Tippe auf Apps und dann auf '+appName+'.','Schalte '+art+' ein.','Öffne die Arena neu.'];
  else if(android)schritte=['Öffne die Einstellungen des Geräts.','Tippe auf Apps und dann auf '+appName+'.','Tippe auf Berechtigungen.','Erlaube '+art+'. Öffne die Arena neu.'];
  else schritte=['Klicke links neben der Adresse auf das Symbol.','Stelle '+art+' auf Zulassen.','Lade die Seite neu.'];
  let k=$('kam-hilfe');
  if(!k){k=document.createElement('div');k.id='kam-hilfe';k.className='kamhilfe';document.body.appendChild(k);}
  const mik=art==='Mikrofon';
  k.innerHTML='<div class="kamhilfe-box"><div class="kamhilfe-titel">'+(mik?'🎤 Für schnelle Spiele: Mikrofon erlauben.':'📷 Die Kamera ist gesperrt.')+'</div>'
    +(mik?'<div>Es wird nichts aufgenommen.</div>':'')
    +'<div>So erlaubst du '+(mik?'es':'sie')+' wieder:</div><ol>'+schritte.map(s=>'<li>'+s+'</li>').join('')+'</ol>'
    +'<div class="kamhilfe-tipp">'+(mik?'Ohne Freigabe geht es auch. Die Verbindung ist dann oft langsamer.':'Ohne Kamera geht es auch: 📋 Kopieren und Einfügen.')+'</div>'
    +'<button class="btn btn-a" type="button">Verstanden</button></div>';
  k.style.display='flex';k.querySelector('button').onclick=()=>{k.style.display='none';};
}
async function scanWechseln(){if(!scanStream)return;scanStream=await kameraWechseln('scan','environment',scanStream,$('scan-video'));}
async function scanQR(onResult,praefixe){
  praefixe=praefixe||[GP];                             // v16.1: auch Raum-Codes des Blick-Beitritts
  $('scanner').style.display='flex';
  const video=$('scan-video');
  try{
    scanStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:kameraSeite('scan','environment')}});
    video.srcObject=scanStream;kameraGenutzt=true;await video.play();   // v16.58
  }catch(e){
    stopScan();
    if(kameraVerboten(e))kameraHilfe();
    else toast('Hier geht die Kamera nicht. Scanne den Raum-Code mit der Kamera-App deines Geräts.',7000);
    nlog('Scanner: Kamera',kameraVerboten(e)?'abgelehnt':'nicht verfügbar',e.name||e.message);return;   // v16.57
  }
  let det=null;
  if('BarcodeDetector' in window){try{det=new BarcodeDetector({formats:['qr_code']});}catch(e){}}
  const cv=$('scan-cv'),ctx=cv.getContext('2d',{willReadFrequently:true});
  const tick=async()=>{
    if(!scanStream)return;
    const t=now();
    if(video.readyState>=2&&t-scanBusy>230){          // ~4 Decodes/s reichen völlig
      scanBusy=t;
      const w=video.videoWidth,h=video.videoHeight;
      const sc=Math.min(1,640/Math.max(w,h));          // downscale: jsQR-Last klein halten
      cv.width=Math.floor(w*sc);cv.height=Math.floor(h*sc);
      ctx.drawImage(video,0,0,cv.width,cv.height);
      let txt=null;
      if(det){try{const cs=await det.detect(cv);if(cs.length)txt=cs[0].rawValue;}catch(e){det=null;}}
      if(!txt&&window.jsQR){
        const d=ctx.getImageData(0,0,cv.width,cv.height);
        const c=jsQR(d.data,d.width,d.height,{inversionAttempts:'dontInvert'});
        if(c)txt=c.data;
      }
      if(txt&&(praefixe.some(p=>txt.indexOf(p+'|')===0)||(praefixe.indexOf(BR)>=0&&txt.indexOf('#raum=')>=0))){stopScan();onResult(txt);return;}   // v16.45: auch Einladungs-Links
    }
    if(scanStream)requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
function stopScan(){
  if(scanStream){try{scanStream.getTracks().forEach(t=>t.stop());}catch(e){}scanStream=null;}
  const sc=$('scanner');if(sc)sc.style.display='none';
}
async function shareText(t){
  try{if(navigator.share){await navigator.share({text:t});return;}}catch(e){}
  try{await navigator.clipboard.writeText(t);toast('Kopiert! Per AirDrop/Chat an den Mitspieler schicken.');}
  catch(e){prompt('Code markieren und kopieren:',t);}
}
let handPayload='';
function handStatus(msg,cls){const el=$('hand-status');el.style.display='flex';
  setStatus('hand-status',msg,cls||'info');}
// ── Gast-Start ───────────────────────────────────────────────
function guestStart(){
  guestMode=true;
  clog('GASTMODUS · protocol='+location.protocol,'share='+!!navigator.share,
    'clipboard='+!!(navigator.clipboard&&navigator.clipboard.writeText),
    'BarcodeDetector='+('BarcodeDetector' in window),'jsQR='+!!window.jsQR,
    'camera-api='+!!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia));
  const saved=loadCfg();
  $('guest-name').value=$('guest-name').value||saved.gname||'';
  show('guest');
}
function guestName(){
  const n=$('guest-name').value.trim()||'Spieler';
  saveCfg({...loadCfg(),gname:n});
  return n;
}
// ── Gast-HOST: pro Mitspieler ein Offer-Tausch ──────────────
async function guestHostNewPeer(){
  // liegengebliebenen unfertigen Tausch entsorgen (kein Reaper im Gastmodus)
  if(guestPend&&peers[guestPend.jid]&&peers[guestPend.jid].mode==='connecting'){
    try{peers[guestPend.jid].pc.close();}catch(e){}
    delete peers[guestPend.jid];delete players[guestPend.jid];
    rebuildRoster();
  }
  guestPend=null;
  await guestBoostMaybe();
  const jid=Math.random().toString(36).slice(2,6);
  const pc=new RTCPeerConnection(guestRtc());
  const dc=pc.createDataChannel('game');
  const P={pc,dc,name:'?',mode:'connecting',lastSeen:now(),born:now(),oid:'g'};
  peers[jid]=P;
  dc.onopen=()=>{P.mode='p2p';guestPend=null;clog('Gast-DC offen:',jid);   // v10.7: Tausch abgeschlossen
    P.dcs=schnellKanal(pc,m=>hostOnMsg(jid,m));         // v16.44: schneller Kanal
    rebuildRoster();sendSnap();guestHostConnectedUI();};
  dc.onclose=()=>{if(P.mode==='p2p'){P.mode='lost';onPeerLost(jid);}};
  dc.onmessage=ev=>{try{hostOnMsg(jid,JSON.parse(ev.data));}catch(err){}};
  pc.oniceconnectionstatechange=()=>{
    if(pc.iceConnectionState==='failed'&&P.mode==='connecting')P.mode='dead';};
  const offer=await pc.createOffer();await pc.setLocalDescription(offer);
  await waitForICE(pc);
  guestPend={jid};
  handPayload=packSDP('o',pc.localDescription.sdp,myName,jid);
  clog('Offer-Code:',handPayload.length,'Zeichen');
  // UI: Host-Phase 1
  $('hand-title').textContent='Einladungs-Code — Mitspieler scannt ihn';
  showHandQR(handPayload);
  $('hand-outbtns').style.display='flex';
  $('hand-in-title').textContent='Danach: Antwort-Code des Mitspielers';
  ['hand-scan','hand-paste','hand-take','hand-sep'].forEach(id=>$(id).style.display='');
  $('hand-hint').textContent='Der Mitspieler wählt „Beitreten" und scannt — oder du teilst den Code per AirDrop.';
  $('hand-next').style.display='none';
  if(sdpOnlyLocal(handPayload))handStatus('⚠ Nur versteckte Geräte-Adressen im Code. Klappt die Verbindung nicht: beide Geräte zurück → 🎤 Turbo anhaken → neu einladen.','warn');
  else handStatus('Warte auf den Antwort-Code …','info');
  renderChips('hand-chips');
}
async function guestHostTakeAnswer(txt){
  const u=unpackSDP(txt);
  if(!u||u.type!=='answer'){toast('Das war kein Antwort-Code.');return;}
  if(!guestPend||!peers[guestPend.jid]){toast('Kein offener Einladungs-Code.');return;}
  const P=peers[guestPend.jid];
  P.name=u.name||'?';
  try{await P.pc.setRemoteDescription({type:'answer',sdp:u.sdp});}
  catch(e){toast('Code beschädigt — nochmal tauschen.');clog('setRemote:',e.message||e);return;}
  rebuildRoster();renderChips('hand-chips');
  handStatus('Verbinde mit '+esc(P.name)+' …','info');
  const jid=guestPend.jid;
  setTimeout(()=>{
    if(peers[jid]&&peers[jid].mode==='connecting'){
      handStatus('Klappt nicht? 🎤 Turbo aktivieren (zurück → Häkchen) und neu einladen.','warn');
    }
  },14000);
}
function guestHostConnectedUI(){
  handStatus('✓ Verbunden!','ok');
  $('hand-qr').style.display='none';$('hand-outbtns').style.display='none';
  ['hand-scan','hand-paste','hand-take','hand-sep'].forEach(id=>$(id).style.display='none');
  $('hand-title').textContent='Mitspieler verbunden';
  $('hand-in-title').textContent='';
  if(activePeerCount()<MAXPLAYERS-1)$('hand-next').style.display='block';   // v10.6: Leichen zählen nicht
  $('hand-start').style.display=roster.length>=2?'block':'none';
  renderChips('hand-chips');
}
// ── Gast-JOINER ──────────────────────────────────────────────
function guestJoinUI(){
  $('hand-title').textContent='';
  $('hand-qr').style.display='none';
  $('hand-outbtns').style.display='none';
  $('hand-sep').style.display='none';
  $('hand-in-title').textContent='Einladungs-Code des Hosts';
  ['hand-scan','hand-paste','hand-take'].forEach(id=>$(id).style.display='');
  $('hand-hint').textContent='';
  $('hand-next').style.display='none';$('hand-start').style.display='none';
  $('hand-status').style.display='none';
  renderChips('hand-chips');
}
async function guestJoinTakeOffer(txt){
  const u=unpackSDP(txt);
  if(!u||u.type!=='offer'){toast('Das war kein Einladungs-Code.');return;}
  await guestBoostMaybe();
  if(hostPC){try{hostPC.close()}catch(e){}}            // v10.7: zweiter Scan → alten Versuch freigeben
  myJid=u.jid||('j'+Math.random().toString(36).slice(2,5));
  const pc=new RTCPeerConnection(guestRtc());hostPC=pc;hostDCs=null;
  hostPC.ondatachannel=e=>{
    hostDC=e.channel;
    hostDC.onopen=()=>{joinConnected=true;clog('Gast-DC zum Host offen');
      if(hostPC===pc)hostDCs=schnellKanal(pc,joinOnMsg);   // v16.44: schneller Kanal
      handStatus('✓ Verbunden! Warte, bis der Raum startet …','ok');startRtt();
      publishG(myG);};                                  // v16.54: erste Meldung trägt die Fassung (wie der Blick-Beitritt)
    hostDC.onclose=()=>{if(joinConnected)onHostLost();};
    hostDC.onmessage=ev=>{try{joinOnMsg(JSON.parse(ev.data));}catch(err){}};
  };
  try{
    await hostPC.setRemoteDescription({type:'offer',sdp:u.sdp});
    const ans=await hostPC.createAnswer();await hostPC.setLocalDescription(ans);
    await waitForICE(hostPC);
  }catch(e){toast('Code beschädigt — neu scannen.');clog('join:',e.message||e);return;}
  handPayload=packSDP('a',hostPC.localDescription.sdp,myName,myJid);
  clog('Answer-Code:',handPayload.length,'Zeichen');
  $('hand-in-title').textContent='';
  ['hand-scan','hand-paste','hand-take'].forEach(id=>$(id).style.display='none');
  $('hand-title').textContent='Dein Antwort-Code — zeig ihn dem Host';
  showHandQR(handPayload);
  $('hand-outbtns').style.display='flex';
  $('hand-hint').textContent='Der Host scannt diesen Code (oder du schickst ihn per AirDrop).';
  if(sdpOnlyLocal(handPayload)&&sdpOnlyLocal(txt))handStatus('⚠ Beide Codes tragen nur versteckte Adressen. Hängt es gleich: beide Geräte 🎤 Turbo anhaken und neu tauschen.','warn');
  else handStatus('Warte auf die Verbindung …','info');
}

