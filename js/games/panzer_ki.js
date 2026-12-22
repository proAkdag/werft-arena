/* ═ panzer.js · Teil 2 von 3 aus panzer.js (Z109): KI und Eingabe (rein, ohne DOM)
   Nur verschoben, nicht geändert; Reihenfolge in build.py JS_ORDER. */
/* ── KI ─────────────────────────────────────────────────────────────────────── */
const pzWinkelDiff=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
function pzSicht(bl,ax,ay,bx,by){                     // freie Bahn für eine Kugel
  const d=Math.hypot(bx-ax,by-ay),n=Math.max(1,Math.ceil(d/6));
  for(let i=1;i<n;i++){const s=i/n;if(pzImBlock(ax+(bx-ax)*s,ay+(by-ay)*s,PZ_KR,bl))return false;}
  return true;
}
// Bandenschuss über eine Außenwand: Winkel oder null
function pzBande(bl,b,z){
  const R=PZ_KR+1,sp=[[2*R-z.x,z.y],[2*(PZ_W-R)-z.x,z.y],[z.x,2*R-z.y],[z.x,2*(PZ_H-R)-z.y]];
  let best=null,lang=700;
  for(let i=0;i<4;i++){const [mx,my]=sp[i];
    const s=i===0?(R-b.x)/(mx-b.x):i===1?(PZ_W-R-b.x)/(mx-b.x):i===2?(R-b.y)/(my-b.y):(PZ_H-R-b.y)/(my-b.y);
    if(!(s>0&&s<1))continue;
    const wx=b.x+(mx-b.x)*s+(i===0?3:i===1?-3:0),wy=b.y+(my-b.y)*s+(i===2?3:i===3?-3:0);
    if(!pzSicht(bl,b.x,b.y,wx,wy)||!pzSicht(bl,wx,wy,z.x,z.y))continue;
    const l=Math.hypot(mx-b.x,my-b.y);if(l<lang){lang=l;best=Math.atan2(my-b.y,mx-b.x);}
  }
  return best;
}
const PZ_ZELLE=16,PZ_GC=PZ_W/PZ_ZELLE,PZ_GR=PZ_H/PZ_ZELLE,pzGitterCache=new WeakMap();
function pzGitter(bl){
  let g=pzGitterCache.get(bl);if(g)return g;
  g=new Uint8Array(PZ_GC*PZ_GR);
  for(let r=0;r<PZ_GR;r++)for(let c=0;c<PZ_GC;c++)g[r*PZ_GC+c]=pzImBlock(c*PZ_ZELLE+8,r*PZ_ZELLE+8,PZ_R+1,bl)?0:1;
  pzGitterCache.set(bl,g);return g;
}
const pzMitte=i=>[(i%PZ_GC)*PZ_ZELLE+8,((i/PZ_GC)|0)*PZ_ZELLE+8];
// Weg zur nächsten Stelle mit freier Sicht auf z (Abstand ≤ maxD): Zwischenziel [x,y] · null = schon dort
// fest (Kistenlager): Gibt es keine solche Stelle, dann eine, von der nur Holzkisten im Weg stehen
function pzWeg(bl,b,z,maxD,fest,m){
  const g=pzGitter(bl),N=g.length;
  const c0=Math.min(PZ_GC-1,Math.max(0,Math.floor(b.x/PZ_ZELLE))),r0=Math.min(PZ_GR-1,Math.max(0,Math.floor(b.y/PZ_ZELLE)));
  let s0=r0*PZ_GC+c0;
  if(!g[s0]){let bd=1e9;for(let i=0;i<N;i++)if(g[i]){const [cx,cy]=pzMitte(i),d=Math.hypot(cx-b.x,cy-b.y);if(d<bd){bd=d;s0=i;}}
    return pzMitte(s0);}
  const von=new Int16Array(N).fill(-1);von[s0]=s0;const q=[s0];let not=-1;
  const hin=i=>{if(i===s0)return null;const pfad=[];let k=i;while(k!==s0){pfad.push(k);k=von[k];}return pzMitte(pfad[Math.max(0,pfad.length-2)]);};   // zwei Zellen voraus
  for(let h=0;h<q.length;h++){const i=q[h],[cx,cy]=pzMitte(i);
    if(Math.hypot(z.x-cx,z.y-cy)<=maxD){
      if(pzSicht(bl,cx,cy,z.x,z.y)){if(m)m.zu=false;return hin(i);}
      if(fest&&not<0&&pzSicht(fest,cx,cy,z.x,z.y))not=i;}
    const c=i%PZ_GC,r=(i/PZ_GC)|0;
    for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++){if(!dr&&!dc)continue;
      const nc=c+dc,nr=r+dr;if(nc<0||nr<0||nc>=PZ_GC||nr>=PZ_GR)continue;
      const ni=nr*PZ_GC+nc;if(!g[ni]||von[ni]>=0)continue;
      if(dr&&dc&&(!g[r*PZ_GC+nc]||!g[nr*PZ_GC+c]))continue;   // keine Ecke schneiden
      von[ni]=i;q.push(ni);}
  }
  if(not>=0){if(m)m.zu=true;return hin(not);}
  return [z.x,z.y];                                    // kein Weg mit Sicht: direkt hin
}
/* Eine Entscheidung für Panzer j (Host und Simulation). m = Gedächtnis je Panzer, t = ms.
   Rückgabe {z,f} oder null (noch keine neue Entscheidung, letzte Eingabe gilt weiter). */
