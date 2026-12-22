/* ═ panzer.js · Bild und Klang: Hallenboden, Panzer, Wirkung der Ereignisse (Runde 2, 22.12.2026)
   Nur Darstellung in Spielpunkten (480 × 320), keine Regeln, nichts davon geht ins Netz. Teures (Boden, Panzer) liegt einmal
   gemalt in eigenen Leinwänden. Kettenspuren, Kratzer und Brandflecken kommen in die Bodenkopie, sie kosten danach nichts mehr. */
const PZ_UEBER=24;                                       // der Boden reicht so weit über das Feld: kein Streifen beim Stoß
const PZ_RUHIG=typeof SAFT_RUHIG!=='undefined'&&SAFT_RUHIG;   // Node-Proben ohne Saft: wie mit Bewegung
const PZ_HOLZ=['#c98a52','#8a5a34','#e0ab74'],PZ_STAHL=['#dfe9f7','#8ea3bf','#ffe08a'];
const pzPan=x=>Math.max(-0.7,Math.min(0.7,(x/PZ_W-0.5)*1.4));
function pzLeinwand(w,h){const c=typeof document!=='undefined'&&document.createElement?document.createElement('canvas'):null;
  if(!c||typeof c.getContext!=='function')return null;c.width=w;c.height=h;return c.getContext('2d')&&c;}   // Node-Attrappe: null
function pzRund(x,l,o,b,h,r){x.beginPath();if(x.roundRect)x.roundRect(l,o,b,h,r);else x.rect(l,o,b,h);}
function pzMischen(f,g,a){const z=s=>{const n=parseInt(s.slice(1),16);return [n>>16,n>>8&255,n&255];},A=z(f),B=z(g);
  return '#'+A.map((v,i)=>Math.round(v+(B[i]-v)*a).toString(16).padStart(2,'0')).join('');}
const pzHex=f=>/^#[0-9a-f]{6}$/i.test(f)?f:'#8fa3b8';

// ── Boden: Betonplatten einer Übungshalle, Lampe oben links, Kisten mit Höhe und Schatten ──
function pzHalle(x,bl,stahl){
  const U=PZ_UEBER;let s=7;const zf=()=>(s=(s*16807)%2147483647)/2147483647;   // fester Zufall: jedes Gerät malt denselben Boden
  x.fillStyle='#27324a';x.fillRect(-U,-U,PZ_W+2*U,PZ_H+2*U);
  for(let i=0;i<6;i++)for(let n=0;n<4;n++){const a=zf();x.fillStyle=a<0.5?'rgba(8,13,26,'+(0.05+a*0.22)+')':'rgba(160,186,226,'+(a-0.5)*0.13+')';x.fillRect(i*80,n*80,80,80);}
  for(let i=0;i<520;i++){x.fillStyle=zf()<0.5?'rgba(6,10,20,.22)':'rgba(190,208,236,.10)';x.fillRect(zf()*PZ_W,zf()*PZ_H,0.6+zf()*1.4,0.6+zf());}
  x.lineWidth=1;for(let i=1;i<6;i++){x.fillStyle='rgba(5,9,18,.5)';x.fillRect(i*80-0.6,0,1.2,PZ_H);x.fillStyle='rgba(180,204,240,.08)';x.fillRect(i*80+0.6,0,0.8,PZ_H);}
  for(let n=1;n<4;n++){x.fillStyle='rgba(5,9,18,.5)';x.fillRect(0,n*80-0.6,PZ_W,1.2);x.fillStyle='rgba(180,204,240,.08)';x.fillRect(0,n*80+0.6,PZ_W,0.8);}
  x.strokeStyle='rgba(226,236,252,.10)';x.lineWidth=3;x.beginPath();x.arc(PZ_W/2,PZ_H/2,62,0,7);x.stroke();   // abgefahrene Bodenfarbe
  x.lineWidth=2;for(const [px,py] of PZ_STARTS)x.strokeRect(px-23,py-23,46,46);
  const l=x.createRadialGradient(130,60,10,130,60,330);l.addColorStop(0,'rgba(255,226,170,.20)');l.addColorStop(0.5,'rgba(255,214,150,.06)');l.addColorStop(1,'rgba(4,7,18,.34)');
  x.fillStyle=l;x.fillRect(-U,-U,PZ_W+2*U,PZ_H+2*U);
  // Rand: Stahlkante mit Warnstreifen, bis über das Bild hinaus
  x.save();x.beginPath();x.rect(-U,-U,PZ_W+2*U,PZ_H+2*U);x.rect(4,4,PZ_W-8,PZ_H-8);x.clip('evenodd');
  x.fillStyle='#171d2b';x.fillRect(-U,-U,PZ_W+2*U,PZ_H+2*U);x.strokeStyle='#a98a3a';x.lineWidth=6;
  for(let i=-PZ_H-U;i<PZ_W+U;i+=20){x.beginPath();x.moveTo(i,PZ_H+U);x.lineTo(i+PZ_H+2*U,-U);x.stroke();}
  x.fillStyle='rgba(6,10,20,.28)';x.fillRect(-U,-U,PZ_W+2*U,PZ_H+2*U);x.restore();
  x.fillStyle='rgba(4,7,16,.35)';x.fillRect(4,4,PZ_W-8,5);x.fillRect(4,9,5,PZ_H-13);      // Schatten der Kante, Licht von oben links
  x.strokeStyle='rgba(214,228,250,.35)';x.lineWidth=1;x.strokeRect(4,4,PZ_W-8,PZ_H-8);
  for(const [bx,by,bw,bh] of bl)for(const [d,a] of [[9,0.16],[6,0.2],[3,0.24]]){x.fillStyle='rgba(3,6,14,'+a+')';   // Schatten der Kisten
    x.beginPath();x.moveTo(bx+bw,by);x.lineTo(bx+bw+d,by+d);x.lineTo(bx+bw+d,by+bh+d);x.lineTo(bx+d,by+bh+d);x.lineTo(bx,by+bh);x.lineTo(bx+bw,by+bh);x.fill();}
  bl.forEach(b=>stahl?pzContainer(x,b):pzStapel(x,b));
}
// Kistenlager: Was stehen bleibt, ist ein Container aus Stahl. Was man wegschießen kann, ist aus Holz
function pzContainer(x,[l,o,b,h]){const quer=b>=h,g=quer?x.createLinearGradient(0,o,0,o+h):x.createLinearGradient(l,0,l+b,0);
  g.addColorStop(0,'#7fa0bd');g.addColorStop(0.3,'#527493');g.addColorStop(1,'#2b435c');x.fillStyle=g;x.fillRect(l,o,b,h);
  const n=Math.max(2,Math.round((quer?b:h)/6));for(let i=1;i<n;i++){const p=(quer?b:h)*i/n;x.fillStyle='rgba(8,18,32,.42)';if(quer)x.fillRect(l+p-0.8,o+2.5,1.4,h-5);else x.fillRect(l+2.5,o+p-0.8,b-5,1.4);
    x.fillStyle='rgba(214,234,255,.2)';if(quer)x.fillRect(l+p+0.6,o+2.5,0.8,h-5);else x.fillRect(l+2.5,o+p+0.6,b-5,0.8);}
  x.strokeStyle='#16273a';x.lineWidth=1.6;x.strokeRect(l+0.8,o+0.8,b-1.6,h-1.6);x.fillStyle='rgba(224,240,255,.5)';x.fillRect(l+1,o+1,b-2,1.1);x.fillRect(l+1,o+1,1.1,h-2);}
