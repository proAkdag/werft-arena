/* ════════════ SPIEL · PANZERDUELL (1–4 · braucht Blitz) ══════════════════════
   v16.17 (Zero 13.12.): Bunte Spielzeug-Panzer in einer Halle mit Blöcken. Der Host
   rechnet (pzSchritt, rein und testbar), alle schicken nur ihre Eingabe
   ({t:'pi', z:[x,y]|null, f:Schusszähler}). Panzer fährt zum Finger, Knopf schießt
   geradeaus; Kugeln prallen einmal ab. 3 Schilde je Runde, zuerst 3 Runden.
   AUSBAU Phase 2 (Gewerk panzer, 15.12., Zero 15.12.: Z8 Feldzug + Arenen, Z17 Kader als
   Kommandanten, Z18 Feldzug im Mehrspieler als Koop, Z20 Sturm ab 60 s):
   - Level sind Daten (PZ_LEVEL). art 'scheiben' (Zielscheiben üben), 'duell'
     (Kinder gegen KI-Panzer, zuerst 3 Runden), 'arena' (gegeneinander wie früher).
   - KI-Panzer leben im eigenen Zustand (st.p, Kennung k1 …), der Host steuert sie
     mit pzKI und einem Profil aus PZ_PROFIL. Der Bot-Peer spielt nur in Arenen.
   - pzKI findet Wege (Breitensuche auf 16er-Raster) zu einer Stelle mit freier
     Sicht; Grund: Messung 15.12., kluge Bots blieben hinter Blöcken stehen.
   AUSBAU Phase 3 (Zero 15.12., Z44 „Turm folgt Tipp/Maus“): Turm getrennt von der Wanne. iPad: erster Finger fährt,
   zweiter Finger tippt ein Ziel (Turm dreht hin und schießt). PC: WASD/Pfeile fahren (auch schräg), Maus zielt, Klick
   schießt, Leertaste schießt in Turmrichtung. KI und Bot zielen mit dem Turm. Pieps nachgestimmt (Reaktion 850 ms,
   Zielfehler 0,28), weil der schnellere Turm ihn stärker machte (L3 schwach 83 % statt ≥ 85 %).
   Entwurf und Zielwerte: _arbeit/panzer/ENTWURF.md, Suite _tests/panzer_kampagne_test.js und _tests/panzer_turm_test.js. */
const PZ_W=480,PZ_H=320,PZ_R=13,PZ_KR=4,PZ_V=1.7,PZ_DREH=0.09,PZ_KV=4.4,PZ_SCHILD=3,PZ_ZIEL=3,PZ_COOL=28;
const PZ_SC_R=10;                                      // Zielscheibe
/* Phase 3 (Zero Z44 „Turm folgt Tipp/Maus“): der Turm dreht getrennt von der Wanne.
   PZ_TURM_DREH rad je Bild (Wanne 0.09) · ein Schuss mit Zielpunkt wartet höchstens PZ_ZIELZEIT Bilder,
   bis der Turm auf PZ_TURM_GENAU rad am Ziel steht, und geht dann aus dem Turm. Ohne Zielpunkt folgt der
   Turm der Wanne (ein Finger am iPad, nur Tasten): dann schießt der Panzer geradeaus wie vor Phase 3. */
const PZ_TURM_DREH=0.16,PZ_ZIELZEIT=24,PZ_TURM_GENAU=0.06;
const PZ_KI_TURM=0.14;                                 // KI drückt ab, wenn ihr Turm so nah (rad) am Schusswinkel steht (bis v16.44 galt das für die Wanne)
const PZ_STURM=3600,PZ_STURM_AB=3,PZ_STURM_COOL=20;    // Z20: ab 60 s (in 60-Hz-Bildern) prallen Kugeln 3×, Feuer schneller
const PZ_BLOECKE=[[110,70,24,80],[346,170,24,80],[216,36,48,22],[216,262,48,22],[196,149,88,22]];
// Arena A1 (Ausbau 15.12.): spiegelgleich in beiden Achsen, damit alle vier Ecken gleich gut sind (Messung 800 Matches 4 × mittel: alte Halle 20/16/33/31 % je Startplatz, neue 26/25/25/25 %; Suite --alte-halle)
const PZ_HALLE=[[110,70,24,80],[346,70,24,80],[110,170,24,80],[346,170,24,80],[216,36,48,22],[216,262,48,22],[196,149,88,22]];
const PZ_STARTS=[[40,40,0.6],[PZ_W-40,PZ_H-40,3.75],[PZ_W-40,40,2.5],[40,PZ_H-40,-0.6]];
const PZ_FELD_STARTS=[[40,40,0.6],[40,PZ_H-40,-0.6],[PZ_W-40,40,2.5],[150,40,0.5]];   // Kinder im Feldzug
const PZ_DROHNE_START=[PZ_W-40,160,Math.PI];           // Begleiter ab 3 Kindern (Entwurf §4)

/* KI-Profile: reakt = ms zwischen zwei Entscheidungen · fehl = Zielfehler (rad) ·
   diszi = Anteil Schüsse nur mit freier Sicht · bande = Chance, einen Bandenschuss zu suchen ·
   aus = Chance, einer Kugel auszuweichen · tempo = Fahrtempo-Faktor · cool = Abkühlzeit in Bildern.
   Kader = Kommandanten (Z17); schwach/mittel/stark = Ersatz für ein Kind in der Simulation. */
const PZ_PROFIL={
  pieps: {name:'Pieps', emoji:'🐣',farbe:'#ffd166',reakt:850,fehl:0.28,diszi:0.2, bande:0,  aus:0,   tempo:0.65},
  kuno:  {name:'Kuno',  emoji:'🐢',farbe:'#7bd389',reakt:450,fehl:0.15,diszi:0.9, bande:0,  aus:0.2, tempo:0.85},
  flinka:{name:'Flinka',emoji:'🦊',farbe:'#ff8c42',reakt:200,fehl:0.20,diszi:0.5, bande:0.2,aus:0.6, tempo:1.10},
  robo:  {name:'Robo',  emoji:'🤖',farbe:'#9fb3c8',reakt:220,fehl:0.07,diszi:0.85,bande:1,  aus:0.6, tempo:1.00},
  omega: {name:'Omega', emoji:'👑',farbe:'#b388ff',reakt:150,fehl:0.05,diszi:1,   bande:1,  aus:0.8, tempo:1.00},
  drohne:{name:'Drohne',emoji:'🛸',farbe:'#8fa3b8',reakt:700,fehl:0.40,diszi:0,   bande:0,  aus:0,   tempo:0.60,cool:150},
  schwach:{name:'schwach',reakt:500,fehl:0.25,diszi:0.3, bande:0.3,aus:0.1,tempo:1},
  mittel: {name:'mittel', reakt:300,fehl:0.15,diszi:0.6, bande:0.6,aus:0.3,tempo:1},
  stark:  {name:'stark',  reakt:200,fehl:0.08,diszi:0.85,bande:1,  aus:0.5,tempo:1},
};
const PZ_KADER_PROFIL={1:'pieps',2:'kuno',3:'flinka',4:'robo',5:'omega'};   // Solo-Gegner in Arenen (soloStufe)

