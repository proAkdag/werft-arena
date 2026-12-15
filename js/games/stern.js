/* ════════════════ SPIEL 6 · STERNENFLUG (2–4 · Koop) ════════
   RICHTUNGS-ROLLEN (User-Spec): 2 Sp. → einer ↔, einer ↕ · 3 Sp. → Kapitän ↔ + je ▲/▼ ·
   4 Sp. → jeder GENAU EINE Richtung. Steuerung = Druck (−1/0/+1), Host summiert Kräfte.
   Bereit-Schritt vor jedem Flug — Countdown erst, wenn ALLE bestätigt haben.
   v16.38 KAMPAGNE (Gewerk `stern`, Entwurf `_arbeit/stern/ENTWURF.md`, Zero Z6/Z9–Z12):
   Level stehen in SF_LEVEL (Daten), die Logik ist rein (sfNeu/sfSchritt, Host rechnet damit,
   die Balancing-Suite `_tests/stern_kampagne_test.js` auch). Drei Arten:
   P = Parcours in der Röhre (gebaute Strecke, Ziel, Goldringe) · M = Mission im offenen Raum,
   von oben gesehen (Z9), ohne Gleiten (Z10) · E = der frühere Endlosflug, Tempo gedeckelt (Z11).
   Richtungen bleiben bildschirmfest: ▲ heißt immer „nach oben auf dem Bildschirm“. */

// ── Kennwerte ──
const SF_TOR_Z=26, SF_TOL=6;                 // Tor zählt bei z ≤ 26, Rand ±6 (wie seit v1.4)
const SF_V_ROEHRE=4.4, SF_V_RAUM=2.6;        // Schiff je Frame und Achse (Röhre wie bisher, Raum ruhiger, Entwurf §2)
const SF_SICHT=480;                          // Missionen: sichtbare Welt 480 × 480 auf der 320er-Leinwand (Entwurf §3)
const SF_HALTEN=48;                          // 0,8 s schweben = Kiste anhängen bzw. abliefern
const SF_KISTE_R=30, SF_STATION_R=50;

/* LEVEL · Reihenfolge = Kampagne. Sterne (Entwurf §2): P 1 Ziel · 2 ≥ R2 Ringe · 3 ≤ 1 Treffer ·
   M 1 erfüllt · 2 Zeit ≤ T2 · 3 Zeit ≤ T3 und ≤ 1 Treffer · E 1/2/3 ab 10/20/30 Toren.
   ziel = Balancing-Zielwerte (Entwurf §5), geprüft von der Suite: Erfolg je Bot-Stufe in %,
   Dauer-Median des starken Bots in s, 3-★-Quote stark (min) und schwach (max). */
const SF_LEVEL=[
  // Nachgestimmt 15.12. per Suite (Entwurf L1: Tor 120/Sprung 100/Abstand 2,2/24 Tore/5 Schilde → schwach 72 %)
  {name:'🛸 Erster Flug',kapitel:'Startbahn',typ:'P',seed:101,tempo:2.0,tore:22,abstand:2.4,tor:130,sprung:80,ringe:10,schilde:6,R2:6,
   ziel:{schwach:[90,100],mittel:[97,100],stark:[99,100],dauer:[50,90],dreiStark:60,dreiSchwach:40}},
  // Entwurf L2: Tor 110/Abstand 2,0/30 Tore/Kurve 1,1 rad → schwach 30 %
  {name:'🛸 Kurvenflug',kapitel:'Startbahn',typ:'P',seed:202,tempo:2.2,tore:24,abstand:2.6,tor:130,kurve:[0.5,0.4],ringe:14,schilde:6,R2:9,
   ziel:{schwach:[85,100],mittel:[95,100],stark:[99,100],dauer:[55,95],dreiStark:50,dreiSchwach:35}},
  // Entwurf L4: 4 Kisten, Welt 1600 × 1200 → starker Bot 26 s (Ziel 45–90 s). T2/T3 = Median mittel/stark × 1,1
  {name:'🧭 Erste Lieferung',kapitel:'Frachtroute',typ:'M',seed:404,welt:[1800,1400],weg:[520,720],kisten:6,schilde:3,T2:70,T3:50,
   ziel:{schwach:[85,100],mittel:[95,100],stark:[99,100],dauer:[45,90],dreiStark:50,dreiSchwach:30}},
  // Der Endlosflug bleibt das Spiel bis v16.37 (Z11): Zielwerte aus der Messung, nicht die Daten verbogen
  {name:'♾ Endlosflug',kapitel:'Bonus',typ:'E',endlos:true,schilde:3,tempoMax:4.0,
   ziel:{schwach:[0,10],mittel:[30,70],stark:[90,100],dauer:[10,60],dreiStark:1,dreiSchwach:2}},
];
const SF_ENDLOS=SF_LEVEL.find(L=>L.endlos);

