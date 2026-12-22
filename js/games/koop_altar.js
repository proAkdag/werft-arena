/* ═ Kristallwacht · Prüfungen (nach koop_kampf.js, Reihenfolge in build.py JS_ORDER). Altar mit Spiegelkampf, Überlebensprobe gegen den Riesen, Nester an den Toren.
   Rein: kein DOM, kein Netz, kein Spielzustand außerhalb von st. Node-Proben lesen alle Teile über _tests/_koop_quelle.js. */
// Zero 22.12. („Ja, die sechs“, Z121): Spiegelkampf und Überlebensprobe, dazu der Altar aus Z105 (Lohn: „eine besondere Sache“).
// ── Altar: leuchtet in KP_ALTAR.wellen außen auf (nur Level mit wachsender Karte). Wer ohne Krone hineinläuft, kämpft allein gegen sein
//    Abbild (Art c): Es jagt nur ihn, nur er kann es treffen, dem Kristall tut es nichts. Sieg = Siegerkrone; sonst verschwindet es ohne Folgen.
//    Leben des Abbilds = KP_ALTAR.sek[Held] Sekunden vom eigenen Grundschaden, seine Schläge kosten einen Anteil des eigenen Lebens: ein Spiegel.
const KP_ALTAR={wellen:[13,17,21],orte:[[-110,-10],[450,385],[590,-10]],r:22,offen:1500,kampf:2100,v:1.95,hieb:0.24,wurf:0.17,wurfTakt:115,wurfR:28,kraft:0.25,leben:60,
  sek:{schmied:24,eis:29,kette:42,schild:15,laterne:23}};   // je Held, weil Fähigkeiten verschieden viel zum Grundschaden beitragen (_arbeit/haerte/duell.js)
function kpAltarStart(st,ev){const i=st.L.wachsen?KP_ALTAR.wellen.indexOf(st.welle):-1;if(i<0){st.al=null;return;}
  const [x,y]=kpFreiPunkt(st,...KP_ALTAR.orte[i]);st.al={x,y,z:1,t:KP_ALTAR.offen,j:null};if(ev)ev.push(['altar',i]);}
function kpAltarWeg(st,ev,grund){const j=st.al&&st.al.j;st.s=st.s.filter(s=>s.k!=='c');st.zonen=st.zonen.filter(z=>z[6]==null);st.al=null;if(j)ev.push(['spiegel',j,grund]);}
function kpAltarSchritt(st,dt,ev,lebt){const A=st.al;if(!A)return;A.t-=dt;
  if(A.z===1){
    for(const j in st.w){const p=st.w[j];if(j==='bot'||!lebt(p)||p.krone||Math.hypot(p.x-A.x,p.y-A.y)>=KP_ALTAR.r+KP_WR)continue;
      const a=KP_HELDEN[p.held].a,hp=Math.max(1,Math.round(kpSchadenH(st,p)*60/a.cd*KP_ALTAR.sek[p.held])),w=Math.atan2(KP_H/2-A.y,KP_W/2-A.x);
      A.z=2;A.j=j;A.t=KP_ALTAR.kampf;
      st.s.push({x:A.x+Math.cos(w)*70,y:A.y+Math.sin(w)*70,hp,max:hp,v:KP_ALTAR.v,typ:'c',k:'c',j,tor:-1,frost:0,eis:0,sw:0,wT:KP_ALTAR.wurfTakt});
      ev.push(['spiegel',j,'da']);return;}
    if(A.t<=0)st.al=null;return;}
  const p=st.w[A.j];if(!p||!lebt(p)||A.t<=0)kpAltarWeg(st,ev,'weg');}
// Das Abbild: läuft hinterher, schlägt mit Ring (ausweichbar), wirft dorthin, wo sein Held gerade steht
function kpSpiegelSchritt(st,s,dt,ev){const p=st.w[s.j];if(!p)return;const lm=kpLpMax(p),dx=p.x-s.x,dy=p.y-s.y,d=Math.hypot(dx,dy)||1,H=KP_HIEB.c,weite=KP_WR+KP_HTYPEN.c.r+H.r;
  s.eis=0;s.frost=0;
  if(s.sw>0||d<weite-6){s.sw+=dt;if(s.sw>=H.t){s.sw=0;if(d<weite&&!(p.unv>0)){const k=lm*KP_ALTAR.hieb;p.lp-=k;p.unv=KP_UNV;kpBeweg(st,p,dx/d*KP_RUECK,dy/d*KP_RUECK,KP_WR);kpAusKristall(p);ev.push(['hieb',s.j,Math.round(s.x),Math.round(s.y),Math.round(k)]);}}}
  else kpZiehen(st,s,p.x,p.y,kpHeldFluss(st,s.j),s.v*dt,st.offen||kpSicht(st,s.x,s.y,p.x,p.y));
  if((s.wT-=dt)<=0){s.wT=KP_ALTAR.wurfTakt;st.zonen.push(['spuck',Math.round(p.x),Math.round(p.y),KP_ALTAR.wurfR,50,Math.round(lm*KP_ALTAR.wurf),s.j]);
    ev.push(['spuck',Math.round(s.x),Math.round(s.y),Math.round(p.x),Math.round(p.y)]);}}
