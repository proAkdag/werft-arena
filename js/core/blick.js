/* ════════════ BLICK-BEITRITT (v16.1 · Zero 12.12.) ══════════════════════
   „Jedes Gerät soll autonom einen Weg haben, sich mit mehreren zu verbinden.“
   Ohne Server, ohne Moodle, ohne Laptop — die zwei Handschlag-Nachrichten
   reisen von Bildschirm zu Kamera:
   1. Der Host zeigt EINEN Raum-Code (QR) mit Angeboten für alle freien Plätze.
      Alle Host-Verbindungen teilen ein Zertifikat → der Fingerabdruck steht nur
      einmal drin (Fallback: je Platz, wenn der Browser das nicht kann).
   2. Ein Kind scannt ihn, nimmt einen freien Platz (Zufall) und zeigt seinen
      kleinen Antwort-Code (Platz · ufrag · pwd · Fingerabdruck · Name).
   3. Der Host steht im Dauer-Scan (Frontkamera) — Kind hält das iPad kurz davor,
      die Verbindung geht direkt im WLAN auf (Stern wie gehabt). Die Adresse des
      Kindes lernt der Host beim ersten Kontakt selbst (peer-reflexiv).
   Der Moodle-Weg bleibt daneben bestehen (angemeldeter Host: beide Wege, ein Raum). */
const BR='WB',BA='WA',BLICK_SLOTS=7;
let blick=null;            // Host: {run,cert,slots:{k:{pc,dc,u,p,fp,cands,n,state,jid,t}},cam,camBusy}
let blickMode=false;       // Raum lief ohne Moodle über den Blick-Beitritt
let blickJoin=null;        // Joiner: {run,host,k}
let blickLauf=0;           // Lauf-Token: alte Slots/Kameraschleifen erkennen, dass sie überholt sind
const blickRtc=()=>({iceServers:[]});   // nur WLAN — null Drittkontakt

