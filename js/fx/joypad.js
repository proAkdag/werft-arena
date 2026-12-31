/* ════════════ JOYPAD (v16.61) · Daumenstick und Steuerkreuz für Touch ════════════════════════════
   Zero 16.12.: „beim Panzer sieht man den Panzer nicht unter dem Finger, bei Snake sind die Tasten so weit
   voneinander … ein Joypad-Bereich eventuell? Wenn eine Tastatur da ist, kann man auch mit der Tastatur
   kontrollieren.“ Entwurf Antigravity (KANAL arena-betatest__27), am Code geprüft.
   · Joypad.stick(zone,{onVec}): Analogstick, liefert denselben Vektor r wie WASD ([x,y], Länge 1, 3 Stellen)
     oder null. Der Mittelpunkt springt dorthin, wo der Daumen aufsetzt. Gesendet wird nur bei Start, Stopp
     oder Richtungswechsel über 0,05 rad (Netz schonen).
   · Joypad.kreuz(el,{onDir}): Steuerkreuz 3 × 3 mit 0=↑ 1=→ 2=↓ 3=←. Tippen feuert sofort, Durchziehen
     wechselt die Richtung, ohne den Daumen zu heben. Die Trefferfläche reicht über das Kreuz hinaus (joypad.css), und nahe der
     Diagonale bleibt die alte Richtung (KREUZ_KLAR): Ein zitternder Daumen lenkt nicht im Zickzack (31.12.).
     Jeder Druck antwortet: Der Arm leuchtet über den Daumen hinaus (mindestens KREUZ_LICHT ms), klickt leise und vibriert, wo das Gerät es kann.
   · Geräte-Weiche über Klassen an <html>: jp-touch (Berührung gesehen oder grober Zeiger), jp-tasten (eine
     Spieltaste gedrückt, blendet aus; die nächste Berührung blendet wieder ein), jp-links (ein Spiel mit Stick
     links läuft), jp-an = alles zusammen. Am PC mit Maus und Tastatur bleibt alles wie bisher.
   Die Rechenteile (vek, sektor, geaendert, knauf) sind rein und laufen in den Node-Suiten. */