function kpKroneGeben(st,j,ev){const p=st.w[j];kpAltarWeg(st,ev,'sieg');if(!p)return;p.krone=1;p.lp=kpLpMax(p);ev.push(['krone',j]);}

// ── Überlebensprobe: einmal je Partie nach Welle KP_PROBE.nach. Der Kristall ruht, ein unbesiegbarer Riese (Art u) jagt den nächsten Helden,
//    wird schneller und wirft Brocken auf alle. Am Ende bekommt jeder KP_PROBE.gold für jeden Helden, der
//    noch steht; steht keiner mehr, geht es ohne Abzug weiter. Anteil KP_PROBE.vor der Würfe zielt voraus (dorthin, wohin der Held läuft).
const KP_PROBE={nach:15,dauer:2700,gold:50,v0:1.7,v1:2.6,hieb:0.45,wurf:0.34,wurfR:34,flug:48,takt0:120,takt1:60,vor:0.5};
function kpProbeStart(st,ev){st.probe={t:KP_PROBE.dauer,wT:KP_PROBE.takt0};st.zonen=[];const R=kpR(st);
  st.s=[{x:KP_W/2,y:R[1]+30,hp:1,max:1,v:1,typ:'u',k:'u',tor:-1,frost:0,eis:0,sw:0}];ev.push(['probe',1]);}
function kpProbeSchritt(st,dt,ev,lebt){const P=st.probe,s=st.s[0],q=1-P.t/KP_PROBE.dauer,H=KP_HIEB.u,weite=KP_WR+KP_HTYPEN.u.r+H.r;P.t-=dt;
  const da=Object.keys(st.w).filter(j=>lebt(st.w[j]));
  for(const z of st.zonen)if(z[4]-dt<=0)for(const j of da){const p=st.w[j];if(!(p.unv>0)&&Math.hypot(p.x-z[1],p.y-z[2])<z[3]+KP_WR){const k=kpLpMax(p)*KP_PROBE.wurf;p.lp-=k;p.unv=KP_UNV;ev.push(['hieb',j,z[1],z[2],Math.round(k)]);}}
  st.zonen=st.zonen.filter(z=>(z[4]-=dt)>0);
  let ziel=null,bd=1e9;for(const j of da){const p=st.w[j],d=Math.hypot(p.x-s.x,p.y-s.y);if(d<bd){bd=d;ziel=p;}}
  if(ziel){
    if(s.sw>0||bd<weite-10){s.sw+=dt;if(s.sw>=H.t){s.sw=0;   // im Ausholen steht er: weglaufen hilft
      for(const j of da){const p=st.w[j],dx=p.x-s.x,dy=p.y-s.y,d=Math.hypot(dx,dy)||1;if(d>=weite||p.unv>0)continue;const k=kpLpMax(p)*KP_PROBE.hieb;p.lp-=k;p.unv=KP_UNV;
        kpBeweg(st,p,dx/d*KP_RUECK*2,dy/d*KP_RUECK*2,KP_WR);kpAusKristall(p);ev.push(['hieb',j,Math.round(s.x),Math.round(s.y),Math.round(k)]);}}}
    else{const v=KP_PROBE.v0+(KP_PROBE.v1-KP_PROBE.v0)*q;s.x+=(ziel.x-s.x)/bd*v*dt;s.y+=(ziel.y-s.y)/bd*v*dt;}   // er stapft über Felsen hinweg
    if((P.wT-=dt)<=0){P.wT=KP_PROBE.takt0+(KP_PROBE.takt1-KP_PROBE.takt0)*q;for(const j of da){const p=st.w[j],m=kpZufall(st)<KP_PROBE.vor&&p.px!=null?KP_PROBE.flug*0.8/10:0,x=Math.round(p.x+(p.x-(p.px||p.x))*m),y=Math.round(p.y+(p.y-(p.py||p.y))*m);
      st.zonen.push(['spuck',x,y,KP_PROBE.wurfR,KP_PROBE.flug,0]);ev.push(['spuck',Math.round(s.x),Math.round(s.y),x,y]);}}}
  if((P.mT=(P.mT||0)-dt)<=0){P.mT=10;for(const j of da){const p=st.w[j];p.px=p.x;p.py=p.y;}}   // Lage vor zehn Schritten, für das Vorausziel
  for(const j of da){const p=st.w[j];if(p.lp<=0){p.lp=0;p.tot=Math.max(1,P.t);ev.push(['pfall',j,p.x,p.y]);}}
  const steht=da.filter(j=>lebt(st.w[j]));
  if(P.t>0&&steht.length)return;
  const sieg=steht.length>0;for(const j in st.w){const p=st.w[j];if(!p.held)continue;p.gold+=KP_PROBE.gold*steht.length;if(p.tot>0)kpRueckkehr(st,p);p.tot=0;p.lp=kpLpMax(p);}
  st.probe=null;st.s=[];st.zonen=[];ev.push(['probe',sieg?2:3,steht.length]);}
