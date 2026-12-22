/* ═ stern.js · Teil 3 von 4 aus stern.js (Z109): Reiner Kern: Schritt, Treffer, Netz-Schnappschuss
   Nur verschoben, nicht geändert; Reihenfolge in build.py JS_ORDER. */
// ── Reiner Kern ──
function sfNeu(L,rnd,n){                               // n = Spielerzahl (Schild-Ausgleich L.schildeJe, Entwurf §4)
  const b={sx:160,sy:160,f:0,treffer:0,shields:(L.schildeJe&&L.schildeJe[n])||L.schilde,ende:0,tore:0,neu:0,cp:0};b.smax=b.shields;
  if(L.typ==='P')return Object.assign(b,{typ:'P',s:0,ti:0,ri:0,ringe:0,rb:0,ai:0,ki:0,kb:0,lb:0});
  if(L.typ==='M'){const K=sfKarte(L);
    return Object.assign(b,{typ:'M',sx:K.station.x,sy:K.station.y+80,iz:K.items.map(()=>0),ib:K.items.map(()=>0),hl:[],
      hk:-1,halt:0,geliefert:0,kt:K.kom.map(()=>0),kc:K.kom.map(()=>0),unv:0,cpd:null});}
  const st=Object.assign(b,{typ:'E',gates:[],spd:2.2});
  for(let i=0;i<3;i++){const g={};sfEndlosTor(st,g,rnd);st.gates.push(g);}
  return st;
}
/* Endlostor: immer eins nach dem anderen (Takt in s, wird mit jedem Tor knapper) und nie weiter weg, als das Schiff bis dahin
   fliegt. Bis v16.98 liefen drei Tore unabhängig: Ab Tor 21 kam jedes vierte zugleich mit einem anderen, auch perfekt nicht zu schaffen. */
function sfEndlosTor(st,g,rnd){
  const gw=Math.max(52,96-st.tore*1.5),takt=Math.max(SF_E_TAKT[1],SF_E_TAKT[0]-st.tore*SF_E_TAKT[2]),lo=16+gw/2,hi=304-gw/2;
  let v=null;for(const o of st.gates)if(o!==g&&(!v||o.z>v.z))v=o;
  const vx=v?v.x+v.w/2:st.sx,vy=v?v.y+v.h/2:st.sy,weit=SF_E_WEIT*SF_V_ROEHRE*takt*60,um=(m,z)=>Math.max(lo,Math.min(hi,Math.max(m-weit,Math.min(m+weit,z))));
  g.x=um(vx,lo+rnd()*(hi-lo))-gw/2;g.y=um(vy,lo+rnd()*(hi-lo))-gw/2;g.w=gw;g.h=gw;
  g.z=v?Math.max(v.z,SF_TOR_Z)+takt*60*st.spd*3:SF_E_ERSTES;
}
function sfRollen(n){
  if(n<=2)return ['X','Y'].slice(0,Math.max(1,n));
  if(n===3)return ['X','UP','DOWN'];
  return ['LEFT','RIGHT','UP','DOWN'];
}
function sfKraft(ein){                                  // ein: [[rolle,v],…] → Summe je Achse, begrenzt
  let dx=0,dy=0;
  for(const [r,v] of ein){
    if(r==='XY'){if(v){dx+=v.x||0;dy+=v.y||0;}}         // v16.55: allein lenkt eine Person beide Achsen, v={x,y}
    else if(r==='X')dx+=v;else if(r==='Y')dy+=v;
    else if(r==='LEFT')dx-=v;else if(r==='RIGHT')dx+=v;
    else if(r==='UP')dy-=v;else if(r==='DOWN')dy+=v;
  }
  return {dx:Math.max(-1,Math.min(1,dx)),dy:Math.max(-1,Math.min(1,dy))};
}
const SF_BIT={LEFT:1,RIGHT:2,UP:4,DOWN:8};
function sfDruck(ein){                                  // wer drückt wohin: Bits für die Steuerdüsen (Gegendruck bleibt sichtbar)
  let b=0;const x=v=>{if(v<0)b|=1;else if(v>0)b|=2;},y=v=>{if(v<0)b|=4;else if(v>0)b|=8;};
  for(const [r,v] of ein){if(!v)continue;if(r==='XY'){x(v.x);y(v.y);}else if(r==='X')x(v);else if(r==='Y')y(v);else b|=SF_BIT[r]||0;}
  return b;
}
const sfIm=(st,g)=>st.sx>g.x-SF_TOL&&st.sx<g.x+g.w+SF_TOL&&st.sy>g.y-SF_TOL&&st.sy<g.y+g.h+SF_TOL;
// Auftrag im Raum: Kisten und Astronauten geliefert, Kometen berührt
function sfAuftrag(st,L){const K=sfKarte(L);let n=0,ges=K.items.length;
  st.iz.forEach(z=>{if(z===2)n++;});K.kom.forEach((c,i)=>{n+=Math.min(c.n,st.kt[i]);ges+=c.n;});return {n,ges};}
