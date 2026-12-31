// ── Utils ────────────────────────────────────────────────────
const now=()=>Date.now();
const $=id=>document.getElementById(id);
const b64enc=s=>btoa(unescape(encodeURIComponent(s)));
const b64dec=s=>decodeURIComponent(escape(atob(s)));
const _log=[];
function clog(){const a=[].slice.call(arguments);console.log('[WA2]',...a);
  if(DEBUG){try{_log.push(a.map(x=>(x&&typeof x==='object')?JSON.stringify(x):String(x)).join(' '));
    while(_log.length>10)_log.shift();$('dbglog').textContent=_log.join('\n');}catch(e){}}}
function show(id){if(typeof wegMerken==='function')wegMerken(id);document.querySelectorAll('.screen').forEach(s=>s.classList.remove('active'));
  $('s-'+id).classList.add('active');}
function setStatus(el,msg,cls){const e=$(el);if(!e)return;
  e.className='status '+(cls||'info');
  // v16.60 (Gewerk symbole, Liste U1): bekanntes Emoji-Präfix → Symbol; Text bleibt wie bisher (Namen dort schon esc())
  const p=typeof Sym!=='undefined'?Sym.praefix(msg):[null,msg];
  e.innerHTML=(cls==='info'?'<span class="dot"></span> ':'')+(p[0]?Sym.html(p[0])+p[1]:msg);}
let toastT=null;
function toast(msg,ms){
  if(msg==null||msg===''){clog('toast ohne Text, nichts gezeigt',(new Error().stack||'').split('\n')[2]||'');return;}   // v16.63: nie „undefined“ zeigen; Aufrufer steht im Log
  const t=$('toast');if(typeof Sym!=='undefined')Sym.text(t,msg);else t.textContent=msg;if(typeof botMini==='function')botMini(t);t.style.display='block';   // v16.60: Präfix → Symbol, Rest Textknoten
  clearTimeout(toastT);toastT=setTimeout(()=>t.style.display='none',ms||3200);}
// v16.54 Versionsabgleich (Zero 16.12.): Gast und Gastgeber tragen APP_VERSION in jeder Meldung.
// Fremde Angaben gelten nur in der Form „arena-v16.54“ (sie landen auch in innerHTML), sonst als ältere Fassung.
function verKurz(v){return (typeof v==='string'&&/^arena-v\d+(\.\d+)*$/.test(v))?v.slice(6):'';}
function verHinweis(wer,fremd){
  const f=verKurz(fremd);
  return '⚠ '+wer+' '+(f?'die Fassung '+f:'eine ältere Fassung')+', du hast '+verKurz(APP_VERSION)+
    '. Bitte die Arena auf dem älteren Gerät neu laden oder aktualisieren, sonst klappen manche Spiele nicht.';
}
// v16.73 Paketformat der Kristallwacht (Zero 17.12.: „Hinweiskarte“, keine Sperre). Die Kennzahl reist als `kf`
// neben `v` (up, st_o_, Schnappschuss, Raum-Anker). Ältere Fassungen schicken sie nicht; dann entscheidet die
// Fassung: neues Format tragen genau v16.69 und v16.72, altes alle übrigen davor, auch v16.70 und v16.71
// (Folgefassungen der alten Stände). Darum kein Zahlenvergleich „kleiner als 16.69“. Fremdwert nur als kleine Ganzzahl.
// Format 3 (v16.89, Stufe 4.1): eigene Stärken statt Kraftquelle und Antrieb. Ein älteres Gerät zeigt im Laden noch die
// alten Kacheln, die der Gastgeber nicht mehr kennt, und keine Stärken.
// Format 4 (v16.90, Stufe 4.2): in der Belagerung kauft man am Kristall, auch in der Welle; den Laden der Pause gibt es dort
// nicht mehr. Ein älteres Gerät kauft in der Pause und weit weg, der Gastgeber lehnt still ab.
// Format 5 (v16.91, Stufe 4.3): Markt am Rand mit Rezepten, neue Sache Phönixschutz (Index am Ende von KP_ITEMS).
// Format 6 (v16.92, Stufe 4.4): neue Gegnerart Spucker (Index 10 der Packliste); ein älteres Gerät kennt sie nicht.
// Format 7 (v16.95, Stufe 5): Gegner-Packung auf 2-px-Raster mit zwölf Arten (Heiler); ältere Geräte lesen die Lage falsch.
// Format 9 (v16.102, Z122): feste Karte für vier; ein älteres Gerät rechnet Kassenpreis und Tore nach der Spielerzahl.
const KW_FORMAT=9;
function kwFormat(v,kf){
  const k=typeof kf==='number'?kf:NaN;
  if(Number.isInteger(k)&&k>0&&k<100)return k;
  const f=verKurz(v);
  return (f==='v16.69'||f==='v16.72')?2:1;   // verKurz liefert „v16.69“
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
// v10.6: Fremd-Strings (Spielernamen anderer Geräte) NIE roh in innerHTML —
// der Moodle-Token liegt im localStorage, ein Script-Name wäre XSS bis zum Token.
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeName=s=>String(s==null?'':s).slice(0,14);

