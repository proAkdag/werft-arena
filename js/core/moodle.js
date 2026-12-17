// ── Moodle WS (manuelle Body-Kodierung — Pflicht) ────────────
// HINWEIS v2.6: Der frühere „Autologin" über lib/ajax/service.php wurde entfernt.
// Dieser Endpunkt erlaubt nur Funktionen mit 'ajax' => true in db/services.php —
// keine der hier genutzten (get_site_info, get_users_courses, alle mod_glossary_*)
// hat dieses Flag. Session-Auth konnte daher nie funktionieren; einzig tragfähig
// ist der Webservice-Token (einmalige Anmeldung pro Gerät, Token im localStorage).
// v13.5 (Codex A9): Serverzeit-Anker — jeder WS-Response trägt einen Date-Header;
// daraus kalibriert sich ein Offset. Fristen/Presence/GC rechnen mit srvNow()
// statt mit der (drift-anfälligen) Geräteuhr.
let srvOffset=0;
const srvNow=()=>Date.now()+srvOffset;
// v16.63 Schulweg: In der PWA (andere Herkunft) ist der Date-Header nicht lesbar. Dann gleicht glRead die Uhr am
// eigenen frischen Eintrag ab (glUhrAbgleich). Bis eine der beiden Quellen da war, rechnet der Sweep höchstens mit
// dem jüngsten Eintrag als „jetzt“ (glSweepStale): Eine vorgehende Geräteuhr hielte sonst frische Einträge für verwaist.
let srvUhrQuelle='';                                   // '' · 'date' · 'eintrag'
function wsCall(fn,params){
  if(!cfg||typeof cfg.base!=='string')return Promise.reject(new Error('nicht angemeldet'));   // v16.73: abgemeldet (Freigabe abgelaufen) statt TypeError
  const url=cfg.base.replace(/\/+$/,'')+'/webservice/rest/server.php';
  const parts=['wstoken='+encodeURIComponent(cfg.token),
    'wsfunction='+encodeURIComponent(fn),'moodlewsrestformat=json'];
  Object.entries(params||{}).forEach(([k,v])=>parts.push(encodeURIComponent(k)+'='+encodeURIComponent(v)));
  // v10.6: Timeout — ohne ihn hängt ein zäher Fetch (iPad-WLAN) den ganzen
  // Join-/Poll-Loop, weil alle Deadline-Checks erst NACH dem await greifen.
  const ac=('AbortController' in window)?new AbortController():null;
  const to=ac?setTimeout(()=>ac.abort(),15000):null;
  const t0=Date.now();                               // v16.0: Glossar-Antwortzeit fürs Netz-Protokoll
  const done=()=>{if(to)clearTimeout(to);};
  let bytes=0;                                       // v16.61 Z59: Antwortgröße für die Messzeile (glossar.js)
  return fetch(url,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},
    body:parts.join('&'),signal:ac?ac.signal:undefined}).then(r=>{done();
      try{const d=r.headers&&r.headers.get&&r.headers.get('date');
        if(d){const p=Date.parse(d);if(p){srvOffset=p-Date.now();srvUhrQuelle='date';}}}catch(e){}
      // Test-Gerüste kennen oft nur json(): dann ohne Größe
      return typeof r.text==='function'?r.text().then(t=>{bytes=t.length;return JSON.parse(t);}):r.json();}).then(j=>{
      if(j&&j.exception)throw new Error(j.message||j.exception);netGl(Date.now()-t0,true);if(typeof glMess==='function')glMess(fn,Date.now()-t0,true,bytes);return j;})
    .catch(e=>{done();netGl(Date.now()-t0,false);if(typeof glMess==='function')glMess(fn,Date.now()-t0,false,bytes);throw (ac&&ac.signal.aborted)?new Error('Zeitüberschreitung — Netz prüfen'):e;});
}
function fetchToken(base,user,pass){
  const body=new URLSearchParams({username:user,password:pass,service:'moodle_mobile_app'});
  // v13.5 (Codex A12): derselbe Abort-Pfad wie wsCall — der ERSTE Login konnte
  // bei zähem WLAN sonst unbegrenzt hängen.
  const ac=('AbortController' in window)?new AbortController():null;
  const to=ac?setTimeout(()=>ac.abort(),15000):null;
  const done=()=>{if(to)clearTimeout(to);};
  return fetch(base.replace(/\/+$/,'')+'/login/token.php',{method:'POST',
    headers:{'Content-Type':'application/x-www-form-urlencoded'},body,
    signal:ac?ac.signal:undefined}).then(r=>{done();return r.json();}).then(j=>{
      if(j&&j.error)throw new Error(j.error);
      if(!j||!j.token)throw new Error('Kein Token erhalten.');return j.token;})
    .catch(e=>{done();throw (ac&&ac.signal.aborted)?new Error('Zeitüberschreitung — Netz prüfen'):e;});
}
// ─── MESSBEFUND Login-Automatik (2026-07-02, Lehrer-Session auf Logineo) ───
// Ein Auto-Login ueber die bestehende Logineo-Sitzung ist NICHT moeglich:
//  1) admin/tool/mobile/launch.php  -> 404 (Token-Erzeugung via Session weg)
//  2) user/managetoken.php          -> keine Token-Tabelle (Zeilen=0)
//  3) lib/ajax/service.php (sesskey)-> ALLE 6 benoetigten Funktionen 'servicenotavailable'
// Endstand: EINMAL pro Geraet einloggen (Formular), danach Token-Cache = automatisch.