const sfPlatz=(K,st,art,L)=>art==='kiste'?st.hl.filter(i=>K.items[i].art==='kiste').length<(L.seil||1):st.hl.filter(i=>K.items[i].art==='astro').length<SF_ASTRO_MAX;

/* Z12 · Neustart am Halbzeit-Tor: Schilde voll, Fortschritt bis zum Halbzeit-Tor bleibt.
   Treffer und Levelzeit laufen weiter (kein geschenkter Stern, Bahnen bleiben auf allen Geräten gleich). */
function sfHalbzeitRoehre(st,L,S){
  const g=S.tore[S.hz],p=sfTorPos(g,L,g.s);
  st.s=g.s;st.ti=S.hz+1;
  st.ri=S.ringe.findIndex(r=>r.s>st.s);if(st.ri<0)st.ri=S.ringe.length;
  st.ai=S.ast.findIndex(a=>a.s>st.s);if(st.ai<0)st.ai=S.ast.length;
  st.ki=S.kap.findIndex(a=>a.s>st.s);if(st.ki<0)st.ki=S.kap.length;
  S.loch.forEach((o,i)=>{if(o.s>st.s)st.lb&=~(1<<i);});
  st.sx=p.x+p.w/2;st.sy=p.y+p.h/2;st.shields=st.smax||L.schilde;st.neu++;
}
function sfHalbzeitRaum(st,L,K){
  const c=st.cpd;st.iz=c.iz.slice();st.ib=c.ib.map(b=>b&&b.slice());st.kt=c.kt.slice();st.geliefert=c.gl;
  st.hl=[];st.hk=-1;st.halt=0;st.sx=K.station.x;st.sy=K.station.y+80;st.shields=st.smax||L.schilde;st.unv=st.f+SF_UNV;st.neu++;
}
function sfTrefferRaum(st,K,ev){                       // Treffer im Raum: −1 Schild, die Ladung fällt ab und liegt dort
  st.treffer++;st.shields--;st.unv=st.f+SF_UNV;ev.push(['treffer']);
  st.hl.forEach((i,n)=>{st.iz[i]=0;st.ib[i]=[st.sx+(n-0.5*(st.hl.length-1))*36,st.sy+30,st.f];});
  st.hl=[];
}
/* Ein Host-Schritt (dt in Frames). Ereignisse: tor · treffer · ring · kapsel · kiste · astro · geliefert · komet ·
   halbzeit · ziel · aus */
