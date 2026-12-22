/* ═ waage.js · Bild: Hafen, Kisten, Schiff, Wasser, Libelle, Vorschau (Nacht 22.12.2026)
   Reines Zeichnen in Feldpixeln (640 × 360), keine Regeln, nichts davon geht ins Netz. Teures (Hafen, Kisten)
   liegt einmal gemalt in eigenen Leinwänden; je Bild wird nur kopiert. Kein shadowBlur. */
const WG_KISTEN_COL={1:'#3ddc97',2:'#5aa7ff',3:'#ffb454',4:'#b493ff'};
const WG_WASSER_Y=288;
// Je Schiff eine Stimmung: Himmel oben, Mitte, Horizont · Häuser · Rumpf, Streifen · Wellenhöhe · Regen (Striche)
const WG_BILD=[
  {h:['#1b2350','#5a3f78','#e08a63'],haus:'#2a2346',rumpf:'#2b5d86',streif:'#ff8a5f',welle:2.5,regen:0,mond:0},
  {h:['#0f1c44','#28508a','#7fb0c9'],haus:'#1a2f55',rumpf:'#8a3f4d',streif:'#ffd166',welle:3.5,regen:0,mond:0},
  {h:['#070c20','#12204a','#2d4478'],haus:'#0e1734',rumpf:'#2f6b5c',streif:'#ffd166',welle:4.5,regen:0,mond:1},
  {h:['#0c1d2c','#1f4452','#5b8587'],haus:'#173341',rumpf:'#5b4687',streif:'#7dd3fc',welle:5.5,regen:14,mond:0},
  {h:['#080a14','#1b2136','#3f4659'],haus:'#10141f',rumpf:'#374b68',streif:'#ff8a5f',welle:7,regen:46,mond:0}
];
function wgStimmung(level){return WG_BILD[Math.max(0,Math.min(WG_BILD.length-1,(level||1)-1))];}
function wgLeinwand(w,h,k,alt){const c=alt||document.createElement('canvas');c.width=Math.ceil(w*k);c.height=Math.ceil(h*k);
  const x=c.getContext('2d');x.setTransform(k,0,0,k,0,0);return[c,x];}
// Zahlen im Feld: auf dem Bildschirm möglichst 14 px, in einer Kiste (24 hoch) höchstens 22
function wgSchrift(cv){const m=(cv.clientWidth||WG_W)/WG_W;return Math.max(16,Math.min(22,14/m));}