// gegner[].mit = Schilde mehr je weiteres Kind (Koop, Z18) · Zielscheiben: die ersten sc0 für ein Kind, je weiteres Kind 3 mehr (Koop, Entwurf §4)
const PZ_SC_MEHR=[[60,120],[200,110],[280,110],[400,60],[440,240],[160,250],[330,40],[150,300],[420,300]];
/* Level (Reihenfolge = Kampagne). sterne: zeit (s) und schuss für ★★/★★★ der Scheiben-Level.
   ziel = Zielwerte der Balancing-Suite (Anteil geschafft je Sim-Profil, Dauer-Median in s). */
const PZ_LEVEL=[
  {id:'L1',name:'Erste Fahrt',kapitel:'I: Übungshalle mit Kommandant Pieps',art:'scheiben',
   sc:[[160,40],[320,100],[420,160],[240,210],[80,200],[300,290],[440,100],[70,280]].concat(PZ_SC_MEHR),sc0:8,
   sterne:{zeit:60,schuss:14},ziel:{geschafft:{schwach:0.95},dauer:[30,90]}},
  {id:'L2',name:'Um die Ecke',kapitel:'I: Übungshalle mit Kommandant Pieps',art:'scheiben',
   sc:[[240,18],[240,302],[122,165],[358,155],[300,190],[180,190],[460,300]].concat(PZ_SC_MEHR),sc0:7,
   sterne:{zeit:75,schuss:15},ziel:{geschafft:{schwach:0.90},dauer:[40,105]}},
  {id:'L3',name:'Pieps’ Panzer',kapitel:'I: Übungshalle mit Kommandant Pieps',art:'duell',
   gegner:[{profil:'pieps',s:3,mit:1,start:[PZ_W-40,PZ_H-40,3.75]}],sterne:{verl:1},
   ziel:{geschafft:{schwach:0.85,stark:0.99},dauer:[45,120]}},
  {id:'A1',name:'Halle',kapitel:'Arenen: gegeneinander',art:'arena',frei:true,bl:PZ_HALLE,ziel:{dauer:[30,90]}},
];
const PZ_ARENA_STANDARD=PZ_LEVEL[PZ_LEVEL.length-1];

function pzImBlock(x,y,r,bl){
  if(x<r||x>PZ_W-r||y<r||y>PZ_H-r)return true;
  return (bl||PZ_BLOECKE).some(([bx,by,bw,bh])=>x>bx-r&&x<bx+bw+r&&y>by-r&&y<by+bh+r);
}
const pzPanzer=(x,y,a,s)=>({x,y,a,tw:a,s,lebt:true,cool:30,f:0,treff:0,schuss:0,zs:0,zp:null});   // tw = Turmwinkel (Welt) · zs/zp = vorgemerkter Schuss
const pzFreund=(st,a,b)=>!!(st.team&&st.team[a]&&st.team[a]===st.team[b]);
// ids = Spieler in Platz-Reihenfolge; L = Level (ohne: Arena wie früher)
function pzNeu(ids,L){
  L=L||PZ_ARENA_STANDARD;
  const st={p:{},k:[],n:0,t:0,bl:L.bl||PZ_BLOECKE,art:L.art||'arena',sturm:false,sc:null,team:null};
  if(st.art==='arena'){
    ids.forEach((j,i)=>{const [x,y,a]=PZ_STARTS[i%4];st.p[j]=pzPanzer(x,y,a,PZ_SCHILD);});
    return st;
  }
  const kinder=ids.filter(j=>j!=='bot'),n=Math.max(1,kinder.length);st.team={};
  kinder.forEach((j,i)=>{const [x,y,a]=PZ_FELD_STARTS[i%4];st.p[j]=pzPanzer(x,y,a,PZ_SCHILD);st.team[j]='s';});
  if(L.sc)st.sc=L.sc.slice(0,Math.min(L.sc.length,L.sc0+3*(n-1))).map(([x,y])=>({x,y,weg:false}));
  const gegner=(L.gegner||[]).concat(st.art==='duell'&&n>=3?[{profil:'drohne',s:1,start:PZ_DROHNE_START}]:[]);
  gegner.forEach((g,i)=>{const P=PZ_PROFIL[g.profil],[x,y,a]=g.start,id='k'+(i+1);
    const p=st.p[id]=pzPanzer(x,y,a,(g.s||PZ_SCHILD)+Math.round((g.mit||0)*(n-1)));
    p.profil=g.profil;p.v=P.tempo;p.cd=P.cool||PZ_COOL;st.team[id]='k';});
  return st;
}
/* Ein Schritt. ein = {jid:{z,r,w,f}}: z = Fahrziel [x,y] (Finger) · r = Fahrrichtung [dx,dy] (Tasten, Länge 1;
   der Host bildet daraus das Fahrziel, weil der Gast seine Position nur verzögert kennt) · w = Zielpunkt des Turms [x,y]
   (Maus, zweiter Finger, KI; null = Turm folgt der Wanne) · f = Schusszähler.
   st.gekoppelt = Gegenfall G1: Turm fest an der Wanne (Stand bis v16.44). */
