/* ════════════ JOYPAD (v16.61) · Daumenstick und Steuerkreuz für Touch ════════════════════════════
   Zero 16.12.: „beim Panzer sieht man den Panzer nicht unter dem Finger, bei Snake sind die Tasten so weit
   voneinander … ein Joypad-Bereich eventuell? Wenn eine Tastatur da ist, kann man auch mit der Tastatur
   kontrollieren.“ Entwurf Antigravity (KANAL arena-betatest__27), am Code geprüft.
   · Joypad.stick(zone,{onVec}): Analogstick, liefert denselben Vektor r wie WASD ([x,y], Länge 1, 3 Stellen)
     oder null. Der Mittelpunkt springt dorthin, wo der Daumen aufsetzt. Gesendet wird nur bei Start, Stopp
     oder Richtungswechsel über 0,05 rad (Netz schonen).
   · Joypad.kreuz(el,{onDir}): Steuerkreuz 3 × 3 mit 0=↑ 1=→ 2=↓ 3=←. Tippen feuert sofort, Durchziehen
     wechselt die Richtung, ohne den Daumen zu heben.
   · Geräte-Weiche über Klassen an <html>: jp-touch (Berührung gesehen oder grober Zeiger), jp-tasten (eine
     Spieltaste gedrückt, blendet aus; die nächste Berührung blendet wieder ein), jp-links (ein Spiel mit Stick
     links läuft), jp-an = alles zusammen. Am PC mit Maus und Tastatur bleibt alles wie bisher.
   Die Rechenteile (vek, sektor, geaendert, knauf) sind rein und laufen in den Node-Suiten. */
