/* ════════════ SPIEL · AIR-HOCKEY (2 · duell-fähig · braucht Blitz) ══════════
   Der Chef des Duells (duellIds()[0]) rechnet die Physik und sendet {t:'hs'}, der Gegner schickt nur seinen
   Schläger ({t:'hm'}), Zuschauer sehen den Zustand. Jeder sieht sich LINKS (der zweite Spieler bekommt das Feld
   gespiegelt). Wer zuerst 7 Tore hat, gewinnt.
   Fest für alle Fassungen im Raum: Feldmaß, Radien, Torbreite und Zielstand. Ein älteres Gerät zeichnet und wertet damit selbst. */
const HK_W=480,HK_H=300,HK_PR=11,HK_MR=20,HK_TOR=58,HK_ZIEL=7,HK_VMAX=13,HK_MVMAX=16,HK_ECKE=56;
const HK_PAUSE=75;                                      // Bilder zwischen Tor und Anstoß: Zeit für den Jubel und zum Ordnen
/* TISCHE (Zero 22.12.: „Verschiedene Tische mit ihren Regeln“). Der Gastgeber wählt über die Levelwahl, auch zu zweit; allein gibt es je Tisch Sterne.
   Jeder Tisch ist für beide Seiten gleich: spiegelgleich, das Drehkreuz ist um die Mitte drehgleich. s.tt = Tisch, s.u = Tischuhr in Bildern
   (Winkel des Kreuzes, Lage der Tore). Ohne s.tt gilt der klassische Tisch. Messung: _tests/hockey_tisch.js */
const HK_TISCH=[
  {id:'H1',name:'Klassisch',text:'Der freie Tisch',kapitel:'Tische'},
  {id:'H2',name:'Pilzgarten',ab:16101,text:'Pilze schleudern den Puck',kapitel:'Tische',regel:'Die Pilze schleudern den Puck weg!',pilze:[[240,72,17],[240,228,17]],stoss:7},
  {id:'H3',name:'Drehkreuz',ab:16101,text:'Ein Kreuz schlägt mit',kapitel:'Tische',regel:'Das Kreuz schlägt mit!',kreuz:{x:240,y:150,r:40,w:.03},start:[240,55]},
  {id:'H4',name:'Wandertore',ab:16101,text:'Die Tore bewegen sich',kapitel:'Tische',regel:'Die Tore wandern!',wander:{a:38,t:460},tor:50},
];
const hkTisch=s=>HK_TISCH[s.tt|0]||HK_TISCH[0],hkTor=s=>hkTisch(s).tor||HK_TOR;
const hkTorY=s=>{const q=hkTisch(s).wander;return HK_H/2+(q?q.a*Math.sin((s.u||0)/q.t*Math.PI*2):0);};
const hkSterne=(ich,du)=>ich>=HK_ZIEL?(du<=2?3:du<=4?2:1):0;
// Runde Ecke: hält einen Kreis mit Radius r im Feld. Schreibt nach hkE [x,y,nx,ny] und sagt, ob er anstieß.
const hkE=[0,0,0,0];
function hkEcke(x,y,r){
  const cx=x<HK_ECKE?HK_ECKE:x>HK_W-HK_ECKE?HK_W-HK_ECKE:x,cy=y<HK_ECKE?HK_ECKE:y>HK_H-HK_ECKE?HK_H-HK_ECKE:y;
  if(cx===x||cy===y)return false;
  const dx=x-cx,dy=y-cy,d=Math.hypot(dx,dy),R=HK_ECKE-r;if(d<=R)return false;
  hkE[0]=cx+dx/d*R;hkE[1]=cy+dy/d*R;hkE[2]=-dx/d;hkE[3]=-dy/d;return true;
}
// Bande, runde Ecken und Torpfosten. Im Tormaul führen die Seiten des Tors den Puck, dort gibt es keine Bande.
function hkBande(s,ev){
  if(s.py<HK_PR){s.py=HK_PR;if(s.vy<0){if(s.vy<-0.8)ev.push('wand');s.vy*=-0.92;}}
  if(s.py>HK_H-HK_PR){s.py=HK_H-HK_PR;if(s.vy>0){if(s.vy>0.8)ev.push('wand');s.vy*=-0.92;}}
  const tm=hkTorY(s),tw=hkTor(s),ty=s.py-tm,seite=Math.abs(ty)-tw,tief=Math.max(HK_PR-s.px,s.px-HK_W+HK_PR),li=s.px<HK_W/2;
  if(tief>0&&seite>=0){
    if(tief<=seite+6.5){s.px=li?HK_PR:HK_W-HK_PR;if(li?s.vx<0:s.vx>0){if(Math.abs(s.vx)>0.8)ev.push('wand');s.vx*=-0.92;}}
    else{s.py=tm+Math.sign(ty)*(tw-0.01);if(s.vy*ty>0)s.vy*=-0.6;}
  }else if(tief>0)s.vx+=(li?-1:1)*0.12;                // über der Torlinie zieht das Tor: Kein Puck bleibt darauf liegen
  if(hkEcke(s.px,s.py,HK_PR)){s.px=hkE[0];s.py=hkE[1];
    const vn=s.vx*hkE[2]+s.vy*hkE[3];if(vn<0){if(vn<-0.8)ev.push('wand');s.vx-=1.92*vn*hkE[2];s.vy-=1.92*vn*hkE[3];}}
}
// Heißer Puck: Fällt 15 s lang kein Tor, wird er bis zur 30. Sekunde immer schneller (0 … 1). Das nächste Tor kühlt ihn ab.
// Grund (gemessen, hockey_lauf.js): Zwei vorsichtige Spieler fanden sonst in vier Minuten keinen Sieger.
const hkHitze=s=>Math.max(0,Math.min(1,((s.ohne||0)-900)/900));
// Was auf dem Tisch steht: Pilze stoßen mindestens mit Tempo „stoss“ ab, die Arme des Kreuzes geben ihre eigene Bewegung mit
function hkHindernis(s,ev){
  const T=hkTisch(s);
  if(T.pilze)for(const [x,y,r] of T.pilze){const dx=s.px-x,dy=s.py-y,d=Math.hypot(dx,dy)||.01,R=r+HK_PR;if(d>=R)continue;
    const nx=dx/d,ny=dy/d,vn=s.vx*nx+s.vy*ny;s.px=x+nx*(R+.3);s.py=y+ny*(R+.3);
    if(vn<0){const n=Math.max(T.stoss,-vn*1.1)-vn;s.vx+=nx*n;s.vy+=ny*n;ev.push(y<HK_H/2?'pilz0':'pilz1');}}
  if(T.kreuz){const K=T.kreuz,w=(s.u||0)*K.w;
    for(let i=0;i<2;i++){const c=Math.cos(w+i*Math.PI/2),q=Math.sin(w+i*Math.PI/2),rx=s.px-K.x,ry=s.py-K.y,l=Math.max(-K.r,Math.min(K.r,rx*c+ry*q)),ax=c*l,ay=q*l,dx=rx-ax,dy=ry-ay,d=Math.hypot(dx,dy)||.01,R=HK_PR+5;
      if(d>=R)continue;const nx=dx/d,ny=dy/d,ox=-ay*K.w,oy=ax*K.w,vn=(s.vx-ox)*nx+(s.vy-oy)*ny;s.px=K.x+ax+nx*(R+.2);s.py=K.y+ay+ny*(R+.2);
      if(vn<0){s.vx-=1.9*vn*nx;s.vy-=1.9*vn*ny;if(vn<-.8)ev.push('kreuz');}}}
}
// Ein kurzer Teilschritt (dt höchstens 0,5): kein Kreis kann den anderen überspringen
function hkTeil(s,dt,ev){
  s.px+=s.vx*dt;s.py+=s.vy*dt;
  const h=hkHitze(s),vm=HK_VMAX+3*h,br=Math.pow(0.996+0.002*h,dt);s.vx*=br;s.vy*=br;
  hkBande(s,ev);if(s.tt)hkHindernis(s,ev);
  for(const m of [s.a,s.b]){
    const R=HK_PR+HK_MR;let dx=s.px-m[0],dy=s.py-m[1],d=Math.hypot(dx,dy);
    if(d>=R)continue;
    if(d<0.01){dx=m===s.a?1:-1;dy=0;d=1;}
    const nx=dx/d,ny=dy/d;
    s.px=m[0]+nx*(R+0.5);s.py=m[1]+ny*(R+0.5);
    const vn=(s.vx-m[2])*nx+(s.vy-m[3])*ny;
    if(vn<0){
      s.vx-=1.85*vn*nx;s.vy-=1.85*vn*ny;
      // Kraft folgt der Hand: sanft bleibt sanft, erst ein voller Zug reicht an die Höchstgeschwindigkeit heran
      const v=Math.hypot(s.vx,s.vy)*(1+0.5*h)||0.01,w=(v>5?5+(vm-5)*(1-Math.exp(-(v-5)/7)):v)*(1+0.5*h)/v;s.vx*=w;s.vy*=w;
      ev.push(m===s.a?'schlagA':'schlagB');if(vn<-0.6)ev.push('schlag');
    }
    // Zwischen Schläger und Bande geklemmt: der Puck weicht an der Bande entlang aus, statt unter dem Schläger zu stecken
    let k=0;for(;k<4;k++){
      hkBande(s,ev);dx=s.px-m[0];dy=s.py-m[1];d=Math.hypot(dx,dy);if(d>=R-0.5)break;
      const qx=s.px-HK_W/2,qy=s.py-HK_H/2;             // quer zur Verbindungslinie, zur Feldmitte hin
      let tx=-dy,ty=dx;if(tx*qx+ty*qy>0){tx=-tx;ty=-ty;}
      const l=Math.hypot(tx,ty)||1,w=Math.sqrt(R*R-d*d)*0.6+1;s.px+=tx/l*w;s.py+=ty/l*w;
      s.vx+=tx/l*0.6;s.vy+=ty/l*0.6;
    }
    if(s.tt)hkHindernis(s,ev);                         // vom Schläger in Pilz oder Kreuz geschoben: Der Puck weicht sofort aus
    if(k===4||s.tt)hkBande(s,ev);                            // immer noch geklemmt: Die Bande hat das letzte Wort, nie der Schub
  }
  const v=Math.hypot(s.vx,s.vy);if(v>vm){s.vx*=vm/v;s.vy*=vm/v;}
}
// Physik mit ruhenden Schlägern (rein, testbar): s={px,py,vx,vy,a:[x,y,vx,vy],b:[…],sa,sb,pause}
function hkSchritt(s,dt){return hkTakt(s,null,null,dt);}
// Ein Bild: Schläger zum Ziel führen und den Puck in Teilschritten mitrechnen. va, vb: Höchsttempo der Schläger.
// sicht: Vorschau beim Gast, Tore zählt nur der Chef.
function hkTakt(s,za,zb,dt,va,vb,sicht){
  const ev=[],ax=s.a[0],ay=s.a[1],bx=s.b[0],by=s.b[1];
  if(za)hkSchlaeger(s.a,za[0],za[1],true,dt,va,hkTisch(s));
  if(zb)hkSchlaeger(s.b,zb[0],zb[1],false,dt,vb,hkTisch(s));
  if(s.tt)s.u=(s.u||0)+dt;
  if(s.pause>0){s.pause-=dt;return ev;}
  if(!sicht)s.ohne=(s.ohne||0)+dt;
  const n=Math.max(1,Math.ceil(dt*2)),d=dt/n,ex=s.a[0],ey=s.a[1],fx=s.b[0],fy=s.b[1];
  for(let i=1;i<=n;i++){const k=i/n;
    s.a[0]=ax+(ex-ax)*k;s.a[1]=ay+(ey-ay)*k;s.b[0]=bx+(fx-bx)*k;s.b[1]=by+(fy-by)*k;
    hkTeil(s,d,ev);
    if(sicht){s.px=Math.max(-HK_PR,Math.min(HK_W+HK_PR,s.px));continue;}
    if(s.px<-HK_PR){s.sb++;ev.push('torB');hkAnstoss(s,-1);break;}
    if(s.px>HK_W+HK_PR){s.sa++;ev.push('torA');hkAnstoss(s,1);break;}
  }
  s.a[0]=ex;s.a[1]=ey;s.b[0]=fx;s.b[1]=fy;
  return ev;
}
function hkAnstoss(s,seite){                           // Puck zur Seite, die das Tor bekam (seite -1 = links/A)
  s.px=seite<0?HK_W*0.3:HK_W*0.7;s.py=HK_H/2;s.vx=0;s.vy=0;s.pause=HK_PAUSE;s.ohne=0;
}
// Schlägerziel begrenzen: eigene Hälfte, runde Ecke, Höchstgeschwindigkeit. Das Tempo ist über wenige Bilder geglättet:
// Der Finger meldet sich nicht genau einmal je Bild, die Schlagkraft hinge sonst am Zufall.
// Um Pilze und Kreuz führt der Schläger herum
function hkUmweg(p,T){
  const um=(x,y,r)=>{const dx=p[0]-x,dy=p[1]-y,d=Math.hypot(dx,dy)||.01;if(d<r){p[0]=x+dx/d*r;p[1]=y+dy/d*r;}};
  if(T.pilze)for(const [x,y,r] of T.pilze)um(x,y,r+HK_MR);if(T.kreuz)um(T.kreuz.x,T.kreuz.y,T.kreuz.r+5+HK_MR);return p;
}
function hkSchlaeger(m,zx,zy,links,dt,vmax,T){
  const minX=links?HK_MR:HK_W/2+HK_MR,maxX=links?HK_W/2-HK_MR:HK_W-HK_MR;
  zx=Math.max(minX,Math.min(maxX,zx));zy=Math.max(HK_MR,Math.min(HK_H-HK_MR,zy));
  if(hkEcke(zx,zy,HK_MR)){zx=hkE[0];zy=hkE[1];}
  const hart=T&&(T.pilze||T.kreuz);if(hart)[zx,zy]=hkUmweg([zx,zy],T);
  let dx=zx-m[0],dy=zy-m[1];const d=Math.hypot(dx,dy),mx=(vmax||HK_MVMAX)*dt;
  if(d>mx){dx*=mx/d;dy*=mx/d;}
  if(hart){const q=hkUmweg([m[0]+dx,m[1]+dy],T);dx=q[0]-m[0];dy=q[1]-m[1];}
  const g=1-Math.pow(0.45,dt),t=Math.max(dt,0.01);
  m[2]+=(dx/t-m[2])*g;m[3]+=(dy/t-m[3])*g;m[0]+=dx;m[1]+=dy;
}
// v16.61 (Antigravity C13): Tastatur führt den eigenen Schläger. Ziel = 60 vor dem Schläger in Tastenrichtung
// (hkSchlaeger begrenzt Tempo und Hälfte). spiegel: der zweite Spieler sieht das Feld gespiegelt, ◀ heißt dann +x.
const HK_TASTE={w:[0,-1],arrowup:[0,-1],s:[0,1],arrowdown:[0,1],a:[-1,0],arrowleft:[-1,0],d:[1,0],arrowright:[1,0]};
function hkTastenZiel(m,tasten,spiegel){let x=0,y=0;
  tasten.forEach(t=>{const v=HK_TASTE[t];if(v){x+=v[0];y+=v[1];}});
  if(!x&&!y)return [m[0],m[1]];
  const d=Math.hypot(x,y);if(spiegel)x=-x;return [m[0]+x/d*60,m[1]+y/d*60];}
