// ── Utils ────────────────────────────────────────────────────
const now=()=>Date.now();
const $=id=>document.getElementById(id);
const b64enc=s=>btoa(unescape(encodeURIComponent(s)));
const b64dec=s=>decodeURIComponent(escape(atob(s)));
const _log=[];
function clog(){const a=[].slice.call(arguments);console.log('[WA2]',...a);
  if(DEBUG){try{_log.push(a.map(x=>(x&&typeof x==='object')?JSON.stringify(x):String(x)).join(' '));
    while(_log.length>10)_log.shift();$('dbglog').textContent=_log.join('\n');}catch(e){}}}
function show(id){document.querySelectorAll('.screen').forEach(s=>s.classList.remove('active'));
  $('s-'+id).classList.add('active');}
function setStatus(el,msg,cls){const e=$(el);if(!e)return;
  e.className='status '+(cls||'info');
  e.innerHTML=(cls==='info'?'<span class="dot"></span> ':'')+msg;}
let toastT=null;
function toast(msg,ms){const t=$('toast');t.textContent=msg;t.style.display='block';
  clearTimeout(toastT);toastT=setTimeout(()=>t.style.display='none',ms||3200);}
// v16.54 Versionsabgleich (Zero 16.12.): Gast und Gastgeber tragen APP_VERSION in jeder Meldung.
// Fremde Angaben gelten nur in der Form „arena-v16.54“ (sie landen auch in innerHTML), sonst als ältere Fassung.
function verKurz(v){return (typeof v==='string'&&/^arena-v\d+(\.\d+)*$/.test(v))?v.slice(6):'';}
function verHinweis(wer,fremd){
  const f=verKurz(fremd);
  return '⚠ '+wer+' '+(f?'die Fassung '+f:'eine ältere Fassung')+', du hast '+verKurz(APP_VERSION)+
    '. Bitte die Arena auf dem älteren Gerät neu laden oder aktualisieren, sonst klappen manche Spiele nicht.';
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
// v10.6: Fremd-Strings (Spielernamen anderer Geräte) NIE roh in innerHTML —
// der Moodle-Token liegt im localStorage, ein Script-Name wäre XSS bis zum Token.
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeName=s=>String(s==null?'':s).slice(0,14);