const Joypad={
  DEAD:8,MAXR:42,KREUZ_DEAD:14,WINKEL:0.05,
  // Daumen-Versatz → Richtungsvektor oder null (in der Ruhezone)
  vek(dx,dy,dead){const d=Math.hypot(dx,dy);if(!(d>=(dead==null?Joypad.DEAD:dead)))return null;
    return [Math.round(dx/d*1000)/1000,Math.round(dy/d*1000)/1000];},
  // Versatz → Sektor 0..3 (Kreuz) oder null in der Mitte
  sektor(dx,dy,dead){if(!(Math.hypot(dx,dy)>=(dead==null?Joypad.KREUZ_DEAD:dead)))return null;
    return Math.abs(dx)>Math.abs(dy)?(dx>0?1:3):(dy>0?2:0);},
  // lohnt sich ein neues Paket? Start, Stopp oder Drehung über WINKEL
  geaendert(alt,neu){if(!alt||!neu)return !alt!==!neu;
    let w=Math.atan2(neu[1],neu[0])-Math.atan2(alt[1],alt[0]);
    while(w>Math.PI)w-=2*Math.PI;while(w<-Math.PI)w+=2*Math.PI;return Math.abs(w)>Joypad.WINKEL;},
  // Knauf-Lage: Versatz auf maxR geklemmt
  knauf(dx,dy,maxR){const d=Math.hypot(dx,dy),m=maxR==null?Joypad.MAXR:maxR;return d>m?[dx/d*m,dy/d*m]:[dx,dy];},

  // ── Geräte-Weiche ──
  wechsel:[],
  an(){const c=Joypad._klassen();return !!c&&c.contains('jp-touch')&&!c.contains('jp-tasten');},
  _klassen(){return typeof document!=='undefined'&&document.documentElement&&document.documentElement.classList&&
    typeof document.documentElement.classList.add==='function'?document.documentElement.classList:null;},
  _setze(name,wert){const c=Joypad._klassen();if(!c)return;const vor=Joypad.an();
    c.toggle(name,!!wert);c.toggle('jp-an',Joypad.an()&&c.contains('jp-links'));
    if(vor!==Joypad.an())Joypad.wechsel.forEach(f=>{try{f(Joypad.an());}catch(e){}});},
  beiWechsel(f){Joypad.wechsel.push(f);},
  ein(seite){Joypad._setze('jp-links',seite==='links');},        // Spiel mit Stick links läuft (Pieps weicht aus, Feld rückt)
  aus(){Joypad._setze('jp-links',false);},
  SPIELTASTEN:/^(arrow(up|down|left|right)|[wasd])$/,

  // Echtes DOM-Element? Node-Suiten laden die Spiele mit Attrappen ohne Kinder und Ereignisse: dann ein stilles Leer-Objekt
  // (Muster rahmen.js; Befund symbole 16.12.: 42 von 51 Suiten brachen beim Laden ab).
  _echt(el){return !!(el&&el.classList&&typeof el.classList.add==='function'&&typeof el.addEventListener==='function');},
  LEER:{reset(){},zone:null,el:null},

  // ── Analogstick ──
  stick(zone,o){
    if(!Joypad._echt(zone))return Joypad.LEER;
    zone.classList.add('jpad','jpstick');zone.innerHTML='<div class="jpring"><div class="jpknauf"></div></div>';
    const ring=zone.firstChild,knauf=ring&&ring.firstChild;if(!knauf)return Joypad.LEER;
    let pid=null,ox=0,oy=0,letzt=null;
    const setzeRing=(x,y)=>{if(x==null){ring.style.left='';ring.style.top='';}else{ring.style.left=x+'px';ring.style.top=y+'px';}};
    const melde=v=>{if(Joypad.geaendert(letzt,v)){letzt=v;o.onVec(v);}};   // verglichen mit dem zuletzt Gesendeten
    const los=()=>{if(pid==null&&!letzt)return;pid=null;knauf.style.transform='';setzeRing(null);zone.classList.remove('aktiv');
      if(letzt){letzt=null;o.onVec(null);}};
    zone.addEventListener('pointerdown',e=>{if(pid!=null)return;e.preventDefault();pid=e.pointerId;
      try{zone.setPointerCapture(pid);}catch(_){}
      const b=zone.getBoundingClientRect(),m=o.maxR||Joypad.MAXR;
      ox=Math.max(b.left+m,Math.min(b.right-m,e.clientX));oy=Math.max(b.top+m,Math.min(b.bottom-m,e.clientY));
      setzeRing(ox-b.left,oy-b.top);zone.classList.add('aktiv');});
    zone.addEventListener('pointermove',e=>{if(e.pointerId!==pid)return;e.preventDefault();
      const dx=e.clientX-ox,dy=e.clientY-oy,k=Joypad.knauf(dx,dy,o.maxR);
      knauf.style.transform='translate('+k[0]+'px,'+k[1]+'px)';melde(Joypad.vek(dx,dy,o.dead));});
    ['pointerup','pointercancel','lostpointercapture'].forEach(n=>zone.addEventListener(n,e=>{if(e.pointerId===pid)los();}));
    if(typeof addEventListener==='function')addEventListener('blur',los);
    return {reset:los,zone};
  },

  // ── Steuerkreuz ──
  kreuz(el,o){
    if(!Joypad._echt(el))return Joypad.LEER;
    el.classList.add('jpad','jpkreuz');
    // v16.62: Werft-Symbole pfeil-* (Einbauplan symbole, Schritt 4: Steuerpads gefüllt), ohne symbole.js die Zeichen
    const k=(d,n,z,l)=>'<button type="button" data-d="'+d+'" aria-label="'+l+'">'
      +(typeof Sym!=='undefined'&&Sym.da('pfeil-'+n)?Sym.html('pfeil-'+n):z)+'</button>';
    el.innerHTML=k(0,'hoch','▲','hoch')+k(3,'links','◀','links')+'<span class="jpmitte" aria-hidden="true"></span>'
      +k(1,'rechts','▶','rechts')+k(2,'runter','▼','runter');
    let pid=null,mx=0,my=0,akt=null;
    const setz=d=>{if(d==null||d===akt)return;akt=d;o.onDir(d);};
    el.addEventListener('pointerdown',e=>{if(pid!=null)return;e.preventDefault();pid=e.pointerId;try{el.setPointerCapture(pid);}catch(_){}
      const b=el.getBoundingClientRect();mx=b.left+b.width/2;my=b.top+b.height/2;akt=null;
      const k=e.target.closest&&e.target.closest('[data-d]');setz(k?+k.dataset.d:Joypad.sektor(e.clientX-mx,e.clientY-my));});
    el.addEventListener('pointermove',e=>{if(e.pointerId!==pid)return;e.preventDefault();setz(Joypad.sektor(e.clientX-mx,e.clientY-my));});
    ['pointerup','pointercancel','lostpointercapture'].forEach(n=>el.addEventListener(n,e=>{if(e.pointerId===pid){pid=null;akt=null;}}));
    return {el};
  },
  // Wischen auf dem Feld ohne Abheben: nach jeder erkannten Richtung wandert der Anker mit (Schlange, Lichtspur)
  wischen(cv,o){if(!cv||typeof cv.addEventListener!=='function')return;let sx=0,sy=0,an=false,pid=null;
    cv.addEventListener('pointerdown',e=>{sx=e.clientX;sy=e.clientY;an=true;pid=e.pointerId;e.preventDefault();});
    cv.addEventListener('pointermove',e=>{if(!an||e.pointerId!==pid||!o.aktiv())return;
      const d=Joypad.sektor(e.clientX-sx,e.clientY-sy,o.schwelle||18);if(d==null)return;
      sx=e.clientX;sy=e.clientY;o.onDir(d);});
    ['pointerup','pointercancel'].forEach(n=>cv.addEventListener(n,e=>{if(e.pointerId===pid)an=false;}));}
};
(function(){                                          // Geräte-Weiche einschalten (nur mit echtem DOM)
  if(!Joypad._klassen()||typeof addEventListener!=='function')return;
  try{if(matchMedia('(pointer: coarse)').matches||!matchMedia('(hover: hover)').matches)Joypad._setze('jp-touch',true);}catch(e){}
  addEventListener('pointerdown',e=>{if(e.pointerType==='touch'||e.pointerType==='pen'){Joypad._setze('jp-touch',true);Joypad._setze('jp-tasten',false);}},true);
  addEventListener('keydown',e=>{const t=e.target,n=t&&t.tagName;if(n==='INPUT'||n==='TEXTAREA'||n==='SELECT'||e.ctrlKey||e.metaKey||e.altKey)return;
    if(Joypad.SPIELTASTEN.test(String(e.key||'').toLowerCase()))Joypad._setze('jp-tasten',true);},true);
})();