const WgBild={
  hafen:null,hafenKey:'',kisten:new Map(),wasser:null,
  hafenBild(level,k){
    const key=level+'|'+k.toFixed(3);if(this.hafenKey===key)return this.hafen;
    const S=wgStimmung(level),[c,x]=wgLeinwand(WG_W,WG_H,k,this.hafen),r=wgRng(97+level*31);r();r();
    const g=x.createLinearGradient(0,0,0,WG_WASSER_Y);g.addColorStop(0,S.h[0]);g.addColorStop(0.62,S.h[1]);g.addColorStop(1,S.h[2]);
    x.fillStyle=g;x.fillRect(0,0,WG_W,WG_H);
    if(!S.regen)for(let i=0;i<46;i++){x.fillStyle='rgba(255,255,255,'+(0.15+r()*0.45).toFixed(2)+')';const q=0.5+r()*0.8;x.fillRect(r()*WG_W,r()*(S.mond?190:120),q,q);}
    if(S.mond){x.fillStyle='rgba(226,236,255,0.10)';x.beginPath();x.arc(120,104,34,0,7);x.fill();
      x.fillStyle='#e8eefc';x.beginPath();x.arc(120,104,19,0,7);x.fill();x.fillStyle='rgba(150,170,210,0.45)';
      for(const[a,b,q]of[[113,99,4],[126,109,5],[122,95,2.5]]){x.beginPath();x.arc(a,b,q,0,7);x.fill();}}
    // Wolkenbänke
    x.fillStyle=S.regen?'rgba(8,12,24,0.34)':'rgba(255,255,255,0.05)';
    for(let i=0;i<(S.regen?9:4);i++){const cx=r()*WG_W,cy=70+r()*100,b=60+r()*90;x.beginPath();x.ellipse(cx,cy,b,9+r()*9,0,0,7);x.fill();x.beginPath();x.ellipse(cx+b*0.3,cy-8,b*0.5,10,0,0,7);x.fill();}
    // Stadt am Horizont, Hafenkräne, Fenster
    x.globalAlpha=0.55;x.fillStyle=S.haus;for(let a=-10;a<WG_W;){const b=22+r()*34,h=18+r()*46;x.fillRect(a,WG_WASSER_Y-h,b,h);a+=b+r()*8;}
    x.globalAlpha=1;x.strokeStyle=S.haus;x.lineWidth=3;
    for(const a of[88,470]){x.beginPath();x.moveTo(a,WG_WASSER_Y);x.lineTo(a+6,206);x.lineTo(a+12,WG_WASSER_Y);x.moveTo(a-26,212);x.lineTo(a+52,200);x.moveTo(a+6,190);x.lineTo(a+6,208);x.lineTo(a+50,201);x.stroke();}
    x.fillStyle=S.haus;for(let a=-6;a<WG_W;){const b=34+r()*44,h=8+r()*24;x.fillRect(a,WG_WASSER_Y-h,b,h);
      x.fillStyle='rgba(255,209,102,0.6)';for(let q=a+6;q<a+b-5;q+=9)if(r()<0.4)x.fillRect(q,WG_WASSER_Y-h+5,2.6,3.2);x.fillStyle=S.haus;a+=b+4+r()*30;}
    // Portalkran: Beine am Kai, Schiene
    for(const a of[14,WG_W-14]){x.strokeStyle='#33415f';x.lineWidth=7;x.beginPath();x.moveTo(a,56);x.lineTo(a,WG_WASSER_Y+30);x.stroke();
      x.strokeStyle='#4a5c82';x.lineWidth=2;x.beginPath();for(let y=70;y<WG_WASSER_Y;y+=26){x.moveTo(a-5,y);x.lineTo(a+5,y+13);x.lineTo(a-5,y+26);}x.stroke();}
    x.fillStyle='#33415f';x.fillRect(8,51,WG_W-16,9);x.fillStyle='#5c70a0';x.fillRect(8,51,WG_W-16,2);
    x.strokeStyle='rgba(10,16,30,0.5)';x.lineWidth=1.5;x.beginPath();for(let a=20;a<WG_W-20;a+=14){x.moveTo(a,59);x.lineTo(a+7,53);x.lineTo(a+14,59);}x.stroke();
    this.hafen=c;this.hafenKey=key;return c;
  },
  // Kiste als fertiges Bild (Form, Gewicht, Schriftgröße); Bezug: Mitte unten
  kiste(ctx,cx,unten,k,alpha,schrift,ks){
    const key=k.typ+k.g+'|'+schrift.toFixed(1)+'|'+ks.toFixed(3);let c=this.kisten.get(key);
    if(!c){
      if(this.kisten.size>60)this.kisten.clear();
      const w=k.w-2,h=k.h-1.5,[cv,x]=wgLeinwand(k.w+4,k.h+4,ks),col=WG_KISTEN_COL[k.g]||'#5aa7ff';c=cv;
      x.translate(k.w/2+2,k.h+2);
      x.fillStyle=col;x.beginPath();x.roundRect(-w/2,-h,w,h,3.5);x.fill();
      const g=x.createLinearGradient(0,-h,0,0);g.addColorStop(0,'rgba(255,255,255,0.30)');g.addColorStop(0.35,'rgba(255,255,255,0)');g.addColorStop(1,'rgba(5,10,24,0.32)');
      x.fillStyle=g;x.beginPath();x.roundRect(-w/2,-h,w,h,3.5);x.fill();
      for(let a=-w/2+5;a<w/2-4;a+=5.5){x.fillStyle='rgba(5,10,24,0.16)';x.fillRect(a,-h+4,2,h-8);x.fillStyle='rgba(255,255,255,0.14)';x.fillRect(a+2,-h+4,1,h-8);}
      x.strokeStyle='#0a1322';x.lineWidth=1.8;x.beginPath();x.roundRect(-w/2,-h,w,h,3.5);x.stroke();
      const sh=Math.min(schrift,h-6);x.fillStyle=col;x.beginPath();x.roundRect(-schrift*0.48,-h/2-sh/2,schrift*0.96,sh,3);x.fill();
      x.fillStyle='#07101a';x.font='900 '+schrift+'px system-ui,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(String(k.g),0,-h/2+schrift*0.05);
      this.kisten.set(key,c);
    }
    const a=ctx.globalAlpha;ctx.globalAlpha=a*alpha;ctx.drawImage(c,cx-k.w/2-2,unten-k.h-2,k.w+4,k.h+4);ctx.globalAlpha=a;
  },
  // Geankert: heller Rahmen, darin die Farbe des Kindes, dazu ein Ankerschild (auf jeder Kistenfarbe zu sehen)
  anker(ctx,cx,unten,k,farbe){
    ctx.lineJoin='round';ctx.strokeStyle='#f4f8ff';ctx.lineWidth=4;ctx.strokeRect(cx-k.w/2+1.5,unten-k.h+1.5,k.w-3,k.h-3);
    ctx.strokeStyle=farbe;ctx.lineWidth=2;ctx.strokeRect(cx-k.w/2+1.5,unten-k.h+1.5,k.w-3,k.h-3);
    const x=cx-k.w/2+4,y=unten-k.h+3;
    ctx.fillStyle='#0b1122';ctx.strokeStyle='#f4f8ff';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(x,y,8.5,0,7);ctx.fill();ctx.stroke();
    ctx.lineWidth=1.8;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x,y-3.4);ctx.lineTo(x,y+4.6);ctx.moveTo(x-2.6,y-0.8);ctx.lineTo(x+2.6,y-0.8);
    ctx.moveTo(x-4.2,y+1.4);ctx.quadraticCurveTo(x-3.4,y+4.8,x,y+4.8);ctx.quadraticCurveTo(x+3.4,y+4.8,x+4.2,y+1.4);ctx.stroke();
    ctx.beginPath();ctx.arc(x,y-4.6,1.3,0,7);ctx.stroke();ctx.lineCap='butt';
  },
  libelle(ctx,ratio){                                  // Zonen genau dort, wo sich die Farbe ändert (55 % und 82 % des Kippwinkels)
    const x=WG_W/2,y=22,w=112,p=w-12;
    ctx.fillStyle='rgba(11,16,30,0.86)';ctx.beginPath();ctx.roundRect(x-w,y-11,2*w,22,11);ctx.fill();
    ctx.fillStyle='#a5563b';ctx.beginPath();ctx.roundRect(x-p,y-5,2*p,10,5);ctx.fill();
    ctx.fillStyle='#8a7440';ctx.fillRect(x-p*0.82,y-5,2*p*0.82,10);ctx.fillStyle='#23785a';ctx.fillRect(x-p*0.55,y-5,2*p*0.55,10);
    ctx.fillStyle='rgba(234,240,251,0.7)';ctx.fillRect(x-1,y-8,2,16);
    const r=Math.max(-1,Math.min(1,ratio)),a=Math.abs(r);
    ctx.fillStyle=a<0.55?'#3ddc97':(a<0.82?'#ffd166':'#ff8a5f');ctx.strokeStyle='#f4f8ff';ctx.lineWidth=2;
    ctx.beginPath();ctx.arc(x+r*p,y,8,0,7);ctx.fill();ctx.stroke();
  },
  vorschau(ctx,k,schrift,klein){                       // nächste Kiste oben rechts, über der Schiene
    const x1=WG_W-8,b=klein?78:124;
    ctx.fillStyle='rgba(11,16,30,0.86)';ctx.beginPath();ctx.roundRect(x1-b,6,b,36,10);ctx.fill();
    ctx.textAlign='left';ctx.textBaseline='middle';
    if(!klein){ctx.fillStyle='#b9c6e2';ctx.font='700 12px system-ui,sans-serif';ctx.fillText('Danach',x1-b+10,25);}
    const col=WG_KISTEN_COL[k.g]||'#5aa7ff',T=WG_TYPEN[k.typ],w=T.w*0.42,h=T.h*0.5,cx=x1-26;
    ctx.fillStyle=col;ctx.strokeStyle='#0a1322';ctx.lineWidth=1.5;ctx.beginPath();ctx.roundRect(cx-w/2,24-h/2,w,h,2.5);ctx.fill();ctx.stroke();
    ctx.fillStyle=col;ctx.textAlign='right';ctx.font='900 '+schrift+'px system-ui,sans-serif';ctx.fillText(String(k.g),cx-22,25);
  },
  schiff(ctx,level,D){                                 // im Schiffsrahmen: Drehpunkt 0/0, Deck bei y = -10 von -D bis D
    const S=wgStimmung(level);
    ctx.fillStyle=S.rumpf;ctx.strokeStyle='#0a1322';ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(-D,-10);ctx.lineTo(D,-10);ctx.quadraticCurveTo(D-14,22,D-44,40);ctx.lineTo(-D+30,40);ctx.quadraticCurveTo(-D+6,34,-D,-10);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle=S.streif;ctx.fillRect(-D+3,-4,2*D-7,4);
    ctx.fillStyle='#dfe7f5';ctx.fillRect(-D,-10,2*D,3.5);ctx.fillStyle='rgba(5,10,24,0.35)';ctx.fillRect(-D,-6.5,2*D,1.5);
    ctx.fillStyle='#ffd166';const n=D>=260?8:6;ctx.beginPath();for(let i=0;i<n;i++){const x=-D+48+((D*2-96)/(n-1))*i;ctx.moveTo(x+3.5,8);ctx.arc(x,8,3.5,0,7);}ctx.fill();
  },
  mast(ctx,t){                                         // Mitte des Schiffs: Mast mit Wimpel, steht hinter den Kisten
    ctx.fillStyle='#c9d4ea';ctx.fillRect(-1.5,-72,3,62);
    ctx.fillStyle='#ffd166';ctx.beginPath();ctx.moveTo(1.5,-71);ctx.quadraticCurveTo(13,-73+Math.sin(t*4)*2.5,25,-65+Math.sin(t*4+1)*2.5);ctx.lineTo(1.5,-58);ctx.closePath();ctx.fill();
    ctx.beginPath();ctx.arc(0,-74,3,0,7);ctx.fill();
  },
  wellenzug(ctx,y,amp,l,ph){ctx.beginPath();ctx.moveTo(0,WG_H);for(let x=0;x<=WG_W;x+=16)ctx.lineTo(x,y+Math.sin(x*l+ph)*amp+Math.sin(x*l*2.3+ph*1.4)*amp*0.35);ctx.lineTo(WG_W,WG_H);ctx.closePath();},
  wasserHinten(ctx,level,t){const S=wgStimmung(level);ctx.fillStyle=S.h[1];this.wellenzug(ctx,WG_WASSER_Y-3,S.welle*0.8,0.027,t*1.3+2);ctx.fill();ctx.fillStyle='rgba(8,22,44,0.55)';ctx.fill();},
  wasserVorn(ctx,level,t,mehr){
    const amp=wgStimmung(level).welle+mehr;
    if(!this.wasser||this.wasser.c!==ctx){const g=ctx.createLinearGradient(0,WG_WASSER_Y,0,WG_H);g.addColorStop(0,'rgba(30,92,148,0.80)');g.addColorStop(1,'rgba(7,18,36,0.98)');this.wasser={c:ctx,g};}
    this.wellenzug(ctx,WG_WASSER_Y,amp,0.035,t*2.2);ctx.fillStyle=this.wasser.g;ctx.fill();ctx.strokeStyle='rgba(170,220,250,0.55)';ctx.lineWidth=2;ctx.stroke();
    this.wellenzug(ctx,WG_WASSER_Y+26,amp*0.9,0.023,-t*1.5);ctx.fillStyle='rgba(9,34,66,0.45)';ctx.fill();
  },
  regen(ctx,level,t){
    const n=SAFT_RUHIG?0:wgStimmung(level).regen;if(!n)return;
    ctx.strokeStyle='rgba(190,214,240,0.26)';ctx.lineWidth=1.3;ctx.beginPath();
    for(let i=0;i<n;i++){const y=((i*83+t*(430+i%5*40))%(WG_H+30))-20,x=((i*137.5-y*0.3)%WG_W+WG_W)%WG_W;ctx.moveTo(x,y);ctx.lineTo(x-4,y+14);}
    ctx.stroke();
  },
  ruf(ctx,x,y,text,farbe,alpha,schrift){               // kurzer Ruf über dem Schiff
    ctx.globalAlpha=alpha;ctx.font='900 '+(schrift+4)+'px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.lineJoin='round';ctx.strokeStyle='#0b1122';ctx.lineWidth=6;ctx.strokeText(text,x,y);ctx.fillStyle=farbe;ctx.fillText(text,x,y);ctx.globalAlpha=1;
  }
};
