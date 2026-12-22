/* ═ Kristallwacht · Bots (Datei 5 von 8, Reihenfolge in build.py JS_ORDER). Laufziel, Käufe und Fähigkeiten der Bots (auch für die Simulation).
   Rein: kein DOM, kein Netz, kein Spielzustand außerhalb von st. Node-Proben lesen alle Teile über _tests/_koop_quelle.js. */
// ── Bot-Verstand (rein, auch für die Simulation)
// Laufziel: die offenen Tore verteilen sich reihum auf die Helden; der Bot steht in Reichweite vor seinem Gegner,
// kristallseitig. Wer gejagt wird, kämpft zuerst gegen seine Jäger. Ohne Tore (Wilde Wache): Sektoren um den Kristall.
// Probespiel: Händler und Rückkehr. plan (nur Prüfstand, ohne Angabe die Regel des Spiels):
//   ohneHaendler = nie hingehen · ausflug = in der Pause vor der Rückkehr-Welle zum Händler · draussen = in der Rückkehr-Welle beim Händler bleiben
//   zange: 'teilen' | 'zusammen' (ohne Angabe teilen). Regel: hin, wenn der Kauf geht und es ruhig ist (Pause oder kein Gegner nah am Kristall),
//   in der Rückkehr-Welle nicht hin; wer dort steht, kämpft wieder um den Kristall.
function kpBotHaendler(st,j,plan){const H=kpHaendler(st),p=st.w[j];if(!H||!p||!p.held||p.tot>0)return null;plan=plan||{};
  const d=st.L.wellen[st.welle-1]||{},kampf=st.pause<=0;
  if(d.rueck){if(kampf)return plan.draussen?[H.x,H.y]:null;if(plan.ausflug)return [H.x,H.y];}
  if(plan.ohneHaendler||kpHat(p,H.ware)||kpHat(p,H.rezept.wird)||p.gold<H.preis||d.rueck)return null;
  if(kampf&&st.s.some(s=>s.hp>0&&Math.hypot(s.x-KP_W/2,s.y-KP_H/2)<100))return null;
  return [H.x,H.y];}
// Stufe 4.3: Ein Bot geht zum Markt, wenn ein Rezept nur noch ein Teil braucht und das Gold reicht; nicht, wenn Gegner am Kristall sind
function kpBotMarktWahl(st,j){const p=st.w[j];return KP_REZEPT_LISTE.find(id=>{const A=kpRezeptAngebot(st,j,id);return A&&p.gold>=A.preis;})||null;}
// die nächste Sache der Kaufliste, wenn ein Platz frei ist und das Gold reicht (mit Markt kauft der Bot sie beim Händler)
function kpBotSache(st,j){const p=st.w[j],id=kpBotWunsch(st,j);return id&&p.gold>=KP_ITEMS[id].preis?id:null;}
function kpBotMarkt(st,j,plan){const M=kpMarkt(st),p=st.w[j];if(!M||!p||!p.held||p.tot>0||(plan&&plan.ohneHaendler)||!(kpBotMarktWahl(st,j)||kpBotSache(st,j)||kpBotWurf(st,j)))return null;
  if(st.pause<=0&&st.s.some(s=>s.hp>0&&Math.hypot(s.x-KP_W/2,s.y-KP_H/2)<100))return null;
  return [M.x,M.y];}
// Bots halten Abstand zu geschlossenen Nestern (sonst wecken sie die Wächter aus Versehen); der Nestjäger des Prüfstands nicht
function kpBotZiel(st,j,klug,plan){const z=kpBotZielRoh(st,j,klug,plan);if(!z||(plan&&plan.nest===j))return z;
  const n=st.s.find(s=>s.k==='n'&&!s.wach&&Math.hypot(z[0]-s.x,z[1]-s.y)<KP_NEST.nah+8);if(!n)return z;
  let dx=z[0]-n.x,dy=z[1]-n.y,d=Math.hypot(dx,dy);if(d<1){dx=KP_W/2-n.x;dy=KP_H/2-n.y;d=Math.hypot(dx,dy)||1;}
  return kpFreiPunkt(st,n.x+dx/d*(KP_NEST.nah+10),n.y+dy/d*(KP_NEST.nah+10));}
