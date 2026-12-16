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
   Der Moodle-Weg bleibt daneben bestehen (angemeldeter Host: beide Wege, ein Raum).
   v16.56 (Feldbefund Zero 16.12.: „der QR weg funktionierte bei einem kleinen Teil · bei vielen ging es nicht“):
   Der Raum-Code eines angemeldeten Hosts trägt den 5-stelligen Raum-Code mit. Ein angemeldetes Kind tritt
   damit sofort über das Glossar bei (Blitz läuft dort nebenher); ein nicht angemeldetes bekommt im Moodle-Bau
   die Anmeldung angeboten und tritt danach bei. Nur ohne Raum-Code (Host nicht angemeldet, PWA) bleibt es beim
   reinen Direktweg, dann mit Hinweis nach höchstens 10 s auf beiden Geräten. */
const BR='WB',BA='WA',BLICK_SLOTS=7;
let blick=null;            // Host: {run,cert,slots:{k:{pc,dc,u,p,fp,cands,n,state,jid,t}},cam,camBusy}
let blickMode=false;       // Raum lief ohne Moodle über den Blick-Beitritt
let blickJoin=null;        // Joiner: {run,host,k}
let blickLauf=0;           // Lauf-Token: alte Slots/Kameraschleifen erkennen, dass sie überholt sind
const blickRtc=()=>({iceServers:[]});   // nur WLAN — null Drittkontakt
// v16.56: PWA-Bau = Bau ohne Schul-Logineo (baue_pwa.py leert SCHUL_LOGINEO). Eine Bau-Tatsache, kein Raten über
// die Adresse (localhost gilt sonst immer als Moodle). In Proben überschreibbar.
function istPwa(){return !SCHUL_LOGINEO;}
// v16.57 (Zero 16.12.: „im moodle kurs die verlinkung zur PWA … erkannt wird ob es von logineo reingekommen ist“,
// Probe freigegeben „wir probieren das aus“): Die Schule kommt über einen Link-Zusatz ?schule=<Nummer> aufs Gerät
// (Referrer taugt nicht: Moodle-App, neuer Tab und installierte App liefern ihn nicht verlässlich). Nur Ziffern,
// daraus https://<Nummer>.logineonrw-lms.de — nie eine freie Adresse. Gemerkt im Gerät; ⚙ „Schule vergessen“.
// Die Schuladresse steht so nie im öffentlichen PWA-Bau (baue_pwa.py leert SCHUL_LOGINEO weiter).
function schuleBase(){if(!PWA_SCHULE)return '';let n='';try{n=String(loadCfg().schule||'');}catch(e){}
  return /^\d{1,9}$/.test(n)?'https://'+n+'.logineonrw-lms.de':'';}
