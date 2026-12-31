/* ═ panzer.js · Teil 1 von 3 aus panzer.js (Z109): Reiner Kern: Arena, Panzer, Geschosse
   Nur verschoben, nicht geändert; Reihenfolge in build.py JS_ORDER. */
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
// Ein Tipp kurz vor dem Ende der Abkühlzeit gilt noch: Der Wunsch wartet so viele Bilder (Messung 22.12.: wer alle 350 ms tippt, verlor 45 % der Tipps)
const PZ_VORMERK=14,PZ_COOL_START=30;                 // zu Rundenbeginn lädt jedes Rohr erst; der erste Tipp nach „LOS!“ wartet darauf
// Pausen in ms: PZ_NACH nach dem letzten Treffer · PZ_BANNER zeigt den Stand · PZ_BEREIT zeigt die neue Aufstellung (ab Runde 2, vorher 2800 ms Countdown)
const PZ_NACH=800,PZ_BANNER=1200,PZ_BANNER_ALT=1300,PZ_BEREIT=1000;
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
  kuno2: {name:'Kuno',  emoji:'🐢',farbe:'#7bd389',reakt:560,fehl:0.20,diszi:0.8, bande:0,  aus:0.2, tempo:0.8},   // im Feldzug (L6): etwas gemütlicher als in der Arena
  flinka:{name:'Flinka',emoji:'🦊',farbe:'#ff8c42',reakt:200,fehl:0.20,diszi:0.5, bande:0.2,aus:0.6, tempo:1.10},
  robo:  {name:'Robo',  emoji:'🤖',farbe:'#9fb3c8',reakt:220,fehl:0.07,diszi:0.85,bande:1,  aus:0.6, tempo:1.00},
  omega: {name:'Omega', emoji:'👑',farbe:'#b388ff',reakt:150,fehl:0.05,diszi:1,   bande:1,  aus:0.8, tempo:1.00},
  drohne:{name:'Drohne',emoji:'🛸',farbe:'#8fa3b8',reakt:700,fehl:0.40,diszi:0,   bande:0,  aus:0,   tempo:0.60,cool:150},
  // Geschützturm (Kapitel II): steht fest, dreht langsam (dreh, rad je Bild), schießt nur mit freier Sicht bis weit
  turm:  {name:'Turm',emoji:'🗼',farbe:'#e2885a',reakt:500,fehl:0.27,diszi:1,   bande:0,  aus:0,   tempo:0,cool:110,steht:true,dreh:0.025,weit:420},
  schwach:{name:'schwach',reakt:500,fehl:0.25,diszi:0.3, bande:0.3,aus:0.1,tempo:1},
  mittel: {name:'mittel', reakt:300,fehl:0.15,diszi:0.6, bande:0.6,aus:0.3,tempo:1},
  stark:  {name:'stark',  reakt:200,fehl:0.08,diszi:0.85,bande:1,  aus:0.5,tempo:1},
};
// Kapitel II (Zero 22.12.: „Feldzug weiterbauen“): Holzkisten halten PZ_KISTE_S Treffer und schlucken die Kugel, danach ist der Weg frei
const PZ_KISTE=24,PZ_KISTE_S=2;
const PZ_KADER_PROFIL={1:'pieps',2:'kuno',3:'flinka',4:'robo',5:'omega'};   // Solo-Gegner in Arenen (soloStufe)

// gegner[].mit = Schilde mehr je weiteres Kind (Koop, Z18) · Zielscheiben: die ersten sc0 für ein Kind, je weiteres Kind 3 mehr (Koop, Entwurf §4)
const PZ_SC_MEHR=[[60,120],[200,110],[280,110],[400,60],[440,240],[160,250],[330,40],[150,300],[420,300]];
/* Level (Reihenfolge = Kampagne). sterne: zeit (s) und schuss für ★★/★★★ der Scheiben-Level.
   ziel = Zielwerte der Balancing-Suite (Anteil geschafft je Sim-Profil, Dauer-Median in s). */
