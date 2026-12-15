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
    const st=await pc.getStats();let pair=null;const cand={};
    st.forEach(r=>{
      if(r.type==='local-candidate'||r.type==='remote-candidate')cand[r.id]=r;
      if(r.type==='candidate-pair'&&(r.selected||r.nominated)&&r.state==='succeeded')pair=r;
    });
    if(!pair)return 'Paar unbekannt';
    const l=cand[pair.localCandidateId]||{},r=cand[pair.remoteCandidateId]||{};
    return 'Paar '+(l.candidateType||'?')+'↔'+(r.candidateType||'?')+
      (pair.currentRoundTripTime?' · '+Math.round(pair.currentRoundTripTime*1000)+' ms':'');
  }catch(e){return 'Paar ? ('+(e.message||e)+')';}
}
// Glossar-Füllstand (jede volle Lesung zählt mit): Ein nie aufgeräumtes Glossar
// macht JEDE Raum-Lesung langsamer (200 Einträge je Seite, Seite für Seite).
let glStand=null;
function glZaehlung(all){
  const nowS=Math.floor(srvNow()/1000);let arena=0,alt=0;
  for(const e of all){
    if((e.concept||'').indexOf(MB)!==0)continue;
    arena++;
    const ts=e.timemodified||e.timecreated||0;
    if(ts>0&&ts<nowS-600)alt++;
  }
  glStand={gesamt:all.length,arena,alt,seiten:Math.max(1,Math.ceil(all.length/200)),t:now()};
}
function glStandText(){
  if(!glStand)return 'Glossar-Füllstand: noch nicht gelesen';
  return 'Glossar-Füllstand: '+glStand.gesamt+' Einträge ('+glStand.arena+' von der Arena, davon '+
    glStand.alt+' älter als 10 min) · '+glStand.seiten+' Leseseite(n) je Abfrage';
}
// Lehrkraft-Werkzeug: alle verwaisten Arena-Einträge löschen (Schülerkonten
// dürfen nur eigene löschen — dann bleibt der Rest liegen, und die Zahl sagt es).
async function glAufraeumen(fortschritt){
  if(!glId)throw new Error('Kein Glossar gewählt');
  let all=[];
  for(let from=0;from<GL_MAX;from+=200){
    const r=await wsCall('mod_glossary_get_entries_by_letter',{id:glId,letter:'ALL',from,limit:200});
    const es=(r&&r.entries)||[];all=all.concat(es);
    if(es.length<200||(r&&r.count&&all.length>=r.count))break;
  }
  glZaehlung(all);
  const nowS=Math.floor(srvNow()/1000);
  const ziel=all.filter(e=>{const c=e.concept||'';if(c.indexOf(MB)!==0||c.indexOf(MB+'DATA')===0)return false;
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
function netZustand(){
  const L=[];
  L.push('Werft-Arena '+APP_VERSION+' · '+new Date().toLocaleString('de-DE'));
  L.push('Gerät: '+(navigator.userAgent||'?').replace(/\s*\(KHTML, like Gecko\)/,''));
  L.push('Moodle: '+((cfg&&cfg.base)===SCHUL_LOGINEO?'Schul-Logineo':((cfg&&cfg.base)?'andere Adresse':'—'))+' · Glossar #'+glId);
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
    nlog('Netz-Check: Adressen gesammelt in',now()-t0,'ms ·',candSummary(sdp),'· Sammlung',pc.iceGatheringState);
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