// ── Zufall mit Saat (Strecken und Karten sind auf allen Geräten gleich) ──
function sfSeed(text){let h=2166136261;for(let i=0;i<text.length;i++){h^=text.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function sfRnd(seed){let a=seed>>>0;return ()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}

/* Parcours-Strecke aus den Leveldaten: Tore an festen Streckenpunkten s (Einheiten),
   Goldringe zwischen zwei Toren, Ziel nach dem letzten Tor. Torflug = Tempo × 3 je Frame. */
const sfStreckenSpeicher={};
function sfStrecke(L){
  const key=JSON.stringify([L.seed,L.tore,L.tor,L.abstand,L.tempo,L.ringe,L.kurve,L.sprung]);
  if(sfStreckenSpeicher[key])return sfStreckenSpeicher[key];
  const rnd=sfRnd(L.seed),aE=L.abstand*L.tempo*180,lo=16+L.tor/2,hi=304-L.tor/2,half=(hi-lo)/2;
  const p1=rnd()*6.28,p2=rnd()*6.28,tore=[];let cx=160,cy=160;
  for(let k=0;k<L.tore;k++){
    if(L.kurve){cx=160+half*Math.sin(k*L.kurve[0]+p1);cy=160+half*Math.sin(k*L.kurve[1]+p2);}   // kurve = Drehung je Tor (rad) auf x und y
    else if(k>0){cx=Math.max(lo,Math.min(hi,cx+(rnd()*2-1)*L.sprung));cy=Math.max(lo,Math.min(hi,cy+(rnd()*2-1)*L.sprung));}
    tore.push({x:cx-L.tor/2,y:cy-L.tor/2,w:L.tor,h:L.tor,s:(k+1)*aE});
  }
  const ringe=[];
  for(let i=0;i<L.ringe;i++){
    const j=Math.min(L.tore-2,Math.floor((i+0.5)*(L.tore-1)/L.ringe)),a=tore[j],b=tore[j+1];
    ringe.push({x:(a.x+b.x+L.tor)/2,y:(a.y+b.y+L.tor)/2,r:22,s:(a.s+b.s)/2});
  }
  return sfStreckenSpeicher[key]={tore,ringe,ziel:(L.tore+1)*aE};
}
/* Missionskarte: Station in der Mitte, Kisten im Kreis drumherum (Saat aus den Daten). */
const sfKartenSpeicher={};
function sfKarte(L){
  const key=JSON.stringify([L.seed,L.welt,L.kisten,L.weg]);
  if(sfKartenSpeicher[key])return sfKartenSpeicher[key];
  const rnd=sfRnd(L.seed),[W,H]=L.welt,st={x:W/2,y:H/2},kisten=[],[d0,d1]=L.weg||[380,560];
  for(let i=0;i<L.kisten;i++){
    const w=(i/L.kisten)*6.283+rnd()*0.6,d=d0+rnd()*(d1-d0);
    kisten.push({x:Math.max(60,Math.min(W-60,st.x+Math.cos(w)*d)),y:Math.max(60,Math.min(H-60,st.y+Math.sin(w)*d*0.8))});
  }
  return sfKartenSpeicher[key]={W,H,station:st,kisten};
}

// ── Reiner Kern ──
function sfNeu(L,rnd){
  const b={sx:160,sy:160,f:0,treffer:0,shields:L.schilde,ende:0,tore:0};
  if(L.typ==='P')return Object.assign(b,{typ:'P',s:0,ti:0,ri:0,ringe:0,rb:0});
  if(L.typ==='M'){const K=sfKarte(L);
    return Object.assign(b,{typ:'M',sx:K.station.x,sy:K.station.y+80,k:K.kisten.map(()=>0),h:-1,hk:-1,halt:0,geliefert:0});}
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
    if(r==='X')dx+=v;else if(r==='Y')dy+=v;
    else if(r==='LEFT')dx-=v;else if(r==='RIGHT')dx+=v;
    else if(r==='UP')dy-=v;else if(r==='DOWN')dy+=v;
  }
  return {dx:Math.max(-1,Math.min(1,dx)),dy:Math.max(-1,Math.min(1,dy))};
}
const sfIm=(st,g)=>st.sx>g.x-SF_TOL&&st.sx<g.x+g.w+SF_TOL&&st.sy>g.y-SF_TOL&&st.sy<g.y+g.h+SF_TOL;
/* Ein Host-Schritt (dt in Frames). Ereignisse: tor · treffer · ring · kiste · geliefert · ziel · aus */
function sfSchritt(st,L,k,dt,rnd){
  const ev=[];if(st.ende)return ev;
  st.f+=dt;
  if(st.typ==='M'){
    const K=sfKarte(L),v=SF_V_RAUM*dt;
    st.sx=Math.max(20,Math.min(K.W-20,st.sx+k.dx*v));st.sy=Math.max(20,Math.min(K.H-20,st.sy+k.dy*v));
    let ziel=-1;
    if(st.h<0){K.kisten.forEach((b,i)=>{if(st.k[i]===0&&Math.hypot(b.x-st.sx,b.y-st.sy)<SF_KISTE_R)ziel=i;});}
    else if(Math.hypot(K.station.x-st.sx,K.station.y-st.sy)<SF_STATION_R)ziel=99;
    if(ziel<0||ziel!==st.hk){st.hk=ziel;st.halt=0;}
    if(ziel>=0){st.halt+=dt;
      if(st.halt>=SF_HALTEN){st.halt=0;st.hk=-1;
        if(ziel===99){st.k[st.h]=2;st.h=-1;st.geliefert++;ev.push(['geliefert']);}
        else{st.k[ziel]=1;st.h=ziel;ev.push(['kiste']);}}}
    if(st.geliefert===L.kisten){st.ende=1;ev.push(['ziel']);}
    return ev;
  }
  const v=SF_V_ROEHRE*dt;
  st.sx=Math.max(12,Math.min(308,st.sx+k.dx*v));st.sy=Math.max(12,Math.min(308,st.sy+k.dy*v));
  if(st.typ==='P'){
    const S=sfStrecke(L);st.s+=L.tempo*3*dt;
    while(st.ri<S.ringe.length&&S.ringe[st.ri].s-st.s<=SF_TOR_Z){const r=S.ringe[st.ri];
      if(Math.hypot(st.sx-r.x,st.sy-r.y)<=r.r+SF_TOL){st.ringe++;st.rb|=1<<st.ri;ev.push(['ring']);}st.ri++;}
    while(st.ti<S.tore.length&&S.tore[st.ti].s-st.s<=SF_TOR_Z){
      if(sfIm(st,S.tore[st.ti])){st.tore++;ev.push(['tor']);}
      else{st.treffer++;st.shields--;ev.push(['treffer']);}
      st.ti++;
      if(st.shields<=0){st.ende=2;ev.push(['aus']);return ev;}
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
  if(L.typ==='E')return st.tore>=30?3:st.tore>=20?2:st.tore>=10?1:0;
  if(st.ende!==1)return 0;
  if(L.typ==='P')return 1+(st.ringe>=L.R2?1:0)+(st.treffer<=1?1:0);
  const t=st.f/60;return 1+(t<=L.T2?1:0)+(t<=L.T3&&st.treffer<=1?1:0);
}
/* Wohin soll das Schiff? Für Pilot (Bot) und Randpfeil dieselbe Antwort. */
function sfZiel(st,L){
  if(st.typ==='M'){const K=sfKarte(L);
    if(st.h>=0)return K.station;
    let best=null,bd=1e9;K.kisten.forEach((b,i)=>{if(st.k[i]!==0)return;const d=Math.hypot(b.x-st.sx,b.y-st.sy);if(d<bd){bd=d;best=b;}});
    return best;}
  if(st.typ==='P'){const S=sfStrecke(L),g=S.tore[st.ti],r=S.ringe[st.ri];
    if(r&&(!g||r.s<g.s))return {x:r.x,y:r.y};
    return g?{x:g.x+g.w/2,y:g.y+g.h/2}:{x:160,y:160};}
  const gs=(st.gates||[]).filter(x=>x.z>SF_TOR_Z);if(!gs.length)return null;
  const n=gs.reduce((a,b)=>a.z<b.z?a:b);return {x:n.x+n.w/2,y:n.y+n.h/2};
}
/* PILOT C (Entwurf §5, Probe `_arbeit/stern/probe_l1.js`): schätzt den Abstand zum Ziel mit
   Fehler ±a, greift mit Quote p daneben, drückt höchstens |d|/Tempo Frames und lässt dann los.
   Gilt für den Solo-Co-Piloten und die Simulation. */
const SF_FEHL={schwach:[60,0.15],mittel:[35,0.07],stark:[10,0.02]};
const SF_FEHL_KADER={1:SF_FEHL.schwach,2:SF_FEHL.mittel,3:[20,0.04],4:[25,0.05],5:SF_FEHL.stark};   // Pieps … Omega
function sfEntscheid(st,L,rolle,a,p,rnd){
  const z=sfZiel(st,L);if(!z)return {v:0,frames:0};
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
  const o={lv,sx:Math.round(st.sx*10)/10,sy:Math.round(st.sy*10)/10,sh:st.shields,tr:st.treffer,tore:st.tore,f:st.f};
  if(st.typ==='P'){o.s=st.s;o.ri=st.ri;o.ti=st.ti;o.rg=st.ringe;o.rb=st.rb;}
  else if(st.typ==='M'){o.k=st.k.slice();o.h=st.h;o.hk=st.hk;o.halt=st.halt;o.gl=st.geliefert;}
  else{o.spd=st.spd;o.g=st.gates.map(g=>({x:g.x,y:g.y,w:g.w,h:g.h,z:g.z}));}
  return o;
}
function sfAnwenden(st,o){
  st.sx=o.sx;st.sy=o.sy;st.shields=o.sh;st.treffer=o.tr;st.tore=o.tore;st.f=o.f;
  if(st.typ==='P'){st.s=o.s;st.ri=o.ri;st.ti=o.ti;st.ringe=o.rg;st.rb=o.rb;}
  else if(st.typ==='M'){st.k=o.k;st.h=o.h;st.hk=o.hk;st.halt=o.halt;st.geliefert=o.gl;}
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
    if(i>0&&sterneVon(i-1)<1)return false;
    if(L.kapitelSterne){let s=0;SF_LEVEL.forEach((_,j)=>{s+=sterneVon(j);});if(s<L.kapitelSterne)return false;}
    return true;
  },
  roleOf(jid){
    const n=playerCount(),i=idxOf(jid);
    if(n<=2)return i===0?'X':'Y';
    if(n===3)return ['X','UP','DOWN'][i]||'UP';
    return ['LEFT','RIGHT','UP','DOWN'][i]||'UP';
  },
  roleLabel(r){
    const partner=playerCount()===2?orderIds().find(j=>j!==myJid):null;   // v16.26 (Liste B8)
    return {X:playerCount()===3?'⭐ Kapitän — du lenkst ↔ (links/rechts)':'Du lenkst ↔ (links/rechts)'+(partner?' · '+esc(nameOf(partner))+' lenkt ↕':''),
      Y:'Du lenkst ↕ (hoch/runter)',LEFT:'Du bist ◀ — NUR links!',RIGHT:'Du bist ▶ — NUR rechts!',
      UP:'Du bist ▲ — NUR hoch!',DOWN:'Du bist ▼ — NUR runter!'}[r];
  },
  levelSetzen(i){                                      // Level i laden (Start oder Korrektur durch den Host)
    this.lvI=SF_LEVEL[i]?i:SF_LEVEL.indexOf(SF_ENDLOS);this.lv=SF_LEVEL[this.lvI];
    this.st=sfNeu(this.lv,Math.random);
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
    $('stern-role').textContent=this.roleLabel(role);
    $('stern-ready').style.display='block';
    this.buildCtl(role);
    publishG({id:'stern',rdy:0,gen:this.gen});
    this.score();
    if(this.raf)cancelAnimationFrame(this.raf);
    const loop=()=>{this.tick();this.raf=requestAnimationFrame(loop);};this.raf=requestAnimationFrame(loop);
  },
  buildCtl(role){                          // Halte-Buttons passend zur Rolle
    const el=$('stern-ctl');el.innerHTML='';
    const defs={X:[['◀',-1],['▶',1]],Y:[['▲',-1],['▼',1]],
      LEFT:[['◀ HALTEN',1]],RIGHT:[['▶ HALTEN',1]],UP:[['▲ HALTEN',1]],DOWN:[['▼ HALTEN',1]]}[role];
    defs.forEach(([lbl,val])=>{
      const b=document.createElement('button');
      b.className='btn btn-ghost';b.textContent=lbl;
      b.style.cssText='width:110px;padding:20px 0;font-size:22px;touch-action:none';
      const on=e=>{e.preventDefault();this.btnIn=val;};
      const off=e=>{e.preventDefault();if(this.btnIn===val)this.btnIn=0;};
      b.addEventListener('pointerdown',on);b.addEventListener('pointerup',off);
      b.addEventListener('pointerleave',off);b.addEventListener('pointercancel',off);
      el.appendChild(b);
    });
  },
  ready(){
    if(this.myRdy)return;this.myRdy=true;
    $('stern-ready').style.display='none';
    $('stern-role').textContent=this.roleLabel(this.roleOf(myJid))+' · Warte auf die anderen …';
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
    $('stern-role').textContent=this.roleLabel(this.roleOf(myJid));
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
      if(d.s.sh<s.shields){this.shake=14;this.flash=1;}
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
    if(s.typ==='P')txt='Tor '+s.ti+'/'+L.tore+'   ◎ '+s.ringe;
    else if(s.typ==='M')txt='📦 '+s.geliefert+'/'+L.kisten+'   ⏱ '+sfZeit(s.f);
    else txt='Tor '+s.tore;
    $('stern-tore').textContent=txt;
    $('stern-sh').textContent='🛡'.repeat(Math.max(0,s.shields))||'💥';
  },
  finish(sterneHost){
    if(this.ended)return;this.ended=true;
    const s=this.st,L=this.lv||SF_ENDLOS;
    const sterne=typeof sterneHost==='number'?sterneHost:sfSterne(s,L);
    if(isHost)rtSend({t:'sw',lv:this.lvI,ende:s.ende,sterne,s:sfSnap(s,this.lvI),n:s.tore});
    let titel,unter;
    if(L.typ==='E'){titel='🛰 '+s.tore+(s.tore===1?' Tor!':' Tore!');unter='Schilde aufgebraucht — zusammen packt ihr mehr!';}
    else if(s.ende===1&&L.typ==='P'){titel='🎉 Geschafft! Ziel erreicht';
      unter='◎ '+s.ringe+' von '+L.ringe+' Ringen, '+(s.treffer===0?'kein Treffer':s.treffer===1?'1 Treffer':s.treffer+' Treffer');}
    else if(s.ende===1){titel='🎉 Geschafft! Alles geliefert';
      unter='Zeit '+sfZeit(s.f)+'. Für ★★ bis '+sfZeit(L.T2*60)+', für ★★★ bis '+sfZeit(L.T3*60)+'.';}
    else{titel='💫 Fast!';unter='Die Schilde sind leer'+(L.typ==='P'?' bei Tor '+s.ti+' von '+L.tore:'')+' — zusammen schafft ihr das!';}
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
    // v16.2 POLITUR: Funken + Ton bei Tor und Treffer; v16.38 auch Ring, Kiste, Lieferung.
    const fx=this.fx||(this.fx={tore:s.tore,sh:s.shields,rg:s.ringe||0,gl:s.geliefert||0,h:s.h});
    const fxX=s.typ==='M'?160:this.dispX,fxY=s.typ==='M'?160:this.dispY;
    if(s.tore>fx.tore){Saft.funken(fxX,fxY,'#ffd166',16,2.6,26);Klang.richtig();BotFig.punkt(myJid);}
    if(s.shields<fx.sh){Saft.funken(fxX,fxY,'#ff8a5f',26,3.4,32);Klang.crash();}
    if((s.ringe||0)>fx.rg){Saft.funken(fxX,fxY,'#fff1a8',12,2,22);Klang.punkt();}
    if(s.typ==='M'&&s.h>=0&&fx.h<0){Saft.funken(fxX,fxY,'#e9b872',14,2.2,24);Klang.zug();}
    if((s.geliefert||0)>fx.gl){Saft.funken(fxX,fxY,'#7be0a8',22,3,30);Klang.richtig();BotFig.punkt(myJid);}
    fx.tore=s.tore;fx.sh=s.shields;fx.rg=s.ringe||0;fx.gl=s.geliefert||0;fx.h=s.h;
    if(s.typ==='M')this.drawRaum(ctx,s,L);else this.drawRoehre(ctx,s,L);
    Saft.zeichne(ctx,1,320,320);
    ctx.restore();
    if(this.flash>0.05){ctx.fillStyle='rgba(255,138,95,'+(this.flash*0.4).toFixed(3)+')';
      ctx.fillRect(0,0,320,320);this.flash*=0.88;}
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
      for(let i=s.ti;i<S.tore.length&&i<s.ti+4;i++)dinge.push({a:'tor',g:S.tore[i],z:S.tore[i].s-s.s});
      for(let i=s.ri;i<S.ringe.length&&i<s.ri+3;i++)if(!(s.rb>>i&1))dinge.push({a:'ring',g:S.ringe[i],z:S.ringe[i].s-s.s});
      const zz=S.ziel-s.s;if(zz<1200)dinge.push({a:'ziel',z:zz});
    }else for(const g of (s.gates||[]))dinge.push({a:'tor',g,z:g.z});
    dinge.sort((a,b)=>b.z-a.z);
    for(const d of dinge){
      if(d.z>1200||d.z<0)continue;
      const sc=this.F/(this.F+Math.max(0,d.z)),px=p=>160+(p-160)*sc,lw=Math.max(1.5,5*sc);
      ctx.globalAlpha=Math.min(1,sc*1.9);
      if(d.a==='ring'){                                // Goldring: freiwillig, für den zweiten Stern
        ctx.strokeStyle='#ffd166';ctx.lineWidth=lw*1.2;
        ctx.beginPath();ctx.arc(px(d.g.x),px(d.g.y),d.g.r*sc,0,6.283);ctx.stroke();
        ctx.fillStyle='rgba(255,209,102,.18)';ctx.fill();continue;}
      if(d.a==='ziel'){                                // Ziel: großer Bogen über die ganze Röhre
        const x=px(14),w=292*sc;ctx.strokeStyle='#7be0a8';ctx.lineWidth=lw*2;
        ctx.setLineDash([10*sc,8*sc]);ctx.strokeRect(x,x,w,w);ctx.setLineDash([]);
        ctx.fillStyle='#7be0a8';ctx.font='bold '+Math.max(10,40*sc)+'px system-ui';ctx.textAlign='center';
        ctx.fillText('ZIEL',160,x+30*sc+Math.max(10,40*sc)*0.4);continue;}
      const g=d.g,nah=d.z<140,farbe=nah?'#ffd166':'#5aa7ff';
      const x=px(g.x),y=px(g.y),w=g.w*sc,h=g.h*sc;
      ctx.strokeStyle=farbe;ctx.lineWidth=lw*3;ctx.globalAlpha*=0.25;ctx.strokeRect(x,y,w,h);   // Schein
      ctx.globalAlpha=Math.min(1,sc*1.9);ctx.lineWidth=lw;ctx.strokeRect(x,y,w,h);
      const e=Math.min(w,h)*0.18;ctx.lineWidth=lw*1.6;ctx.strokeStyle='#ffffff';   // Eckmarken
      [[x,y,1,1],[x+w,y,-1,1],[x,y+h,1,-1],[x+w,y+h,-1,-1]].forEach(([a,b,dx,dy])=>{
        ctx.beginPath();ctx.moveTo(a+dx*e,b);ctx.lineTo(a,b);ctx.lineTo(a,b+dy*e);ctx.stroke();});
    }
    ctx.globalAlpha=1;
    if(s.typ==='P'){                                   // Streckenbalken oben: wie weit noch bis zum Ziel
      const S=sfStrecke(L),q=Math.min(1,s.s/S.ziel);
      ctx.fillStyle='rgba(255,255,255,.15)';ctx.fillRect(40,6,240,5);
      ctx.fillStyle='#7be0a8';ctx.fillRect(40,6,240*q,5);
    }
    this.schiff(ctx,this.dispX,this.dispY);
  },
  // Z9: Missionen von oben · Kamera folgt · Randpfeil zum Ziel · Richtungen bildschirmfest
  drawRaum(ctx,s,L){
    const K=sfKarte(L),k=320/SF_SICHT,c=this.cam||(this.cam={x:this.dispX,y:this.dispY});
    c.x+=(this.dispX-c.x)*0.15;c.y+=(this.dispY-c.y)*0.15;
    const X=wx=>160+(wx-c.x)*k,Y=wy=>160+(wy-c.y)*k;
    ctx.fillStyle='#070a1a';ctx.fillRect(-20,-20,360,360);
    for(const st of this.stars){                       // zwei Sternebenen mit Parallaxe
      const tief=st.z/930,px=((st.x+160-c.x*k*(0.2+0.4*tief))%320+320)%320,py=((st.y+160-c.y*k*(0.2+0.4*tief))%320+320)%320;
      ctx.globalAlpha=0.3+0.5*tief;ctx.fillStyle='#eef2fa';ctx.fillRect(px,py,tief>0.6?2:1,tief>0.6?2:1);
    }
    ctx.globalAlpha=1;
    ctx.strokeStyle='rgba(90,167,255,.35)';ctx.lineWidth=2;ctx.setLineDash([6,6]);   // Weltrand (weiche Wand)
    ctx.strokeRect(X(0),Y(0),K.W*k,K.H*k);ctx.setLineDash([]);
    const t=performance.now()/1000;
    const so=K.station;                                // Station: drehender Ring mit Lichtern
    ctx.strokeStyle='#7be0a8';ctx.lineWidth=3;ctx.beginPath();ctx.arc(X(so.x),Y(so.y),SF_STATION_R*k,0,6.283);ctx.stroke();
    for(let i=0;i<6;i++){const w=t*0.8+i*1.047;ctx.fillStyle=i%2?'#7be0a8':'#ffffff';
      ctx.beginPath();ctx.arc(X(so.x)+Math.cos(w)*SF_STATION_R*k,Y(so.y)+Math.sin(w)*SF_STATION_R*k,2.5,0,6.283);ctx.fill();}
    const bogen=(x,y,r,q,farbe)=>{ctx.strokeStyle=farbe;ctx.lineWidth=4;ctx.beginPath();ctx.arc(x,y,r,-1.571,-1.571+6.283*q);ctx.stroke();};
    if(s.hk===99&&s.halt>0)bogen(X(so.x),Y(so.y),SF_STATION_R*k+6,s.halt/SF_HALTEN,'#7be0a8');
    K.kisten.forEach((b,i)=>{
      if(s.k[i]!==0)return;
      this.kiste(ctx,X(b.x),Y(b.y),1);
      if(s.hk===i&&s.halt>0)bogen(X(b.x),Y(b.y),20,s.halt/SF_HALTEN,'#ffd166');
    });
    const sx=X(this.dispX),sy=Y(this.dispY);
    if(s.h>=0){                                       // angehängte Kiste am Seil, hängt etwas nach
      const hx=sx-this.kraftX()*6,hy=sy+26;
      ctx.strokeStyle='#c9b48a';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(sx,sy+6);ctx.lineTo(hx,hy-8);ctx.stroke();
      this.kiste(ctx,hx,hy,0.85);
    }
    this.schiff(ctx,sx,sy);
    const z=sfZiel(s,L);                               // Randpfeil bzw. Puls am Ziel
    if(z){const zx=X(z.x),zy=Y(z.y);
      if(zx<14||zx>306||zy<14||zy>306){
        const w=Math.atan2(zy-160,zx-160),r=Math.min(146/Math.abs(Math.cos(w)||1e-6),146/Math.abs(Math.sin(w)||1e-6));
        const ax=160+Math.cos(w)*r,ay=160+Math.sin(w)*r;
        ctx.save();ctx.translate(ax,ay);ctx.rotate(w);ctx.fillStyle=s.h>=0?'#7be0a8':'#ffd166';
        ctx.globalAlpha=0.75+0.25*Math.sin(t*6);
        ctx.beginPath();ctx.moveTo(10,0);ctx.lineTo(-8,-9);ctx.lineTo(-4,0);ctx.lineTo(-8,9);ctx.closePath();ctx.fill();ctx.restore();
      }else{ctx.strokeStyle=s.h>=0?'#7be0a8':'#ffd166';ctx.globalAlpha=0.5+0.4*Math.sin(t*5);ctx.lineWidth=2;
        ctx.beginPath();ctx.arc(zx,zy,26+3*Math.sin(t*5),0,6.283);ctx.stroke();ctx.globalAlpha=1;}
    }
  },
  kraftX(){const f=isHost?this.force():sfKraft([[this.roleOf(myJid),this.myIn]]);return f.dx;},
  kiste(ctx,x,y,g){                                     // Platzhalter aus Code (Phase 4: Blender-Bildfolge)
    const a=13*g;ctx.fillStyle='#b8834a';ctx.fillRect(x-a,y-a,2*a,2*a);
    ctx.strokeStyle='#6e4a25';ctx.lineWidth=2;ctx.strokeRect(x-a,y-a,2*a,2*a);
    ctx.beginPath();ctx.moveTo(x-a,y-a);ctx.lineTo(x+a,y+a);ctx.moveTo(x+a,y-a);ctx.lineTo(x-a,y+a);ctx.stroke();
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
addEventListener('keydown',e=>{if(gameId==='stern'){gStern.keys[e.key]=true;
  if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))e.preventDefault();}});
addEventListener('keyup',e=>{if(gameId==='stern')gStern.keys[e.key]=false;});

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
  const e=sfEntscheid(g.st,g.lv||SF_ENDLOS,g.roleOf('bot'),fe[0],fe[1],Math.random);
  m.sternBis=t+e.frames*16.67;
  if(e.v!==m.sternV){m.sternV=e.v;botRt({t:'si',v:e.v});}      // inputs.bot persistiert — nur Wechsel senden
}
