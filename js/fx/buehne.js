/* ═ Bühne (v16.98) · Spielfeld über den ganzen Schirm, Anzeigen und Knöpfe liegen halbtransparent darüber (Zero 21.12.).
   Einschalten: Spielobjekt mit buehne:<Art> (startGame setzt #s-play.buehne und data-bn, Lage in css/buehne.css). Arten:
   'voll'  Bild bis an den Schirmrand, Kernfeld in der Mitte (Sternenflug): Leinwand bn-cv, zeichnen mit buehneMass
   'feld'  Leinwand mit festem Seitenverhältnis so groß wie möglich (bn-feld), zeichnen mit buehneScharf
   'brett' Spielbrett so groß wie möglich, Uhr und Text daneben · 'form' Rechnen, Wörter, Raten: größer, Rollen bleibt möglich
   Zeichnen (voll): const V=buehneMass(cv,320,320);buehneAn(ctx,V); danach gelten die alten Koordinaten des Spiels. Das Kernfeld
   (0…lw × 0…lh) liegt so groß wie möglich zwischen Kopfleiste und Knöpfen (--bn-oben, --bn-unten); sichtbar ist mehr:
   V.x0…V.x1 × V.y0…V.y1. Hintergrund und Rand zeichnet das Spiel bis dorthin. Regeln und Netz bleiben unberührt. */
const BUEHNE_PX=2200000;                                // höchstens so viele Bildpunkte im Puffer (iPad 8: rund 1,6 je CSS-Pixel)
// Zu zweit an einem großen Feld liegt Hälfte b unsichtbar darunter: Sie zeichnet grob, sonst kostet jedes Bild doppelt (iPad-Probe 31.12.: Pong 36 Bilder/s)
const buehneVerdeckt=()=>typeof HAELFTE!=='undefined'&&HAELFTE==='b'&&typeof GETEILT!=='undefined'&&GETEILT[gameId]==='feld';
function buehneMass(cv,lw,lh){
  const cw=cv.clientWidth,ch=cv.clientHeight;
  if(!(cw>0&&ch>0))return {f:1,ox:0,oy:0,x0:0,y0:0,x1:lw,y1:lh,sy0:0,sy1:lh};   // Node-Attrappe oder verborgen: altes Maß
  let m=cv._bn;
  // neu rechnen nach Drehen oder Größenwechsel, dazu alle 30 Bilder: Safari meldet die neuen Ränder manchmal ein Bild später
  if(!m||m.cw!==cw||m.ch!==ch||++m.n>30){
    const st=getComputedStyle(cv),o=parseFloat(st.getPropertyValue('--bn-oben'))||0,u=parseFloat(st.getPropertyValue('--bn-unten'))||0;
    const d=buehneVerdeckt()?0.25:Math.min(2,window.devicePixelRatio||1,Math.sqrt(BUEHNE_PX/(cw*ch)));
    if(cv.width!==Math.round(cw*d)||cv.height!==Math.round(ch*d)){cv.width=Math.round(cw*d);cv.height=Math.round(ch*d);}
    const k=Math.min(cw/lw,(ch-o-u)/lh),ox=(cw-lw*k)/2,oy=o+(ch-o-u-lh*k)/2;
    m=cv._bn={cw,ch,n:0,f:k*d,ox:ox*d,oy:oy*d,x0:-ox/k,y0:-oy/k,x1:(cw-ox)/k,y1:(ch-oy)/k,sy0:(o-oy)/k,sy1:(ch-u-oy)/k};}
  return m;}
function buehneAn(ctx,V){if(typeof ctx.setTransform==='function')ctx.setTransform(V.f,0,0,V.f,V.ox,V.oy);}
// Feste Leinwand scharf zeichnen: Puffer folgt der angezeigten Größe, gezeichnet wird weiter in lw × lh. Gibt den Kontext zurück.
function buehneScharf(cv,lw,lh){
  const x=cv.getContext('2d'),cw=cv.clientWidth;
  if(!(cw>0)||typeof x.setTransform!=='function')return x;                       // Node-Attrappe oder verborgen
  const k=buehneVerdeckt()?0.5:Math.max(1,Math.min(cw/lw*Math.min(2,window.devicePixelRatio||1),Math.sqrt(BUEHNE_PX/(lw*lh)))),w=Math.round(lw*k),h=Math.round(lh*k);
  if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;}
  x.setTransform(w/lw,0,0,h/lh,0,0);return x;}
// Handy hochkant: Breite Felder sind quer etwa doppelt so groß. Einmal je Besuch sagen, nie sperren (Sperrbild verworfen, 15.12.)
const BUEHNE_BREIT={hockey:1,pong:1,panzer:1,bojen:1,waage:1,koop:1};let buehneGesagt=false;
function buehneDrehHinweis(g){
  if(buehneGesagt||!BUEHNE_BREIT[g]||(typeof HAELFTE!=='undefined'&&HAELFTE)||typeof innerWidth!=='number'||innerWidth>=600||innerHeight<=innerWidth)return;
  buehneGesagt=true;toast('Dreh dein Handy quer. Dann wird das Feld größer.',4500);}
function buehneSetzen(art){const s=$('s-play');if(!s||!s.classList||typeof s.classList.toggle!=='function')return;
  s.classList.toggle('buehne',!!art);if(s.dataset)s.dataset.bn=art||'';}
