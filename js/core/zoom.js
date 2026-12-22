// ── Zoomschutz (Zero 21.12. und 22.12.: „unbewusst gezoomt und dann konnten sie nicht wieder zurück“, alle auf Safari) ──
// Safari übergeht user-scalable=no. Drei Schichten:
//   1 Nicht hinein: Kneifen abbrechen (gesture* gibt es nur in WebKit, dazu touchmove mit zwei Fingern), überall touch-action ohne Zoom (base.css, buehne.css)
//   2 Immer heraus: Ist die Seite vergrößert, sperrt hier nichts mehr, und html.gezoomt erlaubt das Zusammenschieben auch auf der Bühne.
//     Bis v16.101 galt die Sperre in beide Richtungen: wer vergrößert war, saß fest.
//   3 Knopf im sichtbaren Ausschnitt; dazu ein Versuch über das viewport-meta (ob Safari darauf hört, ist nur am echten Gerät messbar)
// Probe: _tests/zoom_probe.py
const Zoom={
  AB:1.02,war:false,uhr:0,finger:0,versucht:false,
  faktor(){const v=window.visualViewport;return v&&v.scale||1;},
  an(){return Zoom.faktor()>Zoom.AB;},
  zurueck(){const m=document.querySelector('meta[name="viewport"]');if(!m)return;const alt=m.content;
    m.content='width=device-width, initial-scale=1, minimum-scale=1, maximum-scale=1, user-scalable=no';
    setTimeout(()=>{m.content=alt;Zoom.pruefe();},350);},
  knopf(){let b=$('zoom-zurueck');if(!Zoom.an()){if(b)b.remove();return;}
    if(!b){b=document.createElement('button');b.id='zoom-zurueck';b.type='button';b.textContent='🔍 Zurück zur normalen Größe';
      b.addEventListener('click',()=>{Zoom.zurueck();setTimeout(()=>{if(Zoom.an()&&b.isConnected)b.textContent='Schieb zwei Finger zusammen 🤏';},600);});}
    const ort=document.fullscreenElement||document.body;if(b.parentNode!==ort)ort.appendChild(b);
    const v=window.visualViewport;b.style.left=(v.offsetLeft+v.width/2)+'px';b.style.top=(v.offsetTop+12/v.scale)+'px';b.style.transform='translateX(-50%) scale('+(1/v.scale)+')';},
  pruefe(){const an=Zoom.an();document.documentElement.classList.toggle('gezoomt',an);Zoom.knopf();
    clearTimeout(Zoom.uhr);
    if(an){Zoom.war=true;
      // einmal von selbst versuchen, sobald kein Finger liegt und niemand tippt
      if(!Zoom.versucht)Zoom.uhr=setTimeout(()=>{const f=document.activeElement;if(Zoom.finger||!Zoom.an()||(f&&/INPUT|TEXTAREA/.test(f.tagName)))return;Zoom.versucht=true;clog('Zoom',Zoom.faktor().toFixed(2),'→ zurücksetzen');Zoom.zurueck();},500);}
    else if(Zoom.war){Zoom.war=Zoom.versucht=false;clog('Zoom wieder normal');window.dispatchEvent(new Event('resize'));}},   // Bühne neu messen
};
if(typeof document!=='undefined'&&typeof document.addEventListener==='function'){
  ['gesturestart','gesturechange','gestureend'].forEach(t=>document.addEventListener(t,e=>{if(e.cancelable&&!Zoom.an())e.preventDefault();},{capture:true,passive:false}));
  document.addEventListener('touchmove',e=>{if(e.touches&&e.touches.length>1&&e.cancelable&&!Zoom.an())e.preventDefault();},{capture:true,passive:false});
  ['touchstart','touchend','touchcancel'].forEach(t=>document.addEventListener(t,e=>{Zoom.finger=e.touches?e.touches.length:0;if(!Zoom.finger&&Zoom.an())Zoom.pruefe();},{capture:true,passive:true}));
  if(typeof window!=='undefined'&&window.visualViewport&&window.visualViewport.addEventListener){['resize','scroll'].forEach(t=>window.visualViewport.addEventListener(t,()=>Zoom.pruefe()));if(Zoom.an())Zoom.pruefe();}
}