function kpBotZielRoh(st,j,klug,plan){
  const ids=Object.keys(st.w),n=Math.max(1,ids.length),k=Math.max(0,ids.indexOf(j)),mx=KP_W/2,my=KP_H/2,p=st.w[j];
  if(st.probe&&p&&p.held&&!(p.tot>0)){const fl=kpProbeFlucht(st,j,klug);if(fl)return fl;}
  if(plan&&plan.nest===j&&p&&p.held&&!(p.tot>0)&&p.lp>kpLpMax(p)*0.4){const n=st.s.find(s=>s.k==='n'&&s.hp>0);   // nur Prüfstand: dieser Bot greift Nester an
    if(n&&!st.s.some(s=>s.k!=='n'&&s.hp>0&&Math.hypot(s.x-p.x,s.y-p.y)<kpReichH(p))){const r=Math.min(KP_NEST.nah-6,kpReichH(p)*0.8),dx=p.x-n.x,dy=p.y-n.y,d=Math.hypot(dx,dy)||1;return [n.x+dx/d*Math.min(r,d),n.y+dy/d*Math.min(r,d)];}}
  if(st.L&&st.L.haendler){const hz=kpBotHaendler(st,j,plan);if(hz)return hz;}
  if(st.L&&st.L.markt){const mz=kpBotMarkt(st,j,plan);if(mz)return mz;}
  // Zero 16.12.: die Torlage ist verborgen, auch für Bots. Sie teilen sich das Feld in Sektoren um den Kristall und
  // sehen nur Gegner, die schon da sind (s.tor wird nicht gelesen).
  const dk=s=>Math.hypot(s.x-mx,s.y-my);
  const leb=st.s.filter(s=>s.hp>0&&s.k!=='u'&&s.k!=='n'&&(s.k!=='c'||s.j===j));
  if(!leb.length){                                   // Wartepunkt: im eigenen Sektor nah am Kristall
    const a=(k+0.5)/n*Math.PI*2;return kpFreiPunkt(st,mx+Math.cos(a)*60,my+Math.sin(a)*60);}
  if(klug&&st.held&&p&&p.held&&p.tot<=0){let bed=null,bq=KP_BOT_WEICH;
    for(const s of leb){const q=kpSwingQ(s);if(q<=bq)continue;if(Math.hypot(p.x-s.x,p.y-s.y)<kpHiebWeite(s)+6){bed=s;bq=q;}}
    if(bed){const w=kpHiebWeite(bed)+12,dx=p.x-bed.x,dy=p.y-bed.y,d=Math.hypot(dx,dy)||1;
      const R=kpR(st);return kpFreiPunkt(st,Math.max(R[0]+KP_WR,Math.min(R[2]-KP_WR,bed.x+dx/d*w)),Math.max(R[1]+KP_WR,Math.min(R[3]-KP_WR,bed.y+dy/d*w)));}}
  // Einschlägen ausweichen (Spucker, Bosse): steht er im Warnkreis, den kürzesten Weg hinaus
  if(klug&&p&&p.held&&!(p.tot>0)){const z=st.zonen.find(z=>z[0]==='spuck'&&(z[6]==null||z[6]===j)&&Math.hypot(p.x-z[1],p.y-z[2])<z[3]+KP_WR+2);
    if(z){const dx=p.x-z[1]||0.1,dy=p.y-z[2]||0.1,d=Math.hypot(dx,dy),w=z[3]+KP_WR+12,R=kpR(st);
      return kpFreiPunkt(st,Math.max(R[0]+KP_WR,Math.min(R[2]-KP_WR,z[1]+dx/d*w)),Math.max(R[1]+KP_WR,Math.min(R[3]-KP_WR,z[2]+dy/d*w)));}}
  let pool=leb;
  if(klug){
    const jagt=leb.filter(s=>s.ziel===j);
    const mein=leb.filter(s=>{if(dk(s)<70)return true;const a=(Math.atan2(s.y-my,s.x-mx)+Math.PI*2)%(Math.PI*2);return Math.floor(a/(Math.PI*2)*n)===k;});
    if(jagt.length)pool=jagt;else if(mein.length)pool=mein;
    // Spott nutzen (CP 1): die Schildträgerin holt Gegner, die einen anderen Helden jagen
    if(!jagt.length&&p&&p.held==='schild'){const hilf=leb.filter(s=>s.ziel&&s.ziel!==j&&!s.boss&&!(s.spFrei>0)&&!(s.spT>0));if(hilf.length)pool=hilf;}
  }
  // Zange (Probespiel): teilen = jeder nimmt die Gegner, denen er näher ist als jeder andere Held;
  //   zusammen (nur Prüfstand) = alle folgen dem ersten Helden und nehmen die Gegner, die ihm am nächsten sind
  const dz=!st.L.wild&&st.L.wellen&&st.L.wellen[st.welle-1],zg=!!(dz&&dz.zange&&st.pause<=0&&p&&p.held&&p.tot<=0);
  if(zg){if(plan&&plan.zange==='zusammen'){const f=st.w[ids[0]],df=s=>Math.hypot(s.x-f.x,s.y-f.y);pool=[leb.slice().sort((a,b)=>df(a)-df(b))[0]];}   // nur die Zielwahl, Stellweg wie sonst
    else{const and=ids.filter(i=>i!==j&&st.w[i].held&&st.w[i].tot<=0).map(i=>st.w[i]);
      const mein=leb.filter(s=>and.every(q=>Math.hypot(q.x-s.x,q.y-s.y)>Math.hypot(p.x-s.x,p.y-s.y)));if(mein.length)pool=mein;}}
  const s=pool.slice().sort((a,b)=>dk(a)-dk(b))[klug||zg?0:Math.min(pool.length-1,1)];
  if(!st.held||!p||!p.held)return [s.x,s.y];
  // Held: nicht in den Gegner hinein, sondern auf Angriffsweite zwischen Gegner und Kristall (klug); sonst direkt hin
  if(!klug)return [s.x,s.y];
  if(p.lp<kpLpMax(p)*0.35&&!p.trank){const a=Math.atan2(p.y-my,p.x-mx);return kpFreiPunkt(st,mx+Math.cos(a)*(KP_TREFF+KP_WR+6),my+Math.sin(a)*(KP_TREFF+KP_WR+6));}
  // Schild umlaufen (CP 1): bei geschlossenem Schild an die nähere Seite, quer zur Blickrichtung
  if(kpSchildZu(s)){const r=kpReichH(p)*0.75,c=[1,-1].map(sg=>[s.x+Math.cos(s.blick+sg*Math.PI/2)*r,s.y+Math.sin(s.blick+sg*Math.PI/2)*r])
    .sort((a,b)=>Math.hypot(a[0]-p.x,a[1]-p.y)-Math.hypot(b[0]-p.x,b[1]-p.y))[0];
    const R=kpR(st);return kpFreiPunkt(st,Math.max(R[0]+KP_WR,Math.min(R[2]-KP_WR,c[0])),Math.max(R[1]+KP_WR,Math.min(R[3]-KP_WR,c[1])));}
  const r=kpReichH(p)*0.75,dx=mx-s.x,dy=my-s.y,d=Math.hypot(dx,dy)||1,t=Math.min(r,d),zx=s.x+dx/d*t,zy=s.y+dy/d*t;
  return Math.hypot(zx-mx,zy-my)<KP_KR_FEST?kpRandBeiGegner(p,s,r):[zx,zy];
}
// Kristall als Hindernis (Zero 17.12.): fiele der Stand des Bots in den Kristall, steht er am Rand im selben Abstand r zum Gegner
// (Schnitt der Kreise um Kristall und Gegner, der dem Bot nähere Punkt). Liegt der ganze Rand in r: der dem Bot nächste Randpunkt;
// liegt kein Randpunkt in r: der Randpunkt auf der Seite des Gegners.
function kpRandBeiGegner(p,s,r){const mx=KP_W/2,my=KP_H/2,R=KP_KR_FEST+0.5,ex=s.x-mx,ey=s.y-my,d=Math.hypot(ex,ey)||1e-6,ux=ex/d,uy=ey/d;
  if(r>=d+R){const px=p.x-mx,py=p.y-my,l=Math.hypot(px,py)||1;return [mx+px/l*R,my+py/l*R];}
  if(d<=R-r||d>=R+r)return [mx+ux*R,my+uy*R];
  const a=(R*R-r*r+d*d)/(2*d),h=Math.sqrt(Math.max(0,R*R-a*a)),c=[1,-1].map(sg=>[mx+ux*a-uy*h*sg,my+uy*a+ux*h*sg]);
  return Math.hypot(c[0][0]-p.x,c[0][1]-p.y)<=Math.hypot(c[1][0]-p.x,c[1][1]-p.y)?c[0]:c[1];
}
// Heldenwahl: ergänzt das Team (erst die Helden, die noch keiner hat, in fester Reihenfolge)
function kpBotHeld(st,j){const da=Object.keys(st.w).filter(i=>i!==j).map(i=>st.w[i].held);
  const vor=['schmied','eis','kette','schild','laterne'].filter(h=>st.frei.includes(h));return vor.find(h=>!da.includes(h))||vor[0];}
