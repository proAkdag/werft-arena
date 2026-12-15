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
function toast(msg){const t=$('toast');t.textContent=msg;t.style.display='block';
  clearTimeout(toastT);toastT=setTimeout(()=>t.style.display='none',3200);}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
// v10.6: Fremd-Strings (Spielernamen anderer Geräte) NIE roh in innerHTML —
// der Moodle-Token liegt im localStorage, ein Script-Name wäre XSS bis zum Token.
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeName=s=>String(s==null?'':s).slice(0,14);

