/* ═ Kristallwacht · Figuren (gezeichnet, ohne Bilddateien): Gegnerarten, Bosse, Helden. Jede Figur wird einmal je Bewegungsbild in eine
   eigene Leinwand gemalt, im Spiel kostet sie danach ein drawImage. Maß: Welteinheiten, Ursprung = Mitte des Körpers, Füße bei y = 9.
   Rein darstellend: keine Regeln, kein Netz. */
function kfLeinwand(b,h){const c=typeof document!=='undefined'&&document.createElement?document.createElement('canvas'):null;
  if(!c||typeof c.getContext!=='function')return null;c.width=b;c.height=h;return c.getContext('2d')&&c;}   // Node-Attrappe: null
function kfMix(f,g,a){const z=s=>{const n=parseInt(s.slice(1),16);return [n>>16,n>>8&255,n&255];},A=z(f),B=z(g);
  return '#'+A.map((v,i)=>Math.round(v+(B[i]-v)*a).toString(16).padStart(2,'0')).join('');}
// Stil „Kristallgrotte“ (Zero 22.12.2026, Wahl aus drei Richtungen): dunkle Höhle, der Kristall ist das Licht.
// ── Werkzeug: eine Form füllen, mit Licht von oben links ──
function kfForm(x,weg,f,o){o=o||{};const m=o.lx==null&&o.ly==null&&weg.m,lx=m?m[0]-m[2]*0.35:o.lx==null?-4:o.lx,ly=m?m[1]-m[2]*0.45:o.ly==null?-5:o.ly,r=o.r||(m?Math.max(3,m[2]*1.75):15);
  const los=()=>{x.beginPath();weg(x);},g=x.createRadialGradient(lx,ly,0.5,lx,ly,r);
  g.addColorStop(0,kfMix(f,'#ffffff',0.55));g.addColorStop(0.42,f);g.addColorStop(1,kfMix(f,'#1c0d46',0.54));
  if(!o.innen){los();x.strokeStyle='rgba(10,4,32,.9)';x.lineWidth=(o.lw||0.9)*2.4;x.lineJoin='round';x.stroke();}               // Umriss außen: trennt vom Boden
  los();x.fillStyle=g;x.fill();
  x.save();los();x.clip();x.translate(-0.9,-0.9);los();x.strokeStyle='rgba(206,184,255,.62)';x.lineWidth=1.5;x.stroke();x.restore();}   // Streiflicht des Kristalls
const kfEll=(a,b,rx,ry,w)=>Object.assign(x=>x.ellipse(a,b,rx,ry,w||0,0,7),{m:[a,b,Math.max(rx,ry)]});
const kfPoly=(...p)=>{const X=p.map(q=>q[0]),Y=p.map(q=>q[1]),a=Math.min(...X),b=Math.max(...X),c=Math.min(...Y),d=Math.max(...Y);
  return Object.assign(x=>{p.forEach((q,i)=>i?x.lineTo(q[0],q[1]):x.moveTo(q[0],q[1]));x.closePath();},{m:[(a+b)/2,(c+d)/2,Math.max(b-a,d-c)/2]});};
// Schleimleib: w halbe Breite, h Höhe, b Fußlinie, sp Spitze (0 rund … 1 Tropfen), n Neigung der Spitze
const kfLeib=(w,h,b,sp,n)=>x=>{const o=b-h;n=n||0;x.moveTo(n,o);x.bezierCurveTo(n*0.6+w*(0.72-0.6*sp),o+h*0.1*sp,w,b-h*0.66,w,b-h*0.28);x.bezierCurveTo(w,b+0.4,w*0.6,b,0,b);
  x.bezierCurveTo(-w*0.6,b,-w,b+0.4,-w,b-h*0.28);x.bezierCurveTo(-w,b-h*0.66,n*0.6-w*(0.72-0.6*sp),o+h*0.1*sp,n,o);};
function kfGlanz(x,a,b,g){x.fillStyle='rgba(255,255,255,'+0.75+')';x.beginPath();x.ellipse(a,b,1.9*g,1.1*g,-0.6,0,7);x.fill();}
// Augen: art 0 freundlich · 1 grimmig · 2 schläfrig · 3 leuchtend
function kfAugen(x,a,b,ab,g,art,zu){[-1,1].forEach(k=>{const X=a+k*ab;
    if(zu){x.strokeStyle='#141026';x.lineWidth=0.9;x.lineCap='round';x.beginPath();x.moveTo(X-g*0.8,b);x.lineTo(X+g*0.8,b);x.stroke();return;}
    if(art===3){x.fillStyle='rgba(255,120,240,.35)';x.beginPath();x.arc(X,b,g*1.7,0,7);x.fill();x.fillStyle='#ffe9ff';x.beginPath();x.ellipse(X,b,g*0.9,g*0.7,0,0,7);x.fill();return;}
    x.fillStyle='#fff';x.beginPath();x.ellipse(X,b,g,g*1.15,0,0,7);x.fill();x.fillStyle='#141026';x.beginPath();x.ellipse(X+k*-0.15*g,b+0.15*g,g*0.58,g*0.74,0,0,7);x.fill();
    x.fillStyle='#fff';x.beginPath();x.arc(X-0.3*g,b-0.3*g,g*0.24,0,7);x.fill();
    if(art===1){x.strokeStyle='#141026';x.lineWidth=1.25;x.lineCap='round';x.beginPath();x.moveTo(X+k*g*1.3,b-g*1.75);x.lineTo(X-k*g*0.9,b-g*0.85);x.stroke();}
    if(art===2){x.fillStyle='rgba(20,16,38,.5)';x.beginPath();x.ellipse(X,b-g*0.5,g*1.05,g*0.6,0,Math.PI,0);x.fill();}});}