// Ein Hindernis in ganzen Kisten: Teile [x,y,b,h]
function pzTeile([bx,by,bw,bh]){const k=Math.min(bw,bh),nx=Math.max(1,Math.round(bw/k)),ny=Math.max(1,Math.round(bh/k)),w=bw/nx,h=bh/ny,o=[];
  for(let i=0;i<nx;i++)for(let n=0;n<ny;n++)o.push([bx+i*w,by+n*h,w,h]);return o;}
function pzKiste(x,l,o,b,h){const q=Bild.img('pz_block');
  if(q)x.drawImage(q,l,o,b,h);else{x.fillStyle='#7d5136';x.fillRect(l,o,b,h);x.strokeStyle='#4a2f1f';x.lineWidth=2;x.strokeRect(l+1,o+1,b-2,h-2);}
  x.fillStyle='rgba(255,226,176,.30)';x.fillRect(l,o,b,1.4);x.fillRect(l,o,1.4,h);        // Licht oben und links
  x.fillStyle='rgba(10,6,8,.38)';x.fillRect(l,o+h-2,b,2);x.fillRect(l+b-2,o,2,h);}
function pzStapel(x,b){for(const t of pzTeile(b))pzKiste(x,t[0],t[1],t[2],t[3]);}
/* Wo eine Kugel aufschlägt: {holz, nx, ny (zeigt ins Feld), teil}. Das Ereignis nennt nur den Ort. */
function pzAufschlag(bl,x,y,stahl){
  let best=null,bd=PZ_KR+7;
  for(const b of bl){const dx=Math.max(b[0]-x,0,x-b[0]-b[2]),dy=Math.max(b[1]-y,0,y-b[1]-b[3]),d=Math.hypot(dx,dy);if(d<bd){bd=d;best=b;}}
  if(best){const cx=Math.max(best[0],Math.min(best[0]+best[2],x)),cy=Math.max(best[1],Math.min(best[1]+best[3],y));let nx=x-cx,ny=y-cy;const n=Math.hypot(nx,ny)||1;
    if(!nx&&!ny)ny=-1;let teil=null,td=1e9;for(const t of pzTeile(best)){const d=Math.hypot(t[0]+t[2]/2-x,t[1]+t[3]/2-y);if(d<td){td=d;teil=t;}}
    return {holz:!stahl,nx:nx/n,ny:ny/n,teil:stahl?null:teil,px:cx,py:cy};}
  const R=[[x,1,0],[PZ_W-x,-1,0],[y,0,1],[PZ_H-y,0,-1]].sort((a,b)=>a[0]-b[0])[0];
  return {holz:false,nx:R[1],ny:R[2],teil:null,px:x-R[1]*PZ_KR,py:y-R[2]*PZ_KR};
}