function schulNr(){const m=/^https:\/\/(\d{1,9})\.logineonrw-lms\.de$/.exec(moodleBase()||'');return m?m[1]:'';}
function anmeldbar(){return !!moodleBase();}         // PWA ohne Schule: keine Anmeldung möglich
function schuleAusLink(){
  if(!PWA_SCHULE)return;                               // v16.58: Schulweg aus → Zusatz bleibt unbeachtet
  let q;try{q=new URLSearchParams(location.search);}catch(e){return;}
  if(!q.has('schule'))return;
  const n=(q.get('schule')||'').trim();
  if(/^\d{1,9}$/.test(n)){saveCfg({...loadCfg(),schule:n});nlog('Schule per Link gemerkt');}
  else nlog('Schul-Zusatz im Link ungültig, nicht übernommen');
  q.delete('schule');const rest=q.toString();
  try{history.replaceState(null,'',location.pathname+(rest?'?'+rest:'')+location.hash);}catch(e){}
}
function schuleKlasse(){try{document.documentElement.classList.toggle('schule',!!schuleBase());}catch(e){}}   // PWA-Hülle zeigt damit die Anmeldung
function schuleVergessen(){const s=loadCfg();delete s.schule;delete s.token;saveCfg(s);schuleKlasse();nlog('Schule vergessen');}
function imRahmen(){try{return window.top!==window;}catch(e){return true;}}
function moodleApp(){return /MoodleMobile/i.test(navigator.userAgent||'');}
const BLICK_HINWEIS_MS=10000,BLICK_HOST_HINWEIS_MS=8000;
const BLICK_SERIELL=true;   // v16.61: ein QR = ein Platz (false: alle freien Plätze, Zufallswahl beim Kind wie bis v16.60)
let blickWartRaum=null;    // v16.56: gescannter Raum, der auf die Anmeldung wartet ({code,host})
let raumHinweis='';        // v16.56: Host-Warteraum zeigt diesen Hinweis statt „Warte auf Mitspieler …“
const SCHUL_WLAN='Im Schul-WLAN klappt das oft nicht.';
function blickHinweisText(){
  if(!anmeldbar())return SCHUL_WLAN+' Öffne die Arena im Moodle-Kurs.';
  if(myUserId)return SCHUL_WLAN+' Wer den Raum eröffnet, meldet sich mit Logineo an. Dann geht es über Moodle.';
  return SCHUL_WLAN+' Meldet euch mit Logineo an. Dann eröffnet den Raum neu.';
}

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
  // v16.61 (Z59 „Weg ohne Logineo“, Antigravity Hebel 3): serieller QR. Der Raum-Code trägt genau EINEN freien Platz
  // (blick.zeiger, sonst den niedrigsten). Nach dem Rückscan oder „Nächster Platz“ zeigt der QR den nächsten. Zwei
  // Kinder kollidieren nur noch, wenn beide denselben QR scannen, bevor der Host eine Antwort liest; das heilt
  // blickAntwort (Platzkonflikt). Einladungs-Links tragen damit ebenfalls einen Platz.
  const alleFrei=Object.keys(blick.slots).filter(k=>blick.slots[k].state==='frei').map(Number).sort((a,b)=>a-b);
  const zeig=(blick.zeiger&&alleFrei.indexOf(blick.zeiger)>=0)?blick.zeiger:alleFrei[0];
  const frei=BLICK_SERIELL?(zeig?[zeig]:[]):alleFrei;
  const raum=(!blickMode&&/^\d{5}$/.test(roomCode||''))?roomCode:'';   // v16.56: angemeldeter Host → Raum-Code mit
  if(!frei.length&&!raum)return '';
  const fps=frei.map(k=>blick.slots[k].fp);
  const einFp=frei.length>0&&fps.every(f=>f===fps[0]);
  const adr=[];const ai=a=>{let i=adr.indexOf(a);if(i<0){adr.push(a);i=adr.length-1;}return i;};
  const sl=frei.map(k=>{const S=blick.slots[k];
    return [k,S.u,S.p,S.n,S.cands.map(c=>ai(c.a)+':'+c.port).join('.')].concat(einFp?[]:[S.fp]).join('~');});
  const teile=[BR,'1',encodeURIComponent(myName||''),einFp?fps[0]:'',adr.join(','),sl.join(';')];
  if(raum)teile.push(raum);                              // ältere Fassungen lesen nur Feld 1–6
  return teile.join('|');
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
  const room=/^\d{5}$/.test(p[6]||'')?p[6]:'';
  return (slots.length||room)?{host,slots,room}:null;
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
    return wer+' kommt nicht direkt rein. '+SCHUL_WLAN+' '+wer+' soll sich im Moodle-Kurs anmelden und den Code '+roomCode+' eingeben.';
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
  zeichneQR('room-qr',code,520);
  blickNaechsterKnopf();
}
// Dauer-Scan mit der Frontkamera (Kinder halten ihren Antwort-Code davor)
async function blickKamera(run){
  const v=$('room-cam'),knopf=$('room-cam-start');
  let cam;
  try{
    cam=await navigator.mediaDevices.getUserMedia({video:{facingMode:kameraSeite('raum','user')}});
  }catch(e){
    $('room-cam-wrap').style.display='none';
    nlog('Blick: Kamera',kameraVerboten(e)?'abgelehnt':'nicht verfügbar',e.name||e.message);   // v16.57
    if(kameraVerboten(e))kameraHilfe();
    else toast('Kamera nicht verfügbar — Antwort-Codes können nicht gelesen werden.');return;
  }
  if(!blick||blick.run!==run){cam.getTracks().forEach(t=>t.stop());return;}   // Raum inzwischen neu/zu
  blick.cam=cam;v.srcObject=cam;kameraGenutzt=true;   // v16.58: Kamera gibt die echte IP frei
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
  // v16.56: Trägt der Code einen Raum, geht der Beitritt über das Glossar (Zero 16.12.: „Der Logineo weg war stabiler“).
  if(R.room&&myUserId&&glId){blickNachGlossar(R.room);return;}
  if(R.room&&!myUserId&&anmeldbar()){blickAnmeldungAnbieten(R);return;}   // angemeldet ohne Glossar → Direktweg
  if(!R.slots.length){toast('Alle Plätze sind belegt.');return;}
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
  setStatus('blick-status','Halte dein iPad mit dem Bildschirm vor die Kamera von '+esc(R.host||'dem Host')+'.','info');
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
  blickWartRaum={code:R.room,host:R.host||''};
  show('login');$('login-karte').style.display='block';
  setStatus('login-status','Melde dich mit deinem Logineo-Zugang an. Dann kommst du in den Raum von '+esc(R.host||'deinem Mitspieler')+'.','info');
  try{$('cfg-user').focus();}catch(e){}
}
// v16.57: Blitz scheitert im Rahmen oder in der Moodle-App ohne Mikrofon-Freigabe → Weg in die PWA zeigen (nur mit Schule).
// Spur Orchestrator 16.12.: ohne Freigabe bietet Safari nur .local an; die PWA läuft oben und kann die Freigabe bekommen.
let blitzLinkGezeigt=false;
function blitzLinkHinweis(ohneIp){
  // v16.58 (Zero 16.12.: die Moodle-App fragt nach dem Mikrofon, sie ist kein Hindernis): nur im Browser-Rahmen ohne echte IP
  if(!PWA_SCHULE||blitzLinkGezeigt||boostDone||!ohneIp||!imRahmen()||moodleApp())return;   // v16.58: nur mit Schulweg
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
  const c=blickWartRaum.code;blickWartRaum=null;
  if(!glId)return false;
  blickNachGlossar(c);return true;
}