function kfMund(x,a,b,w,offen){x.strokeStyle='#141026';x.lineWidth=0.9;x.lineCap='round';x.beginPath();if(offen){x.fillStyle='#4a1030';x.ellipse(a,b,w,w*0.75,0,0,7);x.fill();}else{x.arc(a,b-w*0.5,w,0.5,Math.PI-0.5);x.stroke();}}
function kfSchatten(x,w,b){x.fillStyle='rgba(4,2,16,.5)';x.beginPath();x.ellipse(1,b,w,w*0.32,0,0,7);x.fill();}
// ── Gegner: q = Atem −1…1, t = Bild 0…1, zu = Lidschlag ──
const KF_GEGNER={
  s1(x,q,t,zu){kfSchatten(x,8,9);kfForm(x,kfLeib(8+q*0.6,15-q*1.4,9,0.85,q),'#4fe39b');kfGlanz(x,-3.4,1,1);kfAugen(x,0.4,3.6,2.8,1.7,0,zu);kfMund(x,0.4,6.6,1.2);},
  s2(x,q,t,zu){kfSchatten(x,10,9);kfForm(x,kfLeib(9.8+q*0.6,14-q,9,0.1),'#25b3a0');kfAugen(x,0.3,3.6,3.3,1.8,0,zu);kfMund(x,0.3,7,1.5);
    kfForm(x,x=>{x.moveTo(-9.6,0.4-q);x.bezierCurveTo(-9.5,-9-q,9.5,-9-q,9.6,0.4-q);x.quadraticCurveTo(0,3.4-q,-9.6,0.4-q);},'#a8683a');   // Eichelhut
    x.strokeStyle='rgba(60,30,14,.55)';x.lineWidth=0.7;[-5,0,5].forEach(k=>{x.beginPath();x.moveTo(k*0.5,-6.4-q);x.quadraticCurveTo(k*1.2,-3-q,k*1.25,1-q);x.stroke();});
    kfForm(x,kfPoly([-1,-6-q],[-0.4,-10-q],[1.8,-10.4-q],[1.4,-6-q]),'#6e4122',{lw:0.7});},
  s3(x,q,t,zu){kfSchatten(x,13,9);kfForm(x,kfLeib(12.6+q*0.6,18-q*1.2,9,0),'#36a356',{r:19});
    [[-8,-5,3.4],[-2.5,-8.6,4],[4,-8,3.7],[8.6,-4,3]].forEach(([a,b,r])=>kfForm(x,kfEll(a,b-q*0.8,r,r*0.8),'#8fce4a',{lx:a-1,ly:b-2,r:r*1.7,lw:0.7}));   // Moospolster
    kfAugen(x,0,1.4,4,2,1,zu);x.fillStyle='#3a0f22';x.beginPath();x.ellipse(0,6,4.6,1.8,0,0,7);x.fill();x.fillStyle='#fff6da';[-2.6,2.6].forEach(k=>{x.beginPath();x.moveTo(k-1.1,7.4);x.lineTo(k,3.6);x.lineTo(k+1.1,7.4);x.fill();});},
  f(x,q,t,zu){kfSchatten(x,8,9);x.save();x.translate(0,q*0.7);[[-6,-1.6,9],[-6,2,12],[-5,5.2,8]].forEach(([a,b,l],i)=>{x.strokeStyle=['#fff3a0','#ffd23e','#ff9d2e'][i];x.globalAlpha=0.85;x.lineWidth=1.7;x.lineCap='round';x.beginPath();x.moveTo(a,b);x.lineTo(a-l*(0.75+0.25*Math.sin(t*6.28+i*2)),b+Math.sin(t*6.28+i));x.stroke();});x.globalAlpha=1;
    kfForm(x,x=>{x.moveTo(10.5,2.4);x.bezierCurveTo(8,-6,-3,-6.5,-8.4,-3);x.quadraticCurveTo(-5,1.6,-8.4,6);x.bezierCurveTo(-2,9.4,8.6,8.6,10.5,2.4);},'#ffd52e');
    kfForm(x,kfPoly([-2,-4.6],[-5.6,-11],[3.4,-5]),'#ff8a2a',{lw:0.7});kfAugen(x,4.6,0.6,2.1,1.6,1,zu);x.restore();},
  p(x,q,t,zu){kfSchatten(x,13,9);kfForm(x,kfEll(9.4+q*0.7,3.6,4.4,4.2),'#a5c08a');kfAugen(x,10.4+q*0.7,2.6,1.7,1.25,2,zu);
    [-7,0,6].forEach((k,i)=>kfForm(x,kfEll(k+Math.sin(t*6.28+i*2)*0.7,8,2.6,1.7),'#8aa873',{lw:0.7}));
    kfForm(x,x=>{x.moveTo(-12.6,6.6);x.bezierCurveTo(-13,-13.5,9.6,-13.5,9.6,6.6);x.quadraticCurveTo(-1.5,9.6,-12.6,6.6);},'#8c8fa8',{r:20});
    x.strokeStyle='rgba(28,24,52,.75)';x.lineWidth=1;x.lineJoin='round';x.beginPath();x.moveTo(-5.4,-1.4);x.lineTo(-1.5,-4.4);x.lineTo(2.4,-1.4);x.lineTo(1.4,3.4);x.lineTo(-4.4,3.4);x.closePath();x.moveTo(-1.5,-4.4);x.lineTo(-1.5,-8.4);x.moveTo(-5.4,-1.4);x.lineTo(-10.6,-3);x.moveTo(2.4,-1.4);x.lineTo(7.8,-3);x.moveTo(-4.4,3.4);x.lineTo(-7,7.6);x.moveTo(1.4,3.4);x.lineTo(4.4,7.4);x.stroke();
    x.fillStyle='#d9dcee';[[-10,4.6],[-1.5,6.4],[7.2,4.6]].forEach(([a,b])=>{x.beginPath();x.arc(a,b,0.9,0,7);x.fill();});kfGlanz(x,-5.6,-6.6,1.1);},
  t(x,q,t,zu){kfSchatten(x,12,9);[-1,1].forEach(k=>kfForm(x,X=>{X.ellipse(k*(5.2+q*0.7),1.4-k*q*0.8,6.8,7.8,k*0.14,0,7);},k<0?'#d35ae0':'#ff7ac0',{lx:k*5-3,ly:-4,r:12}));
    x.strokeStyle='#fff0ff';x.lineWidth=0.9;x.setLineDash([1.6,1.5]);x.beginPath();x.moveTo(0,-6);x.lineTo(0.6*q,8.4);x.stroke();x.setLineDash([]);
    [-1,1].forEach(k=>{kfAugen(x,k*(5.6+q*0.7),0,1.9,1.45,k<0?1:0,zu);kfMund(x,k*(5.6+q*0.7),4.6,1.1,k>0);});},
  h(x,q,t,zu){kfSchatten(x,11,9);kfForm(x,kfLeib(8.4+q*0.4,13-q,9,0),'#4e86ff');kfAugen(x,0,3.4,2.9,1.7,0,zu);kfMund(x,0,6.8,1.2);
    x.strokeStyle='#d9c08a';x.lineWidth=1.3;x.beginPath();x.moveTo(8.6,8.4);x.lineTo(8.6,-6-q);x.stroke();                                    // Schirm über allen Nachbarn
    kfForm(x,x=>{x.moveTo(-12.4,-4.6-q);x.bezierCurveTo(-10,-16-q,10,-16-q,12.4,-4.6-q);[2,1,0].forEach(i=>{const a=(i-1)*8.2;x.quadraticCurveTo(a,-1.8-q-(i===1?0:0.6),a-4.15,-4.8-q);});x.closePath();},'#7fd0ff',{ly:-13,r:17});
    x.strokeStyle='rgba(255,255,255,.75)';x.lineWidth=0.8;[-4.1,4.1].forEach(k=>{x.beginPath();x.moveTo(0,-13-q);x.quadraticCurveTo(k*0.9,-10-q,k,-4.8-q);x.stroke();});},
  j(x,q,t,zu){kfSchatten(x,10,9);[-1,1].forEach(k=>kfForm(x,kfPoly([k*3.4,-5],[k*10.8,-14.4+q],[k*8.6,-1.6]),'#ffe2b0',{lw:0.8}));
    kfForm(x,kfPoly([-9.8,-2],[-5,-7.8+q],[0,-6.6],[5,-7.8+q],[9.8,-2],[8.4,6.4],[3,9],[0,7.8],[-3,9],[-8.4,6.4]),'#ff5636',{lw:1});kfAugen(x,0,-0.4,3.7,1.9,1,zu);
    x.fillStyle='#4a0a18';x.beginPath();x.moveTo(-5,3.6);x.quadraticCurveTo(0,2.4,5,3.6);x.quadraticCurveTo(0,8.4,-5,3.6);x.fill();x.fillStyle='#fff';[-3.2,-1,1,3.2].forEach(k=>{x.beginPath();x.moveTo(k-0.9,3.3);x.lineTo(k,5.6);x.lineTo(k+0.9,3.3);x.fill();});},
  a(x,q,t,zu){const u=Math.abs(Math.sin(t*3.14))*3;kfSchatten(x,8-u*0.5,9);x.translate(0,-u);
    [-1,1].forEach(k=>{kfForm(x,X=>X.ellipse(k*3.6,-10.6,2.3,7,k*(0.22+q*0.1),0,7),'#48e0df',{lx:k*3-1,ly:-12,r:15});x.fillStyle='#ffc9de';x.beginPath();x.ellipse(k*3.7,-10.6,0.95,4.6,k*(0.22+q*0.1),0,7);x.fill();});   // Hasenohren
    kfForm(x,kfLeib(7.8,13,8.6,0),'#48e0df');kfAugen(x,0,2,2.8,1.75,0,zu);x.fillStyle='#ff7fae';x.beginPath();x.arc(0,4.6,0.9,0,7);x.fill();[-1,1].forEach(k=>kfForm(x,kfEll(k*4.6,8.6+u*0.35,2.9,1.5),'#e6fffb',{lw:0.7}));},
  r(x,q,t,zu){kfSchatten(x,10,9);kfForm(x,kfLeib(9.2+q*0.4,14.6-q,9,0),'#9a93c9');kfForm(x,X=>{X.moveTo(-9,-0.6-q);X.bezierCurveTo(-9,-8-q,9,-8-q,9,-0.6-q);X.lineTo(9,1.4-q);X.lineTo(-9,1.4-q);X.closePath();},'#5c6484',{lw:0.8});
    x.fillStyle='#ffd86a';x.fillRect(-1,-6.6-q,2,7.6);kfAugen(x,0,3.6,3.1,1.6,1,zu);},
  x(x,q,t,zu){kfSchatten(x,10,9);kfForm(x,kfLeib(9.6+q*0.8,14-q*0.6,9,0.05),'#c3e02f');[[-5.4,-1.4],[-7,3.6],[-2,-3.6]].forEach(([a,b])=>{x.fillStyle='rgba(92,120,10,.55)';x.beginPath();x.arc(a,b,1.2,0,7);x.fill();});
    kfForm(x,X=>{X.moveTo(2,-1);X.quadraticCurveTo(8,-2.4,13+q*0.5,-4.6);X.lineTo(14.4+q*0.5,4);X.quadraticCurveTo(8,4.8,2.4,6.4);X.closePath();},'#8fb51c');kfForm(x,kfEll(13.6+q*0.5,-0.3,1.9,4.5,0.14),'#4d6a08',{lw:0.8});   // Rüssel
    kfAugen(x,-0.6,-2.4,2.5,1.9,2,zu);},
  y(x,q,t,zu){kfSchatten(x,10,9);kfForm(x,kfLeib(6.8,12,9,0),'#fff1dc');kfAugen(x,0,4.2,2.4,1.5,0,zu);kfMund(x,0,7,1.1);
    kfForm(x,x=>{x.moveTo(-12,0-q);x.bezierCurveTo(-11,-13.6-q,11,-13.6-q,12,0-q);x.quadraticCurveTo(0,4-q,-12,0-q);},'#ff7f9d',{ly:-9,r:16});   // Pilzhut mit Kreuz
    x.fillStyle='#fff';x.fillRect(-1.6,-9.4-q,3.2,9);x.fillRect(-4.5,-6.5-q,9,3.2);x.beginPath();x.arc(-8.4,-2-q,1.4,0,7);x.arc(8.4,-2-q,1.4,0,7);x.fill();},
  d(x,q,t,zu){const a=Math.sin(t*6.28);kfSchatten(x,12,9);kfForm(x,kfLeib(9.6,16,9,0),'#ff9140');kfAugen(x,0,-1.6,3.1,1.8,1,zu);
    kfForm(x,x=>{x.moveTo(-8,3);x.lineTo(-6.6,10);x.quadraticCurveTo(0,12.4,6.6,10);x.lineTo(8,3);x.closePath();},'#a4362e');kfForm(x,kfEll(0,3,8,2.5),'#ffeccb',{lw:0.8});
    x.strokeStyle='#ffd86a';x.lineWidth=0.8;x.beginPath();x.moveTo(-7.4,4.8);x.lineTo(-3.6,10.8);x.lineTo(0,5.4);x.lineTo(3.6,10.8);x.lineTo(7.4,4.8);x.stroke();
    [-1,1].forEach(k=>{const w=k*a>0?-3.4:1.6;x.strokeStyle='#f4dfb6';x.lineWidth=1.5;x.lineCap='round';x.beginPath();x.moveTo(k*11,-3+w);x.lineTo(k*3.6,1.4+Math.min(0,w));x.stroke();kfForm(x,kfEll(k*11,-2.4+w,2.1,2.1),'#ff9140',{lw:0.7});});},
  w(x,q,t,zu){kfSchatten(x,11,9);kfForm(x,X=>{X.moveTo(0,-7);X.quadraticCurveTo(8,-3,10,9);[6,2,-2,-6].forEach((k,i)=>X.quadraticCurveTo(k+2,7.2+(i%2)*1.2,k,9));X.lineTo(-10,9);X.quadraticCurveTo(-8,-3,0,-7);},'#7436c9');
    x.fillStyle='#1c0b38';x.beginPath();x.ellipse(0,0.6,5,4,0,0,7);x.fill();kfAugen(x,0,0.6,2.2,1.3,3,zu);
    kfForm(x,kfEll(0,-4.4,10.4,2.7),'#46208a',{ly:-7,lw:0.8});kfForm(x,X=>{X.moveTo(-6.2,-5);X.quadraticCurveTo(-3,-12,3.4+q,-18);X.quadraticCurveTo(4.4,-10,6.2,-5);X.quadraticCurveTo(0,-3,-6.2,-5);},'#5b2aae',{ly:-13});
    x.fillStyle='#7dffcf';x.fillRect(-5.6,-7.2,11.2,1.7);x.save();x.globalAlpha=0.35;x.beginPath();x.arc(12,-0.6,3.6+q*0.5,0,7);x.fill();x.restore();x.beginPath();x.arc(12,-0.6,1.8,0,7);x.fill();},
  g(x,q,t){kfSchatten(x,10,9);[-0.9,0,0.9].forEach(w=>kfForm(x,X=>{X.save();X.translate(Math.sin(w)*7,-Math.cos(w)*7);X.rotate(w);X.moveTo(-2.6,1);X.lineTo(0,-7.6);X.lineTo(2.6,1);X.closePath();X.restore();},'#e2f8ff',{ly:-12,r:12,lw:0.7}));
    kfForm(x,kfEll(0,0.6,10+q*0.3,9.2),'#62bdf2');x.strokeStyle='rgba(255,255,255,.55)';x.lineWidth=1;x.beginPath();x.arc(0,-3,9.4,0.7,2.44);x.stroke();kfGlanz(x,-4,-4,1.2);},
  gkopf(x,q,t,zu){kfSchatten(x,13,11);[-1.2,-0.6,0,0.6,1.2].forEach(w=>kfForm(x,X=>{X.save();X.translate(Math.sin(w)*9.4,-Math.cos(w)*9);X.rotate(w);X.moveTo(-3,2);X.lineTo(0,-8.6);X.lineTo(3,2);X.closePath();X.restore();},'#f0fcff',{ly:-15,r:16,lw:0.8}));
    kfForm(x,kfEll(0,0.6,13,11.6),'#3f9ce6',{r:19});kfAugen(x,0,-2,5,2.6,1,zu);x.fillStyle='#0d2450';x.beginPath();x.ellipse(0,6.2,6,2.9+q*0.5,0,0,7);x.fill();x.fillStyle='#fff';[-3.6,-1.2,1.2,3.6].forEach(k=>{x.beginPath();x.moveTo(k-1,4);x.lineTo(k,7);x.lineTo(k+1,4);x.fill();});},
};
function kfKrone(x,a,b,g){kfForm(x,kfPoly([a-7*g,b],[a-8*g,b-7*g],[a-3.6*g,b-3.4*g],[a,b-9*g],[a+3.6*g,b-3.4*g],[a+8*g,b-7*g],[a+7*g,b]),'#ffcf3a',{lx:a-2,ly:b-6*g,r:14*g,lw:0.8});
  [['#ff5a7a',-4.2],['#7fe0ff',0],['#ff5a7a',4.2]].forEach(([f,k])=>{x.fillStyle=f;x.beginPath();x.arc(a+k*g,b-1.8*g,1.1*g,0,7);x.fill();});}
