/* ═ ui.js · Teil 5 von 5 aus ui.js (Z109): Ansagen, Beschriftungen, Brettspiele per Tastatur
   Nur verschoben, nicht geändert; Reihenfolge in build.py JS_ORDER. */
// ── v16.60 (Liste U3, Antigravity B20): Ansagen, Beschriftungen, Gliederung ───
// Toast und Statuszeilen werden vorgelesen (aria-live), jedes Feld-Label zeigt auf sein Eingabefeld,
// jeder Bildschirm ist ein Hauptbereich und der große Titel eine Überschrift erster Ebene.
(function zugang(){
  if(typeof document==='undefined'||!document.body||typeof document.body.setAttribute!=='function')return;
  const t=$('toast');if(t){t.setAttribute('role','status');t.setAttribute('aria-live','polite');}
  document.querySelectorAll('.status,#hand-status,#room-status,#login-status').forEach(s=>{s.setAttribute('aria-live','polite');s.setAttribute('role','status');});
  let n=0;
  document.querySelectorAll('.field').forEach(f=>{const l=f.querySelector('label'),i=f.querySelector('input,select,textarea');
    if(!l||!i||l.htmlFor||l.contains(i))return;if(!i.id)i.id='feld-'+(++n);l.htmlFor=i.id;});
  document.querySelectorAll('.screen').forEach(s=>s.setAttribute('role','main'));   // nur der sichtbare zählt (display:none fällt aus dem Baum)
  document.querySelectorAll('.screen .title').forEach(h=>{h.setAttribute('role','heading');h.setAttribute('aria-level','1');});
})();

// ── v16.60 (Liste U4, Antigravity B21): Brettspiele per Tastatur ─────────────
// Ein Tab-Halt je Brett (roving tabindex), Pfeiltasten wandern im Raster, Enter/Leertaste tippt das Feld.
// name(i) liefert die Ansage je Feld. Einmal je Brett (dataset.tast), danach bleiben die Felder bestehen.
function brettTastatur(bd,spalten,label,name){
  if(!bd||typeof bd.setAttribute!=='function'||bd.dataset.tast)return;bd.dataset.tast='1';   // Prüfstände ohne DOM: nichts tun
  const felder=()=>[...bd.children].filter(k=>k.nodeType===1);
  bd.setAttribute('role','group');bd.setAttribute('aria-label',label);
  felder().forEach((f,i)=>{f.setAttribute('role','button');f.tabIndex=i===0?0:-1;f.setAttribute('aria-label',name(i));});
  bd.addEventListener('keydown',e=>{
    const fs=felder(),i=fs.indexOf(document.activeElement);if(i<0)return;
    const z=Math.floor(fs.length/spalten),schritt={ArrowRight:1,ArrowLeft:-1,ArrowDown:spalten,ArrowUp:-spalten}[e.key];
    if(schritt!==undefined){let j=i+schritt;
      if(Math.abs(schritt)===1&&Math.floor(j/spalten)!==Math.floor(i/spalten))j=i;   // nicht über den Zeilenrand
      if(j<0||j>=fs.length||z<1)j=i;
      fs[i].tabIndex=-1;fs[j].tabIndex=0;fs[j].focus();e.preventDefault();}
    else if(e.key==='Enter'||e.key===' '){fs[i].click();e.preventDefault();}
  });
}

// iPad (Zero 21.12.: „Zoom wird ungewollt ausgelöst“, Kristallwacht, zwei Finger und schnelles Tippen): Safari auf dem iPad
// übergeht user-scalable=no. Das Kneifen kommt als gesturestart/gesturechange (nur WebKit) und lässt sich dort abbrechen;
// den Doppeltipp-Zoom verhindert touch-action im Spielbereich (g_koop.css). Probe: _tests/zoom_probe.py
if(typeof document!=='undefined'&&typeof document.addEventListener==='function')
  ['gesturestart','gesturechange','gestureend'].forEach(t=>document.addEventListener(t,e=>{if(e.cancelable)e.preventDefault();},{passive:false}));
