/* ═ Kristallwacht · Feld und Wege (Datei 2 von 8, Reihenfolge in build.py JS_ORDER). Gitter, Flussfeld, Sicht, Bewegung, wachsende Karte.
   Rein: kein DOM, kein Netz, kein Spielzustand außerhalb von st. Node-Proben lesen alle Teile über _tests/_koop_quelle.js. */
// ── Gitter und Flussfeld (Z41 freies Feld). Zelle 16 px, Felsen sperren Zellen. Ein Flussfeld ist der Schrittabstand jeder
//    Zelle zum Ziel (Breitensuche, 8 Nachbarn, keine Ecken schneiden): einmal je Partie zum Kristall, für Jäger je Held neu,
//    sobald der Held die Zelle wechselt (st.flussN zählt die Rechnungen). Ohne Felsen gilt Luftlinie (st.offen).
const KP_DX=[1,-1,0,0,1,1,-1,-1],KP_DY=[0,0,1,-1,1,-1,1,-1];
const kpGeo=st=>st&&st.gw?st:{gx0:0,gy0:0,gw:KP_GW,gh:KP_GH};
const kpZelle=(x,y,st)=>{const G=kpGeo(st);return Math.max(0,Math.min(G.gh-1,Math.floor((y-G.gy0)/KP_ZELLE)))*G.gw+Math.max(0,Math.min(G.gw-1,Math.floor((x-G.gx0)/KP_ZELLE)));};
function kpGitter(fels,st){const G=kpGeo(st),g=new Uint8Array(G.gw*G.gh);
  (fels||[]).forEach(([x,y,b,h])=>{x-=G.gx0;y-=G.gy0;for(let cy=Math.floor(y/KP_ZELLE);cy<Math.ceil((y+h)/KP_ZELLE);cy++)for(let cx=Math.floor(x/KP_ZELLE);cx<Math.ceil((x+b)/KP_ZELLE);cx++)
    if(cx>=0&&cy>=0&&cx<G.gw&&cy<G.gh)g[cy*G.gw+cx]=1;});
  return g;}
const kpFrei=(st,x,y)=>{const R=kpR(st);return x>=R[0]&&y>=R[1]&&x<R[2]&&y<R[3]&&!st.gitter[kpZelle(x,y,st)];};
const kpDraussen=(s,st)=>{const R=kpR(st);return s.x<R[0]||s.y<R[1]||s.x>=R[2]||s.y>=R[3];};
function kpFluss(st,tx,ty){
  const G=st.gitter,W=kpGeo(st).gw,H=kpGeo(st).gh,N=W*H,d=new Int16Array(N).fill(-1),q=new Int16Array(N);let a=0,b=0;
  const t=kpZelle(tx,ty,st);d[t]=0;q[b++]=t;st.flussN=(st.flussN||0)+1;
  while(a<b){const c=q[a++],cx=c%W,cy=(c-cx)/W;
    for(let k=0;k<8;k++){const nx=cx+KP_DX[k],ny=cy+KP_DY[k];if(nx<0||ny<0||nx>=W||ny>=H)continue;
      const n=ny*W+nx;if(d[n]>=0||G[n])continue;if(k>=4&&(G[cy*W+nx]||G[ny*W+cx]))continue;d[n]=d[c]+1;q[b++]=n;}}
  return d;}
// Phase setzen: Feld, Gitter (mit den Felsen der äußeren Ringe), Wege und Sicht neu. Rein aus Level und Welle, darum rechnen
// Gastgeber und Gäste dasselbe (0 Byte im Paket).
function kpRandSetzen(st,ph){const R=KP_RAND[ph]||KP_RAND[1],L=st.L||{};st.ph=ph;st.rand=R;
  st.gx0=R[0];st.gy0=R[1];st.gw=(R[2]-R[0])/KP_ZELLE;st.gh=(R[3]-R[1])/KP_ZELLE;
  const fels=(L.fels||[]).concat(L.wachsen&&ph>=2?KP_FELS_AUSSEN[2]:[],L.wachsen&&ph>=3?KP_FELS_AUSSEN[3]:[]);
  st.felsAlle=fels;st.gitter=kpGitter(fels,st);st.offen=!fels.length;st.hf={};st.marktP=null;
  if(!st.offen){st.fluss=kpFluss(st,KP_W/2,KP_H/2);st.sicht=kpSichtTafel(st);}else{st.fluss=null;st.sicht=null;}}