// Bosse, Zelle doppelt so groß (Füße bei y = 20)
const KF_BOSS={
  glibber(x,q,t,zu){kfSchatten(x,30,21);kfForm(x,kfLeib(28+q,39-q*2,21,0),'#63c93b',{lx:-9,ly:-8,r:40,lw:1.3});
    [[-14,8,3.6],[13,12,2.6],[17,1,3.2],[-19,15,2],[5,-11,2.2]].forEach(([a,b,r],i)=>{const y=b+Math.sin(t*6.28+i)*1.2;x.fillStyle='rgba(230,255,170,.3)';x.beginPath();x.arc(a,y,r,0,7);x.fill();x.strokeStyle='rgba(245,255,215,.7)';x.lineWidth=0.7;x.stroke();});
    kfAugen(x,0,-1,8.6,4.2,1,zu);x.fillStyle='#3b0f28';x.beginPath();x.ellipse(0,11,10,4.6+q*0.6,0,0,7);x.fill();x.fillStyle='#fff6da';[[-5.4,1],[5.4,1],[-1.8,-1],[2,-1]].forEach(([k,s])=>{x.beginPath();x.moveTo(k-1.8,11+s*4.2);x.lineTo(k,11-s*0.6);x.lineTo(k+1.8,11+s*4.2);x.fill();});
    kfGlanz(x,-13,-10,2.6);kfKrone(x,0,-15.6+q*1.8,1.35);},
  mutter(x,q,t,zu){kfSchatten(x,30,21);[[-20,13,9],[20,13,9],[0,16,8]].forEach(([a,b,r],i)=>{kfForm(x,kfEll(a+Math.sin(t*6.28+i*2),b,r,r*0.86),'#ff8fce',{lx:a-3,ly:b-4,r:r*1.7});});
    kfForm(x,X=>X.ellipse(0,-2,23+q,20-q,0,0,7),'#c23bd1',{lx:-8,ly:-12,r:36,lw:1.3});x.strokeStyle='#ffd9ff';x.lineWidth=1.3;x.setLineDash([3,2.6]);x.beginPath();x.moveTo(0,-21);x.quadraticCurveTo(3,-2,0,17);x.stroke();x.setLineDash([]);
    kfAugen(x,-9.6,-5,4,3,1,zu);kfAugen(x,9.6,-5,4,3,1,zu);kfMund(x,0,8,5,true);[[-20,12],[20,12],[0,15.6]].forEach(([a,b],i)=>kfAugen(x,a+Math.sin(t*6.28+i*2),b,2.5,1.5,0,zu));kfKrone(x,0,-19+q,1.2);},
  schatten(x,q,t,zu){kfSchatten(x,32,21);[-1,1].forEach(k=>[0,1,2].forEach(i=>kfForm(x,X=>{const w=Math.sin(t*6.28+i*1.4+k)*2.4;X.moveTo(k*14,4+i*5);X.quadraticCurveTo(k*(26+i),-8+i*9+w,k*(33-i*3),-2+i*8+w);X.quadraticCurveTo(k*26,6+i*6,k*13,12+i*4);},'#2a1650',{r:34})));
    kfForm(x,kfLeib(24+q,44-q*2,21,0.45),'#3a1d6e',{lx:-7,ly:-10,r:38,lw:1.3});x.strokeStyle='rgba(206,120,255,.6)';x.lineWidth=1.1;x.beginPath();x.moveTo(-9,15);x.lineTo(-5,8);x.lineTo(-8,3);x.moveTo(9,17);x.lineTo(12,9);x.lineTo(9,5);x.stroke();
    kfAugen(x,0,-3,7.4,4.6,3,zu);x.fillStyle='#ff9af4';x.beginPath();x.moveTo(-9,7);x.lineTo(-5,10);x.lineTo(-2.4,7.6);x.lineTo(0,11);x.lineTo(2.4,7.6);x.lineTo(5,10);x.lineTo(9,7);x.lineTo(5,14);x.lineTo(-5,14);x.fill();kfKrone(x,0,-20+q*1.6,1.15);},
  // Riese der Überlebensprobe: Fels mit Glut in den Rissen, trägt keine Krone (er ist kein Boss der Belagerung)
  riese(x,q,t,zu){const u=Math.sin(t*6.28)*2.4;kfSchatten(x,33,21);[-1,1].forEach(k=>kfForm(x,kfEll(k*29,9+k*u,8.6,8),'#8a5a4c'));
    kfForm(x,X=>{X.moveTo(-24,21);X.lineTo(-28,4);X.lineTo(-20,-15+q);X.lineTo(-5,-23+q);X.lineTo(12,-21+q);X.lineTo(25,-9);X.lineTo(27,9);X.lineTo(22,21);X.closePath();},'#9a5f4e',{lx:-9,ly:-10,r:42,lw:1.3});
    [[4,'rgba(255,110,30,.35)'],[1.6,'#ffb04a']].forEach(([d,f])=>{x.strokeStyle=f;x.lineWidth=d;x.lineCap='round';x.lineJoin='round';x.beginPath();x.moveTo(-23,6);x.lineTo(-16,12);x.lineTo(-17,20);x.moveTo(14,-20+q);x.lineTo(10,-13);x.lineTo(16,-8);x.moveTo(25,4);x.lineTo(18,10);x.lineTo(20,17);x.stroke();});
    kfAugen(x,-1,-4,7.6,4,1,zu);x.fillStyle='#ff9a3c';x.strokeStyle='#4a1410';x.lineWidth=1.2;x.beginPath();x.moveTo(-10,8);x.lineTo(-5,5);x.lineTo(0,8.4);x.lineTo(5,5);x.lineTo(9,8);x.lineTo(5,13);x.lineTo(-6,13);x.closePath();x.fill();x.stroke();},
};
// ── Helden: Umhang und Fußring in der Spielerfarbe, Art an Kopfbedeckung, Kleid und Werkzeug. s = Schritt −1…1, h = Hieb 0…1 ──
const KF_HELD={
  schmied:{kleid:'#8a4a2c',haut:'#f0b98d',kopf(x){kfForm(x,X=>{X.moveTo(-6,-9);X.quadraticCurveTo(0,1.5,6,-9);X.lineTo(5,-5.5);X.quadraticCurveTo(0,0.5,-5,-5.5);X.closePath();},'#d9632a',{lw:0.7});kfForm(x,X=>{X.moveTo(-6.6,-11);X.bezierCurveTo(-6,-18.4,6,-18.4,6.6,-11);X.closePath();},'#5d6377',{ly:-16,lw:0.8});x.fillStyle='#ffd86a';x.fillRect(-6.4,-12,12.8,1.5);},
    ding(x){x.strokeStyle='#7b4d2b';x.lineWidth=1.9;x.lineCap='round';x.beginPath();x.moveTo(0,4);x.lineTo(0,-9);x.stroke();kfForm(x,kfPoly([-5,-13],[5,-13],[5,-7.4],[-5,-7.4]),'#aab4cc',{lw:0.8});x.fillStyle='#ff9a3c';x.fillRect(3.2,-12.4,1.7,4.4);}},
  eis:{kleid:'#3e79c4',haut:'#f7d4bd',kopf(x){kfForm(x,X=>{X.moveTo(-6.6,-3.4);X.bezierCurveTo(-8.6,-19,8.6,-19,6.6,-3.4);X.lineTo(4.6,-7);X.quadraticCurveTo(0,-13.6,-4.6,-7);X.closePath();},'#d8f1ff',{ly:-15,lw:0.8});kfForm(x,kfPoly([-4.4,-14],[-3,-19.6],[-1.2,-15.4],[0,-22],[1.2,-15.4],[3,-19.6],[4.4,-14]),'#8fd8ff',{ly:-19,lw:0.7});},
    ding(x){x.strokeStyle='#dfe9ff';x.lineWidth=1.5;x.lineCap='round';x.beginPath();x.moveTo(0,8);x.lineTo(0,-10);x.stroke();kfForm(x,kfPoly([0,-19],[3.4,-13],[0,-8],[-3.4,-13]),'#7fdcff',{ly:-16,r:9,lw:0.7});}},
  kette:{kleid:'#2f3f78',haut:'#d9966a',kopf(x){kfForm(x,X=>{X.moveTo(-9.6,-10.4);X.quadraticCurveTo(-5,-19.6,0,-17);X.quadraticCurveTo(5,-19.6,9.6,-10.4);X.quadraticCurveTo(0,-13.6,-9.6,-10.4);},'#273261',{ly:-16,lw:0.8});x.strokeStyle='#ffe066';x.lineWidth=1.1;x.beginPath();x.moveTo(-8.4,-10.9);x.quadraticCurveTo(0,-14,8.4,-10.9);x.stroke();x.fillStyle='#ffe066';x.beginPath();x.moveTo(0.8,-17);x.lineTo(-1.8,-14.2);x.lineTo(0,-14.2);x.lineTo(-0.8,-11.9);x.lineTo(1.9,-14.9);x.lineTo(0.2,-14.9);x.fill();},
    ding(x){x.strokeStyle='#ffe066';x.lineWidth=1.2;[[0,2],[0.8,-1.6],[0,-5.2],[0.8,-8.8]].forEach(([a,b],i)=>{x.beginPath();x.ellipse(a,b,i%2?1.1:1.9,2.5,0,0,7);x.stroke();});kfForm(x,X=>{X.moveTo(0,-18);X.lineTo(1.4,-13);X.quadraticCurveTo(5,-12.6,5.4,-15.4);X.quadraticCurveTo(6.4,-9,0,-9);X.quadraticCurveTo(-6.4,-9,-5.4,-15.4);X.quadraticCurveTo(-5,-12.6,-1.4,-13);X.closePath();},'#f0f4ff',{ly:-14,r:9,lw:0.7});}},
  schild:{kleid:'#6d74b8',haut:'#e8b08c',kopf(x){kfForm(x,X=>{X.moveTo(-6.8,-4.4);X.bezierCurveTo(-8,-19,8,-19,6.8,-4.4);X.lineTo(4.4,-4.4);X.lineTo(4.4,-9.4);X.lineTo(-4.4,-9.4);X.lineTo(-4.4,-4.4);X.closePath();},'#c9d2f2',{ly:-14,lw:0.8});kfForm(x,X=>{X.moveTo(-1,-15);X.quadraticCurveTo(-1,-22,-7,-20.6);X.quadraticCurveTo(-4,-18,-3,-14.6);X.closePath();},'#ff7a9c',{ly:-20,lw:0.7});},
    ding(x){kfForm(x,X=>{X.moveTo(-6,-7.4);X.quadraticCurveTo(0,-10,6,-7.4);X.quadraticCurveTo(6.6,3,0,7.4);X.quadraticCurveTo(-6.6,3,-6,-7.4);},'#b8c4ff',{ly:-5,r:12,lw:0.9});x.fillStyle='#ffd86a';x.fillRect(-0.9,-6,1.8,10);x.fillRect(-4,-3.2,8,1.8);}},
  laterne:{kleid:'#a14f8c',haut:'#f3c3a4',kopf(x){kfForm(x,X=>{X.moveTo(-6.8,-3);X.bezierCurveTo(-9,-17,-2,-18,4,-21.6);X.bezierCurveTo(4.6,-17,8,-14,6.8,-3);X.lineTo(4.4,-6.4);X.quadraticCurveTo(0,-13,-4.4,-6.4);X.closePath();},'#ff9ed8',{ly:-14,lw:0.8});},
    ding(x){x.strokeStyle='#8a5a34';x.lineWidth=1.5;x.lineCap='round';x.beginPath();x.moveTo(0,7);x.lineTo(0,-11);x.lineTo(4,-11);x.stroke();x.fillStyle='rgba(255,226,130,.3)';x.beginPath();x.arc(4,-5.6,6.6,0,7);x.fill();kfForm(x,X=>X.roundRect?X.roundRect(1.4,-9,5.2,6.6,1.6):X.rect(1.4,-9,5.2,6.6),'#ffe08a',{lx:4,ly:-6,r:7,lw:0.8});}},
};
function kfHeld(x,art,farbe,s,h,zu){const H=KF_HELD[art];if(!H)return;const u=Math.abs(s)*1.1,F=/^#[0-9a-f]{6}$/i.test(farbe)?farbe:'#8fa3b8';
  x.save();[-1,1].forEach(k=>kfForm(x,kfEll(k*2.7+k*s*0.4,9-Math.max(0,k*s)*2,2.3,1.6),'#39304f',{lw:0.7}));x.translate(0,-u);
  kfForm(x,X=>{X.moveTo(-4,-4);X.quadraticCurveTo(-9.6-s,2,-8.6-s*1.6,8.4);X.quadraticCurveTo(0,10.6,8.6-s*1.6,8.4);X.quadraticCurveTo(9.6-s,2,4,-4);X.closePath();},F,{r:16});        // Umhang = Spielerfarbe
  kfForm(x,X=>{X.moveTo(-3.8,-3);X.lineTo(-5,7.4);X.quadraticCurveTo(0,9,5,7.4);X.lineTo(3.8,-3);X.closePath();},H.kleid,{r:12,lw:0.7});x.fillStyle='rgba(255,216,106,.95)';x.fillRect(-4.6,3,9.2,1.3);
  const D=()=>{x.save();x.translate(7.6,2);x.rotate(0.22+(h>0?-0.9+Math.sin(h*Math.PI*0.5)*2.4:s*0.12));H.ding(x);x.restore();kfForm(x,kfEll(7.2,2.6,1.8,1.8),H.haut,{lw:0.7});};
  if(art!=='schild')D();
  kfForm(x,kfEll(0,-8,5.7,5.5),H.haut,{ly:-10,r:10,lw:0.8});kfAugen(x,0.7,-7.4,2.2,1.2,0,zu);H.kopf(x);if(art==='schild')D();x.restore();}