function sfSchritt(st,L,k,dt,rnd){
  const ev=[];if(st.ende)return ev;
  st.f+=dt;
  if(st.typ==='M'){
    const K=sfKarte(L),v=SF_V_RAUM*dt;
    let nx=st.sx+k.dx*v,ny=st.sy+k.dy*v;
    for(const o of K.loch){const d=Math.hypot(o.x-nx,o.y-ny);           // Sog: zieht zur Mitte, schwächer als das Schiff
      if(d<o.R&&d>0.01){const a=o.k*(1-d/o.R)*dt;nx+=(o.x-nx)/d*a;ny+=(o.y-ny)/d*a;}}
    st.sx=Math.max(20,Math.min(K.W-20,nx));st.sy=Math.max(20,Math.min(K.H-20,ny));
    // Gefahren (nicht direkt nach einem Treffer)
    if(st.f>=st.unv){
      let hit=false;
      for(const o of K.loch){const d=Math.hypot(o.x-st.sx,o.y-st.sy);
        if(d<o.kern+4){const ux=d>0.01?(st.sx-o.x)/d:1,uy=d>0.01?(st.sy-o.y)/d:0;   // Stoß weit hinaus (halber Sog), sonst Kettentreffer
          st.sx=Math.max(20,Math.min(K.W-20,o.x+ux*o.R*0.55));st.sy=Math.max(20,Math.min(K.H-20,o.y+uy*o.R*0.55));hit=true;break;}}
      if(!hit)for(const a of K.ast){const p=sfRaumAst(K,a,st.f);if(Math.hypot(p.x-st.sx,p.y-st.sy)<p.r+SF_SCHIFF_R){hit=true;break;}}
      if(!hit)K.kom.forEach((c,i)=>{if(hit||st.kt[i]>=c.n)return;for(const e of sfEis(c,i,st,st.f))if(Math.hypot(e.x-st.sx,e.y-st.sy)<e.r+SF_SCHIFF_R){hit=true;break;}});
      if(hit){sfTrefferRaum(st,K,ev);
        if(st.shields<=0){if(L.halbzeit&&st.cpd){sfHalbzeitRaum(st,L,K);ev.push(['halbzeit']);}else{st.ende=2;ev.push(['aus']);return ev;}}}
    }
    // Kometen berühren
    K.kom.forEach((c,i)=>{if(st.kt[i]>=c.n||(st.kt[i]>0&&st.f-st.kc[i]<SF_KOM_FLUCHT))return;const p=sfKom(c,i,st,st.f);
      if(Math.hypot(p.x-st.sx,p.y-st.sy)<20+SF_SCHIFF_R){st.kt[i]++;st.kc[i]=st.f;ev.push(['komet']);}});
    // Aufnehmen (schweben) und Abliefern
    let ziel=-1;
    K.items.forEach((it,i)=>{if(ziel>=0||st.iz[i]!==0||!sfPlatz(K,st,it.art,L))return;const p=sfItemPos(K,st,i,st.f);
      if(Math.hypot(p.x-st.sx,p.y-st.sy)<(it.art==='kiste'?SF_KISTE_R:SF_ASTRO_R))ziel=i;});
    if(ziel<0&&st.hl.length&&Math.hypot(K.station.x-st.sx,K.station.y-st.sy)<SF_STATION_R)ziel=99;
    if(ziel<0||ziel!==st.hk){st.hk=ziel;st.halt=0;}
    if(ziel>=0){st.halt+=dt;
      const need=ziel===99?SF_HALTEN:K.items[ziel].art==='kiste'?SF_HALTEN:SF_HALTEN_ASTRO;
      if(st.halt>=need){st.halt=0;st.hk=-1;
        if(ziel===99){st.hl.forEach(i=>{st.iz[i]=2;st.geliefert++;});st.hl=[];ev.push(['geliefert']);}
        else{st.iz[ziel]=1;st.hl.push(ziel);ev.push([K.items[ziel].art==='kiste'?'kiste':'astro']);}}}
    const A=sfAuftrag(st,L);
    // Halbzeit (Z12, Raum): sobald der halbe Auftrag erfüllt ist, merkt sich das Level den Stand
    if(L.halbzeit&&!st.cpd&&A.n*2>=A.ges&&A.n<A.ges){
      st.cpd={iz:st.iz.map(z=>z===1?0:z),ib:st.ib.map((b,i)=>st.iz[i]===1?[st.sx,st.sy+30,st.f]:(b&&b.slice())),kt:st.kt.slice(),gl:st.geliefert};
      st.cp=1;ev.push(['halbmarke']);}
    if(A.n>=A.ges){st.ende=1;ev.push(['ziel']);}
    return ev;
  }
  const v=SF_V_ROEHRE*dt;
  st.sx=Math.max(12,Math.min(308,st.sx+k.dx*v));st.sy=Math.max(12,Math.min(308,st.sy+k.dy*v));
  if(st.typ==='P'){
    const S=sfStrecke(L);st.s+=L.tempo*3*dt*(st.v||1);          // v: nur im Wettflug (stern_rennen.js)
    const aus=()=>{                                    // 0 Schilde: Halbzeit-Tor (Z12) oder Ende
      if(st.shields>0)return false;
      if(L.halbzeit&&st.cp){sfHalbzeitRoehre(st,L,S);ev.push(['halbzeit']);return true;}
      st.ende=2;ev.push(['aus']);return true;};
    // Schwarze Löcher: ziehen, solange das Schiff an ihnen vorbeifliegt; der Kern kostet einen Schild
    S.loch.forEach((o,i)=>{if(Math.abs(o.s-st.s)>S.breit)return;
      const d=Math.hypot(o.x-st.sx,o.y-st.sy);
      if(d<o.R&&d>0.01){const a=o.k*(1-d/o.R)*dt;st.sx+=(o.x-st.sx)/d*a;st.sy+=(o.y-st.sy)/d*a;}
      if(!(st.lb>>i&1)&&Math.hypot(o.x-st.sx,o.y-st.sy)<o.kern){st.lb|=1<<i;st.treffer++;st.shields--;ev.push(['treffer']);
        const ux=d>0.01?(st.sx-o.x)/d:1,uy=d>0.01?(st.sy-o.y)/d:0;
        st.sx=Math.max(12,Math.min(308,o.x+ux*(o.kern+60)));st.sy=Math.max(12,Math.min(308,o.y+uy*(o.kern+60)));}});
    if(aus())return ev;
    while(st.ri<S.ringe.length&&S.ringe[st.ri].s-st.s<=SF_TOR_Z){const r=S.ringe[st.ri];
      if(!(st.rb>>st.ri&1)&&Math.hypot(st.sx-r.x,st.sy-r.y)<=r.r+SF_TOL){st.ringe++;st.rb|=1<<st.ri;ev.push(['ring']);}st.ri++;}   // Bit rb: nach einem Halbzeit-Neustart zählt ein Ring nicht doppelt
    while(st.ki<S.kap.length&&S.kap[st.ki].s-st.s<=SF_TOR_Z){const c=S.kap[st.ki];
      if(!(st.kb>>st.ki&1)&&Math.hypot(st.sx-c.x,st.sy-c.y)<=c.r+SF_TOL+4){st.kb|=1<<st.ki;st.shields=Math.min(SF_SCHILD_MAX,st.shields+1);ev.push(['kapsel']);}st.ki++;}
    while(st.ai<S.ast.length&&S.ast[st.ai].s-st.s<=SF_TOR_Z){const a=sfAstPos(S.ast[st.ai],L,S.ast[st.ai].s);st.ai++;
      if(Math.hypot(st.sx-a.x,st.sy-a.y)<a.r+SF_SCHIFF_R*0.8){st.treffer++;st.shields--;ev.push(['treffer']);if(aus())return ev;}}
    while(st.ti<S.tore.length&&S.tore[st.ti].s-st.s<=SF_TOR_Z){
      if(sfIm(st,sfTorPos(S.tore[st.ti],L,S.tore[st.ti].s))){st.tore++;ev.push(['tor']);}
      else{st.treffer++;st.shields--;ev.push(['treffer']);}
      if(st.ti===S.hz&&!st.cp){st.cp=1;ev.push(['halbmarke']);}
      st.ti++;
      if(aus())return ev;
    }
    if(st.s>=S.ziel){st.ende=1;ev.push(['ziel']);}
    return ev;
  }
  for(const g of st.gates){                             // E: Endlosflug wie bis v16.37, Tempo gedeckelt (Z11)
    g.z-=st.spd*3*dt;
    if(g.z<=SF_TOR_Z){
      if(sfIm(st,g)){st.tore++;if(st.tore%5===0)st.spd=Math.min(L.tempoMax||99,st.spd+0.45);ev.push(['tor']);}
      else{st.treffer++;st.shields--;ev.push(['treffer']);}
      sfEndlosTor(st,g,rnd);
      if(st.shields<=0){st.ende=2;ev.push(['aus']);break;}
    }
  }
  return ev;
}
function sfSterne(st,L){
  if(L.typ==='E'){const w=L.schwellen||[10,20,30];return st.tore>=w[2]?3:st.tore>=w[1]?2:st.tore>=w[0]?1:0;}
  if(st.ende!==1)return 0;
  if(L.typ==='P')return 1+(st.ringe>=L.R2?1:0)+(st.treffer<=1?1:0);
  const t=st.f/60;return 1+(t<=L.T2?1:0)+(t<=L.T3&&st.treffer<=1?1:0);
}
/* Wohin soll das Schiff? Für Pilot (Bot) und Randpfeil dieselbe Antwort.
   voraus (s): wie weit der Pilot bewegte Dinge vorausdenkt (Entwurf §5: schwach 0,4 · mittel 0,8 · stark 1,2). */
