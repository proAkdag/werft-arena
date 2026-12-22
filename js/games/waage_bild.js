/* ═ waage.js · Bild: Hafen, Kisten, Schiff, Wasser, Libelle, Vorschau (Nacht 22.12.2026)
   Reines Zeichnen in Feldpixeln (640 × 360), keine Regeln, nichts davon geht ins Netz. Teures (Hafen, Kisten)
   liegt einmal gemalt in eigenen Leinwänden; je Bild wird nur kopiert. Kein shadowBlur. */
const WG_KISTEN_COL={1:'#3ddc97',2:'#5aa7ff',3:'#ffb454',4:'#b493ff'};
const WG_WASSER_Y=288;
// Je Schiff eine Stimmung: Himmel oben, Mitte, Horizont · Häuser · Rumpf, Streifen · Wellenhöhe · Regen (Striche)
const WG_BILD=[
  {h:['#1b2350','#5a3f78','#e08a63'],fern:'#2d284e',haus:'#2a2346',rumpf:'#2b5d86',hell:'#6f9fc4',tief:'#1a3a58',streif:'#ff8a5f',welle:2.5,regen:0,mond:0,dunst:'rgba(255,170,120,0.22)',moewe:1},
  {h:['#0f1c44','#28508a','#7fb0c9'],fern:'#163056',haus:'#1a2f55',rumpf:'#8a3f4d',hell:'#c27a86',tief:'#54242f',streif:'#ffd166',welle:3.5,regen:0,mond:0,dunst:'rgba(170,215,235,0.24)',moewe:1},
  {h:['#070c20','#12204a','#2d4478'],fern:'#0c1a3a',haus:'#0e1734',rumpf:'#2f6b5c',hell:'#6fa899',tief:'#1a3f37',streif:'#ffd166',welle:4.5,regen:0,mond:1,dunst:'rgba(110,140,205,0.20)',leucht:1},
  {h:['#0c1d2c','#1f4452','#5b8587'],fern:'#122b3d',haus:'#173341',rumpf:'#5b4687',hell:'#9a86c4',tief:'#362a54',streif:'#7dd3fc',welle:5.5,regen:14,mond:0,dunst:'rgba(160,200,200,0.26)',leucht:1},
  {h:['#080a14','#1b2136','#3f4659'],fern:'#111b30',haus:'#10141f',rumpf:'#374b68',hell:'#7488a6',tief:'#202e43',streif:'#ff8a5f',welle:7,regen:46,mond:0,dunst:'rgba(140,155,185,0.20)',leucht:1,blitz:1}
];
// Runde 2: Wasser je Hafen (oben, unten, Glanz)
const WG_SEE=[['rgba(74,88,142,0.80)','rgba(24,22,56,0.98)','#ffb68a'],['rgba(34,100,158,0.80)','rgba(8,24,52,0.98)','#bfe6ff'],['rgba(26,58,116,0.82)','rgba(5,11,30,0.98)','#dfe9ff'],
  ['rgba(38,104,112,0.82)','rgba(6,26,36,0.98)','#bfe9e4'],['rgba(40,56,86,0.86)','rgba(6,9,20,0.98)','#c3d2ec']];
// Oberfläche des Hafenwassers: Säulen im Abstand von 10 px, jede hängt an einer Feder und zieht ihre Nachbarn mit. Nur Bild.
const WgSee={
  n:69,h:new Float32Array(69),v:new Float32Array(69),wach:false,
  leeren(){this.h.fill(0);this.v.fill(0);this.wach=false;},
  stoss(x,kraft,breite){                               // kraft > 0 hebt das Wasser, < 0 drückt es ein
    const m=x/10+2,b=(breite||20)/10,k=SAFT_RUHIG?kraft*0.3:kraft;this.wach=true;
    for(let i=Math.max(0,Math.floor(m-2*b));i<=Math.min(this.n-1,Math.ceil(m+2*b));i++)this.v[i]+=k*Math.exp(-(i-m)*(i-m)/(b*b));
  },
  schritt(f){
    if(!this.wach)return;const{h,v,n}=this;let max=0;
    for(let q=Math.max(1,Math.min(4,Math.round(f)));q>0;q--){
      for(let i=0;i<n;i++)v[i]=(v[i]-0.022*h[i]+0.21*((h[i-1]||0)+(h[i+1]||0)-2*h[i]))*0.968;
      for(let i=0;i<n;i++){h[i]=Math.max(-13,Math.min(17,h[i]+v[i]));max=Math.max(max,Math.abs(h[i]),Math.abs(v[i])*4);}
    }
    if(max<0.05)this.leeren();
  },
  hoehe(x){const m=Math.max(0,Math.min(this.n-1.001,x/10+2)),i=Math.floor(m);return this.h[i]+(this.h[i+1]-this.h[i])*(m-i);}
};
function wgStimmung(level){return WG_BILD[Math.max(0,Math.min(WG_BILD.length-1,(level||1)-1))];}
function wgLeinwand(w,h,k,alt){const c=alt||document.createElement('canvas');c.width=Math.ceil(w*k);c.height=Math.ceil(h*k);
  const x=c.getContext('2d');x.setTransform(k,0,0,k,0,0);return[c,x];}