function pzSchritt(st,ein,dt){
  const ev=[],bl=st.bl||PZ_BLOECKE;st.n++;st.t=(st.t||0)+dt;
  if(st.art&&st.art!=='scheiben'&&!st.sturm&&st.t>=PZ_STURM){st.sturm=true;ev.push(['sturm']);}
  for(const j in st.p){const p=st.p[j];if(!p.lebt)continue;
    const e=ein[j]||{},v=PZ_V*(p.v||1),fz=e.r?[p.x+e.r[0]*60,p.y+e.r[1]*60]:e.z;
    if(fz){const dx=fz[0]-p.x,dy=fz[1]-p.y,d=Math.hypot(dx,dy);
      if(d>6){let soll=Math.atan2(dy,dx),diff=Math.atan2(Math.sin(soll-p.a),Math.cos(soll-p.a));
        p.a+=Math.max(-PZ_DREH*dt,Math.min(PZ_DREH*dt,diff));
        if(Math.abs(diff)<1.2&&d>PZ_R){const nx=p.x+Math.cos(p.a)*v*dt,ny=p.y+Math.sin(p.a)*v*dt;
          if(!pzImBlock(nx,p.y,PZ_R,bl))p.x=nx;if(!pzImBlock(p.x,ny,PZ_R,bl))p.y=ny;}}}
    // Turm: zum vorgemerkten Schussziel, sonst zum Zielpunkt, sonst mit der Wanne
    if(p.tw==null)p.tw=p.a;
    const zp=p.zs>0&&p.zp?p.zp:e.w,twSoll=zp?Math.atan2(zp[1]-p.y,zp[0]-p.x):p.a;
    if(st.gekoppelt)p.tw=p.a;
    else{const dw=pzWinkelDiff(twSoll,p.tw);p.tw+=Math.max(-PZ_TURM_DREH*dt,Math.min(PZ_TURM_DREH*dt,dw));}
    if(p.cool>0)p.cool-=dt;
    // Schusswunsch: verfällt in der Abkühlzeit (wie bisher), sonst vorgemerkt, bis der Turm am Ziel steht
    if(e.f!=null&&e.f>p.f){p.f=e.f;
      // Schussziel: zw (beim Auslösen festgehalten, reist mit dem Zähler) vor w (aktueller Zielpunkt; KI, alte Gäste)
      const sz=e.zw!==undefined?e.zw:e.w;
      if(p.cool<=0&&!(p.zs>0)&&st.k.filter(k=>k.von===j).length<2){p.zs=PZ_ZIELZEIT;p.zp=!st.gekoppelt&&sz?[sz[0],sz[1]]:null;}}
    if(p.zs>0){p.zs-=dt;
      const steht=!p.zp||Math.abs(pzWinkelDiff(Math.atan2(p.zp[1]-p.y,p.zp[0]-p.x),p.tw))<=PZ_TURM_GENAU;
      if(steht||p.zs<=0){p.zs=0;p.zp=null;
        const cd=p.cd||PZ_COOL;p.cool=st.sturm?Math.round(cd*PZ_STURM_COOL/PZ_COOL):cd;p.schuss=(p.schuss||0)+1;
        const kx=p.x+Math.cos(p.tw)*(PZ_R+5),ky=p.y+Math.sin(p.tw)*(PZ_R+5);
        // Ausbau 15.12.: Rohr steckt im Block (Panzer steht dicht davor) → Kugel zerplatzt sofort. Vorher entstand sie IM Block
        // und traf dahinter (gefunden über den Gegenfall der Kampagnen-Suite: Scheibe im Block wurde getroffen).
        if(pzImBlock(kx,ky,PZ_KR,bl))ev.push(['schuss',j],['puff',kx,ky]);
        else{st.k.push({x:kx,y:ky,vx:Math.cos(p.tw)*PZ_KV,vy:Math.sin(p.tw)*PZ_KV,ab:st.sturm?PZ_STURM_AB:1,von:j,alt:0});
          ev.push(['schuss',j]);}}}
  }
  const bleiben=[];
  for(const k of st.k){
    let nx=k.x+k.vx*dt,ny=k.y+k.vy*dt,weg=false;k.alt+=dt;
    if(pzImBlock(nx,ny,PZ_KR,bl)){
      const hx=pzImBlock(nx,k.y,PZ_KR,bl),hy=pzImBlock(k.x,ny,PZ_KR,bl);
      if(k.ab>0){k.ab--;if(hx||!hy)k.vx=-k.vx;if(hy||!hx)k.vy=-k.vy;nx=k.x;ny=k.y;ev.push(['abprall',k.x,k.y]);}
      else{weg=true;ev.push(['puff',k.x,k.y]);}
    }
    k.x=nx;k.y=ny;
    if(!weg&&st.sc)for(let i=0;i<st.sc.length;i++){const s=st.sc[i];
      if(!s.weg&&Math.hypot(s.x-k.x,s.y-k.y)<PZ_SC_R+PZ_KR){s.weg=true;weg=true;ev.push(['scheibe',i,k.von,s.x,s.y]);break;}}
    if(!weg)for(const j in st.p){const p=st.p[j];if(!p.lebt)continue;
      if(pzFreund(st,j,k.von))continue;                // Feldzug: das eigene Team trifft sich nicht (auch nicht selbst)
      if(j===k.von&&k.alt<12)continue;                 // eigene Kugel trifft nicht gleich beim Abschuss
      if(Math.hypot(p.x-k.x,p.y-k.y)<PZ_R+PZ_KR){weg=true;p.s--;
        if(k.von!==j&&st.p[k.von])st.p[k.von].treff++;
        ev.push(['treffer',j,p.x,p.y]);
        if(p.s<=0){p.lebt=false;ev.push(['raus',j,p.x,p.y]);}
        break;}}
    if(!weg)bleiben.push(k);
  }
  st.k=bleiben;
  return ev;
}
// Rundenende: undefined = läuft · null = Unentschieden · sonst Sieger (jid, im Feldzug 's' Kinder / 'k' KI)
function pzRundeVorbei(st){
  if(st.art==='scheiben')return st.sc&&st.sc.length&&st.sc.every(s=>s.weg)?'s':undefined;
  if(st.team){const leb=t=>Object.keys(st.p).some(j=>st.team[j]===t&&st.p[j].lebt),s=leb('s'),k=leb('k');
    return s&&k?undefined:(s?'s':(k?'k':null));}
  const l=Object.keys(st.p).filter(j=>st.p[j].lebt);return Object.keys(st.p).length>1&&l.length<=1?(l[0]||null):undefined;
}
// Bilanz eines Matches (Host und Simulation teilen sie): Runden, Schilde verloren, Schüsse, Zeit
const pzSeite=(st,j)=>st.team&&st.team[j]?st.team[j]:j;
function pzBilanzNeu(){return {siege:{},runden:0,verl:{},schuss:{},zeit:0};}
function pzBilanzEv(bil,st,ev){
  for(const e of ev){
    if(e[0]==='treffer'){const s=pzSeite(st,e[1]);bil.verl[s]=(bil.verl[s]||0)+1;}
    if(e[0]==='schuss'){const s=pzSeite(st,e[1]);bil.schuss[s]=(bil.schuss[s]||0)+1;}
  }
}
function pzBilanzRunde(bil,st,w){bil.runden++;bil.zeit+=(st.t||0)/60;if(w)bil.siege[w]=(bil.siege[w]||0)+1;}
const pzZielRunden=L=>L&&L.art==='scheiben'?1:PZ_ZIEL;
// Sterne (Entwurf §2): Scheiben ★ alle · ★★ Zeit · ★★★ Zeit und Schüsse; Kampf ★ Sieg · ★★ 3:0 · ★★★ 3:0 und ≤ 2 Schilde je Kind verloren
function pzSterne(L,bil,seite,n){
  n=Math.max(1,n||1);
  if((bil.siege[seite]||0)<pzZielRunden(L))return 0;
  if(L.art==='scheiben'){const S=L.sterne;
    if(bil.zeit>S.zeit)return 1;
    return (bil.schuss[seite]||0)<=S.schuss+3*(n-1)?3:2;}
  let verloren=0;for(const w in bil.siege)if(w!==seite)verloren+=bil.siege[w];
  if(verloren>0)return 1;
  return (bil.verl[seite]||0)<=((L.sterne&&L.sterne.verl!=null)?L.sterne.verl:2)*n?3:2;
}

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
const PZ_ZELLE=16,PZ_GC=PZ_W/PZ_ZELLE,PZ_GR=PZ_H/PZ_ZELLE,pzGitterCache=new Map();
function pzGitter(bl){
  let g=pzGitterCache.get(bl);if(g)return g;
  g=new Uint8Array(PZ_GC*PZ_GR);
  for(let r=0;r<PZ_GR;r++)for(let c=0;c<PZ_GC;c++)g[r*PZ_GC+c]=pzImBlock(c*PZ_ZELLE+8,r*PZ_ZELLE+8,PZ_R+1,bl)?0:1;
  pzGitterCache.set(bl,g);return g;
}
const pzMitte=i=>[(i%PZ_GC)*PZ_ZELLE+8,((i/PZ_GC)|0)*PZ_ZELLE+8];
// Weg zur nächsten Stelle mit freier Sicht auf z (Abstand ≤ maxD): Zwischenziel [x,y] · null = schon dort
function pzWeg(bl,b,z,maxD){
  const g=pzGitter(bl),N=g.length;
  const c0=Math.min(PZ_GC-1,Math.max(0,Math.floor(b.x/PZ_ZELLE))),r0=Math.min(PZ_GR-1,Math.max(0,Math.floor(b.y/PZ_ZELLE)));
  let s0=r0*PZ_GC+c0;
  if(!g[s0]){let bd=1e9;for(let i=0;i<N;i++)if(g[i]){const [cx,cy]=pzMitte(i),d=Math.hypot(cx-b.x,cy-b.y);if(d<bd){bd=d;s0=i;}}
    return pzMitte(s0);}
  const von=new Int16Array(N).fill(-1);von[s0]=s0;const q=[s0];
  for(let h=0;h<q.length;h++){const i=q[h],[cx,cy]=pzMitte(i);
    if(Math.hypot(z.x-cx,z.y-cy)<=maxD&&pzSicht(bl,cx,cy,z.x,z.y)){
      if(i===s0)return null;
      const pfad=[];let k=i;while(k!==s0){pfad.push(k);k=von[k];}
      return pzMitte(pfad[Math.max(0,pfad.length-2)]);   // zwei Zellen voraus
    }
    const c=i%PZ_GC,r=(i/PZ_GC)|0;
    for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++){if(!dr&&!dc)continue;
      const nc=c+dc,nr=r+dr;if(nc<0||nr<0||nc>=PZ_GC||nr>=PZ_GR)continue;
      const ni=nr*PZ_GC+nc;if(!g[ni]||von[ni]>=0)continue;
      if(dr&&dc&&(!g[r*PZ_GC+nc]||!g[nr*PZ_GC+c]))continue;   // keine Ecke schneiden
      von[ni]=i;q.push(ni);}
  }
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
  const d=Math.hypot(z.x-b.x,z.y-b.y),direkt=Math.atan2(z.y-b.y,z.x-b.x),sicht=pzSicht(bl,b.x,b.y,z.x,z.y);
  let zielW=null,zielD=d;
  if(sicht&&d<240)zielW=direkt;
  else if(Math.random()<P.bande){zielW=pzBande(bl,b,z);if(zielW!=null)zielD=Math.max(d,120);}
  if(zielW!=null)zielW+=(Math.random()*2-1)*P.fehl;
  // Phase 3: der Turm zielt (Zielpunkt im Weltmaß, damit er beim Fahren nachführt). Ohne freien Schuss folgt er der
  // Wanne: sonst stünde er dauernd auf dem Gegner, und „ins Blaue“ (unten) feuerte viel öfter (Messung 15.12.: ★★★ stark L1 30 → 7 %)
  const tw=b.tw==null?b.a:b.tw,w=zielW!=null?[b.x+Math.cos(zielW)*zielD,b.y+Math.sin(zielW)*zielD]:null;
  const eigene=st.k.filter(k=>k.von===j).length,bereit=b.cool<=0&&eigene<2;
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
  if(!fahr&&m.bis>t)fahr=m.ausw;                       // Seitenschritt nach einem Schuss zu Ende fahren
  if(!fahr){
    // Schuss frei: stehen bleiben und die Wanne mitdrehen, der Turm zielt schneller. Nur den Turm drehen (fahr=null)
    // machte A1 unfair (Messung 15.12., 400 Runden 4 × mittel: 22/28/28/21 % je Startplatz, mit Wanne 25/26/24/25 %)
    if(zielW!=null)fahr=[b.x+Math.cos(zielW)*10,b.y+Math.sin(zielW)*10];
    else{const w=pzWeg(bl,b,z,230)||[b.x+Math.cos(direkt)*24,b.y+Math.sin(direkt)*24];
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
/* Scharfes Feld: Der Zeichenpuffer folgt der angezeigten Größe × devicePixelRatio, gedeckelt auf PZ_DPR_MAX
   (iPad 8 zeichnet bei DPR 2 viermal so viele Pixel wie früher; Messung in _arbeit/panzer/dpr_messung.txt).
   Nie kleiner als das Spielfeld 480 × 320; gezeichnet wird weiter in Spielfeld-Koordinaten (setTransform). */
const PZ_DPR_MAX=2;
function pzPuffer(cssB,dpr){
  const k=Math.max(1,(cssB||0)*Math.min(dpr||1,PZ_DPR_MAX)/PZ_W);
  return {w:Math.round(PZ_W*k),h:Math.round(PZ_H*k),k};
}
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

/* ── Spielobjekt ─────────────────────────────────────────────────────────────── */
const pzFarbe=(st,j)=>{const p=st&&st.p[j];return p&&p.profil?PZ_PROFIL[p.profil].farbe:colorOf(j);};
const pzName=(st,j)=>{const p=st&&st.p[j];if(p&&p.profil){const P=PZ_PROFIL[p.profil];return P.emoji+' '+P.name;}return j===myJid?'Du':nameOf(j);};
const gPanzer={
  title:'🛡️ Panzerduell',
  level:PZ_LEVEL,
  levelFrei(i,sterneVon){const L=PZ_LEVEL[i];return !!(L&&(L.frei||i===0||sterneVon(i-1)>=1));},
  ohneBot(lv){const L=PZ_LEVEL[lv];return !!(L&&L.art!=='arena');},   // Feldzug: der Kader-Bot spielt nicht mit (Vertrag v16.39, Bot-Chip weg)
  st:null,L:null,ein:{},mein:pzEingabeNeu(),siege:{},bil:null,kiMerk:{},raf:0,takt:0,lauf:false,over:false,pause:false,lastPub:0,ligaSieg:null,
  init(){
    this.L=PZ_LEVEL[levelWahl()]||PZ_ARENA_STANDARD;
    this.siege={};this.bil=pzBilanzNeu();this.ligaSieg=null;this.zeitGast=0;this.schussGast=0;
    this.over=false;this.mein=pzEingabeNeu();Saft.reset();if(this.stick)this.stick.reset();pzJp.ein('links');this.hinweis();   // neues Spiel: keine hängenden Finger oder Tasten aus dem letzten
    if(this.raf)cancelAnimationFrame(this.raf);
    const loop=()=>{this.zeichne();this.raf=requestAnimationFrame(loop);};this.raf=requestAnimationFrame(loop);
    this.runde();
  },
  // Phase 3 (Z42/Z44): Hinweis je Gerät; Tasten nur, wo Maus und Tastatur sind (hover + feiner Zeiger)
  hinweis(){const g=$('g-panzer'),h=g&&g.querySelector&&g.querySelector('.hint');if(!h)return;
    const pc=typeof matchMedia==='function'&&matchMedia('(hover: hover) and (pointer: fine)').matches;
    if(pzJp.an()){h.textContent='Links lenkst du. Tippe aufs Feld: Der Turm dreht dorthin und schießt. Der runde Knopf schießt, wohin der Turm zeigt.';return;}
    h.textContent=pc?'W A S D oder die Pfeile fahren. Die Maus zielt, ein Klick schießt. Die Leertaste schießt auch. Kugeln prallen an Wänden ab.'
      :'Ein Finger fährt. Tippe mit einem zweiten Finger auf dein Ziel, dann dreht der Turm und schießt. Feuer schießt dorthin, wohin der Turm zeigt.';},
  kinder(){return orderIds().filter(j=>j!=='bot'||this.L.art==='arena');},
  runde(){
    this.st=pzNeu(orderIds(),this.L);this.ein={};this.kiMerk={};this.mein.f=0;this.lauf=false;this.pause=false;   // Phase 3: Finger und Tasten bleiben über die Runde gehalten, nur der Schusszähler beginnt neu
    clearInterval(this.takt);this.stand();
    runCountdown(()=>{if(game!==gPanzer||this.over)return;this.lauf=true;this.eingabe();
      if(isHost){let t0=performance.now();this.takt=setInterval(()=>{const t=performance.now(),dt=Math.min(3,(t-t0)/16.67);t0=t;this.schritt(dt);},16);}});
  },
  schritt(dt){
    if(!this.lauf||this.over||this.pause)return;
    this.ein[myJid]=this.mein;
    const tm=performance.now();
    for(const j in this.st.p){const p=this.st.p[j];if(!p.profil)continue;
      const e=pzKI(this.st,j,PZ_PROFIL[p.profil],this.kiMerk[j]=this.kiMerk[j]||{},tm);if(e)this.ein[j]=e;}
    const ev=pzSchritt(this.st,this.ein,dt);pzBilanzEv(this.bil,this.st,ev);this.ereignisse(ev);
    const w=pzRundeVorbei(this.st);
    if(tm-this.lastPub>45||ev.length||w!==undefined){this.lastPub=tm;
      if(ev.length)rtSend({t:'pe',ev});                 // v16.44: Ereignisse zuverlässig (Schuss, Treffer, Sturm, Scheibe)
      const p={};for(const j in this.st.p){const q=this.st.p[j];p[j]=[Math.round(q.x),Math.round(q.y),Math.round(q.a*100)/100,q.s,q.lebt?1:0,Math.round((q.tw==null?q.a:q.tw)*100)/100];}   // [5] Turm (Phase 3)
      // Schlusszustand der Runde zuverlässig: danach schweigt der Takt bis zur nächsten Runde
      (w!==undefined?rtSend:rtSendSchnell)({t:'ps',p,k:this.st.k.map(k=>[Math.round(k.x),Math.round(k.y)]),lv:levelWahl(),n:Math.round(this.st.t),
        sc:this.st.sc?this.st.sc.map(s=>s.weg?1:0).join(''):undefined});}
    if(w!==undefined){this.pause=true;clearInterval(this.takt);pzBilanzRunde(this.bil,this.st,w);
      setTimeout(()=>{if(game===gPanzer)this.rundeEnde(w,true);},900);}
  },
  // Seite des Kindes auf diesem Gerät: im Feldzug das Team 's', in Arenen die eigene Kennung
  meineSeite(){return this.L.art==='arena'?myJid:'s';},
  rundeEnde(w,senden,sn){
    const ziel=pzZielRunden(this.L);
    if(w){this.siege[w]=(this.siege[w]||0)+1;}
    const fertig=!!(w&&this.siege[w]>=ziel);
    let sterne=sn;
    if(senden){if(fertig)sterne=pzSterne(this.L,this.bil,this.meineSeite(),this.kinder().length);
      rtSend({t:'pw',w,sn:fertig&&this.L.art!=='arena'?sterne:undefined,zeit:Math.round(this.bil.zeit),schuss:this.bil.schuss.s||0});}
    if(w){Saft.blitz(w==='s'?'#ffd166':w==='k'?pzFarbe(this.st,'k1'):colorOf(w),0.22);Klang.punkt();}
    else toast('Unentschieden — die Runde wird wiederholt.');
    this.stand();
    if(fertig){this.over=true;this.lauf=false;
      setTimeout(()=>{if(game===gPanzer)this.ende(w,sterne);},600);}
    else setTimeout(()=>{if(game===gPanzer&&!this.over)this.runde();},1300);
  },
  ende(w,sterne){
    const L=this.L,ki=this.st&&this.st.p.k1&&this.st.p.k1.profil?PZ_PROFIL[this.st.p.k1.profil]:null;
    if(L.art==='arena'){
      if(soloMode){this.ligaSieg=w===myJid;               // v16.37 B1: nur Arenen zählen für die Liga
        kampagneErgebnis(pzSterne(L,this.bil,myJid,1));}
      else kpgRunde=null;                              // Mehrspieler gegeneinander: keine Sterne (Entwurf §2)
      showOverlay(w===myJid?'🏆 Du gewinnst!':'✨ '+nameOf(w)+' gewinnt!',
        orderIds().map(j=>(j===myJid?'Du':nameOf(j))+': '+(this.siege[j]||0)).join(', '));
      return;
    }
    kampagneErgebnis(w==='s'?(sterne|0):0);
    if(L.art==='scheiben'){const n=this.st.sc?this.st.sc.length:0;
      showOverlay('🏆 Geschafft!',n+' Scheiben in '+Math.round(this.bil.zeit||this.zeitGast||0)+' s, '+(this.bil.schuss.s||this.schussGast||0)+' Schüsse');return;}
    const name=ki?ki.name:'Der Kommandant',stand=(this.siege.s||0)+' : '+(this.siege.k||0);
    if(w==='s')showOverlay('🏆 Geschafft!',name+' ist besiegt, '+stand);
    else showOverlay('💪 Fast!',name+' gewinnt '+(this.siege.k||0)+' : '+(this.siege.s||0)+' — noch mal?');
  },
  // Gast → Host. nurZiel (Maus, Zielfinger): höchstens alle 40 ms, das Letzte kommt nach (pi läuft zuverlässig)
  eingabe(nurZiel){if(isHost||!this.lauf)return;const t=performance.now();
    if(nurZiel&&t-(this.tPi||0)<40){if(!this.piNach)this.piNach=setTimeout(()=>{this.piNach=0;this.eingabe();},45);return;}
    this.tPi=t;const m=this.mein,g=a=>a?[Math.round(a[0]),Math.round(a[1])]:null;
    rtSend({t:'pi',z:g(m.z),f:m.f,r:m.r,w:g(m.w),zw:g(m.zw)});},
  feuer(){if(!this.lauf||this.over)return;const p=this.st&&this.st.p[myJid];if(!p||!p.lebt)return;
    const m=this.mein;m.zw=m.w?[m.w[0],m.w[1]]:null;m.f++;this.eingabe();},   // Ziel beim Auslösen festhalten (Tippen und Loslassen im selben Takt)
  onRt(from,d){
    if(d.t==='pi'&&isHost){this.ein[from]={z:d.z,f:d.f,r:d.r||null,w:d.w||null,zw:d.zw};return;}   // zw fehlt bei alten Gästen → undefined → w
    if(d.t==='ps'&&!isHost&&this.st){
      if(d.lv!=null&&d.lv!==levelWahl()){              // Gast hat ein anderes Level: der Host gilt
        levelNr=d.lv;this.L=PZ_LEVEL[d.lv]||PZ_ARENA_STANDARD;this.st=pzNeu(orderIds(),this.L);this.stand();}
      for(const j in d.p){const q=this.st.p[j]||(this.st.p[j]={});const [x,y,a,s,l,tw]=d.p[j];
        q.zx=x;q.zy=y;q.a=a;q.tw=tw!=null?tw:a;q.s=s;q.lebt=!!l;if(q.x==null){q.x=x;q.y=y;}}
      this.st.k=d.k.map(([x,y])=>({x,y}));
      if(d.sc&&this.st.sc)this.st.sc.forEach((s,i)=>{s.weg=d.sc[i]==='1';});
      if(d.n!=null)this.st.t=d.n;
      if(d.ev)this.ereignisse(d.ev);                    // ältere Hosts schickten ev im Schnappschuss
      if(!this.lauf){this.lauf=true;this.eingabe();}     // Phase 3: was im Countdown gezielt/gedrückt wurde, geht jetzt los
      return;
    }
    if(d.t==='pe'&&!isHost&&this.st){this.ereignisse(d.ev||[]);return;}
    if(d.t==='pw'&&!isHost){this.lauf=false;this.zeitGast=d.zeit;this.schussGast=d.schuss;this.rundeEnde(d.w,false,d.sn);}
  },
  ereignisse(ev){
    ev.forEach(e=>{
      if(e[0]==='schuss'){if(e[1]===myJid)Klang.tipp();(this.schussT=this.schussT||{})[e[1]]=performance.now();}   // C1: Blitz und Rückstoß
      if(e[0]==='abprall')Klang.wand();
      if(e[0]==='sturm'){this.st.sturm=true;toast('🌪️ Sturm! Kugeln prallen jetzt dreimal ab.');Saft.blitz('#9fd3ff',0.18);}
      if(e[0]==='scheibe'){Klang.punkt();Saft.funken(e[3],e[4],'#ffd166',14,2,22);
        if(this.st&&this.st.sc&&this.st.sc[e[1]])this.st.sc[e[1]].weg=true;}
      if(e[0]==='treffer'||e[0]==='raus')(this.puffs=this.puffs||[]).push({x:e[2],y:e[3],g:e[0]==='raus'?54:34,t:performance.now()});
      if(e[0]==='treffer'){Klang.treffer(e[1]===myJid?420:700);Saft.funken(e[2],e[3],pzFarbe(this.st,e[1]),12,2,20);if(e[1]===myJid)Saft.schuettel(5);}
      if(e[0]==='raus'){Klang.crash();Saft.funken(e[2],e[3],pzFarbe(this.st,e[1]),30,3,34);Saft.schuettel(e[1]===myJid?8:3);}
    });
    this.stand();
  },
  stand(){
    const st=this.st,L=this.L||PZ_ARENA_STANDARD;
    const chip=(j,extra)=>{const p=st&&st.p[j];
      return '<div class="chip"><span class="cd" style="background:'+pzFarbe(st,j)+'"></span>'+esc(pzName(st,j))+(extra||'')
        +' <span class="pzschild">'+(p?(p.lebt?pzSym('schild').repeat(Math.max(0,p.s)):pzSym('pause')):'')+'</span></div>';};
    if(L.art==='arena'){$('pz-stand').innerHTML=orderIds().map(j=>chip(j,' '+pzSym('pokal').repeat(this.siege[j]||0))).join('');return;}
    const kinder=st?Object.keys(st.p).filter(j=>st.team&&st.team[j]==='s'):[];
    let h=kinder.map(j=>chip(j)).join('');
    if(L.art==='scheiben'&&st&&st.sc){const weg=st.sc.filter(s=>s.weg).length;
      h+='<div class="chip">'+pzSym('zielscheibe')+weg+'/'+st.sc.length+'</div><div class="chip">'+pzSym('uhr')+Math.floor((st.t||0)/60)+' s</div>';}
    else if(st){h+='<div class="chip pzrunden">Runden '+(this.siege.s||0)+' : '+(this.siege.k||0)+'</div>'
      +Object.keys(st.p).filter(j=>st.team&&st.team[j]==='k').map(j=>chip(j)).join('');}
    $('pz-stand').innerHTML=h;
  },
  zeichne(){
    const cv=$('pz-cv'),x=cv.getContext('2d'),st=this.st;if(!st)return;
    const pu=pzPuffer(cv.clientWidth,window.devicePixelRatio);
    if(cv.width!==pu.w||cv.height!==pu.h){cv.width=pu.w;cv.height=pu.h;}
    x.setTransform(pu.w/PZ_W,0,0,pu.h/PZ_H,0,0);
    if(!isHost)for(const j in st.p){const q=st.p[j];if(q.zx!=null){q.x+=(q.zx-q.x)*0.4;q.y+=(q.zy-q.y)*0.4;}}
    if(st.art==='scheiben'&&performance.now()-(this.uhrT||0)>500){this.uhrT=performance.now();this.stand();}   // Uhr im Stand
    x.save();Saft.ruckAnwenden(x);
    x.fillStyle='#0c1424';x.fillRect(-20,-20,PZ_W+40,PZ_H+40);
    if(!Bild.flaeche(x,'pz_boden',PZ_W,PZ_H)){
      x.strokeStyle='rgba(90,167,255,.07)';x.lineWidth=1;
      for(let gx=0;gx<=PZ_W;gx+=32){x.beginPath();x.moveTo(gx,0);x.lineTo(gx,PZ_H);x.stroke();}
      for(let gy=0;gy<=PZ_H;gy+=32){x.beginPath();x.moveTo(0,gy);x.lineTo(PZ_W,gy);x.stroke();}
    }
    if(st.sturm){x.strokeStyle='rgba(159,211,255,'+(0.35+0.25*Math.sin(performance.now()/180))+')';x.lineWidth=6;x.strokeRect(3,3,PZ_W-6,PZ_H-6);}
    const kiste=Bild.img('pz_block');
    x.fillStyle='#2a3650';(st.bl||PZ_BLOECKE).forEach(([bx,by,bw,bh])=>{
      if(kiste){const k=Math.min(bw,bh);for(let ox=0;ox<bw-0.5;ox+=k)for(let oy=0;oy<bh-0.5;oy+=k)x.drawImage(kiste,bx+ox,by+oy,Math.min(k,bw-ox),Math.min(k,bh-oy));return;}
      x.fillRect(bx,by,bw,bh);x.fillStyle='#3a4866';x.fillRect(bx,by,bw,4);x.fillStyle='#2a3650';});
    if(st.sc)st.sc.forEach(s=>{if(s.weg)return;                // Zielscheibe aus Code (Ringe)
      [[PZ_SC_R,'#f4f1e8'],[PZ_SC_R*0.68,'#e0564f'],[PZ_SC_R*0.36,'#f4f1e8']].forEach(([r,f])=>{x.fillStyle=f;x.beginPath();x.arc(s.x,s.y,r,0,7);x.fill();});});
    const jetzt=performance.now();
    for(const j in st.p){const p=st.p[j];if(p.x==null)continue;const f=pzFarbe(st,j);
      const tw=p.tw==null?(p.a||0):p.tw;               // Phase 3: Wanne (p.a) und Turm (p.tw) einzeln gedreht
      // C1 (Betatest Antigravity): nach dem Schuss 3 Bilder Mündungsblitz, Turm 2,5 px zurück und in 120 ms wieder vor
      const seit=jetzt-((this.schussT||{})[j]||-1e9),ruck=seit<120?2.5*(1-seit/120):0,ct=Math.cos(tw),sn=Math.sin(tw);
      const tx=p.x-ct*ruck,ty=p.y-sn*ruck;
      if(j===myJid&&p.lebt&&this.lauf){x.save();x.strokeStyle='rgba(255,255,255,.35)';x.lineWidth=1.5;x.setLineDash([4,4]);   // Rohr-Sichtlinie 40 px
        x.beginPath();x.moveTo(p.x+ct*(PZ_R+6),p.y+sn*(PZ_R+6));x.lineTo(p.x+ct*(PZ_R+46),p.y+sn*(PZ_R+46));x.stroke();x.restore();}
      if(Bild.da('pz_panzer')&&Bild.da('pz_turm')){x.globalAlpha=p.lebt?1:0.25;
        Bild.zeichne(x,'pz_panzer',p.x,p.y,PZ_R*2.4,PZ_R*2.4,p.a||0,f);Bild.zeichne(x,'pz_turm',tx,ty,PZ_R*2.4,PZ_R*2.4,tw);x.globalAlpha=1;}
      else{
        x.save();x.translate(p.x,p.y);x.rotate(p.a||0);x.globalAlpha=p.lebt?1:0.25;
        x.fillStyle='#1b2234';x.fillRect(-PZ_R,-PZ_R,PZ_R*2,5);x.fillRect(-PZ_R,PZ_R-5,PZ_R*2,5);   // Ketten
        x.fillStyle=f;x.beginPath();x.roundRect?x.roundRect(-PZ_R+2,-PZ_R+4,PZ_R*2-4,PZ_R*2-8,4):x.rect(-PZ_R+2,-PZ_R+4,PZ_R*2-4,PZ_R*2-8);x.fill();
        x.rotate(tw-(p.a||0));x.translate(-ruck,0);     // Turm, mit Rückstoß
        x.fillStyle='#ffffff';x.globalAlpha*=0.85;x.fillRect(2,-2.5,PZ_R+4,5);                     // Rohr
        x.beginPath();x.arc(0,0,5,0,7);x.fill();
        x.restore();
      }
      if(p.lebt&&seit<50){const mx=p.x+ct*(PZ_R+9),my=p.y+sn*(PZ_R+9);   // Mündungsblitz (≈ 3 Bilder)
        x.save();x.globalAlpha=1-seit/50;x.fillStyle='#ffe08a';x.beginPath();x.arc(mx,my,5.5,0,7);x.fill();
        x.fillStyle='#ffffff';x.beginPath();x.arc(mx,my,2.5,0,7);x.fill();x.restore();}
      if(p.profil&&p.lebt){x.font='13px system-ui';x.textAlign='center';x.fillText(PZ_PROFIL[p.profil].emoji,p.x,p.y-PZ_R-4);}   // Kommandant erkennbar
      if(j===myJid&&p.lebt){x.strokeStyle='rgba(255,255,255,.5)';x.lineWidth=1.5;x.beginPath();x.arc(p.x,p.y,PZ_R+5,0,7);x.stroke();}
    }
    st.k.forEach(k=>Bild.zeichne(x,'pz_kugel',k.x,k.y,PZ_KR*2.6,PZ_KR*2.6)||Saft.leucht(x,'#ffd166',10,()=>{x.fillStyle='#ffd166';x.beginPath();x.arc(k.x,k.y,PZ_KR,0,7);x.fill();}));
    const ich=st.p[myJid];
    if(ich&&ich.lebt&&this.mein.w){const [zx,zy]=this.mein.w;   // Phase 3: Zielkreuz des eigenen Turms (Maus, Zielfinger)
      x.strokeStyle='rgba(255,255,255,.55)';x.lineWidth=1.5;x.beginPath();x.arc(zx,zy,7,0,7);
      x.moveTo(zx-11,zy);x.lineTo(zx-4,zy);x.moveTo(zx+4,zy);x.lineTo(zx+11,zy);x.moveTo(zx,zy-11);x.lineTo(zx,zy-4);x.moveTo(zx,zy+4);x.lineTo(zx,zy+11);x.stroke();}
    if(ich&&!ich.lebt&&this.lauf&&!this.over){x.fillStyle='rgba(255,255,255,.8)';x.font='800 17px system-ui';x.textAlign='center';x.fillText('Du schaust zu, bis die Runde endet …',PZ_W/2,PZ_H/2);}
    if(st.sturm){x.fillStyle='rgba(159,211,255,.9)';x.font='800 13px system-ui';x.textAlign='left';
      if(typeof Sym!=='undefined'&&Sym.zeichne(x,'sturm',18,PZ_H-15,14,'rgba(159,211,255,.9)'))x.fillText('Sturm',28,PZ_H-10);else x.fillText('🌪️ Sturm',10,PZ_H-10);}
    const pj=performance.now();this.puffs=(this.puffs||[]).filter(q=>pj-q.t<520);
    this.puffs.forEach(q=>{const a=(pj-q.t)/520,g=q.g*(0.7+0.6*a);x.globalAlpha=1-a;Bild.zeichne(x,'pz_puff',q.x,q.y,g,g);x.globalAlpha=1;});
    Saft.zeichne(x,1,PZ_W,PZ_H);
    x.restore();
  },
  onLeave(j){if(this.st&&this.st.p[j])this.st.p[j].lebt=false;this.stand();},
  destroy(){if(this.raf)cancelAnimationFrame(this.raf);this.raf=0;clearInterval(this.takt);this.takt=0;
    if(this.stick)this.stick.reset();pzJp.aus();}
};
(function(){
  const cv=$('pz-cv');
  // v16.61 Joypad: Stick links fährt, 💥 rechts am Daumen, das Feld bleibt frei zum Zielen (Lage: css/joypad.css)
  const g=$('g-panzer');
  if(g&&typeof g.appendChild==='function'&&typeof document.createElement==='function'){
    const z=document.createElement('div');z.id='pz-stick';g.appendChild(z);
    gPanzer.stick=pzJp.stick(z,{onVec:v=>{if(gameId!=='panzer')return;const m=gPanzer.mein;m.stickR=v;pzRichtung(m);gPanzer.eingabe();}});
    pzJp.beiWechsel(()=>{if(game===gPanzer)gPanzer.hinweis();});}
  // Phase 3 (Z44): Rollen je Finger in pzZeiger, hier nur DOM → Spielmaß
  const pos=e=>{const b=cv.getBoundingClientRect();return [(e.clientX-b.left)/b.width*PZ_W,(e.clientY-b.top)/b.height*PZ_H];};
  const zeiger=art=>e=>{if(gameId!=='panzer')return;
    if(art==='down'&&e.pointerType!=='mouse')try{cv.setPointerCapture(e.pointerId);}catch(_){}   // nachgebildete Zeiger werfen hier
    const was=pzZeiger(gPanzer.mein,art,e.pointerId,e.pointerType,pos(e),e.button,pzJp.an());
    if(was==='feuer')gPanzer.feuer();else if(was)gPanzer.eingabe(was==='ziel');
    if(was&&e.cancelable)e.preventDefault();};
  cv.addEventListener('pointerdown',zeiger('down'));cv.addEventListener('pointermove',zeiger('move'));
  cv.addEventListener('pointerup',zeiger('up'));cv.addEventListener('pointercancel',zeiger('up'));
  cv.addEventListener('contextmenu',e=>{if(gameId==='panzer')e.preventDefault();});
  $('pz-feuer').addEventListener('pointerdown',e=>{gPanzer.feuer();e.preventDefault();});
  const schreibt=e=>e.target&&/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName||'');
  addEventListener('keydown',e=>{if(gameId!=='panzer'||schreibt(e))return;
    if(e.key===' '){gPanzer.feuer();e.preventDefault();return;}
    if(pzTaste(gPanzer.mein,e.key,true)){gPanzer.eingabe();e.preventDefault();}});
  addEventListener('keyup',e=>{if(gameId==='panzer'&&pzTaste(gPanzer.mein,e.key,false))gPanzer.eingabe();});
  addEventListener('blur',()=>{const m=gPanzer.mein;if(m.tasten.size){m.tasten.clear();m.r=null;if(gameId==='panzer')gPanzer.eingabe();}});
})();

registerGame('panzer',gPanzer);
// ── Bot (v16.36 aus solo.js hierher verlegt; gehört dem Gewerk dieses Spiels) ──
// Ausbau 15.12.: spielt nur in Arenen (im Feldzug steuert der Host die KI-Panzer selbst), mit dem Profil der Kader-Stufe
function botPanzer(t){
  const st=gPanzer.st;
  if(!gPanzer.lauf||gPanzer.over||gPanzer.pause||!st||!st.p.bot||!st.p.bot.lebt)return;
  const e=pzKI(st,'bot',PZ_PROFIL[PZ_KADER_PROFIL[soloStufe]||'kuno'],botMerk.pz=botMerk.pz||{},t);   // eigenes Fach im geteilten botMerk
  if(e)botRt({t:'pi',z:e.z,f:e.f,w:e.w});              // Phase 3: der Bot zielt mit dem Turm
}