const hkFest={px:0,py:0,vx:0,vy:0,a:[-99,-99,0,0],b:[-99,-99,0,0],pause:0};   // Rechenplatz für die Vorschau (ohne Schläger)
const HK_NETZ=17;                                      // Tiefe des gezeichneten Netzes, ohne Einfluss auf die Physik
const gHockey={
  buehne:'feld',title:'🏒 Air-Hockey',
  level:HK_TISCH,levelFrei(){return true;},lv:0,         // alle Tische offen, der Gastgeber wählt
  s:null,ziel:null,gegnerZiel:null,raf:0,lastFrame:0,lastPub:0,over:false,net:null,tasten:new Set(),finger:null,
  spielt(){return imDuell();},
  links(){return myJid===duellIds()[0];},              // der Chef spielt links
  init(){
    this.lv=Math.max(0,Math.min(HK_TISCH.length-1,(typeof levelWahl==='function'?levelWahl():0)|0));const st=HK_TISCH[this.lv].start||[HK_W/2,HK_H/2];
    // Auf einem neuen Tisch steht die Regel vier Sekunden da, bevor der Puck fällt
    this.s={px:st[0],py:st[1],vx:0,vy:0,a:[60,HK_H/2,0,0],b:[HK_W-60,HK_H/2,0,0],sa:0,sb:0,pause:this.lv?240:90,ohne:0,tt:this.lv,u:0};this.torT=performance.now();this.kennt=false;this.htT=0;
    this.ziel=null;this.gegnerZiel=null;this.over=false;this.lastFrame=0;this.tasten.clear();Saft.reset();
    this.net=null;this.netPa=true;this.erst=true;this.eigenBis=0;this.kx=0;this.ky=0;this.still=0;this.finger=null;this.hq=[];
    // Nur Darstellung. t: Bilder seit Tor oder Beginn, netz: der Puck im Tor, bande: Lichtflecken, ma/mb: letzte Lage der Schläger
    this.fx={spur:[],n:0,farbe:'#cfe6ff',tor:0,torF:'',torT:'',torL:false,schlagT:0,wandT:0,t:0,ein:false,netz:null,bande:[],dreh:0,spin:0,winkel:0,ma:null,mb:null};
    this.punkte();this.hinweis();
    if(this.raf)cancelAnimationFrame(this.raf);
    const loop=()=>{this.tick();this.raf=requestAnimationFrame(loop);};this.raf=requestAnimationFrame(loop);
  },
  // fein B8: Hinweis je Gerät (Muster panzer.hinweis); die Maus führt den Schläger auch ohne Klick
  hinweis(){const g=$('g-hockey'),h=g&&g.querySelector&&g.querySelector('.hint');if(!h)return;
    const pc=typeof matchMedia==='function'&&matchMedia('(hover: hover) and (pointer: fine)').matches;
    h.textContent=(pc?'Dein Schläger folgt der Maus, oder W A S D und die Pfeile.':'Zieh deinen Schläger mit dem Finger.')+' Wer zuerst 7 Tore hat, gewinnt.';},
  // Anzeige-Koordinate ↔ Spielfeld: der zweite Spieler sieht gespiegelt
  spiegel(){return this.spielt()&&!this.links();},
  bot(){return duellIds()[1]==='bot';},
  // halbe Laufzeit zum Gegenüber in Bildern (gemessen, höchstens 100 ms)
  weg(){const j=duellGegner(myJid),r=isHost?((peers[j]&&peers[j].rtt)||0):(rttMs||0);return Math.min(6,r/2/16.67);},
  /* Ein Gerät bis v16.99 kennt nur den klassischen Tisch und sähe weder Pilze noch Kreuz. Solange die Regel dasteht, meldet sich das
     Gerät des Gegners bei dem, der rechnet („ht“). Bleibt die Meldung aus, sagt der Rechnende beiden, wer aktualisieren muss.
     Je Duell geprüft, darum gilt es auch im Paarbetrieb. Rechnet ein altes Gerät, kommt dessen Stand ohne Tisch: Beide spielen klassisch. */
  geraetePruefen(t){
    if(!this.lv||soloMode||this.over||!this.spielt()||this.bot())return;const seit=t-this.torT;
    if(!istChef()){if(seit<4000&&t-this.htT>300){this.htT=t;rtSend({t:'ht'});}return;}
    if(this.kennt||seit<3500)return;const n=nameOf(duellGegner(myJid));rtSend({t:'hx',n});this.sagAb(n);
  },
  sagAb(n){if(this.over)return;this.over=true;
    showOverlay('🔄 Erst aktualisieren',n+' hat eine ältere Arena. Lade sie dort neu, dann spielt ihr auf diesem Tisch. „Klassisch“ geht auch so.');},
  tick(){
    const t=performance.now(),dt=this.lastFrame?Math.min(3,(t-this.lastFrame)/16.67):1;this.lastFrame=t;
    const s=this.s;this.geraetePruefen(t);
    if(this.tasten.size&&this.spielt()&&!this.over)this.ziel=hkTastenZiel(istChef()?s.a:s.b,this.tasten,this.spiegel());
    if(!this.over){if(istChef())this.chefTakt(t,dt);else this.gastTakt(t,dt);}
    this.zeichne(dt);
  },
  chefTakt(t,dt){
    const s=this.s,bot=this.bot();
    // fein B8 (Betatest 2A): beim Anstoß gleitet der Bot in die Mitte seiner Hälfte (x 0,8 statt 0,75, damit er
    // den Puck nicht berührt, der nach einem Tor gegen ihn bei 0,7 liegt). Menschliche Gegner bleiben frei.
    if(s.pause>0&&duellIds()[1]==='bot')this.gegnerZiel=[HK_W*0.8,HK_H/2];
    let zb=this.gegnerZiel;
    if(zb&&zb[2]!=null){                               // der Gast schickt sein Tempo mit: zwischen zwei Paketen läuft sein Schläger weiter
      const k=Math.min(4,(t-zb[4])/16.67+this.weg());zb=[zb[0]+zb[2]*k,zb[1]+zb[3]*k];}
    // Gleiche Verzögerung für beide (Muster Pong F2): Der Finger des Chefs wirkt etwas später, um die Hälfte des Wegs zum
    // Gegner (höchstens 50 ms). Der ganze Weg gleicht zu viel aus, weil der Gast schon vorausrechnet. Ohne das
    // gewinnt bei gleich guten Spielern der, dessen Gerät rechnet (gemessen: _tests/hockey_fair.js).
    let za=this.ziel;const w=bot?0:this.weg()*16.67*0.5;
    if(za&&w>10){const q=this.hq;q.push([t+w,za[0],za[1]]);while(q.length>1&&(q[1][0]<=t||q.length>40))q.shift();za=q[0][0]<=t?[q[0][1],q[0][2]]:s.a;}
    const ev=hkTakt(s,za||s.a,zb||s.b,dt,HK_MVMAX,bot?hkBotTempo():HK_MVMAX);
    this.ereignisse(ev);
    // Stillstand (Liste B7): der Puck gleitet zur Mitte. Liegt er genau dort, bekommt ihn, wer hinten liegt.
    if(s.pause<=0&&Math.hypot(s.vx,s.vy)<0.3){this.still+=dt*16.67;
      if(this.still>2000){let dx=HK_W/2-s.px,dy=HK_H/2-s.py,d=Math.hypot(dx,dy);
        if(d<25){dx=s.sa<s.sb?-1:s.sa>s.sb?1:Math.random()<.5?-1:1;dy=0;d=1;}
        s.vx=dx/d*3;s.vy=dy/d*3;this.still=0;}}
    else this.still=0;
    if(s.sa>=HK_ZIEL||s.sb>=HK_ZIEL)this.finish();
    if(t-this.lastPub>=33){this.lastPub=Math.max(this.lastPub+33,t-33);   // v16.44 T1: 30/s statt 24,8
      rtSendSchnell({t:'hs',s:{px:s.px,py:s.py,vx:s.vx,vy:s.vy,a:s.a.slice(0,2),b:s.b.slice(0,2),sa:s.sa,sb:s.sb,pa:s.pause>0?1:0,h:Math.round(s.ohne),...(s.tt?{tt:s.tt,u:Math.round(s.u*10)/10}:{})}});}
  },
  /* Gast und Zuschauer rechnen den Puck selbst weiter (dieselbe Physik, ohne Tore) und gleichen ihn mit jedem Schnappschuss
     ab. So prallt er beim eigenen Schlag sofort ab, statt erst nach dem Weg zum Chef und zurück. */
  gastTakt(t,dt){
    const s=this.s,n=this.net,ich=this.spielt();
    const folge=(m,q,links)=>{if(!n||!q)return m;const k=Math.min(4,(t-n.at)/16.67);   // fremder Schläger: weich zwischen den Paketen
      return [m[0]+(q[0]+q[2]*k-m[0])*(1-Math.pow(0.5,dt)),m[1]+(q[1]+q[3]*k-m[1])*(1-Math.pow(0.5,dt))];};
    const zb=ich?(this.ziel||s.b):folge(s.b,n&&n.b);
    s.pause=!n||this.netPa?9:0;
    const ev=hkTakt(s,folge(s.a,n&&n.a),zb,dt,40,ich?HK_MVMAX:40,true);
    if(ich&&ev.includes('schlagB'))this.eigenBis=t+Math.min(350,(rttMs||0)+100);
    this.ereignisse(ev);
    if(this.kx||this.ky){const k=1-Math.pow(0.72,dt),x=this.kx*k,y=this.ky*k;s.px+=x;s.py+=y;this.kx-=x;this.ky-=y;
      if(Math.abs(this.kx)+Math.abs(this.ky)<0.1)this.kx=this.ky=0;}
    if(ich&&this.ziel&&t-this.lastPub>=33){this.lastPub=Math.max(this.lastPub+33,t-33);
      const r=v=>Math.round(v*100)/100;rtSendSchnell({t:'hm',x:r(s.b[0]),y:r(s.b[1]),vx:r(s.b[2]),vy:r(s.b[3])});}
  },
  // Schnappschuss des Chefs mit der eigenen Vorschau abgleichen
  abgleich(q,hart){
    const s=this.s,g=hkFest,t=performance.now();
    g.px=q.px;g.py=q.py;g.vx=q.vx;g.vy=q.vy;g.pause=0;g.ohne=s.ohne;g.tt=q.tt|0;g.u=q.u||0;
    if(this.lv&&!q.tt)toast(nameOf(duellIds()[0])+' hat eine ältere Arena. Darum spielt ihr auf dem klassischen Tisch.');
    s.tt=this.lv=q.tt|0;if(s.tt){const d=g.u+this.weg()-s.u;s.u+=Math.abs(d)>12?d:d*.2;}   // Tischuhr weich nachstellen
    if(!q.pa)hkTakt(g,null,null,this.weg(),0,0,true);  // um die halbe Laufzeit nachführen
    const ex=g.px-s.px,ey=g.py-s.py;
    if(hart||q.pa||ex*ex+ey*ey>90*90){s.px=g.px;s.py=g.py;s.vx=g.vx;s.vy=g.vy;this.kx=this.ky=0;return;}
    if(t<this.eigenBis)return;                         // der Chef kennt meinen Schlag noch nicht
    s.vx=g.vx;s.vy=g.vy;this.kx=ex;this.ky=ey;
  },
  // Raumlage eines Tons: links auf dem Schirm klingt links
  pan(x){return (this.X(x)/HK_W-.5)*1.3;},
  ereignisse(ev){
    if(!ev.length)return;
    const s=this.s,f=this.fx,t=performance.now(),v=Math.hypot(s.vx,s.vy);
    const a=ev.includes('schlagA'),b=ev.includes('schlagB');
    if(a||b)f.farbe=colorOf(duellIds()[a?0:1]);
    if(ev.includes('schlag')&&t-f.schlagT>90){f.schlagT=t;
      const m=a?s.a:s.b,x=this.X(m[0]*.3+s.px*.7),y=m[1]*.3+s.py*.7,k=Math.min(1,v/HK_VMAX),hart=k>.7;   // k: Härte 0 … 1, trägt Ton und Bild
      const w=Math.atan2(s.py-m[1],this.X(s.px)-this.X(m[0]));
      Klang.fein(hart?'schmetter':'schlag',{vol:.22+.78*k,hoehe:hart?.92+.16*k:.9+.3*k,pan:this.pan(s.px),sonst:()=>Klang.treffer(600)});
      f.winkel=w;f.spin=(Math.random()-.5)*k*.5;Saft.anstoss('hkPuck',.08+.26*k);Saft.anstoss(a?'hkA':'hkB',.04+.13*k);
      if(k>.3)Saft.splitter(x,y,['#ffffff',f.farbe],2+Math.round(k*9),{winkel:w,streu:1.5,tempo:1.5+k*6,leben:10+k*12,g:0,gross:2+k*3});
      if(hart){Saft.ring(x,y,f.farbe,18+k*20,13,3.5);Saft.stoss(Math.cos(w)*k*4.5,Math.sin(w)*k*4.5);}
    }else if(ev.includes('wand')&&t-f.wandT>70){f.wandT=t;
      const k=Math.min(1,v/HK_VMAX),ty=Math.abs(s.py-hkTorY(s)),tw=hkTor(s),rx=this.X(s.px);
      const pf=(s.px<HK_PR+14||s.px>HK_W-HK_PR-14)&&ty>=tw&&ty<tw+15&&v>4;   // dicht am Tor vorbei: der Pfosten klingt
      f.spin*=-.6;f.winkel=Math.atan2(s.vy,this.X(s.px+s.vx)-rx);Saft.anstoss('hkPuck',.22*k);
      const g=rx<HK_W/2?0:HK_W,oy=s.py<HK_H/2?0:HK_H,seite=Math.min(rx,HK_W-rx)<Math.min(s.py,HK_H-s.py),bx=seite?g:rx,by=seite?s.py:oy;
      if(k>.12){f.bande.push({x:bx,y:by,l:1,k});if(f.bande.length>6)f.bande.shift();}
      if(pf){Klang.fein('pfosten',{vol:.45+.55*k,pan:this.pan(s.px),sonst:()=>Klang.wand()});Saft.anstoss(rx<HK_W/2?'hkPl':'hkPr',5);
        Saft.splitter(bx,by,['#ffffff','#ffe9a8'],8,{tempo:3.4,leben:20,g:0,gross:3});Saft.stoss(rx<HK_W/2?-3:3,0);}
      else{Klang.fein('wand',{vol:.15+.65*k,hoehe:.94+.14*k,pan:this.pan(s.px),sonst:()=>Klang.wand()});
        if(k>.4)Saft.splitter(bx,by,'#bfeaff',Math.round(k*5),{winkel:f.winkel,streu:1.8,tempo:2+k*2,leben:14,g:0,gross:2.4});}
    }
    // Pilz und Drehkreuz: ein heller, federnder Stoß, das Kreuz tiefer und hölzern
    for(let i=0;i<2;i++)if(ev.includes('pilz'+i)){const p=hkTisch(s).pilze[i],P=f.pilz||(f.pilz=[-1e4,-1e4]);if(t-P[i]<90)continue;P[i]=t;
      Klang.fein('schlag',{vol:.8,hoehe:1.32,pan:this.pan(p[0]),sonst:()=>Klang.treffer(800)});Saft.anstoss('hkPilz'+i,.3);Saft.anstoss('hkPuck',.2);Saft.ring(p[0],p[1],'#ffd76a',p[2]+22,14,3);}
    if(ev.includes('kreuz')&&t-(f.kreuzT||0)>110){f.kreuzT=t;Klang.fein('wand',{vol:.75,hoehe:.72,pan:this.pan(s.px),sonst:()=>Klang.wand()});Saft.anstoss('hkKreuz',.08);Saft.splitter(this.X(s.px),s.py,'#f5cf83',5,{tempo:2.4,leben:16,g:0,gross:2.6});}
    if(ev.includes('torA')||ev.includes('torB')){
      const fuerA=ev.includes('torA'),j=duellIds()[fuerA?0:1],c=colorOf(j),li=this.X(fuerA?HK_W:0)<HK_W/2,gut=!this.spielt()||j===myJid;
      // Der Puck fliegt aus seiner letzten Lage in das Netz. Die Spur kennt sie noch, der Rechenstand liegt schon beim Anstoß.
      const q=f.spur[(f.n+13)%14],q0=f.spur[(f.n+12)%14],da=f.n>1&&q&&q0,r=li?-1:1,tm=hkTorY(s),tw=hkTor(s);
      f.netz={x:da?q[0]:li?14:HK_W-14,y:Math.max(tm-tw,Math.min(tm+tw,da?q[1]:tm)),vx:r*Math.max(5,da?Math.abs(q[0]-q0[0]):9),vy:da?Math.max(-6,Math.min(6,q[1]-q0[1])):0,li,l:1,drin:false};
      Klang.fein(gut?'tor':'gegentor',{vol:gut?1:.8,streu:0,pan:li?-.4:.4,sonst:()=>Klang.punkt()});
      Saft.stoss(r*(gut?9:6),0);Saft.ring(li?0:HK_W,tm,c,gut?190:120,34,gut?7:4);
      if(gut)Saft.splitter(li?12:HK_W-12,tm,[c,'#ffffff','#ffd76a'],26,{winkel:li?0:Math.PI,streu:1.9,tempo:8,leben:46,g:.05,gross:5});
      f.tor=1;f.torF=c;f.torL=li;f.torT=j===myJid?'Tor!':'Tor für '+nameOf(j).replace(/^[^\p{L}\p{N}]+/u,'');   // ohne Bot-Emoji (Z66)
      f.n=0;f.t=0;f.ein=false;this.punkte(fuerA?0:1);
    }
  },
  onRt(from,d){
    const s=this.s;if(!s)return;
    if(d.t==='hm'){if(istChef()&&from===duellGegner(myJid))this.gegnerZiel=d.vx==null?[d.x,d.y]:[d.x,d.y,d.vx,d.vy,performance.now()];return;}
    if(d.t==='ht'){if(from===duellGegner(myJid))this.kennt=true;return;}
    if(d.t==='hx'){if(!istChef()&&from===duellIds()[0]&&d.n)this.sagAb(String(d.n).slice(0,20));return;}
    if(d.t==='hs'&&!istChef()){
      if(this.over)return;
      const torA=d.s.sa>s.sa,torB=d.s.sb>s.sb,neu=d.s.sa!==s.sa||d.s.sb!==s.sb,erst=this.erst;this.erst=false;   // vor dem Überschreiben vergleichen
      s.sa=d.s.sa;s.sb=d.s.sb;this.netPa=!!d.s.pa;s.ohne=d.s.h||0;
      const t=performance.now(),alt=this.net,z=alt?Math.max(1,Math.min(6,(t-alt.at)/16.67)):0;
      const mit=(p,v)=>{const q=[p[0],p[1],0,0];if(v&&z){q[2]=Math.max(-16,Math.min(16,(p[0]-v[0])/z));q[3]=Math.max(-16,Math.min(16,(p[1]-v[1])/z));}return q;};
      this.net={px:d.s.px,py:d.s.py,vx:d.s.vx,vy:d.s.vy,at:t,a:mit(d.s.a,alt&&alt.a),b:mit(d.s.b,alt&&alt.b)};
      if(erst){s.a[0]=d.s.a[0];s.a[1]=d.s.a[1];if(!this.ziel){s.b[0]=d.s.b[0];s.b[1]=d.s.b[1];}}
      this.abgleich(d.s,erst||torA||torB);
      if(neu){if(erst)this.punkte();else if(torA||torB)this.ereignisse([torA?'torA':'torB']);else this.punkte();}   // nach dem Neuladen kein Jubel für alte Tore
      if(s.sa>=HK_ZIEL||s.sb>=HK_ZIEL)this.finish();
      return;
    }
    if(d.t==='hw'){const a=d.sa>s.sa,b=d.sb>s.sb,neu=!this.over&&!this.erst&&(a||b);s.sa=d.sa;s.sb=d.sb;   // das Siegtor kommt oft nur hier an
      if(neu)this.ereignisse([a?'torA':'torB']);else this.punkte();this.finish();}
  },
  punkte(neu){
    const d=duellIds(),s=this.s,z=(i,n)=>'<b class="hkz'+(neu===i?' hkneu':'')+'" style="color:'+colorOf(d[i])+'">'+n+'</b>',
      lampen=(i,n)=>'<span class="hkl'+(n===HK_ZIEL-1?' hkfast':'')+'" style="color:'+colorOf(d[i])+'" aria-hidden="true">'+Array.from({length:HK_ZIEL},(_,k)=>'<i'+(k<n?' class="an"':'')+'></i>').join('')+'</span>',
      w=(i,n)=>'<span class="hkn"><span class="nmk" style="color:'+colorOf(d[i])+'">'+esc(d[i]===myJid&&!(typeof HAELFTE!=='undefined'&&HAELFTE)?'Du':nameOf(d[i]))+'</span>'+lampen(i,n)+'</span>',
      sp=this.spiegel(),l=sp?1:0,r=sp?0:1,n=[s.sa,s.sb];   // wie auf dem Feld: ich stehe links
    $('hk-stand').innerHTML=w(l,n[l])+z(l,n[l])+'<i>:</i>'+z(r,n[r])+w(r,n[r]);
  },
  finish(){
    if(this.over)return;this.over=true;
    const s=this.s;if(istChef())rtSend({t:'hw',sa:s.sa,sb:s.sb});
    if(this.spielt()&&typeof kampagneErgebnis==='function')kampagneErgebnis(this.spiegel()?hkSterne(s.sb,s.sa):hkSterne(s.sa,s.sb));   // Sterne nur allein gespeichert
    const sj=s.sa>=HK_ZIEL?duellIds()[0]:duellIds()[1];duellEnde(sj);
    const sp=this.spiegel();
    setTimeout(()=>{if(game===gHockey)showOverlay(sj===myJid?'🏆 Du gewinnst!':'✨ '+nameOf(sj)+' gewinnt!',(sp?s.sb:s.sa)+' : '+(sp?s.sa:s.sb),null,{stand:duellIds().slice(0,2).map((j,i)=>({j,p:i?s.sb:s.sa}))});},1000);
  },
  X(v){return this.spiegel()?HK_W-v:v;},
  rand(x,r){const e=HK_ECKE;x.beginPath();x.moveTo(e,r);x.arcTo(HK_W-r,r,HK_W-r,e,e-r);x.arcTo(HK_W-r,HK_H-r,HK_W-e,HK_H-r,e-r);x.arcTo(r,HK_H-r,r,HK_H-e,e-r);x.arcTo(r,r,e,r,e-r);x.closePath();},
  // Tisch einmal zeichnen und behalten: Licht von links oben, polierte Platte mit Luftlöchern, Bande aus Aluminium,
  // Torschächte mit Netz in den Farben der Spieler, runde Ecken wie in der Physik
  tisch(w,h,fl,fr){
    const wandert=!!hkTisch(this.s).wander,key=w+'|'+h+'|'+fl+'|'+fr+'|'+wandert;if(this._tk===key)return this._t;
    if(typeof document.createElement!=='function')return null;
    const c=this._t||document.createElement('canvas');c.width=w;c.height=h;
    const x=c.getContext('2d',{alpha:false});if(!x||typeof x.arcTo!=='function')return null;
    this._t=c;this._tk=key;x.setTransform(w/HK_W,0,0,h/HK_H,0,0);
    const verlauf=(g,...st)=>{st.forEach(([o,f])=>g.addColorStop(o,f));return g;};
    // Eckbleche außerhalb der Bande, mit Schraube
    x.fillStyle=verlauf(x.createLinearGradient(0,0,HK_W,HK_H),[0,'#5d6f8c'],[.12,'#2c3850'],[.88,'#1a2338'],[1,'#33415e']);x.fillRect(0,0,HK_W,HK_H);
    for(const [ex,ey] of [[8,8],[HK_W-8,8],[8,HK_H-8],[HK_W-8,HK_H-8]]){x.fillStyle='rgba(0,0,0,.4)';x.beginPath();x.arc(ex+.7,ey+1,3.6,0,7);x.fill();x.fillStyle='#a9b8d2';x.beginPath();x.arc(ex,ey,3.2,0,7);x.fill();
      x.strokeStyle='#4a5874';x.lineWidth=1;x.beginPath();x.moveTo(ex-2,ey-1.4);x.lineTo(ex+2,ey+1.4);x.stroke();}
    this.rand(x,0);x.save();x.clip();
    x.fillStyle=verlauf(x.createLinearGradient(0,0,HK_W*.8,HK_H),[0,'#2b6d94'],[.45,'#1b4a72'],[1,'#0d2144']);x.fillRect(0,0,HK_W,HK_H);
    x.fillStyle=verlauf(x.createRadialGradient(HK_W/2,HK_H/2,40,HK_W/2,HK_H/2,290),[0,'rgba(120,205,240,.16)'],[.6,'rgba(8,18,40,0)'],[1,'rgba(4,10,26,.55)']);x.fillRect(0,0,HK_W,HK_H);
    for(let i=12;i<HK_W;i+=19)for(let k=17;k<HK_H;k+=19){x.fillStyle='rgba(4,12,28,.5)';x.beginPath();x.arc(i,k,1.2,0,7);x.fill();x.fillStyle='rgba(190,230,255,.17)';x.beginPath();x.arc(i+.5,k+.6,.8,0,7);x.fill();}
    if(!wandert)for(const [gx,f] of [[0,fl],[HK_W,fr]]){            // Torräume
      x.beginPath();x.arc(gx,HK_H/2,HK_TOR+11,0,7);x.globalAlpha=.3;x.fillStyle=verlauf(x.createRadialGradient(gx,HK_H/2,8,gx,HK_H/2,HK_TOR+11),[0,f],[1,'rgba(0,0,0,0)']);x.fill();x.globalAlpha=.8;x.lineWidth=2.5;x.strokeStyle=f;x.stroke();x.globalAlpha=1;}
    // Linien, im Mittelkreis der Anker der Werft
    x.strokeStyle='rgba(150,222,245,.5)';x.lineWidth=2;
    x.beginPath();x.moveTo(HK_W/2,0);x.lineTo(HK_W/2,HK_H/2-46);x.moveTo(HK_W/2,HK_H/2+46);x.lineTo(HK_W/2,HK_H);x.moveTo(HK_W/2+46,HK_H/2);x.arc(HK_W/2,HK_H/2,46,0,7);x.stroke();
    x.strokeStyle='rgba(150,222,245,.17)';x.lineWidth=5;x.lineCap='round';x.beginPath();x.arc(HK_W/2,HK_H/2-22,5.5,0,7);x.moveTo(HK_W/2,HK_H/2-16);x.lineTo(HK_W/2,HK_H/2+25);x.moveTo(HK_W/2-11,HK_H/2-7);x.lineTo(HK_W/2+11,HK_H/2-7);
    x.moveTo(HK_W/2+23,HK_H/2+5);x.arc(HK_W/2,HK_H/2+3,23,.08,Math.PI-.08);x.stroke();
    x.fillStyle='rgba(150,222,245,.7)';for(const p of [.3,.7]){x.beginPath();x.arc(HK_W*p,HK_H/2,3,0,7);x.fill();}
    // Glanz der Deckenlampe auf der polierten Platte
    x.fillStyle=verlauf(x.createLinearGradient(40,0,250,210),[0,'rgba(255,255,255,0)'],[.42,'rgba(255,255,255,.075)'],[.5,'rgba(255,255,255,.03)'],[.58,'rgba(255,255,255,.055)'],[1,'rgba(255,255,255,0)']);x.fillRect(0,0,HK_W,HK_H);
    // Schatten, den die Bande links und oben auf die Platte wirft
    x.strokeStyle='rgba(2,8,22,.3)';x.lineWidth=16;x.save();x.translate(3,4);this.rand(x,0);x.stroke();x.restore();
    x.restore();
    // Bande: dunkle Kante, Aluminium, Lichtkante
    x.strokeStyle='#0a1630';x.lineWidth=9;this.rand(x,1);x.stroke();
    x.strokeStyle=verlauf(x.createLinearGradient(0,0,HK_W*.55,HK_H),[0,'#d9f2ff'],[.3,'#7fb6d4'],[.7,'#4a7fa6'],[1,'#8cc4e0']);x.lineWidth=4.5;this.rand(x,2);x.stroke();
    x.strokeStyle='rgba(255,255,255,.55)';x.lineWidth=.9;this.rand(x,1.2);x.stroke();
    if(!wandert)for(const [li,f] of [[1,fl],[0,fr]])this.schacht(x,li,f,HK_H/2,HK_TOR);
    else{const T=hkTisch(this.s),u=T.wander.a+T.tor+HK_PR;x.strokeStyle='rgba(223,243,255,.35)';x.lineWidth=2;x.setLineDash([3,6]);x.beginPath();for(const gx of [7,HK_W-7]){x.moveTo(gx,HK_H/2-u);x.lineTo(gx,HK_H/2+u);}x.stroke();x.setLineDash([]);}   // die Schienen der Tore
    return c;
  },
  // Wanderndes Tor als fertiges Bild, je Seite und Farbe einmal gezeichnet
  torBild(li,f,tw){
    const cv=$('hk-cv'),L=this._tb||(this._tb={}),key=li+f+cv.width+'|'+cv.height;if(L[li]&&L[li].key===key)return L[li].c;
    const c=document.createElement('canvas'),kx=cv.width/HK_W,ky=cv.height/HK_H;c.width=Math.ceil(HK_NETZ*kx);c.height=Math.ceil((tw+HK_PR)*2*ky);
    const x=c.getContext('2d');if(!x)return null;x.setTransform(kx,0,0,ky,li?0:(HK_NETZ-HK_W)*kx,(tw+HK_PR-HK_H/2)*ky);this.schacht(x,li,f,HK_H/2,tw);L[li]={key,c};return c;
  },
  // Torschacht mit Netz, so breit, wie der ganze Puck durchpasst
  schacht(x,li,f,mitte,tw){
      const y0=mitte-tw-HK_PR,hh=(tw+HK_PR)*2;
      x.save();if(!li){x.translate(HK_W,0);x.scale(-1,1);}x.beginPath();x.rect(0,y0,HK_NETZ,hh);x.clip();
      const g=x.createLinearGradient(0,0,HK_NETZ,0);g.addColorStop(0,'#02040b');g.addColorStop(.7,'#071022');g.addColorStop(1,'rgba(7,16,34,.25)');x.fillStyle=g;x.fillRect(0,y0,HK_NETZ,hh);
      x.strokeStyle='rgba(214,228,250,.34)';x.lineWidth=.9;x.beginPath();for(let k=-3;k<20;k++){x.moveTo(0,y0+k*9);x.lineTo(HK_NETZ,y0+k*9+HK_NETZ);x.moveTo(0,y0+k*9+HK_NETZ);x.lineTo(HK_NETZ,y0+k*9);}x.stroke();
      x.restore();x.fillStyle=f;x.fillRect(li?0:HK_W-3.5,y0,3.5,hh);
  },
  // Was der Tisch Eigenes hat: wandernde Tore, Pilze, Drehkreuz. Der feste Tisch darunter bleibt ein fertiges Bild
  aufbau(x,fl,fr,jetzt,ruhig){
    const s=this.s,T=hkTisch(s),sp=this.spiegel();
    if(T.wander){const m=hkTorY(s),tw=hkTor(s);
      for(const [li,f] of [[1,fl],[0,fr]]){const gx=li?0:HK_W;this.fleck(x,f,gx,m,tw+22,.5);x.strokeStyle=f;x.globalAlpha=.8;x.lineWidth=2.5;x.beginPath();x.arc(gx,m,tw+11,0,7);x.stroke();
        x.globalAlpha=1;const c=this.torBild(li,f,tw);if(c)x.drawImage(c,li?0:HK_W-HK_NETZ,m-tw-HK_PR,HK_NETZ,(tw+HK_PR)*2);}}
    if(T.pilze)T.pilze.forEach(([px,py,r],i)=>{const q=Saft.feder('hkPilz'+i),g=this.fx.pilz&&jetzt-this.fx.pilz[i]<260?1-(jetzt-this.fx.pilz[i])/260:0;
      this.fleck(x,'#00040e',px+4,py+6,r*1.45,.95);if(g)this.fleck(x,'#ffd76a',px,py,r*2.6,g);
      x.save();x.translate(px,py);x.scale(1+q,1+q);
      x.fillStyle='#7d2230';x.beginPath();x.arc(0,1.5,r,0,7);x.fill();x.fillStyle=g?'#ff7a5c':'#e2483f';x.beginPath();x.arc(0,-.6,r-1.2,0,7);x.fill();
      x.fillStyle='#fff4e0';for(const [a,b,c] of [[-6,-6,3.6],[6.5,-4,2.8],[-1,6,3.2],[8,6,2],[-9.5,4,2]]){x.beginPath();x.arc(a,b,c,0,7);x.fill();}
      x.fillStyle='rgba(255,255,255,.35)';x.beginPath();x.ellipse(-5,-9,6,2.6,-.5,0,7);x.fill();x.restore();});
    if(T.kreuz){const K=T.kreuz,w=(s.u||0)*K.w*(sp?-1:1),q=Saft.feder('hkKreuz');
      this.fleck(x,'#00040e',K.x+4,K.y+7,K.r+16,.7);x.save();x.translate(K.x,K.y);x.rotate(w);x.scale(1+q,1+q);x.lineCap='round';
      for(const [lw,c,o] of [[13,'#0a1630',0],[10,'#c98a3c',0],[4,'#f5cf83',-2]]){x.strokeStyle=c;x.lineWidth=lw;x.beginPath();x.moveTo(-K.r,o);x.lineTo(K.r,o);x.moveTo(o,-K.r);x.lineTo(o,K.r);x.stroke();}
      x.restore();x.fillStyle='#0a1630';x.beginPath();x.arc(K.x,K.y,10,0,7);x.fill();x.fillStyle='#dfe8f8';x.beginPath();x.arc(K.x,K.y,7.5,0,7);x.fill();x.fillStyle='#8fa3c4';x.beginPath();x.arc(K.x,K.y,3,0,7);x.fill();}
  },
  // Weicher Lichtfleck, je Farbe einmal gezeichnet (statt shadowBlur, das auf dem iPad zu teuer ist)
  fleck(x,farbe,px,py,r,a){
    if(a<=0||typeof document.createElement!=='function')return;const L=this._fl||(this._fl={});let c=L[farbe];
    if(!c){c=document.createElement('canvas');c.width=c.height=64;const k=c.getContext('2d');if(!k||!k.createRadialGradient)return;
      const g=k.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,farbe);g.addColorStop(1,'rgba(0,0,0,0)');k.globalAlpha=.55;k.fillStyle=g;k.fillRect(0,0,64,64);k.fillStyle=g;k.globalAlpha=.45;k.beginPath();k.arc(32,32,18,0,7);k.fill();L[farbe]=c;}
    x.globalAlpha=Math.min(1,a);x.drawImage(c,px-r,py-r,r*2,r*2);x.globalAlpha=1;
  },
  schild(x,text,y,gr,farbe,a){
    x.globalAlpha=a==null?1:a;x.font='900 '+gr+'px system-ui';x.textAlign='center';x.lineJoin='round';
    x.lineWidth=gr/5;x.strokeStyle='rgba(4,9,20,.8)';x.strokeText(text,HK_W/2,y,HK_W*.8);x.fillStyle=farbe;x.fillText(text,HK_W/2,y,HK_W*.8);x.globalAlpha=1;
  },
  // Schweif als spitz zulaufendes Band durch die letzten Lagen des Pucks. An jedem Knick (Schlag, Bande) setzt es neu an.
  schweif(x,breit,laenge){
    const f=this.fx,n=Math.min(laenge,f.n);if(n<3)return;const P=i=>f.spur[(f.n-1-i+140)%14];
    x.beginPath();
    for(let i=0;i<n-1;i++){const p=P(i),q=P(i+1),dx=p[0]-q[0],dy=p[1]-q[1],d=Math.hypot(dx,dy);if(d<.01)continue;
      let j=i+1;while(j<n-1){const o=P(j),r=P(j+1),u=o[0]-r[0],w=o[1]-r[1];if(u*dx+w*dy<.96*d*Math.hypot(u,w))break;j++;}   // so weit geht es geradeaus
      const z=P(j),l=Math.hypot(p[0]-z[0],p[1]-z[1])||1,nx=-(p[1]-z[1])/l,ny=(p[0]-z[0])/l,b=breit*(1-i/(n-1)),c=breit*(1-j/(n-1));
      x.moveTo(p[0]+nx*b,p[1]+ny*b);x.lineTo(z[0]+nx*c,z[1]+ny*c);x.lineTo(z[0]-nx*c,z[1]-ny*c);x.lineTo(p[0]-nx*b,p[1]-ny*b);x.closePath();i=j-1;}
    x.fill();
  },
  // Stauchen quer zur Schlagrichtung und Strecken in Fahrtrichtung, um den Mittelpunkt des Körpers
  gestaucht(x,px,py,winkel,k,fn){x.save();x.translate(px,py);if(k){x.rotate(winkel);x.scale(1-k,1+k*.7);x.rotate(-winkel);}fn();x.restore();},
  puckBild(x,dreh){
    Bild.zeichne(x,'hk_puck',0,0,HK_PR*2.2,HK_PR*2.2)||this.scheibe(x,0,0,HK_PR,'#f4f7ff');
    x.strokeStyle='rgba(70,105,180,.55)';x.lineWidth=1.5;x.beginPath();for(let i=0;i<3;i++){const w=dreh+i*2.094;x.moveTo(Math.cos(w)*4.6,Math.sin(w)*4.6);x.arc(0,0,4.6,w,w+.9);}x.stroke();   // Prägung: Man sieht, wie er sich dreht
  },
  zeichne(dt){
    dt=dt||1;
    const cv=$('hk-cv'),x=buehneScharf(cv,HK_W,HK_H),s=this.s,sp=this.spiegel(),f=this.fx,jetzt=performance.now(),ruhig=SAFT_RUHIG;
    if(this.over&&f.ruht===cv.width)return;            // Schlussbild steht: nichts mehr zu bewegen, das Ergebnisfenster darüber bleibt flüssig
    const X=v=>sp?HK_W-v:v,d=duellIds(),ca=colorOf(d[0]),cb=colorOf(d[1]);
    const T=this.tisch(cv.width,cv.height,sp?cb:ca,sp?ca:cb);
    if(!T||Saft.rx||Saft.ry||Saft.ruck>.3){x.fillStyle='#0a1326';x.fillRect(0,0,HK_W,HK_H);}   // nur ein bewegter Tisch lässt am Rand etwas frei
    x.save();Saft.ruckAnwenden(x);
    if(T)x.drawImage(T,0,0,HK_W,HK_H);
    const TM=hkTorY(s),TW=hkTor(s);if(s.tt)this.aufbau(x,sp?cb:ca,sp?ca:cb,jetzt,ruhig);
    const pause=!this.over&&(istChef()?s.pause>0:(this.net?this.netPa:true)),px=X(s.px),v=Math.hypot(s.vx,s.vy);
    f.t+=dt;
    // Schweif in der Farbe dessen, der zuletzt traf: man sieht, wem der Schuss gehört
    if(pause||this.over)f.n=0;else{const p=f.spur[f.n%14]||(f.spur[f.n%14]=[0,0]);p[0]=px;p[1]=s.py;f.n++;}
    const hz=this.over||pause?0:hkHitze(s),spur=hz>.3?'#ff8a3d':f.farbe;
    // Der Tisch lebt leise: Ein Glanzpunkt läuft an der Bande entlang, oben hin, unten zurück
    if(!ruhig&&T&&!Saft.sparsam){const u=(jetzt/11)%1500;if(u<360)this.fleck(x,'#ffffff',60+u,2,15,.8);else if(u>750&&u<1110)this.fleck(x,'#ffffff',HK_W-60-(u-750),HK_H-2,15,.6);}
    if(f.tor>0){const p=ruhig?.6:.62+.38*Math.cos((1-f.tor)*26),a=Math.min(1,f.tor*1.6)*p;   // Torlicht: das getroffene Tor und die ganze Bande leuchten in der Farbe des Schützen
      this.fleck(x,f.torF,f.torL?0:HK_W,TM,92,a);x.globalAlpha=a*.85;x.strokeStyle=f.torF;x.lineWidth=5;this.rand(x,2);x.stroke();x.globalAlpha=1;}
    for(let i=f.bande.length-1;i>=0;i--){const b=f.bande[i];b.l-=.055*dt;if(b.l<=0){f.bande.splice(i,1);continue;}   // die Bande leuchtet dort auf, wo der Puck anschlug
      const a=b.l*(.35+.65*b.k);this.fleck(x,'#bfeaff',b.x,b.y,16+22*b.k,a);
      x.save();x.beginPath();x.rect(b.x-16-26*b.k,b.y-16-26*b.k,32+52*b.k,32+52*b.k);x.clip();x.globalAlpha=a;x.strokeStyle='#ffffff';x.lineWidth=5;this.rand(x,2);x.stroke();x.restore();}
    for(const [li,n] of [[1,'hkPl'],[0,'hkPr']]){const w=Saft.feder(n,420);for(const y of [TM-TW-HK_PR,TM+TW+HK_PR]){   // Pfosten zittern nach einem Pfostenschuss
      x.fillStyle='rgba(2,8,22,.5)';x.beginPath();x.arc((li?4:HK_W-4)+1.5,y+2.2+w,5,0,7);x.fill();x.fillStyle=w?'#fff3c4':'#dfe8f8';x.beginPath();x.arc(li?4:HK_W-4,y+w,4.6,0,7);x.fill();x.fillStyle='#fff';x.beginPath();x.arc((li?4:HK_W-4)-1.2,y+w-1.4,1.5,0,7);x.fill();}}
    this.imNetz(x,dt);
    // Puck auf dem Tisch oder als Einwurf von oben. Der Anstoßpunkt pulst die ganze Pause über, der Puck fällt kurz nach dem Tor
    const fall=pause?Math.max(0,Math.min(1,(f.t-24)/15)):1,da=!this.over&&fall>0,hoch=ruhig?0:1-Ease.rein(fall);
    if(pause&&!f.ein&&fall>=1){f.ein=true;Klang.fein('einwurf',{vol:.7,pan:this.pan(s.px),sonst:()=>Klang.tipp()});Saft.ring(px,s.py,'#dff3ff',24,16,3);f.winkel=0;Saft.anstoss('hkPuck',-.13);}
    if(pause){const w=ruhig?.6:.5+.5*Math.sin(jetzt/130);x.strokeStyle='rgba(255,255,255,'+(.35+.4*w)+')';x.lineWidth=2;x.beginPath();x.arc(px,s.py,HK_PR+4+w*4,0,7);x.stroke();}
    if(da&&!pause&&!Saft.sparsam){this.fleck(x,spur,px,s.py,24+v*.4,.22+v*.03);      // Luftkissen: der Puck macht die Löcher unter sich hell
      x.fillStyle='#e8f8ff';for(let i=12+19*Math.max(0,Math.ceil((px-42)/19));i<px+30&&i<HK_W;i+=19)for(let k=17+19*Math.max(0,Math.ceil((s.py-47)/19));k<s.py+30&&k<HK_H;k+=19){const e=Math.hypot(i-px,k-s.py);if(e<30){x.globalAlpha=(1-e/30)*.75;x.beginPath();x.arc(i,k,1.3,0,7);x.fill();}}x.globalAlpha=1;}
    if(v>2.5&&!pause){x.globalAlpha=Math.min(.5,v/18);x.fillStyle=spur;this.schweif(x,HK_PR*.85,14);x.globalAlpha=Math.min(.55,v/20);x.fillStyle=hz>.3?'#ffe2a0':'#ffffff';this.schweif(x,HK_PR*.34,7);x.globalAlpha=1;}
    const schatten=(gx,gy,r,a)=>this.fleck(x,'#00040e',gx,gy,r,a);
    const schl=(m,c,feder,merk)=>{const mx=X(m[0]),my=m[1],alt=f[merk]||(f[merk]=[mx,my]),vx=(mx-alt[0])/dt,vy=(my-alt[1])/dt,t=Math.hypot(vx,vy);
      const tr=Saft.feder(feder),k=tr||(ruhig?0:-Math.min(.09,t*.007)),w=tr?f.winkel:Math.atan2(vy,vx);
      if(t>5&&!ruhig){x.globalAlpha=Math.min(.28,t/45);x.fillStyle=c;x.beginPath();x.arc(mx-vx*1.3,my-vy*1.3,HK_MR*.86,0,7);x.arc(mx-vx*.6,my-vy*.6,HK_MR*.94,0,7);x.fill();x.globalAlpha=1;}
      schatten(mx+4,my+6,HK_MR*1.35,.95);
      this.gestaucht(x,mx,my,w,k,()=>Bild.zeichne(x,'hk_schlaeger',0,0,HK_MR*2.2,HK_MR*2.2,0,c)||(this.scheibe(x,0,0,HK_MR,c),this.scheibe(x,0,0,HK_MR*.45,'#e8eefc')));
      alt[0]=mx;alt[1]=my;};
    if(da){
      if(!pause){f.dreh+=(f.spin+v*.006*(f.spin<0?-1:1))*dt;f.spin*=Math.pow(.985,dt);}
      schatten(px+3+hoch*16,s.py+4.5+hoch*22,HK_PR*(1.5+hoch*.9),.85-hoch*.5);
      if(hz>0){const w=ruhig?.9:.75+.25*Math.sin(jetzt/70);this.fleck(x,'#ff7a2e',px,s.py,HK_PR+16,hz*w);this.fleck(x,'#ffd76a',px,s.py,HK_PR+8,hz*w);
        if(hz>.3&&v>3&&Math.random()<.3*dt)Saft.splitter(px,s.py,['#ffd76a','#ff8a3d'],1,{tempo:1.4,leben:22,g:-.03,gross:3});}
      const tr=Saft.feder('hkPuck',260);x.globalAlpha=Math.min(1,fall*2.5);
      this.gestaucht(x,px,s.py-hoch*14,tr?f.winkel:Math.atan2(s.vy,X(s.px+s.vx)-px),tr||(ruhig||pause?0:-Math.min(.12,v*.009)),()=>{if(hoch)x.scale(1+hoch*.9,1+hoch*.9);this.puckBild(x,f.dreh);});x.globalAlpha=1;
    }
    schl(s.a,ca,'hkA','ma');schl(s.b,cb,'hkB','mb');
    Saft.zeichne(x,dt,HK_W,HK_H);
    if(f.tor>0){f.tor-=dt/(this.over?110:70);const e=1-f.tor,k=ruhig?1:Ease.feder(Math.min(1,e*(this.over?7:4.5)));this.schild(x,f.torT,HK_H*.3,Math.max(1,42*k),f.torF,Math.min(1,f.tor*4));}
    else if(pause){const letzt=s.sa===HK_ZIEL-1||s.sb===HK_ZIEL-1;const neu=s.tt&&!s.sa&&!s.sb;this.schild(x,neu?hkTisch(s).regel:letzt?'Ein Tor fehlt noch!':'Anstoß …',neu?HK_H*.4:HK_H*.22,neu?26:18,neu||letzt?'#ffd76a':'#dfeaff');}
    else if(hz>0&&s.ohne<1080)this.schild(x,'Der Puck wird heiß!',HK_H*.22,18,'#ffb15c',Math.min(1,(1080-s.ohne)/40));
    x.restore();
    if(this.over&&f.tor<=0&&!f.netz&&!f.bande.length&&!Saft.teile.length&&!Saft.mehr.length)f.ruht=cv.width;
  },
  // Nach dem Tor: Der Puck schlägt ins Netz, das Netz gibt nach, er rutscht zurück und versinkt im Schacht
  imNetz(x,dt){
    const n=this.fx.netz;if(!n)return;
    n.x+=n.vx*dt;n.y+=n.vy*dt;const tief=n.li?6:HK_W-6,oben=hkTorY(this.s)-hkTor(this.s),unten=hkTorY(this.s)+hkTor(this.s);
    if(n.li?n.x<tief:n.x>tief){n.x=tief;n.vx*=-.16;n.vy*=.4;if(!n.drin){n.drin=true;Saft.anstoss('hkNetz',9);}}
    if(n.y<oben||n.y>unten){n.y=Math.max(oben,Math.min(unten,n.y));n.vy*=-.4;}
    if(n.drin){const r=Math.pow(.86,dt);n.vx*=r;n.vy*=r;n.l-=dt/(this.over?120:46);}
    if(n.l<=0){this.fx.netz=null;return;}
    const b=Saft.feder('hkNetz',460),g=n.li?0:HK_W,r=n.li?1:-1,k=n.drin?.84+.16*n.l:1;
    this.fleck(x,'#00040e',n.x+2,n.y+3,HK_PR*1.5,.8*n.l);
    x.save();x.globalAlpha=Math.min(1,n.l*2);x.translate(n.x,n.y);x.scale(k,k);this.puckBild(x,this.fx.dreh);x.restore();
    x.save();x.globalAlpha=Math.min(1,n.l*2);x.strokeStyle='rgba(236,243,255,.8)';x.lineWidth=1.1;x.beginPath();   // Maschen über dem Puck, vom Aufprall ausgebeult
    for(let i=-3;i<=3;i++){const y=n.y+i*8,w=Math.exp(-i*i/5)*(6+b);x.moveTo(g,y);x.quadraticCurveTo(g+r*(HK_NETZ*.5),y+i*.6,g+r*(HK_NETZ+w-4),y+i*2);}
    for(let j=0;j<3;j++){const q=5+j*6;x.moveTo(g+r*q,n.y-25);x.quadraticCurveTo(g+r*(q+b*.9+3),n.y,g+r*q,n.y+25);}
    x.stroke();x.restore();
  },
  scheibe(x,px,py,r,c){x.fillStyle=c;x.beginPath();x.arc(px,py,r,0,7);x.fill();return true;},
  onLeave(){if(!this.over){this.over=true;showOverlay('✨ Spiel beendet','Dein Gegner hat den Raum verlassen.');}},
  destroy(){if(this.raf)cancelAnimationFrame(this.raf);this.raf=0;}
};
(function(){                                          // Finger/Maus steuert den Schläger
  const cv=$('hk-cv');
  const setz=e=>{if(gameId!=='hockey'||!gHockey.spielt())return;
    const b=cv.getBoundingClientRect();let px=(e.clientX-b.left)/b.width*HK_W,py=(e.clientY-b.top)/b.height*HK_H;
    if(gHockey.spiegel())px=HK_W-px;gHockey.ziel=[px,py];e.preventDefault();};
  // Ein Finger führt. Ein zweiter (Handballen, andere Hand) reißt den Schläger nicht mit; er übernimmt erst, wenn der erste
  // losließ oder länger als eine Sekunde ruht (Safari verschluckt manchmal das Loslassen).
  let fingerT=0;
  cv.addEventListener('pointerdown',e=>{const t=performance.now();if(gHockey.finger!=null&&gHockey.finger!==e.pointerId&&t-fingerT<1000)return;
    gHockey.finger=e.pointerId;fingerT=t;try{cv.setPointerCapture(e.pointerId);}catch(_){}setz(e);});
  cv.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'){if(gHockey.finger==null)gHockey.finger=e.pointerId;if(gHockey.finger!==e.pointerId)return;fingerT=performance.now();}
    if(e.pointerType==='mouse'||e.buttons||e.pressure>0)setz(e);});
  const los=e=>{if(gHockey.finger===e.pointerId)gHockey.finger=null;};
  cv.addEventListener('pointerup',los);cv.addEventListener('pointercancel',los);
  // v16.61 (C13): Tastatur. Loslassen hält den Schläger an, wo er ist (sonst liefe er noch zum letzten Ziel).
  const fremd=e=>{const n=e.target&&e.target.tagName;return e.ctrlKey||e.metaKey||e.altKey||n==='INPUT'||n==='TEXTAREA'||n==='SELECT';};
  const halt=()=>{const s=gHockey.s;if(s&&gHockey.spielt()){const m=istChef()?s.a:s.b;gHockey.ziel=[m[0],m[1]];}};
  addEventListener('keydown',e=>{if(gameId!=='hockey'||fremd(e))return;const k=String(e.key||'').toLowerCase();
    if(HK_TASTE[k]){gHockey.tasten.add(k);e.preventDefault();}});
  addEventListener('keyup',e=>{if(gHockey.tasten.delete(String(e.key||'').toLowerCase())&&!gHockey.tasten.size&&gameId==='hockey')halt();});
  addEventListener('blur',()=>{if(gHockey.tasten.size){gHockey.tasten.clear();if(gameId==='hockey')halt();}});
})();

