/* ═ blick.js · Teil 2 von 4 aus blick.js (Z109): SDP-Bausteine und Raum-Code (QR-Inhalt)
   Nur verschoben, nicht geändert; Reihenfolge in build.py JS_ORDER. */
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
  if(raum){teile.push(raum);                             // ältere Fassungen lesen nur Feld 1–6
    const kurs=blickKurs();if(kurs)teile.push(String(kurs));}   // v16.63: Feld 8 Kurs-ID (Fassungen bis v16.62 lesen bis Feld 7)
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
  const kurs=(room&&/^\d{1,9}$/.test(p[7]||''))?+p[7]:0;
  return (slots.length||room)?{host,slots,room,kurs}:null;
}

// v16.63: Kurs des Hosts für QR und Link (moodle.js glKursAktuell; ältere moodle.js ohne Kurse → 0)
function blickKurs(){try{return typeof glKursAktuell==='function'?(+glKursAktuell()||0):0;}catch(e){return 0;}}