// ── Bogen: 8 Bilder je Figur, einmal gemalt ──
// Bögen: d Trommler, w Hexer; r Schildschleimi trägt sein Schild über gKoop.zeichneSchild
const KF_N=8;
// Enge Zellen [links, oben, Breite, Höhe] je Figur in Welteinheiten, gemessen über alle Bilder: leere Ränder kosten Zeichenzeit.
// Wer eine Figur ändert, misst neu (ein Bild darf nicht über den Rand ragen, Probe _tests/koop_gefuehl_probe.py F1).
const KF_MASS={s1:[-11,-7,22,23],s2:[-13,-11,26,28],s3:[-16,-12,32,30],f:[-20,-11,33,27],p:[-15,-8,32,26],t:[-15,-7,30,24],h:[-15,-14,30,31],j:[-13,-15,26,32],a:[-10,-20,20,36],r:[-12,-7,24,24],x:[-13,-5,32,22],y:[-15,-11,30,28],d:[-15,-7,30,24],w:[-13,-18,31,35],g:[-14,-14,28,31],gkopf:[-19,-17,38,37],bglibber:[-32,-24,64,64],bmutter:[-33,-25,65,65],bschatten:[-36,-26,72,67],hschmied:[-13,-17,37,33],heis:[-13,-22,42,38],hkette:[-13,-18,41,34],hschild:[-13,-21,32,37],hlaterne:[-13,-22,35,40]};
KF_MASS.briese=[-40,-19,80,60];
const Kf={
  lager:{},res:4,
  bogen(key,R,n,mal,spiegel){let c=this.lager[key];if(c)return c;const r=this.res,zb=Math.ceil(R[2]*r),zh=Math.ceil(R[3]*r);c=kfLeinwand(zb*n,spiegel?2*zh:zh);if(!c)return null;const x=c.getContext('2d');
    for(let i=0;i<n;i++){x.save();x.beginPath();x.rect(i*zb,0,zb,zh);x.clip();x.setTransform(r,0,0,r,i*zb-R[0]*r,-R[1]*r);mal(x,i);x.restore();}
    if(spiegel)for(let i=0;i<n;i++){x.setTransform(-1,0,0,1,(i+1)*zb,zh);x.drawImage(c,i*zb,0,zb,zh,0,0,zb,zh);}   // zweite Zeile: nach links gespiegelt, spart im Spiel save und scale
    c.zb=zb;c.zh=zh;c.n=n;c.R=R;return this.lager[key]=c;},
  gegner(a){const k=KF_GEGNER[a]?a:'s1',M=KF_GEGNER[k];return this.lager[k]||this.bogen(k,KF_MASS[k],KF_N,(x,i)=>{x.translate(0,3);M(x,Math.sin(i/KF_N*6.283),i/KF_N,i===KF_N-1&&k!=='g');},true);},
  boss(a){const M=KF_BOSS[a];return this.lager['b'+a]||this.bogen('b'+a,KF_MASS['b'+a],KF_N,(x,i)=>{x.translate(0,8);M(x,Math.sin(i/KF_N*6.283),i/KF_N,i===KF_N-1);});},
  // 0–3 Schritt, 4–6 Hieb, 7 Lidschlag im Stand
  held(a,f){return this.lager['h'+a+f]||this.bogen('h'+a+f,KF_MASS['h'+a],8,(x,i)=>{x.translate(0,3);kfHeld(x,a,f,i<4?[0,1,0,-1][i]:0,i>3&&i<7?(i-3)/3:0,i===7);},true);},
  // Abbild des Spiegelkampfs: derselbe Held, violett verdunkelt
  abbild(a){const k='x'+a;if(this.lager[k])return this.lager[k];const c=this.bogen(k,KF_MASS['h'+a],8,(x,i)=>{x.translate(0,3);kfHeld(x,a,'#4a2a90',i<4?[0,1,0,-1][i]:0,i>3&&i<7?(i-3)/3:0,i===7);},true);if(!c)return null;
    const x=c.getContext('2d');x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='source-atop';x.fillStyle='rgba(34,8,84,.62)';x.fillRect(0,0,c.width,c.height);x.globalCompositeOperation='source-over';return c;},
  // Bild nr bei (a,b), g mal Normalmaß; li = nach links schauen; sx, sy Stauchung um die Fußlinie
  male(x,c,nr,a,b,g,li,sx,sy){if(!c)return false;const i=((nr%c.n)+c.n)%c.n,R=c.R;
    if(!sx){x.drawImage(c,i*c.zb,li?c.zh:0,c.zb,c.zh,a+(li?-R[0]-R[2]:R[0])*g,b+R[1]*g,R[2]*g,R[3]*g);return true;}
    x.save();x.translate(a,b+9*g);x.scale((li?-1:1)*(sx||1),sy||1);x.drawImage(c,i*c.zb,0,c.zb,c.zh,R[0]*g,(R[1]-9)*g,R[2]*g,R[3]*g);x.restore();return true;},
};
// ── Boden: je Phase einmal gemalt (2 Punkte je Welteinheit). Ring 1 Platz, Ring 2 und 3 mit eigenem Gelände ──
function kfZufall(s){return()=>(s=(s*16807)%2147483647)/2147483647;}
const KF_RING=['#3a3560','#27434c','#422d58'],KF_STEIN=['#5b5488','#4c4676','#6a619a'];
function kfRand(x,R,ein,zf){const n=26,P=[],W=R[2]-R[0]-2*ein,H=R[3]-R[1]-2*ein,cx=(R[0]+R[2])/2,cy=(R[1]+R[3])/2;                     // weiches, unregelmäßiges Rechteck
  for(let i=0;i<n;i++){const w=i/n*6.2832,c=Math.cos(w),s=Math.sin(w),k=1/Math.pow(Math.pow(Math.abs(c),5)+Math.pow(Math.abs(s),5),0.2),v=1-zf()*0.05;P.push([cx+c*k*W/2*v,cy+s*k*H/2*v]);}
  x.beginPath();for(let i=0;i<=n;i++){const a=P[i%n],b=P[(i+1)%n],m=[(a[0]+b[0])/2,(a[1]+b[1])/2];i?x.quadraticCurveTo(a[0],a[1],m[0],m[1]):x.moveTo(m[0],m[1]);}x.closePath();}