// ── Panzer: Wanne und Turm einmal je Farbe gemalt (vierfach), Ketten laufen als Strichmuster ──
const pzWannen={};
function pzWanne(f){if(pzWannen[f]!==undefined)return pzWannen[f];const c=pzLeinwand(160,128);if(!c)return pzWannen[f]=null;
  const x=c.getContext('2d'),d=pzMischen(f,'#0b1020',0.55),h=pzMischen(f,'#ffffff',0.45);x.setTransform(4,0,0,4,80,64);
  x.fillStyle='#0b1020';pzRund(x,-13.5,-8.5,27,17,4);x.fill();
  const g=x.createLinearGradient(0,-8,0,8);g.addColorStop(0,h);g.addColorStop(0.35,f);g.addColorStop(1,d);x.fillStyle=g;pzRund(x,-12.6,-7.6,25.2,15.2,3.4);x.fill();
  x.fillStyle=pzMischen(f,'#ffffff',0.22);pzRund(x,-8,-5.4,15,10.8,2.4);x.fill();
  x.fillStyle=d;x.fillRect(8.6,-4.6,1.6,9.2);x.fillRect(-11.2,-4.4,1.5,3);x.fillRect(-11.2,1.4,1.5,3);   // Bugkante, Auspuff
  x.fillStyle='#fff6d8';x.beginPath();x.arc(11.4,-5,1.2,0,7);x.arc(11.4,5,1.2,0,7);x.fill();                // Scheinwerfer: vorn ist vorn
  return pzWannen[f]=c;}
const pzTuerme={};
function pzTurmBild(f){if(pzTuerme[f]!==undefined)return pzTuerme[f];const c=pzLeinwand(180,80);if(!c)return pzTuerme[f]=null;
  const x=c.getContext('2d'),d=pzMischen(f,'#0b1020',0.6);x.setTransform(4,0,0,4,60,40);
  x.fillStyle='#0b1020';pzRund(x,3,-3.3,18.4,6.6,1.5);x.fill();x.beginPath();x.arc(0,0,8,0,7);x.fill();
  const r=x.createLinearGradient(0,-2.5,0,2.5);r.addColorStop(0,'#f5f9ff');r.addColorStop(0.5,'#b9c9de');r.addColorStop(1,'#6f829c');x.fillStyle=r;x.fillRect(4,-2.3,13.5,4.6);
  x.fillStyle='#dfe9f7';pzRund(x,17,-3.3,4,6.6,1);x.fill();x.fillStyle='#5c6d86';x.fillRect(19.8,-2,1,4);
  const g=x.createRadialGradient(-2.4,-2.6,0.5,0,0,7.2);g.addColorStop(0,'#ffffff');g.addColorStop(0.35,pzMischen(f,'#ffffff',0.4));g.addColorStop(1,d);x.fillStyle=g;x.beginPath();x.arc(0,0,7,0,7);x.fill();
  x.strokeStyle='rgba(8,12,24,.55)';x.lineWidth=0.9;x.beginPath();x.arc(-1,0,3.1,0,7);x.stroke();
  return pzTuerme[f]=c;}
// Sockel des Wachturms: achteckige Stahlplatte mit Bolzen, fährt nicht
function pzSockel(x,f){const e=r=>{x.beginPath();for(let i=0;i<8;i++){const w=(i+0.5)*Math.PI/4;x.lineTo(Math.cos(w)*r,Math.sin(w)*r);}x.closePath();};
  x.fillStyle='#0b1020';e(16.5);x.fill();x.fillStyle='#5b6d85';e(15);x.fill();x.fillStyle='#3d4d63';e(12.4);x.fill();x.fillStyle=f;e(10);x.fill();x.fillStyle='rgba(8,12,24,.35)';e(8.6);x.fill();
  x.fillStyle='#cfdcec';for(let i=0;i<4;i++){const w=i*Math.PI/2;x.beginPath();x.arc(Math.cos(w)*13.4,Math.sin(w)*13.4,1.1,0,7);x.fill();}}
function pzKetten(x,weg,k){                             // k = Kettenbreite außen; weg = gefahrene Strecke
  x.fillStyle='#0a0f1c';for(const y of [-12,6.6]){pzRund(x,-14.5,y,29,5.4,2.4);x.fill();}
  x.strokeStyle='#4f617d';x.lineWidth=3.6;x.setLineDash([1.7,2.3]);x.lineDashOffset=-(weg||0);
  for(const y of [-9.3,9.3]){x.beginPath();x.moveTo(-13,y);x.lineTo(13,y);x.stroke();}x.setLineDash([]);}