const KP_BOT_KAUF=['trank','glut','sanduhr','mantel','ring','klinge','fernrohr'];
// Stufe 4.4 (Zero: Bots zum Händler): mit Markt erst Ring und Laterne, damit der Händler das dritte Teil verbinden kann
const KP_BOT_KAUF_MARKT=['trank','glut','ring','laterne2','sanduhr','klinge','amulett','mantel','fernrohr'];
// was der Bot aus seinem heutigen Angebot will (wechselnde Angebote): das Erste seiner Liste, das ausliegt und noch fehlt.
// Ohne Glutstein nur Trank und Angriffssachen; liegt nichts davon aus, würfelt er (kpBotWurf) oder steckt sein Gold in Kraft.
const kpBotWunsch=(st,j)=>{const p=st.w[j],stark=kpHatW(p,'glut');return p.items.length<KP_PLAETZE?KP_BOT_KAUF_MARKT.find(id=>!kpHatW(p,id)&&(stark||id==='trank'||KP_ANGRIFF.includes(id))&&kpImAngebot(st,p,id)):undefined;};
const kpBotWurf=(st,j)=>{const p=st.w[j];return st.L.markt&&p.wf>0&&p.items.length<KP_PLAETZE&&p.gold>=KP_ITEMS.glut.preis&&(!kpHatW(p,'glut')&&!kpImAngebot(st,p,'glut')||!kpBotWunsch(st,j));};
const kpHatW=(p,id)=>kpHat(p,id)||(typeof KP_REZEPT_LISTE!=='undefined'&&KP_REZEPT_LISTE.some(r=>kpHat(p,r)&&KP_REZEPTE[r].aus.includes(id)));   // trägt die Wirkung (auch im Rezept)
const KP_BOT_AUFW=['quelle','kaelte','blitz','haut','leben'];   // Z67: Heldenleben zuletzt (vorn kostete es die Kristall-Abwehr: B-hart 2 × Omega 35 → 2 %)   // wohin ein Bot einzahlt, wenn seine Plätze voll sind
// Tor-Politik (Z37): 'min' bleibt bei der Mindestzahl; 'meister' öffnet ein Tor mehr, wenn die letzte Welle den Kristall
// nicht traf, der schwächste Held die Stufe KP_MEISTER_STUFE + 2 je Zusatz-Tor hat und der Kristall mindestens 60 % hält.
// Im Team entscheidet nur der Erste, damit nicht alle zugleich öffnen.
const KP_MEISTER_STUFE=4,KP_MEISTER_VERLUST=0;   // Verlust: so viel Kristall darf die letzte Welle gekostet haben (16.12., verdeckte Tore)
// Kaufpolitik des Meisters: die billigste offene Aufwertung (Haut, Kälte, Quelle, Kraft … abwechselnd statt eine nach der anderen)
// Z67: der Meister lässt Heldenleben aus (schützt Helden, nicht den Kristall)
function kpBilligsteAufw(st){let b=null,bp=1e9;KP_AUFW_LISTE.forEach(a=>{if(a==='leben')return;const n=st.aufw[a]|0;if(n>=kpAufwMax(a))return;const pr=kpAufwPreis(a,n,st.nW)-(st.kasse[a]|0);if(pr<bp){bp=pr;b=a;}});return b;}
// Stärken (Stufe 4.1): die billigste nächste Stufe der eigenen Figur (bei gleichem Preis Kraft, Leben, Tempo, Reichweite)
const KP_BOT_STAERKE=['kraft','leben','tempo','weite'];
function kpBilligsteStaerke(p){let b=null,bp=1e9;KP_BOT_STAERKE.forEach(id=>{const pr=kpStaerkePreis(p,id);if(pr!=null&&pr<bp){bp=pr;b=id;}});return b;}
function kpBotTor(st,j,stil,cap){   // cap: höchstens so viele Tore (Z47: Meister bis 4)
  if(stil!=='meister'||!(st.pause>0)||!kpTorOffen(st,j)||st.tore.length>=Math.min(KP_TOR_MAX,cap||KP_TOR_MAX)||Object.keys(st.w)[0]!==j||st.welle<2||st.torWelle===st.welle)return -1;   // höchstens ein Tor je Pause
  const extra=st.tore.length-st.torMin,stufe=Math.min(...Object.values(st.w).filter(p=>p.held).map(p=>p.stufe));
  if(st.kVerlust>KP_MEISTER_VERLUST||stufe<KP_MEISTER_STUFE+2*extra||st.k<st.kMax*0.6)return -1;
  // Zero 16.12.: die Lage würfelt sich, der Bot wählt nur „ein Tor mehr“ (Rückgabe: irgendein freier Platz, kpTorOeffnen würfelt)
  const frei=kpTorPool(st).find(t=>!st.tore.includes(t));return frei==null?-1:frei;}
