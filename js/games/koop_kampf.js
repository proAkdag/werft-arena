/* ═ Kristallwacht · Kampf (Datei 4 von 8, Reihenfolge in build.py JS_ORDER). Gegner entstehen, Treffer, Fähigkeiten, Schritt, Hiebe.
   Rein: kein DOM, kein Netz, kein Spielzustand außerhalb von st. Node-Proben lesen alle Teile über _tests/_koop_quelle.js. */
// ── Gegner entstehen (tor: Tor-Nummer, i: Platz im Trupp)
function kpGegner(st,rnd,tor,i){
  const L=st.L,w=st.welle;
  if(L.wild){                                        // von allen Rändern, Luftlinie
    const seite=Math.floor(rnd()*4),t=rnd();
    const x=seite===0?t*KP_W:seite===1?KP_W+8:seite===2?t*KP_W:-8,y=seite===0?-8:seite===1?t*KP_H:seite===2?KP_H+8:t*KP_H;
    const gr=w>=4&&rnd()<0.3?3:(w>=2&&rnd()<0.4?2:1);
    if(!st.held)return {x,y,hp:gr,max:gr,v:0.35+0.1*w+rnd()*0.15,typ:'s',tor:-1,frost:0};
    if(w>=3&&rnd()<KP_WILD_JAGD)return kpGegnerTyp(st,'j',x,y,-1,KP_HTYPEN.j.v*(0.3+0.06*w),Math.pow(1.12,w-1));   // Phase 3: Jäger ab Welle 3
    return kpGegnerTyp(st,'s'+gr,x,y,-1,(0.3+0.06*w+rnd()*0.12),Math.pow(1.12,w-1));
  }
  const d=L.wellen[w-1],r=rnd();let k='s1',acc=0,sum=0,mix=d.mix;
  if(d.muster==='phalanx')mix=(i|0)<2?{r:1}:{x:1};
  if(L.belagerung&&w>=KP_DRUCK_AB&&!d.boss&&d.muster!=='phalanx'&&d.muster!=='sprint'){const n=Math.max(0,(st.nW||1)-1);mix=Object.assign({},mix,{x:KP_SPUCK_GRUND+KP_SPUCK_JE*n,a:(mix.a||0)+KP_WEICH_JE*n});
    if(L.stufe==='hart'||L.stufe==='unmoeglich')mix.y=KP_HEIL_GRUND+KP_HEIL_JE*n;const K=kpKlug(st);if(K&&K.mix)Object.assign(mix,K.mix);}   // Heiler erst ab Hart (Plan Stufe 5)
  for(const m of KP_MIX_LISTE)sum+=mix[m]||0;
  for(const m of KP_MIX_LISTE){acc+=(mix[m]||0)/(sum||1);if(r<acc){k=m;break;}}
  const T=KP_HTYPEN[k],[tx,ty]=kpTorP(st,tor),ux=KP_W/2-tx,uy=KP_H/2-ty,ul=Math.hypot(ux,uy)||1;
  // Trupp: hintereinander vor dem Tor (außerhalb des Feldes), quer leicht gestreut
  const x=tx-ux/ul*16*(i|0)+(rnd()-0.5)*14,y=ty-uy/ul*16*(i|0)+(rnd()-0.5)*14;
  const v=(KP_WACHS_TEMPO[st.ph||1]||1)*L.tempo*(d.tempo||1)*(T.v||1)*(1+(L.belagerung?0.01:0.05)*(w-1))*(k==='s3'?0.9:1)+rnd()*0.08;
  return kpGegnerTyp(st,k,x,y,tor,v,d.hpW||1);
}
function kpGegnerTyp(st,k,x,y,tor,v,hpW){
  const T=KP_HTYPEN[k],typ=k[0]==='s'?'s':k,hp=Math.max(1,Math.round(T.hp*(st.L.hpF||1)*(hpW||1)*kpLebenSkala(st.nW,st.L)));
  const o={x,y,hp,max:hp,v,typ,k,tor,frost:0,eis:0,dps:T.dps*(T.jagd?Math.pow(hpW||1,KP_JAGD_WACHS):1),hw:hpW||1,sw:0,wcd:0};
  if(T.front){o.blick=Math.atan2(KP_H/2-y,KP_W/2-x);o.offen=0;}
  return o;
}
function kpBossNeu(st,d,hpW){
  const SD=st.L.stufeDaten,sf=(d.stufeF&&SD&&SD[d.stufeF])||1;   // Phase 3: Spaltermutter auf Hart × KP_W18_HP (Wand Welle 18 zu viert)
  // allein: Lernkarten eigene Stellschraube; Belagerung KP_BOSS_SOLO × Stufe.solo (Unmöglich ohne solo: Z47 Meister allein unverändert)
  const bs=st.nW<=1?(st.L.belagerung?KP_BOSS_SOLO*((SD&&SD.solo)||1):KP_BOSS_LK_SOLO):kpBossSkala(st.nW);
  const tor=st.tore.length?st.tore[(d.tor||0)%st.tore.length]:0,[tx,ty]=kpTorP(st,tor),f=bs*(st.L.hpF||1)*(hpW||1)*sf;
  const ux=KP_W/2-tx,uy=KP_H/2-ty,ul=Math.hypot(ux,uy)||1;
  if(d.glieder){const out=[];
    for(let i=0;i<d.glieder;i++){const hp=Math.round(d.hp*f);
      out.push({x:tx-ux/ul*15*i,y:ty-uy/ul*15*i,hp,max:hp,v:d.v,typ:'g',k:'g',tor,frost:0,eis:0,boss:1,kopf:i===0});}
    return out;}
  const hp=Math.round(d.hp*f);
  return [{x:tx,y:ty,hp,max:hp,v:d.v,typ:'b',k:'b',tor,frost:0,eis:0,boss:1,name:d.name,end:d.end,
    wurf:d.wurf,wurfT:d.wurf,wurfTyp:d.wurfTyp||'s1',teil:d.teil,teilHp:d.teilHp?Math.round(d.teilHp*f):0}];
}
// Sterne aus dem Kristallrest (ENTWURF §2): 1★ hält · 2★ ≥ 50 % · 3★ ≥ 80 %
function kpSterne(st,gewonnen){if(!gewonnen)return 0;const q=st.k/st.kMax;return q>=0.8?3:q>=0.5?2:1;}
// Ein Gegner kriecht v weiter zum Kristall. Rückgabe true = im Kristall angekommen (Wächter-Regeln und Läufer).
function kpKriechen(st,s,v){
  if(Math.hypot(KP_W/2-s.x,KP_H/2-s.y)<KP_TREFF)return true;
  kpZiehen(st,s,KP_W/2,KP_H/2,st.fluss,v,st.sicht);return false;}
// Schildstoß: weg vom Helden (in vier Teilschritten, damit niemand durch einen Felsen springt)
function kpZurueck(st,s,weit,von){
  const dx=s.x-von.x,dy=s.y-von.y,d=Math.hypot(dx,dy)||1;
  for(let i=0;i<4;i++)if(st.offen||kpDraussen(s,st)){s.x+=dx/d*weit/4;s.y+=dy/d*weit/4;}else kpBeweg(st,s,dx/d*weit/4,dy/d*weit/4,0);}