const Joypad={
  DEAD:8,MAXR:42,KREUZ_DEAD:14,KREUZ_KLAR:1.25,KREUZ_LICHT:160,WINKEL:0.05,
  // Daumen-Versatz → Richtungsvektor oder null (in der Ruhezone)
  vek(dx,dy,dead){const d=Math.hypot(dx,dy);if(!(d>=(dead==null?Joypad.DEAD:dead)))return null;
    return [Math.round(dx/d*1000)/1000,Math.round(dy/d*1000)/1000];},
  // Versatz → Sektor 0..3 (Kreuz) oder null in der Mitte
  sektor(dx,dy,dead){if(!(Math.hypot(dx,dy)>=(dead==null?Joypad.KREUZ_DEAD:dead)))return null;
    return Math.abs(dx)>Math.abs(dy)?(dx>0?1:3):(dy>0?2:0);},
  // Durchziehen: Die neue Richtung muss die andere Achse klar überwiegen
  klar(dx,dy){const a=Math.abs(dx),b=Math.abs(dy);return Math.max(a,b)>=Joypad.KREUZ_KLAR*Math.min(a,b);},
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
    // pid/tid: Zeiger und Berührung, die gerade lenken. ruhe: ein Finger, der noch aufliegen kann, aber gerade nicht lenkt
    // (verdrängt von einem zweiten Kontakt oder angehalten durch reset()); bewegt er sich wieder, lenkt er weiter.
    let pid=null,tid=null,ox=0,oy=0,px=0,py=0,letzt=null,ruhe=null;
    const bedienbar=()=>{try{if(typeof getComputedStyle!=='function')return true;const s=getComputedStyle(zone);
      return !s||(s.display!=='none'&&s.visibility!=='hidden'&&s.pointerEvents!=='none');}catch(_){return true;}};
    const setzeRing=(x,y)=>{if(x==null){ring.style.left='';ring.style.top='';}else{ring.style.left=x+'px';ring.style.top=y+'px';}};
    const melde=v=>{if(Joypad.geaendert(letzt,v)){letzt=v;o.onVec(v);}};   // verglichen mit dem zuletzt Gesendeten
    const los=()=>{if(pid==null&&!letzt)return;pid=null;tid=null;knauf.style.transform='';setzeRing(null);zone.classList.remove('aktiv');
      if(letzt){letzt=null;o.onVec(null);}};
    // v16.67 (Zero 17.12.: „Joystick … nach rechts eingeklemmt“, iPad, mitten im Gefecht): Ein Zeiger, dessen Loslassen die
    // Zone nie erreicht, darf den Stick nicht sperren. Darum (1) übernimmt ein neuer Griff, (2) hört auch das Fenster auf
    // das Loslassen, (3) gleicht jede Berührung die Liste der aufliegenden Finger ab, (4) löst ein verdecktes Fenster.
    // v16.70 (Prüfer 17.12., Befunde 1 bis 3): Der verdrängte oder angehaltene Finger wird gemerkt (ruhe) statt vergessen.
    const merke=mitRichtung=>{if(pid!=null)ruhe={id:pid,ox,oy,tid,v:mitRichtung?letzt:null};};
    const nimm=r=>{pid=r.id;ox=r.ox;oy=r.oy;tid=r.tid;ruhe=null;const b=zone.getBoundingClientRect();
      setzeRing(ox-b.left,oy-b.top);zone.classList.add('aktiv');};
    const halt=()=>{merke(false);los();};                // reset() von außen: Held steht, der liegende Finger darf später weiterlenken
    zone.addEventListener('pointerdown',e=>{if(e.pointerId===pid)return;
      if(pid!=null){merke(true);los();}else if(ruhe&&ruhe.id===e.pointerId)ruhe=null;
      e.preventDefault();pid=e.pointerId;tid=null;px=e.clientX;py=e.clientY;
      try{zone.setPointerCapture(pid);}catch(_){}
      const b=zone.getBoundingClientRect(),m=o.maxR||Joypad.MAXR;
      ox=Math.max(b.left+m,Math.min(b.right-m,e.clientX));oy=Math.max(b.top+m,Math.min(b.bottom-m,e.clientY));
      setzeRing(ox-b.left,oy-b.top);zone.classList.add('aktiv');});
    zone.addEventListener('pointermove',e=>{
      if(pid==null&&ruhe&&e.pointerId===ruhe.id&&bedienbar())nimm(ruhe);   // der liegende Finger bewegt sich wieder: er lenkt weiter
      if(e.pointerId!==pid)return;e.preventDefault();
      const dx=e.clientX-ox,dy=e.clientY-oy,k=Joypad.knauf(dx,dy,o.maxR);
      knauf.style.transform='translate('+k[0]+'px,'+k[1]+'px)';melde(Joypad.vek(dx,dy,o.dead));});
    const weg=e=>{if(ruhe&&e.pointerId===ruhe.id)ruhe=null;if(e.pointerId===pid)los();};   // dieser Zeiger hat losgelassen
    const alles=()=>{ruhe=null;los();};                  // Fenster verdeckt oder verlassen: kein Finger gilt mehr
    ['pointerup','pointercancel'].forEach(n=>zone.addEventListener(n,weg));
    zone.addEventListener('lostpointercapture',e=>{if(e.pointerId===pid)los();});
    // Welcher Finger hält den Stick? Die Berührung folgt dem Zeiger-Ereignis. Gemerkt wird nur die Berührung, die am Ort des
    // Zeigers aufsetzte (höchstens 24 px daneben); landen zwei Finger im selben Ereignis, zählt nie der fremde.
    zone.addEventListener('touchstart',e=>{if(pid==null||tid!=null||!e.changedTouches)return;let b=null,bd=24;
      for(let i=0;i<e.changedTouches.length;i++){const t=e.changedTouches[i],d=Math.hypot(t.clientX-px,t.clientY-py);if(d<=bd){bd=d;b=t;}}
      if(b)tid=b.identifier;},{passive:true});
    if(typeof addEventListener==='function'){
      addEventListener('blur',alles);addEventListener('pagehide',alles);
      ['pointerup','pointercancel'].forEach(n=>addEventListener(n,weg,true));
      const abgleich=e=>{const T=e.touches;if(!T)return;
        const liegt=k=>{for(let i=0;i<T.length;i++)if(T[i].identifier===k)return true;return false;};
        // Ein zweiter Kontakt hat übernommen, der erste Finger liegt aber nachweislich noch auf: Er behält den Stick.
        if(e.type==='touchstart'&&pid!=null&&ruhe&&ruhe.tid!=null&&liegt(ruhe.tid)){const r=ruhe;los();nimm(r);if(r.v)melde(r.v);return;}
        if(ruhe&&ruhe.tid!=null&&!liegt(ruhe.tid))ruhe=null;
        if(pid!=null&&tid!=null&&!liegt(tid))los();};
      ['touchstart','touchend','touchcancel'].forEach(n=>addEventListener(n,abgleich,{capture:true,passive:true}));}
    if(typeof document!=='undefined'&&typeof document.addEventListener==='function')
      document.addEventListener('visibilitychange',()=>{if(document.hidden)alles();});
    return {reset:halt,zone};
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
    let pid=null,alt=null,mx=0,my=0,akt=null;           // alt: der verdrängte erste Daumen; zieht er weiter, gilt er wieder
    let lichtT=0,seit=0;
    const licht=()=>{if(!el.dataset)return;clearTimeout(lichtT);seit=Date.now();el.dataset.akt=akt;
      if(typeof Klang!=='undefined')Klang.tipp();try{if(navigator.vibrate)navigator.vibrate(12);}catch(_){}};
    const dunkel=()=>{if(!el.dataset)return;clearTimeout(lichtT);lichtT=setTimeout(()=>{delete el.dataset.akt;},Math.max(0,Joypad.KREUZ_LICHT-(Date.now()-seit)));};
    const setz=d=>{if(d==null||d===akt)return;akt=d;licht();o.onDir(d);};
    // v16.70: Jeder Druck gilt, auch desselben Zeigers nach einem verschluckten Loslassen (absolute Richtung, folgenlos).
    el.addEventListener('pointerdown',e=>{e.preventDefault();if(pid!=null&&pid!==e.pointerId)alt=pid;if(alt===e.pointerId)alt=null;
      pid=e.pointerId;try{el.setPointerCapture(pid);}catch(_){}
      const b=el.getBoundingClientRect();mx=b.left+b.width/2;my=b.top+b.height/2;akt=null;
      const k=e.target.closest&&e.target.closest('[data-d]');setz(k?+k.dataset.d:Joypad.sektor(e.clientX-mx,e.clientY-my));});
    el.addEventListener('pointermove',e=>{if(pid==null&&alt!=null&&e.pointerId===alt){pid=alt;alt=null;akt=null;}
      if(e.pointerId!==pid)return;e.preventDefault();
      const dx=e.clientX-mx,dy=e.clientY-my;if(akt==null||Joypad.klar(dx,dy))setz(Joypad.sektor(dx,dy));});
    ['pointerup','pointercancel','lostpointercapture'].forEach(n=>el.addEventListener(n,e=>{if(e.pointerId===alt)alt=null;if(e.pointerId===pid){pid=null;akt=null;dunkel();}}));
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
