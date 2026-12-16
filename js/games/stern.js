/* ════════════════ SPIEL 6 · STERNENFLUG (2–4 · Koop) ════════
   RICHTUNGS-ROLLEN (User-Spec): 2 Sp. → einer ↔, einer ↕ · 3 Sp. → Kapitän ↔ + je ▲/▼ ·
   4 Sp. → jeder GENAU EINE Richtung. Steuerung = Druck (−1/0/+1), Host summiert Kräfte.
   Bereit-Schritt vor jedem Flug — Countdown erst, wenn ALLE bestätigt haben.
   v16.38 KAMPAGNE (Gewerk `stern`, Entwurf `_arbeit/stern/ENTWURF.md`, Zero Z6/Z9–Z12):
   Level stehen in SF_LEVEL (Daten), die Logik ist rein (sfNeu/sfSchritt, Host rechnet damit,
   die Balancing-Suite `_tests/stern_kampagne_test.js` auch). Drei Arten:
   P = Parcours in der Röhre (gebaute Strecke, Ziel, Goldringe) · M = Mission im offenen Raum,
   von oben gesehen (Z9), ohne Gleiten (Z10) · E = der frühere Endlosflug, Tempo gedeckelt (Z11).
   Richtungen bleiben bildschirmfest: ▲ heißt immer „nach oben auf dem Bildschirm“.
   Phase 3 (16 Level + Endlosflug): Röhre mit bewegten Toren, Asteroiden, Schild-Kapseln und
   Schwarzen Löchern; offener Raum mit Seil (2 Kisten), Asteroiden, Astronauten, Sog und Kometen.
   Z12: ab L7 (L.halbzeit) startet ein Flug mit 0 Schilden am Halbzeit-Tor neu, statt zu enden.
   Alles Bewegte ist eine Funktion der Strecke s (Röhre) bzw. der Levelzeit f (Raum):
   Host und Gäste rechnen dieselben Bahnen, über die Leitung geht nur der Zustand. */

// ── Kennwerte ──
const SF_TOR_Z=26, SF_TOL=6;                 // Tor zählt bei z ≤ 26, Rand ±6 (wie seit v1.4)
const SF_V_ROEHRE=4.4, SF_V_RAUM=2.6;        // Schiff je Frame und Achse (Röhre wie bisher, Raum ruhiger, Entwurf §2)
const SF_SICHT=480;                          // Missionen: sichtbare Welt 480 × 480 auf der 320er-Leinwand (Entwurf §3)
const SF_HALTEN=48, SF_HALTEN_ASTRO=36;      // 0,8 s über der Kiste bzw. 0,6 s über dem Astronauten = an Bord
const SF_KISTE_R=30, SF_ASTRO_R=26, SF_STATION_R=50, SF_SCHIFF_R=10;
const SF_UNV=90;                             // Raum: 1,5 s nach einem Treffer kein zweiter
const SF_SCHILD_MAX=6;
const SF_ASTRO_MAX=3;                        // höchstens 3 Astronauten an Bord (Entwurf §3)

/* LEVEL · Reihenfolge = Kampagne. Sterne (Entwurf §2): P 1 Ziel · 2 ≥ R2 Ringe · 3 ≤ 1 Treffer ·
   M 1 erfüllt · 2 Zeit ≤ T2 · 3 Zeit ≤ T3 und ≤ 1 Treffer · E 1/2/3 ab L.schwellen Toren (L17: 8/15/25, Zero Z45).
   id = Kennung für den Sternspeicher (Kampagnen-Vertrag): Die Level aus v16.41 lagen auf den
   Positionen 0–3 (L1, L2, L4, L17) und tragen diese als altIndex, alle neuen altIndex −1.
   ziel = Balancing-Zielwerte (Entwurf §5), geprüft von der Suite: Erfolg je Bot-Stufe in %,
   Dauer-Median des starken Bots in s, 3-★-Quote stark (min) und schwach (max);
   solo = Erfolg Kind-Modell + Kuno (Suite, Kind-Modell ungeeicht).
   Felder der Röhre: tempo · tore · abstand (s) · tor · sprung|kurve · ringe · schilde · R2 ·
   bewegt (Zahl bewegter Tore) · hub · per · ast (Asteroiden) · ar [r min, r max] · quer [E/s] ·
   kapseln · loecher · halbzeit. Felder des Raums: welt · weg · kisten · seil · astros · astroKreis ·
   ast · loecher · kometen · beruehr · schilde · T2 · T3 · halbzeit. */