// ── Schaden an Gegnern: Beute und Erfahrung (ENTWURF_HELDEN (c)(d), Phase 3: Beute geteilt, Tor-Bonus)
//    Gold: gleichmäßig auf alle (× Goldmagnet des Treffenden, × Goldglanz, × Tor-Bonus) · Erfahrung: Helden im Umkreis 150 px, geteilt.
//    j darf null sein (Kristallblitz).
// Richtungsschild (CP 1): steht der Held im Schildbogen (±KP_SCHILD_WINKEL um s.blick), trifft er vorn
const kpVorn=(s,p)=>{let a=Math.atan2(p.y-s.y,p.x-s.x)-s.blick;a=Math.atan2(Math.sin(a),Math.cos(a));return Math.abs(a)<KP_SCHILD_WINKEL;};
const kpSchildZu=s=>s.blick!=null&&!(s.offen>0);
const kpSchildVorn=st=>(st.L.stufeDaten&&st.L.stufeDaten.schildVorn)||0.5;
function kpTreffer(st,j,s,d,ev,grund){
  if(s.hp<=0||s.k==='u')return;
  if(s.k==='n'){kpNestTreffer(st,j,s,d,ev);return;}
  if(s.k==='c'){if(j!==s.j)return;s.hp-=d;if(s.hp<=0)kpKroneGeben(st,j,ev);return;}   // Abbild am Altar: nur sein Held trifft es
  // CP 1: Rüstung hebt kleine Treffer (Sprünge, Nebentreffer unter 1) nicht mehr auf 1 an; ab 1 wie bisher
  if(grund&&s.k&&KP_HTYPEN[s.k]&&KP_HTYPEN[s.k].ruest)d=Math.max(Math.min(d,1),d-KP_HTYPEN[s.k].ruest);
  if(j!=null&&kpSchildZu(s)&&st.w[j]&&kpVorn(s,st.w[j]))d*=kpSchildVorn(st);
  {const K=kpKlug(st);if(K&&j!=null&&st.w[j]){const p=st.w[j];
    if(K.ruecken&&s.blick!=null&&Math.cos(Math.atan2(p.y-s.y,p.x-s.x)-s.blick)<-0.35)d*=K.ruecken;   // Schildschleimi von hinten
    if(K.deckung&&s.typ!=='b'&&s.typ!=='g'&&s.blick==null)for(const o of st.s)   // ein zugewandtes Schild zwischen Held und Ziel deckt
      if(o!==s&&o.hp>0&&kpSchildZu(o)&&Math.hypot(o.x-s.x,o.y-s.y)<KP_DECK_WEIT&&(o.x-s.x)*(p.x-s.x)+(o.y-s.y)*(p.y-s.y)>0&&kpVorn(o,p)){d*=K.deckung;break;}}}
  if(s.typ!=='h')for(const o of st.s)if(o!==s&&o.typ==='h'&&o.hp>0&&Math.hypot(o.x-s.x,o.y-s.y)<KP_HTYPEN.h.schutz){d*=0.5;break;}
  s.hp-=d;
  if(s.hp>0)return;
  const T=KP_HTYPEN[s.k]||KP_HTYPEN.s1,p=j!=null?st.w[j]:null,bon=kpTorBonus(st),glanz=st.buff.gold>0?1+st.buff.goldMehr:1;
  if(p)p.pkt++;
  if(s.typ==='b'){for(const i in st.w){const q=st.w[i];if(q.held)q.gold+=T.gold*glanz*bon;}}
  else kpBeute(st,T.gold*(p&&p.held&&kpHat(p,'magnet')?1.3:1)*glanz*bon);
  if(!st.ohneAufstieg){const nah=Object.keys(st.w).filter(i=>{const q=st.w[i];return q.held&&q.tot<=0&&(i===j||Math.hypot(q.x-s.x,q.y-s.y)<150);});
    const xp=(s.typ==='b'&&s.end)?0:T.xp*(s.typ==='b'?Math.max(1,s.max/400):1)*(st.L.xpF||1)*bon;
    nah.forEach(i=>kpErfahrung(st,i,xp/Math.max(1,nah.length),ev));}
  ev.push(['weg',j,s.x,s.y,s.typ]);
  // Teilen: Teiler in zwei Schleimis, Spaltermutter/Schattenschleim in zwei kleinere Bosse
  if(s.typ==='t'){for(let i=0;i<2;i++){const c=kpGegnerTyp(st,'s1',s.x+(i?5:-5),s.y,s.tor,s.v*1.1,1);st.neu.push(c);}}
  if(s.typ==='b'&&s.teil){for(let i=0;i<s.teil;i++)st.neu.push({x:s.x+(i?9:-9),y:s.y,hp:s.teilHp,max:s.teilHp,v:s.v*KP_TEIL_TEMPO,typ:'b',k:'b',
    tor:s.tor,frost:0,eis:0,boss:1,klein:1,name:s.name,end:s.end,wurf:s.wurf?s.wurf*1.5:0,wurfT:s.wurf||0,wurfTyp:s.wurfTyp});
    ev.push(['teilt',s.x,s.y]);}
}
// Überstufe (Phase 3): Erfahrung nach Stufe 15 wird je KP_UEBER Punkte zu +1 Kraft (+10 % Grundschaden), ohne Deckel
function kpErfahrung(st,j,xp,ev){const p=st.w[j];if(!p||!p.held)return;
  if(p.stufe>=KP_STUFE_MAX){p.ueber=(p.ueber||0)+xp;while(p.ueber>=KP_UEBER){p.ueber-=KP_UEBER;p.kraft++;ev.push(['kraft',j,p.kraft]);}return;}
  p.xp+=xp;
  while(p.stufe<KP_STUFE_MAX&&p.xp>=kpXpFuer(p.stufe+1)){const alt=kpLpMax(p);p.stufe++;p.fp++;p.lp+=kpLpMax(p)-alt;kpKraftPruefen(p);ev.push(['stufe',j,p.stufe]);}}
// ── Fähigkeiten (Z27: Knopf am Daumen). Ziel: nächster Gegner in KP_ZIEL px (gerichtete Fähigkeiten);
//    ohne Gegner die Fingerrichtung `z`. Gleiche Regel für Host, Gast, Bot und Simulation.
function kpNaechster(st,x,y,max){let b=null,bd=max;for(const s of st.s){if(s.hp<=0||s.k==='c'||s.k==='n')continue;const d=Math.hypot(s.x-x,s.y-y);if(d<bd){bd=d;b=s;}}return b;}
// Zielwahl des Grundangriffs (CP 1, P9): ein geschlossenes Schild, das zum Helden zeigt, zählt doppelt so weit.
//   So zieht ein naher Schildschleimi den Angriff nicht vom freien Gegner ab; steht nur er in Reichweite, trifft der Held ihn.
function kpZielH(st,p,max){let b=null,bw=Infinity;for(const s of st.s){if(s.hp<=0||s.k==='c'&&st.w[s.j]!==p||s.k==='n'&&!(s.wach&&kpNestNah(s,p)))continue;const d=Math.hypot(s.x-p.x,s.y-p.y);if(d>=max)continue;
  const w=s.k==='n'?1000+d:kpSchildZu(s)&&kpVorn(s,p)?d*2:d;   // Nest nur, wenn sonst nichts in Reichweite ist
  if(w<bw){bw=w;b=s;}}return b;}