// ── Glossar-Kanal (Cross-Schüler) ────────────────────────────
const MB='WA2_';
// ── v16.61 Z59 BUCHSTABEN-FÄCHER (Antigravity, glossar_meinung.md §3) ──
// Moodle filtert mod_glossary_get_entries_by_letter nach dem Anfangsbuchstaben des Begriffs. Darum beginnt
// jeder Raum-Eintrag mit einem Buchstaben, der fest aus dem Raumcode folgt (G_WA2_12345_all_…), die Lobby mit L.
// Ein Raum liest dann nur sein Fach statt des ganzen Glossars. Langzeit-Daten (WA2_DATA_…) und Räume älterer
// Geräte bleiben in der alten Form unter W. Das Gerät filtert weiter selbst nach Präfix: liefert der Server
// trotz Buchstabe alles, stimmt das Ergebnis trotzdem, nur ohne Ersparnis.
const GL_FACH='ABCDEFGHIJKMNOPQRSTUVXYZ';           // 24 Fächer: ohne L (Lobby) und W (alte Form, DATA)
const glAltForm=new Set();                           // Räume in alter Form (von einem älteren Gerät eröffnet)
// Brücke (Entscheid Orchestrator 16.12.): Ein neuer Host schreibt zusätzlich in alter Form, was ein Gerät vor v16.61
// braucht, um den Raum in der Lobby zu sehen und beim Beitritt den Fassungshinweis zu bekommen (Lobby-Eintrag, Anker,
// ein Schnappschuss nur mit Fassung, ohne Spieldaten). Mitspielen kann das alte Gerät nicht; es wird zum Aktualisieren
// aufgefordert. lobby.js und host.js schreiben die Brücke.
let glBruecke=true;
function glBuchstabe(bereich){
  if(bereich==='LOBBY')return 'L';
  if(/^\d{5}$/.test(bereich||'')&&!glAltForm.has(bereich))return GL_FACH[parseInt(bereich,10)%GL_FACH.length];
  return '';
}
function glPraefix(bereich){const b=glBuchstabe(bereich);return (b?b+'_':'')+MB+bereich+'_';}
// ── v16.63 SCHULWEG + T8: Kurs statt Glossar, mehrere Arena-Glossare je Kurs (_arbeit/pwa/SCHULWEG_PLAN.md, Schnittstelle) ──
// Arena-Glossar = „arena“ im Namen. Hat der gewählte Kurs mehrere, liegt die Lobby im ersten (kleinste ID) und jeder
// Raum fest in arena[floor(code/24) % n]: alle Geräte rechnen dasselbe, ohne Lastwahl und ohne Glossar-ID im QR.
// Genau ein Arena-Glossar = Verhalten wie vor v16.63. glId bleibt das Lobby-Glossar (0 = keins, auch: Kurs noch zu wählen).
let glKurse=[],glKurs=0,glArena=[],glAlle=[],glLaden=null;
const glRaumFest={};                                   // Raumcode → Glossar, in dem glFindRoom ihn fand
function glFuer(bereich){
  if(glRaumFest[bereich])return glRaumFest[bereich];
  if(glArena.length>1&&/^\d{5}$/.test(bereich||''))return glArena[Math.floor(parseInt(bereich,10)/24)%glArena.length];
  return glId;
}
// Uhr am eigenen Eintrag: Moodle stempelt timemodified beim Schreiben; die Geräte-Uhr beim Absenden kennt glPut.
// Abweichung = Serverzeit − Geräte-Uhr (Fehler höchstens Laufzeit + 1 s Rundung). Nur ohne Date-Header.
const glSchreibT={};
function glUhrAbgleich(e){
  if(srvUhrQuelle==='date')return;
  const k=(e.concept||'').replace(/_\d+$/,''),t=glSchreibT[k];
  if(!t||glIds[k]!==e.id||!e.timemodified||Date.now()-t>60000)return;
  srvOffset=e.timemodified*1000-t;
  if(srvUhrQuelle!=='eintrag')clog('Uhr am eigenen Eintrag abgeglichen:',Math.round(srvOffset/1000),'s');
  srvUhrQuelle='eintrag';
}
// Begriff ohne Fach-Buchstaben, wenn er zur Arena gehört (WA2_…), sonst ''.
function glKern(c){
  c=c||'';
  if(c.indexOf(MB)===0)return c;
  if(c.length>2&&c.charAt(1)==='_'&&c.indexOf(MB,2)===2)return c.slice(2);
  return '';
}
function mbDecode(txt){
  let d=txt||'';const i=d.indexOf('WADATA:');if(i<0)return null;
  d=d.slice(i+7).split('<')[0].replace(/\s/g,'');
  try{return JSON.parse(b64dec(d));}catch(e){return null;}
}
// ── v12.0 Bereichs-API: Der Glossar-Kanal trägt jetzt RÄUME (5-stelliger Code),
// die LOBBY und TURNIER-Bereiche — alle über dasselbe Muster WA2_<bereich>_<slot>_<ts>.
// EIN Lese-Call liefert ALLE Bereichs-Einträge → Map slot → payload (neuester).
// v10.6: paginiert (über 200 Einträgen fiel der eigene Raum sonst aus dem Fenster).
const GL_MAX=5000;   // v13.8 (Codex A8): Lesebudget — die alte 1000er-Decke machte Einträge dahinter unsichtbar
async function glRead(bereich){
  let all=[];
  const letter=glBuchstabe(bereich)||'ALL';             // v16.61 Z59: nur das eigene Fach
  for(let from=0;from<GL_MAX;from+=200){
    const r=await wsCall('mod_glossary_get_entries_by_letter',{id:glFuer(bereich),letter,from,limit:200});
    const es=(r&&r.entries)||[];
    all=all.concat(es);
    if(es.length<200||(r&&r.count&&all.length>=r.count))break;
  }
  for(const e of all)glUhrAbgleich(e);
  if(letter==='ALL')glZaehlung(all);                     // der Füllstand zählt nur volle Lesungen
  else if(typeof glFachGelesen==='function')glFachGelesen(letter,all);                       // glossar.js: Fachgröße, filtert der Server?
  if(all.length>=GL_MAX)clog('⚠ Glossar über Lesebudget ('+GL_MAX+') — Sweep/Aufräumen nötig, Einträge dahinter sind UNSICHTBAR');
  const out={};
  const prefix=glPraefix(bereich);
  const es=all.filter(e=>(e.concept||'').indexOf(prefix)===0)
    .sort((a,b)=>a.id-b.id);                     // aufsteigend → letzter gewinnt pro Slot
  for(const e of es){
    const slot=(e.concept||'').slice(prefix.length).replace(/_\d+$/,'');
    const v=mbDecode(e.definition);
    if(v){
      v._id=e.id;                                  // v10.7: Server-ID = Frische-Autorität (Geister-Sperre)
      v._uid=e.userid;                             // v12.0: ECHTER Autor (server-autoritativ) — Identitäts-Eisengesetz
      v._ts=(e.timemodified||e.timecreated||0)*1000;   // v13.5 (Codex A9): SERVER-Schreibzeit in ms — Fristen-Autorität
      if(e.approved===false)v._ap=false;           // v10.7: Freigabe-Pflicht sichtbar machen
      if(slot==='anker'&&out[slot])continue;         // v13.4: ÄLTESTER gewinnt (Raum-Anker) — Kaper-Sperre
      out[slot]=v;
    }
  }
  return out;
}
function glReadRoom(code){return glRead(code||roomCode);}   // Bestands-Wrapper (Raum-Pfade)
// v12.0 Identitäts-Eisengesetz: Das Glossar kennt keine Schreibrechte pro Eintrag —
// jeder könnte res_…_<fremde-uid> schreiben. Personengebundene Slots (…_<uid>) sind
// nur gültig, wenn der SERVER-Autor (e.userid) der behaupteten uid entspricht.
function glOwned(map,slotPrefix){
  const out={};
  for(const slot in map){
    if(slot.indexOf(slotPrefix)!==0)continue;
    const uid=parseInt(slot.slice(slotPrefix.length),10);
    if(uid&&map[slot]._uid===uid)out[slot]=map[slot];
    else if(uid)clog('Identitäts-Verstoß verworfen:',slot,'Autor',map[slot]._uid);
  }
  return out;
}
async function glPut(bereich,slot,obj,alteForm){
  // v16.61 Z59: mit Fach-Buchstaben · alteForm → WA2_<bereich>_… (Brücke für Geräte vor v16.61, eigene Löschkette)
  const prefix=(alteForm?MB+bereich+'_':glPraefix(bereich))+slot;
  const concept=prefix+'_'+now();
  const def='WADATA:'+b64enc(JSON.stringify(obj));
  const t0=Date.now();
  const a=await wsCall('mod_glossary_add_entry',
    {glossaryid:glFuer(bereich),concept:concept,definition:def,definitionformat:1});
  const eid=a&&a.entryid;
  const old=glIds[prefix];if(eid){glIds[prefix]=eid;glSchreibT[prefix]=t0;}
  if(old&&old!==eid){try{await wsCall('mod_glossary_delete_entry',{entryid:old});}catch(e){}}
  return eid;
}
function glWrite(slot,obj){return glPut(roomCode,slot,obj);}   // Bestands-Wrapper
// v12.4: bereichsfähig — cleanupRoom räumt via glSweepMine gezielt nur die Slots
// des verlassenen Raums, nicht alle eigenen (Browser-Beweis 2026-07-13).
// nurBereich gesetzt → nur dessen Slots · ohne Arg → alles AUSSER KEEP-Bereichen.
async function glSweepMine(nurBereich){
  const pf=nurBereich?MB+nurBereich+'_':null;
  for(const k in glIds){
    if(!glIds[k])continue;
    const kk=glKern(k);                                    // v16.61: Schlüssel tragen den Fach-Buchstaben
    if(pf){if(kk.indexOf(pf)!==0)continue;}
    else if(GL_KEEP.some(p=>kk.indexOf(p)===0))continue;
    try{await wsCall('mod_glossary_delete_entry',{entryid:glIds[k]});}catch(e){}
    glIds[k]=null;
  }
}
// v12.0 KEEP-Bereiche: Langzeit-Daten sind vom 10-min-Sweep AUSGENOMMEN.
// v15.0: TUR-Sonderfristen entfernt (Turnier-Layer ausgebaut) — Alt-TUR-Einträge
// in Bestands-Glossaren fallen jetzt wie alles Verwaiste über die 10-min-Frist.
const GL_KEEP=[MB+'DATA'];
async function glSweepStale(excludeRoom){
  // v2.5-Lehre: Lehrer KÖNNEN fremde Einträge löschen — blindes Wegwischen
  // zerstörte laufende Räume anderer Klassen. v12.0-Lehre (TermWarriors v0.5.1):
  // Auch EIGENE frische Einträge sind tabu — die Lobby schreibt laufend eigene
  // Slots. Es fällt NUR Verwaistes (10 min · DATA nie, egal von wem).
  // v16.63: beim Raumöffnen das Glossar des Raums (bei mehreren Arena-Glossaren nicht das der Lobby)
  const gid=excludeRoom?glFuer(excludeRoom):glId;
  if(!gid)return 0;
  const STALE_S=600;
  // v13.5 (Codex A8): volle Pagination — das 200er-Fenster übersah alte Leichen,
  // sobald das Glossar wuchs, und genau die sollten ja fallen. v13.8: Budget GL_MAX.
  let all=[];
  for(let from=0;from<GL_MAX;from+=200){
    const r=await wsCall('mod_glossary_get_entries_by_letter',{id:gid,letter:'ALL',from,limit:200});
    const es=(r&&r.entries)||[];
    all=all.concat(es);
    if(es.length<200||(r&&r.count&&all.length>=r.count))break;
  }
  if(gid===glId)glZaehlung(all);                      // der Füllstand gilt dem Lobby-Glossar
  let n=0;let nowS=Math.floor(srvNow()/1000);          // v13.5 (Codex A9): Serverzeit, nicht Geräteuhr
  // v16.63: Uhr noch nicht abgeglichen (PWA ohne Date-Header, noch kein eigener Eintrag): „jetzt“ ist höchstens der
  // jüngste Eintrag im Glossar. Der liegt nie nach der Serverzeit, also hält eine vorgehende Geräteuhr nichts Frisches
  // für verwaist. Im leeren oder stillen Glossar fällt dann eben weniger.
  if(!srvUhrQuelle)nowS=Math.min(nowS,all.reduce((m,e)=>Math.max(m,e.timemodified||e.timecreated||0),0));
  // v16.0: Schülerkonten dürfen nur EIGENE Einträge löschen. Früher feuerte jedes
  // Gerät für jede fremde Leiche einen (scheiternden) Lösch-Aufruf — bei einem nie
  // aufgeräumten Glossar Hunderte Aufrufe neben dem Raumaufbau. Jetzt: Scheitert
  // der erste fremde Löschversuch, bleiben fremde Einträge für diesen Lauf liegen
  // (die räumt ein Lehrerkonto: ⚙ → Glossar aufräumen).
  let fremdDarf=true;
  for(const e of all){
    const c=glKern(e.concept);                         // v16.61: alte Form und Fächer
    if(!c)continue;
    if(c.indexOf(MB+'DATA')===0)continue;              // Langzeit-Daten: nie
    if(excludeRoom&&c.indexOf(MB+excludeRoom+'_')===0)continue;
    const ts=e.timemodified||e.timecreated||0;
    const stale=ts>0&&ts<nowS-STALE_S;
    if(!stale)continue;                                // NUR Verwaistes — nie Frisches
    const fremd=myUserId&&e.userid!==myUserId;
    if(fremd&&!fremdDarf)continue;
    try{await wsCall('mod_glossary_delete_entry',{entryid:e.id});n++;}
    catch(x){if(fremd){fremdDarf=false;clog('Sweep: fremde Einträge nicht löschbar — übersprungen');}}
  }
  if(n)clog('Sweep:',n);
  // v16.58 (Nebenbefund Zero 16.12.: „Füllstand 8, davon 7 älter“): die Zählung lief VOR dem Löschen — danach abziehen
  if(glStand&&n&&gid===glId){glStand.gesamt-=n;glStand.arena-=n;glStand.alt=Math.max(0,glStand.alt-n);glStand.geraeumt=n;}
  return n;
}
// Alter eines Glossar-Werts in ms — Server-Schreibzeit bevorzugt, Client-t als Notnagel.
function glAge(v){return v&&v._ts?Math.max(0,srvNow()-v._ts):(v&&v.t?Math.max(0,now()-v.t):1e12);}
// v16.61 Z59 (Codex Punkt 1): Kurs der Seite, in der die Arena läuft. Im Moodle-SCORM-Spieler ist der Rahmen
// gleicher Herkunft und trägt M.cfg.courseId; in der PWA, der Moodle-App oder fremdem Rahmen gibt es keinen → 0.
function glKursAusRahmen(){
  try{
    let w=window;
    for(let i=0;i<5&&w;i++){
      const M=w.M,c=M&&M.cfg&&(M.cfg.courseId||M.cfg.courseid);
      if(c)return +c;
      if(w===w.parent)break;w=w.parent;
    }
  }catch(e){}                                           // fremde Herkunft: kein Zugriff
  return 0;
}
// v16.63 Schulweg: Nach dem Login kennt die Arena die Arena-Kurse des Kindes (glKurse). Kurs: Rahmen (SCORM) >
// gemerkte Wahl > genau ein Arena-Kurs > keiner (dann wählt das Kind in der Auswahl „In welchem Kurs spielt ihr?“).
// Ohne Arena-Kurs bleibt alles wie vor v16.63 (alle Glossare bzw. die des Rahmen-Kurses, Wahl gemerkt).
function loadGlossaries(){
  glLaden=(async()=>{
    try{
      const courses=await wsCall('core_enrol_get_users_courses',{userid:myUserId});
      const cids=(courses||[]).map(c=>c.id);const cp={};cids.forEach((id,i)=>cp['courseids['+i+']']=id);
      const kname={};(courses||[]).forEach(c=>{kname[c.id]=c.shortname||c.fullname||('Kurs '+c.id);});
      const g=await wsCall('mod_glossary_get_glossaries_by_courses',cp);
      glAlle=((g&&g.glossaries)||[]).map(x=>({id:x.id,name:x.name,kurs:x.course,kursName:kname[x.course]||''}));
    }catch(e){glAlle=[];clog('gloss err',e.message||e);}
    const k={};
    glAlle.filter(x=>/arena/i.test(x.name||'')).forEach(x=>{
      (k[x.kurs]=k[x.kurs]||{id:x.kurs,name:x.kursName||('Kurs '+x.kurs),arena:[]}).arena.push({id:x.id,name:x.name});});
    glKurse=Object.values(k).sort((a,b)=>a.id-b.id);
    glKurse.forEach(x=>x.arena.sort((a,b)=>a.id-b.id));
    const rahmen=glKursAusRahmen(),gemerkt=+loadCfg().glKurs||0;
    glKursAnwenden(rahmen||(gemerkt&&glKurse.some(x=>x.id===gemerkt)?gemerkt:(glKurse.length===1?glKurse[0].id:0)));
  })();
  return glLaden;
}
// Setzt Kurs, Glossarliste und glId (Lobby-Glossar). Speichert nichts.
function glKursAnwenden(kurs){
  glKurs=kurs||0;
  const ak=glKurse.find(x=>x.id===glKurs);
  glArena=ak?ak.arena.map(x=>x.id):[];
  let gl;
  if(ak)gl=glArena.map(id=>glAlle.find(x=>x.id===id));
  else if(glKurs){gl=glAlle.filter(x=>x.kurs===glKurs);if(!gl.length)gl=glAlle;}   // Kurs ohne Arena-Glossar: dessen Glossare wie bisher
  else gl=glKurse.length?[]:glAlle;                     // mehrere Arena-Kurse, keiner gewählt → erst wählen
  glList=gl;
  if(glArena.length)glId=glArena[0];                    // Lobby fest im ersten
  else{const saved=loadCfg().glId;glId=(saved&&gl.some(x=>x.id===saved))?saved:(gl.length?gl[0].id:0);}
  if(glKurs)clog('Glossare: Kurs',glKurs,'·',gl.length,glArena.length?'Arena-Glossare':'zur Wahl');
  syncServerUI();
  if(myUserId&&cfg&&cfg.token)glLehrerPruefen().catch(()=>{});
}
function glKursWahlNoetig(){return !glKurs&&glKurse.length>1;}
// v16.63 Z64 (Zero: „Ja“, Leih-iPads): Läuft die Freigabe der PWA-Sperre ab, gilt die Logineo-Anmeldung nicht mehr,
// damit das nächste Kind nicht als das vorige angemeldet ist. Wie „Abmelden“ (events.js), ohne Knopf: Lobby aus,
// eigene Einträge weg (höchstens 5 s), Token und Kurswahl verwerfen; Adresse, Benutzername, Solo-Tafel und Schule
// bleiben. Ruft sperre.js, nie mitten in einem Raum. → true, wenn eine Anmeldung da war.
async function glTokenVerwerfen(){
  const s=loadCfg();
  if(!s.token&&!(cfg&&cfg.token))return false;
  try{stopLobbyAll();}catch(e){}
  if(cfg&&cfg.token){try{await Promise.race([glSweepMine(),new Promise(f=>setTimeout(f,5000))]);}catch(e){}}
  cfg={};
  const neu={base:s.base,user:s.user,solo:s.solo};if(s.schule)neu.schule=s.schule;
  saveCfg(neu);
  myUserId=null;glId=0;glKurs=0;glKurse=[];glArena=[];glList=[];glLehrer=false;glLehrerKurs=0;
  try{
    const a=document.querySelector('.screen.active');
    if(a&&a.id==='s-home'){setStatus('login-status','Die Freigabe ist abgelaufen. Melde dich wieder an.','info');show('login');}
  }catch(e){}
  clog('Freigabe abgelaufen: Logineo-Anmeldung verworfen');
  return true;
}
// v16.63 Lobby zuerst: Lehrkraft im Kurs? Moodle-Mobile-Dienst core_course_get_user_administration_options: „update“
// (Kurs bearbeiten) haben Lehrkräfte mit Bearbeitungsrecht, Kinder nicht. Ein Aufruf je Kurswahl; Fehler → kein Lehrer.
// Die Lehrkraft sieht damit in der Lobby auch laufende, volle und private Räume des Kurses (nur Anzeige).
let glLehrer=false,glLehrerKurs=0;
async function glLehrerPruefen(){
  const k=glKursAktuell();
  if(k===glLehrerKurs)return glLehrer;
  glLehrer=false;glLehrerKurs=k;
  if(!k||!myUserId)return false;
  try{
    const r=await wsCall('core_course_get_user_administration_options',{'courseids[0]':k});
    const c=((r&&r.courses)||[]).find(x=>+x.id===k);
    glLehrer=!!(c&&(c.options||[]).some(o=>o&&o.name==='update'&&o.available));
    if(glLehrer)clog('Lehrkraft im Kurs',k,'– Lobby zeigt alle Räume');
  }catch(e){clog('Rolle unbekannt:',e.message||e);}
  return glLehrer;
}
function glKursAktuell(){
  if(glKurs)return glKurs;
  const g=glList.find(x=>x.id===glId);return g?g.kurs:0;
}
// Für QR/Link mit Kurs-ID: true = Kind ist im Kurs und der Kurs hat ein Glossar (dann gewählt und gemerkt).
// false = nicht angemeldet, nicht im Kurs, Kurs ohne Glossar oder im SCORM ein anderer Kurs als der Rahmen.
async function glKursSetzen(id){
  id=parseInt(id,10)||0;
  if(glLaden){try{await glLaden;}catch(e){}}
  if(!id||!myUserId||!(cfg&&cfg.token))return false;
  const rahmen=glKursAusRahmen();
  if(rahmen)return id===rahmen&&!!glId;                 // SCORM: der Kurs aus dem Rahmen gilt fest (und braucht ein Glossar)
  if(!glAlle.some(x=>x.kurs===id))return false;
  if(id!==glKurs){
    if(roomCode&&!glRaumFest[roomCode])glRaumFest[roomCode]=glFuer(roomCode);   // ein laufender Raum bleibt, wo er ist
    glKursAnwenden(id);
  }
  saveCfg({...loadCfg(),glKurs:id});
  return true;
}
// Server-Auswahl an ZWEI Stellen (Startseite + Einstellungen) — immer synchron.
// v16.63: Gibt es Arena-Kurse (und keinen Rahmen), wählt das Kind den Kurs, nicht das Glossar (Werte „k<id>“).
function syncServerUI(){
  const kursWahl=glKurse.length&&!glKursAusRahmen();
  let opts,mehr;
  if(kursWahl){
    opts=(glKurs?'':'<option value="" selected>In welchem Kurs spielt ihr?</option>')
      +glKurse.map(x=>'<option value="k'+x.id+'"'+(x.id===glKurs?' selected':'')+'>'+esc(x.name)+'</option>').join('');
    mehr=glKurse.length>1;
  }else{
    const mehrKurse=new Set(glList.map(x=>x.kurs)).size>1;   // v16.61: dann den Kurs dazuschreiben
    opts=glList.length
      ?glList.map(x=>'<option value="'+x.id+'"'+(x.id===glId?' selected':'')+'>'+esc(x.name)
        +(mehrKurse&&x.kursName?' ('+esc(x.kursName)+')':'')+'</option>').join('')
      :'<option value="">Kein Server gefunden — Glossar im Kurs anlegen!</option>';
    mehr=glList.length>1;
  }
  ['home-glossary','set-glossary'].forEach(id=>{const el=$(id);if(el)el.innerHTML=opts;});
  const h=$('home-glossary');
  if(h)h.disabled=!mehr;                               // nur 1 Server/Kurs → nichts zu wählen
  const hint=$('server-hint');
  if(hint)hint.style.display=mehr?'block':'none';
}
function onServerPick(v){
  v=String(v||'');
  if(v.charAt(0)==='k'){glKursSetzen(v.slice(1));return;}
  if(!v&&glKurse.length&&!glKursAusRahmen())return;    // Platzhalter „In welchem Kurs …“
  glId=parseInt(v)||0;
  saveCfg({...loadCfg(),glId});
  syncServerUI();
}
// Joiner-Auto-Suche: Raum zuerst im festen Raum-Glossar, dann in den übrigen
function glName(){const g=glList.find(x=>x.id===glId);return g?g.name:('#'+glId);}
// v16.61 Z59: mitAlt → findet der Fach-Buchstabe nichts, auch die alte Form lesen (Raum eines älteren Geräts,
// ein Aufruf mehr je Glossar). Gefunden in alter Form → dieser Raum bleibt für Lesen und Schreiben in alter Form.
// v16.63: Fundort merkt glRaumFest (glId bleibt das Lobby-Glossar). So finden sich auch Geräte mit verschiedenem
// Glossar-Stand (Lehrkraft legte währenddessen eins an) und ältere Geräte.
async function glFindRoom(mitAlt){
  delete glRaumFest[roomCode];
  const fest=glFuer(roomCode);
  const order=[...new Set([fest,glId,...glList.map(g=>g&&g.id)])].filter(Boolean);
  const echt=m=>m&&m.room&&m.room.room===roomCode;
  for(const gid of order){
    glRaumFest[roomCode]=gid;
    let m=await glReadRoom().catch(()=>null);
    // v10.7: nur ein ECHTER Raum zählt (room-Anker mit passendem Code) —
    // liegengebliebene sig_/st_-Leichen unter gleichem Code führten Joiner
    // sonst ins falsche Glossar (Host und Spieler sahen sich nie).
    if(!echt(m)&&mitAlt&&glBuchstabe(roomCode)){
      glAltForm.add(roomCode);
      m=await glReadRoom().catch(()=>null);
      // Brücke eines neuen Hosts (Anker mit v) ist kein alter Raum: dann weiter nach der neuen Form suchen
      if(echt(m)&&m.room.v){clog('Raum',roomCode,'nur als Brücke gefunden, neuer Host');m=null;}
      if(echt(m))clog('Raum',roomCode,'in alter Form (älteres Gerät)');
      else glAltForm.delete(roomCode);
    }
    if(echt(m)){if(gid!==fest)clog('Raum in Glossar #'+gid);return m;}
  }
  delete glRaumFest[roomCode];
  return null;
}