function kfFels(x,[fx,fy,fb,fh]){const f='#6d6794',cx=fx+fb/2,u=fy+fh;
  x.fillStyle='rgba(6,3,20,.45)';x.beginPath();x.ellipse(cx+3,u-3,fb*0.62,fh*0.26,0,0,7);x.fill();
  const F=(p,c)=>{x.beginPath();p.forEach(([a,b],i)=>i?x.lineTo(fx+a*fb,fy+b*fh):x.moveTo(fx+a*fb,fy+b*fh));x.closePath();x.fillStyle=c;x.fill();};
  const um=[[0.02,0.62],[0.1,0.16],[0.36,-0.12],[0.7,-0.1],[0.95,0.2],[1,0.7],[0.84,0.97],[0.2,1]];
  F(um,f);F([[0.1,0.16],[0.36,-0.12],[0.7,-0.1],[0.6,0.3],[0.28,0.4]],kfMix(f,'#ffffff',0.34));F([[0.7,-0.1],[0.95,0.2],[0.78,0.5],[0.6,0.3]],kfMix(f,'#ffffff',0.12));
  F([[0.95,0.2],[1,0.7],[0.84,0.97],[0.62,0.98],[0.78,0.5]],kfMix(f,'#140a30',0.5));F([[0.28,0.4],[0.6,0.3],[0.78,0.5],[0.62,0.98],[0.36,0.99]],kfMix(f,'#140a30',0.22));
  F(um,'rgba(0,0,0,0)');x.strokeStyle='#1a1334';x.lineWidth=1.1;x.lineJoin='round';x.stroke();
  x.fillStyle='#49b08a';[[0.2,0.06,4.6],[0.36,-0.08,5.4],[0.55,-0.1,4]].forEach(([a,b,r])=>{x.beginPath();x.ellipse(fx+a*fb,fy+b*fh+1,r,r*0.55,0,0,7);x.fill();});}
