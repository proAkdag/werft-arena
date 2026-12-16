// ── v16.0 Netz-Check + Verbindungsprotokoll (PLAN_ARENA_V16 V4) ─────────────
// Zweck: Am Schultag messen statt raten, WARUM ein Gerät nicht schnell verbindet.
// Das Protokoll bleibt auf dem Gerät (kein Versand). Es trägt keine Namen,
// nur Gerätekennungen (jid), Zeiten, Adressarten und ICE-Zustände.
const NET_MAX=300;
const netLog=[];
const netT0=Date.now();
const netGlZeiten=[];                 // letzte Glossar-Antwortzeiten (ms), -1 = Fehler
// Geräte im Protokoll nur als G1, G2 … (die Moodle-Nutzer-ID u<n> verlässt das Gerät nie).
const netGeraete={};
function maskJ(s){return String(s).replace(/\bu(\d{1,9})\b/g,(m)=>netGeraete[m]||(netGeraete[m]='G'+(Object.keys(netGeraete).length+1)));}
function nlog(){
  const a=[].slice.call(arguments).map(x=>maskJ((x&&typeof x==='object')?JSON.stringify(x):String(x)));
  const s=Math.round((Date.now()-netT0)/1000);
  const z=String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
  netLog.push(z+' '+a.join(' '));
  while(netLog.length>NET_MAX)netLog.shift();
  clog.apply(null,arguments);
}
function netGl(ms,ok){
  netGlZeiten.push(ok?Math.round(ms):-1);
  while(netGlZeiten.length>40)netGlZeiten.shift();
}
// Adressarten einer SDP zählen: echte lokale IP · versteckte .local-Adresse ·
// über STUN gefundene öffentliche Adresse (srflx) · Relais (relay).
function candSummary(sdp){
  const c={ip:0,local:0,stun:0,relay:0};
  String(sdp||'').split(/\r?\n/).forEach(l=>{
    if(l.indexOf('a=candidate:')!==0)return;
    const p=l.split(' ');const addr=p[4]||'',typ=p[7]||'';
    if(typ==='srflx'||typ==='prflx')c.stun++;
    else if(typ==='relay')c.relay++;
    else if(/\.local$/i.test(addr))c.local++;
    else c.ip++;
  });
  return 'Adressen[ip '+c.ip+' · .local '+c.local+' · stun '+c.stun+(c.relay?' · relay '+c.relay:'')+']';
}
// Gewähltes Kandidatenpaar einer offenen Verbindung (wie fand die Verbindung zusammen?)
async function pairInfo(pc){
  try{
    const st=await pc.getStats();let pair=null,selId=null;const cand={};
    st.forEach(r=>{
      if(r.type==='local-candidate'||r.type==='remote-candidate')cand[r.id]=r;
        if(r.type==='transport'&&r.selectedCandidatePairId)selId=r.selectedCandidatePairId;
    });
    // v16.58 (Messung Zero 16.12.: Safari 26 „Paar unbekannt“ trotz connected): erst das Paar des Transports,
    // dann selected/nominated, zuletzt irgendein erfolgreiches Paar (Safari setzt weder selected noch nominated).
    st.forEach(r=>{if(r.type==='candidate-pair'&&(selId?r.id===selId:((r.selected||r.nominated)&&r.state==='succeeded')))pair=r;});
    if(!pair)st.forEach(r=>{if(!pair&&r.type==='candidate-pair'&&r.state==='succeeded')pair=r;});
    if(!pair)return 'Paar unbekannt';
    const l=cand[pair.localCandidateId]||{},r=cand[pair.remoteCandidateId]||{};
    return 'Paar '+(l.candidateType||'?')+'↔'+(r.candidateType||'?')+
      (pair.currentRoundTripTime?' · '+Math.round(pair.currentRoundTripTime*1000)+' ms':'');
  }catch(e){return 'Paar ? ('+(e.message||e)+')';}
}
// v16.56 (Feldbefund 16.12.: QR-Weg hing bei vielen, Ursache ungemessen): EINE Zeile beim Scheitern, die die drei
// Verdachtsfälle trennt. (1) Gegenseite nie gehört: Prüfanfragen gingen raus, nichts kam zurück → WLAN trennt die
// Geräte (Client-Isolation, verschiedene Zugangspunkte). (2) Adressarten: keine Adresspaare und nur .local beim
// Gegenüber → Name nicht auflösbar (mDNS/Multicast gesperrt). (3) ICE-Endzustand nach Kontakt. Fehlende Werte
// (manche Browser liefern Felder nicht) erscheinen als „?“, die Zeile wirft nie. Ziel: Foto aus ⚙ genügt.
// fremdSdp=null: die Gegenseite schickt keine Adressen (Blick-Host); sie zeigt sich nur durch eigene Prüfanfragen.
// vorbehalt: wenn „nie gehört“ auf diesem Gerät nicht eindeutig ist (Blick-Kind: der Host antwortet erst nach dem Scan).
async function netScheitern(pc,wo,fremdSdp,vorbehalt){
  let ice='?',eigen='?',paare=0,raus=null,rein=null,antw=null,prflx=0;
  try{ice=pc.iceConnectionState||'?';}catch(e){}
  try{eigen=candSummary(pc.localDescription&&pc.localDescription.sdp);}catch(e){}
  const add=(a,x)=>typeof x==='number'?(a||0)+x:a;
  const lokal={},fern={},arten={},ipEigen=[],ipFremd=[],pubEigen=[],pubFremd=[];
  try{
    const st=await pc.getStats();
    st.forEach(r=>{
      if(r.type==='local-candidate')lokal[r.id]=r;
      if(r.type==='remote-candidate'){fern[r.id]=r;if(r.candidateType==='prflx')prflx++;}
    });
    st.forEach(r=>{
      if(r.type!=='candidate-pair')return;
      paare++;raus=add(raus,r.requestsSent);rein=add(rein,r.requestsReceived);antw=add(antw,r.responsesReceived);
      const l=lokal[r.localCandidateId]||{},f=fern[r.remoteCandidateId]||{};   // v16.57: je Paarart, auch srflx↔srflx
      const k=(l.candidateType||'?')+'↔'+(f.candidateType||'?');
      const a=arten[k]||(arten[k]={n:0,raus:null,antw:null});
      a.n++;a.raus=add(a.raus,r.requestsSent);a.antw=add(a.antw,r.responsesReceived);
    });
    for(const id in lokal){const c=lokal[id],a=c.address||c.ip||'';
      if(c.candidateType==='host')ipEigen.push(a);else if(c.candidateType==='srflx')pubEigen.push(a);}
    for(const id in fern){const c=fern[id],a=c.address||c.ip||'';
      if(c.candidateType==='host'||c.candidateType==='prflx')ipFremd.push(a);else if(c.candidateType==='srflx')pubFremd.push(a);}
  }catch(e){paare=-1;}
  sdpAdressen(pc.localDescription&&pc.localDescription.sdp,'host').forEach(a=>ipEigen.push(a));
  sdpAdressen(pc.localDescription&&pc.localDescription.sdp,'srflx').forEach(a=>pubEigen.push(a));
  sdpAdressen(fremdSdp,'host').forEach(a=>ipFremd.push(a));
  sdpAdressen(fremdSdp,'srflx').forEach(a=>pubFremd.push(a));
  const z=x=>x===null?'?':x;
  const nurDurchKontakt=fremdSdp===null;
  const gehoert=(rein>0||antw>0||prflx>0)?'ja':((nurDurchKontakt&&paare===0)?'nein':((raus===null&&rein===null)||paare<0?'?':'nein'));
  const fremd=nurDurchKontakt?'Adressen[nur über Kontakt]':(fremdSdp?candSummary(fremdSdp):'Adressen[unbekannt]');
  const nurLocal=/ip 0 /.test(fremd)&&/\.local [1-9]/.test(fremd);
  let v;
  if(paare===0&&nurDurchKontakt)v='Gegenseite nie gehört, keine Prüfanfrage kam an (WLAN trennt die Geräte?)';
  else if(paare===0&&/^(checking|disconnected|failed)$/.test(ice))v='Prüfungen liefen ohne Erfolg, Paare schon verworfen (zu spät gelesen)';
  else if(paare===0)v=nurLocal?'keine Adresspaare, Gegenseite nur .local (mDNS gesperrt?)':'keine Adresspaare';
  else if(gehoert==='nein')v='Gegenseite nie gehört ('+(vorbehalt||'WLAN trennt die Geräte?')+')';
  else if(gehoert==='ja')v='Kontakt da, ICE endet „'+ice+'“';
  else v='unklar';
  nlog('✗ Scheitern '+wo+' · Gegenseite gehört: '+gehoert+' (Anfragen raus '+z(raus)+' · rein '+z(rein)+' · Antworten '+z(antw)+
    ') · Gegenseite '+fremd+' · eigene '+eigen+' · Paare '+(paare<0?'?':paare)+' · ICE '+ice+' → '+v);
  // v16.57 (Feldprotokoll Zero 16.12.: Host bietet echte IP, ICE scheitert trotzdem): zweite Zeile mit dem Umfeld.
  // Nur ja/nein, nie eine Adresse. Teilnetz aus echten IPv4 beider Seiten; fehlt die eigene (nur .local), sagt die
  // gleiche öffentliche Adresse (srflx), ob beide hinter demselben Ausgang hängen.
  const v4=a=>/^\d+\.\d+\.\d+\.\d+$/.test(a)&&a.indexOf('169.254.')!==0&&a.indexOf('127.')!==0;
  const e4=ipEigen.filter(v4),f4=ipFremd.filter(v4);
  const gleich=(n)=>e4.some(x=>f4.some(y=>x.split('.').slice(0,n).join('.')===y.split('.').slice(0,n).join('.')))?'ja':'nein';
  const teil=!e4.length?'eigene IP verborgen: .local geht über Teilnetze hinweg nicht, Freigabe nötig':(!f4.length?'Teilnetz ? (fremde IP fehlt)':'gleiches /24 '+gleich(3)+' · /16 '+gleich(2));
  const pe=pubEigen.filter(v4),pf=pubFremd.filter(v4);
  const pub=(pe.length&&pf.length)?' · gleiche öffentliche Adresse '+(pe.some(x=>pf.indexOf(x)>=0)?'ja':'nein'):'';
  const pz=Object.keys(arten).sort().map(k=>k+' '+arten[k].n+' (raus '+z(arten[k].raus)+' · Antw '+z(arten[k].antw)+')').join(', ')||'keine';
  nlog('  Umfeld: im Rahmen '+(imRahmen()?'ja':'nein')+' · Moodle-App '+(moodleApp()?'ja':'nein')+' · echte IP durch '+freigabeQuelle()+' · '+sichtText()+
    ' · '+teil+pub+' · Prüfungen je Paarart: '+pz);
  return v;
}
// Adressen eines Kandidatentyps aus einer SDP (nur für den ja/nein-Vergleich, nie ins Protokoll)
function sdpAdressen(sdp,typ){
  const out=[];const re=/a=candidate:\S+ \d+ udp \d+ (\S+) \d+ typ (\S+)/gi;let m;
  while((m=re.exec(String(sdp||''))))if(m[2]===typ)out.push(m[1]);
  return out;
}
// Glossar-Füllstand (jede volle Lesung zählt mit): Ein nie aufgeräumtes Glossar
// macht JEDE Raum-Lesung langsamer (200 Einträge je Seite, Seite für Seite).
let glStand=null;
function glZaehlung(all){
  const nowS=Math.floor(srvNow()/1000);let arena=0,alt=0,daten=0;
  for(const e of all){
    const k=glKern(e.concept);if(!k)continue;           // v16.61 Z59 (glossar): alte Form und Buchstaben-Fächer
    arena++;
    if(k.indexOf(MB+'DATA')===0){daten++;continue;}   // v16.58: Langzeit-Daten fallen nie, nicht als Altlast zählen
    const ts=e.timemodified||e.timecreated||0;
    if(ts>0&&ts<nowS-600)alt++;
  }
  glStand={gesamt:all.length,arena,alt,daten,seiten:Math.max(1,Math.ceil(all.length/200)),t:now()};
}
function glStandText(){
  if(!glStand)return 'Glossar-Füllstand: noch nicht gelesen';
  return 'Glossar-Füllstand: '+glStand.gesamt+' Einträge ('+glStand.arena+' von der Arena, davon '+
    glStand.alt+' älter als 10 min'+(glStand.daten?', dazu '+glStand.daten+' Langzeit-Daten':'')+(glStand.geraeumt?', '+glStand.geraeumt+' beim Aufräumen gelöscht':'')+
    ') · '+glStand.seiten+' Leseseite(n) je Abfrage';
}
// Lehrkraft-Werkzeug: alle verwaisten Arena-Einträge löschen (Schülerkonten
// dürfen nur eigene löschen — dann bleibt der Rest liegen, und die Zahl sagt es).
async function glAufraeumen(fortschritt){
  if(!glId)throw new Error('Kein Glossar gewählt');
  // v16.63 (Hinweis glossar, T8): Räume liegen über alle Arena-Glossare des Kurses verteilt → alle lesen und räumen
  const ids=(typeof glArena!=='undefined'&&glArena.length)?glArena.slice():[glId];
  let all=[];
  for(const gid of ids){
    let eig=[];
    for(let from=0;from<GL_MAX;from+=200){
      const r=await wsCall('mod_glossary_get_entries_by_letter',{id:gid,letter:'ALL',from,limit:200});
      const es=(r&&r.entries)||[];eig=eig.concat(es);
      if(es.length<200||(r&&r.count&&eig.length>=r.count))break;
    }
    all=all.concat(eig);
  }
  if(ids.length>1)nlog('Aufräumen über',ids.length,'Arena-Glossare des Kurses');
  glZaehlung(all);
  const nowS=Math.floor(srvNow()/1000);
  const ziel=all.filter(e=>{const c=glKern(e.concept);if(c.indexOf(MB)!==0||c.indexOf(MB+'DATA')===0)return false;
    if(roomCode&&c.indexOf(MB+roomCode+'_')===0)return false;
    const ts=e.timemodified||e.timecreated||0;return ts>0&&ts<nowS-600;});
  let ok=0,nein=0;
  for(const e of ziel){
    try{await wsCall('mod_glossary_delete_entry',{entryid:e.id});ok++;}
    catch(x){nein++;
      // Schülerkonto: fremde Einträge sind nie löschbar — nach der ersten Absage abbrechen
      if(myUserId&&e.userid!==myUserId){nein=ziel.length-ok;nlog('Aufräumen: fremde Einträge nicht erlaubt (nur Lehrerkonto)');break;}}
    if(fortschritt&&(ok+nein)%10===0)fortschritt(ok,nein,ziel.length);
  }
  nlog('Glossar aufgeräumt:',ok,'gelöscht ·',nein,'nicht erlaubt ·',ziel.length,'verwaist gefunden');
  return {ok,nein,ziel:ziel.length};
}
function netGlText(){
  const ok=netGlZeiten.filter(x=>x>=0),err=netGlZeiten.length-ok.length;
  if(!netGlZeiten.length)return 'Glossar: noch kein Aufruf';
  const s=ok.slice().sort((a,b)=>a-b);
  const med=s.length?s[Math.floor(s.length/2)]:0,max=s.length?s[s.length-1]:0;
  return 'Glossar: '+netGlZeiten.length+' Aufrufe · Median '+med+' ms · max '+max+' ms · Fehler '+err;
}
// v16.59 (rahmen, Entscheidung B): Höhe des Moodle-Rahmens, sichtbarer Teil im Fenster der Elternseite, ob die
// Elternseite scrollt. Nur bei gleicher Herkunft lesbar (frameElement/parent), sonst „unbekannt“.
function rahmenText(){
  if(!imRahmen())return 'Rahmen: keiner';
  try{
    const f=window.frameElement;if(!f)return 'Rahmen: unbekannt (fremde Herkunft)';
    const r=f.getBoundingClientRect(),vh=window.parent.innerHeight;
    const sichtbar=Math.max(0,Math.round(Math.min(r.bottom,vh)-Math.max(r.top,0)));
    const se=window.parent.document.scrollingElement;
    const scrollt=!!(se&&se.scrollHeight>se.clientHeight+1);
    return 'Rahmen: iframe-Höhe '+Math.round(r.height)+' px, sichtbar '+sichtbar+' px, Seite scrollt '+(scrollt?'ja':'nein');
  }catch(e){return 'Rahmen: unbekannt';}
}
function netZustand(){
  const L=[];
  L.push('Werft-Arena '+APP_VERSION+' · '+new Date().toLocaleString('de-DE'));
  L.push('Gerät: '+(navigator.userAgent||'?').replace(/\s*\(KHTML, like Gecko\)/,''));
  const b=cfg&&cfg.base;                                 // v16.57: Schule per Link, Rahmen, Moodle-App
  L.push('Moodle: '+(!b?'—':(schuleBase()&&b===schuleBase()?'Schulcode':(b===SCHUL_LOGINEO?'Schul-Logineo':'andere Adresse')))+' · Glossar #'+glId
    +' · Kurs '+((typeof glKursAktuell==='function'&&glKursAktuell())||'—'));   // v16.63: Kurs für QR und Link
  L.push('Im Rahmen: '+(imRahmen()?'ja':'nein')+' · Moodle-App: '+(moodleApp()?'ja':'nein')+' · Schule gemerkt: '+(schuleBase()?'ja':'nein'));
  L.push(rahmenText());                                // v16.59 (rahmen, Entscheidung B): Rahmenhöhe im Feld sehen
  L.push('Blitz-Freigabe (Mikrofon): '+(boostDone?'ja':'nein')+' · Einstellung '+(loadCfg().boost===false?'aus':'an'));
  L.push(netGlText());
  L.push(glStandText());
  if(roomCode){
    L.push('Raum '+roomCode+' · Rolle '+(isHost?'Host':'Mitspieler '+maskJ(myJid))+' · Raum-Weg '+(roomTp==='p2p'?'⚡ Blitz':'🐢 ruhig'));
    if(isHost){
      for(const j in peers){const P=peers[j];
        L.push('  '+maskJ(j)+': '+P.mode+(P.rtt?' · '+Math.round(P.rtt)+' ms':'')+(P.pc&&P.mode!=='p2p'?' · Blitz-Versuch läuft':''));}
    }else{
      L.push('  eigener Weg: '+(p2pUp?'⚡ Blitz':'🐢 ruhig')+' · Blitz-Versuche '+p2pTry+(rttMs?' · '+Math.round(rttMs)+' ms':''));
    }
  }
  return L.join('\n');
}
function netBericht(){return netZustand()+'\n── Protokoll ──\n'+(netLog.length?netLog.join('\n'):'(leer)');}
// Aktiver Netz-Check: sammelt eigene Adressen (wie bei einem Blitz-Versuch) und
// misst einen Glossar-Aufruf. Ergebnis landet im Protokoll.
async function netCheck(){
  nlog('── Netz-Check ──');
  if(!window.RTCPeerConnection){nlog('Netz-Check: WebRTC fehlt in diesem Browser');return;}
  const pc=new RTCPeerConnection(rtcConfig());
  try{
    pc.createDataChannel('probe');
    const t0=now();
    await pc.setLocalDescription(await pc.createOffer());
    await new Promise(res=>{
      if(pc.iceGatheringState==='complete')return res();
      pc.addEventListener('icegatheringstatechange',()=>{if(pc.iceGatheringState==='complete')res();});
      setTimeout(res,6000);
    });
    const sdp=pc.localDescription.sdp;
    nlog('Netz-Check: Adressen gesammelt in',now()-t0,'ms ·',candSummary(sdp),'· echte IP durch',freigabeQuelle(),'· Sammlung',pc.iceGatheringState);
    const c=candSummary(sdp);
    if(/ip 0 /.test(c)&&/\.local [1-9]/.test(c))nlog('  → nur versteckte .local-Adressen: Blitz klappt nur, wenn das WLAN Multicast durchlässt. Blitz-Freigabe (Mikrofon) hilft.');
    if(/stun 0/.test(c))nlog('  → kein STUN-Ergebnis: STUN-Dienst aus diesem Netz nicht erreichbar (Firewall?).');
  }catch(e){nlog('Netz-Check WebRTC-Fehler:',e.message||e);}
  finally{try{pc.close()}catch(e){}}
  if(cfg&&cfg.token&&glId){
    const t1=now();
    try{await glRead('NC');nlog('Netz-Check: Glossar-Lesen',now()-t1,'ms');}
    catch(e){nlog('Netz-Check: Glossar-Fehler nach',now()-t1,'ms:',e.message||e);}
  }else nlog('Netz-Check: nicht angemeldet — Glossar nicht geprüft');
}