// Weiche Rauchwolke, einmal je Farbe gemalt
const pzWolken={};
function pzWolke(f){if(pzWolken[f]!==undefined)return pzWolken[f];const c=pzLeinwand(48,48);if(!c)return pzWolken[f]=null;const x=c.getContext('2d'),n=parseInt(f.slice(1),16),z=(n>>16)+','+(n>>8&255)+','+(n&255);
  for(const [a,b,r] of [[24,24,22],[17,20,14],[31,27,15],[24,16,13]]){const g=x.createRadialGradient(a,b,0,a,b,r);g.addColorStop(0,'rgba('+z+',.42)');g.addColorStop(0.55,'rgba('+z+',.2)');g.addColorStop(1,'rgba('+z+',0)');x.fillStyle=g;x.fillRect(0,0,48,48);}
  return pzWolken[f]=c;}

// ── Alles, was nur dieses Gerät sieht und hört. Mischt sich in gPanzer (Object.assign am Ende von panzer.js). ──
const pzWirkung={
  fxNeu(){this.fx={rauch:[],weg:{},stoss:{},kisten:{},turm:[],ruhe:{},alt:{},scheiben:0,ab:performance.now()};if(this.boden)this.boden.frisch=false;},
  // Dasselbe Ereignis zweimal in 90 ms (doppeltes Paket) wirkt nur einmal
  doppelt(e,t){const a=this.fx.alt,k=e.join();if(t-(a[k]||-1e9)<90)return true;a[k]=t;return false;},
  ton(n,x,o){Klang.fein(n,Object.assign({pan:x==null?0:pzPan(x)},o));},
  // Rauch und Staub: n Wölkchen, die wachsen, sich drehen und verwehen. o: vx vy r leben breit (Leben in Bildern)
  rauch(x,y,f,n,o){const L=this.fx.rauch;n=PZ_RUHIG?Math.ceil(n/2):n;
    for(let i=0;i<n;i++)L.push({x:x+(Math.random()-0.5)*o.breit,y:y+(Math.random()-0.5)*o.breit*0.6,vx:(o.vx||0)*(0.6+Math.random()*0.8)+(Math.random()-0.5)*0.5,vy:(o.vy||0)*(0.6+Math.random()*0.8)+(Math.random()-0.5)*0.4,
      r:o.r*(1.3+Math.random()),w:Math.random()*6,dw:(Math.random()-0.5)*0.05,l:1,dl:1/(o.leben*(0.8+Math.random()*0.7)),f});
    if(L.length>70)L.splice(0,L.length-70);},
  rauchZeichnen(x,db){const L=this.fx.rauch;for(let i=L.length-1;i>=0;i--){const p=L[i];p.l-=p.dl*db;if(p.l<=0){L.splice(i,1);continue;}
      const ab=Math.pow(0.93,db);p.vx*=ab;p.vy*=ab;p.x+=p.vx*db;p.y+=p.vy*db;p.w+=p.dw*db;const b=pzWolke(p.f),r=p.r*(1+(1-p.l)*1.9);if(!b)continue;
      x.save();x.translate(p.x,p.y);x.rotate(p.w);x.globalAlpha=Math.min(1,p.l*1.5);x.drawImage(b,-r,-r,2*r,2*r);x.restore();}},
  // Malt in die Bodenkopie: fn(ctx) in Spielpunkten
  aufBoden(fn){const b=this.boden;if(!b||!b.frisch)return;b.x.save();fn(b.x);b.x.restore();},
  wirkung(e){
    const t=performance.now();if(!this.fx)this.fxNeu();if(this.doppelt(e,t))return;
    const st=this.st,art=e[0],bl=st&&st.bl||PZ_BLOECKE,p=st&&st.p&&st.p[e[1]];
    if(art==='schuss'){if(!p||p.x==null)return;
      const ich=e[1]===myJid,w=!isHost&&p.bt!=null?p.bt:p.tw==null?p.a||0:p.tw,c=Math.cos(w),s=Math.sin(w),mx=p.x+c*22,my=p.y+s*22;
      this.ton('schuss',p.x,{vol:ich?0.8:0.42,hoehe:p.profil==='drohne'?1.35:p.profil==='turm'?0.78:1,ab:50,sonst:()=>{if(ich)Klang.tipp();}});
      this.rauch(mx,my,'#dfe5ee',3,{vx:c*1.5,vy:s*1.5,r:2.6,leben:20,breit:3});
      Saft.splitter(mx,my,['#ffe08a','#fff6d8'],3,{winkel:w,streu:0.7,tempo:4.5,leben:9,g:0,gross:2.4});
      Saft.splitter(p.x-c*3,p.y-s*3,'#e2b04a',1,{winkel:w+1.9,streu:0.5,tempo:2,leben:26,g:0.05,gross:3.4});   // Hülse
      if(ich)Saft.stoss(-c*1.6,-s*1.6);}
    if(art==='abprall'||art==='puff'){const [,x,y]=e,A=pzAufschlag(bl,x,y,st&&st.stahl),w=Math.atan2(A.ny,A.nx),ende=art==='puff';
      this.ton(A.holz?'holz':'stahl',x,{vol:ende?0.35:0.55,hoehe:ende?0.86:1,ab:45,sonst:()=>{if(!ende)Klang.wand();}});
      Saft.splitter(A.px,A.py,A.holz?PZ_HOLZ:PZ_STAHL,ende?7:5,{winkel:w,streu:1.9,tempo:A.holz?2.2:3.2,leben:A.holz?24:13,g:0.04,gross:A.holz?3.6:2.2});
      if(!A.holz)Saft.funken(A.px,A.py,'#ffe9b0',4,1.3,10);
      this.rauch(x,y,A.holz?'#c9a888':'#aab6c8',ende?4:2,{vx:A.nx*0.5,vy:A.ny*0.5,r:ende?3:2.2,leben:22,breit:4});
      if(A.teil)this.fx.kisten[A.teil[0]+'/'+A.teil[1]]={t,T:A.teil};
      this.aufBoden(q=>{q.globalAlpha=0.55;q.fillStyle=A.holz?'#2a170d':'#0a0f1c';q.beginPath();q.arc(A.px-A.nx*1.5,A.py-A.ny*1.5,1.7+Math.random(),0,7);q.fill();});}
    if(art==='kiste'){const [,i,s,x,y,von]=e,q=st&&st.ki&&st.ki[i];if(!q)return;const [l,o]=q.r,mx=l+PZ_KISTE/2,my=o+PZ_KISTE/2,k=st.p[von],w=k&&k.x!=null?Math.atan2(my-k.y,mx-k.x):0,ich=von===myJid;
      this.fx.kisten[l+'/'+o]={t,T:[l,o,PZ_KISTE,PZ_KISTE],weg:s<=0};
      this.ton('holz',x,{vol:s>0?0.6:0.95,hoehe:s>0?0.92:0.62,streu:0.05,ab:45,sonst:()=>Klang.wand()});
      if(s>0){Saft.splitter(x,y,PZ_HOLZ,6,{winkel:w+Math.PI,streu:1.8,tempo:2.4,leben:24,g:0.04,gross:3.6});this.rauch(x,y,'#c9a888',2,{r:2.4,leben:22,breit:5});return;}
      this.ton('klonk',x,{vol:0.35,hoehe:0.7,start:0.05,sonst:()=>{}});                                         // Kiste bricht: tiefer Schlag, Bretter fliegen in Schussrichtung weiter
      Saft.splitter(mx,my,PZ_HOLZ,18,{winkel:w,streu:3.2,tempo:3.8,leben:38,g:0.06,gross:6.5});Saft.ring(mx,my,'#ffe0a8',26,16,3);this.rauch(mx,my,'#c9a888',6,{vx:Math.cos(w)*0.6,vy:Math.sin(w)*0.6,r:5,leben:36,breit:18});
      Saft.stoss(Math.cos(w)*(ich?2.6:1.2),Math.sin(w)*(ich?2.6:1.2));
      this.aufBoden(q2=>{q2.fillStyle='rgba(20,12,8,.3)';q2.fillRect(l+2,o+2,PZ_KISTE-4,PZ_KISTE-4);for(let n=0;n<7;n++){q2.save();q2.translate(l+3+(n*37%19),o+3+(n*53%18));q2.rotate(n*1.7);q2.fillStyle=PZ_HOLZ[n%3];q2.globalAlpha=0.6;q2.fillRect(-4,-0.9,7+n%3*2,1.8);q2.restore();}});}
    if(art==='sturm'){this.ton('sturm',null,{vol:0.8,streu:0,sonst:()=>Klang.horn()});Saft.stoss(10,3);}
    if(art==='scheibe'){const [,,,x,y]=e,n=this.fx.scheiben++;
      this.ton('scheibe',x,{vol:0.8,streu:0,hoehe:Math.pow(2,[0,2,4,7,9,12][Math.min(5,n)]/12),sonst:()=>Klang.punkt()});   // jede Scheibe eine Stufe höher
      Saft.splitter(x,y,['#f4f1e8','#e0564f','#f4f1e8','#c23f3a'],12,{tempo:3,leben:30,g:0.07,gross:5});Saft.ring(x,y,'#ffd166',30,20,3);Saft.stoss(0,2);
      this.aufBoden(q=>{q.globalAlpha=0.3;q.fillStyle='#05080f';q.beginPath();q.arc(x,y,PZ_SC_R*0.8,0,7);q.fill();});}
    if(art==='treffer'){const [,j,x,y,von]=e,ich=j===myJid,f=pzFarbe(st,j),k=von&&von!==j&&st.p[von],w=k&&k.x!=null?Math.atan2(y-k.y,x-k.x):Math.random()*6;
      this.fx.stoss[j]={t,w};const rest=p?p.s:1;
      this.ton(ich?'getroffen':'klonk',x,{vol:ich?0.9:von===myJid?0.8:0.45,hoehe:ich?1:rest>=2?1:1.12,sonst:()=>Klang.treffer(ich?420:700)});
      Saft.splitter(x,y,[f,pzMischen(pzHex(f),'#ffffff',0.5),'#dfe9f7'],9,{winkel:w,streu:2.2,tempo:3.6,leben:24,g:0.05,gross:4});   // ein Stück Schild bricht heraus
      Saft.ring(x,y,'#ffffff',30,14,3);Saft.stoss(Math.cos(w)*(ich?6:2.4),Math.sin(w)*(ich?6:2.4));
      if(ich)this.fx.wehT=t;}
    if(art==='raus'){const [,j,x,y]=e,ich=j===myJid,f=pzFarbe(st,j);
      this.ton('raus',x,{vol:1,ab:120,sonst:()=>Klang.crash()});
      Saft.ring(x,y,'#fff1c2',58,18,7);Saft.ring(x,y,f,86,30,3);
      Saft.splitter(x,y,[f,'#39465e','#dfe9f7','#0f1626'],20,{tempo:4.6,leben:42,g:0.06,gross:6});
      Saft.funken(x,y,'#ffb347',14,3,24);this.rauch(x,y,'#4a5164',7,{r:7,leben:52,breit:16,vy:-0.3});this.rauch(x,y,'#b9a48c',5,{r:5,leben:34,breit:20});
      const w=(this.fx.stoss[j]||{w:-1}).w;if(!PZ_RUHIG)this.fx.turm.push({t,x,y,f,w,j});                       // der Turm fliegt im Bogen davon
      this.fx.knall={t,x,y};Saft.stoss(ich?0:3,ich?10:5);Saft.schuettel(ich?6:3);
      this.aufBoden(q=>{const g=q.createRadialGradient(x,y,2,x,y,27);g.addColorStop(0,'rgba(4,5,9,.75)');g.addColorStop(0.6,'rgba(4,5,9,.38)');g.addColorStop(1,'rgba(4,5,9,0)');q.fillStyle=g;q.fillRect(x-28,y-28,56,56);});}
  },
  // Rundenende: zwei Stäbe hinauf (eigene Runde) oder derselbe Klang tiefer und leiser
  rundenKlang(w){const mein=w===this.meineSeite();
    this.ton('runde',null,{vol:mein?0.9:0.5,hoehe:mein?1:0.84,streu:0,sonst:()=>{if(mein)Klang.punkt();else Klang.zug();}});},
  boden:null,
  bodenZeichnen(x,cv,bl,stahl){
    const U=PZ_UEBER,k=cv.width+'|'+cv.height+'|'+bl.length+bl[0]+(stahl?'s':'')+'|'+(Bild.img('pz_block')?1:0);let b=this.boden;
    if(!b||b.k!==k){const sx=cv.width/PZ_W,sy=cv.height/PZ_H,ux=Math.ceil(U*sx),uy=Math.ceil(U*sy),rein=pzLeinwand(cv.width+2*ux,cv.height+2*uy),c=rein&&pzLeinwand(rein.width,rein.height);
      if(!c||typeof x.getTransform!=='function'){pzHalle(x,bl,stahl);return;}
      const r=rein.getContext('2d');r.setTransform(sx,0,0,sy,ux,uy);pzHalle(r,bl,stahl);const cx=c.getContext('2d');cx.setTransform(sx,0,0,sy,ux,uy);
      b=this.boden={k,rein,c,x:cx,ux,uy,frisch:false};}
    if(!b.frisch){b.x.save();b.x.setTransform(1,0,0,1,0,0);b.x.globalAlpha=1;b.x.drawImage(b.rein,0,0);b.x.restore();b.frisch=true;}   // neue Runde: gefegt
    // auf ganze Bildpunkte und ohne Skalieren kopieren, sonst wird das ganze Bild jedes Mal neu gefiltert
    const m=x.getTransform();x.setTransform(1,0,0,1,0,0);x.drawImage(b.c,Math.round(m.e)-b.ux,Math.round(m.f)-b.uy);x.setTransform(m);
  },
  // Holzkisten des Kistenlagers: Schatten, Kiste, nach dem ersten Treffer mit Riss und Loch
  holzZeichnen(x,ki,t){for(const q of ki)if(q.s>0){const [l,o]=q.r;x.fillStyle='rgba(3,6,14,.4)';x.fillRect(l+4,o+5,PZ_KISTE,PZ_KISTE);}
    for(const q of ki)if(q.s>0){const [l,o]=q.r;pzKiste(x,l,o,PZ_KISTE,PZ_KISTE);if(q.s<PZ_KISTE_S){
      x.strokeStyle='#1c0f08';x.lineWidth=1.7;x.beginPath();x.moveTo(l+4,o+2);x.lineTo(l+10,o+9);x.lineTo(l+8,o+14);x.lineTo(l+15,o+22);x.moveTo(l+10,o+9);x.lineTo(l+20,o+6);x.moveTo(l+8,o+14);x.lineTo(l+2,o+18);x.stroke();
      x.fillStyle='rgba(16,8,4,.85)';x.beginPath();x.moveTo(l+8,o+8);x.lineTo(l+14,o+7);x.lineTo(l+16,o+12);x.lineTo(l+11,o+16);x.lineTo(l+7,o+13);x.fill();}}},
  // Kisten, die gerade getroffen wurden: heben sich kurz und werden heller
  kistenZeichnen(x,t){const K=this.fx.kisten;for(const k in K){const q=(t-K[k].t)/200;if(q>=1){delete K[k];continue;}
    if(K[k].weg)continue;
    const [l,o,b,h]=K[k].T,s=PZ_RUHIG?0:(1-q)*(1-q)*3.4;pzKiste(x,l-s,o-s,b+2*s,h+2*s);x.globalAlpha=(1-q)*0.3;x.fillStyle='#ffe9c4';x.fillRect(l-s,o-s,b+2*s,h+2*s);x.globalAlpha=1;}},
  // Kettenspur und Fahrtstaub: aus der gezeigten Bewegung, also auf jedem Gerät gleich
  spur(j,p,wa){const W=this.fx.weg[j]||(this.fx.weg[j]={x:p.x,y:p.y,weg:0,seit:0,st:0}),dx=p.x-W.x,dy=p.y-W.y,d=Math.hypot(dx,dy);W.x=p.x;W.y=p.y;
    if(d>25||!p.lebt)return W;W.weg+=d*(Math.cos(wa)*dx+Math.sin(wa)*dy<0?-1:1);W.seit+=d;W.st+=d;
    if(W.seit>4.2){W.seit=0;this.aufBoden(q=>{q.translate(p.x,p.y);q.rotate(wa);q.globalAlpha=0.20;q.fillStyle='#04070f';q.fillRect(-9,-11.6,2.2,4.6);q.fillRect(-9,7,2.2,4.6);});}
    if(W.st>17){W.st=0;this.rauch(p.x-Math.cos(wa)*14,p.y-Math.sin(wa)*14,'#8f9ab0',1,{r:2.6,leben:24,breit:12,vy:-0.1});}
    return W;},
  // Panzer j: Schatten, Ketten, Wanne, Turm. seit = ms seit dem Schuss, wa/tw = Winkel von Wanne und Turm
  panzerZeichnen(x,j,p,f,wa,tw,seit,t){
    const fx=this.fx,W=this.spur(j,p,wa),h=pzHex(f),wr=!p.lebt,S=fx.stoss[j],ct=Math.cos(tw),sn=Math.sin(tw);
    let ox=0,oy=0,sq=0;
    if(!PZ_RUHIG){if(seit<160){const r=2.2*Math.pow(1-seit/160,2);ox-=ct*r;oy-=sn*r;}                       // Rückstoß wiegt die Wanne
      if(S&&t-S.t<260&&!wr){const q=(t-S.t)/260,r=5*(1-q)*(1-q);ox+=Math.cos(S.w)*r;oy+=Math.sin(S.w)*r;sq=0.16*(1-q)*Math.cos(q*9);}}
    const an=(t-fx.ab)/420+0.001,auf=PZ_RUHIG||an>=1||wr?1:1.35-0.35*Ease.prall(Math.max(0,an));                    // Rundenbeginn: setzt auf
    const wanne=pzWanne(wr?'#4a5468':h),turm=pzTurmBild(wr?'#4a5468':h);
    x.save();x.translate(p.x+ox,p.y+oy);
    x.save();x.translate(2.5+(auf-1)*22,3.5+(auf-1)*26);x.rotate(wa);x.fillStyle='rgba(3,6,14,.42)';pzRund(x,-14.5,-12,29,24,4);x.fill();x.restore();
    x.scale(auf*(1+sq),auf*(1-sq));x.save();x.rotate(p.profil==='turm'?0:wa);if(p.profil==='turm')pzSockel(x,wr?'#4a5468':h);else pzKetten(x,W.weg);
    if(p.profil==='turm');else if(wanne)x.drawImage(wanne,-20,-16,40,32);else{x.fillStyle=wr?'#4a5468':f;x.fillRect(-12.6,-7.6,25.2,15.2);}x.restore();
    if(!wr){const r=seit<190?6*Math.pow(1-seit/190,2):0;x.rotate(tw);x.translate(-r,0);
      if(turm)x.drawImage(turm,-15,-10,45,20);else{x.fillStyle='#fff';x.fillRect(2,-2.5,18,5);x.beginPath();x.arc(0,0,6,0,7);x.fill();}}
    else{x.fillStyle='#05080f';x.beginPath();x.arc(0,0,5.4,0,7);x.fill();
      if(!PZ_RUHIG&&t-(fx.ruhe[j]||0)>380){fx.ruhe[j]=t;this.rauch(p.x,p.y-2,'#596177',1,{r:3,leben:70,breit:4,vy:-0.5});}}   // das Wrack raucht nach
    x.restore();
    if(!wr&&seit<85){const a=1-seit/85,mx=p.x+ct*24,my=p.y+sn*24;                                             // Mündungsfeuer: Stern nach vorn
      x.save();x.translate(mx,my);x.rotate(tw);x.globalAlpha=a;const z=(l,b,c)=>{x.fillStyle=c;x.beginPath();x.moveTo(-3,0);x.lineTo(l*0.3,-b);x.lineTo(l,0);x.lineTo(l*0.3,b);x.fill();};
      z(20,7,'#ff9f3d');z(14,4.6,'#ffe08a');z(8,2.6,'#ffffff');x.fillStyle='#ffe08a';x.fillRect(0,-9*a,2,18*a);x.restore();}
  },
  // Abgesprengte Türme im Bogen, sie bleiben am Ende als Schrott liegen (in der Bodenkopie)
  tuermeZeichnen(x,t){const L=this.fx.turm;for(let i=L.length-1;i>=0;i--){const q=L[i],a=Math.min(1,(t-q.t)/680),w=PZ_RUHIG?0:34*a,hoch=PZ_RUHIG?0:34*4*a*(1-a)*0.7,b=pzTurmBild('#4a5468');
      const px=Math.max(14,Math.min(PZ_W-14,q.x+Math.cos(q.w)*w)),py=Math.max(14,Math.min(PZ_H-14,q.y+Math.sin(q.w)*w)),dr=q.w+a*7;
      const mal=(c,sx,sy,k,al)=>{c.save();c.translate(sx,sy);c.rotate(dr);c.scale(k,k);c.globalAlpha=al;if(b)c.drawImage(b,-15,-10,45,20);c.restore();};
      if(a>=1){L.splice(i,1);this.aufBoden(c=>mal(c,px,py,1,0.85));mal(x,px,py,1,0.85);continue;}
      x.fillStyle='rgba(3,6,14,.35)';x.beginPath();x.arc(px+3,py+4,8,0,7);x.fill();mal(x,px,py-hoch,1+hoch/60,1);}},
  // Licht und Wetter über dem Feld: Feuerball, Sturmstriche, Rand bei eigenem Treffer
  lichtZeichnen(x,t,sturm){const fx=this.fx,K=fx.knall;
    if(K&&t-K.t<240){const a=1-(t-K.t)/240,r=20+44*(1-a),g=x.createRadialGradient(K.x,K.y,1,K.x,K.y,r);g.addColorStop(0,'rgba(255,250,225,'+a+')');g.addColorStop(0.4,'rgba(255,176,66,'+0.75*a+')');g.addColorStop(1,'rgba(255,120,40,0)');
      x.fillStyle=g;x.fillRect(K.x-r,K.y-r,2*r,2*r);}
    if(sturm){x.strokeStyle='#bfe0ff';x.lineWidth=1.1;for(let i=0;i<14;i++){const v=0.5+(i%4)*0.16,z=PZ_RUHIG?0:t*v*0.42,px=(i*97+z)%(PZ_W+90)-60,py=(i*61+z*0.18)%PZ_H;x.globalAlpha=0.16+0.06*(i%3);x.beginPath();x.moveTo(px,py);x.lineTo(px+30+v*22,py+7);x.stroke();}
      x.globalAlpha=0.4+(PZ_RUHIG?0:0.2*Math.sin(t/220));x.strokeStyle='#9fd3ff';x.lineWidth=4;x.strokeRect(3,3,PZ_W-6,PZ_H-6);x.globalAlpha=1;}
    const w=t-(fx.wehT||-1e9);if(w<420){x.globalAlpha=0.75*Math.pow(1-w/420,2);x.fillStyle='#ff9f5a';                 // getroffen: der Rand glüht kurz
      for(const [d,a] of [[14,0.3],[7,0.5]]){x.globalAlpha=a*Math.pow(1-w/420,2);x.fillRect(-16,-16,PZ_W+32,16+d);x.fillRect(-16,PZ_H-d,PZ_W+32,16+d);x.fillRect(-16,d,16+d,PZ_H-2*d);x.fillRect(PZ_W-d,d,16+d,PZ_H-2*d);}x.globalAlpha=1;}
  }
};
