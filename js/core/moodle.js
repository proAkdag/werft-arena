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
function wsCall(fn,params){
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
        if(d){const p=Date.parse(d);if(p)srvOffset=p-Date.now();}}catch(e){}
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
    const r=await wsCall('mod_glossary_get_entries_by_letter',{id:glId,letter,from,limit:200});
    const es=(r&&r.entries)||[];
    all=all.concat(es);
    if(es.length<200||(r&&r.count&&all.length>=r.count))break;
  }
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
  const a=await wsCall('mod_glossary_add_entry',
    {glossaryid:glId,concept:concept,definition:def,definitionformat:1});
  const eid=a&&a.entryid;
  const old=glIds[prefix];if(eid)glIds[prefix]=eid;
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
  if(!glId)return 0;
  const STALE_S=600;
  // v13.5 (Codex A8): volle Pagination — das 200er-Fenster übersah alte Leichen,
  // sobald das Glossar wuchs, und genau die sollten ja fallen. v13.8: Budget GL_MAX.
  let all=[];
  for(let from=0;from<GL_MAX;from+=200){
    const r=await wsCall('mod_glossary_get_entries_by_letter',{id:glId,letter:'ALL',from,limit:200});
    const es=(r&&r.entries)||[];
    all=all.concat(es);
    if(es.length<200||(r&&r.count&&all.length>=r.count))break;
  }
  glZaehlung(all);
  let n=0;const nowS=Math.floor(srvNow()/1000);        // v13.5 (Codex A9): Serverzeit, nicht Geräteuhr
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
  if(glStand&&n){glStand.gesamt-=n;glStand.arena-=n;glStand.alt=Math.max(0,glStand.alt-n);glStand.geraeumt=n;}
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
async function loadGlossaries(){
  try{
    const courses=await wsCall('core_enrol_get_users_courses',{userid:myUserId});
    const cids=(courses||[]).map(c=>c.id);const cp={};cids.forEach((id,i)=>cp['courseids['+i+']']=id);
    const kname={};(courses||[]).forEach(c=>{kname[c.id]=c.shortname||c.fullname||('Kurs '+c.id);});
    const g=await wsCall('mod_glossary_get_glossaries_by_courses',cp);
    let gl=((g&&g.glossaries)||[]).map(x=>({id:x.id,name:x.name,kurs:x.course,kursName:kname[x.course]||''}));
    // v16.61 Z59: nur der eigene Kurs, wenn die Seite ihn kennt (sonst alle Kurse, mit Kursnamen in der Auswahl) ·
    // darin nur Glossare mit „Arena“ im Namen, sobald es eins gibt (sonst alle wie bisher)
    // Die Arena-Kennung zählt nur im erkannten Kurs: ohne Kurs würde ein „Arena“-Glossar eines anderen Kurses das
    // Klassen-Glossar verdrängen, und die gespeicherte Wahl spränge still um.
    const kurs=glKursAusRahmen();
    let arena=[];
    if(kurs){
      const nur=gl.filter(x=>x.kurs===kurs);
      if(nur.length){gl=nur;arena=gl.filter(x=>/arena/i.test(x.name||''));if(arena.length)gl=arena;}
    }
    glList=gl;
    if(kurs)clog('Glossare: Kurs',kurs,'·',gl.length,'zur Wahl',arena.length?'(mit Arena-Kennung)':'');
  }catch(e){glList=[];clog('gloss err',e.message||e);}
  const saved=loadCfg().glId;
  glId=(saved&&glList.some(x=>x.id===saved))?saved:(glList.length?glList[0].id:0);
  syncServerUI();
}
// Server-Auswahl an ZWEI Stellen (Startseite + Einstellungen) — immer synchron
function syncServerUI(){
  const mehrKurse=new Set(glList.map(x=>x.kurs)).size>1;   // v16.61: dann den Kurs dazuschreiben
  const opts=glList.length
    ?glList.map(x=>'<option value="'+x.id+'"'+(x.id===glId?' selected':'')+'>'+esc(x.name)
      +(mehrKurse&&x.kursName?' ('+esc(x.kursName)+')':'')+'</option>').join('')
    :'<option value="">Kein Server gefunden — Glossar im Kurs anlegen!</option>';
  ['home-glossary','set-glossary'].forEach(id=>{const el=$(id);if(el)el.innerHTML=opts;});
  const h=$('home-glossary');
  if(h)h.disabled=glList.length<=1;                    // nur 1 Server → nichts zu wählen
  const hint=$('server-hint');
  if(hint)hint.style.display=glList.length>1?'block':'none';
}
function onServerPick(v){
  glId=parseInt(v)||0;
  saveCfg({...loadCfg(),glId});
  syncServerUI();
}
// Joiner-Auto-Suche: Raum in allen Glossaren finden
function glName(){const g=glList.find(x=>x.id===glId);return g?g.name:('#'+glId);}
// v16.61 Z59: mitAlt → findet der Fach-Buchstabe nichts, auch die alte Form lesen (Raum eines älteren Geräts,
// ein Aufruf mehr je Glossar). Gefunden in alter Form → dieser Raum bleibt für Lesen und Schreiben in alter Form.
async function glFindRoom(mitAlt){
  const order=[glId,...glList.map(g=>g.id).filter(id=>id&&id!==glId)].filter(Boolean);
  const echt=m=>m&&m.room&&m.room.room===roomCode;
  for(const gid of order){
    const old=glId;glId=gid;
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
    if(echt(m)){if(gid!==old)clog('Raum in Glossar #'+gid);return m;}
    glId=old;
  }
  return null;
}

