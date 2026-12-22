/* ═ stern.js · Bild: Planet, Tore, Brocken, Ringe, Kapsel, Loch, Station, Ladung, Schein (Runde 2, 22.12.2026)
   Reines Zeichnen in Feldpunkten (320 × 320), keine Regeln, nichts davon geht ins Netz. gStern übernimmt alles mit ...SF_BILD.
   Licht kommt überall von oben links. Planet und Schein liegen einmal gemalt in kleinen eigenen Leinwänden, je Bild wird nur
   kopiert. Kein shadowBlur und kein Bild über den ganzen Schirm: Das kostete im WebKit 10 bis 17 ms. */
const SF_TIEF=30;                                       // Tiefe eines Tores in Streckeneinheiten
const SF_PLANET={Startbahn:['#6fb7ff','#2b4f9e','#101c46'],Frachtroute:['#ffc78a','#a65a3a','#36162a'],'Asteroidengürtel':['#d9b8a0','#7a5148','#251827'],
  Rettung:['#8ff0d0','#2b8a86','#0c2c44'],Kometenjagd:['#d3b3ff','#6a48b8','#1f1450'],Bonus:['#ffe08a','#b8742c','#3a1a30']};
const sfGemalt={};
function sfMalen(name,gr,fn){                           // einmal malen, dann nur noch kopieren
  let c=sfGemalt[name];if(c)return c;
  c=document.createElement('canvas');c.width=c.height=gr;
  const x=c.getContext&&c.getContext('2d');if(!x)return null;fn(x,gr);return sfGemalt[name]=c;}   // ohne Leinwand (Prüfstand in Node): nichts zeichnen
