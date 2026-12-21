/* ════════════ SPIEL · AIR-HOCKEY (2 · duell-fähig · braucht Blitz) ══════════
   v16.15 (Zero 13.12.: „arbeite durch“, PLAN_ARENA_V16 Teil 3, Echtzeit-Gruppe).
   Muster wie Pong: der Chef des Duells (duellIds()[0]) rechnet die Physik,
   der Gegner schickt nur seine Schlägerposition ({t:'hm'}), Zuschauer sehen
   den Zustand ({t:'hs'}). Jeder sieht sich LINKS (der zweite Spieler bekommt
   das Feld gespiegelt). Schläger folgt dem Finger, begrenzt auf die eigene
   Hälfte und eine Höchstgeschwindigkeit. Wer zuerst 7 Tore hat, gewinnt. */
const HK_W=480,HK_H=300,HK_PR=11,HK_MR=20,HK_TOR=58,HK_ZIEL=7,HK_VMAX=13,HK_MVMAX=12;
// Ein Physik-Schritt (rein, testbar): s={px,py,vx,vy,a:[x,y,vx,vy],b:[…],sa,sb,pause}
function hkSchritt(s,dt){
  const ev=[];
  if(s.pause>0){s.pause-=dt;return ev;}
  s.px+=s.vx*dt;s.py+=s.vy*dt;
  s.vx*=Math.pow(0.996,dt);s.vy*=Math.pow(0.996,dt);
  if(s.py<HK_PR){s.py=HK_PR;s.vy=Math.abs(s.vy)*0.92;ev.push('wand');}
  if(s.py>HK_H-HK_PR){s.py=HK_H-HK_PR;s.vy=-Math.abs(s.vy)*0.92;ev.push('wand');}
  const imTor=Math.abs(s.py-HK_H/2)<HK_TOR;
  if(s.px<HK_PR&&!imTor){s.px=HK_PR;s.vx=Math.abs(s.vx)*0.92;ev.push('wand');}
  if(s.px>HK_W-HK_PR&&!imTor){s.px=HK_W-HK_PR;s.vx=-Math.abs(s.vx)*0.92;ev.push('wand');}
  for(const m of [s.a,s.b]){
    const dx=s.px-m[0],dy=s.py-m[1],d=Math.hypot(dx,dy);
    if(d<HK_PR+HK_MR&&d>0.01){
      const nx=dx/d,ny=dy/d;
      s.px=m[0]+nx*(HK_PR+HK_MR+0.5);s.py=m[1]+ny*(HK_PR+HK_MR+0.5);
      const rvx=s.vx-m[2],rvy=s.vy-m[3],vn=rvx*nx+rvy*ny;
      if(vn<0){s.vx-=1.9*vn*nx;s.vy-=1.9*vn*ny;}
      s.vx+=m[2]*0.35;s.vy+=m[3]*0.35;
      ev.push('schlag');
    }
  }
  // Bande NACH dem Schlägerstoß nochmal: ein Schläger am Rand drückte den Puck sonst hinaus (Fund hockey_test)
  if(s.py<HK_PR){s.py=HK_PR;s.vy=Math.abs(s.vy);}
  if(s.py>HK_H-HK_PR){s.py=HK_H-HK_PR;s.vy=-Math.abs(s.vy);}
  if(Math.abs(s.py-HK_H/2)>=HK_TOR){
    if(s.px<HK_PR){s.px=HK_PR;s.vx=Math.abs(s.vx);}
    if(s.px>HK_W-HK_PR){s.px=HK_W-HK_PR;s.vx=-Math.abs(s.vx);}
  }
  const v=Math.hypot(s.vx,s.vy);if(v>HK_VMAX){s.vx*=HK_VMAX/v;s.vy*=HK_VMAX/v;}
  if(s.px<-HK_PR){s.sb++;ev.push('torB');hkAnstoss(s,-1);}
  else if(s.px>HK_W+HK_PR){s.sa++;ev.push('torA');hkAnstoss(s,1);}
  return ev;
}
function hkAnstoss(s,seite){                           // Puck zur Seite, die das Tor bekam (seite -1 = links/A)
  s.px=seite<0?HK_W*0.3:HK_W*0.7;s.py=HK_H/2;s.vx=0;s.vy=0;s.pause=50;
}
// Schlägerziel begrenzen: eigene Hälfte, Rand, Höchstgeschwindigkeit
function hkSchlaeger(m,zx,zy,links,dt){
  const minX=links?HK_MR:HK_W/2+HK_MR,maxX=links?HK_W/2-HK_MR:HK_W-HK_MR;
  zx=Math.max(minX,Math.min(maxX,zx));zy=Math.max(HK_MR,Math.min(HK_H-HK_MR,zy));
  let dx=zx-m[0],dy=zy-m[1];const d=Math.hypot(dx,dy),mx=HK_MVMAX*dt;
  if(d>mx){dx*=mx/d;dy*=mx/d;}
  m[2]=dx/Math.max(dt,0.01);m[3]=dy/Math.max(dt,0.01);m[0]+=dx;m[1]+=dy;
}
// v16.61 (Antigravity C13): Tastatur führt den eigenen Schläger. Ziel = 60 vor dem Schläger in Tastenrichtung
// (hkSchlaeger begrenzt Tempo und Hälfte). spiegel: der zweite Spieler sieht das Feld gespiegelt, ◀ heißt dann +x.
const HK_TASTE={w:[0,-1],arrowup:[0,-1],s:[0,1],arrowdown:[0,1],a:[-1,0],arrowleft:[-1,0],d:[1,0],arrowright:[1,0]};
function hkTastenZiel(m,tasten,spiegel){let x=0,y=0;
  tasten.forEach(t=>{const v=HK_TASTE[t];if(v){x+=v[0];y+=v[1];}});
  if(!x&&!y)return [m[0],m[1]];
  const d=Math.hypot(x,y);if(spiegel)x=-x;return [m[0]+x/d*60,m[1]+y/d*60];}