function sfZiel(st,L,voraus){
  const vs=voraus==null?0.8:voraus;
  if(st.typ==='M'){const K=sfKarte(L);
    let best=null,bd=1e9;
    K.items.forEach((it,i)=>{if(st.iz[i]!==0||!sfPlatz(K,st,it.art,L))return;const p=sfItemPos(K,st,i,st.f+vs*30),d=Math.hypot(p.x-st.sx,p.y-st.sy);
      if(d<bd){bd=d;best={x:p.x,y:p.y,art:it.art};}});
    K.kom.forEach((c,i)=>{if(st.kt[i]>=c.n)return;const p0=sfKom(c,i,st,st.f),d0=Math.hypot(p0.x-st.sx,p0.y-st.sy);
      const lead=Math.min(vs*1.5,d0/(SF_V_RAUM*60))*60,p=sfKom(c,i,st,st.f+lead),d=Math.hypot(p.x-st.sx,p.y-st.sy);
      if(d<bd){bd=d;best={x:p.x,y:p.y,art:'komet'};}});
    if(st.hl.length){const ds=Math.hypot(K.station.x-st.sx,K.station.y-st.sy);
      if(!best||bd>ds*1.5)return {x:K.station.x,y:K.station.y,art:'station'};}
    return best;}
  if(st.typ==='P'){const S=sfStrecke(L),g=S.tore[st.ti],r=S.ringe[st.ri],c=S.kap[st.ki];
    const sv=Math.min(g?g.s:st.s,st.s+vs*L.tempo*180);
    if(c&&st.shields<SF_SCHILD_MAX&&(!g||c.s<g.s)&&(!r||c.s<r.s))return {x:c.x,y:c.y};
    if(r&&(!g||r.s<g.s))return {x:r.x,y:r.y};
    if(!g)return {x:160,y:160};
    const p=sfTorPos(g,L,sv);return {x:p.x+p.w/2,y:p.y+p.h/2};}
  const gs=(st.gates||[]).filter(x=>x.z>SF_TOR_Z);if(!gs.length)return null;
  const n=gs.reduce((a,b)=>a.z<b.z?a:b);return {x:n.x+n.w/2,y:n.y+n.h/2};
}
/* Ausweichen (Voraussicht): Liegt auf dem Weg zum Ziel innerhalb von voraus Sekunden eine Gefahr,
   wird das Ziel auf den Rand der Gefahr (plus Abstand) verschoben. Röhre: Asteroiden beim Durchflug,
   Kerne der Löcher · Raum: Asteroiden, Eisbrocken, Kerne der Löcher (bewegte Dinge vorausgerechnet). */