// Fluchtpunkt für Bots: von acht Richtungen die mit dem meisten Abstand zu Riese, Brocken und Rand
function kpProbeFlucht(st,j,klug){const p=st.w[j],s=st.s[0],R=kpR(st);let b=null,bw=-1e9;if(!s)return null;
  for(let i=0;i<8;i++){const a=i*Math.PI/4,x=p.x+Math.cos(a)*50,y=p.y+Math.sin(a)*50;
    if(x<R[0]+20||x>R[2]-20||y<R[1]+20||y>R[3]-20||Math.hypot(x-KP_W/2,y-KP_H/2)<KP_KR_FEST+6||!kpFrei(st,x,y))continue;
    let w=Math.min(220,Math.hypot(x-s.x,y-s.y))-0.12*Math.hypot(x-KP_W/2,y-KP_H/2);
    if(klug)for(const z of st.zonen)if(Math.hypot(x-z[1],y-z[2])<z[3]+KP_WR+6)w-=120;
    if(w>bw){bw=w;b=[x,y];}}
  return b;}

// ── Nester (Zero 22.12.: „Lieber die Nester“, Idee G der Vorbilder): In gewöhnlichen Wellen ab KP_NEST.ab wächst vor KP_STUFEN.nester Toren
//    ein Nest (Art n), für alle sichtbar. Es tut nichts, bis es jemand öffnet: dann kommen einmal Wächter heraus. Fällt es, ist das Tor
//    für diese Welle zu (sein Nachschub entfällt) und jeder Held bekommt Gold. Es hält die Welle nicht auf. Nicht beim Sprint (alles durch ein Tor).
//    Öffnen kann es nur, wer KP_NEST.warten Schritte davorsteht (KP_NEST.nah, Ring füllt sich); erst dann kommen die Wächter und man kann es
//    treffen. Helden greifen von selbst an und würden es sonst dauernd aus Versehen wecken (gemessen: 7-mal je Partie).
//    In der nächsten Welle bleibt je zerstörtem Nest ein Tor zu (mindestens KP_NEST.torMin bleiben offen).
const KP_NEST={ab:7,nah:46,warten:80,hp:45,gold:55,torMin:2,waechter:{normal:['r'],hart:['r','j','d'],unmoeglich:['r','j','w']}};
const kpNestNah=(s,p)=>!!p&&Math.hypot(p.x-s.x,p.y-s.y)<KP_NEST.nah;
function kpNesterStart(st,ev){const L=st.L,d=L.wellen&&L.wellen[st.welle-1],n=L.stufeDaten&&L.stufeDaten.nester|0;
  if(!n||!d||d.boss||d.muster==='sprint'||st.welle<KP_NEST.ab)return;
  const frei=[...new Set(st.tore)],hp=Math.round(KP_NEST.hp*(L.hpF||1)*(d.hpW||1)*kpLebenSkala(st.nW,L));
  for(let i=0;i<n&&frei.length;i++){const t=frei.splice(Math.floor(kpZufall(st)*frei.length),1)[0],[tx,ty]=kpTorP(st,t),w=Math.atan2(KP_H/2-ty,KP_W/2-tx),[x,y]=kpFreiPunkt(st,tx+Math.cos(w)*34,ty+Math.sin(w)*34);
    st.s.push({x,y,hp,max:hp,v:0,typ:'n',k:'n',tor:t,frost:0,eis:0,sw:0});}
  ev.push(['nest',1]);}
// Je Schritt: steht jemand davor, füllt sich der Ring (s.sw, reist als Ausholen im Netz); voll heißt offen, die Wächter kommen
function kpNestSchritt(st,s,dt,ev,lebt){if(s.wach)return;
  const da=Object.values(st.w).some(p=>lebt(p)&&kpNestNah(s,p));s.sw=da?(s.sw||0)+dt:Math.max(0,(s.sw||0)-2*dt);if(s.sw<KP_NEST.warten)return;
  s.wach=1;s.sw=0;const dW=st.L.wellen[st.welle-1],arten=KP_NEST.waechter[st.L.stufe]||KP_NEST.waechter.normal;
  arten.forEach((k,i)=>{const a=i/arten.length*Math.PI*2;st.neu.push(kpGegnerTyp(st,k,s.x+Math.cos(a)*16,s.y+Math.sin(a)*16,s.tor,st.L.tempo*(KP_HTYPEN[k].v||1),(dW&&dW.hpW)||1));});
  ev.push(['nest',2,s.x,s.y]);}
// Treffer am offenen Nest; beim letzten schließt das Tor
function kpNestTreffer(st,j,s,d,ev){if(!s.wach||!kpNestNah(s,st.w[j]))return;
  s.hp-=d;if(s.hp>0)return;
  const rest=st.torRest[s.tor]|0;st.torRest[s.tor]=0;st.rest=Math.max(0,st.rest-rest);st.torZu=(st.torZu|0)+1;
  for(const i in st.w)if(st.w[i].held)st.w[i].gold+=KP_NEST.gold;
  ev.push(['nest',3,s.x,s.y,j]);}
const kpNurNester=st=>st.s.every(s=>s.k==='n');