function kfPilz(x,a,b,g,f){x.fillStyle=f+'22';x.beginPath();x.arc(a,b-2*g,9*g,0,7);x.fill();x.fillStyle='#d9d2f2';x.fillRect(a-0.7*g,b-2.6*g,1.4*g,3*g);x.fillStyle=f;x.beginPath();x.ellipse(a,b-2.6*g,3*g,2.1*g,0,Math.PI,0);x.fill();x.fillStyle='rgba(255,255,255,.6)';x.beginPath();x.arc(a-0.9*g,b-3.6*g,0.5*g,0,7);x.fill();}
function kfSplitter(x,a,b,g,f){[[-2.2,-5,-0.35],[1.6,-8,0.12],[3.8,-4.4,0.5]].forEach(([k,h,w])=>{x.save();x.translate(a+k*g,b);x.rotate(w);x.fillStyle=f;x.beginPath();x.moveTo(-1.6*g,0);x.lineTo(-1.4*g,h*0.75*g);x.lineTo(0,h*g);x.lineTo(1.5*g,h*0.7*g);x.lineTo(1.6*g,0);x.fill();x.fillStyle='rgba(255,255,255,.35)';x.beginPath();x.moveTo(-1.6*g,0);x.lineTo(-1.4*g,h*0.75*g);x.lineTo(0,h*g);x.lineTo(0,0);x.fill();x.restore();});}
function kfGras(x,a,b,g,f){x.strokeStyle=f;x.lineWidth=0.9*g;x.lineCap='round';x.beginPath();[-1.8,0,1.8].forEach(k=>{x.moveTo(a+k*0.5*g,b);x.quadraticCurveTo(a+k*0.7*g,b-2*g,a+k*1.5*g,b-(4-Math.abs(k)*0.5)*g);});x.stroke();}
function kfBoden(x,ph,fels){const R=KP_RAND[ph],cx=KP_W/2,cy=KP_H/2,zf=kfZufall(4711),W=R[2]-R[0],H=R[3]-R[1];
  for(let k=ph;k>=1;k--){const Q=KP_RAND[k],z2=kfZufall(100+k),innen=(a,b)=>k>1&&a>KP_RAND[k-1][0]-4&&a<KP_RAND[k-1][2]+4&&b>KP_RAND[k-1][1]-4&&b<KP_RAND[k-1][3]+4;
    if(k===ph){x.fillStyle=KF_RING[k-1];x.beginPath();x.rect(Q[0]-24,Q[1]-24,Q[2]-Q[0]+48,Q[3]-Q[1]+48);x.fill();}
    else{x.save();x.translate(0,3);kfRand(x,Q,-2,kfZufall(7*k));x.fillStyle='rgba(10,5,26,.6)';x.fill();x.restore();kfRand(x,Q,0,kfZufall(7*k));x.fillStyle=KF_RING[k-1];x.fill();x.strokeStyle='rgba(150,130,210,.22)';x.lineWidth=2;x.stroke();}   // Stufe zwischen den Ringen
    x.save();x.clip();
    for(let i=0;i<60*k;i++){const a=Q[0]+z2()*(Q[2]-Q[0]),b=Q[1]+z2()*(Q[3]-Q[1]),r=14+z2()*34;x.fillStyle=z2()<0.5?'rgba(255,255,255,.022)':'rgba(8,4,30,.07)';x.beginPath();x.ellipse(a,b,r,r*0.6,z2()*3,0,7);x.fill();}   // Flecken
    if(k===1)for(let i=0;i<150;i++){const a=Q[0]+z2()*(Q[2]-Q[0]),b=Q[1]+z2()*(Q[3]-Q[1]),r=5+z2()*9,n=5+Math.floor(z2()*3),w0=z2()*6;if(Math.hypot(a-cx,b-cy)<100)continue;   // Steinplatten
        x.beginPath();for(let q=0;q<n;q++){const w=w0+q/n*6.283,rr=r*(0.8+z2()*0.35);q?x.lineTo(a+Math.cos(w)*rr*1.3,b+Math.sin(w)*rr*0.8):x.moveTo(a+Math.cos(w)*rr*1.3,b+Math.sin(w)*rr*0.8);}x.closePath();x.fillStyle=kfMix(KF_RING[0],KF_STEIN[i%3],0.32);x.fill();x.strokeStyle='rgba(20,14,44,.45)';x.lineWidth=0.9;x.stroke();}
    const deko=(n,f)=>{for(let i=0;i<n;i++){const a=Q[0]+8+z2()*(Q[2]-Q[0]-16),b=Q[1]+8+z2()*(Q[3]-Q[1]-16);if(innen(a,b)||Math.hypot(a-cx,(b-cy)*1.1)<104)continue;f(a,b,0.8+z2()*0.6,i);}};
    if(k===1){deko(90,(a,b,g)=>kfGras(x,a,b,g*0.8,'#3f6f74'));deko(9,(a,b,g)=>kfPilz(x,a,b,g*0.8,'#5fcbb8'));}
    if(k===2){deko(620,(a,b,g,i)=>kfGras(x,a,b,g,i%3?'#37685f':'#4c8a74'));deko(60,(a,b,g,i)=>kfPilz(x,a,b,g*0.95,i%2?'#5fcbb8':'#d9975f'));}
    if(k===3){deko(260,(a,b,g,i)=>{x.fillStyle=i%2?'rgba(20,10,40,.4)':'rgba(150,110,190,.22)';x.beginPath();x.ellipse(a,b,3*g,1.6*g,0,0,7);x.fill();});deko(80,(a,b,g,i)=>kfSplitter(x,a,b,g*1.05,i%3?'#7a52b8':'#a8579c'));}
    x.restore();}
  // Platz um den Kristall: gepflasterte Ringe
  x.fillStyle='rgba(8,4,26,.45)';x.beginPath();x.ellipse(cx+2,cy+4,98,92,0,0,7);x.fill();x.fillStyle='#231d42';x.beginPath();x.ellipse(cx,cy,97,90,0,0,7);x.fill();
  [[36,52,16],[53.4,68,22],[69.4,82,27],[83.4,96,32]].forEach(([r0,r1,n],q)=>{for(let i=0;i<n;i++){const w0=(i+(q%2)*0.5)/n*6.2832+0.012,w1=(i+1+(q%2)*0.5)/n*6.2832-0.012,f=KF_STEIN[Math.floor(zf()*3)];
    const weg=(a,b)=>{x.beginPath();for(let s=0;s<=4;s++){const w=w0+(w1-w0)*s/4;x[s?'lineTo':'moveTo'](cx+Math.cos(w)*b,cy+Math.sin(w)*b*0.93);}for(let s=4;s>=0;s--){const w=w0+(w1-w0)*s/4;x.lineTo(cx+Math.cos(w)*a,cy+Math.sin(w)*a*0.93);}x.closePath();};
    weg(r0,r1);x.fillStyle=kfMix(f,'#2a2350',zf()*0.35);x.fill();weg(r0+0.8,r1-0.8);x.strokeStyle='rgba(255,255,255,.1)';x.lineWidth=0.8;x.stroke();}});
  x.lineCap='round';for(let i=0;i<7;i++){let w=i/7*6.283+0.3,r=30,a=cx+Math.cos(w)*r,b=cy+Math.sin(w)*r*0.93;const P=[[a,b]];while(r<110+i%3*26){r+=9;w+=(zf()-0.5)*0.24;P.push([cx+Math.cos(w)*r,cy+Math.sin(w)*r*0.93]);}   // Kristalladern im Stein
    [[5,'rgba(150,100,255,.12)'],[2.2,'rgba(170,120,255,.3)'],[0.8,'rgba(220,190,255,.55)']].forEach(([d,f])=>{x.strokeStyle=f;x.lineWidth=d;x.beginPath();P.forEach((p,j)=>j?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.stroke();});}
  const g=x.createRadialGradient(cx,cy,20,cx,cy,190);g.addColorStop(0,'rgba(190,140,255,.42)');g.addColorStop(0.5,'rgba(130,90,230,.14)');g.addColorStop(1,'rgba(130,90,230,0)');x.fillStyle=g;x.fillRect(cx-200,cy-200,400,400);
  const v=x.createRadialGradient(cx,cy,Math.min(W,H)*0.42,cx,cy,Math.hypot(W,H)*0.56);v.addColorStop(0,'rgba(8,4,26,0)');v.addColorStop(1,'rgba(8,4,26,.62)');x.fillStyle=v;x.fillRect(R[0]-24,R[1]-24,W+48,H+48);
  (fels||[]).forEach(f=>kfFels(x,f));}
Kf.boden=function(ph,fels){const key='boden'+ph+(fels||[]).length;if(this.lager[key])return this.lager[key];for(const k in this.lager)if(k.startsWith('boden'))delete this.lager[k];
  const R=KP_RAND[ph],r=2,c=kfLeinwand((R[2]-R[0]+48)*r,(R[3]-R[1]+48)*r);if(!c)return null;const x=c.getContext('2d');x.setTransform(r,0,0,r,(24-R[0])*r,(24-R[1])*r);kfBoden(x,ph,fels);return this.lager[key]=c;};
// Boden zeichnen: ruht die Kamera, liegt er fertig in Gerätepixeln bereit und wird nur kopiert (Strecken kostete je Bild ein Drittel der Zeit).
// Wackelt das Bild (Saft), wird dieselbe Kopie verschoben; ihr Rand von KF_RAND Einheiten deckt das. Gestreckt wird nur, solange die Kamera wandert.
const KF_RAND=22;
Kf.bodenMalen=function(x,cv,V,R,ph,fels){const B=this.boden(ph,fels);if(!B)return;const W=R[2]-R[0]+48,H=R[3]-R[1]+48,k=cv.width/V.w,m=Math.ceil(KF_RAND*k),key=[cv.width,V.x.toFixed(2),V.y.toFixed(2),V.w.toFixed(2),ph].join();
  const F=this.fertig||(this.fertig={key:'',n:0,c:null});if(F.neu!==key){F.neu=key;F.n=0;}else F.n++;
  if(F.key===key&&F.c&&F.B===B&&typeof x.getTransform==='function'){const T=x.getTransform();x.save();x.setTransform(1,0,0,1,0,0);x.drawImage(F.c,Math.round(T.e+V.x*k)-m,Math.round(T.f+V.y*k)-m);x.restore();return;}
  x.fillStyle='#15102c';x.fillRect(V.x-30,V.y-30,V.w+60,V.w*KP_H/KP_W+60);x.drawImage(B,R[0]-24,R[1]-24,W,H);
  if(F.n>4){const b=cv.width+2*m,h=cv.height+2*m,c=F.c&&F.c.width===b&&F.c.height===h?F.c:kfLeinwand(b,h);if(!c)return;const y=c.getContext('2d');y.setTransform(1,0,0,1,0,0);y.fillStyle='#15102c';y.fillRect(0,0,b,h);y.setTransform(k,0,0,k,m-V.x*k,m-V.y*k);y.drawImage(B,R[0]-24,R[1]-24,W,H);F.c=c;F.key=key;F.B=B;}};
// Einzelbild (z × z Welteinheiten, Ursprung Mitte), einmal gemalt
Kf.bild=function(key,z,mal){return this.lager['e'+key]||this.bogen('e'+key,[-z/2,-z/2,z,z],1,x=>mal(x));};
Kf.setze=function(x,c,a,b,z){if(c)x.drawImage(c,a-z/2,b-z/2,z,z);return !!c;};
// Weicher Lichtfleck: ersetzt shadowBlur in der Schleife
Kf.schein=function(x,a,b,r,f,al){const c=this.lager['l'+f]||(()=>{const c=kfLeinwand(64,64);if(!c)return null;const y=c.getContext('2d'),g=y.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,f);g.addColorStop(0.35,f+'88');g.addColorStop(1,f+'00');y.fillStyle=g;y.fillRect(0,0,64,64);return this.lager['l'+f]=c;})();
  if(!c)return;const v=x.globalAlpha;x.globalAlpha=v*al;x.drawImage(c,a-r,b-r,2*r,2*r);x.globalAlpha=v;};