function sfAusweichen(st,L,z,vs){
  if(!z||!vs)return z;
  const weg=(h,q,m)=>{const dx=q.x-h.x,dy=q.y-h.y,d=Math.hypot(dx,dy);
    if(d>=h.r+m)return null;const ux=d>0.5?dx/d:(st.sx>=h.x?1:-1),uy=d>0.5?dy/d:0;return {x:h.x+ux*(h.r+m),y:h.y+uy*(h.r+m)};};
  if(st.typ==='P'){
    const S=sfStrecke(L),look=vs*L.tempo*180,vF=L.tempo*3,gen=[];
    for(let i=st.ai;i<S.ast.length&&S.ast[i].s-st.s<=look;i++)gen.push(Object.assign({s:S.ast[i].s},sfAstPos(S.ast[i],L,S.ast[i].s)));
    S.loch.forEach((o,i)=>{if(!(st.lb>>i&1)&&o.s+S.breit>st.s&&o.s-S.breit-st.s<=look)gen.push({x:o.x,y:o.y,r:o.kern+36,s:Math.max(st.s,o.s-S.breit)});});   // Sog: weiter Bogen
    gen.sort((a,b)=>a.s-b.s);
    for(const h of gen){
      const fr=Math.max(0,(h.s-st.s)/vF),dx=z.x-st.sx,dy=z.y-st.sy,d=Math.hypot(dx,dy),w=Math.min(d,SF_V_ROEHRE*fr);
      const q=d>0.5?{x:st.sx+dx/d*w,y:st.sy+dy/d*w}:{x:st.sx,y:st.sy};
      const n=weg(h,q,SF_SCHIFF_R+20);if(n)return {x:Math.max(12,Math.min(308,n.x)),y:Math.max(12,Math.min(308,n.y))};
    }
    return z;
  }
  if(st.typ!=='M')return z;
  const K=sfKarte(L),dx=z.x-st.sx,dy=z.y-st.sy,d=Math.hypot(dx,dy);if(d<1)return z;
  for(let tau=0.1;tau<=vs+1e-6;tau+=0.1){
    const f=st.f+tau*60,w=Math.min(d,SF_V_RAUM*60*tau),q={x:st.sx+dx/d*w,y:st.sy+dy/d*w},gen=[];
    for(const a of K.ast)gen.push(sfRaumAst(K,a,f));
    K.loch.forEach(o=>gen.push({x:o.x,y:o.y,r:o.kern+20}));
    K.kom.forEach((c,i)=>{if(st.kt[i]<c.n)sfEis(c,i,st,f).forEach(e=>gen.push(e));});
    for(const h of gen){const n=weg(h,q,SF_SCHIFF_R+14);if(n)return n;}
  }
  return z;
}
/* PILOT C (Entwurf §5, Probe `_arbeit/stern/probe_l1.js`): schätzt den Abstand zum Ziel mit
   Fehler ±a, greift mit Quote p daneben, drückt höchstens |d|/Tempo Frames und lässt dann los.
   Phase 3: Voraussicht vs (s) für bewegte Tore, Kometen und das Ausweichen.
   Gilt für den Solo-Co-Piloten und die Simulation. */