function pzKI(st,j,P,m,t){
  const b=st.p[j];if(!b||!b.lebt)return null;
  if(m.t!=null&&t-m.t<P.reakt)return null;m.t=t;m.f=m.f||0;
  const bl=st.bl||PZ_BLOECKE;
  const ziele=Object.keys(st.p).filter(k=>k!==j&&st.p[k].lebt&&!pzFreund(st,j,k)).map(k=>st.p[k]);
  if(st.sc&&st.team&&st.team[j]==='s')st.sc.forEach(s=>{if(!s.weg)ziele.push(s);});
  if(!ziele.length)return {z:null,f:m.f};
  const z=ziele.sort((p,q)=>Math.hypot(p.x-b.x,p.y-b.y)-Math.hypot(q.x-b.x,q.y-b.y))[0];
  const d=Math.hypot(z.x-b.x,z.y-b.y),direkt=Math.atan2(z.y-b.y,z.x-b.x),weit=P.weit||240;
  let sicht=pzSicht(bl,b.x,b.y,z.x,z.y);
  // Stehen nur Holzkisten dazwischen, schießt er sie weg: oft, wenn es keinen Weg außen herum gibt, sonst ab und zu (gewürfelt alle 0,9 s, damit schnelle Bots nicht öfter Kisten statt Gegner beschießen)
  if(st.ki&&!P.steht&&!(t<m.kT)){m.kT=t+900;m.kiste=Math.random()<(m.zu?0.9:P.holz==null?0.3:P.holz);}
  if(!sicht&&m.kiste&&d<weit&&pzSicht(st.fest,b.x,b.y,z.x,z.y))sicht=true;
  let zielW=null,zielD=d;
  if(sicht&&d<weit)zielW=direkt;
  else if(Math.random()<P.bande){zielW=pzBande(bl,b,z);if(zielW!=null)zielD=Math.max(d,120);}
  if(zielW!=null)zielW+=(Math.random()*2-1)*P.fehl;
  // Phase 3: der Turm zielt (Zielpunkt im Weltmaß, damit er beim Fahren nachführt). Ohne freien Schuss folgt er der
  // Wanne: sonst stünde er dauernd auf dem Gegner, und „ins Blaue“ (unten) feuerte viel öfter (Messung 15.12.: ★★★ stark L1 30 → 7 %)
  const tw=b.tw==null?b.a:b.tw,w=zielW!=null?[b.x+Math.cos(zielW)*zielD,b.y+Math.sin(zielW)*zielD]:null;
  const eigene=st.k.filter(k=>k.von===j).length,bereit=b.cool<=0&&eigene<2;
  if(P.steht){                                         // Geschützturm: dreht nach und schießt, sobald das Rohr steht
    if(bereit&&w&&Math.abs(pzWinkelDiff(zielW,tw))<PZ_KI_TURM)m.f++;return {z:null,f:m.f,w};}
  // Ausweichen: fremde Kugel auf Kollisionskurs
  let fahr=null;
  if(P.aus>0&&Math.random()<P.aus){
    const k=st.k.find(k=>{if(k.von===j||pzFreund(st,j,k.von))return false;const v=Math.hypot(k.vx,k.vy),dx=b.x-k.x,dy=b.y-k.y,
      vor=(dx*k.vx+dy*k.vy)/v;return vor>0&&vor<130&&Math.abs(dx*k.vy-dy*k.vx)/v<PZ_R+8;});
    if(k){const v=Math.hypot(k.vx,k.vy);let nx=-k.vy/v,ny=k.vx/v;
      if((b.x-k.x)*nx+(b.y-k.y)*ny<0){nx=-nx;ny=-ny;}
      if(pzImBlock(b.x+nx*40,b.y+ny*40,PZ_R,bl)){nx=-nx;ny=-ny;}
      fahr=[b.x+nx*40,b.y+ny*40];m.bis=t+P.reakt;m.ausw=fahr;}
  }
  // Kistenlager: Zwei Panzer können um dieselbe Kiste herum pendeln, ohne sich je zu sehen (gemessen 16 von 3000 Runden). Nach 5 s fährt er woanders hin
  if(zielW!=null||m.blind==null)m.blind=t;
  if(st.ki&&!fahr&&t-m.blind>5000){for(let i=0;i<8;i++){const w=Math.random()*6.28,sx=b.x+Math.cos(w)*90,sy=b.y+Math.sin(w)*90;if(!pzImBlock(sx,sy,PZ_R,bl)){m.ausw=[sx,sy];m.bis=t+1300;break;}}m.blind=t-2000;}
  if(!fahr&&m.bis>t)fahr=m.ausw;                       // Seitenschritt nach einem Schuss zu Ende fahren
  if(!fahr){
    // Schuss frei: stehen bleiben und die Wanne mitdrehen, der Turm zielt schneller. Nur den Turm drehen (fahr=null)
    // machte A1 unfair (Messung 15.12., 400 Runden 4 × mittel: 22/28/28/21 % je Startplatz, mit Wanne 25/26/24/25 %)
    if(zielW!=null)fahr=[b.x+Math.cos(zielW)*10,b.y+Math.sin(zielW)*10];
    else{const w=pzWeg(bl,b,z,230,st.ki?st.fest:null,m)||[b.x+Math.cos(direkt)*24,b.y+Math.sin(direkt)*24];
      const dx=w[0]-b.x,dy=w[1]-b.y,dd=Math.hypot(dx,dy);   // Ziel näher als ein Panzer: weiter hinaus, sonst dreht er nur (fährt erst ab d > PZ_R)
      fahr=dd<24&&dd>0.5?[b.x+dx/dd*24,b.y+dy/dd*24]:w;}
  }
  if(bereit){
    // Nicht zweimal auf dasselbe Ziel, solange die erste Kugel noch fliegt: mit dem Turm bleibt das Rohr auch im
    // Seitenschritt auf dem Ziel (Messung 15.12.: ohne diese Sperre Doppelschüsse, ★★★ stark L1 30 → 15 %)
    const nochUnterwegs=m.zz===z&&t<m.zzBis;
    if(zielW!=null&&!nochUnterwegs&&Math.abs(pzWinkelDiff(zielW,tw))<PZ_KI_TURM){   // Schuss wird vorgemerkt, bis der Turm steht
      m.zz=z;m.zzBis=t+zielD/PZ_KV*16.67+150;
      m.f++;const s=Math.random()<0.5?1:-1,sx=b.x+Math.cos(direkt+s*1.57)*45,sy=b.y+Math.sin(direkt+s*1.57)*45;
      if(!pzImBlock(sx,sy,PZ_R,bl)){m.ausw=[sx,sy];m.bis=t+300+P.reakt;}
    }else if(Math.random()>P.diszi&&Math.abs(pzWinkelDiff(direkt,tw))<0.35)m.f++;   // ins Blaue
  }
  return {z:fahr,f:m.f,w};
}