// Bögen in ruhigen Momenten vormalen (je Aufruf einer), damit der erste Auftritt einer Art nicht hakt
Kf.vorwaermen=function(){const n=Object.keys(KF_GEGNER).find(a=>!this.lager[a]);if(n)this.gegner(n);return !n;};
Kf.leeren=function(){this.lager={};this.fertig=null;};
// Kristall auf seinem Sockel. kq = Anteil Leben, t = Zeit in s, hit = 1…0 nach einem Treffer
function kfKristall(x,kq,t,ruhig,hit){const cx=KP_W/2+(hit>0&&!ruhig?Math.sin(hit*26)*2.2*hit:0),cy=KP_H/2,u=ruhig?0:Math.sin(t*1.6)*1.4,z=kq>0.25?['#f3e6ff','#c79bff','#8a4fe0','#5a2bb0']:['#fff0c8','#ffc27a','#e07a4f','#a03f3f'];
  x.save();x.fillStyle='rgba(6,2,20,.45)';x.beginPath();x.ellipse(cx+1.5,cy+15,25,10,0,0,7);x.fill();
  Kf.setze(x,Kf.bild('sockel',60,x=>{kfForm(x,X=>{X.moveTo(-23,7);X.lineTo(23,7);X.lineTo(19,17);X.lineTo(-19,17);X.closePath();},'#6d6794',{lx:-8,ly:6,r:34});kfForm(x,kfEll(0,7,23,7.4),'#8c84ba',{lx:-9,ly:3,r:34});}),cx,cy,60);
  Kf.schein(x,cx,cy-8,40,kq>0.25?'#c896ff':'#ffa070',0.5+0.07*u);
  const r=kq>=0.98?0:kq>=0.8?1:kq>=0.55?2:kq>=0.3?3:4;                                                     // Risse in vier Stufen
  const stein=(x,a,b,w,h,n)=>{x.save();x.translate(a,b);x.rotate(n);const P=(p,f)=>{x.beginPath();p.forEach(([i,j],q)=>q?x.lineTo(i*w,-j*h):x.moveTo(i*w,-j*h));x.closePath();x.fillStyle=f;x.fill();};const um=[[-0.55,0],[-1,0.62],[0,1],[1,0.6],[0.55,0]];
    P(um,z[1]);P([[-0.55,0],[-1,0.62],[-0.3,0.56],[-0.2,0]],z[2]);P([[-1,0.62],[0,1],[-0.3,0.56]],z[0]);P([[-0.3,0.56],[0.36,0.54],[0.22,0],[-0.2,0]],kfMix(z[1],z[0],0.4));P([[1,0.6],[0.55,0],[0.22,0],[0.36,0.54]],z[3]);
    P(um,'rgba(0,0,0,0)');x.strokeStyle='#2a1158';x.lineWidth=1;x.lineJoin='round';x.stroke();
    if(r>1){x.strokeStyle='rgba(30,8,60,.8)';x.lineWidth=0.9;x.beginPath();x.moveTo(-0.5*w,-0.5*h);x.lineTo(-0.1*w,-0.42*h);x.lineTo(0,-0.2*h);if(r>2){x.moveTo(0.7*w,-0.62*h);x.lineTo(0.3*w,-0.5*h);x.lineTo(0.4*w,-0.24*h);x.lineTo(0.1*w,-0.1*h);}if(r>3){x.moveTo(-0.1*w,-0.9*h);x.lineTo(0.1*w,-0.7*h);x.lineTo(-0.1*w,-0.55*h);}x.stroke();}x.restore();};
  const f=kq>0.25?'v':'r',S=()=>{Kf.setze(x,Kf.bild('kseite'+f+r,48,x=>{stein(x,-13,14,5.4,20,-0.32);stein(x,13,14,5.8,23,0.28);}),cx,cy-7,48);Kf.setze(x,Kf.bild('kmitte'+f+r,50,x=>stein(x,0,24,12,45,0)),cx,cy-15+u*0.4,50);};S();
  if(hit>0){x.globalCompositeOperation='lighter';x.globalAlpha=hit*0.8;S();}x.restore();}