const SF_LEVEL=[
  // Nachgestimmt 15.12. per Suite (Entwurf L1: Tor 120/Sprung 100/Abstand 2,2/24 Tore/5 Schilde → schwach 72 %)
  {id:'L1',altIndex:0,name:'Erster Flug',kapitel:'Startbahn',typ:'P',seed:101,tempo:2.0,tore:22,abstand:2.4,tor:130,sprung:80,ringe:10,schilde:6,R2:6,
   ziel:{schwach:[90,100],mittel:[97,100],stark:[99,100],dauer:[50,90],dreiStark:60,dreiSchwach:40,solo:[90,100]}},
  // Entwurf L2: Tor 110/Abstand 2,0/30 Tore/Kurve 1,1 rad → schwach 30 %
  {id:'L2',altIndex:1,name:'Kurvenflug',kapitel:'Startbahn',typ:'P',seed:202,tempo:2.2,tore:24,abstand:2.6,tor:130,kurve:[0.5,0.4],ringe:14,schilde:6,R2:9,
   ziel:{schwach:[85,100],mittel:[95,100],stark:[99,100],dauer:[55,95],dreiStark:50,dreiSchwach:35,solo:[90,100]}},
  {id:'L3',altIndex:-1,name:'Tanzende Tore',kapitel:'Startbahn',typ:'P',seed:303,tempo:2.4,tore:28,abstand:2.2,tor:125,sprung:70,ringe:14,schilde:6,R2:10,
   bewegt:8,hub:[40,60],per:4,
   ziel:{schwach:[70,90],mittel:[90,100],stark:[98,100],dauer:[55,95],dreiStark:45,dreiSchwach:30,solo:[90,100]}},
  // Entwurf L4: 4 Kisten, Welt 1600 × 1200 → starker Bot 26 s (Ziel 45–90 s). T2/T3 = Median mittel/stark × 1,1
  {id:'L4',altIndex:2,name:'Erste Lieferung',kapitel:'Frachtroute',typ:'M',seed:404,welt:[1800,1400],weg:[520,720],kisten:6,schilde:3,T2:70,T3:50,
   ziel:{schwach:[85,100],mittel:[95,100],stark:[99,100],dauer:[45,90],dreiStark:50,dreiSchwach:30,solo:[90,100]}},
  {id:'L5',altIndex:-1,name:'Doppelfuhre',kapitel:'Frachtroute',typ:'M',seed:505,welt:[2000,1500],weg:[560,820],kisten:8,seil:2,schilde:3,T2:85,T3:60,
   ziel:{schwach:[90,100],mittel:[90,100],stark:[98,100],dauer:[40,70],dreiStark:45,dreiSchwach:25,solo:[90,100]}},
  {id:'L6',altIndex:-1,name:'Steinige Lieferung',kapitel:'Frachtroute',typ:'M',seed:606,welt:[2000,1500],weg:[560,820],kisten:8,seil:2,ast:7,ar:[18,34],av:[0.5,0.9],schilde:6,T2:90,T3:60,
   ziel:{schwach:[55,80],mittel:[85,100],stark:[95,100],dauer:[40,70],dreiStark:40,dreiSchwach:25,solo:[85,100]}},
  {id:'L7',altIndex:-1,name:'Felsbrocken',kapitel:'Asteroidengürtel',kapitelSterne:6,typ:'P',seed:707,tempo:2.4,tore:26,abstand:2.3,tor:125,sprung:70,ringe:14,schilde:6,R2:10,
   ast:10,ar:[20,32],halbzeit:true,
   ziel:{schwach:[45,70],mittel:[90,100],stark:[97,100],dauer:[60,100],dreiStark:40,dreiSchwach:25,solo:[85,100]}},
  {id:'L8',altIndex:-1,name:'Steinschlag',kapitel:'Asteroidengürtel',typ:'P',seed:808,tempo:2.6,tore:30,abstand:2.2,tor:135,sprung:70,ringe:16,schilde:6,R2:12,
   ast:12,ar:[20,32],quer:[40,90],kapseln:2,halbzeit:true,
   ziel:{schwach:[30,55],mittel:[90,100],stark:[95,100],dauer:[60,100],dreiStark:35,dreiSchwach:20,solo:[90,100]}},
  {id:'L9',altIndex:-1,name:'Schwerer Sog',kapitel:'Asteroidengürtel',typ:'P',seed:909,tempo:2.4,tore:28,abstand:2.2,tor:115,sprung:70,ringe:14,schilde:6,R2:11,
   loecher:4,halbzeit:true,
   ziel:{schwach:[20,45],mittel:[85,100],stark:[93,100],dauer:[55,95],dreiStark:35,dreiSchwach:20,solo:[85,100]}},
  {id:'L10',altIndex:-1,name:'Treibgut',kapitel:'Rettung',kapitelSterne:14,typ:'M',seed:1010,welt:[2000,1500],astros:7,ast:8,ar:[18,34],av:[0.8,1.4],schilde:4,T2:70,T3:40,halbzeit:true,
   ziel:{schwach:[25,50],mittel:[85,97],stark:[97,100],dauer:[25,45],dreiStark:40,dreiSchwach:25,solo:[75,100]}},
  {id:'L11',altIndex:-1,name:'Am Rand des Lochs',kapitel:'Rettung',typ:'M',seed:1111,welt:[2000,1500],astros:7,astroKreis:true,loecher:2,sog:1.0,schilde:4,T2:55,T3:30,halbzeit:true,
   ziel:{schwach:[40,65],mittel:[65,88],stark:[92,100],dauer:[20,40],dreiStark:35,dreiSchwach:20,solo:[85,100]}},
  {id:'L12',altIndex:-1,name:'Große Rettung',kapitel:'Rettung',typ:'M',seed:1212,welt:[2000,1500],astros:7,loecher:2,ast:8,ar:[18,34],av:[0.5,0.9],schilde:5,schildeJe:{4:6},T2:75,T3:45,halbzeit:true,
   ziel:{schwach:[30,55],mittel:[55,80],stark:[90,100],dauer:[30,50],dreiStark:30,dreiSchwach:15,solo:[60,85]}},
  {id:'L13',altIndex:-1,name:'Kometenschweif',kapitel:'Kometenjagd',kapitelSterne:22,typ:'M',seed:1313,welt:[2000,1500],kometen:1,beruehr:5,schilde:5,schildeJe:{3:6,4:6},T2:30,T3:20,halbzeit:true,
   ziel:{schwach:[45,70],mittel:[70,90],stark:[93,100],dauer:[15,25],dreiStark:35,dreiSchwach:20,solo:[70,95]}},
  {id:'L14',altIndex:-1,name:'Kometenschwarm',kapitel:'Kometenjagd',typ:'M',seed:1414,welt:[2000,1500],kometen:3,beruehr:3,ast:8,ar:[18,34],av:[0.5,0.9],schilde:6,T2:50,T3:35,halbzeit:true,
   ziel:{schwach:[5,30],mittel:[55,80],stark:[90,100],dauer:[25,45],dreiStark:30,dreiSchwach:15,solo:[65,90]}},
  {id:'L15',altIndex:-1,name:'Ereignishorizont',kapitel:'Kometenjagd',typ:'P',seed:1515,tempo:2.8,tore:34,abstand:2.2,tor:135,sprung:70,ringe:20,schilde:6,R2:15,
   bewegt:10,hub:[40,70],per:3,ast:13,ar:[20,32],quer:[40,80],loecher:3,sog:1.4,kapseln:2,halbzeit:true,
   ziel:{schwach:[15,35],mittel:[85,100],stark:[90,100],dauer:[70,110],dreiStark:30,dreiSchwach:10,solo:[85,100]}},
  {id:'L16',altIndex:-1,name:'Sternenwerft',kapitel:'Kometenjagd',typ:'M',seed:1616,welt:[2000,1500],weg:[560,820],kisten:3,seil:2,astros:3,kometen:1,beruehr:2,loecher:2,sog:1.6,ast:9,ar:[18,34],av:[0.5,0.9],schilde:6,T2:75,T3:40,halbzeit:true,
   ziel:{schwach:[0,15],mittel:[60,85],stark:[90,100],dauer:[25,50],dreiStark:25,dreiSchwach:5,solo:[55,80]}},
  // Der Endlosflug bleibt das Spiel bis v16.37 (Z11): Zielwerte aus der Messung, nicht die Daten verbogen.
  // Bestmarke über den Kampagnen-Vertrag (rekord), kampagneRekordLesen fällt auf best.sternTore aus solo.js zurück (Orchestrator).
  {id:'L17',altIndex:3,name:'Endlosflug',kapitel:'Bonus',typ:'E',endlos:true,schilde:3,tempoMax:4.0,
   rekord:'tore',rekordText:n=>n+(n===1?' Tor':' Tore'),
   schwellen:[8,15,25],   // Zero 15.12. (Z45): ★ ab 8, ★★ ab 15, ★★★ ab 25 Toren; Erfolg = ★
   ziel:{schwach:[0,15],mittel:[60,80],stark:[95,100],dauer:[10,60],dreiStark:5,dreiSchwach:2,solo:[70,90]}},
];
// Z66: Levelart als Werft-Symbol vor dem Namen (Parcours rakete, Mission kompass, Endlos endlos; SYM_GRUPPEN.stern aus symbole.js).
// Der Kampagnen-Kern zeigt L.sym vor dem Namen, sobald er es kennt; die Namen tragen kein Emoji mehr.
SF_LEVEL.forEach(L=>{L.sym=(typeof SYM_GRUPPEN!=='undefined'&&SYM_GRUPPEN.stern&&SYM_GRUPPEN.stern[L.typ])||{P:'rakete',M:'kompass',E:'endlos'}[L.typ];});
const SF_ENDLOS=SF_LEVEL.find(L=>L.endlos);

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