function kpRandPruefen(st){const ph=kpPhase(st.L,st.welle);if(!st.gitter)return kpRandSetzen(st,ph);if(ph!==st.ph)kpRandSetzen(st,ph);}
// Torplatz in der aktuellen Phase: die Lage am Rand bleibt, der Rand wandert nach außen
function kpTorP(st,t){const P=KP_TORE[t];if(!P||!st||!(st.ph>1))return P;const R=st.rand;
  return [R[0]+P[0]/KP_W*(R[2]-R[0]),R[1]+P[1]/KP_H*(R[3]-R[1])];}
// Freie Sicht von (x0,y0) nach (x1,y1): Prüfpunkte alle 6 px, kein Felsen dazwischen
function kpSicht(st,x0,y0,x1,y1){const d=Math.hypot(x1-x0,y1-y0),n=Math.ceil(d/6);
  const R=kpR(st);for(let i=1;i<n;i++){const t=i/n,x=x0+(x1-x0)*t,y=y0+(y1-y0)*t;if(x>=R[0]&&y>=R[1]&&x<R[2]&&y<R[3]&&st.gitter[kpZelle(x,y,st)])return false;}return true;}
// Sicht-Tafel zum Kristall (einmal je Partie): von hier aus geradeaus, ohne Umweg über Zellmitten
function kpSichtTafel(st){const G=kpGeo(st),t=new Uint8Array(G.gw*G.gh);
  for(let c=0;c<t.length;c++){const cx=c%G.gw,cy=(c-cx)/G.gw;
    t[c]=[[0.2,0.2],[0.8,0.2],[0.2,0.8],[0.8,0.8]].every(([a,b])=>kpSicht(st,G.gx0+(cx+a)*KP_ZELLE,G.gy0+(cy+b)*KP_ZELLE,KP_W/2,KP_H/2))?1:0;}
  return t;}
// Bewegung mit Felsen: erst ganz, sonst entlang einer Achse (gleiten). lo = Abstand zum Rand.
function kpBeweg(st,o,dx,dy,lo){
  lo=lo||0;const R=kpR(st),nx=Math.max(R[0]+lo,Math.min(R[2]-lo,o.x+dx)),ny=Math.max(R[1]+lo,Math.min(R[3]-lo,o.y+dy));
  if(kpFrei(st,nx,ny)){o.x=nx;o.y=ny;return;}
  if(kpFrei(st,nx,o.y)){o.x=nx;return;}
  if(kpFrei(st,o.x,ny))o.y=ny;}
// Helden an Felsen (17.12., nach dem Kristall als Hindernis). Ohne Ausnahme gilt sonst kpBeweg wie bis v16.82 (Gegner immer).
// Fingerziel: Sperrt ein Fels genau eine Achse, gleitet der Held mit voller Schrittlänge entlang der freien Achse zu der Felskante,
//   über die der Weg zum Ziel kürzer ist. Ist nur die Schräge gesperrt (Ecke), nimmt er die Achse mit dem kleineren Umweg.
//   Liegt das Ziel selbst im Fels, bleibt er davor stehen.
// Stick: Zeigt er entlang des Felsens (Querteil ab 20 %) oder reicht der Fels bis an den Feldrand (Mauer in I-3), gilt kpBeweg
//   wie bis v16.82: der Held gleitet in Stickrichtung. Nur an Felsen mit zwei Kanten (Säulen) und fast senkrechtem Stick gleitet
//   er mit voller Schrittlänge zur Kante auf der Seite des Querteils (Querteil unter 5 %: zur näheren). Nie gegen den Stick.
function kpFelsKanten(st,x,y,ax){const Z=KP_ZELLE,G=kpGeo(st),cx=Math.floor((x-G.gx0)/Z),cy=Math.floor((y-G.gy0)/Z),c=ax?cy:cx,n=ax?G.gh:G.gw,o=ax?G.gy0:G.gx0;
  const g=i=>ax?st.gitter[i*G.gw+cx]:st.gitter[cy*G.gw+i];let a=c,b=c;
  while(a>=0&&g(a))a--;while(b<n&&g(b))b++;
  return [a<0?-Infinity:o+(a+1)*Z,b>=n?Infinity:o+b*Z];}
