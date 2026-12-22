/* ════════════ SPIEL · AIR-HOCKEY (2 · duell-fähig · braucht Blitz) ══════════
   Der Chef des Duells (duellIds()[0]) rechnet die Physik und sendet {t:'hs'}, der Gegner schickt nur seinen
   Schläger ({t:'hm'}), Zuschauer sehen den Zustand. Jeder sieht sich LINKS (der zweite Spieler bekommt das Feld
   gespiegelt). Wer zuerst 7 Tore hat, gewinnt.
   Fest für alle Fassungen im Raum: Feldmaß, Radien, Torbreite und Zielstand. Ein älteres Gerät zeichnet und wertet damit selbst. */
const HK_W=480,HK_H=300,HK_PR=11,HK_MR=20,HK_TOR=58,HK_ZIEL=7,HK_VMAX=13,HK_MVMAX=16,HK_ECKE=56;
const HK_PAUSE=75;                                      // Bilder zwischen Tor und Anstoß: Zeit für den Jubel und zum Ordnen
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
  const ty=s.py-HK_H/2,seite=Math.abs(ty)-HK_TOR,tief=Math.max(HK_PR-s.px,s.px-HK_W+HK_PR),li=s.px<HK_W/2;
  if(tief>0&&seite>=0){
    if(tief<=seite+6.5){s.px=li?HK_PR:HK_W-HK_PR;if(li?s.vx<0:s.vx>0){if(Math.abs(s.vx)>0.8)ev.push('wand');s.vx*=-0.92;}}
    else{s.py=HK_H/2+Math.sign(ty)*(HK_TOR-0.01);if(s.vy*ty>0)s.vy*=-0.6;}
  }else if(tief>0)s.vx+=(li?-1:1)*0.12;                // über der Torlinie zieht das Tor: Kein Puck bleibt darauf liegen
  if(hkEcke(s.px,s.py,HK_PR)){s.px=hkE[0];s.py=hkE[1];
    const vn=s.vx*hkE[2]+s.vy*hkE[3];if(vn<0){if(vn<-0.8)ev.push('wand');s.vx-=1.92*vn*hkE[2];s.vy-=1.92*vn*hkE[3];}}
}
// Heißer Puck: Fällt 15 s lang kein Tor, wird er bis zur 30. Sekunde immer schneller (0 … 1). Das nächste Tor kühlt ihn ab.
// Grund (gemessen, hockey_lauf.js): Zwei vorsichtige Spieler fanden sonst in vier Minuten keinen Sieger.
const hkHitze=s=>Math.max(0,Math.min(1,((s.ohne||0)-900)/900));
// Ein kurzer Teilschritt (dt höchstens 0,5): kein Kreis kann den anderen überspringen
function hkTeil(s,dt,ev){
  s.px+=s.vx*dt;s.py+=s.vy*dt;
  const h=hkHitze(s),vm=HK_VMAX+3*h,br=Math.pow(0.996+0.002*h,dt);s.vx*=br;s.vy*=br;
  hkBande(s,ev);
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
    if(k===4)hkBande(s,ev);                            // immer noch geklemmt: Die Bande hat das letzte Wort, nie der Schub
  }
  const v=Math.hypot(s.vx,s.vy);if(v>vm){s.vx*=vm/v;s.vy*=vm/v;}
}
// Physik mit ruhenden Schlägern (rein, testbar): s={px,py,vx,vy,a:[x,y,vx,vy],b:[…],sa,sb,pause}
function hkSchritt(s,dt){return hkTakt(s,null,null,dt);}
// Ein Bild: Schläger zum Ziel führen und den Puck in Teilschritten mitrechnen. va, vb: Höchsttempo der Schläger.
// sicht: Vorschau beim Gast, Tore zählt nur der Chef.
function hkTakt(s,za,zb,dt,va,vb,sicht){
  const ev=[],ax=s.a[0],ay=s.a[1],bx=s.b[0],by=s.b[1];
  if(za)hkSchlaeger(s.a,za[0],za[1],true,dt,va);
  if(zb)hkSchlaeger(s.b,zb[0],zb[1],false,dt,vb);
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
function hkSchlaeger(m,zx,zy,links,dt,vmax){
  const minX=links?HK_MR:HK_W/2+HK_MR,maxX=links?HK_W/2-HK_MR:HK_W-HK_MR;
  zx=Math.max(minX,Math.min(maxX,zx));zy=Math.max(HK_MR,Math.min(HK_H-HK_MR,zy));
  if(hkEcke(zx,zy,HK_MR)){zx=hkE[0];zy=hkE[1];}
  let dx=zx-m[0],dy=zy-m[1];const d=Math.hypot(dx,dy),mx=(vmax||HK_MVMAX)*dt;
  if(d>mx){dx*=mx/d;dy*=mx/d;}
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
const gHockey={
  buehne:'feld',title:'🏒 Air-Hockey',
  s:null,ziel:null,gegnerZiel:null,raf:0,lastFrame:0,lastPub:0,over:false,net:null,tasten:new Set(),finger:null,
  spielt(){return imDuell();},
  links(){return myJid===duellIds()[0];},              // der Chef spielt links
  init(){
    this.s={px:HK_W/2,py:HK_H/2,vx:0,vy:0,a:[60,HK_H/2,0,0],b:[HK_W-60,HK_H/2,0,0],sa:0,sb:0,pause:90,ohne:0};
    this.ziel=null;this.gegnerZiel=null;this.over=false;this.lastFrame=0;this.tasten.clear();Saft.reset();
    this.net=null;this.netPa=true;this.erst=true;this.eigenBis=0;this.kx=0;this.ky=0;this.still=0;this.finger=null;this.hq=[];
    this.fx={spur:[],n:0,farbe:'#cfe6ff',ring:null,tor:0,torF:'',torT:'',schlagT:0,wandT:0};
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
  tick(){
    const t=performance.now(),dt=this.lastFrame?Math.min(3,(t-this.lastFrame)/16.67):1;this.lastFrame=t;
    const s=this.s;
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
      rtSendSchnell({t:'hs',s:{px:s.px,py:s.py,vx:s.vx,vy:s.vy,a:s.a.slice(0,2),b:s.b.slice(0,2),sa:s.sa,sb:s.sb,pa:s.pause>0?1:0,h:Math.round(s.ohne)}});}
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
    g.px=q.px;g.py=q.py;g.vx=q.vx;g.vy=q.vy;g.pause=0;g.ohne=s.ohne;
    if(!q.pa)hkTakt(g,null,null,this.weg(),0,0,true);  // um die halbe Laufzeit nachführen
    const ex=g.px-s.px,ey=g.py-s.py;
    if(hart||q.pa||ex*ex+ey*ey>90*90){s.px=g.px;s.py=g.py;s.vx=g.vx;s.vy=g.vy;this.kx=this.ky=0;return;}
    if(t<this.eigenBis)return;                         // der Chef kennt meinen Schlag noch nicht
    s.vx=g.vx;s.vy=g.vy;this.kx=ex;this.ky=ey;
  },
  ereignisse(ev){
    if(!ev.length)return;
    const s=this.s,f=this.fx,t=performance.now(),v=Math.hypot(s.vx,s.vy);
    const a=ev.includes('schlagA'),b=ev.includes('schlagB');
    if(a||b)f.farbe=colorOf(duellIds()[a?0:1]);
    if(ev.includes('schlag')&&t-f.schlagT>90){f.schlagT=t;
      const m=a?s.a:s.b,x=this.X((m[0]+s.px)/2),y=(m[1]+s.py)/2;
      if(v>9)Klang.treffer(600);else Klang.ton(260+v*30,0.06,'triangle',0.04+v*0.012);
      Saft.funken(x,y,v>7?f.farbe:'#ffffff',Math.round(3+v*1.2),1+v*0.28,12+v);
      if(v>7){f.ring={x,y,l:1,f:f.farbe};if(v>9.5)Saft.schuettel(2.5);}
    }else if(ev.includes('wand')&&t-f.wandT>70){f.wandT=t;
      Klang.wand();if(v>5)Saft.funken(this.X(s.px),s.py,'#8fd8ff',4,1.4,12);}
    if(ev.includes('torA')||ev.includes('torB')){
      const fuerA=ev.includes('torA'),j=duellIds()[fuerA?0:1],c=colorOf(j);
      Klang.punkt();Saft.schuettel(6);Saft.blitz(c,0.22);
      Saft.funken(this.X(fuerA?HK_W-8:8),HK_H/2,c,34,5.5,42);
      f.tor=1;f.torF=c;f.torT=j===myJid?'Tor!':'Tor für '+nameOf(j).replace(/^[^\p{L}\p{N}]+/u,'');   // ohne Bot-Emoji (Z66)
      f.n=0;this.punkte(fuerA?0:1);
    }
  },
  onRt(from,d){
    const s=this.s;if(!s)return;
    if(d.t==='hm'){if(istChef()&&from===duellGegner(myJid))this.gegnerZiel=d.vx==null?[d.x,d.y]:[d.x,d.y,d.vx,d.vy,performance.now()];return;}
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
    if(d.t==='hw'){s.sa=d.sa;s.sb=d.sb;this.punkte();this.finish();}
  },
  punkte(neu){
    const d=duellIds(),s=this.s,z=(i,n)=>'<b class="hkz'+(neu===i?' hkneu':'')+'" style="color:'+colorOf(d[i])+'">'+n+'</b>',
      w=i=>'<span class="nmk" style="color:'+colorOf(d[i])+'">'+esc(d[i]===myJid?'Du':nameOf(d[i]))+'</span>',
      sp=this.spiegel(),l=sp?1:0,r=sp?0:1,n=[s.sa,s.sb];   // wie auf dem Feld: ich stehe links
    $('hk-stand').innerHTML=w(l)+z(l,n[l])+'<i>:</i>'+z(r,n[r])+w(r);
  },
  finish(){
    if(this.over)return;this.over=true;
    const s=this.s;if(istChef())rtSend({t:'hw',sa:s.sa,sb:s.sb});
    const sj=s.sa>=HK_ZIEL?duellIds()[0]:duellIds()[1];duellEnde(sj);
    const sp=this.spiegel();
    setTimeout(()=>{if(game===gHockey)showOverlay(sj===myJid?'🏆 Du gewinnst!':'✨ '+nameOf(sj)+' gewinnt!',(sp?s.sb:s.sa)+' : '+(sp?s.sa:s.sb));},1000);
  },
  X(v){return this.spiegel()?HK_W-v:v;},
  // Tisch einmal zeichnen und behalten: Luftlöcher, Linien, Tore in den Farben der Spieler, runde Ecken wie in der Physik
  tisch(w,h,fl,fr){
    const key=w+'|'+h+'|'+fl+'|'+fr;if(this._tk===key)return this._t;
    if(typeof document.createElement!=='function')return null;
    const c=this._t||document.createElement('canvas');c.width=w;c.height=h;
    const x=c.getContext('2d');if(!x||typeof x.roundRect!=='function'&&typeof x.arcTo!=='function')return null;
    this._t=c;this._tk=key;x.setTransform(w/HK_W,0,0,h/HK_H,0,0);
    const rand=(r,e)=>{x.beginPath();x.moveTo(e,r);x.arcTo(HK_W-r,r,HK_W-r,e,e-r);x.arcTo(HK_W-r,HK_H-r,HK_W-e,HK_H-r,e-r);x.arcTo(r,HK_H-r,r,HK_H-e,e-r);x.arcTo(r,r,e,r,e-r);x.closePath();};
    x.fillStyle='#050a16';x.fillRect(0,0,HK_W,HK_H);
    rand(0,HK_ECKE);x.save();x.clip();
    const g=x.createRadialGradient(HK_W/2,HK_H/2,20,HK_W/2,HK_H/2,300);g.addColorStop(0,'#1d4a6b');g.addColorStop(1,'#0c1c36');x.fillStyle=g;x.fillRect(0,0,HK_W,HK_H);
    x.fillStyle='rgba(170,220,255,.13)';for(let i=12;i<HK_W;i+=19)for(let k=17;k<HK_H;k+=19){x.beginPath();x.arc(i,k,1,0,7);x.fill();}
    for(const [li,f] of [[1,fl],[0,fr]]){               // Torräume
      const gx=li?0:HK_W;x.beginPath();x.arc(gx,HK_H/2,HK_TOR+11,0,7);x.globalAlpha=.2;x.fillStyle=f;x.fill();x.globalAlpha=.75;x.lineWidth=2.5;x.strokeStyle=f;x.stroke();x.globalAlpha=1;}
    x.strokeStyle='rgba(140,215,240,.55)';x.lineWidth=2;
    x.beginPath();x.moveTo(HK_W/2,0);x.lineTo(HK_W/2,HK_H);x.moveTo(HK_W/2+46,HK_H/2);x.arc(HK_W/2,HK_H/2,46,0,7);x.stroke();
    x.fillStyle='rgba(140,215,240,.7)';for(const p of [.3,.5,.7]){x.beginPath();x.arc(HK_W*p,HK_H/2,3,0,7);x.fill();}
    x.restore();
    x.strokeStyle='rgba(90,190,230,.25)';x.lineWidth=9;rand(1,HK_ECKE);x.stroke();
    x.strokeStyle='#58b4d6';x.lineWidth=3;rand(1.5,HK_ECKE);x.stroke();
    for(const [li,f] of [[1,fl],[0,fr]]){               // offene Tore zwischen hellen Pfosten: so breit, wie der ganze Puck durchpasst
      const gx=li?0:HK_W-6,y0=HK_H/2-HK_TOR-HK_PR,hh=(HK_TOR+HK_PR)*2;
      x.fillStyle='#02050c';x.fillRect(gx,y0,6,hh);x.fillStyle=f;x.fillRect(li?0:HK_W-3.5,y0,3.5,hh);
      x.fillStyle='#f4f7ff';for(const y of [y0,y0+hh]){x.beginPath();x.arc(li?3.5:HK_W-3.5,y,4,0,7);x.fill();}}
    return c;
  },
  schild(x,text,y,gr,farbe,a){
    x.globalAlpha=a==null?1:a;x.font='900 '+gr+'px system-ui';x.textAlign='center';x.lineJoin='round';
    x.lineWidth=gr/5;x.strokeStyle='rgba(4,9,20,.8)';x.strokeText(text,HK_W/2,y,HK_W*.8);x.fillStyle=farbe;x.fillText(text,HK_W/2,y,HK_W*.8);x.globalAlpha=1;
  },
  zeichne(dt){
    dt=dt||1;
    const cv=$('hk-cv'),x=buehneScharf(cv,HK_W,HK_H),s=this.s,sp=this.spiegel(),f=this.fx;
    const X=v=>sp?HK_W-v:v,d=duellIds(),ca=colorOf(d[0]),cb=colorOf(d[1]);
    x.fillStyle='#050a16';x.fillRect(0,0,HK_W,HK_H);
    x.save();Saft.ruckAnwenden(x);
    const T=this.tisch(cv.width,cv.height,sp?cb:ca,sp?ca:cb);if(T)x.drawImage(T,0,0,HK_W,HK_H);
    const pause=!this.over&&(istChef()?s.pause>0:(this.net?this.netPa:true)),px=X(s.px),v=Math.hypot(s.vx,s.vy);
    // Schweif in der Farbe dessen, der zuletzt traf: man sieht, wem der Schuss gehört
    if(pause||this.over)f.n=0;else{const p=f.spur[f.n%14]||(f.spur[f.n%14]=[0,0]);p[0]=px;p[1]=s.py;f.n++;}
    const hz=this.over||pause?0:hkHitze(s);
    if(v>2.5){x.fillStyle=hz>.3?'#ff8a3d':f.farbe;const n=Math.min(14,f.n);
      for(let i=1;i<n;i++){const p=f.spur[(f.n-1-i+140)%14],k=1-i/n;x.globalAlpha=k*Math.min(.65,v/14);x.beginPath();x.arc(p[0],p[1],HK_PR*(.35+.6*k),0,7);x.fill();}
      x.globalAlpha=1;}
    if(f.ring){const r=f.ring;x.globalAlpha=r.l*.8;x.strokeStyle=r.f;x.lineWidth=3*r.l+.5;x.beginPath();x.arc(r.x,r.y,10+(1-r.l)*30,0,7);x.stroke();x.globalAlpha=1;r.l-=.07*dt;if(r.l<=0)f.ring=null;}
    x.fillStyle='rgba(0,0,0,.3)';x.beginPath();x.arc(px+2,s.py+3,HK_PR,0,7);x.fill();x.beginPath();x.arc(X(s.a[0])+2,s.a[1]+4,HK_MR,0,7);x.fill();x.beginPath();x.arc(X(s.b[0])+2,s.b[1]+4,HK_MR,0,7);x.fill();
    if(pause){const w=.5+.5*Math.sin(performance.now()/130);x.strokeStyle='rgba(255,255,255,'+(.35+.4*w)+')';x.lineWidth=2;x.beginPath();x.arc(px,s.py,HK_PR+4+w*4,0,7);x.stroke();}
    if(hz>0){const w=.75+.25*Math.sin(performance.now()/70);x.fillStyle='#ff7a2e';x.globalAlpha=hz*.35*w;x.beginPath();x.arc(px,s.py,HK_PR+9,0,7);x.fill();x.fillStyle='#ffd76a';x.globalAlpha=hz*.6*w;x.beginPath();x.arc(px,s.py,HK_PR+4,0,7);x.fill();x.globalAlpha=1;}
    Bild.zeichne(x,'hk_puck',px,s.py,HK_PR*2.2,HK_PR*2.2)||this.scheibe(x,px,s.py,HK_PR,'#f4f7ff');
    const schl=(m,c)=>Bild.zeichne(x,'hk_schlaeger',X(m[0]),m[1],HK_MR*2.2,HK_MR*2.2,0,c)||(this.scheibe(x,X(m[0]),m[1],HK_MR,c),this.scheibe(x,X(m[0]),m[1],HK_MR*.45,'#e8eefc'));
    schl(s.a,ca);schl(s.b,cb);
    if(f.tor>0){f.tor-=dt/70;const k=Math.min(1,(1-f.tor)*7);this.schild(x,f.torT,HK_H*.3,22+20*k,f.torF,Math.min(1,f.tor*4));}
    else if(pause){const letzt=s.sa===HK_ZIEL-1||s.sb===HK_ZIEL-1;this.schild(x,letzt?'Ein Tor fehlt noch!':'Anstoß …',HK_H*.22,18,letzt?'#ffd76a':'#dfeaff');}
    else if(hz>0&&s.ohne<1080)this.schild(x,'Der Puck wird heiß!',HK_H*.22,18,'#ffb15c',Math.min(1,(1080-s.ohne)/40));
    Saft.zeichne(x,dt,HK_W,HK_H);
    x.restore();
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
const hkBotTempo=()=>(HK_BOT[soloStufe]||HK_BOT[2]).tempo;
function botHockey(t){
  const m=botMerk,s=gHockey.s,B=HK_BOT[soloStufe]||HK_BOT[2];
  if(!s||gHockey.over||s.pause>0)return;
  if(m.hkT&&t-m.hkT<B.ms)return;m.hkT=t;                // Reaktionszeit je Stufe
  if(Math.random()<B.schlaf)return;                     // verschläft einen Blick: So entstehen Lücken, die das Kind nutzen kann
  let art=B.art;if(art==='anpassen')art=s.sb<s.sa?'lauer':s.sb>s.sa?'tor':'genau';
  const b=s.b,R=HK_MR+HK_PR,vor=B.ms/16.67*.6;          // dorthin, wo der Puck beim nächsten Blick ist
  const px=s.px+s.vx*vor,py=Math.max(HK_PR,Math.min(HK_H-HK_PR,s.py+s.vy*vor));
  let zx,zy;
  const angriff=art==='tor'?s.px>HK_W*0.54:s.px>HK_W/2-10;
  if(angriff&&s.px>b[0]-4){                            // Puck hinter dem Schläger: erst zurück und außen herum, sonst Eigentor
    zx=HK_W-HK_MR-2;zy=s.py+(s.py>HK_H/2?-1:1)*(Math.abs(s.py-HK_H/2)>70?6:R);
  }else if(angriff&&s.vx>3.5&&art!=='jagd'){zx=Math.min(HK_W-30,px+R);zy=HK_H/2+(py-HK_H/2)*.85;}   // schneller Schuss: erst halten
  else if(angriff){
    const zielY=art==='genau'?HK_H/2:HK_H/2+(py-HK_H/2)*.4,dx=px,dy=py-zielY,d=Math.hypot(dx,dy)||1;   // Linie zum Ziel
    const hinter=b[0]>px+R*.6&&Math.abs(b[1]-(py+dy/d*R))<14;
    zx=hinter?px-22:px+dx/d*(R+3);zy=hinter?py-dy/d*22:py+dy/d*(R+3);   // erst dahinter, dann durchziehen
  }else if(art==='jagd'){zx=Math.max(HK_W/2+HK_MR,s.px+40);zy=py;}   // bleibt am Puck, das Tor steht offen
  else if(art==='lauer'){zx=HK_W/2+HK_MR+30;zy=HK_H/2+(py-HK_H/2)*0.7;}
  else{zx=HK_W-52;zy=HK_H/2+(py-HK_H/2)*0.5;}
  botRt({t:'hm',x:zx+(Math.random()-.5)*B.zitter,y:zy+(Math.random()-.5)*B.zitter});
}