// ═══ EINLADEN PER LINK (v16.45 · Zero 15.12.: „wenn man drauf klickt, dass die passende Teilen-Oberfläche kommt“) ═══
// Muster aus dem Stundenverlauf (`austausch.mjs`: Link teilen, Empfang über location.hash, danach Hash löschen).
// Teilen-Blatt trägt am iPad auch im Logineo-SCORM-Rahmen (Messung Informatik 17.09.: sh=1 in Moodle-App und Safari).
// Der Link zeigt auf diese Seite, wenn sie selbst eine Adresse hat; aus dem SCORM-Rahmen (iframe/file) auf die PWA.
const ARENA_PWA='https://proakdag.github.io/werft-arena/';
function linkPruef(s){let h=0x811c9dc5;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)>>>0;}
  return (h>>>0).toString(36).slice(-4).padStart(4,'0');}   // FNV-1a, 4 Zeichen: Tippfehler und abgeschnittene Links
function blickLinkBasis(){
  let oben=false;try{oben=window.top===window;}catch(e){}
  const nr=schulNr();
  // v16.57: aus dem Rahmen (SCORM, Moodle-App) in die PWA nur, wenn die Schule mitreist; ohne sie kein Link nach draußen
  let b=(oben&&/^https?:$/.test(location.protocol))?location.origin+location.pathname:((istPwa()||(PWA_SCHULE&&nr))?ARENA_PWA:'');   // v16.58: ohne Schulweg kein Link vom Rahmen in die PWA
  if(PWA_SCHULE&&nr&&b&&!/logineonrw-lms\.de\//.test(b))b+='?schule='+nr;   // Schule reist mit, außer zur Logineo selbst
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
  {const R0=blickRaumLesen(code);if(R0&&R0.room&&anmeldbar()){blickRaumGescannt(code);return true;}}   // v16.58: erst anmelden, kein Namensfeld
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