function fpAusSdp(sdp){
  const m=/a=fingerprint:sha-256 ([0-9A-F:]+)/i.exec(sdp||'');if(!m)return '';
  return btoa(m[1].replace(/:/g,'').match(/../g).map(h=>String.fromCharCode(parseInt(h,16))).join(''));
}
function fpHex(b64){
  try{return ([...atob(b64)].map(c=>c.charCodeAt(0).toString(16).padStart(2,'0')).join('').toUpperCase().match(/../g)||[]).join(':');}
  catch(e){return '';}
}
function feld(sdp,re){const m=re.exec(sdp||'');return m?m[1]:'';}
// Host-Adressen eines Angebots: echte IPv4 zuerst, dann .local, dann IPv6 — höchstens 2.
function hostKandidaten(sdp){
  const out=[];const re=/a=candidate:\S+ 1 udp \d+ (\S+) (\d+) typ host/g;let m;
  while((m=re.exec(sdp)))out.push({a:m[1],port:m[2]});
  const rang=c=>/^\d+\.\d+\.\d+\.\d+$/.test(c.a)?(c.a.indexOf('169.254.')===0?2:0):(/\.local$/i.test(c.a)?1:3);
  out.sort((x,y)=>rang(x)-rang(y));
  const seen={};return out.filter(c=>!seen[c.a]&&(seen[c.a]=1)).slice(0,2);
}
function sdpBau(rolle,u,p,fpb64,cands){
  let lines='';
  (cands||[]).forEach((c,i)=>{lines+='a=candidate:'+(i+1)+' 1 udp '+(2130706431-i)+' '+c.a+' '+c.port+' typ host generation 0\r\n';});
  return 'v=0\r\no=- '+now()+' 2 IN IP4 127.0.0.1\r\ns=-\r\nt=0 0\r\n'
    +'a=group:BUNDLE 0\r\na=extmap-allow-mixed\r\na=msid-semantic: WMS\r\n'
    +'m=application 9 UDP/DTLS/SCTP webrtc-datachannel\r\nc=IN IP4 0.0.0.0\r\n'+lines
    +'a=ice-ufrag:'+u+'\r\na=ice-pwd:'+p+'\r\na=ice-options:trickle\r\n'
    +'a=fingerprint:sha-256 '+fpHex(fpb64)+'\r\na=setup:'+(rolle==='o'?'actpass':'active')+'\r\n'
    +'a=mid:0\r\na=sctp-port:5000\r\na=max-message-size:262144\r\n';
}
// ── Raum-Code: WB|1|Host|fp|adr1,adr2|k~u~p~n~ai:port.ai:port[~fp];… ──
function blickRaumCode(){
  const frei=Object.keys(blick.slots).filter(k=>blick.slots[k].state==='frei').map(Number).sort((a,b)=>a-b);
  if(!frei.length)return '';
  const fps=frei.map(k=>blick.slots[k].fp);
  const einFp=fps.every(f=>f===fps[0]);
  const adr=[];const ai=a=>{let i=adr.indexOf(a);if(i<0){adr.push(a);i=adr.length-1;}return i;};
  const sl=frei.map(k=>{const S=blick.slots[k];
    return [k,S.u,S.p,S.n,S.cands.map(c=>ai(c.a)+':'+c.port).join('.')].concat(einFp?[]:[S.fp]).join('~');});
  return [BR,'1',encodeURIComponent(myName||''),einFp?fps[0]:'',adr.join(','),sl.join(';')].join('|');
}
function blickRaumLesen(txt){
  const p=(txt||'').trim().split('|');
  if(p[0]!==BR||p.length<6)return null;
  let host='';try{host=safeName(decodeURIComponent(p[2]));}catch(e){}
  const adr=p[4].split(',').filter(Boolean);
  const slots=p[5].split(';').map(s=>{const f=s.split('~');
    return {k:+f[0],u:f[1],p:f[2],n:f[3],fp:f[5]||p[3],
      cands:(f[4]||'').split('.').filter(Boolean).map(x=>{const q=x.split(':');return {a:adr[+q[0]],port:q[1]};}).filter(c=>c.a)};})
    .filter(s=>s.k&&s.u&&s.p&&s.fp);
  return slots.length?{host,slots}:null;
}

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
    if(S.antwort!==txt){S.antwortFremd=(S.antwortFremd||0)+1;
      if(S.antwortFremd===1)toast('Platz '+k+' ist schon vergeben — bitte den Raum-Code nochmal scannen.');}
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
  setTimeout(()=>{                                     // kam nicht durch → Platz wieder frei
    if(!blick||blick.run!==run||blick.slots[k]!==S||S.state!=='belegt')return;
    nlog('Blick: Platz',k,'kam nicht zustande');
    toast((P.name||'Ein Mitspieler')+' kam nicht durch — bitte nochmal scannen.');
    delete peers[S.jid];rebuildRoster();
    blickSlotNeu(k,run).then(blickZeigen);
  },25000);
}
function blickZeigen(){
  if(!blick)return;
  $('blick-wrap').style.display='flex';
  const code=blickRaumCode();
  if(!code){$('room-qr').style.display='none';$('blick-voll').style.display='block';return;}
  $('blick-voll').style.display='none';
  zeichneQR('room-qr',code,520);
}
// Dauer-Scan mit der Frontkamera (Kinder halten ihren Antwort-Code davor)
async function blickKamera(run){
  const v=$('room-cam'),knopf=$('room-cam-start');
  let cam;
  try{
    cam=await navigator.mediaDevices.getUserMedia({video:{facingMode:kameraSeite('raum','user')}});
  }catch(e){
    $('room-cam-wrap').style.display='none';
    nlog('Blick: Kamera nicht verfügbar',e.name||e.message);
    if(kameraVerboten(e))kameraHilfe();
    else toast('Kamera nicht verfügbar — Antwort-Codes können nicht gelesen werden.');return;
  }
  if(!blick||blick.run!==run){cam.getTracks().forEach(t=>t.stop());return;}   // Raum inzwischen neu/zu
  blick.cam=cam;v.srcObject=cam;
  $('room-cam-wrap').style.display='flex';blickKameraText();   // v16.38: ERST sichtbar, dann abspielen
  knopf.style.display='none';
  // Abspielen scheitert ohne frische Geste nicht an der Erlaubnis (die ist erteilt) → Knopf statt Einstellungs-Hilfe
  const brauchtGeste=()=>{if(!blick||blick.run!==run)return;nlog('Blick: Kamerabild steht — Knopf „Kamera starten“');
    knopf.style.display='block';knopf.onclick=()=>{v.play().then(()=>{knopf.style.display='none';}).catch(e=>nlog('Blick: play',e.name||e.message));};};
  v.play().catch(e=>{nlog('Blick: Kamera-Abspielen',e.name||e.message);brauchtGeste();});
  setTimeout(()=>{if(blick&&blick.run===run&&(v.paused||v.readyState<2))brauchtGeste();},3000);
  let det=null;
  if('BarcodeDetector' in window){try{det=new BarcodeDetector({formats:['qr_code']});}catch(e){}}
  const cv=$('room-cam-cv'),ctx=cv.getContext('2d',{willReadFrequently:true});
  const tick=async()=>{
    if(!blick||blick.run!==run||!blick.cam)return;
    if(v.readyState>=2&&now()-blick.camBusy>250){
      blick.camBusy=now();
      const txt=await qrLesen(v,cv,ctx,det);
      if(txt&&txt.indexOf(BA+'|')===0)await blickAntwort(txt);
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
function blickKameraText(){const t=$('room-cam-text');if(t)t.innerHTML=kameraSeite('raum','user')==='user'
  ?'<b>2</b> Dann halten sie ihren Antwort-Code vor diese Kamera':'<b>2</b> Dann richte die Kamera auf ihren Antwort-Code';}
async function blickKameraWechseln(){if(!blick||!blick.cam)return;blick.cam=await kameraWechseln('raum','user',blick.cam,$('room-cam'));blickKameraText();}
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
      joinConnected=true;joinAck=true;lastHostMsg=now();
      hostDCs=schnellKanal(pc,joinOnMsg);              // v16.44: schneller Kanal
      nlog('⚡ Blick-Beitritt offen · Platz',S.k);
      $('room-code-wrap').style.display='none';$('btn-start').style.display='none';
      $('room-channel').textContent='';
      setStatus('room-status','✓ Drin! Warte, bis '+esc(R.host||'der Host')+' startet …','ok');
      show('room');publishG(myG);startRtt();
    };
    dc.onclose=()=>{if(joinConnected&&blickJoin&&blickJoin.run===run)onHostLost();};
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
  setStatus('blick-status','Halte dein iPad mit dem Bildschirm vor die Kamera von '+esc(R.host||'dem Host')+'.','info');
  show('blick');zeichneQR('blick-qr',antwort,440);
  setTimeout(()=>{
    if(!blickJoin||blickJoin.run!==run||joinConnected)return;
    setStatus('blick-status','Hat noch nicht geklappt. Tippe auf „Nochmal scannen“ und scanne den Raum-Code neu.','warn');
  },25000);
}
function blickJoinStop(){blickJoin=null;}

// ═══ EINLADEN PER LINK (v16.45 · Zero 15.12.: „wenn man drauf klickt, dass die passende Teilen-Oberfläche kommt“) ═══
// Muster aus dem Stundenverlauf (`austausch.mjs`: Link teilen, Empfang über location.hash, danach Hash löschen).
// Teilen-Blatt trägt am iPad auch im Logineo-SCORM-Rahmen (Messung Informatik 17.09.: sh=1 in Moodle-App und Safari).
// Der Link zeigt auf diese Seite, wenn sie selbst eine Adresse hat; aus dem SCORM-Rahmen (iframe/file) auf die PWA.
const ARENA_PWA='https://proakdag.github.io/werft-arena/';
function linkPruef(s){let h=0x811c9dc5;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)>>>0;}
  return (h>>>0).toString(36).slice(-4).padStart(4,'0');}   // FNV-1a, 4 Zeichen: Tippfehler und abgeschnittene Links
function blickLinkBasis(){
  let oben=false;try{oben=window.top===window;}catch(e){}
  return (oben&&/^https?:$/.test(location.protocol))?location.origin+location.pathname:ARENA_PWA;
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
  if(!blick)return;const code=blickRaumCode();
  if(!code){toast('Alle Plätze sind belegt.');return;}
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
function zeichneQR(id,text,px){
  const cv=$(id);
  try{
    const qr=qrcode(0,'M');qr.addData(text);qr.make();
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
