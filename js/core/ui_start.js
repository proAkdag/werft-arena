/* ═ ui.js · Teil 2 von 5 aus ui.js (Z109): Startbildschirm
   Nur verschoben, nicht geändert; Reihenfolge in build.py JS_ORDER. */
// ── v16.61 (Liste U8, Zero 16.12. „Startbildschirm auch angehen“) ────────────
// Weiterspielen: zuletzt gespielte Spiele und Abenteuer mit Fortschritt (gerätelokal), höchstens 4.
// Abzeichen: Spiele mit Leveln zeigen ihre Sterne. Raster: Spaltenzahl je Gruppe so, dass keine
// Kachel allein in der letzten Reihe steht (iPad/PC); am Handy nimmt eine übrige Kachel die ganze Breite.
const ZULETZT_KEY='arena_zuletzt';
function zuletztLesen(){try{const a=JSON.parse(localStorage.getItem(ZULETZT_KEY)||'[]');return Array.isArray(a)?a.filter(g=>GAMES[g]):[];}catch(e){return [];}}
function zuletztMerken(g){try{const a=zuletztLesen().filter(x=>x!==g);a.unshift(g);localStorage.setItem(ZULETZT_KEY,JSON.stringify(a.slice(0,6)));}catch(e){}}
function kampagneStand(g){
  if(typeof kampagneHat!=='function'||!kampagneHat(g)||typeof kampagneSterne!=='function')return null;
  // Level ohne Sterne (L.ohneSterne: freies Spiel, Belagerung, Probe) zählen weder im Zähler noch im Nenner (Prüfer v16.78 Befund 9)
  const Ls=GAMES[g].level;let s=0,n=0;try{Ls.forEach((L,i)=>{if(L&&L.ohneSterne)return;n++;s+=kampagneSterne(g,i);});}catch(e){return null;}
  return {sterne:s,max:n*3};
}
function menuSpalten(n){
  if(n<=4)return Math.max(1,n);
  for(const c of [4,3])if(n%c===0)return c;
  return n%4>=n%3?4:3;                                 // sonst die Reihe, die am vollsten endet
}
function menuOrdnen(){
  if(typeof document.querySelectorAll!=='function')return;
  const w=$('tiles-weiter'),wg=$('gcat-weiter');
  if(w&&wg&&w.style&&typeof w.querySelectorAll==='function'){
    w.textContent='';
    const orig=g=>document.querySelector('.gcat:not(#gcat-weiter) .tile[data-g="'+g+'"]');
    const offen=g=>{const t=orig(g);return t&&!t.classList.contains('locked');};
    const kpg=Object.keys(GAMES).filter(g=>{const k=kampagneStand(g);return soloMode&&k&&k.sterne>0;});
    const liste=[...new Set([...zuletztLesen(),...kpg])].filter(offen).slice(0,4);
    liste.forEach(g=>{const t=orig(g);const c=t.cloneNode(true);c.removeAttribute('style');c.classList.add('weiter');
      c.onclick=()=>t.click();c.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();t.click();}};
      c.tabIndex=0;c.setAttribute('role','button');w.appendChild(c);});
    wg.style.display=liste.length?'':'none';
  }
  document.querySelectorAll('.tile[data-g]').forEach(t=>{
    if(typeof t.querySelector!=='function')return;
    let b=t.querySelector('.abz');const k=soloMode?kampagneStand(t.dataset.g):null;
    if(!k){if(b)b.remove();return;}
    if(!b){b=document.createElement('span');b.className='abz';t.appendChild(b);}
    b.innerHTML=(typeof Sym!=='undefined'?Sym.html('stern'):'★')+k.sterne+' / '+k.max;
    b.setAttribute('aria-label',k.sterne+' von '+k.max+' Sternen');
  });
  document.querySelectorAll('.gcat .tiles').forEach(z=>{
    if(!z.style||typeof z.querySelectorAll!=='function')return;
    const sicht=[...z.querySelectorAll('.tile')].filter(t=>t.style.display!=='none'),n=sicht.length;
    z.style.setProperty('--sp',menuSpalten(n));
    sicht.forEach((t,i)=>t.classList.toggle('breit',n%2===1&&i===n-1));   // Handy: übrige Kachel über die ganze Breite
  });
}

// v13.7: Werkstatt-Numpad (Muster mathe_kompass P1) — die iPad-Tastatur bleibt
// zu (inputmode="none" am Feld), getippt wird hier; Hardware-Tastatur (Ziffern, Rücktaste, Enter)
// fängt seit v16.60 bindNumpad selbst ab (Liste S7).
function bindNumpad(padId,inputId,onOk){
  $(padId).addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    const i=$(inputId),d=b.dataset.d;
    if(!i||i.disabled)return;                          // v16.47 (Betatest A7): gesperrtes Feld nimmt auch über das Pad nichts an (vor „Bereit“/Countdown)
    if(d!==undefined){if(i.value.replace(/\D/g,'').length<4)i.value+=d;}
    else if(b.dataset.act==='back')i.value=i.value.slice(0,-1);
    else if(b.dataset.act==='ok')onOk();
  });
  // v16.60 (Liste S7, Antigravity A15): Hardware-Tastatur am PC/iPad-Tastatur: Ziffern, Rücktaste, Enter.
  // Nur wenn dieses Pad sichtbar ist und kein anderes Textfeld den Fokus hat.
  document.addEventListener('keydown',e=>{
    const p=$(padId),i=$(inputId);
    if(!p||!i||i.disabled||e.ctrlKey||e.metaKey||e.altKey||!p.offsetParent)return;
    const t=e.target;if(t&&t!==i&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA'||t.isContentEditable))return;
    if(t===i&&e.key!=='Enter')return;                    // Fokus im Feld: Ziffern tippt der Browser selbst
    if(/^[0-9]$/.test(e.key)){if(i.value.replace(/\D/g,'').length<4)i.value+=e.key;e.preventDefault();}
    else if(e.key==='Backspace'){i.value=i.value.slice(0,-1);e.preventDefault();}
    else if(e.key==='Enter'){onOk();e.preventDefault();}
  });
}