const SF_FEHL={schwach:[60,0.15,0.4],mittel:[35,0.07,0.8],stark:[10,0.02,1.2]};
const SF_FEHL_KADER={1:SF_FEHL.schwach,2:SF_FEHL.mittel,3:[20,0.04,1.0],4:[25,0.05,0.9],5:SF_FEHL.stark};   // Pieps … Omega
function sfEntscheid(st,L,rolle,a,p,rnd,vs){
  const v0=vs==null?0.8:vs;
  const z=sfAusweichen(st,L,sfZiel(st,L,v0),st.typ==='P'||st.typ==='M'?v0:0);if(!z)return {v:0,frames:0};
  const ax=(rolle==='X'||rolle==='LEFT'||rolle==='RIGHT')?'x':'y';
  const d=(ax==='x'?z.x-st.sx:z.y-st.sy)+(rnd()*2-1)*a;
  let v;
  if(rolle==='X'||rolle==='Y')v=Math.abs(d)<7?0:Math.sign(d);
  else v=((rolle==='LEFT'||rolle==='UP')?d<-7:d>7)?1:0;
  if(rnd()<p)v=(rolle==='X'||rolle==='Y')?-v:1-v;
  return {v,frames:Math.ceil(Math.abs(d)/(st.typ==='M'?SF_V_RAUM:SF_V_ROEHRE))};
}
// ── Netz: Schnappschuss (Host → alle) ──
function sfSnap(st,lv){
  const o={lv,sx:Math.round(st.sx*10)/10,sy:Math.round(st.sy*10)/10,sh:st.shields,tr:st.treffer,tore:st.tore,f:st.f,nu:st.neu,cp:st.cp};
  if(st.dr)o.dr=st.dr;                                  // gedrückte Richtungen (Bits wie SF_BIT), nur zum Zeichnen der Düsen
  if(st.tn){o.tn=st.tn;o.tb=st.tb;}                     // Rollentausch (stern_tausch.js)
  if(st.v)o.v=Math.round(st.v*100)/100;
  if(st.typ==='P'){o.s=st.s;o.ri=st.ri;o.ti=st.ti;o.rg=st.ringe;o.rb=st.rb;o.ai=st.ai;o.ki=st.ki;o.kb=st.kb;o.lb=st.lb;}
  else if(st.typ==='M'){o.iz=st.iz.slice();o.ib=st.ib.map(b=>b?[Math.round(b[0]),Math.round(b[1]),b[2]]:0);o.hl=st.hl.slice();
    o.hk=st.hk;o.halt=st.halt;o.gl=st.geliefert;o.kt=st.kt.slice();o.kc=st.kc.slice();o.unv=st.unv;}
  else{o.spd=st.spd;o.g=st.gates.map(g=>({x:g.x,y:g.y,w:g.w,h:g.h,z:g.z}));}
  return o;
}
/* Gast, fließend: Zwischen zwei Schnappschüssen (rund 30 je s) läuft die Bahn weiter, der neue Stand wird weich übernommen.
   Nur für das Bild; gerechnet und gewertet wird allein beim Gastgeber. */