const gHockey={
  buehne:'feld',title:'🏒 Air-Hockey',
  s:null,ziel:null,gegnerZiel:null,raf:0,lastFrame:0,lastPub:0,over:false,net:null,tasten:new Set(),
  spielt(){return imDuell();},
  links(){return myJid===duellIds()[0];},              // der Chef spielt links
  init(){
    this.s={px:HK_W/2,py:HK_H/2,vx:0,vy:0,a:[60,HK_H/2,0,0],b:[HK_W-60,HK_H/2,0,0],sa:0,sb:0,pause:90};
    this.ziel=null;this.gegnerZiel=null;this.over=false;this.lastFrame=0;this.fx={t:0};this.tasten.clear();Saft.reset();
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
  tick(){
    const t=performance.now(),dt=this.lastFrame?Math.min(3,(t-this.lastFrame)/16.67):1;this.lastFrame=t;
    const s=this.s;
    if(this.tasten.size&&this.spielt()&&!this.over)this.ziel=hkTastenZiel(istChef()?s.a:s.b,this.tasten,this.spiegel());
    if(istChef()&&!this.over){
      // fein B8 (Betatest 2A): beim Anstoß gleitet der Bot in die Mitte seiner Hälfte (x 0,8 statt 0,75, damit er
      // den Puck nicht berührt, der nach einem Tor gegen ihn bei 0,7 liegt). Menschliche Gegner bleiben frei.
      if(s.pause>0&&duellIds()[1]==='bot')this.gegnerZiel=[HK_W*0.8,HK_H/2];
      if(this.ziel)hkSchlaeger(s.a,this.ziel[0],this.ziel[1],true,dt);else{s.a[2]=0;s.a[3]=0;}
      if(this.gegnerZiel)hkSchlaeger(s.b,this.gegnerZiel[0],this.gegnerZiel[1],false,dt);else{s.b[2]=0;s.b[3]=0;}
      const ev=hkSchritt(s,dt);this.ereignisse(ev);
      if(s.pause<=0&&Math.hypot(s.vx,s.vy)<0.15){this.still=(this.still||0)+dt*16.67;   // v16.26 (Liste B7)
        if(this.still>3000){const dx=HK_W/2-s.px,dy=HK_H/2-s.py,d=Math.hypot(dx,dy)||1;s.vx=dx/d*3;s.vy=dy/d*3;this.still=0;}}
      else this.still=0;
      if(s.sa>=HK_ZIEL||s.sb>=HK_ZIEL)this.finish();
      if(t-this.lastPub>=33){this.lastPub=Math.max(this.lastPub+33,t-33);   // v16.44 T1: 30/s statt 24,8
        rtSendSchnell({t:'hs',s:{px:s.px,py:s.py,vx:s.vx,vy:s.vy,a:s.a.slice(0,2),b:s.b.slice(0,2),sa:s.sa,sb:s.sb,pa:s.pause>0?1:0}});}
    }else if(this.spielt()&&!this.over){
      if(this.ziel){const m=s.b;hkSchlaeger(m,this.ziel[0],this.ziel[1],false,dt);}   // eigener Schläger sofort (Gefühl), Chef bestätigt
      if(t-this.lastPub>=33&&this.ziel){this.lastPub=Math.max(this.lastPub+33,t-33);rtSendSchnell({t:'hm',x:s.b[0],y:s.b[1]});}
    }
    if(!istChef()&&this.net&&!this.over){              // Puck weich nachführen + kurz vorausrechnen
      const n=this.net,alt=(t-n.at)/16.67;
      const ex=n.px+n.vx*Math.min(alt,4),ey=n.py+n.vy*Math.min(alt,4);
      s.px+=(ex-s.px)*0.45;s.py+=(ey-s.py)*0.45;
    }
    this.zeichne();
  },
  ereignisse(ev){
    if(!ev.length)return;
    const s=this.s;
    if(ev.includes('schlag')){Klang.treffer(560+Math.min(300,Math.hypot(s.vx,s.vy)*25));Saft.funken(s.px,s.py,'#ffffff',6,1.6,14);}
    else if(ev.includes('wand'))Klang.wand();
    if(ev.includes('torA')||ev.includes('torB')){
      const fuerA=ev.includes('torA');Klang.punkt();Saft.schuettel(5);
      Saft.blitz(fuerA?colorOf(duellIds()[0]):colorOf(duellIds()[1]),0.2);this.punkte();
    }
  },
  onRt(from,d){
    const s=this.s;if(!s)return;
    if(d.t==='hm'){if(istChef()&&from===duellGegner(myJid))this.gegnerZiel=[d.x,d.y];return;}
    if(d.t==='hs'&&!istChef()){
      const torA=d.s.sa>s.sa,torB=d.s.sb>s.sb,tor=torA||torB;   // vor dem Überschreiben vergleichen
      s.sa=d.s.sa;s.sb=d.s.sb;s.a[0]=d.s.a[0];s.a[1]=d.s.a[1];this.netPa=!!d.s.pa;
      if(!this.spielt()){s.b[0]=d.s.b[0];s.b[1]=d.s.b[1];}
      const flip=this.net&&(Math.sign(this.net.vx)!==Math.sign(d.s.vx)||Math.sign(this.net.vy)!==Math.sign(d.s.vy));
      this.net={px:d.s.px,py:d.s.py,vx:d.s.vx,vy:d.s.vy,at:performance.now()};
      if(tor||d.s.pa||flip){s.px=d.s.px;s.py=d.s.py;}
      if(flip)Klang.treffer(620);
      if(tor)this.ereignisse([torA?'torA':'torB']);
      if(s.sa>=HK_ZIEL||s.sb>=HK_ZIEL)this.finish();
      return;
    }
    if(d.t==='hw'){s.sa=d.sa;s.sb=d.sb;this.finish();}
  },
  punkte(){
    const d=duellIds(),s=this.s;
    $('hk-stand').innerHTML='<span class="nmk" style="color:'+colorOf(d[0])+'">'+esc(d[0]===myJid?'Du':nameOf(d[0]))+'</span><span style="color:'+colorOf(d[0])+'">'+s.sa+'</span>'
      +':<span style="color:'+colorOf(d[1])+'">'+s.sb+'</span><span class="nmk" style="color:'+colorOf(d[1])+'">'+esc(d[1]===myJid?'Du':nameOf(d[1]))+'</span>';
  },
  finish(){
    if(this.over)return;this.over=true;
    const s=this.s;if(istChef())rtSend({t:'hw',sa:s.sa,sb:s.sb});
    const sj=s.sa>=HK_ZIEL?duellIds()[0]:duellIds()[1];duellEnde(sj);
    setTimeout(()=>{if(game===gHockey)showOverlay(sj===myJid?'🏆 Du gewinnst!':'✨ '+nameOf(sj)+' gewinnt!',s.sa+' : '+s.sb);},600);
  },
  zeichne(){
    const cv=$('hk-cv'),x=buehneScharf(cv,HK_W,HK_H),s=this.s,sp=this.spiegel();
    const X=v=>sp?HK_W-v:v;
    x.save();Saft.ruckAnwenden(x);
    x.fillStyle='#071226';x.fillRect(-20,-20,HK_W+40,HK_H+40);
    if(!Bild.flaeche(x,'hk_feld',HK_W,HK_H)){
      x.strokeStyle='rgba(90,167,255,.25)';x.lineWidth=2;
      x.beginPath();x.moveTo(HK_W/2,0);x.lineTo(HK_W/2,HK_H);x.stroke();
      x.beginPath();x.arc(HK_W/2,HK_H/2,46,0,7);x.stroke();
    }
    const d=duellIds(),farbeL=colorOf(sp?d[1]:d[0]),farbeR=colorOf(sp?d[0]:d[1]);
    x.lineWidth=6;x.strokeStyle=farbeL;x.beginPath();x.moveTo(2,HK_H/2-HK_TOR);x.lineTo(2,HK_H/2+HK_TOR);x.stroke();
    x.strokeStyle=farbeR;x.beginPath();x.moveTo(HK_W-2,HK_H/2-HK_TOR);x.lineTo(HK_W-2,HK_H/2+HK_TOR);x.stroke();
    const schl=(m,f)=>Bild.zeichne(x,'hk_schlaeger',X(m[0]),m[1],HK_MR*2.2,HK_MR*2.2,0,f)||Saft.leucht(x,f,18,()=>{x.fillStyle=f;x.beginPath();x.arc(X(m[0]),m[1],HK_MR,0,7);x.fill();
      x.fillStyle='rgba(255,255,255,.55)';x.beginPath();x.arc(X(m[0]),m[1],HK_MR*0.45,0,7);x.fill();});
    schl(s.a,colorOf(d[0]));schl(s.b,colorOf(d[1]));
    Bild.zeichne(x,'hk_puck',X(s.px),s.py,HK_PR*2.2,HK_PR*2.2)||Saft.leucht(x,'#ffffff',14,()=>{x.fillStyle='#f4f7ff';x.beginPath();x.arc(X(s.px),s.py,HK_PR,0,7);x.fill();});
    if(!this.over&&(istChef()?s.pause>0:(this.net?this.netPa:true))){
      x.fillStyle='rgba(255,255,255,.7)';x.font='700 16px system-ui';x.textAlign='center';x.fillText('Anstoß …',HK_W/2,30);}
    Saft.zeichne(x,1,HK_W,HK_H);
    x.restore();
  },
  onLeave(){if(!this.over){this.over=true;showOverlay('✨ Spiel beendet','Dein Gegner hat den Raum verlassen.');}},
  destroy(){if(this.raf)cancelAnimationFrame(this.raf);this.raf=0;}
};
(function(){                                          // Finger/Maus steuert den Schläger
  const cv=$('hk-cv');
  const setz=e=>{if(gameId!=='hockey'||!gHockey.spielt())return;
    const b=cv.getBoundingClientRect();let px=(e.clientX-b.left)/b.width*HK_W,py=(e.clientY-b.top)/b.height*HK_H;
    if(gHockey.spiegel())px=HK_W-px;gHockey.ziel=[px,py];e.preventDefault();};
  cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);setz(e);});
  cv.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'||e.buttons||e.pressure>0)setz(e);});
  // v16.61 (C13): Tastatur. Loslassen hält den Schläger an, wo er ist (sonst liefe er noch zum letzten Ziel).
  const fremd=e=>{const n=e.target&&e.target.tagName;return e.ctrlKey||e.metaKey||e.altKey||n==='INPUT'||n==='TEXTAREA'||n==='SELECT';};
  const halt=()=>{const s=gHockey.s;if(s&&gHockey.spielt()){const m=istChef()?s.a:s.b;gHockey.ziel=[m[0],m[1]];}};
  addEventListener('keydown',e=>{if(gameId!=='hockey'||fremd(e))return;const k=String(e.key||'').toLowerCase();
    if(HK_TASTE[k]){gHockey.tasten.add(k);e.preventDefault();}});
  addEventListener('keyup',e=>{if(gHockey.tasten.delete(String(e.key||'').toLowerCase())&&!gHockey.tasten.size&&gameId==='hockey')halt();});
  addEventListener('blur',()=>{if(gHockey.tasten.size){gHockey.tasten.clear();if(gameId==='hockey')halt();}});
})();