// ── Reiner Kern ──
function sfNeu(L,rnd,n){                               // n = Spielerzahl (Schild-Ausgleich L.schildeJe, Entwurf §4)
  const b={sx:160,sy:160,f:0,treffer:0,shields:(L.schildeJe&&L.schildeJe[n])||L.schilde,ende:0,tore:0,neu:0,cp:0};b.smax=b.shields;
  if(L.typ==='P')return Object.assign(b,{typ:'P',s:0,ti:0,ri:0,ringe:0,rb:0,ai:0,ki:0,kb:0,lb:0});
  if(L.typ==='M'){const K=sfKarte(L);
    return Object.assign(b,{typ:'M',sx:K.station.x,sy:K.station.y+80,iz:K.items.map(()=>0),ib:K.items.map(()=>0),hl:[],
      hk:-1,halt:0,geliefert:0,kt:K.kom.map(()=>0),kc:K.kom.map(()=>0),unv:0,cpd:null});}
  const st=Object.assign(b,{typ:'E',gates:[],spd:2.2});
  for(let i=0;i<3;i++){const g={};sfEndlosTor(st,g,rnd);g.z=320+i*300;st.gates.push(g);}
  return st;
}
function sfEndlosTor(st,g,rnd){                        // wie resetGate bis v16.37
  const gw=Math.max(52,96-st.tore*1.5);
  g.w=gw;g.h=gw;g.x=16+rnd()*(288-gw);g.y=16+rnd()*(288-gw);
  g.z=900+rnd()*250;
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
    const S=sfStrecke(L);st.s+=L.tempo*3*dt;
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
  if(st.typ==='P'){o.s=st.s;o.ri=st.ri;o.ti=st.ti;o.rg=st.ringe;o.rb=st.rb;o.ai=st.ai;o.ki=st.ki;o.kb=st.kb;o.lb=st.lb;}
  else if(st.typ==='M'){o.iz=st.iz.slice();o.ib=st.ib.map(b=>b?[Math.round(b[0]),Math.round(b[1]),b[2]]:0);o.hl=st.hl.slice();
    o.hk=st.hk;o.halt=st.halt;o.gl=st.geliefert;o.kt=st.kt.slice();o.kc=st.kc.slice();o.unv=st.unv;}
  else{o.spd=st.spd;o.g=st.gates.map(g=>({x:g.x,y:g.y,w:g.w,h:g.h,z:g.z}));}
  return o;
}
function sfAnwenden(st,o){
  st.sx=o.sx;st.sy=o.sy;st.shields=o.sh;st.treffer=o.tr;st.tore=o.tore;st.f=o.f;
  if(o.nu!=null)st.neu=o.nu;if(o.cp!=null)st.cp=o.cp;
  if(st.typ==='P'){st.s=o.s;st.ri=o.ri;st.ti=o.ti;st.ringe=o.rg;st.rb=o.rb;
    if(o.ai!=null){st.ai=o.ai;st.ki=o.ki;st.kb=o.kb;st.lb=o.lb;}}
  else if(st.typ==='M'){if(o.iz){st.iz=o.iz;st.ib=o.ib;st.hl=o.hl;st.kt=o.kt;st.kc=o.kc;st.unv=o.unv;}
    st.hk=o.hk;st.halt=o.halt;st.geliefert=o.gl;}
  else if(o.g){st.spd=o.spd;st.gates=o.g;}
}
const sfZeit=f=>{const s=Math.floor(f/60);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};