registerGame('hockey',gHockey);
// ── Bot: Charakter je Kader im Stellungsspiel, Stärke über Hand (tempo je Bild), Blick (alle ms) und Zittern ──
// Gestimmt mit _tests/hockey_lauf.js: Die Siegquote steigt von Pieps bis Omega.
//  Pieps: jagt dem Puck nach und lässt dabei das Tor offen (Anfängerfehler)
//  Kuno: hütet das Tor, stößt erst, wenn der Puck nah am Tor ist
//  Flinka: lauert an der Mittellinie und greift früh an
//  Robo: stößt den Puck genau auf die Mitte des Gegentors, kaum Zittern
//  Omega: liegt er hinten, spielt er wie Flinka, liegt er vorn, wie Kuno, sonst wie Robo
const HK_BOT={1:{art:'jagd',tempo:3,ms:300,zitter:20,schlaf:.3},2:{art:'tor',tempo:2.6,ms:280,zitter:12,schlaf:.4},
  3:{art:'lauer',tempo:4.5,ms:150,zitter:14,schlaf:.12},4:{art:'genau',tempo:4.2,ms:150,zitter:4,schlaf:.15},5:{art:'anpassen',tempo:6.4,ms:70,zitter:3,schlaf:.16}};
// Von Pilzen und Drehkreuz kommt mancher Schuss zurück. Pieps und Kuno sind dort gemütlicher, sonst
// verlöre ein schwaches Kind doppelt so oft wie auf dem klassischen Tisch (gemessen: _tests/hockey_tisch.js)
const HK_RUHIG={tempo:.5,schlaf:.3},hkRuhig=()=>{const T=gHockey.s&&hkTisch(gHockey.s);return T&&soloStufe<3&&(T.pilze||T.kreuz)?HK_RUHIG:null;};
const hkBotTempo=()=>(HK_BOT[soloStufe]||HK_BOT[2]).tempo*(hkRuhig()?hkRuhig().tempo:1);
function botHockey(t){
  const m=botMerk,s=gHockey.s,B=HK_BOT[soloStufe]||HK_BOT[2];
  if(!s||gHockey.over||s.pause>0)return;
  if(m.hkT&&t-m.hkT<B.ms)return;m.hkT=t;                // Reaktionszeit je Stufe
  const ru=hkRuhig();if(Math.random()<B.schlaf+(ru?ru.schlaf:0))return;                     // verschläft einen Blick: So entstehen Lücken, die das Kind nutzen kann
  let art=B.art;if(art==='anpassen')art=s.sb<s.sa?'lauer':s.sb>s.sa?'tor':'genau';
  const b=s.b,R=HK_MR+HK_PR,vor=B.ms/16.67*.6;          // dorthin, wo der Puck beim nächsten Blick ist
  const px=s.px+s.vx*vor,py=Math.max(HK_PR,Math.min(HK_H-HK_PR,s.py+s.vy*vor));
  let zx,zy;const TY=hkTorY(s);
  const angriff=art==='tor'?s.px>HK_W*0.54:s.px>HK_W/2-10;
  if(angriff&&s.px>b[0]-4){                            // Puck hinter dem Schläger: erst zurück und außen herum, sonst Eigentor
    zx=HK_W-HK_MR-2;zy=s.py+(s.py>HK_H/2?-1:1)*(Math.abs(s.py-HK_H/2)>70?6:R);
  }else if(angriff&&s.vx>3.5&&art!=='jagd'){zx=Math.min(HK_W-30,px+R);zy=TY+(py-TY)*.85;}   // schneller Schuss: erst halten
  else if(angriff){
    const zielY=art==='genau'?TY:TY+(py-TY)*.4,dx=px,dy=py-zielY,d=Math.hypot(dx,dy)||1;   // Linie zum Ziel
    const hinter=b[0]>px+R*.6&&Math.abs(b[1]-(py+dy/d*R))<14;
    zx=hinter?px-22:px+dx/d*(R+3);zy=hinter?py-dy/d*22:py+dy/d*(R+3);   // erst dahinter, dann durchziehen
  }else if(art==='jagd'){zx=Math.max(HK_W/2+HK_MR,s.px+40);zy=py;}   // bleibt am Puck, das Tor steht offen
  else if(art==='lauer'){zx=HK_W/2+HK_MR+30;zy=TY+(py-TY)*0.7;}
  else{zx=HK_W-52;zy=TY+(py-TY)*0.5;}
  botRt({t:'hm',x:zx+(Math.random()-.5)*B.zitter,y:zy+(Math.random()-.5)*B.zitter});
}