const PZ_AB=16101;                                     // ab dieser Fassung kennt ein Gerät Kapitel II
const PZ_LEVEL=[
  {id:'L1',name:'Erste Fahrt',text:'Triff alle Scheiben',kapitel:'I: Übungshalle mit Kommandant Pieps',art:'scheiben',
   sc:[[160,40],[320,100],[420,160],[240,210],[80,200],[300,290],[440,100],[70,280]].concat(PZ_SC_MEHR),sc0:8,
   sterne:{zeit:60,schuss:14},ziel:{geschafft:{schwach:0.95},dauer:[30,90]}},
  {id:'L2',name:'Um die Ecke',text:'Triff alle Scheiben',kapitel:'I: Übungshalle mit Kommandant Pieps',art:'scheiben',
   sc:[[240,18],[240,302],[122,165],[358,155],[300,190],[180,190],[460,300]].concat(PZ_SC_MEHR),sc0:7,
   sterne:{zeit:75,schuss:15},ziel:{geschafft:{schwach:0.90},dauer:[40,105]}},
  {id:'L3',weiter:'L4',name:'Pieps’ Panzer',text:'Duell gegen Pieps',kapitel:'I: Übungshalle mit Kommandant Pieps',art:'duell',
   gegner:[{profil:'pieps',s:3,mit:1,start:[PZ_W-40,PZ_H-40,3.75]}],sterne:{verl:1},
   ziel:{geschafft:{schwach:0.85,stark:0.99},dauer:[45,120]}},
  {id:'A1',name:'Halle',text:'Gegeneinander',kapitel:'I: Übungshalle mit Kommandant Pieps',art:'arena',frei:true,bl:PZ_HALLE,ziel:{dauer:[30,90]}},
  /* Kapitel II. Steht hinter A1, weil die Position als lv über die Leitung geht und ältere Geräte 0–3 so kennen; ab sperrt es für sie.
     stahl = die festen Hindernisse sind Container (Abprall wie bisher) · kisten = obere linke Ecken der Holzkisten */
  {id:'L4',name:'Kisten knacken',text:'Schieß die Kisten weg',kapitel:'II: Kistenlager mit Kommandant Kuno',art:'scheiben',nach:'L3',ab:PZ_AB,stahl:true,starts:[[40,40,0.6],[40,PZ_H-40,-0.6],[110,100,0],[110,220,0]],
   bl:[[390,48,90,14],[390,110,90,14],[390,196,90,14],[390,258,90,14],[202,0,14,70],[264,0,14,70],[202,250,14,70],[264,250,14,70]],
   kisten:[[390,62],[390,86],[390,210],[390,234],[216,46],[240,46],[216,250],[240,250],[216,148],[240,148]],
   sc:[[455,86],[455,234],[240,20],[240,300],[120,60],[120,260],[330,160],[330,40],[330,280],[60,160],[150,160],[440,160],[180,110]],sc0:4,
   sterne:{zeit:90,schuss:19},ziel:{geschafft:{schwach:0.85},dauer:[30,120]}},
  {id:'L5',name:'Wachtürme',text:'Zwei Türme schießen auf dich',kapitel:'II: Kistenlager mit Kommandant Kuno',art:'leben',nach:'L4',ab:PZ_AB,stahl:true,
   bl:[[228,0,24,70],[228,250,24,70]],kisten:[[140,70],[140,94],[140,202],[140,226],[290,136],[290,160],[228,136],[228,160]],
   gegner:[{profil:'turm',s:3,mit:2,start:[425,85,Math.PI]},{profil:'turm',s:3,mit:2,start:[425,235,Math.PI]}],sterne:{verl2:1,verl:0,schuss:13},
   ziel:{geschafft:{schwach:0.75},dauer:[15,120]}},
  {id:'L6',name:'Kuno im Lager',text:'Duell gegen Kuno',kapitel:'II: Kistenlager mit Kommandant Kuno',art:'duell',nach:'L5',ab:PZ_AB,stahl:true,
   bl:[[216,40,48,22],[216,258,48,22]],kisten:[[130,84],[130,108],[326,188],[326,212],[204,148],[228,148],[252,148],[130,220]],
   gegner:[{profil:'kuno2',s:3,mit:2,start:[PZ_W-40,PZ_H-40,3.75]}],sterne:{verl:0},
   ziel:{geschafft:{schwach:0.6,mittel:0.9},dauer:[45,180]}},
  {id:'A2',name:'Kistenlager',text:'Gegeneinander',kapitel:'II: Kistenlager mit Kommandant Kuno',art:'arena',nach:'L6',ab:PZ_AB,stahl:true,
   bl:[[216,60,48,22],[216,238,48,22]],kisten:[[130,60],[130,84],[326,60],[326,84],[130,212],[130,236],[326,212],[326,236],[180,148],[276,148],[228,124],[228,172]],ziel:{dauer:[30,120]}},
];
const PZ_ARENA_STANDARD=PZ_LEVEL.find(L=>L.id==='A1');