// Spott (CP 1): der Grundtreffer der Schildträgerin bindet einen Gegner höchstens KP_SPOTT Frames. Folgetreffer verlängern nicht.
//   Danach ist der Gegner KP_SPOTT_FREI Frames frei, für alle Helden zusammen. Bosse und Glieder wenden sich nicht zu.
function kpSpott(st,j,s,ev){if(s.hp<=0||s.boss||s.typ==='b'||s.typ==='g'||s.spT>0||s.spFrei>0)return;
  s.spJ=j;s.spT=KP_SPOTT;ev.push(['spott',j,Math.round(s.x),Math.round(s.y)]);}
function kpSpottEnde(s){s.spJ=undefined;s.spT=0;s.spFrei=KP_SPOTT_FREI;}
// Laternenkind (CP 1): jeder dritte Grundtreffer heilt den verletzten Verbündeten mit dem geringsten Lebensanteil im Umkreis,
//   sonst sich selbst ein wenig. Heilung bringt kein Gold.
function kpHeilGrund(st,j,p,Hl,ev){let b=null,bq=1;
  for(const i in st.w){if(i===j)continue;const q=st.w[i];if(!q.held||q.tot>0||Math.hypot(q.x-p.x,q.y-p.y)>=Hl.r)continue;const a=q.lp/kpLpMax(q);if(a<bq){bq=a;b=i;}}
  const an=b!=null?b:p.lp<kpLpMax(p)?j:null;if(an==null)return;const q=st.w[an],w=an===j?Hl.selbst:Hl.wert;
  q.lp=Math.min(kpLpMax(q),q.lp+w);ev.push(['heil',j,an,w]);}
// Richtungsschild (CP 1): dreht sich langsam zum nächsten Helden in KP_SCHILD_SICHT, sonst zum Kristall.
//   In der zweiten Hälfte des Ausholens, im offenen Fenster und eingefroren steht die Richtung fest.
function kpSchildDrehen(st,s,f,dt,lebt){if(s.offen>0){s.offen-=dt;return;}if(kpSwingQ(s)>=0.5||f<=0)return;
  let tx=KP_W/2,ty=KP_H/2,bd=KP_SCHILD_SICHT;for(const j in st.w){const p=st.w[j];if(!lebt(p))continue;const d=Math.hypot(p.x-s.x,p.y-s.y);if(d<bd){bd=d;tx=p.x;ty=p.y;}}
  let a=Math.atan2(ty-s.y,tx-s.x)-s.blick;a=Math.atan2(Math.sin(a),Math.cos(a));const m=KP_SCHILD_DREH*dt;
  s.blick+=Math.max(-m,Math.min(m,a));s.blick=Math.atan2(Math.sin(s.blick),Math.cos(s.blick));}