function sfWeiter(st,L,dt){st.f+=dt;if(st.typ==='P')st.s+=L.tempo*3*dt*(st.v||1);else if(st.typ!=='M')for(const g of st.gates)g.z-=st.spd*3*dt;}
function sfUebernehmen(st,o){
  const f=st.f,s=st.s,alt=st.gates;sfAnwenden(st,o);
  const weich=(a,b,max)=>Math.abs(a-b)<max?b+(a-b)*0.8:b;   // großer Sprung (Start, Halbzeit): sofort
  st.f=weich(f,st.f,15);if(st.typ==='P')st.s=weich(s,st.s,200);
  else if(st.gates&&alt)st.gates.forEach((g,i)=>{const a=alt[i];if(a&&a.x===g.x&&a.y===g.y)g.z=weich(a.z,g.z,200);});
}
function sfAnwenden(st,o){
  st.dr=o.dr||0;if(o.v)st.v=o.v;if(o.tn||st.tn){st.tn=o.tn||0;st.tb=o.tb||0;}
  st.sx=o.sx;st.sy=o.sy;st.shields=o.sh;st.treffer=o.tr;st.tore=o.tore;st.f=o.f;
  if(o.nu!=null)st.neu=o.nu;if(o.cp!=null)st.cp=o.cp;
  if(st.typ==='P'){st.s=o.s;st.ri=o.ri;st.ti=o.ti;st.ringe=o.rg;st.rb=o.rb;
    if(o.ai!=null){st.ai=o.ai;st.ki=o.ki;st.kb=o.kb;st.lb=o.lb;}}
  else if(st.typ==='M'){if(o.iz){st.iz=o.iz;st.ib=o.ib;st.hl=o.hl;st.kt=o.kt;st.kc=o.kc;st.unv=o.unv;}
    st.hk=o.hk;st.halt=o.halt;st.geliefert=o.gl;}
  else if(o.g){st.spd=o.spd;st.gates=o.g;}
}
const sfZeit=f=>{const s=Math.floor(f/60);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};