const gStern={
  title:'🚀 Sternenflug',
  level:SF_LEVEL,
  F:260,
  st:null,lv:null,lvI:0,myIn:0,btnIn:0,inputs:{},dispX:160,dispY:160,cam:null,
  stars:[],keys:{},raf:0,lastPub:0,lastFrame:0,shake:0,flash:0,ended:false,
  gen:0,myRdy:false,flying:false,
  /* Solo-Freischaltung: wie im Gerüst (Level davor ≥ 1 ★), dazu Kapitelschwellen L.kapitelSterne
     (Summe aller Sterne) und der Endlosflug ab Kapitel 2 (Entwurf §2). */
  levelFrei(i,sterneVon){
    const L=SF_LEVEL[i];if(!L)return false;
    if(L.endlos){const k2=SF_LEVEL.findIndex(x=>x.kapitel!==SF_LEVEL[0].kapitel);return k2<0||this.levelFrei(k2,sterneVon);}
    if(sterneVon(i)>=1)return true;                    // eigene Sterne halten ein Level offen (alte Geräte: L4 vor dem neuen L3)
    if(i>0&&sterneVon(i-1)<1)return false;
    // Kapitelschwelle: gilt für das ganze Kapitel (das erste Level trägt sie)
    let j=i;while(j>0&&SF_LEVEL[j-1].kapitel===L.kapitel)j--;
    const ks=SF_LEVEL[j].kapitelSterne;
    if(ks){let s=0;SF_LEVEL.forEach((_,m)=>{s+=sterneVon(m);});if(s<ks)return false;}
    return true;
  },
  roleOf(jid){
    const n=playerCount(),i=idxOf(jid);
    if(n===1&&typeof soloAllein!=='undefined'&&soloAllein)return 'XY';   // v16.55: allein ohne Bot lenkt das Kind ↔ und ↕ (nicht, wenn im Raum der Partner geht)
    if(n<=2)return i===0?'X':'Y';
    if(n===3)return ['X','UP','DOWN'][i]||'UP';
    return ['LEFT','RIGHT','UP','DOWN'][i]||'UP';
  },
  roleLabel(r){
    const partner=playerCount()===2?orderIds().find(j=>j!==myJid):null;   // v16.26 (Liste B8)
    return {X:playerCount()===3?sfSym('stern')+'Kapitän: Du lenkst ↔ (links/rechts)':'Du lenkst ↔ (links/rechts)'+(partner?', '+esc(nameOf(partner))+' lenkt ↕':''),
      Y:'Du lenkst ↕ (hoch/runter)',XY:'Du fliegst allein und lenkst ↔ und ↕',LEFT:'Du bist ◀ — NUR links!',RIGHT:'Du bist ▶ — NUR rechts!',
      UP:'Du bist ▲ — NUR hoch!',DOWN:'Du bist ▼ — NUR runter!'}[r];
  },
  levelSetzen(i){                                      // Level i laden (Start oder Korrektur durch den Host)
    this.lvI=SF_LEVEL[i]?i:SF_LEVEL.indexOf(SF_ENDLOS);this.lv=SF_LEVEL[this.lvI];
    this.st=sfNeu(this.lv,Math.random,playerCount());
    if(!isHost&&this.st.typ==='E')this.st.gates=[];      // Gäste bekommen die Zufallstore vom Host
    this.dispX=this.st.sx;this.dispY=this.st.sy;this.cam={x:this.st.sx,y:this.st.sy};
  },
  init(){
    this.levelSetzen(levelWahl());
    this.myIn=0;this.btnIn=0;this.inputs={};
    this.ended=false;this.flying=false;this.gen++;this.myRdy=false;
    this.shake=0;this.flash=0;this.lastFrame=0;this.keys={};
    this.fx=null;Saft.reset();                         // v16.2
    this.stars=[];
    for(let i=0;i<70;i++)this.stars.push({x:Math.random()*320-160,y:Math.random()*320-160,z:Math.random()*900+30});
    const role=this.roleOf(myJid);
    $('stern-role').innerHTML=this.roleLabel(role);   // v16.62: Symbol und esc() brauchen innerHTML
    $('stern-ready').style.display='block';
    this.buildCtl(role);
    publishG({id:'stern',rdy:0,gen:this.gen});
    this.score();
    if(this.raf)cancelAnimationFrame(this.raf);
    const loop=()=>{this.tick();this.raf=requestAnimationFrame(loop);};this.raf=requestAnimationFrame(loop);
  },
  buildCtl(role){                          // Halte-Buttons passend zur Rolle
    const el=$('stern-ctl');el.innerHTML='';
    const g=$('g-stern');if(g&&g.classList&&typeof g.classList.toggle==='function')g.classList.toggle('xy',role==='XY');   // C10: Lage quer in g_stern.css
    // v16.62: „Bereit“ im Markup aus shell.html (symbole ließ g-stern aus) mit Werft-Haken statt ✓
    const rd=$('stern-ready');if(rd&&typeof Sym!=='undefined'&&Sym.dom()&&/✓/.test(rd.textContent||''))Sym.setze(rd,'haken','Bereit');
    if(role==='XY'){this.buildCtlXY(el);return;}
    const defs={X:[['◀',-1],['▶',1]],Y:[['▲',-1],['▼',1]],
      LEFT:[['◀ HALTEN',1]],RIGHT:[['▶ HALTEN',1]],UP:[['▲ HALTEN',1]],DOWN:[['▼ HALTEN',1]]}[role];
    defs.forEach(([lbl,val])=>{
      const b=document.createElement('button');
      b.className='btn btn-ghost';sfPfeil(b,lbl);
      b.style.cssText='width:110px;padding:20px 0;font-size:22px;touch-action:none';
      const on=e=>{e.preventDefault();this.btnIn=val;};
      const off=e=>{e.preventDefault();if(this.btnIn===val)this.btnIn=0;};
      b.addEventListener('pointerdown',on);b.addEventListener('pointerup',off);
      b.addEventListener('pointerleave',off);b.addEventListener('pointercancel',off);
      el.appendChild(b);
    });
  },
  // v16.55 allein: vier Halte-Knöpfe, links ◀ ▶ für den linken Daumen, rechts ▲ ▼ für den rechten; jeder Knopf
  // setzt nur seine Achse, so geht schräg mit zwei Daumen
  // v16.61 (Antigravity C10): zwei Gruppen, damit quer ◀ ▶ links neben dem Feld und ▲ ▼ rechts stehen (g_stern.css)
  buildCtlXY(el){
    this.btnXY={x:0,y:0};
    const gruppe=s=>{const d=document.createElement('div');d.className='stxy stxy-'+s;el.appendChild(d);return d;};
    const links=gruppe('l'),rechts=gruppe('r');
    [['◀','x',-1],['▶','x',1],['▲','y',-1],['▼','y',1]].forEach(([lbl,a,val],k)=>{
      const b=document.createElement('button');
      b.className='btn btn-ghost';sfPfeil(b,lbl);
      b.style.cssText='width:72px;padding:20px 0;font-size:22px;touch-action:none';
      const on=e=>{e.preventDefault();this.btnXY[a]=val;};
      const off=e=>{e.preventDefault();if(this.btnXY[a]===val)this.btnXY[a]=0;};
      b.addEventListener('pointerdown',on);b.addEventListener('pointerup',off);
      b.addEventListener('pointerleave',off);b.addEventListener('pointercancel',off);
      (k<2?links:rechts).appendChild(b);
    });
  },
  ready(){
    if(this.myRdy)return;this.myRdy=true;
    $('stern-ready').style.display='none';
    $('stern-role').innerHTML=this.roleLabel(this.roleOf(myJid))+'. Warte auf die anderen …';
    publishG({id:'stern',rdy:this.gen,gen:this.gen});
    this.checkReady();
  },
  rdyOf(jid){
    if(jid===myJid)return this.myRdy;
    const g=players[jid];return !!(g&&g.id==='stern'&&g.rdy===this.gen);
  },
  allRdy(){return roster.every(([jid])=>this.rdyOf(jid));},
  checkReady(){
    if(!isHost||this.flying||this.ended)return;
    if(this.allRdy()){
      rtSend({t:'sgo'});
      this.launch();
    }
  },
  launch(){
    if(this.flying)return;
    $('stern-role').innerHTML=this.roleLabel(this.roleOf(myJid));
    runCountdown(()=>{if(game===gStern&&!this.ended)this.flying=true;});
  },
  onSnap(){
    // v10.6: gen HOST-autoritativ (wie Schach/Imposter v10.5) — lokaler Zähler
    // driftet nach Raum-Wechsel, das eigene „Bereit" trug sonst die falsche gen.
    if(!isHost){
      const hg=players['0'];
      if(hg&&hg.id==='stern'&&typeof hg.gen==='number'&&hg.gen!==this.gen){
        this.gen=hg.gen;
        if(!this.flying&&!this.myRdy)$('stern-ready').style.display='block';
        publishG({id:'stern',rdy:this.myRdy?this.gen:0,gen:this.gen});
      }
    }
    this.checkReady();
  },
  // Host: Richtungskräfte aller Spieler summieren (Rollen-Vorzeichen)
  force(){
    return sfKraft(roster.map(([jid])=>[this.roleOf(jid),jid===myJid?this.myIn:(this.inputs[jid]||0)]));
  },
  tick(){
    const t=performance.now();
    const dt=this.lastFrame?Math.min(3,(t-this.lastFrame)/16.67):1;this.lastFrame=t;
    const s=this.st,L=this.lv||SF_ENDLOS;
    // Tastatur → mein Druck (rollenabhängig)
    const k=this.keys,role=this.roleOf(myJid);
    let kin=0;
    if(role==='X')kin=(k.ArrowLeft||k.a)?-1:(k.ArrowRight||k.d)?1:0;
    else if(role==='Y')kin=(k.ArrowUp||k.w)?-1:(k.ArrowDown||k.s)?1:0;
    else if(role==='LEFT')kin=(k.ArrowLeft||k.a)?1:0;
    else if(role==='RIGHT')kin=(k.ArrowRight||k.d)?1:0;
    else if(role==='UP')kin=(k.ArrowUp||k.w)?1:0;
    else if(role==='DOWN')kin=(k.ArrowDown||k.s)?1:0;
    this.myIn=kin!==0?kin:this.btnIn;      // Tastatur hat Vorrang, sonst Halte-Button
    if(role==='XY'){                       // v16.55 allein: beide Achsen, je Achse Tastatur vor Knopf; still = 0
      const bx=this.btnXY||{x:0,y:0};
      const x=(k.ArrowLeft||k.a)?-1:(k.ArrowRight||k.d)?1:bx.x,y=(k.ArrowUp||k.w)?-1:(k.ArrowDown||k.s)?1:bx.y;
      this.myIn=(x||y)?{x,y}:0;}
    const tempo=s.typ==='P'?L.tempo:(s.spd||2.2);
    for(const st of this.stars){st.z-=tempo*(this.flying?2.4:0.5)*dt;
      if(st.z<18){st.x=Math.random()*320-160;st.y=Math.random()*320-160;st.z=900;}}
    if(isHost&&this.flying&&!this.ended){
      const ev=sfSchritt(s,L,this.force(),dt,Math.random);
      this.dispX=s.sx;this.dispY=s.sy;
      const uhr=Math.floor(s.f/30);                      // Mission: Uhr zweimal je Sekunde, auch bei großem dt
      if(ev.length||(s.typ==='M'&&uhr!==this.uhr)){this.uhr=uhr;this.score();}
      if(ev.length)this.ereignisse(ev);
      if(s.ende)this.finish();
    }else if(!isHost){
      // v14.1 F3 (Plan Teil C): die EIGENE Kraft sofort lokal spüren — das Schiff
      // reagiert unter dem Finger, der Host-Zustand versöhnt weiter weich.
      if(this.flying&&this.myIn){
        const f=sfKraft([[this.roleOf(myJid),this.myIn]]),M=s.typ==='M',v=(M?SF_V_RAUM:SF_V_ROEHRE)*dt;
        const W=M?sfKarte(L).W-20:308,H=M?sfKarte(L).H-20:308,lo=M?20:12;
        this.dispX=Math.max(lo,Math.min(W,this.dispX+f.dx*v));
        this.dispY=Math.max(lo,Math.min(H,this.dispY+f.dy*v));
      }
      this.dispX+=(s.sx-this.dispX)*0.3;
      this.dispY+=(s.sy-this.dispY)*0.3;
    }
    const iv=isHost?33:40;
    if(t-this.lastPub>=iv){
      this.lastPub=Math.max(this.lastPub+iv,t-iv);    // v16.44 T1: Soll-Raster statt '>33' (24,8/s)
      if(isHost&&this.flying)rtSendSchnell({t:'ss',s:sfSnap(s,this.lvI)});
      else if(!isHost&&this.flying)rtSendSchnell({t:'si',v:this.myIn});
    }
    this.draw();
  },
  ereignisse(ev){                                      // Ton und Funken (Host wie Gast)
    for(const [e] of ev){
      if(e==='treffer'){this.shake=14;this.flash=1;}
    }
  },
  onRt(from,d){
    if(d.t==='si'&&isHost){this.inputs[from]=Math.max(-1,Math.min(1,d.v||0));return;}
    if(d.t==='sgo'&&!isHost){this.launch();return;}
    if(d.t==='ss'&&!isHost){
      // Der Host bestimmt das Level: weicht meins ab (verpasster Start, Austritt), folge ich ihm.
      if(typeof d.s.lv==='number'&&d.s.lv!==this.lvI){this.levelSetzen(d.s.lv);this.fx=null;clog('stern: Level vom Host übernommen',d.s.lv);}
      const s=this.st;
      if(!this.flying)this.flying=true;      // Sicherheitsnetz, falls sgo verpasst wurde
      if(d.s.sh<s.shields&&!(d.s.nu>(s.neu||0))){this.shake=14;this.flash=1;}
      sfAnwenden(s,d.s);
      this.score();
      return;
    }
    if(d.t==='sw'&&!isHost){
      if(typeof d.lv==='number'&&d.lv!==this.lvI)this.levelSetzen(d.lv);
      if(d.s)sfAnwenden(this.st,d.s);
      this.st.ende=d.ende||2;this.finish(d.sterne);
    }
  },
  score(){
    const s=this.st,L=this.lv||SF_ENDLOS;if(!s)return;
    let txt;
    if(s.typ==='P')txt='Tor '+s.ti+'/'+L.tore+'   '+sfSym('ring')+s.ringe;
    else if(s.typ==='M'){const K=sfKarte(L),teil=[];
      const n=a=>K.items.filter(it=>it.art===a).length,g=a=>K.items.filter((it,i)=>it.art===a&&s.iz[i]===2).length;
      if(n('kiste'))teil.push(sfSym('kiste')+g('kiste')+'/'+n('kiste'));
      if(n('astro'))teil.push(sfSym('astronaut')+g('astro')+'/'+n('astro'));
      if(K.kom.length){let a=0,b=0;K.kom.forEach((c,i)=>{a+=Math.min(c.n,s.kt[i]);b+=c.n;});teil.push(sfSym('komet')+a+'/'+b);}
      txt=teil.join('   ')+'   '+sfSym('uhr')+sfZeit(s.f);}
    else txt='Tor '+s.tore;
    $('stern-tore').innerHTML=txt;   // v16.62: Symbole (Text ohne Namen, nur Zahlen)
    $('stern-sh').innerHTML=sfSym('schild').repeat(Math.max(0,s.shields))||sfSym('treffer');
  },
  finish(sterneHost){
    if(this.ended)return;this.ended=true;
    const s=this.st,L=this.lv||SF_ENDLOS;
    const sterne=typeof sterneHost==='number'?sterneHost:sfSterne(s,L);
    if(isHost)rtSend({t:'sw',lv:this.lvI,ende:s.ende,sterne,s:sfSnap(s,this.lvI),n:s.tore});
    if(L.typ==='E'&&L.rekord&&typeof kampagneRekord==='function')kampagneRekord(L.rekord,s.tore);   // Bestmarke (nur Solo, Vertrag)
    let titel,unter;
    const treffer=n=>n===0?'kein Treffer':n===1?'1 Treffer':n+' Treffer';
    const allein=playerCount()===1;                    // v16.55: allein „du“ statt „ihr“
    if(L.typ==='E'){titel='🛰 '+s.tore+(s.tore===1?' Tor!':' Tore!');unter='Schilde aufgebraucht — '+(allein?'beim nächsten Flug packst du mehr!':'zusammen packt ihr mehr!');}
    else if(s.ende===1&&L.typ==='P'){titel='🎉 Geschafft! Ziel erreicht';
      unter=s.ringe+' von '+L.ringe+' Ringen, '+treffer(s.treffer);}
    else if(s.ende===1){titel='🎉 Geschafft! Auftrag erfüllt';
      unter='Zeit '+sfZeit(s.f)+', '+treffer(s.treffer)+'. Für ★★ bis '+sfZeit(L.T2*60)+', für ★★★ bis '+sfZeit(L.T3*60)+' und höchstens 1 Treffer.';}
    else{titel='💫 Fast!';unter='Die Schilde sind leer'+(L.typ==='P'?' bei Tor '+s.ti+' von '+L.tore:'')+(allein?' — probier es gleich noch mal!':' — zusammen schafft ihr das!');}
    setTimeout(()=>{if(game!==gStern)return;
      kampagneErgebnis(sterne);
      showOverlay(titel,unter);},500);
  },
  /* ── Zeichnen ── */
  draw(){
    const ctx=$('stern-cv').getContext('2d');
    const s=this.st||{typ:'E',gates:[],tore:0,shields:0},L=this.lv||SF_ENDLOS;
    ctx.clearRect(0,0,320,320);
    ctx.save();
    if(this.shake>0.5){ctx.translate((Math.random()-.5)*this.shake,(Math.random()-.5)*this.shake);
      this.shake*=0.85;}
    // v16.2 POLITUR: Funken + Ton bei Tor und Treffer; v16.38 auch Ring, Kiste, Lieferung; Phase 3 Kapsel, Komet, Halbzeit.
    // Alles aus dem Zustand abgeleitet (Zähler steigen), darum gleich bei Host und Gast.
    const hl=s.hl?s.hl.length:0,kt=s.kt?s.kt.reduce((a,b)=>a+b,0):0;
    const fx=this.fx||(this.fx={tore:s.tore,sh:s.shields,rg:s.ringe||0,gl:s.geliefert||0,hl,kb:s.kb||0,kt,neu:s.neu||0,cp:s.cp||0});
    const fxX=s.typ==='M'?160:this.dispX,fxY=s.typ==='M'?160:this.dispY;
    const neustart=(s.neu||0)>fx.neu;
    if(s.tore>fx.tore){Saft.funken(fxX,fxY,'#ffd166',16,2.6,26);Klang.richtig();BotFig.punkt(myJid);}
    if(s.shields<fx.sh&&!neustart){Saft.funken(fxX,fxY,'#ff8a5f',26,3.4,32);Klang.crash();}
    if((s.ringe||0)>fx.rg){Saft.funken(fxX,fxY,'#fff1a8',12,2,22);Klang.punkt();}
    // Phase 4: Töne der Medienwerkstatt (assets/klang/kapsel|astronaut|komet|halbzeit.mp3), Ersatzton bleibt Rückfall
    if((s.kb||0)!==fx.kb&&(s.kb||0)>fx.kb){Saft.funken(fxX,fxY,'#7be0a8',18,2.4,26);Klang.probe('kapsel')||Klang.punkt();}
    if(s.typ==='M'&&hl>fx.hl){const neuIt=sfKarte(L).items[s.hl[s.hl.length-1]];Saft.funken(fxX,fxY,'#e9b872',14,2.2,24);
      if(!(neuIt&&neuIt.art==='astro'&&Klang.probe('astronaut')))Klang.zug();}
    if((s.geliefert||0)>fx.gl){Saft.funken(fxX,fxY,'#7be0a8',22,3,30);Klang.richtig();BotFig.punkt(myJid);}
    if(kt>fx.kt){Saft.funken(fxX,fxY,'#9fe8ff',22,3,30);Klang.probe('komet')||Klang.richtig();BotFig.punkt(myJid);}
    if((s.cp||0)>fx.cp){Saft.funken(fxX,fxY,'#ffb347',20,2.6,28);Klang.probe('halbzeit');}
    if(neustart){toast('🔁 Zurück zum Halbzeit-Tor — Schilde wieder voll!');Klang.zug();this.dispX=s.sx;this.dispY=s.sy;}
    Object.assign(fx,{tore:s.tore,sh:s.shields,rg:s.ringe||0,gl:s.geliefert||0,hl,kb:s.kb||0,kt,neu:s.neu||0,cp:s.cp||0});
    if(s.typ==='M')this.drawRaum(ctx,s,L);else this.drawRoehre(ctx,s,L);
    Saft.zeichne(ctx,1,320,320);
    ctx.restore();
    if(this.flash>0.05){ctx.fillStyle='rgba(255,138,95,'+(this.flash*0.4).toFixed(3)+')';
      ctx.fillRect(0,0,320,320);this.flash*=0.88;}
  },
  asteroid(ctx,x,y,r,form,dreh){                       // Asteroid aus Code: Umriss mit Saat, dreht sich langsam
    ctx.save();ctx.translate(x,y);ctx.rotate(dreh);
    const g=ctx.createRadialGradient(-r*0.3,-r*0.3,r*0.1,0,0,r);g.addColorStop(0,'#a89a8c');g.addColorStop(1,'#4d4239');
    ctx.fillStyle=g;ctx.beginPath();
    form.forEach((q,i)=>{const w=i/form.length*6.2832;const px=Math.cos(w)*r*q,py=Math.sin(w)*r*q;i?ctx.lineTo(px,py):ctx.moveTo(px,py);});
    ctx.closePath();ctx.fill();ctx.strokeStyle='#2b241f';ctx.lineWidth=Math.max(1,r*0.06);ctx.stroke();
    ctx.fillStyle='rgba(40,32,26,.45)';
    [[0.3,-0.2,0.22],[-0.35,0.25,0.16],[0.1,0.42,0.12]].forEach(([a,b,c])=>{ctx.beginPath();ctx.arc(a*r,b*r,c*r,0,6.283);ctx.fill();});
    ctx.restore();
  },
  loch(ctx,x,y,R,kern,t){                              // Schwarzes Loch: dunkler Sog-Hof, drehende Scheibe, Kern
    const g=ctx.createRadialGradient(x,y,kern*0.5,x,y,R);
    g.addColorStop(0,'rgba(120,60,200,.45)');g.addColorStop(0.5,'rgba(60,30,120,.18)');g.addColorStop(1,'rgba(20,10,40,0)');
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,R,0,6.283);ctx.fill();
    ctx.strokeStyle='rgba(200,160,255,.55)';ctx.lineWidth=Math.max(1,kern*0.15);
    for(let i=0;i<3;i++){ctx.beginPath();ctx.arc(x,y,kern*(1.6+i*0.7),t*(1.2-i*0.3)+i,t*(1.2-i*0.3)+i+2.4);ctx.stroke();}
    ctx.fillStyle='#000';ctx.beginPath();ctx.arc(x,y,kern,0,6.283);ctx.fill();
    ctx.strokeStyle='#c9a0ff';ctx.lineWidth=Math.max(1,kern*0.12);ctx.stroke();
  },
  // v16.2 POLITUR: Tiefennebel · Sterne als Lichtstreifen · Tore als leuchtende Rahmen mit Eckmarken
  drawRoehre(ctx,s,L){
    const neb=ctx.createRadialGradient(160,160,10,160,160,230);
    neb.addColorStop(0,'#1a1440');neb.addColorStop(0.6,'#0b0f26');neb.addColorStop(1,'#05070f');
    ctx.fillStyle=neb;ctx.fillRect(-20,-20,360,360);
    const tempo=Math.min(1,(((s.typ==='P'?L.tempo:s.spd)||2.2)-2)/6);
    ctx.strokeStyle='#eef2fa';ctx.lineCap='round';
    for(const st of this.stars){
      const sc=this.F/(this.F+st.z),sc2=this.F/(this.F+st.z+18+40*tempo);
      const x=160+st.x*sc*2,y=160+st.y*sc*2,x2=160+st.x*sc2*2,y2=160+st.y*sc2*2;
      ctx.globalAlpha=Math.min(1,sc*1.6);ctx.lineWidth=Math.max(1,2*sc);
      ctx.beginPath();ctx.moveTo(x2,y2);ctx.lineTo(x,y);ctx.stroke();
    }
    ctx.globalAlpha=1;
    // Was liegt vor dem Schiff? P: aus der Strecke (alle Geräte gleich), E: Tore vom Host
    const dinge=[];
    if(s.typ==='P'){
      const S=sfStrecke(L);
      for(let i=s.ti;i<S.tore.length&&i<s.ti+4;i++)dinge.push({a:'tor',g:sfTorPos(S.tore[i],L,s.s),z:S.tore[i].s-s.s,hz:i===S.hz});
      for(let i=s.ri;i<S.ringe.length&&i<s.ri+3;i++)if(!(s.rb>>i&1))dinge.push({a:'ring',g:S.ringe[i],z:S.ringe[i].s-s.s});
      for(let i=s.ki;i<S.kap.length&&i<s.ki+2;i++)dinge.push({a:'kapsel',g:S.kap[i],z:S.kap[i].s-s.s});
      for(let i=s.ai;i<S.ast.length&&i<s.ai+6;i++)dinge.push({a:'ast',g:sfAstPos(S.ast[i],L,s.s),f:S.ast[i].form,z:S.ast[i].s-s.s,i});
      S.loch.forEach(o=>{if(o.s-s.s>-S.breit)dinge.push({a:'loch',g:o,z:Math.max(1,o.s-s.s)});});
      const zz=S.ziel-s.s;if(zz<1200)dinge.push({a:'ziel',z:zz});
    }else for(const g of (s.gates||[]))dinge.push({a:'tor',g,z:g.z});
    dinge.sort((a,b)=>b.z-a.z);
    const t=performance.now()/1000;
    for(const d of dinge){
      if(d.z>1200||d.z<0)continue;
      const sc=this.F/(this.F+Math.max(0,d.z)),px=p=>160+(p-160)*sc,lw=Math.max(1.5,5*sc);
      ctx.globalAlpha=Math.min(1,sc*1.9);
      if(d.a==='ring'){                                // Goldring: freiwillig, für den zweiten Stern
        ctx.strokeStyle='#ffd166';ctx.lineWidth=lw*1.2;
        ctx.beginPath();ctx.arc(px(d.g.x),px(d.g.y),d.g.r*sc,0,6.283);ctx.stroke();
        ctx.fillStyle='rgba(255,209,102,.18)';ctx.fill();continue;}
      if(d.a==='kapsel'){                              // Schild-Kapsel: grünes Kreuz im Kreis, +1 Schild
        const x=px(d.g.x),y=px(d.g.y),r=d.g.r*sc;
        ctx.fillStyle='rgba(123,224,168,.25)';ctx.beginPath();ctx.arc(x,y,r*1.3,0,6.283);ctx.fill();
        ctx.strokeStyle='#7be0a8';ctx.lineWidth=lw;ctx.beginPath();ctx.arc(x,y,r,0,6.283);ctx.stroke();
        ctx.fillStyle='#7be0a8';ctx.fillRect(x-r*0.55,y-r*0.16,r*1.1,r*0.32);ctx.fillRect(x-r*0.16,y-r*0.55,r*0.32,r*1.1);continue;}
      if(d.a==='ast'){this.asteroid(ctx,px(d.g.x),px(d.g.y),d.g.r*sc,d.f,t*0.4+d.i);continue;}
      // Sichtbefund: nah färbte der Sog-Hof die ganze Röhre, darum gedämpft
      if(d.a==='loch'){ctx.globalAlpha=Math.min(0.6,sc*1.2);this.loch(ctx,px(d.g.x),px(d.g.y),d.g.R*sc,d.g.kern*sc,t);continue;}
      if(d.a==='ziel'){                                // Ziel: großer Bogen über die ganze Röhre
        const x=px(14),w=292*sc;ctx.strokeStyle='#7be0a8';ctx.lineWidth=lw*2;
        ctx.setLineDash([10*sc,8*sc]);ctx.strokeRect(x,x,w,w);ctx.setLineDash([]);
        ctx.fillStyle='#7be0a8';ctx.font='bold '+Math.max(10,40*sc)+'px system-ui';ctx.textAlign='center';
        ctx.fillText('ZIEL',160,x+30*sc+Math.max(10,40*sc)*0.4);continue;}
      const g=d.g,nah=d.z<140,farbe=d.hz?'#ffb347':nah?'#ffd166':'#5aa7ff';
      const x=px(g.x),y=px(g.y),w=g.w*sc,h=g.h*sc;
      ctx.strokeStyle=farbe;ctx.lineWidth=lw*3;ctx.globalAlpha*=0.25;ctx.strokeRect(x,y,w,h);   // Schein
      ctx.globalAlpha=Math.min(1,sc*1.9);ctx.lineWidth=lw;ctx.strokeRect(x,y,w,h);
      const e=Math.min(w,h)*0.18;ctx.lineWidth=lw*1.6;ctx.strokeStyle='#ffffff';   // Eckmarken
      [[x,y,1,1],[x+w,y,-1,1],[x,y+h,1,-1],[x+w,y+h,-1,-1]].forEach(([a,b,dx,dy])=>{
        ctx.beginPath();ctx.moveTo(a+dx*e,b);ctx.lineTo(a,b);ctx.lineTo(a,b+dy*e);ctx.stroke();});
      if(d.hz){ctx.fillStyle='#ffb347';ctx.font='bold '+Math.max(9,22*sc)+'px system-ui';ctx.textAlign='center';   // Halbzeit-Tor (Z12)
        ctx.fillText('½',x+w/2,y-4*sc);}
    }
    ctx.globalAlpha=1;
    if(s.typ==='P'){                                   // Streckenbalken oben: wie weit noch bis zum Ziel, Halbzeit-Marke
      const S=sfStrecke(L),q=Math.min(1,s.s/S.ziel);
      ctx.fillStyle='rgba(255,255,255,.15)';ctx.fillRect(40,6,240,5);
      ctx.fillStyle='#7be0a8';ctx.fillRect(40,6,240*q,5);
      if(S.hz>=0){const hq=S.tore[S.hz].s/S.ziel;ctx.fillStyle=s.cp?'#ffb347':'rgba(255,179,71,.6)';ctx.fillRect(40+240*hq-1.5,3,3,11);}
    }
    this.schiff(ctx,this.dispX,this.dispY);
  },
  // Z9: Missionen von oben · Kamera folgt · Randpfeil zum Ziel · Richtungen bildschirmfest
  drawRaum(ctx,s,L){
    const K=sfKarte(L),k=320/SF_SICHT,c=this.cam||(this.cam={x:this.dispX,y:this.dispY});
    c.x+=(this.dispX-c.x)*0.15;c.y+=(this.dispY-c.y)*0.15;
    const X=wx=>160+(wx-c.x)*k,Y=wy=>160+(wy-c.y)*k,sicht=(x,y,r)=>X(x)>-r*k-20&&X(x)<340+r*k&&Y(y)>-r*k-20&&Y(y)<340+r*k;
    ctx.fillStyle='#070a1a';ctx.fillRect(-20,-20,360,360);
    for(const st of this.stars){                       // zwei Sternebenen mit Parallaxe
      const tief=st.z/930,px=((st.x+160-c.x*k*(0.2+0.4*tief))%320+320)%320,py=((st.y+160-c.y*k*(0.2+0.4*tief))%320+320)%320;
      ctx.globalAlpha=0.3+0.5*tief;ctx.fillStyle='#eef2fa';ctx.fillRect(px,py,tief>0.6?2:1,tief>0.6?2:1);
    }
    ctx.globalAlpha=1;
    ctx.strokeStyle='rgba(90,167,255,.35)';ctx.lineWidth=2;ctx.setLineDash([6,6]);   // Weltrand (weiche Wand)
    ctx.strokeRect(X(0),Y(0),K.W*k,K.H*k);ctx.setLineDash([]);
    const t=performance.now()/1000,f=s.f;
    K.loch.forEach(o=>{if(sicht(o.x,o.y,o.R))this.loch(ctx,X(o.x),Y(o.y),o.R*k,o.kern*k,t);});
    const so=K.station;                                // Station: drehender Ring mit Lichtern
    ctx.strokeStyle='#7be0a8';ctx.lineWidth=3;ctx.beginPath();ctx.arc(X(so.x),Y(so.y),SF_STATION_R*k,0,6.283);ctx.stroke();
    for(let i=0;i<6;i++){const w=t*0.8+i*1.047;ctx.fillStyle=i%2?'#7be0a8':'#ffffff';
      ctx.beginPath();ctx.arc(X(so.x)+Math.cos(w)*SF_STATION_R*k,Y(so.y)+Math.sin(w)*SF_STATION_R*k,2.5,0,6.283);ctx.fill();}
    const bogen=(x,y,r,q,farbe)=>{ctx.strokeStyle=farbe;ctx.lineWidth=4;ctx.beginPath();ctx.arc(x,y,r,-1.571,-1.571+6.283*q);ctx.stroke();};
    if(s.hk===99&&s.halt>0)bogen(X(so.x),Y(so.y),SF_STATION_R*k+6,s.halt/SF_HALTEN,'#7be0a8');
    K.items.forEach((it,i)=>{
      if(s.iz[i]!==0)return;const p=sfItemPos(K,s,i,f);if(!sicht(p.x,p.y,30))return;
      if(it.art==='kiste')this.kiste(ctx,X(p.x),Y(p.y),1);else this.astronaut(ctx,X(p.x),Y(p.y),1,t+i);
      if(s.hk===i&&s.halt>0)bogen(X(p.x),Y(p.y),20,s.halt/(it.art==='kiste'?SF_HALTEN:SF_HALTEN_ASTRO),'#ffd166');
    });
    K.kom.forEach((cm,i)=>{                            // Komet: Kern, Schweif, Eisbrocken; erledigte verblassen
      const fertig=s.kt[i]>=cm.n,p=sfKom(cm,i,s,f);
      if(!fertig)sfEis(cm,i,s,f).forEach(e=>{if(sicht(e.x,e.y,10)){ctx.fillStyle='#bfefff';ctx.beginPath();ctx.arc(X(e.x),Y(e.y),e.r*k+1,0,6.283);ctx.fill();}});
      if(!sicht(p.x,p.y,120))return;
      const v=Math.hypot(p.vx,p.vy)||1,ux=-p.vx/v,uy=-p.vy/v;
      ctx.globalAlpha=fertig?0.3:1;
      const g=ctx.createLinearGradient(X(p.x),Y(p.y),X(p.x+ux*120),Y(p.y+uy*120));
      g.addColorStop(0,'rgba(159,232,255,.8)');g.addColorStop(1,'rgba(159,232,255,0)');
      ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(X(p.x-uy*18),Y(p.y+ux*18));ctx.lineTo(X(p.x+ux*120),Y(p.y+uy*120));ctx.lineTo(X(p.x+uy*18),Y(p.y-ux*18));ctx.closePath();ctx.fill();
      const kg=ctx.createRadialGradient(X(p.x),Y(p.y),1,X(p.x),Y(p.y),20*k);kg.addColorStop(0,'#ffffff');kg.addColorStop(1,'#9fe8ff');
      ctx.fillStyle=kg;ctx.beginPath();ctx.arc(X(p.x),Y(p.y),20*k,0,6.283);ctx.fill();
      if(!fertig){ctx.fillStyle='#ffffff';ctx.font='bold 10px system-ui';ctx.textAlign='center';ctx.fillText((cm.n-s.kt[i])+'×',X(p.x),Y(p.y)-18);}
      ctx.globalAlpha=1;
    });
    K.ast.forEach((a,i)=>{const p=sfRaumAst(K,a,f);if(sicht(p.x,p.y,p.r))this.asteroid(ctx,X(p.x),Y(p.y),p.r*k,a.form,t*0.5+i);});
    const sx=X(this.dispX),sy=Y(this.dispY);
    s.hl.forEach((i,n)=>{                              // Ladung am Seil, hängt etwas nach (bis 2 Kisten, bis 3 Astronauten)
      const hx=sx-this.kraftX()*6+(n-(s.hl.length-1)/2)*14,hy=sy+24+n%2*6;
      ctx.strokeStyle='#c9b48a';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(sx,sy+6);ctx.lineTo(hx,hy-8);ctx.stroke();
      if(K.items[i].art==='kiste')this.kiste(ctx,hx,hy,0.75);else this.astronaut(ctx,hx,hy,0.75,t+i);
    });
    if(f<s.unv&&Math.floor(t*10)%2)ctx.globalAlpha=0.45;   // nach einem Treffer kurz blinken
    this.schiff(ctx,sx,sy);ctx.globalAlpha=1;
    const z=sfZiel(s,L,0);                             // Randpfeil bzw. Puls am Ziel
    if(z){const zx=X(z.x),zy=Y(z.y),farbe=z.art==='station'?'#7be0a8':z.art==='komet'?'#9fe8ff':'#ffd166';
      if(zx<14||zx>306||zy<14||zy>306){
        const w=Math.atan2(zy-160,zx-160),r=Math.min(146/Math.abs(Math.cos(w)||1e-6),146/Math.abs(Math.sin(w)||1e-6));
        const ax=160+Math.cos(w)*r,ay=160+Math.sin(w)*r;
        ctx.save();ctx.translate(ax,ay);ctx.rotate(w);ctx.fillStyle=farbe;
        ctx.globalAlpha=0.75+0.25*Math.sin(t*6);
        ctx.beginPath();ctx.moveTo(10,0);ctx.lineTo(-8,-9);ctx.lineTo(-4,0);ctx.lineTo(-8,9);ctx.closePath();ctx.fill();ctx.restore();
      }else{ctx.strokeStyle=farbe;ctx.globalAlpha=0.5+0.4*Math.sin(t*5);ctx.lineWidth=2;
        ctx.beginPath();ctx.arc(zx,zy,26+3*Math.sin(t*5),0,6.283);ctx.stroke();ctx.globalAlpha=1;}
    }
  },
  kraftX(){const f=isHost?this.force():sfKraft([[this.roleOf(myJid),this.myIn]]);return f.dx;},
  kiste(ctx,x,y,g){                                     // Platzhalter aus Code (Phase 4: Blender-Bildfolge)
    const a=13*g;ctx.fillStyle='#b8834a';ctx.fillRect(x-a,y-a,2*a,2*a);
    ctx.strokeStyle='#6e4a25';ctx.lineWidth=2;ctx.strokeRect(x-a,y-a,2*a,2*a);
    ctx.beginPath();ctx.moveTo(x-a,y-a);ctx.lineTo(x+a,y+a);ctx.moveTo(x+a,y-a);ctx.lineTo(x-a,y+a);ctx.stroke();
  },
  astronaut(ctx,x,y,g,t){                               // Platzhalter aus Code: Anzug, Helm, winkender Arm (Phase 4: Blender)
    ctx.save();ctx.translate(x,y);ctx.scale(g,g);ctx.rotate(Math.sin(t*0.7)*0.3);
    ctx.fillStyle='#f2f2f2';ctx.strokeStyle='#8a95a8';ctx.lineWidth=1.5;
    ctx.beginPath();ctx.roundRect?ctx.roundRect(-7,-2,14,16,4):ctx.rect(-7,-2,14,16);ctx.fill();ctx.stroke();
    ctx.beginPath();ctx.arc(0,-8,8,0,6.283);ctx.fill();ctx.stroke();
    ctx.fillStyle='#5aa7ff';ctx.beginPath();ctx.arc(1.5,-8.5,4.5,0,6.283);ctx.fill();
    ctx.strokeStyle='#f2f2f2';ctx.lineWidth=3;ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(7,1);ctx.lineTo(13,-6+Math.sin(t*5)*3);ctx.stroke();
    ctx.restore();
  },
  schiff(ctx,x,y){                                      // v16.2: gezeichnetes Schiff (von hinten)
    const t=performance.now()/70,fl=8+3*Math.sin(t)+Math.random()*2;
    ctx.save();ctx.translate(x,y);
    const fg=ctx.createLinearGradient(0,6,0,6+fl);fg.addColorStop(0,'#ffd166');fg.addColorStop(1,'rgba(255,90,40,0)');
    ctx.fillStyle=fg;
    [-7,7].forEach(dx=>{ctx.beginPath();ctx.moveTo(dx-3,6);ctx.lineTo(dx+3,6);ctx.lineTo(dx,6+fl);ctx.closePath();ctx.fill();});
    if(Bild.zeichne(ctx,'st_schiff',0,-5,38,38,-Math.PI/2,'#5aa7ff')){ctx.restore();return;}
    Saft.leucht(ctx,'#5aa7ff',12,()=>{
      ctx.fillStyle='#cfe0ff';ctx.beginPath();
      ctx.moveTo(0,-13);ctx.lineTo(15,7);ctx.lineTo(5,4);ctx.lineTo(0,8);ctx.lineTo(-5,4);ctx.lineTo(-15,7);ctx.closePath();ctx.fill();});
    ctx.fillStyle='#5aa7ff';ctx.beginPath();ctx.moveTo(0,-7);ctx.lineTo(3.5,1);ctx.lineTo(-3.5,1);ctx.closePath();ctx.fill();
    ctx.restore();
  },
  onLeave(jid){delete this.inputs[jid];
    // v13.4 (Codex 2.7): Rollen hängen an der Spielerzahl — nach einem Austritt
    // passen Label/Halteknöpfe nicht mehr zur Auswertung. Host setzt die Runde
    // neu auf (gen++), die Joiner ziehen über die gen-Adoption nach.
    if(!this.ended&&isHost){toast('Rollen neu verteilt — kurz neu bereit machen!');this.init();return;}
    this.checkReady();},
  destroy(){if(this.raf)cancelAnimationFrame(this.raf);this.raf=0;
    $('stern-ready').style.display='none';$('stern-ctl').innerHTML='';}
};
$('stern-ready').onclick=()=>gStern.ready();
// v16.61: Buchstaben klein, damit W A S D auch mit Feststelltaste lenken
const sfSym=(n,g)=>typeof Sym!=='undefined'?Sym.html(n,g):'';   // v16.62: Werft-Symbol als SVG-Text (ohne symbole.js leer)
// v16.62: Halte-Knöpfe mit Werft-Pfeil (pfeil-*), Rest als Text („HALTEN“); ohne symbole.js das Zeichen
const SF_PFEIL={'◀':['pfeil-links','links'],'▶':['pfeil-rechts','rechts'],'▲':['pfeil-hoch','hoch'],'▼':['pfeil-runter','runter']};
function sfPfeil(b,lbl){const p=SF_PFEIL[lbl[0]],rest=lbl.slice(1).trim();
  if(p&&typeof Sym!=='undefined'&&Sym.dom()&&Sym.da(p[0])){Sym.setze(b,p[0],rest);b.setAttribute('aria-label',p[1]+(rest?' '+rest.toLowerCase():''));}
  else b.textContent=lbl;}