function kpBereitF(st,j,f){const p=st.w[j];return !!(st.held&&p&&p.held&&st.phase==='spiel'&&p.tot<=0&&p.rang[f]>0&&p.cd[f]<=0&&st.k>0);}
function kpFaehigkeit(st,j,f,ev,z){
  if(!kpBereitF(st,j,f))return false;
  const p=st.w[j],H=KP_HELDEN[p.held],F=H.f[f],r=p.rang[f];ev=ev||[];
  const ziel=kpNaechster(st,p.x,p.y,KP_ZIEL);
  const rich=ziel?[ziel.x-p.x,ziel.y-p.y]:z?[z[0]-p.x,z[1]-p.y]:[KP_W/2-p.x,KP_H/2-p.y];
  const rl=Math.hypot(rich[0],rich[1])||1,ux=rich[0]/rl,uy=rich[1]/rl;
  const imKreis=(x,y,rad)=>st.s.filter(s=>s.hp>0&&Math.hypot(s.x-x,s.y-y)<rad);
  switch(F.id){
    case 'funkenwurf':{const c=ziel||p;imKreis(c.x,c.y,F.r).forEach(s=>kpTreffer(st,j,s,kpFaehSchaden(st,p,kpWert(F.sch,r)),ev));
      ev.push(['fx',j,F.id,c.x,c.y,F.r]);break;}
    case 'gluehen':p.glueh=kpWert(F.dauer,r);ev.push(['fx',j,F.id,p.x,p.y,20]);break;
    case 'funkenregen':imKreis(p.x,p.y,F.r).forEach(s=>kpTreffer(st,j,s,kpFaehSchaden(st,p,kpWert(F.sch,r)),ev));ev.push(['fx',j,F.id,p.x,p.y,F.r]);break;
    case 'frostlanze':{const ex=p.x+ux*F.lang,ey=p.y+uy*F.lang;
      st.s.forEach(s=>{if(s.hp<=0)return;const t=Math.max(0,Math.min(F.lang,(s.x-p.x)*ux+(s.y-p.y)*uy));
        if(Math.hypot(s.x-p.x-ux*t,s.y-p.y-uy*t)<F.breit){s.eis=Math.max(s.eis||0,s.typ==='b'?F.eis/3:F.eis);kpTreffer(st,j,s,kpFaehSchaden(st,p,kpWert(F.sch,r)),ev);}});
      ev.push(['fx',j,F.id,ex,ey,p.x,p.y]);break;}
    case 'eisfeld':{const c=ziel||p;st.zonen.push(['eis',c.x,c.y,F.r,kpWert(F.dauer,r)]);ev.push(['fx',j,F.id,c.x,c.y,F.r]);break;}
    case 'grossfrost':st.s.forEach(s=>{s.eis=Math.max(s.eis||0,s.typ==='b'?kpWert(F.eis,r)/3:kpWert(F.eis,r));});ev.push(['fx',j,F.id,p.x,p.y,0]);break;
    case 'kettenblitz':{let c=ziel&&Math.hypot(ziel.x-p.x,ziel.y-p.y)<F.r*2?ziel:null;const pfad=[[Math.round(p.x),Math.round(p.y)]],getroffen=new Set();
      for(let i=0;c&&i<kpWert(F.spr,r);i++){getroffen.add(c);pfad.push([Math.round(c.x),Math.round(c.y)]);kpTreffer(st,j,c,kpFaehSchaden(st,p,kpWert(F.sch,r)),ev);
        let nb=null,nd=F.r;for(const s of st.s){if(s.hp<=0||getroffen.has(s))continue;const d=Math.hypot(s.x-c.x,s.y-c.y);if(d<nd){nd=d;nb=s;}}c=nb;}
      if(pfad.length<2)return false;ev.push(['fx',j,F.id,pfad]);break;}
    case 'sprung':{const zl=z?Math.hypot(z[0]-p.x,z[1]-p.y):0,d=z?Math.min(F.weit,zl):F.weit,sx=z?(z[0]-p.x)/(zl||1):ux,sy=z?(z[1]-p.y)/(zl||1):uy;
      const ax=p.x,ay=p.y;   // landet auf dem weitesten freien Punkt der Linie (nicht im Felsen, nicht im Kristall: über ihn hinweg geht)
      for(let t=d;t>=0;t-=4){const nx=Math.max(KP_WR,Math.min(KP_W-KP_WR,ax+sx*t)),ny=Math.max(KP_WR,Math.min(KP_H-KP_WR,ay+sy*t));if(kpFrei(st,nx,ny)&&Math.hypot(nx-KP_W/2,ny-KP_H/2)>=KP_KR_FEST){p.x=nx;p.y=ny;break;}}
      kpAusKristall(p);
      ev.push(['fx',j,F.id,p.x,p.y,ax,ay]);break;}
    case 'gewitter':p.gew=F.dauer;p.gewT=0;ev.push(['fx',j,F.id,p.x,p.y,0]);break;
    case 'schildstoss':imKreis(p.x,p.y,F.r).forEach(s=>{kpTreffer(st,j,s,kpFaehSchaden(st,p,kpWert(F.sch,r)),ev);if(s.hp>0&&s.typ!=='b')kpZurueck(st,s,F.weit,p);});
      ev.push(['fx',j,F.id,p.x,p.y,F.r]);break;
    case 'kristallschild':st.buff.kschild=Math.max(st.buff.kschild||0,kpWert(F.dauer,r));ev.push(['fx',j,F.id,KP_W/2,KP_H/2,40]);break;
    case 'bollwerk':st.zonen.push(['halt',p.x,p.y,F.r,kpWert(F.dauer,r)]);ev.push(['fx',j,F.id,p.x,p.y,F.r]);break;
    case 'licht':for(const i in st.w){const q=st.w[i];if(q.held&&q.tot<=0&&Math.hypot(q.x-p.x,q.y-p.y)<F.r)q.lp=Math.min(kpLpMax(q),q.lp+kpWert(F.heil,r));}
      ev.push(['fx',j,F.id,p.x,p.y,F.r]);break;
    case 'goldglanz':st.buff.gold=F.dauer;st.buff.goldMehr=kpWert(F.mehr,r);ev.push(['fx',j,F.id,p.x,p.y,30]);break;
    case 'leuchtturm':st.buff.leucht=F.dauer;st.buff.leuchtMehr=kpWert(F.mehr,r);ev.push(['fx',j,F.id,p.x,p.y,60]);break;
  }
  p.cd[f]=kpAbkl(p,f);ev.push(['faeh',j,f]);
  return true;
}
// ── Ein Schritt. ein[j] = {z:[x,y]} (Laufziel von Finger/Maus) oder {r:[dx,dy]} (Richtung der Tastatur). dt in Schritten (1 = 1/60 s).
function kpSchritt(st,ein,dt,rnd){
  rnd=rnd||Math.random;if(st.L)kpRandPruefen(st);
  return st.held?kpSchrittHeld(st,ein,dt,rnd):kpSchrittAlt(st,ein,dt,rnd);
}
// Wächter-Regeln von v16.18 (nur ohne Level, Prüfstand `_tests/koop_test.js`)
function kpSchrittAlt(st,ein,dt,rnd){
  const ev=[];st.n++;
  for(const j in st.w){const p=st.w[j],e=ein[j];
    if(e&&e.z){const dx=e.z[0]-p.x,dy=e.z[1]-p.y,d=Math.hypot(dx,dy),s=Math.min(d,KP_V*dt);
      if(d>1){p.x+=dx/d*s;p.y+=dy/d*s;}
      const R=kpR(st);p.x=Math.max(R[0]+KP_WR,Math.min(R[2]-KP_WR,p.x));p.y=Math.max(R[1]+KP_WR,Math.min(R[3]-KP_WR,p.y));}}
  const N=kpWellenZahl(st.L);
  if(st.k<=0||st.welle>N)return ev;
  if(st.pause>0){st.pause-=dt;if(st.pause<=0)ev.push(['welle',st.welle]);return ev;}
  st.spawn-=dt;
  if(st.rest>0&&st.spawn<=0&&st.s.length<KP_MAXGEGNER){st.s.push(kpGegner(st,rnd));st.rest--;
    st.spawn=Math.max(10,(62-9*Math.min(st.welle,5))/(0.5+0.25*st.nW));}
  const bleiben=[];
  for(const s of st.s){
    if(s.typ==null){s.typ='s';s.frost=s.frost||0;}   // von außen gesetzte Gegner (Prüfstand)
    const v=s.v*dt;
    if(kpKriechen(st,s,v)){st.k-=KP_TYPEN[s.typ].schaden;ev.push(['kristall',s.x,s.y,KP_TYPEN[s.typ].schaden]);continue;}
    bleiben.push(s);}
  st.s=bleiben;
  for(const j in st.w){const p=st.w[j];if(p.cool>0){p.cool-=dt;continue;}
    let best=null,bd=KP_REICH;
    for(const s of st.s){const d=Math.hypot(s.x-p.x,s.y-p.y);if(d<bd){bd=d;best=s;}}
    if(best){p.zaps++;best.hp-=1;p.cool=KP_COOL;ev.push(['zap',j,best.x,best.y]);
      if(best.hp<=0){p.pkt++;st.s.splice(st.s.indexOf(best),1);ev.push(['weg',j,best.x,best.y,best.typ]);}}}
  if(st.k<=0){st.k=0;ev.push(['verloren']);return ev;}
  if(st.rest<=0&&!st.s.length){
    if(st.welle>=N){st.welle++;ev.push(['gewonnen']);}
    else{st.welle++;st.rest=kpWelleRest(st,st.welle);st.pause=KP_PAUSE;ev.push(['geschafft',st.welle-1]);}}
  return ev;
}
// ── Hiebe (Z67, Swingtimer): Ist ein Held nah, füllt sich der Ring des Gegners (s.sw von 0 bis Takt). Am Ende trifft
//    der Hieb jeden Helden in Reichweite, der nicht gerade geschont ist, und stößt ihn zurück. Eis und Halt stoppen den Ring,
//    Frost bremst ihn. Berührung kostet nur noch wenig (KP_KONTAKT), damit das Ausholen die Gefahr ist, die man liest.
const kpHiebDaten=s=>KP_HIEB[s.typ==='b'?'b':s.typ==='g'?'g':s.k]||KP_HIEB.s1;
const kpHiebTyp=s=>KP_HTYPEN[s.typ==='b'?'b':s.typ==='g'?'g':s.k]||KP_HTYPEN.s1;
const kpHiebWeite=s=>KP_WR+kpHiebTyp(s).r+kpHiebDaten(s).r;
// Füllstand 0…1 (Host aus s.sw, Gast aus der Netzstufe s.swq)
const kpSwingQ=s=>s.swq!=null?s.swq:s.sw>0?Math.min(1,s.sw/(kpHiebDaten(s).t*KP_HIEB_T)):0;
// Rückzug (Z123): angeschlagen zum nächsten Heiler, bis es wieder reicht. Rückgabe true = läuft zurück
function kpRueckzug(st,s,K,heiler,f,dt){
  const q=s.hp/s.max;if(q>=(s.flieht?KP_RUECK_SATT:K.rueck)){s.flieht=0;return false;}
  let z=null,bd=KP_RUECK_WEIT;for(const o of heiler){if(o===s||o.hp<=0)continue;const d=Math.hypot(o.x-s.x,o.y-s.y);if(d<bd){bd=d;z=o;}}
  if(!z){s.flieht=0;return false;}
  s.flieht=1;if(bd>KP_HTYPEN.y.heilR*0.6)kpBeweg(st,s,(z.x-s.x)/bd*s.v*f*dt,(z.y-s.y)/bd*s.v*f*dt,0);return true;}
