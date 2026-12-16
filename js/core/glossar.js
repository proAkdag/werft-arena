// ═══ GLOSSAR-MESSZEILE UND GLOSSAR-TEST (v16.61 · Z59, Zero 16.12.) ═══
// Messzeile in ⚙: was dieses Gerät ohnehin misst. Aufrufe der letzten Minute (lesen/schreiben), Median der
// Antwortzeit, Fehler, Antwortdaten, Einträge im eigenen Fach. Sie zählt nur die Aufrufe DIESES Geräts.
// Glossar-Test (Knopf): liest einmal ein Fach gegen das ganze Glossar (Größe, Zeit, filtert der Server nach dem
// Buchstaben?) und prüft, ob Suche (get_entries_by_search) und Bearbeiten (update_entry) im Webdienst erreichbar
// sind. update_entry wird dabei mit einer ungültigen Eintragsnummer gerufen und ändert nichts; als Schreibweg taugt
// es nicht, weil Moodle das Bearbeiten nach maxeditingtime (Standard 30 min) sperrt.
const glMessung=[];                                     // {t, fn, ms, ok, b}
function glMess(fn,ms,ok,b){
  const t=Date.now();glMessung.push({t,fn,ms:Math.round(ms),ok:!!ok,b:b||0});
  while(glMessung.length&&glMessung[0].t<t-120000)glMessung.shift();
}
let glFach=null;                                        // letzte Fach-Lesung (moodle.js glRead)
function glFachGelesen(letter,es){
  const fremd=es.filter(e=>String(e.concept||'').charAt(0).toUpperCase()!==letter).length;
  glFach={letter,n:es.length,fremd,t:Date.now()};
}
function glMessZeile(){
  const t=Date.now(),m=glMessung.filter(x=>x.t>=t-60000);
  if(!m.length)return 'Glossar: in der letzten Minute kein Aufruf von diesem Gerät';
  const ok=m.filter(x=>x.ok).map(x=>x.ms).sort((a,b)=>a-b),med=ok.length?ok[Math.floor(ok.length/2)]:0;
  const lesen=m.filter(x=>/get_entries/.test(x.fn)).length,schreiben=m.filter(x=>/add_entry|delete_entry/.test(x.fn)).length;
  const kb=Math.round(m.reduce((a,x)=>a+x.b,0)/1024);
  let s='Letzte Minute: '+m.length+' Aufrufe ('+lesen+' lesen, '+schreiben+' schreiben), Median '+med+' ms, Fehler '+(m.length-ok.length)+', '+kb+' KB';
  if(glFach)s+='\nEigenes Fach '+glFach.letter+': '+glFach.n+' Einträge'+(glFach.fremd?', der Server filtert nicht ('+glFach.fremd+' fremde dabei)':'');
  if(typeof glStand!=='undefined'&&glStand)s+='\nGanzes Glossar: '+glStand.gesamt+' Einträge, '+glStand.arena+' von der Arena';
  return s;
}
// Rohaufruf ohne Ausnahme: liefert {j, b, ms} oder {fehler:{code, text}, ms}. Zählt in der Messzeile mit.
async function glRoh(fn,params){
  const t0=Date.now();
  const parts=['wstoken='+encodeURIComponent(cfg.token),'wsfunction='+encodeURIComponent(fn),'moodlewsrestformat=json'];
  Object.entries(params||{}).forEach(([k,v])=>parts.push(encodeURIComponent(k)+'='+encodeURIComponent(v)));
  const ac=('AbortController' in window)?new AbortController():null,to=ac?setTimeout(()=>ac.abort(),15000):null;
  try{
    const r=await fetch(cfg.base.replace(/\/+$/,'')+'/webservice/rest/server.php',{method:'POST',
      headers:{'Content-Type':'application/x-www-form-urlencoded'},body:parts.join('&'),signal:ac?ac.signal:undefined});
    const txt=typeof r.text==='function'?await r.text():JSON.stringify(await r.json());
    const j=JSON.parse(txt),ms=Date.now()-t0;
    glMess(fn,ms,!(j&&j.exception),txt.length);
    if(j&&j.exception)return {fehler:{code:j.errorcode||j.exception,text:j.message||''},ms};
    return {j,b:txt.length,ms};
  }catch(e){glMess(fn,Date.now()-t0,false,0);return {fehler:{code:'netz',text:(ac&&ac.signal.aborted)?'Zeitüberschreitung':String(e.message||e)},ms:Date.now()-t0};}
  finally{if(to)clearTimeout(to);}
}
async function glTestLies(letter,gid){
  let n=0,b=0,seiten=0,fremd=0,ms=0;
  for(let from=0;from<GL_MAX;from+=200){
    const r=await glRoh('mod_glossary_get_entries_by_letter',{id:gid||glId,letter,from,limit:200});
    ms+=r.ms;if(r.fehler)return {fehler:r.fehler,ms};
    const es=(r.j&&r.j.entries)||[];n+=es.length;b+=r.b;seiten++;
    if(letter!=='ALL')fremd+=es.filter(e=>String(e.concept||'').charAt(0).toUpperCase()!==letter).length;
    if(es.length<200||(r.j.count&&n>=r.j.count))break;
  }
  return {n,b,seiten,fremd,ms};
}
function glTestZeile(name,r){
  if(r.fehler)return name+': Fehler '+r.fehler.code+' nach '+r.ms+' ms';
  return name+': '+r.n+' Einträge, '+Math.round(r.b/1024)+' KB, '+r.seiten+' Seite(n), '+r.ms+' ms';
}
async function glossarTest(){
  if(!(cfg&&cfg.token&&glId))return 'Nicht angemeldet oder kein Glossar gewählt.';
  // v16.63 (T8): im Raum dessen Glossar (bei mehreren Arena-Glossaren nicht unbedingt das der Lobby)
  const gid=roomCode&&typeof glFuer==='function'?glFuer(roomCode):glId;
  const gn=(glList.find(x=>x&&x.id===gid)||{}).name||('#'+gid);
  const L=['Glossar-Test: '+gn+' (#'+gid+')'];
  const alle=await glTestLies('ALL',gid);L.push(glTestZeile('Ganzes Glossar',alle));
  const fach=roomCode&&glBuchstabe(roomCode)?glBuchstabe(roomCode):'L';   // im Raum dessen Fach, sonst die Lobby
  const f=await glTestLies(fach,gid);L.push(glTestZeile('Fach '+fach+(fach==='L'?' (Lobby)':' (dieser Raum)'),f));
  if(!alle.fehler&&!f.fehler){
    if(f.fremd)L.push('→ Der Server filtert NICHT nach dem Buchstaben: '+f.fremd+' fremde Einträge im Fach. Die Arena läuft trotzdem richtig, spart aber nichts.');
    else if(alle.n>f.n)L.push('→ Der Server filtert nach dem Buchstaben: das Fach liefert '+Math.round(100*f.b/Math.max(1,alle.b))+' % der Daten.');
    else L.push('→ Filter nicht beurteilbar: im Glossar liegt nur dieses Fach.');
  }
  const s=await glRoh('mod_glossary_get_entries_by_search',{id:gid,query:'WA2',fullsearch:0,from:0,limit:20});
  L.push('Suche (get_entries_by_search): '+(s.fehler?glTestFehler(s.fehler):'erreichbar, '+(((s.j&&s.j.entries)||[]).length)+' Treffer, '+s.ms+' ms'));
  // ungültige Eintragsnummer: ändert nichts, sagt aber, ob der Aufruf beim Glossar ankommt
  const u=await glRoh('mod_glossary_update_entry',{entryid:0,concept:'WA2_TEST',definition:'-',definitionformat:1});
  L.push('Bearbeiten (update_entry): '+(u.fehler?glTestFehler(u.fehler,true):'Antwort ohne Fehler (unerwartet)')+'. Kein Schreibweg (Sperre nach maxeditingtime).');
  return L.join('\n');
}
function glTestFehler(f,mitEintrag){
  const t=(f.code+' '+f.text).toLowerCase();
  if(t.indexOf('external_functions')>=0)return 'gibt es auf diesem Server nicht ('+f.code+')';
  if(/accessexception|servicenotavailable|webservice_access/.test(t))return 'im Webdienst nicht freigegeben ('+f.code+')';
  if(mitEintrag&&/glossary_entries|invalidrecord|entry/.test(t))return 'erreichbar (Eintrag 0 gibt es nicht, wie erwartet; '+f.code+')';
  return 'Antwort '+f.code+(f.text?': '+f.text.slice(0,80):'');
}
// ⚙: eigener Block unter „🩺 Verbindung“, per JS eingehängt (shell.html bleibt unberührt)
(function glossarEinhaengen(){
  if(typeof document==='undefined'||!document.getElementById)return;   // Test-Gerüste ohne DOM
  const netz=document.getElementById('set-netz');
  const feld=netz&&netz.parentNode;if(!feld||!feld.parentNode)return;
  const stil='margin:8px 0 0;max-height:190px;overflow:auto;white-space:pre-wrap;font:11px/1.4 ui-monospace,Menlo,monospace;'+
    'background:var(--bg);border:1px solid var(--border);border-radius:10px;padding:8px;color:var(--muted)';
  const d=document.createElement('div');d.className='field';d.style.margin='0';
  d.innerHTML='<label>📊 Glossar</label><pre id="set-glmess" style="'+stil+'"></pre>'+
    '<button class="btn btn-ghost" id="btn-gltest" type="button" style="width:auto;margin-top:8px">Glossar-Test</button>'+
    '<pre id="set-gltest" style="'+stil+';display:none"></pre>';
  feld.parentNode.insertBefore(d,feld.nextSibling);
  const zeigen=()=>{const set=document.getElementById('settings');
    if(set&&set.style.display!=='none'&&set.style.display!=='')document.getElementById('set-glmess').textContent=glMessZeile();};
  setInterval(zeigen,2000);
  const set=document.getElementById('settings');        // beim Öffnen sofort, nicht erst im nächsten Takt
  if(set&&typeof MutationObserver!=='undefined')new MutationObserver(zeigen).observe(set,{attributes:true,attributeFilter:['style']});
  document.getElementById('btn-gltest').onclick=async function(){
    const out=document.getElementById('set-gltest');this.disabled=true;out.style.display='block';out.textContent='Prüfe …';
    try{out.textContent=await glossarTest();}catch(e){out.textContent='Fehler: '+(e.message||e);}
    finally{this.disabled=false;zeigen();}
  };
})();