// Umweg auf Achse ax um den Fels bei (x,y) herum zum Zielwert t (0 = keiner)
function kpFelsUmweg(st,x,y,ax,t){const [a,b]=kpFelsKanten(st,x,y,ax),v=ax?y:x;return Math.min((v-a)+Math.abs(t-a),(b-v)+Math.abs(b-t))-Math.abs(v-t);}
function kpFelsLauf(st,o,dx,dy,ziel){const l=Math.hypot(dx,dy);if(l<1e-9)return;
  const R=kpR(st),nx=Math.max(R[0]+KP_WR,Math.min(R[2]-KP_WR,o.x+dx)),ny=Math.max(R[1]+KP_WR,Math.min(R[3]-KP_WR,o.y+dy));
  if(kpFrei(st,nx,ny)){o.x=nx;o.y=ny;return;}
  if(ziel&&!kpFrei(st,ziel[0],ziel[1])){kpBeweg(st,o,dx,dy,KP_WR);return;}
  const xFrei=kpFrei(st,nx,o.y),yFrei=kpFrei(st,o.x,ny);
  if(xFrei&&yFrei&&ziel){if(kpFelsUmweg(st,nx,ny,1,ziel[1])<kpFelsUmweg(st,nx,ny,0,ziel[0]))o.y=ny;else o.x=nx;return;}
  if(xFrei===yFrei){kpBeweg(st,o,dx,dy,KP_WR);return;}
  const ax=xFrei?0:1,c=ax?dy:dx,v=ax?o.y:o.x,[eA,eB]=ax?kpFelsKanten(st,nx,o.y,1):kpFelsKanten(st,o.x,ny,0);
  let sg;
  if(ziel){const t=ziel[ax];sg=(v-eA)+Math.abs(t-eA)<(eB-v)+Math.abs(eB-t)?-1:1;}
  else{if(Math.abs(c)>=0.2*l){kpBeweg(st,o,dx,dy,KP_WR);return;}
    if(!isFinite(eA)||!isFinite(eB)){kpBeweg(st,o,dx,dy,KP_WR);return;}
    sg=Math.abs(c)<0.05*l?(v-eA<eB-v?-1:1):Math.sign(c);}
  kpBeweg(st,o,ax?0:sg*l,ax?sg*l:0,KP_WR);}
// Kristall als Hindernis (Zero 17.12.): keine Heldenmitte näher als KP_KR_FEST an der Kristallmitte. Gegner, Flussfeld und
// Gitter bleiben, wie sie sind (Gegner kommen weiter bis KP_TREFF). kpAusKristall setzt einen Helden radial an den Rand
// (genau in der Mitte: nach unten). Rückgabe true = er stand im Kristall.
function kpAusKristall(p){const dx=p.x-KP_W/2,dy=p.y-KP_H/2,d=Math.hypot(dx,dy);if(d>=KP_KR_FEST)return false;
  const ux=d>1e-6?dx/d:0,uy=d>1e-6?dy/d:1;p.x=KP_W/2+ux*KP_KR_FEST;p.y=KP_H/2+uy*KP_KR_FEST;return true;}
// Laufziel im Kristall: an den Rand auf der Seite des Ziels (Ziel genau in der Mitte: auf der Seite des Helden)
function kpZielAussen(p,x,y){let dx=x-KP_W/2,dy=y-KP_H/2,d=Math.hypot(dx,dy);if(d>=KP_KR_FEST)return [x,y];
  if(d<1e-6){dx=p.x-KP_W/2;dy=p.y-KP_H/2;d=Math.hypot(dx,dy);if(d<1e-6){dx=0;dy=1;d=1;}}
  return [KP_W/2+dx/d*(KP_KR_FEST+0.5),KP_H/2+dy/d*(KP_KR_FEST+0.5)];}