// Händler: Stand mit Laterne und vermummtem Händler
function kfHaendler(x){x.fillStyle='rgba(4,2,16,.5)';x.beginPath();x.ellipse(1,14,22,6,0,0,7);x.fill();
  kfForm(x,X=>{X.moveTo(-5,-9);X.quadraticCurveTo(0,-14.6,5,-9);X.quadraticCurveTo(8,-2,7.6,6);X.lineTo(-7.6,6);X.quadraticCurveTo(-8,-2,-5,-9);},'#3f8f86',{r:14});x.fillStyle='#160a26';x.beginPath();x.ellipse(0,-5,3.9,4.2,0,0,7);x.fill();kfAugen(x,0,-5,1.8,1.05,0);
  [-1,1].forEach(k=>kfForm(x,kfPoly([k*16-1.2,-14],[k*16+1.2,-14],[k*16+1.2,13],[k*16-1.2,13]),'#8a5a34',{lw:0.6}));
  kfForm(x,kfPoly([-18,3],[18,3],[17,14],[-17,14]),'#a56a38',{lx:-6,ly:4,r:32});x.strokeStyle='rgba(50,24,10,.6)';x.lineWidth=0.8;[-9,0,9].forEach(k=>{x.beginPath();x.moveTo(k,4);x.lineTo(k*0.95,13.4);x.stroke();});
  for(let i=0;i<6;i++)kfForm(x,X=>{const a=-20+i*6.7;X.moveTo(a+1.4,-19);X.lineTo(a+5.6,-19);X.lineTo(a+6.7,-11);X.quadraticCurveTo(a+3.35,-7.4,a,-11);X.closePath();},i%2?'#f6e7c4':'#e0563f',{lx:-20+i*6.7+2,ly:-18,r:14,lw:0.6});
  kfForm(x,kfEll(-9,1.6,2.4,2.8),'#ff6f91',{lw:0.6});kfForm(x,kfPoly([6,-2],[10,-2],[11.6,3],[4.4,3]),'#6fc3ff',{lw:0.6});kfForm(x,kfEll(1,2,2.6,1.7),'#ffd86a',{lw:0.6});}
// Altar der Prüfungen: achteckige Platte aus dunklem Stein, Goldrand, Krone als Einlage
function kfAltar(x){const E=(r,h)=>{for(let i=0;i<8;i++){const a=i*Math.PI/4+Math.PI/8;x[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r+h);}x.closePath();};const r=KP_ALTAR.r;
  x.fillStyle='rgba(4,2,16,.55)';x.beginPath();E(r+3,5);x.fill();x.fillStyle='#4a3216';x.beginPath();E(r+1,3);x.fill();
  kfForm(x,()=>E(r,0),'#c9973a',{lx:-r*0.4,ly:-r*0.5,r:r*2.2});kfForm(x,()=>E(r-4,0),'#4b3f78',{lx:-r*0.4,ly:-r*0.5,r:r*2});
  x.strokeStyle='rgba(255,216,106,.75)';x.lineWidth=0.9;for(let i=0;i<8;i++){const a=i*Math.PI/4+Math.PI/8;x.beginPath();x.moveTo(Math.cos(a)*(r-6),Math.sin(a)*(r-6));x.lineTo(Math.cos(a)*(r-11),Math.sin(a)*(r-11));x.stroke();}}
// Nest: Ring aus Wurzeln und Steinen, drei Eier. offen = rot glühend, Eier mit Sprung
function kfNest(x,offen){kfSchatten(x,22,12);if(offen)Kf.schein(x,0,1,30,'#ff4a3a',0.75);
  kfForm(x,X=>{X.moveTo(-21,11);X.quadraticCurveTo(-23,-3,-12,-7);X.quadraticCurveTo(0,-11,12,-7);X.quadraticCurveTo(23,-3,21,11);X.quadraticCurveTo(0,16,-21,11);X.closePath();},offen?'#7a3040':'#6b5136',{r:32});
  [[-8,-3,5.4],[8,-3,5.4],[0,-8,6]].forEach(([a,b,g])=>{kfForm(x,X=>{X.moveTo(a,b-g*1.45);X.bezierCurveTo(a+g*0.9,b-g*1.2,a+g*1.15,b+g*0.95,a,b+g);X.bezierCurveTo(a-g*1.15,b+g*0.95,a-g*0.9,b-g*1.2,a,b-g*1.45);X.closePath();},offen?'#ff8f78':'#b9e88f',{lx:a-1.5,ly:b-3,r:g*2.2,lw:0.8});
    if(offen){x.strokeStyle='#5a1022';x.lineWidth=1;x.beginPath();x.moveTo(a-g*0.7,b-1.6);x.lineTo(a-g*0.2,b+0.6);x.lineTo(a+g*0.2,b-1.8);x.lineTo(a+g*0.7,b+0.2);x.stroke();}else{x.fillStyle='rgba(50,90,40,.55)';[[-1.6,-1],[1.8,1.4],[0.6,-3.6]].forEach(([i,j])=>{x.beginPath();x.arc(a+i,b+j,1,0,7);x.fill();});}});
  for(let i=0;i<7;i++){const a=-18+i*6,h=(i%2)*2;kfForm(x,kfPoly([a-4,12-h],[a-3,4-h],[a+2.6,3.4-h],[a+4,11.6-h]),i%2?(offen?'#5b2636':'#574c7e'):(offen?'#8c3a44':'#7c6242'),{lw:0.7});}}
