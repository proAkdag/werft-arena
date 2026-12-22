/* ════════════ REGUNG (v16.100) · Bewegung für Spiele aus HTML-Elementen ═══
   Gegenstück zu Saft (Leinwand). Läuft über element.animate, also ohne Klassen und ohne Eingriff in das Layout; nutzt
   scale/translate/rotate statt transform, damit eigene transform-Regeln eines Spiels stehen bleiben. Keine Regung sperrt
   Eingaben oder hält das Spiel auf. prefers-reduced-motion: nur Ein- und Ausblenden, sonst nichts.
   Regung.los(el,'plopp') · Regung.reihe(els,'einflug',40) · Regung.flug(vonEl,zuEl,{dauer}) · Regung.zahl(el,0,12)
   Regung.funken(el,{farben,n}) · Regung.schweb(el,'+5') · Regung.konfetti() · Regung.unruhe(el) für die Bühne */
const REGUNGEN={
  plopp:  {d:320,b:[{scale:0.7},{scale:1.14,offset:0.55},{scale:1}]},                       // erscheint, wird gesetzt
  druck:  {d:140,b:[{scale:1},{scale:0.93},{scale:1}]},                                     // angetippt
  huepf:  {d:360,b:[{translate:'0 0'},{translate:'0 -10px',offset:0.4},{translate:'0 0'}]}, // freut sich
  nein:   {d:340,b:[{translate:'0'},{translate:'-7px'},{translate:'6px'},{translate:'-4px'},{translate:'0'}]},
  einflug:{d:360,b:[{translate:'0 18px',opacity:0},{translate:'0 0',opacity:1}],e:'cubic-bezier(.2,.9,.3,1.15)'},
  fort:   {d:240,b:[{scale:1,opacity:1},{scale:0.6,opacity:0}],e:'ease-in'},
  drehen: {d:420,b:[{rotate:'y 90deg',opacity:0.4},{rotate:'y 0deg',opacity:1}],e:'cubic-bezier(.2,.9,.3,1.2)'},
  hell:   {d:380,b:[{filter:'brightness(2.1)'},{filter:'brightness(1)'}]},
  puls:   {d:520,b:[{scale:1},{scale:1.08},{scale:1}]},
  fallen: {d:420,b:[{translate:'0 -60px',opacity:0},{translate:'0 0',opacity:1,offset:0.55},{translate:'0 -9px',offset:0.75},{translate:'0 0'}],e:'ease-in'}
};
const Regung={
  geht(el){return !!(el&&typeof el.animate==='function');},
  los(el,art,o){
    const R=REGUNGEN[art];o=o||{};if(!R||!this.geht(el))return null;
    if(SAFT_RUHIG&&!R.b.some(k=>k.opacity===0))return null;
    const b=SAFT_RUHIG?R.b.filter(k=>k.opacity!==undefined).map(k=>({opacity:k.opacity})):R.b;
    return el.animate(b,{duration:o.dauer||R.d,delay:o.nach||0,easing:R.e||'ease-out',fill:o.nach?'backwards':'none'});
  },
  reihe(els,art,schritt,o){[...els].slice(0,60).forEach((el,i)=>this.los(el,art,Object.assign({},o,{nach:i*(schritt||35)})));},
  ebene(){                                             // eigene Schicht über dem Spiel, fängt keine Berührung
    let e=document.getElementById('regung');
    if(!e){e=document.createElement('div');e.id='regung';e.setAttribute('aria-hidden','true');
      e.style.cssText='position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:62;contain:strict';document.body.appendChild(e);}
    return e;
  },
  stueck(css,b,opt){                                   // kurzlebiges Element, räumt sich selbst weg
    const e=this.ebene();if(e.childElementCount>140||typeof e.animate!=='function')return null;
    const s=document.createElement('i');s.style.cssText='position:absolute;left:0;top:0;will-change:transform,opacity;'+css;e.appendChild(s);
    const a=s.animate(b,Object.assign({fill:'both'},opt)),weg=()=>s.remove();a.onfinish=weg;a.oncancel=weg;return s;
  },
  flug(von,zu,o){                                      // Abbild von `von` fliegt im Bogen nach `zu`; o: dauer, bogen, gross, fertig
    o=o||{};if(!this.geht(von)||!zu){if(o.fertig)o.fertig();return;}
    if(SAFT_RUHIG){if(o.fertig)o.fertig();return;}
    const a=von.getBoundingClientRect(),z=zu.getBoundingClientRect(),k=von.cloneNode(true);
    if(!a.width||!z.width){if(o.fertig)o.fertig();return;}
    k.removeAttribute('id');k.querySelectorAll('[id]').forEach(x=>x.removeAttribute('id'));
    k.style.cssText+=';position:absolute;margin:0;left:0;top:0;width:'+a.width+'px;height:'+a.height+'px;pointer-events:none';
    this.ebene().appendChild(k);
    const dx=z.left+z.width/2-a.width/2,dy=z.top+z.height/2-a.height/2,h=o.bogen===undefined?-50:o.bogen,g=o.gross||Math.min(1,z.width/a.width);
    const an=k.animate([{transform:'translate('+a.left+'px,'+a.top+'px) scale(1)'},
      {transform:'translate('+(a.left+dx)/2+'px,'+((a.top+dy)/2+h)+'px) scale('+(1+g)/2*1.08+')',offset:0.5},
      {transform:'translate('+dx+'px,'+dy+'px) scale('+g+')'}],{duration:o.dauer||420,easing:'cubic-bezier(.4,.1,.3,1)',fill:'both'});
    let aus=false;const weg=()=>{if(aus)return;aus=true;k.remove();if(o.fertig)o.fertig();};an.onfinish=weg;an.oncancel=weg;
  },
  mitte(el){const r=el.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,b:r.width,h:r.height};},
  funken(el,o){                                        // Stückchen sprühen aus einem Element
    o=o||{};if(!this.geht(el)||SAFT_RUHIG)return;const m=this.mitte(el),F=o.farben||['#ffd166','#fff3c4','#7fd8ff'],w=o.weite||Math.max(46,m.b*0.7);
    for(let i=0;i<Math.min(28,o.n||12);i++){
      const a=Math.random()*Math.PI*2,r=w*(0.5+Math.random()*0.7),g=4+Math.random()*5;
      this.stueck('width:'+g+'px;height:'+g+'px;border-radius:'+(o.eckig?1:9)+'px;background:'+F[i%F.length],
        [{transform:'translate('+m.x+'px,'+m.y+'px) scale(1)',opacity:1},{transform:'translate('+(m.x+Math.cos(a)*r)+'px,'+(m.y+Math.sin(a)*r+16)+'px) scale(.2)',opacity:0}],
        {duration:(o.dauer||520)*(0.7+Math.random()*0.5),easing:'cubic-bezier(.1,.7,.3,1)'});
    }
  },
  schweb(el,t,farbe){                                  // „+5“ steigt über einem Element auf
    if(!this.geht(el))return;const m=this.mitte(el),y=m.y-m.h/2;
    const s=this.stueck('font:800 22px/1 system-ui,sans-serif;font-style:normal;white-space:nowrap;color:'+(farbe||'#ffd166')+';text-shadow:0 2px 6px rgba(0,0,0,.7)',
      SAFT_RUHIG?[{transform:'translate('+m.x+'px,'+y+'px) translate(-50%,-50%)',opacity:1},{transform:'translate('+m.x+'px,'+y+'px) translate(-50%,-50%)',opacity:0}]:
      [{transform:'translate('+m.x+'px,'+y+'px) translate(-50%,-50%) scale(.6)',opacity:0},{transform:'translate('+m.x+'px,'+(y-14)+'px) translate(-50%,-50%) scale(1.15)',opacity:1,offset:0.25},
       {transform:'translate('+m.x+'px,'+(y-42)+'px) translate(-50%,-50%) scale(1)',opacity:0}],{duration:850,easing:'ease-out'});
    if(s)s.textContent=t;
  },
  zahl(el,von,bis,o){                                  // Zahl zählt hoch; der Endwert steht danach immer genau da
    o=o||{};if(!el)return;const f=o.text||(v=>String(v)),d=o.dauer||500;
    if(SAFT_RUHIG||von===bis||typeof requestAnimationFrame!=='function'){el.textContent=f(bis);return;}
    const t0=performance.now(),nr=el._zahl=(el._zahl||0)+1;
    const l=()=>{if(el._zahl!==nr)return;const t=Math.min(1,(performance.now()-t0)/d);el.textContent=f(Math.round(von+(bis-von)*Ease.raus(t)));if(t<1)requestAnimationFrame(l);};l();
  },
  unruhe(el,k){                                        // kurzes Beben eines Feldes
    if(!this.geht(el)||SAFT_RUHIG)return;k=k||6;
    el.animate([{translate:'0'},{translate:-k+'px '+k*0.6+'px'},{translate:k*0.8+'px '+-k*0.5+'px'},{translate:-k*0.4+'px '+k*0.3+'px'},{translate:'0'}],{duration:260,easing:'ease-out'});
  },
  konfetti(n){                                         // Sieg: Papierstreifen fallen von oben
    if(SAFT_RUHIG||typeof document==='undefined'||!document.body)return;
    const W=innerWidth,H=innerHeight,F=['#ffd166','#7fd8ff','#ff8fa3','#9be28f','#c9a7ff'];
    for(let i=0;i<Math.min(70,n||44);i++){
      const x=Math.random()*W,dx=(Math.random()-0.5)*160,w=Math.random()*720-360,b=6+Math.random()*6;
      this.stueck('width:'+b+'px;height:'+b*1.7+'px;border-radius:2px;background:'+F[i%F.length],
        [{transform:'translate('+x+'px,-30px) rotate(0) rotateX(0)',opacity:1},{transform:'translate('+(x+dx)+'px,'+H*0.75+'px) rotate('+w+'deg) rotateX(900deg)',opacity:1,offset:0.8},
         {transform:'translate('+(x+dx*1.2)+'px,'+(H+30)+'px) rotate('+w*1.2+'deg) rotateX(1100deg)',opacity:0}],
        {duration:1700+Math.random()*1300,delay:Math.random()*350,easing:'cubic-bezier(.3,.2,.6,1)'});
    }
  },
  leeren(){const e=typeof document!=='undefined'&&typeof document.getElementById==='function'&&document.getElementById('regung');if(e&&e.remove)e.remove();}
};