function sfSchein(farbe){return sfMalen('schein'+farbe,64,(x,g)=>{const v=x.createRadialGradient(32,32,1,32,32,31);v.addColorStop(0,farbe);v.addColorStop(0.3,farbe+'cc');v.addColorStop(0.65,farbe+'44');v.addColorStop(1,farbe+'00');x.globalAlpha=0.8;x.fillStyle=v;x.fillRect(0,0,g,g);});}
function sfPlanet(L,gr){                                // gr = Bildpunkte: im Raum genau die gezeigte Größe, dann kostet das Kopieren fast nichts
  const [hell,mittel,dunkel]=SF_PLANET[L.kapitel]||SF_PLANET.Startbahn;
  return sfMalen('planet'+L.id+'_'+gr,gr,(x)=>{const f=gr/256;x.scale(f,f);
    const rnd=sfRnd(sfSeed('planet'+L.id)),R=100,M=128;
    let v=x.createRadialGradient(M,M,R*0.96,M,M,R*1.24);v.addColorStop(0,mittel);v.addColorStop(1,'rgba(0,0,0,0)');   // Lufthülle
    x.globalAlpha=0.55;x.fillStyle=v;x.beginPath();x.arc(M,M,R*1.25,0,6.283);x.fill();x.globalAlpha=1;
    x.save();x.beginPath();x.arc(M,M,R,0,6.283);x.clip();x.fillStyle=mittel;x.fillRect(0,0,256,256);
    x.translate(M,M);x.rotate(-0.42);                    // Wolkenbänder, leicht gekippt
    for(let i=0;i<13;i++){const y=-R+i*R/6+rnd()*9,h=4+rnd()*11;x.fillStyle=rnd()<0.5?hell:dunkel;x.globalAlpha=0.12+rnd()*0.22;
      x.beginPath();x.moveTo(-R*1.2,y);x.quadraticCurveTo(-R*0.3,y+rnd()*16-8,0,y+rnd()*6);x.quadraticCurveTo(R*0.5,y+rnd()*16-8,R*1.2,y);x.lineTo(R*1.2,y+h);x.quadraticCurveTo(0,y+h+8,-R*1.2,y+h);x.fill();}
    x.setTransform(f,0,0,f,0,0);x.globalAlpha=1;
    v=x.createRadialGradient(M-R*0.45,M-R*0.5,R*0.1,M-R*0.2,M-R*0.22,R*1.35);v.addColorStop(0,'rgba(255,255,255,.34)');v.addColorStop(0.35,'rgba(255,255,255,0)');v.addColorStop(0.62,'rgba(4,6,18,.5)');v.addColorStop(1,'rgba(4,6,18,.96)');
    x.fillStyle=v;x.fillRect(0,0,256,256);x.restore();});
}
const SF_BILD={
  planet(ctx,L,x,y,r,a,fest){                          // fest: Größe bleibt gleich, Kopie Punkt auf Punkt (gemessen im WebKit: 2 ms je Bild gespart)
    if(Saft.sparsam){ctx.globalAlpha=1;return;}        // langsames Gerät: Schmuck weglassen
    const q=r*1.28,V=this.V,f=V.f;ctx.globalAlpha=a;
    if(fest){const n=Math.min(700,Math.round(2*q*f)),b=n/f,p=sfPlanet(L,n);if(p)ctx.drawImage(p,(Math.round((x-b/2)*f+V.ox)-V.ox)/f,(Math.round((y-b/2)*f+V.oy)-V.oy)/f,b,b);}
    else{const p=sfPlanet(L,256);if(p)ctx.drawImage(p,x-q,y-q,2*q,2*q);}
    ctx.globalAlpha=1;},
  schein(ctx,farbe,x,y,r,a){if(Saft.sparsam)return;const g=ctx.globalAlpha;ctx.globalAlpha=a;const b=sfSchein(farbe);if(b)ctx.drawImage(b,x-r,y-r,2*r,2*r);ctx.globalAlpha=g;},
  /* Fluchtpunkt: Er wandert ein Stück mit dem Schiff, so liegt Fernes tiefer als Nahes. In der Ebene des Schiffs (Maßstab 1)
     bleibt alles genau, wo die Regeln es sehen. */
  punkt(p,sc,achse){return 160+(achse?this.blickY:this.blickX)*(1-sc)+(p-160)*sc;},
  // Flugröhre: Rahmen kommen auf das Schiff zu und tragen kleine Lampen. Sie zeigen das Tempo und wie weit das Schiff kommt.
  roehre(ctx){
    const F=this.F,X=(p,sc)=>this.punkt(p,sc,0),Y=(p,sc)=>this.punkt(p,sc,1),far=0.17;
    ctx.strokeStyle='#5aa7ff';ctx.lineWidth=1.2;ctx.globalAlpha=0.17;
    ctx.beginPath();for(const a of [4,316])for(const b of [4,316]){ctx.moveTo(X(a,1.25),Y(b,1.25));ctx.lineTo(X(a,far),Y(b,far));}ctx.stroke();
    const A=210,o=this.weg%A;
    for(let i=6;i>=0;i--){
      const z=i*A-o;if(z<-45)continue;const sc=F/(F+z),x=X(4,sc),y=Y(4,sc),w=312*sc,a=(0.05+0.2*Math.min(1,sc))*(z<60?Math.max(0,(z+45)/105):1)*(i===6?o/A:1);
      ctx.globalAlpha=a;ctx.lineWidth=0.8+1.2*sc;ctx.strokeRect(x,y,w,w);
      ctx.globalAlpha=a*2.6;ctx.lineWidth=2.6*sc;ctx.beginPath();   // Lampen in der Mitte jeder Seite
      const m=x+w/2,n=y+w/2,l=9*sc;ctx.moveTo(m-l,y);ctx.lineTo(m+l,y);ctx.moveTo(m-l,y+w);ctx.lineTo(m+l,y+w);ctx.moveTo(x,n-l);ctx.lineTo(x,n+l);ctx.moveTo(x+w,n-l);ctx.lineTo(x+w,n+l);ctx.stroke();
    }
    ctx.globalAlpha=1;
  },
  // Tor: Rahmen aus Metall mit Tiefe, innen ein Lichtband in der Farbe des Zustands. bruch 0…1: zerbrochen, die Ecken treiben auseinander.
  tor(ctx,g,z,farbe,passt,a,bruch){
    const F=this.F,s1=F/(F+z),s2=F/(F+z+SF_TIEF),X=(p,q)=>this.punkt(p,q,0),Y=(p,q)=>this.punkt(p,q,1),lw=Math.max(1.5,5*s1);
    const x=X(g.x,s1),y=Y(g.y,s1),r=X(g.x+g.w,s1),u=Y(g.y+g.h,s1),w=r-x,h=u-y;
    if(bruch>=0){
      const l=bruch*24;ctx.globalAlpha=a;ctx.lineCap='round';ctx.beginPath();
      for(const [p,q,i,j] of [[x,y,1,1],[r,y,-1,1],[x,u,1,-1],[r,u,-1,-1]]){const px=p-i*l,py=q-j*l;ctx.moveTo(px+i*w*0.38,py+j*bruch*7);ctx.lineTo(px,py);ctx.lineTo(px+i*bruch*7,py+j*h*0.38);}
      ctx.strokeStyle='#22345a';ctx.lineWidth=lw*2.4;ctx.stroke();ctx.strokeStyle=farbe;ctx.lineWidth=lw;ctx.stroke();return;}
    if(s1>0.3){                                         // Laibung: oben hell, unten dunkel
      const c=X(g.x,s2),d=Y(g.y,s2),e=X(g.x+g.w,s2),f=Y(g.y+g.h,s2),v=(k,...p)=>{ctx.fillStyle=k;ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.lineTo(p[2],p[3]);ctx.lineTo(p[4],p[5]);ctx.lineTo(p[6],p[7]);ctx.fill();};
      ctx.globalAlpha=a*0.85;v('#1a2744',x,u,r,u,e,f,c,f);v('#4a6aa0',x,y,r,y,e,d,c,d);v('#35507f',x,y,c,d,c,f,x,u);v('#22345a',r,y,e,d,e,f,r,u);
      if(passt&&z>SF_TOR_Z){ctx.globalAlpha=a*0.26;ctx.fillStyle=farbe;ctx.fillRect(c,d,e-c,f-d);}
    }else if(passt){ctx.globalAlpha=a*0.28;ctx.fillStyle=farbe;ctx.fillRect(x,y,w,h);}
    ctx.globalAlpha=a*0.9;ctx.strokeStyle='#22345a';ctx.lineWidth=lw*2.6;ctx.strokeRect(x,y,w,h);
    ctx.globalAlpha=a*0.55;ctx.strokeStyle='#a9c4ee';ctx.lineWidth=lw*0.35;ctx.beginPath();ctx.moveTo(x-lw*1.2,u);ctx.lineTo(x-lw*1.2,y-lw*1.2);ctx.lineTo(r,y-lw*1.2);ctx.stroke();   // Lichtkante
    ctx.globalAlpha=a;ctx.strokeStyle=farbe;ctx.lineWidth=passt?lw*1.5:lw;ctx.strokeRect(x,y,w,h);
    const k=Math.min(w,h)*0.18;ctx.strokeStyle=passt?'#d6ffe8':'#ffffff';ctx.lineWidth=lw*1.5;ctx.beginPath();   // Eckmarken
    for(const [p,q,i,j] of [[x,y,1,1],[r,y,-1,1],[x,u,1,-1],[r,u,-1,-1]]){ctx.moveTo(p+i*k,q);ctx.lineTo(p,q);ctx.lineTo(p,q+j*k);}ctx.stroke();
  },
  goldring(ctx,x,y,r,t,a){                             // dreht sich um seine Hochachse, darum glänzt er
    const b=0.72+0.28*Math.abs(Math.cos(t*2.6));ctx.globalAlpha=a*0.16;ctx.fillStyle='#ffd166';ctx.beginPath();ctx.ellipse(x,y,r*b,r,0,0,6.283);ctx.fill();
    ctx.globalAlpha=a;ctx.strokeStyle='#9a6a14';ctx.lineWidth=r*0.3;ctx.beginPath();ctx.ellipse(x+r*0.05,y+r*0.05,r*b,r,0,0,6.283);ctx.stroke();
    ctx.strokeStyle='#ffd166';ctx.lineWidth=r*0.2;ctx.beginPath();ctx.ellipse(x,y,r*b,r,0,0,6.283);ctx.stroke();
    ctx.strokeStyle='#fff8dc';ctx.lineWidth=r*0.09;ctx.beginPath();ctx.ellipse(x,y,r*b,r,0,3.5,4.6);ctx.stroke();
  },
  kapselBild(ctx,x,y,r,t,a){
    this.schein(ctx,'#7be0a8',x,y,r*(1.9+0.2*Math.sin(t*5)),a*0.5);ctx.globalAlpha=a;
    ctx.fillStyle='#17493a';ctx.beginPath();ctx.arc(x,y,r,0,6.283);ctx.fill();ctx.strokeStyle='#7be0a8';ctx.lineWidth=r*0.16;ctx.stroke();
    ctx.fillStyle='#c9ffe0';ctx.fillRect(x-r*0.55,y-r*0.16,r*1.1,r*0.32);ctx.fillRect(x-r*0.16,y-r*0.55,r*0.32,r*1.1);
    ctx.globalAlpha=a*0.7;ctx.strokeStyle='#ffffff';ctx.lineWidth=r*0.1;ctx.beginPath();ctx.arc(x,y,r*0.8,3.5,4.6);ctx.stroke();
  },
  asteroid(ctx,x,y,r,form,dreh){                       // Umriss mit Saat, dreht sich; das Licht dreht sich nicht mit
    ctx.save();ctx.translate(x,y);ctx.rotate(dreh);
    const lx=-Math.cos(dreh-0.785)*r*0.45,ly=Math.sin(dreh-0.785)*r*0.45,g=ctx.createRadialGradient(lx,ly,r*0.08,lx*0.3,ly*0.3,r*1.15);
    g.addColorStop(0,'#cdbfae');g.addColorStop(0.45,'#85766a');g.addColorStop(1,'#2c2430');
    ctx.fillStyle=g;ctx.beginPath();
    form.forEach((q,i)=>{const w=i/form.length*6.2832,px=Math.cos(w)*r*q,py=Math.sin(w)*r*q;i?ctx.lineTo(px,py):ctx.moveTo(px,py);});
    ctx.closePath();ctx.fill();ctx.strokeStyle='#221b22';ctx.lineWidth=Math.max(1,r*0.05);ctx.stroke();
    const kl=Math.hypot(lx,ly)||1,kx=-lx/kl,ky=-ly/kl;
    for(const [a,b,c] of [[0.3,-0.2,0.22],[-0.35,0.25,0.16],[0.1,0.42,0.12]]){   // Krater: Rand im Licht, Mulde im Schatten
      ctx.fillStyle='rgba(220,205,190,.3)';ctx.beginPath();ctx.arc((a+kx*0.045)*r,(b+ky*0.045)*r,c*r,0,6.283);ctx.fill();
      ctx.fillStyle='rgba(34,26,32,.72)';ctx.beginPath();ctx.arc(a*r,b*r,c*r*0.92,0,6.283);ctx.fill();}
    ctx.restore();
  },
  loch(ctx,x,y,R,kern,t){                              // Schwarzes Loch: dunkler Sog-Hof, drehende Scheibe, Kern
    const g=ctx.createRadialGradient(x,y,kern*0.5,x,y,R);
    g.addColorStop(0,'rgba(120,60,200,.45)');g.addColorStop(0.5,'rgba(60,30,120,.18)');g.addColorStop(1,'rgba(20,10,40,0)');
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,R,0,6.283);ctx.fill();
    ctx.strokeStyle='rgba(200,160,255,.55)';ctx.lineWidth=Math.max(1,kern*0.15);
    for(let i=0;i<3;i++){ctx.beginPath();ctx.arc(x,y,kern*(1.6+i*0.7),t*(1.2-i*0.3)+i,t*(1.2-i*0.3)+i+2.4);ctx.stroke();}
    ctx.fillStyle='#e6ccff';ctx.beginPath();            // Staub fällt in einer Spirale hinein
    for(let i=0;i<14;i++){const q=(i/14+t*0.16)%1,w=i*2.4+q*q*7,d=kern+(1-q)*(R*0.62-kern),p=Math.max(0.6,kern*0.09)*(0.5+q);ctx.moveTo(x+Math.cos(w)*d+p,y+Math.sin(w)*d);ctx.arc(x+Math.cos(w)*d,y+Math.sin(w)*d,p,0,6.283);}ctx.fill();
    ctx.fillStyle='#000';ctx.beginPath();ctx.arc(x,y,kern,0,6.283);ctx.fill();
    ctx.strokeStyle='#c9a0ff';ctx.lineWidth=Math.max(1,kern*0.12);ctx.stroke();
  },
  station(ctx,x,y,R,t,ruft){                            // Ring mit Speichen, Nabe und Lichtern; trägt das Schiff etwas, leuchtet der Landeplatz
    const kreis=(r,a,b)=>{ctx.beginPath();ctx.arc(x,y,r,a||0,b||6.283);ctx.stroke();};
    if(ruft)this.schein(ctx,'#7be0a8',x,y,R*(1.5+0.12*Math.sin(t*5)),0.5);
    ctx.fillStyle=ruft?'rgba(123,224,168,.2)':'rgba(20,34,56,.55)';ctx.beginPath();ctx.arc(x,y,R,0,6.283);ctx.fill();
    ctx.lineWidth=6;ctx.strokeStyle='#22364f';ctx.beginPath();for(let i=0;i<3;i++){const w=t*0.25+i*1.047;ctx.moveTo(x-Math.cos(w)*R,y-Math.sin(w)*R);ctx.lineTo(x+Math.cos(w)*R,y+Math.sin(w)*R);}ctx.stroke();
    ctx.lineWidth=2;ctx.strokeStyle='#5f83a8';ctx.stroke();
    ctx.lineWidth=10;ctx.strokeStyle='#1c2c44';kreis(R);ctx.lineWidth=6;ctx.strokeStyle='#4a6a8c';kreis(R);ctx.lineWidth=3;ctx.strokeStyle='#b7d2ea';kreis(R+1,3.2,4.7);
    ctx.lineWidth=2;ctx.strokeStyle='#7be0a8';kreis(R-5);
    ctx.fillStyle='#22384f';ctx.beginPath();ctx.arc(x,y,R*0.3,0,6.283);ctx.fill();ctx.lineWidth=2.5;ctx.strokeStyle='#7be0a8';ctx.stroke();ctx.lineWidth=2;ctx.strokeStyle='#d6f5e6';kreis(R*0.3-3,3.3,4.6);
    for(let i=0;i<8;i++){const w=t*0.8+i*0.7854;ctx.fillStyle=i%2?'#7be0a8':(Math.floor(t*2)+i)%4<2?'#ffffff':'#6d86a0';ctx.beginPath();ctx.arc(x+Math.cos(w)*R,y+Math.sin(w)*R,2.6,0,6.283);ctx.fill();}
  },
  kiste(ctx,x,y,g,w){                                   // Holzkiste mit Beschlag, oben hell, unten im Schatten
    const a=13*g;ctx.save();ctx.translate(x,y);if(w)ctx.rotate(w);
    ctx.fillStyle='#8a5a2c';ctx.fillRect(-a,-a,2*a,2*a);ctx.fillStyle='#c08a4e';ctx.fillRect(-a,-a,2*a,a*1.15);ctx.fillStyle='#a8743c';ctx.fillRect(-a,-a*0.3,2*a,a*0.75);
    ctx.strokeStyle='#6e4a25';ctx.lineWidth=2.2*g;ctx.beginPath();ctx.moveTo(-a,-a);ctx.lineTo(a,a);ctx.moveTo(a,-a);ctx.lineTo(-a,a);ctx.stroke();ctx.strokeRect(-a,-a,2*a,2*a);
    ctx.strokeStyle='#f0c78e';ctx.lineWidth=1.2*g;ctx.beginPath();ctx.moveTo(-a*0.9,a*0.8);ctx.lineTo(-a*0.9,-a*0.9);ctx.lineTo(a*0.8,-a*0.9);ctx.stroke();
    ctx.fillStyle='#cfd8e3';for(const p of [-1,1])for(const q of [-1,1])ctx.fillRect(p*a-(p>0?a*0.36:0),q*a-(q>0?a*0.36:0),a*0.36,a*0.36);
    ctx.restore();
  },
  astronaut(ctx,x,y,g,t){                               // Anzug, Helm mit Glanz, winkender Arm
    ctx.save();ctx.translate(x,y);ctx.scale(g,g);ctx.rotate(Math.sin(t*0.7)*0.3);
    ctx.strokeStyle='#8a95a8';ctx.lineWidth=1.5;ctx.fillStyle='#aab4c4';
    ctx.beginPath();ctx.roundRect?ctx.roundRect(-9,-1,18,12,3):ctx.rect(-9,-1,18,12);ctx.fill();   // Rucksack
    ctx.fillStyle='#f2f2f2';ctx.beginPath();ctx.roundRect?ctx.roundRect(-7,-2,14,16,4):ctx.rect(-7,-2,14,16);ctx.fill();ctx.stroke();
    ctx.fillStyle='#ff8a5f';ctx.fillRect(-4,4,8,3);
    ctx.fillStyle='#f2f2f2';ctx.beginPath();ctx.arc(0,-8,8,0,6.283);ctx.fill();ctx.stroke();
    ctx.fillStyle='#2f6fc4';ctx.beginPath();ctx.arc(1,-8.5,5,0,6.283);ctx.fill();ctx.strokeStyle='#d6ebff';ctx.lineWidth=1.6;ctx.beginPath();ctx.arc(1,-8.5,3.2,3.4,4.7);ctx.stroke();
    ctx.strokeStyle='#f2f2f2';ctx.lineWidth=3;ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(7,1);ctx.lineTo(13,-6+Math.sin(t*5)*3);ctx.stroke();
    ctx.restore();
  },
  // Komet: Schein, Schweif aus zwei Lagen, Eis, das nach hinten wegfliegt, Kern mit Licht
  kometBild(ctx,x,y,ux,uy,k,t,a){
    this.schein(ctx,'#9fe8ff',x,y,38*k,a*0.75);
    for(const [b,l,c] of [[19,150,.42],[9,105,.75]]){const g=ctx.createLinearGradient(x,y,x+ux*l*k,y+uy*l*k);g.addColorStop(0,'rgba(159,232,255,'+c+')');g.addColorStop(1,'rgba(159,232,255,0)');
      ctx.globalAlpha=a;ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(x-uy*b*k,y+ux*b*k);ctx.quadraticCurveTo(x+ux*l*0.5*k-uy*b*0.8*k,y+uy*l*0.5*k+ux*b*0.8*k,x+ux*l*k,y+uy*l*k);ctx.quadraticCurveTo(x+ux*l*0.5*k+uy*b*0.8*k,y+uy*l*0.5*k-ux*b*0.8*k,x+uy*b*k,y-ux*b*k);ctx.fill();}
    ctx.fillStyle='#e9fbff';for(let i=0;i<9;i++){const q=(i*0.37+t*0.9)%1,s=Math.sin(i*5.3)*14*(1-q*0.5),p=2.6*(1-q);ctx.globalAlpha=a*(1-q);ctx.fillRect(x+(ux*(18+q*110)-uy*s)*k-p/2,y+(uy*(18+q*110)+ux*s)*k-p/2,p,p);}
    ctx.globalAlpha=a;const g=ctx.createRadialGradient(x-6*k,y-7*k,1,x,y,20*k);g.addColorStop(0,'#ffffff');g.addColorStop(0.5,'#bdf0ff');g.addColorStop(1,'#4f9fd0');
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,20*k,0,6.283);ctx.fill();ctx.globalAlpha=1;
  },
  // Schild leuchtet auf, wenn er einen Treffer schluckt: Wabe um das Schiff, q läuft 1 → 0
  schildBlase(ctx,x,y,q,farbe){
    const r=24+8*(1-q);ctx.save();ctx.translate(x,y);this.schein(ctx,farbe,0,0,r*1.7,q*0.8);ctx.globalAlpha=q;ctx.strokeStyle=farbe;ctx.lineWidth=1+3*q;
    ctx.beginPath();for(let i=0;i<=6;i++){const w=i*1.0472+0.5236;ctx.lineTo(Math.cos(w)*r,Math.sin(w)*r);}ctx.stroke();
    ctx.globalAlpha=q*0.6;ctx.lineWidth=1;ctx.beginPath();for(let i=0;i<6;i++){const w=i*1.0472+0.5236;ctx.moveTo(Math.cos(w)*r*0.55,Math.sin(w)*r*0.55);ctx.lineTo(Math.cos(w)*r,Math.sin(w)*r);}ctx.stroke();ctx.restore();
  }
};