/* ── Eingabe (rein, ohne DOM; Zero Z44) ─────────────────────────────────────────
   Finger bekommen eine Rolle über ihre pointerId: der erste fährt (z), jeder weitere zielt und schießt (w).
   Ein Finger, der losgelassen wird, räumt nur seine eigene Rolle. Die Maus fährt nicht: Bewegen zielt, Klick schießt.
   Tasten (WASD/Pfeile) stehen als Menge, gleichzeitige ergeben die Schräge, Gegentasten heben sich auf. */
// v16.61: Joypad über einen Alias, damit Suiten diese Datei auch ohne js/fx/joypad.js laden (stille Attrappe)
const pzJp=typeof Joypad!=='undefined'?Joypad:{an:()=>false,ein(){},aus(){},stick:()=>({reset(){}}),kreuz:()=>({}),wischen(){},beiWechsel(){}};
const pzSym=(n,g)=>typeof Sym!=='undefined'?Sym.html(n,g):'';   // v16.62: Werft-Symbol als SVG-Text (ohne symbole.js leer)
const PZ_TASTE={w:[0,-1],arrowup:[0,-1],s:[0,1],arrowdown:[0,1],a:[-1,0],arrowleft:[-1,0],d:[1,0],arrowright:[1,0]};
const pzEingabeNeu=()=>({z:null,r:null,w:null,zw:null,f:0,fahrId:null,zielId:null,tasten:new Set(),stickR:null});
// art 'down' | 'move' | 'up' (auch cancel) · pos = [x,y] im Spielmaß · Rückgabe 'feuer' | 'senden' | 'ziel' (nur Zielpunkt) | null
// stick (v16.61 Joypad): Der Daumenstick fährt, darum fährt kein Finger auf dem Feld. Ein Tipp zielt und schießt,
// der Finger führt den Turm nach (Z44 bleibt), wie mit der Maus.
function pzZeiger(m,art,id,typ,pos,knopf,stick){
  if(stick&&typ!=='mouse'){
    if(art==='down'){if(m.zielId==null||m.zielId===id){m.zielId=id;m.w=pos;return 'feuer';}return null;}
    if(art==='move'){if(id===m.zielId){m.w=pos;return 'ziel';}return null;}
    if(id===m.zielId){m.zielId=null;m.w=null;return 'senden';}
    return null;}
  if(typ==='mouse'){
    if(art==='move'){m.w=pos;return 'ziel';}
    if(art==='down'&&!knopf){m.w=pos;return 'feuer';}
    return null;}
  if(art==='down'){
    if(m.fahrId==null){m.fahrId=id;m.z=pos;return 'senden';}
    if(id!==m.fahrId){m.zielId=id;m.w=pos;return 'feuer';}
    return null;}
  if(art==='move'){
    if(id===m.fahrId){m.z=pos;return 'senden';}
    if(id===m.zielId){m.w=pos;return 'ziel';}
    return null;}
  if(id===m.fahrId){m.fahrId=null;m.z=null;return 'senden';}
  if(id===m.zielId){m.zielId=null;m.w=null;return 'senden';}
  return null;
}
// Taste gedrückt (unten=true) oder los: true, wenn es eine Fahrtaste war (m.r neu)
function pzTaste(m,key,unten){
  const k=String(key||'').toLowerCase();if(!PZ_TASTE[k])return false;
  if(unten)m.tasten.add(k);else m.tasten.delete(k);
  pzRichtung(m);
  return true;
}
// Fahrtrichtung: Stick hat Vorrang, solange der Daumen liegt, sonst die Tasten
function pzRichtung(m){
  let x=0,y=0;m.tasten.forEach(t=>{x+=PZ_TASTE[t][0];y+=PZ_TASTE[t][1];});
  const d=Math.hypot(x,y);m.r=m.stickR||(d?[Math.round(x/d*1000)/1000,Math.round(y/d*1000)/1000]:null);
}