// Heldenschritt: wie kpBeweg; führt er in den Kristall, gleitet der Held mit voller Schrittlänge am Rand entlang, in die Richtung
// des Querteils seines Schritts (genau auf die Mitte zu: im Uhrzeigersinn auf dem Bild, ohne Zufall), und bleibt am Rand.
function kpBewegH(st,p,dx,dy,ziel){kpAusKristall(p);const ax=p.x,ay=p.y;kpFelsLauf(st,p,dx,dy,ziel);
  if(Math.hypot(p.x-KP_W/2,p.y-KP_H/2)>=KP_KR_FEST)return;
  const l=Math.hypot(dx,dy),d=Math.hypot(ax-KP_W/2,ay-KP_H/2)||1,ux=(ax-KP_W/2)/d,uy=(ay-KP_H/2)/d,sg=dx*-uy+dy*ux<0?-1:1;
  let nx=ax-uy*sg*l,ny=ay+ux*sg*l;const r=Math.hypot(nx-KP_W/2,ny-KP_H/2)||1;
  nx=KP_W/2+(nx-KP_W/2)/r*KP_KR_FEST;ny=KP_H/2+(ny-KP_H/2)/r*KP_KR_FEST;
  if(kpFrei(st,nx,ny)){p.x=nx;p.y=ny;}else{p.x=ax;p.y=ay;}}
// Ein Schritt der Länge v Richtung (tx,ty) über das Flussfeld d (ohne Felsen oder außerhalb des Feldes: Luftlinie).
// Rückgabe: Abstand zum Ziel nach dem Schritt.
// sicht: Tafel (Kristall) oder true/false (Jäger, vom Aufrufer geprüft); bei freier Sicht geradeaus.
function kpZiehen(st,s,tx,ty,d,v,sicht){
  let zx=tx,zy=ty;const frei=st.offen||kpDraussen(s,st),G=kpGeo(st);
  const gerade=sicht===true||(sicht&&sicht.length&&sicht[kpZelle(s.x,s.y,st)]);
  if(!frei&&d&&!gerade){const c=kpZelle(s.x,s.y,st);
    if(d[c]>1){const cx=c%G.gw,cy=(c-cx)/G.gw;let best=-1,bd=d[c];
      for(let k=0;k<8;k++){const nx=cx+KP_DX[k],ny=cy+KP_DY[k];if(nx<0||ny<0||nx>=G.gw||ny>=G.gh)continue;const n=ny*G.gw+nx;
        if(d[n]<0||d[n]>=bd)continue;if(k>=4&&(st.gitter[cy*G.gw+nx]||st.gitter[ny*G.gw+cx]))continue;bd=d[n];best=n;}
      if(best>=0){zx=G.gx0+(best%G.gw+0.5)*KP_ZELLE;zy=G.gy0+(Math.floor(best/G.gw)+0.5)*KP_ZELLE;}}}
  const dx=zx-s.x,dy=zy-s.y,l=Math.hypot(dx,dy);
  if(l>1e-6&&v>0){const m=Math.min(v,l);if(frei){s.x+=dx/l*m;s.y+=dy/l*m;}else kpBeweg(st,s,dx/l*m,dy/l*m,0);}
  return Math.hypot(tx-s.x,ty-s.y);}
function kpHeldFluss(st,j){const p=st.w[j],c=kpZelle(p.x,p.y,st);let f=st.hf[j];
  if(!f||f.c!==c)f=st.hf[j]={c,d:kpFluss(st,p.x,p.y)};return f.d;}
// Nächster freier Punkt (Felsen ausweichen), sucht in Ringen um (x,y)
function kpFreiPunkt(st,x,y){if(kpFrei(st,x,y))return [x,y];
  for(let r=8;r<120;r+=8)for(let k=0;k<16;k++){const a=k/16*Math.PI*2,px=x+Math.cos(a)*r,py=y+Math.sin(a)*r;
    const R=kpR(st);if(px>=R[0]+KP_WR&&py>=R[1]+KP_WR&&px<=R[2]-KP_WR&&py<=R[3]-KP_WR&&kpFrei(st,px,py))return [px,py];}
  return [x,y];}