function pzImBlock(x,y,r,bl){
  if(x<r||x>PZ_W-r||y<r||y>PZ_H-r)return true;
  return (bl||PZ_BLOECKE).some(([bx,by,bw,bh])=>x>bx-r&&x<bx+bw+r&&y>by-r&&y<by+bh+r);
}
const pzPanzer=(x,y,a,s)=>({x,y,a,tw:a,s,lebt:true,cool:PZ_COOL_START,f:0,treff:0,schuss:0,zs:0,zp:null});   // tw = Turmwinkel (Welt) · zs/zp = vorgemerkter Schuss
const pzFreund=(st,a,b)=>!!(st.team&&st.team[a]&&st.team[a]===st.team[b]);
const pzKugeln=(st,j)=>{let n=0;for(const k of st.k)if(k.von===j)n++;return n;};   // eigene Kugeln in der Luft (höchstens 2)
// Hindernisse = feste Blöcke und die Kisten, die noch stehen. Neue Liste bei jeder Änderung: Die KI merkt sich ihr Wegenetz je Liste
function pzKistenBau(st){st.bl=st.ki?st.fest.concat(st.ki.filter(q=>q.s>0).map(q=>q.r)):st.fest;}
const pzKisteBei=(st,x,y)=>st.ki?st.ki.findIndex(q=>q.s>0&&x>q.r[0]-PZ_KR&&x<q.r[0]+PZ_KISTE+PZ_KR&&y>q.r[1]-PZ_KR&&y<q.r[1]+PZ_KISTE+PZ_KR):-1;
// Kugel an Kiste i: true = Kiste hat sie geschluckt
function pzKisteTreffer(st,x,y,von,ev){const i=pzKisteBei(st,x,y);if(i<0)return false;const q=st.ki[i];q.s--;if(q.s<=0)pzKistenBau(st);ev.push(['kiste',i,q.s,Math.round(x),Math.round(y),von]);return true;}
// ids = Spieler in Platz-Reihenfolge; L = Level (ohne: Arena wie früher)
function pzNeu(ids,L){
  L=L||PZ_ARENA_STANDARD;
  const st={p:{},k:[],n:0,t:0,bl:L.bl||PZ_BLOECKE,art:L.art||'arena',sturm:false,sc:null,team:null,fest:L.bl||PZ_BLOECKE,stahl:!!L.stahl,ki:L.kisten?L.kisten.map(([x,y])=>({r:[x,y,PZ_KISTE,PZ_KISTE],s:PZ_KISTE_S})):null};
  pzKistenBau(st);
  if(st.art==='arena'){
    ids.forEach((j,i)=>{const [x,y,a]=PZ_STARTS[i%4];st.p[j]=pzPanzer(x,y,a,PZ_SCHILD);});
    return st;
  }
  const kinder=ids.filter(j=>j!=='bot'),n=Math.max(1,kinder.length);st.team={};
  kinder.forEach((j,i)=>{const [x,y,a]=(L.starts||PZ_FELD_STARTS)[i%4];st.p[j]=pzPanzer(x,y,a,PZ_SCHILD);st.team[j]='s';});
  if(L.sc)st.sc=L.sc.slice(0,Math.min(L.sc.length,L.sc0+3*(n-1))).map(([x,y])=>({x,y,weg:false}));
  const gegner=(L.gegner||[]).concat(st.art==='duell'&&n>=3?[{profil:'drohne',s:1,start:PZ_DROHNE_START}]:[]);
  gegner.forEach((g,i)=>{const P=PZ_PROFIL[g.profil],[x,y,a]=g.start,id='k'+(i+1);
    const p=st.p[id]=pzPanzer(x,y,a,(g.s||PZ_SCHILD)+Math.round((g.mit||0)*(n-1)));
    p.profil=g.profil;p.v=P.tempo;p.cd=P.cool||PZ_COOL;p.steht=!!P.steht;p.td=P.dreh||PZ_TURM_DREH;st.team[id]='k';});
  return st;
}
/* Ein Schritt. ein = {jid:{z,r,w,f}}: z = Fahrziel [x,y] (Finger) · r = Fahrrichtung [dx,dy] (Tasten, Länge 1;
   der Host bildet daraus das Fahrziel, weil der Gast seine Position nur verzögert kennt) · w = Zielpunkt des Turms [x,y]
   (Maus, zweiter Finger, KI; null = Turm folgt der Wanne) · f = Schusszähler.
   st.gekoppelt = Gegenfall G1: Turm fest an der Wanne (Stand bis v16.44). */