const sfTaste=e=>{const k=String(e.key||'');return k.length===1?k.toLowerCase():k;};
addEventListener('keydown',e=>{if(gameId==='stern'){gStern.keys[sfTaste(e)]=true;
  if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))e.preventDefault();}});
addEventListener('keyup',e=>{if(gameId==='stern')gStern.keys[sfTaste(e)]=false;});

registerGame('stern',gStern);
// ── Bot (v16.36 aus solo.js hierher verlegt) · v16.38 Pilot C: schätzt mit Fehler, lässt los ──
function botStern(t){
  const m=botMerk,g=gStern;
  if(!g.st||g.ended)return;
  if(m.sternGen!==g.gen){                              // neue Runde: kurz „gucken", dann bereit
    m.sternGen=g.gen;m.sternRdyAt=t+botRnd(400,1000);m.sternRdy=false;
    m.sternV=0;m.sternDecT=0;m.sternBis=0;
    return;
  }
  if(!m.sternRdy){
    if(t<m.sternRdyAt)return;
    m.sternRdy=true;
    botUp({id:'stern',rdy:g.gen,gen:g.gen});
    return;
  }
  if(!g.flying)return;
  if(m.sternV&&t>=m.sternBis){m.sternV=0;botRt({t:'si',v:0});}   // Loslass-Regel: Ziel erreicht → loslassen
  if(t-m.sternDecT<botP().sternMs)return;   // Reaktionszeit der Stufe
  m.sternDecT=t;
  const fe=SF_FEHL_KADER[soloStufe]||SF_FEHL.mittel;
  const e=sfEntscheid(g.st,g.lv||SF_ENDLOS,g.roleOf('bot'),fe[0],fe[1],Math.random,fe[2]);
  m.sternBis=t+e.frames*16.67;
  if(e.v!==m.sternV){m.sternV=e.v;botRt({t:'si',v:e.v});}      // inputs.bot persistiert — nur Wechsel senden
}