// Zahlen im Feld: auf dem Bildschirm möglichst 14 px, in einer Kiste (24 hoch) höchstens 22
function wgSchrift(cv){const m=(cv.clientWidth||WG_W)/WG_W;return Math.max(16,Math.min(22,14/m));}

const WgBild={
  hafen:null,hafenKey:'',hafenAlt:null,hafenT:-1e9,kisten:new Map(),wasser:null,ruempfe:new Map(),stempel:new Map(),
  hafenBild(level,k){
    const key=level+'|'+k.toFixed(3);if(this.hafenKey===key)return this.hafen;
    if(this.hafen&&this.hafenKey.split('|')[1]===k.toFixed(3)){const a=this.hafenAlt;this.hafenAlt=this.hafen;this.hafen=a;this.hafenT=performance.now();}
    else{this.hafenAlt=null;this.hafenT=-1e9;}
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
    if(S.leucht){                                       // Leuchtturm auf der Mole
      x.fillStyle='#d5dbe8';x.beginPath();x.moveTo(592,WG_WASSER_Y);x.lineTo(595,222);x.lineTo(603,222);x.lineTo(606,WG_WASSER_Y);x.fill();
      x.fillStyle='#a5563b';for(const y of[232,252,272])x.fillRect(593,y,12,9);x.fillStyle='rgba(5,10,24,0.35)';x.fillRect(600,222,6,66);
      x.fillStyle='#ffe9a8';x.fillRect(594,212,10,9);x.fillStyle=S.haus;x.fillRect(592,220,14,3);x.beginPath();x.moveTo(592,212);x.lineTo(599,204);x.lineTo(606,212);x.fill();}
    // Dunst über dem Wasser: rückt die Stadt nach hinten
    const du=x.createLinearGradient(0,232,0,WG_WASSER_Y);du.addColorStop(0,'rgba(255,255,255,0)');du.addColorStop(1,S.dunst);x.fillStyle=du;x.fillRect(0,232,WG_W,WG_WASSER_Y-232);
    // Portalkran: Beine am Kai, Schiene
    for(const a of[14,WG_W-14]){x.strokeStyle='#33415f';x.lineWidth=7;x.beginPath();x.moveTo(a,56);x.lineTo(a,WG_WASSER_Y+30);x.stroke();
      x.strokeStyle='#4a5c82';x.lineWidth=2;x.beginPath();for(let y=70;y<WG_WASSER_Y;y+=26){x.moveTo(a-5,y);x.lineTo(a+5,y+13);x.lineTo(a-5,y+26);}x.stroke();}
    x.fillStyle='#33415f';x.fillRect(8,51,WG_W-16,9);x.fillStyle='#5c70a0';x.fillRect(8,51,WG_W-16,2);
    x.strokeStyle='rgba(10,16,30,0.5)';x.lineWidth=1.5;x.beginPath();for(let a=20;a<WG_W-20;a+=14){x.moveTo(a,59);x.lineTo(a+7,53);x.lineTo(a+14,59);}x.stroke();
    x.fillStyle=S.fern;x.fillRect(0,WG_WASSER_Y+18,WG_W,WG_H);   // tiefes Wasser steht im Bild, bewegt wird nur der Streifen darüber
    this.hafen=c;this.hafenKey=key;return c;
  },
  // Lebender Hintergrund: Wolken ziehen, Möwen, Warnlichter, Leuchtfeuer, fernes Wetterleuchten. Fällt in der Sparschaltung weg.
  himmel(ctx,level,t){
    const j=performance.now()-this.hafenT;
    if(this.hafenAlt&&j<620){ctx.globalAlpha=1-Ease.beide(j/620);ctx.drawImage(this.hafenAlt,0,0,WG_W,WG_H);ctx.globalAlpha=1;}
    if(SAFT_RUHIG||Saft.sparsam)return;
    const S=wgStimmung(level);
    ctx.fillStyle=S.regen?'rgba(9,14,26,0.20)':'rgba(255,255,255,0.045)';
    for(let i=0;i<2;i++){const x=((i*431+t*(5+i*1.7))%900)-130,y=92+i*31%74;ctx.beginPath();ctx.ellipse(x,y,72+i*11,8+i%2*3,0,0,7);ctx.ellipse(x+26,y-7,38,8,0,0,7);ctx.fill();}
    if(S.moewe){ctx.strokeStyle='rgba(244,248,255,0.62)';ctx.lineWidth=1.6;ctx.beginPath();
      for(let i=0;i<3;i++){const x=((t*(17+i*4)+i*260)%820)-90,y=128+i*17+Math.sin(t*0.8+i*2)*9,w=6.5+i,q=Math.sin(t*(5+i)+i)*4;
        ctx.moveTo(x-w,y-q);ctx.quadraticCurveTo(x-w*0.4,y-3-q*0.3,x,y);ctx.quadraticCurveTo(x+w*0.4,y-3-q*0.3,x+w,y-q);}ctx.stroke();}
    if(S.leucht){const w=t*0.9%6.283,c=Math.cos(w),l=190*Math.abs(c)+20,s=c<0?-1:1;   // Lichtkegel dreht sich: lang quer, kurz zum Betrachter
      const g=ctx.createLinearGradient(599,0,599+s*l,0);g.addColorStop(0,'rgba(255,236,170,0.30)');g.addColorStop(1,'rgba(255,236,170,0)');
      ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(599,215);ctx.lineTo(599+s*l,199);ctx.lineTo(599+s*l,235);ctx.closePath();ctx.fill();
      ctx.fillStyle='rgba(255,240,190,'+(0.25+0.5*Math.max(0,1-Math.abs(c)*2.5)).toFixed(2)+')';ctx.beginPath();ctx.arc(599,216,7,0,7);ctx.fill();}
    ctx.fillStyle='rgba(255,179,71,'+(Math.sin(t*2.6)>0.4?0.95:0.25)+')';for(const x of[94,476]){ctx.beginPath();ctx.arc(x,189,1.9,0,7);ctx.fill();}
    if(S.blitz){const p=t%8.5;if(p<0.34){                // Wetterleuchten hinter den Wolken, stumm und weich
      const a=(p<0.09?p/0.09:1-(p-0.09)/0.25)*0.30,x=140+(Math.floor(t/8.5)*173)%360,g=ctx.createRadialGradient(x,120,8,x,120,190);
      g.addColorStop(0,'rgba(205,220,255,'+a.toFixed(3)+')');g.addColorStop(1,'rgba(205,220,255,0)');ctx.fillStyle=g;ctx.fillRect(0,62,WG_W,WG_WASSER_Y-62);}}
  },
  // Kleinteile, die sich kaum ändern (Laufkatze, Vorschau): einmal gemalt, je Bild nur kopiert. x, y, b, h: Ausschnitt im Feld
  kopie(ctx,key,x,y,b,h,k,malen){
    key+='|'+k.toFixed(3);let c=this.stempel.get(key);
    if(!c){if(this.stempel.size>40)this.stempel.clear();const L=wgLeinwand(b,h,k);c=L[0];L[1].translate(-x,-y);malen(L[1]);this.stempel.set(key,c);}
    ctx.drawImage(c,x,y,b,h);
  },
  // Laufkatze: Gehäuse, rollende Räder, Seile, gelber Greifrahmen. dreh: Pendelwinkel, seil: Länge bis zum Rahmen, b: Rahmenbreite
  katze(ctx,kx,farbe,seil,dreh,b,offen,k){
    ctx.save();ctx.translate(kx,64);ctx.rotate(dreh);
    ctx.strokeStyle='#dfe7f5';ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(-6,0);ctx.lineTo(-b*0.34,seil-4);ctx.moveTo(6,0);ctx.lineTo(b*0.34,seil-4);ctx.stroke();
    ctx.fillStyle='#ffc845';ctx.strokeStyle='#0a1322';ctx.lineWidth=1.2;ctx.beginPath();ctx.roundRect(-b/2+1,seil-4.5,b-2,4.5,1.5);ctx.fill();ctx.stroke();
    ctx.lineWidth=2.4;ctx.strokeStyle='#ffc845';ctx.beginPath();for(const s of[-1,1]){const x=s*(b/2-2);ctx.moveTo(x,seil-2);ctx.lineTo(x+s*offen*5,seil+4);}ctx.stroke();
    ctx.restore();
    ctx.save();ctx.translate(kx,0);
    this.kopie(ctx,'katze'+farbe,-26,41,52,26,k,x=>{
      x.fillStyle='#0b1122';x.beginPath();x.roundRect(-24,43,48,22,7);x.fill();x.fillStyle=farbe;x.beginPath();x.roundRect(-22,45,44,18,5);x.fill();
      x.fillStyle='rgba(255,255,255,0.30)';x.beginPath();x.roundRect(-20,46,40,4,2);x.fill();x.fillStyle='rgba(5,10,24,0.28)';x.fillRect(-22,58,44,4);
      x.fillStyle='#0b1122';x.beginPath();for(const s of[-13,13]){x.moveTo(s+4.4,54.5);x.arc(s,54.5,4.4,0,7);}x.fill();});
    const w=kx/4.4,c=Math.cos(w)*3,s=Math.sin(w)*3;ctx.strokeStyle='#9fb0d0';ctx.lineWidth=1.3;ctx.beginPath();
    for(const m of[-13,13]){ctx.moveTo(m-c,54.5-s);ctx.lineTo(m+c,54.5+s);}ctx.stroke();ctx.restore();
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
      x.fillStyle='rgba(5,10,24,0.30)';x.fillRect(-w/2,-h,3.4,h);x.fillRect(w/2-3.4,-h,3.4,h);x.fillRect(-w/2,-3.6,w,3.6);
      x.fillStyle='rgba(255,255,255,0.55)';x.fillRect(-w/2+2.5,-h+1.3,w-5,1.4);x.fillStyle='rgba(255,255,255,0.28)';x.fillRect(-w/2+1.2,-h+3,1.3,h-6);
      x.fillStyle='rgba(8,14,30,0.75)';for(const[a,b]of[[-w/2+1,-h+1],[w/2-4.4,-h+1],[-w/2+1,-4.4],[w/2-4.4,-4.4]])x.fillRect(a,b,3.4,3.4);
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
    if(a>=0.55&&!SAFT_RUHIG){ctx.globalAlpha=0.35+0.3*Math.sin(performance.now()/110);ctx.beginPath();ctx.arc(x+r*p,y,12.5,0,7);ctx.fill();ctx.globalAlpha=1;}   // wird es eng, pulst die Blase
    ctx.beginPath();ctx.arc(x+r*p,y,8,0,7);ctx.fill();ctx.stroke();ctx.fillStyle='rgba(255,255,255,0.7)';ctx.beginPath();ctx.arc(x+r*p-2.6,y-2.8,2,0,7);ctx.fill();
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
  // Im Schiffsrahmen: Drehpunkt 0/0, Deck bei y = -10 von -D bis D. Als Formen gezeichnet: ein gedrehtes Bild kostet das Dreifache.
  schiff(ctx,level,D){
    const S=wgStimmung(level),n=D>=260?8:6,s=(D*2-96)/(n-1);
    let R=this.ruempfe.get(ctx);if(!R||R.l!==level){
      const F=new Path2D();F.moveTo(-D,-6);F.lineTo(D-1,-6);F.quadraticCurveTo(D-9,9,D-24,23);F.lineTo(-D+7,23);F.quadraticCurveTo(-D+3,12,-D,-6);F.closePath();
      const U=new Path2D();U.moveTo(-D+7,23);U.lineTo(D-24,23);U.quadraticCurveTo(D-32,33,D-44,40);U.lineTo(-D+30,40);U.quadraticCurveTo(-D+13,37,-D+7,23);U.closePath();
      const L=new Path2D();L.moveTo(-D+4,14);L.lineTo(D-14,14);for(let a=-D+90;a<D-60;a+=92){L.moveTo(a,0);L.lineTo(a,14);}
      const A=new Path2D();A.moveTo(D-34,4);A.lineTo(D-34,15);A.moveTo(D-37,7);A.lineTo(D-31,7);A.moveTo(D-40,11);A.quadraticCurveTo(D-39,16,D-34,16);A.quadraticCurveTo(D-29,16,D-28,11);
      const B=[4.8,3.3].map(q=>{const P=new Path2D();for(let i=0;i<n;i++){const x=-D+48+s*i;P.moveTo(x+q,8);P.arc(x,8,q,0,7);}return P;});
      R={l:level,F,U,L,A,B};this.ruempfe.set(ctx,R);
    }
    ctx.fillStyle='#7c3b33';ctx.fill(R.U);ctx.fillStyle=S.rumpf;ctx.fill(R.F);
    ctx.fillStyle=S.hell;ctx.globalAlpha=0.5;ctx.fillRect(-D+2,-0.4,2*D-9,4.4);ctx.globalAlpha=1;ctx.fillStyle=S.tief;ctx.fillRect(-D+6,14,2*D-25,8);   // Licht oben, Schatten unten
    ctx.fillStyle='rgba(240,246,255,0.8)';ctx.fillRect(-D+7,21.6,2*D-30,1.8);
    ctx.strokeStyle='rgba(4,8,20,0.26)';ctx.lineWidth=1;ctx.stroke(R.L);
    ctx.fillStyle=S.streif;ctx.fillRect(-D+1,-5,2*D-3,4.6);
    ctx.fillStyle='#0a1322';ctx.fill(R.B[0]);ctx.fillStyle='#ffdf8c';ctx.fill(R.B[1]);
    ctx.strokeStyle='#e9eefa';ctx.lineWidth=1.7;ctx.stroke(R.A);
    ctx.fillStyle='#0a1322';ctx.fillRect(-D-1,-10.6,2*D+2,5.8);ctx.fillStyle='#e6ecf8';ctx.fillRect(-D,-10,2*D,2.4);ctx.fillStyle='#b98d5b';ctx.fillRect(-D,-7.6,2*D,2.2);
  },
  // Deckshaus in der Mitte (Regel 3): Umriss genau wie die Physik (halbe Breite s, First h, Dachneigung k), Deck bei y = -10
  haus(ctx,M,level,t){
    const S=wgStimmung(level),w=M.s,wand=-10-(M.h-M.k*M.s),first=-10-M.h;
    ctx.strokeStyle='#c9d4ea';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,first);ctx.lineTo(0,first-20);ctx.stroke();   // Mast mit Wimpel
    ctx.fillStyle='#ffd166';ctx.beginPath();ctx.moveTo(1,first-20);ctx.quadraticCurveTo(9,first-21+Math.sin(t*4)*2,18,first-15+Math.sin(t*4+1)*2);ctx.lineTo(1,first-10);ctx.closePath();ctx.fill();
    ctx.fillStyle='#e9eef8';ctx.fillRect(-w,wand,2*w,-10-wand);ctx.fillStyle='rgba(8,18,44,0.16)';ctx.fillRect(w*0.45,wand,w*0.55,-10-wand);
    ctx.fillStyle=S.streif;ctx.fillRect(-w,-22,2*w,4);
    ctx.fillStyle='#0a1322';ctx.fillRect(-w+5,wand+7,2*w-10,14);ctx.fillStyle='#ffdf8c';for(let i=0;i<3;i++)ctx.fillRect(-w+7+i*13.2,wand+9,11.4,10);
    ctx.fillStyle='#8ea2c6';ctx.fillRect(-5,-34,10,24);ctx.fillStyle='#0a1322';ctx.fillRect(2,-23,1.8,1.8);
    ctx.fillStyle=S.streif;ctx.strokeStyle='#0a1322';ctx.lineWidth=1.8;ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(-w-2,wand+1);ctx.lineTo(0,first);ctx.lineTo(w+2,wand+1);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.strokeRect(-w,wand,2*w,-10-wand);
  },
  mast(ctx,t){                                         // Mitte des Schiffs: Mast mit Wimpel, steht hinter den Kisten
    ctx.fillStyle='#c9d4ea';ctx.fillRect(-1.5,-72,3,62);
    ctx.fillStyle='#ffd166';ctx.beginPath();ctx.moveTo(1.5,-71);ctx.quadraticCurveTo(13,-73+Math.sin(t*4)*2.5,25,-65+Math.sin(t*4+1)*2.5);ctx.lineTo(1.5,-58);ctx.closePath();ctx.fill();
    ctx.beginPath();ctx.arc(0,-74,3,0,7);ctx.fill();
  },
  // Wellenlinie über die volle Breite, 20 px über jeden Rand hinaus (der Stoß verschiebt das Bild); see: Anteil der Hafenoberfläche
  wellenzug(ctx,y,amp,l,ph,see,nur,tief){
    ctx.beginPath();if(!nur)ctx.moveTo(-20,tief||WG_H+20);
    for(let x=-20;x<=WG_W+20;x+=10){const Y=y+Math.sin(x*l+ph)*amp+Math.sin(x*l*2.3+ph*1.4)*amp*0.35-(see?WgSee.hoehe(x)*see:0);if(nur&&x===-20)ctx.moveTo(x,Y);else ctx.lineTo(x,Y);}
    if(!nur){ctx.lineTo(WG_W+20,tief||WG_H+20);ctx.closePath();}
  },
  spiegelY(level,x,t,mehr){const a=wgStimmung(level).welle*0.8+mehr;return WG_WASSER_Y+Math.sin(x*0.035+t*2.2)*a+Math.sin(x*0.035*2.3+t*2.2*1.4)*a*0.35-WgSee.hoehe(x);},
  wasserHinten(ctx,level,t){const S=wgStimmung(level);ctx.fillStyle=S.fern;this.wellenzug(ctx,WG_WASSER_Y-3,S.welle*0.8,0.027,t*1.3+2,0.5,false,WG_WASSER_Y+26);ctx.fill();},
  wasserVorn(ctx,level,t,mehr){
    const amp=wgStimmung(level).welle*0.8+mehr,F=WG_SEE[Math.max(0,Math.min(4,level-1))];
    if(!this.wasser||this.wasser.c!==ctx||this.wasser.l!==level){const g=ctx.createLinearGradient(0,WG_WASSER_Y,0,WG_H);g.addColorStop(0,F[0]);g.addColorStop(1,F[1]);this.wasser={c:ctx,g,l:level};}
    this.wellenzug(ctx,WG_WASSER_Y,amp,0.035,t*2.2,1);ctx.fillStyle=this.wasser.g;ctx.fill();
    this.wellenzug(ctx,WG_WASSER_Y,amp,0.035,t*2.2,1,true);ctx.strokeStyle='rgba(214,240,255,0.72)';ctx.lineWidth=2;ctx.stroke();
    if(!Saft.sparsam){                                 // Glanz: kurze Lichtstriche, in Hafen 1 und 3 dichter unter Sonne und Mond
      ctx.strokeStyle=F[2];ctx.lineCap='round';
      for(let i=0;i<14;i++){const e=(i*0.618+0.13)%1,y=WG_WASSER_Y+12+(i*37%54),w=(5+i%4*4)*(1+(y-WG_WASSER_Y)/60),mitte=level===3?120:level===1?320:0;
        const x=mitte&&i%2?mitte+(e-0.5)*(60+(y-WG_WASSER_Y)*1.6):((e*760+t*(i%2?6:-5))%700+700)%700-30,a=0.34*Math.max(0,Math.sin(t*1.7+i*1.9));
        if(a<0.03)continue;ctx.globalAlpha=a;ctx.lineWidth=1.2+(y-WG_WASSER_Y)/60;ctx.beginPath();ctx.moveTo(x-w,y);ctx.lineTo(x+w,y);ctx.stroke();}
      ctx.globalAlpha=1;ctx.lineCap='butt';
    }
  },
  regen(ctx,level,t){
    const n=SAFT_RUHIG?0:wgStimmung(level).regen;if(!n)return;
    ctx.strokeStyle='rgba(190,214,240,0.26)';ctx.lineWidth=1.3;ctx.beginPath();
    for(let i=0;i<n;i++){const y=((i*83+t*(430+i%5*40))%(WG_H+30))-20,x=((i*137.5-y*0.3)%WG_W+WG_W)%WG_W;ctx.moveTo(x,y);ctx.lineTo(x-4,y+14);}
    ctx.stroke();
  },
  ruf(ctx,x,y,text,farbe,alpha,schrift,gross){         // kurzer Ruf über dem Schiff, springt auf
    ctx.save();ctx.translate(x,y);ctx.scale(gross,gross);x=y=0;ctx.globalAlpha=alpha;ctx.font='900 '+(schrift+4)+'px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.lineJoin='round';ctx.strokeStyle='#0b1122';ctx.lineWidth=6;ctx.strokeText(text,x,y);ctx.fillStyle=farbe;ctx.fillText(text,x,y);ctx.restore();
  }
};