function pzSchritt(st,ein,dt){
  const ev=[];let bl=st.bl||PZ_BLOECKE;st.n++;st.t=(st.t||0)+dt;
  if(st.art&&st.art!=='scheiben'&&st.art!=='leben'&&!st.sturm&&st.t>=PZ_STURM){st.sturm=true;ev.push(['sturm']);}
  for(const j in st.p){const p=st.p[j];if(!p.lebt)continue;
    const e=ein[j]||{},v=PZ_V*(p.v||1),fz=p.steht?null:e.r?[p.x+e.r[0]*60,p.y+e.r[1]*60]:e.z;
    if(fz){const dx=fz[0]-p.x,dy=fz[1]-p.y,d=Math.hypot(dx,dy);
      if(d>6){let soll=Math.atan2(dy,dx),diff=Math.atan2(Math.sin(soll-p.a),Math.cos(soll-p.a));
        p.a+=Math.max(-PZ_DREH*dt,Math.min(PZ_DREH*dt,diff));
        if(Math.abs(diff)<1.2&&d>PZ_R){const nx=p.x+Math.cos(p.a)*v*dt,ny=p.y+Math.sin(p.a)*v*dt;
          if(!pzImBlock(nx,p.y,PZ_R,bl))p.x=nx;if(!pzImBlock(p.x,ny,PZ_R,bl))p.y=ny;}}}
    // Turm: zum vorgemerkten Schussziel, sonst zum Zielpunkt, sonst mit der Wanne
    if(p.tw==null)p.tw=p.a;
    const zp=p.zs>0&&p.zp?p.zp:e.w,twSoll=zp?Math.atan2(zp[1]-p.y,zp[0]-p.x):p.steht?p.tw:p.a;
    if(st.gekoppelt)p.tw=p.a;
    else{const dw=pzWinkelDiff(twSoll,p.tw);const td=p.td||PZ_TURM_DREH;p.tw+=Math.max(-td*dt,Math.min(td*dt,dw));}
    if(p.cool>0)p.cool-=dt;
    // Schusswunsch: wartet höchstens PZ_VORMERK Bilder auf das Nachladen, dann vorgemerkt, bis der Turm am Ziel steht
    if(e.f!=null&&e.f>p.f){p.f=e.f;
      // Schussziel: zw (beim Auslösen festgehalten, reist mit dem Zähler) vor w (aktueller Zielpunkt; KI, alte Gäste)
      const sz=e.zw!==undefined?e.zw:e.w;
      p.wz=!st.gekoppelt&&sz?[sz[0],sz[1]]:null;p.wf=p.schuss?PZ_VORMERK:PZ_COOL_START+1;}
    if(p.wf>0){
      if(p.cool<=0&&!(p.zs>0)&&pzKugeln(st,j)<2){p.zs=PZ_ZIELZEIT;p.zp=p.wz;p.wf=0;}
      else p.wf-=dt;}
    if(p.zs>0){p.zs-=dt;
      const steht=!p.zp||Math.abs(pzWinkelDiff(Math.atan2(p.zp[1]-p.y,p.zp[0]-p.x),p.tw))<=PZ_TURM_GENAU;
      if(steht||p.zs<=0){p.zs=0;p.zp=null;
        const cd=p.cd||PZ_COOL;p.cool=st.sturm?Math.round(cd*PZ_STURM_COOL/PZ_COOL):cd;p.schuss=(p.schuss||0)+1;
        const kx=p.x+Math.cos(p.tw)*(PZ_R+5),ky=p.y+Math.sin(p.tw)*(PZ_R+5);
        // Ausbau 15.12.: Rohr steckt im Block (Panzer steht dicht davor) → Kugel zerplatzt sofort. Vorher entstand sie IM Block
        // und traf dahinter (gefunden über den Gegenfall der Kampagnen-Suite: Scheibe im Block wurde getroffen).
        if(pzImBlock(kx,ky,PZ_KR,bl)){ev.push(['schuss',j]);if(pzKisteTreffer(st,kx,ky,j,ev))bl=st.bl;else ev.push(['puff',kx,ky]);}
        else{st.k.push({x:kx,y:ky,vx:Math.cos(p.tw)*PZ_KV,vy:Math.sin(p.tw)*PZ_KV,ab:st.sturm?PZ_STURM_AB:1,von:j,alt:0,seit:0});
          ev.push(['schuss',j]);}}}
  }
  const bleiben=[];
  for(const k of st.k){
    let nx=k.x+k.vx*dt,ny=k.y+k.vy*dt,weg=false;k.alt+=dt;k.seit+=dt;
    if(pzImBlock(nx,ny,PZ_KR,bl)){
      const hx=pzImBlock(nx,k.y,PZ_KR,bl),hy=pzImBlock(k.x,ny,PZ_KR,bl);
      if(st.ki&&pzKisteTreffer(st,nx,ny,k.von,ev)){weg=true;bl=st.bl;}
      else if(k.ab>0){k.ab--;if(hx||!hy)k.vx=-k.vx;if(hy||!hx)k.vy=-k.vy;nx=k.x;ny=k.y;k.seit=0;ev.push(['abprall',k.x,k.y]);}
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
        ev.push(['treffer',j,p.x,p.y,k.von]);           // [4] Schütze (ab v16.99, ältere Geräte lesen ihn nicht)
        if(p.s<=0){p.lebt=false;ev.push(['raus',j,p.x,p.y,k.von]);}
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
/* Flugbahn für die Vorschau des eigenen Rohrs: dieselben Schritte wie die Kugel in pzSchritt, bis zur ersten Wand (Knick)
   und danach noch nach Bilder. Schreibt nach aus = {n:Punkte, xy:[x0,y0,x1,y1,…]} (0 Mündung, 1 Knick, 2 Ende), n = 0: Rohr steckt im Block. */
function pzBahn(bl,x,y,tw,nach,aus,st){                  // st: An Holzkisten endet die Bahn, dort prallt nichts ab
  const xy=aus.xy;let vx=Math.cos(tw)*PZ_KV,vy=Math.sin(tw)*PZ_KV,kx=x+Math.cos(tw)*(PZ_R+5),ky=y+Math.sin(tw)*(PZ_R+5),knick=false,rest=200;
  aus.n=0;if(pzImBlock(kx,ky,PZ_KR,bl))return aus;
  xy[0]=kx;xy[1]=ky;aus.n=1;
  while(rest-->0){const nx=kx+vx,ny=ky+vy;
    if(pzImBlock(nx,ny,PZ_KR,bl)){if(knick||st&&pzKisteBei(st,nx,ny)>=0)break;
      const hx=pzImBlock(nx,ky,PZ_KR,bl),hy=pzImBlock(kx,ny,PZ_KR,bl);if(hx||!hy)vx=-vx;if(hy||!hx)vy=-vy;
      knick=true;rest=nach;xy[2]=kx;xy[3]=ky;aus.n=2;continue;}
    kx=nx;ky=ny;}
  xy[aus.n*2]=kx;xy[aus.n*2+1]=ky;aus.n++;return aus;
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
const pzZielRunden=L=>L&&(L.art==='scheiben'||L.art==='leben')?1:PZ_ZIEL;
// Sterne (Entwurf §2): Scheiben ★ alle · ★★ Zeit · ★★★ Zeit und Schüsse; Kampf ★ Sieg · ★★ 3:0 · ★★★ 3:0 und ≤ 2 Schilde je Kind verloren
function pzSterne(L,bil,seite,n){
  n=Math.max(1,n||1);
  if((bil.siege[seite]||0)<pzZielRunden(L))return 0;
  if(L.art==='scheiben'){const S=L.sterne;
    if(bil.zeit>S.zeit)return 1;
    return (bil.schuss[seite]||0)<=S.schuss+3*(n-1)?3:2;}
  if(L.art==='leben'){const v=bil.verl[seite]||0;return v<=L.sterne.verl*n&&(bil.schuss[seite]||0)<=L.sterne.schuss+6*(n-1)?3:v<=L.sterne.verl2*n?2:1;}   // ein Leben: Es zählen die verlorenen Schilde, für den dritten Stern auch die Schüsse
  let verloren=0;for(const w in bil.siege)if(w!==seite)verloren+=bil.siege[w];
  if(verloren>0)return 1;
  return (bil.verl[seite]||0)<=((L.sterne&&L.sterne.verl!=null)?L.sterne.verl:2)*n?3:2;
}

