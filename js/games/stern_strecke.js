/* ═ stern.js · Teil 2 von 4 aus stern.js (Z109): Strecken: Zufall mit Saat, Röhre, Missionskarte
   Nur verschoben, nicht geändert; Reihenfolge in build.py JS_ORDER. */
// ── Zufall mit Saat (Strecken und Karten sind auf allen Geräten gleich) ──
function sfSeed(text){let h=2166136261;for(let i=0;i<text.length;i++){h^=text.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function sfRnd(seed){let a=seed>>>0;return ()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
function sfTri(v,lo,hi){const sp=hi-lo;if(!(sp>0))return lo;let m=(v-lo)%(2*sp);if(m<0)m+=2*sp;return lo+(m<sp?m:2*sp-m);}   // Pendeln zwischen zwei Wänden
const sfForm=rnd=>{const f=[];for(let i=0;i<9;i++)f.push(0.78+rnd()*0.3);return f;};        // Umriss eines Asteroiden

/* ── RÖHRE: Parcours-Strecke aus den Leveldaten ──
   Tore an festen Streckenpunkten s (Einheiten), Goldringe, Asteroiden und Kapseln zwischen zwei Toren,
   Ziel nach dem letzten Tor. Torflug = Tempo × 3 je Frame. Was sich bewegt, hängt an der Röhrenzeit
   τ = s ÷ (Tempo × 180) und steht beim Durchflug genau dort, wo die Erreichbarkeit es verlangt. */
const sfStreckenSpeicher={};
function sfStrecke(L){
  const key=JSON.stringify([L.seed,L.tore,L.tor,L.abstand,L.tempo,L.ringe,L.kurve,L.sprung,L.bewegt,L.hub,L.per,L.ast,L.ar,L.quer,L.kapseln,L.loecher,L.halbzeit,L.sog]);
  if(L.tausch)return sfStreckenSpeicher[key+'t']||(sfStreckenSpeicher[key+'t']=sfTauschStrecke(sfStrecke(Object.assign({},L,{tausch:false})),L));
  if(sfStreckenSpeicher[key])return sfStreckenSpeicher[key];
  const rnd=sfRnd(L.seed),aE=L.abstand*L.tempo*180,lo=16+L.tor/2,hi=304-L.tor/2,half=(hi-lo)/2;
  const p1=rnd()*6.28,p2=rnd()*6.28,tore=[];let cx=160,cy=160;
  for(let k=0;k<L.tore;k++){
    if(L.kurve){cx=160+half*Math.sin(k*L.kurve[0]+p1);cy=160+half*Math.sin(k*L.kurve[1]+p2);}   // kurve = Drehung je Tor (rad) auf x und y
    else if(k>0){cx=Math.max(lo,Math.min(hi,cx+(rnd()*2-1)*L.sprung));cy=Math.max(lo,Math.min(hi,cy+(rnd()*2-1)*L.sprung));}
    tore.push({x:cx-L.tor/2,y:cy-L.tor/2,w:L.tor,h:L.tor,s:(k+1)*aE});
  }
  // Bewegte Tore: gleichmäßig verteilt ab Tor 3, Hub zwischen hub[0] und hub[1], Phase so, dass das Tor beim Durchflug
  // an seinem Platz steht (Erreichbarkeit wie beim stehenden Tor)
  const nb=Math.min(L.bewegt||0,Math.max(0,L.tore-3));
  for(let i=0;i<nb;i++){const g=tore[2+Math.floor(i*(L.tore-3)/nb)];
    g.ax=rnd()<0.5?'x':'y';g.hub=L.hub[0]+rnd()*(L.hub[1]-L.hub[0]);g.per=L.per||3;}
  const ringe=[];
  for(let i=0;i<L.ringe;i++){
    const j=Math.min(L.tore-2,Math.floor((i+0.5)*(L.tore-1)/L.ringe)),a=tore[j],b=tore[j+1];
    ringe.push({x:(a.x+b.x+L.tor)/2,y:(a.y+b.y+L.tor)/2,r:22,s:(a.s+b.s)/2});
  }
  // Halbzeit-Tor (Z12): das Tor in der Mitte der Strecke
  const hz=L.halbzeit?Math.floor(L.tore/2)-1:-1;
  // Lücken zwischen zwei Toren (nicht vor Tor 2, nicht direkt am Halbzeit-Tor) für Asteroiden, Kapseln, Löcher
  const luecken=[];for(let k=1;k<L.tore-1;k++)if(k!==hz&&k-1!==hz)luecken.push(k);
  const platz=(n,off)=>{const r=[];for(let i=0;i<n;i++)r.push(luecken[Math.floor(((i+off)*luecken.length)/Math.max(1,n))%luecken.length]);return r;};
  const mitte=k=>({x:(tore[k].x+tore[k+1].x+L.tor)/2,y:(tore[k].y+tore[k+1].y+L.tor)/2});
  const ast=[];
  platz(L.ast||0,0.35).forEach((k,i)=>{
    const m=mitte(k),r=L.ar[0]+rnd()*(L.ar[1]-L.ar[0]),w=rnd()*6.283,d=(0.3+rnd()*0.9)*r;
    const quer=L.quer?(L.quer[0]+rnd()*(L.quer[1]-L.quer[0]))*(rnd()<0.5?-1:1):0;
    const frac=0.35+0.3*((i*0.618)%1);                 // nicht genau in der Mitte der Lücke
    ast.push({x:Math.max(16+r,Math.min(304-r,m.x+Math.cos(w)*d)),y:Math.max(16+r,Math.min(304-r,m.y+Math.sin(w)*d)),r,
      s:tore[k].s+(tore[k+1].s-tore[k].s)*frac,quer,ax:rnd()<0.5?'x':'y',form:sfForm(rnd)});
  });
  ast.sort((a,b)=>a.s-b.s);
  const kap=[];
  platz(L.kapseln||0,0.6).forEach(k=>{const m=mitte(k);kap.push({x:m.x,y:m.y,r:16,s:(tore[k].s*0.3+tore[k+1].s*0.7)});});
  kap.sort((a,b)=>a.s-b.s);
  const loch=[];
  platz(L.loecher||0,0.15).forEach(k=>{const m=mitte(k),w=rnd()*6.283,d=40+rnd()*30;
    loch.push({x:Math.max(40,Math.min(280,m.x+Math.cos(w)*d)),y:Math.max(40,Math.min(280,m.y+Math.sin(w)*d)),s:(tore[k].s+tore[k+1].s)/2,R:140,k:L.sog||2.2,kern:22});});
  loch.sort((a,b)=>a.s-b.s);
  return sfStreckenSpeicher[key]={tore,ringe,ast,kap,loch,hz,ziel:(L.tore+1)*aE,aE,breit:L.tempo*180*0.6};
}
const sfTau=(L,s)=>s/(L.tempo*180);
function sfTorPos(g,L,s){                              // Tor zur Streckenstelle s (bewegte Tore pendeln um ihren Platz)
  if(!g.hub)return g;
  const o=g.hub*Math.sin(6.2832*(sfTau(L,s)-sfTau(L,g.s))/g.per);
  return g.ax==='x'?{x:Math.max(16,Math.min(304-g.w,g.x+o)),y:g.y,w:g.w,h:g.h}:{x:g.x,y:Math.max(16,Math.min(304-g.h,g.y+o)),w:g.w,h:g.h};
}
function sfAstPos(a,L,s){                              // Röhren-Asteroid zur Streckenstelle s (quer treibend oder stehend)
  if(!a.quer)return a;
  const v=a.quer*(sfTau(L,s)-sfTau(L,a.s));
  return a.ax==='x'?{x:sfTri(a.x+v,16+a.r,304-a.r),y:a.y,r:a.r}:{x:a.x,y:sfTri(a.y+v,16+a.r,304-a.r),r:a.r};
}

/* ── RAUM: Missionskarte ──
   Station in der Mitte, Kisten im Kreis drumherum, Astronauten treiben (oder kreisen um ein Loch),
   Asteroiden pendeln zwischen den Welträndern, Kometen laufen auf Ellipsen. Alles mit Saat. */
const sfKartenSpeicher={};
function sfKarte(L){
  const key=JSON.stringify([L.seed,L.welt,L.kisten,L.weg,L.astros,L.astroKreis,L.ast,L.ar,L.av,L.loecher,L.kometen,L.beruehr,L.sog]);
  if(sfKartenSpeicher[key])return sfKartenSpeicher[key];
  const rnd=sfRnd(L.seed),[W,H]=L.welt,st={x:W/2,y:H/2},[d0,d1]=L.weg||[380,560];
  const items=[],loch=[],ast=[],kom=[];
  for(let i=0;i<(L.kisten||0);i++){
    const w=(i/L.kisten)*6.283+rnd()*0.6,d=d0+rnd()*(d1-d0);
    items.push({art:'kiste',x:Math.max(60,Math.min(W-60,st.x+Math.cos(w)*d)),y:Math.max(60,Math.min(H-60,st.y+Math.sin(w)*d*0.8))});
  }
  const weg=(x,y,m)=>Math.hypot(x-st.x,y-st.y)>=m;
  for(let i=0;i<(L.loecher||0);i++){                   // Löcher links und rechts der Station, nie auf ihr
    const w=(i/L.loecher)*6.283+0.5+rnd()*0.8,d=Math.min(W,H)*0.34+rnd()*60;
    loch.push({x:Math.max(160,Math.min(W-160,st.x+Math.cos(w)*d)),y:Math.max(160,Math.min(H-160,st.y+Math.sin(w)*d)),R:260,k:L.sog||1.6,kern:22});
  }
  // Keine Kiste im inneren Sog: sonst schwebt das Schiff am Kern und kommt nicht heran (Befund L16)
  items.forEach(it=>{for(const o of loch){const d=Math.hypot(it.x-o.x,it.y-o.y),m=o.R*0.6;
    if(d<m){const ux=d>0.5?(it.x-o.x)/d:1,uy=d>0.5?(it.y-o.y)/d:0;it.x=Math.max(60,Math.min(W-60,o.x+ux*m));it.y=Math.max(60,Math.min(H-60,o.y+uy*m));}}});
  const nAstro=L.astros||0;
  for(let i=0;i<nAstro;i++){
    if(L.astroKreis&&loch.length){const o=loch[i%loch.length],r=o.R*0.8,ww=(rnd()<0.5?-1:1)*0.3/r;
      items.push({art:'astro',orb:{cx:o.x,cy:o.y,r,w:ww,ph:rnd()*6.283},vx:Math.cos(i)*0.3,vy:Math.sin(i)*0.3});continue;}
    let x,y,n=0;do{x=80+rnd()*(W-160);y=80+rnd()*(H-160);n++;}while((!weg(x,y,300)||loch.some(o=>Math.hypot(o.x-x,o.y-y)<o.R))&&n<50);
    const w=rnd()*6.283;items.push({art:'astro',x,y,vx:Math.cos(w)*0.3,vy:Math.sin(w)*0.3});
  }
  for(let i=0;i<(L.ast||0);i++){
    let x,y,n=0;do{x=60+rnd()*(W-120);y=60+rnd()*(H-120);n++;}while(!weg(x,y,260)&&n<50);
    const r=L.ar[0]+rnd()*(L.ar[1]-L.ar[0]),v=L.av[0]+rnd()*(L.av[1]-L.av[0]),w=rnd()*6.283;
    ast.push({x,y,r,vx:Math.cos(w)*v,vy:Math.sin(w)*v,form:sfForm(rnd)});
  }
  for(let i=0;i<(L.kometen||0);i++){
    // Je Berührung eine eigene Bahn: nach einer Berührung weicht der Komet in 3 s auf die nächste Bahn aus
    const bahnen=[];let px=-1e4,py=-1e4;
    for(let k=0;k<(L.beruehr||1);k++){
      const a=200+rnd()*Math.min(220,W/2-280),b=160+rnd()*Math.min(160,H/2-240);let cx,cy,n=0;
      do{cx=W/2+(rnd()*2-1)*(W/2-a-80);cy=H/2+(rnd()*2-1)*(H/2-b-80);n++;}while(Math.hypot(cx-px,cy-py)<Math.min(W,H)*0.35&&n<30);
      px=cx;py=cy;bahnen.push({cx,cy,a,b,w:(rnd()<0.5?-1:1)*2.0/((a+b)/2),ph:rnd()*6.283});}
    kom.push({bahnen,eo:Math.floor(rnd()*90),saat:Math.floor(rnd()*1e9),n:L.beruehr||1});
  }
  return sfKartenSpeicher[key]={W,H,station:st,items,loch,ast,kom};
}
function sfItemPos(K,st,i,f){                          // Kiste oder Astronaut zur Levelzeit f (Frames)
  const it=K.items[i],b=st.ib&&st.ib[i];
  if(it.art==='kiste')return b?{x:b[0],y:b[1]}:it;
  if(!b&&it.orb){const o=it.orb,w=o.ph+o.w*f;return {x:o.cx+Math.cos(w)*o.r,y:o.cy+Math.sin(w)*o.r};}
  const x0=b?b[0]:it.x,y0=b?b[1]:it.y,t=f-(b?b[2]:0);
  return {x:sfTri(x0+it.vx*t,40,K.W-40),y:sfTri(y0+it.vy*t,40,K.H-40)};
}
const sfRaumAst=(K,a,f)=>({x:sfTri(a.x+a.vx*f,a.r,K.W-a.r),y:sfTri(a.y+a.vy*f,a.r,K.H-a.r),r:a.r});
const SF_KOM_FLUCHT=180;                               // 3 s Ausweichen auf die nächste Bahn, so lange keine Berührung
const sfBahn=(o,f)=>{const w=o.ph+o.w*f;return {x:o.cx+Math.cos(w)*o.a,y:o.cy+Math.sin(w)*o.b,vx:-Math.sin(w)*o.a*o.w,vy:Math.cos(w)*o.b*o.w};};
// Komet zur Levelzeit f; Stufe k = Zahl der Berührungen, ft = Frame der letzten Berührung (Zustand st.kt/st.kc)
function sfKomPos(c,f,k,ft){
  const j=Math.min(k||0,c.n-1),p=sfBahn(c.bahnen[j],f);
  if(!(j>0&&f-ft<SF_KOM_FLUCHT))return p;
  const q=sfBahn(c.bahnen[j-1],f),u=Math.max(0,(f-ft)/SF_KOM_FLUCHT),m=u*u*(3-2*u);
  return {x:q.x+(p.x-q.x)*m,y:q.y+(p.y-q.y)*m,vx:p.x-q.x,vy:p.y-q.y};
}
const sfKom=(c,i,st,f)=>sfKomPos(c,f,st.kt[i],st.kc[i]);
function sfEis(c,i,st,f){                              // Eisbrocken aus dem Schweif: alle 1,5 s einer, je 4 s unterwegs
  const out=[];
  for(let j=Math.max(0,Math.floor((f-240-c.eo)/90)+1);c.eo+j*90<=f;j++){
    const fj=c.eo+j*90,p=sfKom(c,i,st,fj),r=sfRnd(c.saat+j*7919)(),w=Math.atan2(-p.vy,-p.vx)+(r-0.5)*1.6,t=f-fj;
    out.push({x:p.x+Math.cos(w)*0.9*t,y:p.y+Math.sin(w)*0.9*t,r:8,j});
  }
  return out;
}