function kpHieb(st,s,T,f,dt,ev,lebt){
  const H=kpHiebDaten(s),weite=KP_WR+T.r+H.r,takt=H.t*KP_HIEB_T;let nah=false;
  for(const j in st.w){const p=st.w[j];if(!lebt(p))continue;const d=Math.hypot(p.x-s.x,p.y-s.y);
    if(d<KP_WR+T.r&&!(p.unv>0))p.lp-=(s.dps||T.dps)*KP_KONTAKT/60*dt*(f>0?1:0.5);
    if(d<weite+24)nah=true;}
  if(!nah){s.sw=Math.max(0,(s.sw||0)-2*dt);return;}
  if(s.offen>0)return;
  s.sw=(s.sw||0)+dt*f;if(s.sw<takt)return;
  s.sw=0;if(T.front)s.offen=KP_SCHILD_OFFEN;const k=H.k*KP_HIEB_K*Math.pow(s.hw||1,KP_HIEB_WACHS)*(st.L.hiebF||1);   // hiebF: Level-Faktor (I-4: Lernkarte, Boss milder)
  for(const j in st.w){const p=st.w[j];if(!lebt(p)||p.unv>0)continue;const dx=p.x-s.x,dy=p.y-s.y,d=Math.hypot(dx,dy);if(d>=weite)continue;
    p.lp-=k;p.unv=KP_UNV;const l=d||1;kpBeweg(st,p,dx/l*KP_RUECK,dy/l*KP_RUECK,KP_WR);kpAusKristall(p);ev.push(['hieb',j,Math.round(s.x),Math.round(s.y),Math.round(k)]);}
}
// Ausweicher (Z67): kommt ein Held in seine Angriffsweite, springt er zurück (nicht durch Felsen, nicht aus dem Feld),
//   danach Abklingzeit, in der man ihn fängt. Flächen (Frost, Kettenblitz, Funkenwurf) treffen ihn wie jeden.
function kpWeichen(st,s,ev,lebt){
  if(s.wcd>0)return;
  for(const j in st.w){const p=st.w[j];if(!lebt(p))continue;const dx=s.x-p.x,dy=s.y-p.y,d=Math.hypot(dx,dy);if(d>=kpReichH(p)+4)continue;
    const l=d||1,kx=KP_W/2,ky=KP_H/2;let ux=dx/l,uy=dy/l;
    if(Math.hypot(s.x+ux*KP_WEICH_WEIT-kx,s.y+uy*KP_WEICH_WEIT-ky)<Math.hypot(s.x-kx,s.y-ky)){   // nicht zum Kristall hin: quer, weg vom Kristall
      const qx=-uy,qy=ux,seite=(qx*(s.x-kx)+qy*(s.y-ky))>=0?1:-1;ux=qx*seite;uy=qy*seite;}
    const R=kpR(st),[nx,ny]=kpFreiPunkt(st,Math.max(R[0]+12,Math.min(R[2]-12,s.x+ux*KP_WEICH_WEIT)),Math.max(R[1]+12,Math.min(R[3]-12,s.y+uy*KP_WEICH_WEIT)));
    ev.push(['weicht',Math.round(s.x),Math.round(s.y),Math.round(nx),Math.round(ny)]);s.x=nx;s.y=ny;s.wcd=KP_WEICH_CD;s.sw=0;return;}
}
function kpSchrittHeld(st,ein,dt,rnd){
  const ev=[],L=st.L;st.n++;
  const lebt=p=>p.held&&p.tot<=0;
  // Helden laufen (auch in Pausen): Richtung (Tastatur) oder Laufziel (Finger/Maus), Felsen bremsen
  for(const j in st.w){const p=st.w[j],e=ein[j];
    if(p.x!=null)kpAusKristall(p);   // Kristall als Hindernis: wer (aus welchem Grund auch immer) im Kristall steht, kommt an den Rand
    if(p.tot>0){p.tot-=dt;if(p.tot<=0){p.tot=0;p.lp=kpLpMax(p);kpRueckkehr(st,p);ev.push(['zurueck',j]);}continue;}
    if(!p.held||!e)continue;
    const tm=kpTempo(st,p)*dt;
    if(e.r){const l=Math.hypot(e.r[0],e.r[1]);if(l>0.01)kpBewegH(st,p,e.r[0]/l*tm,e.r[1]/l*tm);}
    else if(e.z){const [zx,zy]=kpZielAussen(p,e.z[0],e.z[1]),dx=zx-p.x,dy=zy-p.y,d=Math.hypot(dx,dy),s=Math.min(d,tm);if(d>1)kpBewegH(st,p,dx/d*s,dy/d*s,[zx,zy]);}}
  const N=kpWellenZahl(L);
  if(st.k<=0||st.welle>N)return ev;
  // Heldenwahl vor der ersten Welle: wartet, bis alle gewählt haben (höchstens 20 s, dann der erste freie)
  if(st.phase==='held'){
    st.wahlBis-=dt;
    const offen=Object.keys(st.w).filter(j=>!st.w[j].held);
    if(!offen.length||st.wahlBis<=0){offen.forEach(j=>kpHeldSetzen(st,j,st.frei[0]));st.phase='spiel';ev.push(['helden']);}
    return ev;
  }
  // Abklingzeiten laufen immer (auch in der Pause)
  for(const j in st.w){const p=st.w[j];for(let f=0;f<3;f++)if(p.cd[f]>0)p.cd[f]=Math.max(0,p.cd[f]-dt);if(p.acool>0)p.acool-=dt;if(p.unv>0)p.unv-=dt;if(p.glueh>0)p.glueh-=dt;}
  for(const k in st.buff)if(typeof st.buff[k]==='number'&&!/Mehr$/.test(k)&&st.buff[k]>0)st.buff[k]=Math.max(0,st.buff[k]-dt);
  // Heilquelle wirkt immer (auch in der Pause)
  const qw=kpAufwWert(st,'quelle');
  if(qw)for(const j in st.w){const p=st.w[j];if(lebt(p)&&kpNahK(p,KP_AUFW.quelle.r))p.lp=Math.min(kpLpMax(p),p.lp+qw/60*dt);}
  if(st.probe){kpProbeSchritt(st,dt,ev,lebt);return ev;}
  if(st.pause>0){
    // Bereit-Gate: haben alle Kinder „bereit“ getippt, geht es nach 2 s weiter
    const ids=Object.keys(st.w);if(ids.length&&ids.every(j=>st.bereit[j]))st.pause=Math.min(st.pause,120);
    st.pause-=dt;if(st.pause<=0){st.bereit={};ev.push(['welle',st.welle]);
      kpWelleStart(st,st.welle);st.kVor=st.k;         // Tore, die in der Pause aufgingen, zählen schon · kVor: Kristall zu Wellenbeginn
      kpAltarStart(st,ev);kpNesterStart(st,ev);
      const d=!L.wild&&L.wellen[st.welle-1];
      if(d&&d.boss){kpBossNeu(st,d.boss,d.hpW).forEach(b=>st.s.push(b));st.boss=1;ev.push(['boss',d.boss.name||'Boss']);}}
    return ev;}
  kpAltarSchritt(st,dt,ev,lebt);
  // Nachschub in Trupps, Tor für Tor reihum (jedes Tor gleich viele)
  st.spawn-=dt;const cap=L.maxGegner||KP_MAXGEGNER;
  if(st.rest>0&&st.spawn<=0&&st.s.length<cap){
    let n=1,tor=-1;const dz=!L.wild&&L.wellen[st.welle-1];
    if(dz&&dz.zange){n=kpZangeTrupps(st,rnd);if(!n)st.rest=0;}   // Zange (Probespiel): jedes Tor schickt seinen Trupp im selben Schritt
    else{if(!L.wild){tor=kpTorNaechstes(st);if(tor<0){st.rest=0;n=0;}else{n=Math.min(st.torRest[tor],1+Math.floor(rnd()*(L.trupp||1)));st.torRest[tor]-=n;}}
      for(let i=0;i<n;i++)st.s.push(kpGegner(st,rnd,tor,i));}
    st.rest-=n;
    // Belagerung: die Welle verteilt sich über L.spawnDauer Sekunden, unabhängig von der Spielerzahl
    st.spawn=L.spawnDauer?L.spawnDauer*60/Math.max(1,st.restStart||1)*Math.max(1,n):
      L.wild||!L.takt?Math.max(10,(62-9*Math.min(st.welle,5))/(0.5+0.25*st.nW)):L.takt*1.5/(1+0.25*st.nW)*Math.max(1,n);
  }
  // Zonen (Eisfeld, Bollwerk) altern
  // Spucker-Kleckse landen: wer noch im Kreis steht, verliert Leben (nicht in der Schonzeit)
  for(const z of st.zonen)if(z[0]==='spuck'&&z[4]-dt<=0)for(const j in st.w){const p=st.w[j];
    if((z[6]==null||z[6]===j)&&lebt(p)&&!(p.unv>0)&&Math.hypot(p.x-z[1],p.y-z[2])<z[3]+KP_WR){const k=z[5]||10;p.lp-=k;p.unv=KP_UNV;ev.push(['hieb',j,z[1],z[2],k]);}}
  st.zonen=st.zonen.filter(z=>(z[4]-=dt)>0);
  st.neu=st.neu||[];             // Kinder von Teilern/Bossen (auch aus Fähigkeiten zwischen zwei Schritten)
  const kaR=kpAufwWert(st,'kaelte','r'),kaW=kpAufwWert(st,'kaelte');
  // Gegner: Läufer ziehen zum Kristall, Jäger zum nächsten Helden in Reichweite (Z43). Berührung kostet Helden Leben;
  // im Kristall kosten sie Kristall-Leben (nicht im Kristallschild).
  const bleiben=[],K=kpKlug(st),trommler=st.s.filter(s=>s.k==='d'&&s.hp>0&&!(s.eis>0)),heiler=K&&K.rueck?st.s.filter(s=>s.k==='y'&&s.hp>0):[];
  let beute=null;   // Rudel: der angeschlagenste Held (Lebensanteil unter KP_RUDEL_AB), für alle Jäger derselbe
  if(K&&K.rudel){let q=KP_RUDEL_AB;for(const j in st.w){const p=st.w[j];if(lebt(p)&&p.lp/kpLpMax(p)<q-1e-9){q=p.lp/kpLpMax(p);beute=j;}}}
  for(const s of st.s){
    if(s.hp<=0)continue;
    if(s.k==='n'){kpNestSchritt(st,s,dt,ev,lebt);bleiben.push(s);continue;}
    if(s.k==='c'){kpSpiegelSchritt(st,s,dt,ev);bleiben.push(s);continue;}
    let f=1;if(s.eis>0){s.eis-=dt;f=0;}else if(s.frost>0){s.frost-=dt;f=0.6;}
    for(const z of st.zonen)if(Math.hypot(s.x-z[1],s.y-z[2])<z[3]){if(z[0]==='halt'&&s.typ!=='b')f=0;else if(z[0]==='eis')f=Math.min(f,0.4);}
    if(kaW&&Math.hypot(s.x-KP_W/2,s.y-KP_H/2)<kaR)f*=1-kaW;
    const T=KP_HTYPEN[s.k]||KP_HTYPEN.s1;
    if(trommler.length&&f>0&&!T.trommel&&s.typ!=='b'&&s.typ!=='g'&&trommler.some(o=>Math.hypot(o.x-s.x,o.y-s.y)<KP_HTYPEN.d.trommel))f*=KP_HTYPEN.d.takt;
    if(K&&K.boss&&s.typ==='b'&&s.hp<s.max*0.5)f*=KP_BOSS_WUT;
    if(s.wcd>0)s.wcd-=dt;
    if(T.weich&&f>0)kpWeichen(st,s,ev,lebt);
    if(T.heilR&&f>0&&(s.hcd=(s.hcd==null?T.heilTakt*0.5:s.hcd)-dt*f)<=0){s.hcd=T.heilTakt;let n=0;   // Heiler: Nachbarn (und sich selbst) heilen, nicht Bosse
      for(const o of st.s)if(o.hp>0&&o.hp<o.max&&o.typ!=='b'&&o.typ!=='g'&&o.k!=='n'&&(o===s||o.typ!=='y')&&Math.hypot(o.x-s.x,o.y-s.y)<T.heilR){o.hp=Math.min(o.max,o.hp+o.max*T.heilQ);n++;}
      if(n)ev.push(['gheil',Math.round(s.x),Math.round(s.y),T.heilR]);}
    if(s.spFrei>0)s.spFrei-=dt;
    if(s.spT>0){const q=st.w[s.spJ];s.spT-=dt;if(s.spT<=0||!q||!lebt(q)||Math.hypot(q.x-s.x,q.y-s.y)>KP_SPOTT_WEIT)kpSpottEnde(s);}
    let jz=null;
    if(T.jagd&&!st.ohneJagd){let bd=KP_JAGD;for(const j in st.w){const p=st.w[j];if(!lebt(p))continue;const d=Math.hypot(p.x-s.x,p.y-s.y);if(d<bd){bd=d;jz=j;}}
      if(beute&&lebt(st.w[beute])){const p=st.w[beute];if(Math.hypot(p.x-s.x,p.y-s.y)<KP_JAGD*K.rudel)jz=beute;}}
    if(s.spT>0)jz=s.spJ;
    s.ziel=jz;
    // Spucker (Zero 21.12.: „sollen auch die Spieler abschießen und sich schlau bewegen“): Steht ein Held in T.ziel, nimmt er
    // ihn, sonst den Kristall, sobald er fern vor ihm steht. Kommt ein Held näher als T.kite, weicht er aus (weg vom Helden, nicht
    // in den Kristall hinein). Alle T.schuss Schritte spuckt er: in den Kristall sofort 1 Leben; auf einen Helden als Klecks, der
    // nach KP_SPUCK_FLUG Schritten dort landet, wo der Held beim Spucken stand (Warnkreis als Zone; wer weiterläuft, weicht aus).
    const dK=Math.hypot(s.x-KP_W/2,s.y-KP_H/2);let hz=null;
    if(T.fern&&!jz){let bd=T.ziel;for(const j in st.w){const p=st.w[j];if(!lebt(p))continue;const d=Math.hypot(p.x-s.x,p.y-s.y);if(d<bd){bd=d;hz=p;}}}
    const steht=!!(T.fern&&!jz&&(dK<=T.fern||hz));
    if(steht){
      if(hz&&f>0&&Math.hypot(hz.x-s.x,hz.y-s.y)<T.kite){const l=Math.hypot(s.x-hz.x,s.y-hz.y)||1;let mx=(s.x-hz.x)/l,my=(s.y-hz.y)/l;
        const rx=(s.x-KP_W/2)/(dK||1),ry=(s.y-KP_H/2)/(dK||1),q=mx*rx+my*ry;if(dK<T.fern&&q<0){mx-=q*rx;my-=q*ry;}   // nicht zum Kristall hin
        kpBeweg(st,s,mx*s.v*f*dt,my*s.v*f*dt,0);}
      if(f>0&&(s.fcd=(s.fcd==null?T.schuss*0.5:s.fcd)-dt*f)<=0){s.fcd=T.schuss;
        if(hz){st.zonen.push(['spuck',Math.round(hz.x),Math.round(hz.y),KP_SPUCK_R,KP_SPUCK_FLUG,Math.round(T.spuck*Math.pow(s.hw||1,KP_HIEB_WACHS))]);
          ev.push(['spuck',Math.round(s.x),Math.round(s.y),Math.round(hz.x),Math.round(hz.y)]);}
        else{const ex=KP_W/2+(s.x-KP_W/2)/(dK||1)*KP_KR,ey=KP_H/2+(s.y-KP_H/2)/(dK||1)*KP_KR;
          ev.push(['spuck',Math.round(s.x),Math.round(s.y),Math.round(ex),Math.round(ey)]);
          if(!(st.buff.kschild>0)){st.k-=1;ev.push(['kristall',ex,ey,1]);}else ev.push(['schild',ex,ey]);}}}
    else if(!jz&&heiler.length&&s.k!=='y'&&s.typ!=='b'&&s.typ!=='g'&&kpRueckzug(st,s,K,heiler,f,dt)){}   // Lücke im Druck ist gewollt: er kommt geheilt wieder
    else if(jz){const p=st.w[jz];if(Math.hypot(p.x-s.x,p.y-s.y)>KP_WR+T.r-1){const offen=st.offen||kpSicht(st,s.x,s.y,p.x,p.y);kpZiehen(st,s,p.x,p.y,offen?null:kpHeldFluss(st,jz),s.v*f*dt,offen);}}
    else if(kpKriechen(st,s,s.v*f*dt)){
      const sch=s.klein?KP_TEILBOSS_K:T.k;     // Teilbosse (Spaltermutter, Schattenschleim) kosten weniger als der ganze Boss
      if(!(st.buff.kschild>0)){st.k-=sch;ev.push(['kristall',s.x,s.y,sch]);}else ev.push(['schild',s.x,s.y]);
      continue;}
    if(T.front)kpSchildDrehen(st,s,f,dt,lebt);
    kpHieb(st,s,s.typ==='b'||s.typ==='g'?kpHiebTyp(s):T,f,dt,ev,lebt);
    if(K&&K.boss&&s.typ==='b'&&f>0){const wut=s.hp<s.max*0.5;   // klügere Bosse (Z123): Brocken auf den nächsten Helden, Wut ab der Hälfte
      if((s.bT=(s.bT==null?K.boss*0.6:s.bT)-dt*(wut?2:1))<=0){let z=null,bd=KP_BOSS_BROCKEN_WEIT;for(const j in st.w){const p=st.w[j];if(!lebt(p))continue;const d=Math.hypot(p.x-s.x,p.y-s.y);if(d<bd){bd=d;z=p;}}
        s.bT=K.boss*(s.klein?2:1);if(z){const x=Math.round(z.x),y=Math.round(z.y);st.zonen.push(['spuck',x,y,KP_BOSS_BROCKEN_R,55,Math.round(kpLpMax(z)*KP_BOSS_BROCKEN)]);ev.push(['spuck',Math.round(s.x),Math.round(s.y),x,y]);}}}
    if(s.wurf){s.wurfT-=dt;if(s.wurfT<=0){s.wurfT=s.wurf;
      for(let i=0;i<2;i++){const c=kpGegnerTyp(st,s.wurfTyp||'s1',s.x+(i?6:-6),s.y,s.tor,L.tempo+0.1,(L.wellen&&L.wellen[st.welle-1]&&L.wellen[st.welle-1].hpW)||1);st.neu.push(c);}ev.push(['wurf',s.x,s.y]);}}
    bleiben.push(s);}
  st.s=bleiben;
  // Gold für Anwesenheit: alle 3 s für jeden Helden 1 (auch gefallene, Z43 gleich verteilt)
  if((st.goldT+=dt)>=180){st.goldT-=180;for(const j in st.w)if(st.w[j].held)st.w[j].gold+=1;}
  // Helden: Trank, Fallen (Auszeit fest 20 s, Z43), Grundangriff, Gewitter
  for(const j in st.w){const p=st.w[j];if(!lebt(p))continue;
    if(p.lp<kpLpMax(p)*0.3&&p.trank>0){p.trank--;p.lp=Math.min(kpLpMax(p),p.lp+KP_TRANK_HEIL);ev.push(['trank',j]);
      if(!p.trank){const i=p.items.indexOf('trank');if(i>=0)p.items.splice(i,1);}}
    if(p.lp<=0){
      if((kpHat(p,'laterne2')||kpHat(p,'phoenix')||(st.L.markt&&kpHat(p,'donner')))&&p.schutzW!==st.welle){p.schutzW=st.welle;p.lp=kpLpMax(p)*0.5;ev.push(['schutz',j,p.x,p.y]);}
      else{p.lp=0;p.tot=KP_AUSZEIT;st.auszeiten++;ev.push(['faellt',j,p.x,p.y]);continue;}}
    // Phönixschutz (Stufe 4.3): einmal je Welle, schon unter 35 % Leben: 70 % Leben, kurz unverwundbar, Gegner ringsum weg
    if(kpHat(p,'phoenix')&&p.lp<kpLpMax(p)*KP_PHOENIX_Q&&p.schutzW!==st.welle){p.schutzW=st.welle;p.lp=kpLpMax(p)*KP_PHOENIX_LP;p.unv=Math.max(p.unv||0,60);
      for(const s of st.s)if(s.hp>0&&s.typ!=='b'&&!s.boss&&Math.hypot(s.x-p.x,s.y-p.y)<KP_PHOENIX_R)kpZurueck(st,s,40,p);ev.push(['schutz',j,p.x,p.y]);}
    if(p.gew>0){p.gew-=dt;if((p.gewT-=dt)<=0){const F=KP_HELDEN.kette.f[2];p.gewT=F.takt;
      const leb=st.s.filter(s=>s.hp>0);if(leb.length){const s=leb[Math.floor(rnd()*leb.length)];kpTreffer(st,j,s,kpFaehSchaden(st,p,kpWert(F.sch,p.rang[2])),ev);ev.push(['blitz',j,s.x,s.y]);}}}
    if(p.acool>0)continue;
    const H=KP_HELDEN[p.held],Ga=H.a,ziel=kpZielH(st,p,kpReichH(p));
    if(!ziel)continue;
    p.angr++;let d=kpSchadenH(st,p);if((kpHat(p,'ring')||kpHat(p,'donner')||kpHat(p,'phoenix'))&&p.angr%4===0)d*=2;   // Donnerklinge trägt Ring und Klinge in sich
    kpTreffer(st,j,ziel,d,ev,1);
    if(Ga.lang||kpHat(p,'amulett')||kpHat(p,'phoenix')||kpHat(p,'eiswind'))ziel.frost=Math.max(ziel.frost||0,Ga.lang||60);
    // zap mit Nummer n (CP 1): 0 = Hauptziel, 1, 2 … = Neben- und Sprungziele in Trefferfolge
    ev.push(['zap',j,Math.round(ziel.x),Math.round(ziel.y),0]);
    if(Ga.spott)kpSpott(st,j,ziel,ev);
    const hit=new Set([ziel]);
    // Funkenschmied: Nebentreffer an den nächsten Gegnern um das Hauptziel
    if(Ga.flaeche){const F=Ga.flaeche,dz=s=>Math.hypot(s.x-ziel.x,s.y-ziel.y),fr=F.r*kpStaerkeF(p,'weite');   // Reichweite weitet auch die Fläche
      st.s.filter(s=>s.hp>0&&!hit.has(s)&&dz(s)<fr).sort((a,b)=>dz(a)-dz(b)).slice(0,F.n).forEach(s=>{hit.add(s);kpTreffer(st,j,s,d*F.f,ev,1);ev.push(['zap',j,Math.round(s.x),Math.round(s.y),hit.size-1]);});}
    // Sprünge: Kettenkapitän eigene Folge (Sturmklinge macht sie stärker), andere Helden mit Sturmklinge ein Sprung mit halber Kraft
    if(kpHat(p,'eiswind')&&p.angr%KP_EISWIND.jede===0){for(const s of st.s)if(s.hp>0&&s!==ziel&&!kpGegnerBoss(s)&&Math.hypot(s.x-ziel.x,s.y-ziel.y)<KP_EISWIND.r){kpTreffer(st,j,s,d*KP_EISWIND.sch,ev,1);s.frost=Math.max(s.frost||0,KP_EISWIND.frost);}
      ev.push(['eiswelle',Math.round(ziel.x),Math.round(ziel.y),KP_EISWIND.r]);}
    const kl=kpHat(p,'klinge')||kpHat(p,'donner')||kpHat(p,'eiswind'),spr=Ga.sprung?Ga.sprung.map(f=>kl?f+0.2:f):kl?[0.5]:[];let von=ziel;
    for(const f of spr){let nb=null,nd=60;for(const s of st.s){if(s.hp<=0||hit.has(s))continue;const dd=Math.hypot(s.x-von.x,s.y-von.y);if(dd<nd){nd=dd;nb=s;}}
      if(!nb)break;hit.add(nb);kpTreffer(st,j,nb,d*f,ev,1);ev.push(['zap',j,Math.round(nb.x),Math.round(nb.y),hit.size-1]);von=nb;}
    if(Ga.heil&&(p.heilN=(p.heilN|0)+1)%Ga.heil.jede===0)kpHeilGrund(st,j,p,Ga.heil,ev);
    p.acool=Ga.cd/(p.glueh>0?2:1)*(st.s.some(s=>s.k==='w'&&s.hp>0&&!(s.eis>0)&&Math.hypot(s.x-p.x,s.y-p.y)<KP_HTYPEN.w.fluch)?KP_HTYPEN.w.lahm:1);   // Hexer
  }
  if((st.aufw.kaelte|0)>=KP_EISWELLE.ab&&(st.ewT=(st.ewT==null?KP_EISWELLE.takt:st.ewT)-dt)<=0){st.ewT=KP_EISWELLE.takt;const r=kaR+KP_EISWELLE.weit;
    for(const s of st.s)if(s.hp>0&&s.k!=='c'&&s.k!=='n'&&Math.hypot(s.x-KP_W/2,s.y-KP_H/2)<r){if(kpGegnerBoss(s))s.frost=Math.max(s.frost||0,90);else s.eis=Math.max(s.eis||0,KP_EISWELLE.eis);}
    ev.push(['eiswelle',KP_W/2,KP_H/2,r]);}
  // Kristallblitz (Aufwertung): trifft im Takt den nächsten Gegner im Wirkkreis; Schaden wächst mit den Wellen
  const bw=kpAufwWert(st,'blitz');
  if(bw&&(st.kbT-=dt)<=0){st.kbT=KP_AUFW.blitz.takt;const s=kpNaechster(st,KP_W/2,KP_H/2,KP_AUFW.blitz.r);
    if(s){const d=!L.wild&&L.wellen[st.welle-1];kpTreffer(st,null,s,bw*((d&&d.hpW)||1),ev);ev.push(['kblitz',s.x,s.y]);}}
  st.s=st.s.filter(s=>s.hp>0).concat(st.neu);st.neu=[];
  st.boss=st.s.some(s=>s.boss)?1:0;
  if(st.k<=0){st.k=0;ev.push(['verloren']);return ev;}
  if(st.rest<=0&&(!st.s.length||kpNurNester(st))){st.s=[];
    if(st.welle>=N){st.welle++;ev.push(['gewonnen']);}
    else{const d=!L.wild&&L.wellen[st.welle-1];
      st.kVerlust=Math.max(0,(st.kVor==null?st.k:st.kVor)-st.k);
      if(L.torWahl&&KP_TOR_ZOLL)for(const j in st.w)if(st.w[j].held)st.w[j].gold+=KP_TOR_ZOLL*Math.max(0,kpTorZaehlt(st)-st.torMin)*st.welle;   // Torzoll (Versuch)
      const minus=st.torMinus|0,soll=kpTorZahl(st,st.welle+1)+minus;st.torMinus=Math.min(st.torZu|0,Math.max(0,soll-KP_NEST.torMin));st.torZu=0;   // Nester: zerstörte schließen ein Tor der nächsten Welle
      kpToreWuerfeln(st,soll-st.torMinus);kpZangeLage(st,st.welle+1);   // neue Lage: steht die ganze Pause über fest (Ankündigung)
      st.welle++;kpWelleStart(st,st.welle);st.pause=L.lauf?(d&&d.boss?KP_UEBERGANG_BOSS:KP_UEBERGANG):(d&&d.pause)||L.pause||KP_PAUSE;st.bereit={};
      ev.push(['geschafft',st.welle-1]);st.al=null;for(const j in st.w)kpAngebotNeu(st,j);   // neue Angebote beim Händler
      if(L.wachsen&&st.welle-1===KP_PROBE.nach)kpProbeStart(st,ev);
      if(L.haendler&&(st.welle===L.haendler.ab+1||st.welle===L.haendler.bis+1))ev.push(['haendler',st.welle===L.haendler.ab+1?1:0]);}   // Probespiel: Händler kommt oder geht
  }
  return ev;
}