// Aktionen eines Bots in einem Entscheidungsschritt: Punkt lernen, kaufen, einzahlen, Tor, bereit, Fähigkeiten.
// Rückgabe Liste [art,wert]. stil: 'min' (Standard) oder 'meister'.
function kpBotAktionen(st,j,klug,stil,cap,plan){
  const p=st.w[j],out=[];if(!st.held||!p||!p.held)return out;
  // Lernen: Fähigkeit 1 → groß → 2
  if(p.fp>0)for(const f of [0,2,1])if(kpLernbar(st,j,f)){out.push(['l',f]);break;}
  // Händler (Probespiel): kaufen, sobald der Bot dort steht und es geht (derselbe Kauf-Wunsch wie ein Kind: {t:'kk',g:ware})
  if(st.L.haendler&&!(plan&&plan.ohneHaendler)&&kpHaendlerKann(st,j))out.push(['k',st.L.haendler.ware]);
  if(st.L.markt&&!(plan&&plan.ohneHaendler)&&kpMarktNah(st,p)){const r=kpBotMarktWahl(st,j);if(r)out.push(['m',r]);else if(kpBotWurf(st,j))out.push(['w',1]);else{const id=kpBotSache(st,j);if(id)out.push(['k',id]);}}
  const tor=kpBotTor(st,j,stil,cap);if(tor>=0)out.push(['t',tor]);
  // Kaufen: im Laden der Pause; in Leveln mit Kauf im Lauf (Stufe 4.2) am Kristall, auch mitten in der Welle
  if(st.L.lauf?kpAmKristall(st,p):kpLadenOffen(st)){
    const id=st.L.markt?kpBotWunsch(st,j):KP_BOT_KAUF.find(id=>!kpHatW(p,id)&&p.items.length<KP_PLAETZE);
    if(id&&!st.L.markt&&p.gold>=KP_ITEMS[id].preis)out.push(['k',id]);   // mit Markt spart der Bot für die Sache und geht zum Händler
    else if(!id&&(st.L.lauf||kpAufwOffen(st))){const a=stil==='meister'?kpBilligsteAufw(st):KP_BOT_AUFW.find(a=>(st.aufw[a]|0)<kpAufwMax(a));
      // Sind die Plätze voll: zwei eigene Stärken je Stufe am Kristall, dann wieder die Kasse. Für eine Stärke spart der Bot, bis es reicht.
      const sid=st.L.markt&&!kpHatW(p,'glut')&&kpStaerke(p,'kraft')<2?'kraft':kpBilligsteStaerke(p),eigen=(p.sk||[]).reduce((x,y)=>x+y,0),kristall=Object.values(st.aufw).reduce((x,y)=>x+y,0);
      if(sid&&(!a||eigen<=2*kristall)){if(p.gold>=kpStaerkePreis(p,sid))out.push(['s',sid]);}
      else if(a&&p.gold>=1)out.push(['a',a]);}}
  if(kpLadenOffen(st)){
    if(!st.bereit[j]&&!out.some(o=>o[0]==='k'||o[0]==='a'||o[0]==='s'))out.push(['b',1]);
    return out;}
  if(p.tot>0||st.pause>0)return out;
  const nah=rad=>st.s.filter(s=>s.hp>0&&Math.hypot(s.x-p.x,s.y-p.y)<rad).length;
  const boss=st.s.some(s=>s.boss&&s.hp>0&&Math.hypot(s.x-p.x,s.y-p.y)<KP_ZIEL);
  const nahK=st.s.some(s=>s.hp>0&&Math.hypot(s.x-KP_W/2,s.y-KP_H/2)<70);
  const H=p.held,soll=[
    // Fähigkeit 1
    {schmied:nah(90)>=(klug?3:1),eis:nah(KP_ZIEL)>=(klug?2:1),kette:nah(120)>=(klug?3:1),schild:nah(50)>=(klug?2:1),
     laterne:Object.values(st.w).some(q=>q.held&&q.tot<=0&&q.lp<kpLpMax(q)*0.7&&Math.hypot(q.x-p.x,q.y-p.y)<80)}[H],
    // Fähigkeit 2
    {schmied:nah(60)>=2,eis:nah(KP_ZIEL)>=(klug?4:1),kette:nah(KP_ZIEL)===0&&st.s.length>0&&p.lp>kpLpMax(p)*0.5,schild:nahK||boss,laterne:st.s.length>=(klug?6:1)}[H],
    // groß
    {schmied:boss||nah(90)>=(klug?7:3),eis:boss||st.s.length>=(klug?14:5),kette:boss||st.s.length>=(klug?10:4),schild:boss||nah(70)>=(klug?6:2),laterne:boss||st.s.length>=(klug?12:4)}[H]];
  [2,0,1].forEach(f=>{if(soll[f]&&kpBereitF(st,j,f))out.push(['f',f]);});
  return out;
}
function kpBotAnwenden(st,j,akt,ev,z){
  akt.forEach(([a,w])=>{if(a==='l')kpLernen(st,j,w);else if(a==='k')kpKauf(st,j,w,ev);else if(a==='b')kpBereit(st,j);
    else if(a==='a')kpEinzahlen(st,j,w,ev);else if(a==='s')kpStaerkeKauf(st,j,w,ev);else if(a==='m')kpRezeptKauf(st,j,w,ev);else if(a==='w')kpWuerfeln(st,j,ev);else if(a==='t')kpTorOeffnen(st,j,w,ev);else if(a==='f')kpFaehigkeit(st,j,w,ev,z);});
}