registerGame('hockey',gHockey);
// ── Bot (v16.62 aus solo.js hierher verlegt, Muster v16.36; gehört dem Gewerk joypad) ──
// v16.62 (S10, Codex P2): Charakter je Kader im Stellungsspiel, Stärke (Siegquote gegen das Kind-Modell) wie vorher,
// gemessen mit _tests/hockey_sim.js (Tabelle in _arbeit/orch/spiele_joypad.meldung.md).
//  Pieps: jagt dem Puck nach und lässt dabei das Tor offen (Anfängerfehler)
//  Kuno: hütet das Tor, stößt erst, wenn der Puck nah am Tor ist
//  Flinka: lauert an der Mittellinie und greift früh an
//  Robo: stößt den Puck genau auf die Mitte des Gegentors, kaum Zittern
//  Omega: liegt er hinten, spielt er wie Flinka, liegt er vorn, wie Kuno, sonst wie Robo
const HK_BOT_ART={1:'jagd',2:'tor',3:'lauer',4:'genau',5:'anpassen'};
const HK_BOT_STELL={torSchwelle:0.55,genauAnteil:0.5};   // Kuno: ab hier stößt er · Robo: Anteil der Tor-Linie am Stoß (Kennlinie in der Meldung)
function botHockey(t){
  const m=botMerk,s=gHockey.s;
  if(!s||gHockey.over)return;
  if(m.hkT&&t-m.hkT<Math.max(50,botP().sternMs/3))return;m.hkT=t;   // Reaktionszeit je Stufe
  const klug=botKlug();let art=HK_BOT_ART[soloStufe]||'genau';
  if(art==='anpassen')art=s.sb<s.sa?'lauer':s.sb>s.sa?'tor':'genau';
  const zitter=art==='genau'?2:klug?4:16;
  let zx,zy;
  const angriff=art==='tor'?s.px>HK_W*HK_BOT_STELL.torSchwelle:s.px>HK_W/2-10;
  if(angriff){                                         // von rechts hinter den Puck
    // in den Puck hineinstoßen (Ziel liegt im Puck, leicht rechts davon) — vorher zielte er knapp daneben
    // und berührte einen ruhenden Puck nie (Fund Browser-Probe v16.15). Kommt der Puck schnell aufs Tor: dazwischen.
    if(s.vx>4&&s.px>HK_W*0.75){zx=Math.min(s.px+HK_MR,HK_W-HK_MR-4);zy=s.py;}
    else if(art==='genau'){const dx=s.px,dy=s.py-HK_H/2,d=Math.hypot(dx,dy)||1;   // hinter den Puck auf der Linie zur Tormitte links
      const g=HK_BOT_STELL.genauAnteil;zx=s.px+(HK_MR+HK_PR)*0.4*(g*dx/d+(1-g));zy=s.py+g*dy/d*(HK_MR+HK_PR)*0.4+(1-g)*(s.py-HK_H/2)*0.1;}
    else{zx=s.px+(HK_MR+HK_PR)*0.4;zy=s.py+(s.py-HK_H/2)*0.1;}
  }else if(art==='jagd'){zx=Math.max(HK_W/2+HK_MR,s.px+40);zy=s.py;}   // bleibt am Puck, das Tor steht offen
  else if(art==='lauer'){zx=HK_W/2+HK_MR+6;zy=HK_H/2+(s.py-HK_H/2)*0.8;}
  else{zx=HK_W-55;zy=HK_H/2+(s.py-HK_H/2)*(klug?0.6:0.3);}
  botRt({t:'hm',x:zx+(Math.random()-.5)*zitter,y:zy+(Math.random()-.5)*zitter});
}
