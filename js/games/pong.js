/* ════════════════ SPIEL 4 · PONG (nur 2 · Realtime) ═════════ */
const PONG_GOAL=5;
/* v16.65 FELDER (Liste S11, Codex P2): Im Raum wählt der Host das Feld über die Levelwahl (Muster Panzer-/Schlangen-
   Arenen), im Solo sind es kleine Level mit Sternen. Jedes Feld ist spiegelgleich (links = rechts): Das Duell bleibt fair.
   b: Blöcke [x,y,breite,höhe], der Ball prallt ab · t: offene Torbreite in px, der Rest der Torlinie ist Bande.
   Die Bot-Liga zählt nur „Klassisch“ (solo.js soloWatch), wie bei Panzer nur die Arenen. Messung: _tests/pong_sim.js. */
const PONG_LEVEL=[
  {id:'P1',name:'Klassisch',kapitel:'Felder'},
  {id:'P2',name:'Zwei Pfeiler',kapitel:'Felder',b:[[222,55,16,60],[222,185,16,60]]},
  {id:'P3',name:'Enge Tore',kapitel:'Felder',t:150},
];
// Sterne aus Sicht des Kindes: Sieg 1, knapper Gegner 2, deutlich 3; verloren 0
function pongSterne(ich,du){return ich>=PONG_GOAL?(du<=1?3:du<=3?2:1):0;}
const gPong={
  buehne:'feld',title:'🏓 Pong',
  level:PONG_LEVEL,levelFrei(){return true;},         // v16.65: alle Felder offen, der Host wählt
  lv:0,
  L(){return PONG_LEVEL[this.lv]||PONG_LEVEL[0];},
  W:460,H:300,PH:70,PW:10,R:7,
  st:null,myY:115,raf:0,lastPub:0,lastFrame:0,keys:{},over:false,
  net:null,dispB:null,hq:[],                           // v14.1 F1/F2: Extrapolations-Basis · Anzeige-Ball · Host-Eingabe-Queue
  amL(){return myJid===duellIds()[0];},              // v16.9: links spielt der Chef des Duells (Zuschauer: weder links noch rechts)
  spielt(){return imDuell();},
  init(){
    this.lv=Math.max(0,Math.min(PONG_LEVEL.length-1,(typeof levelWahl==='function'?levelWahl():0)|0));
    this.st={bx:230,by:150,hy:115,jy:115,sh:0,sj:0,vx:0,vy:0,serve:60};
    this.myY=115;this.over=false;this.lastFrame=0;this.keys={};
    this.net=null;this.dispB=null;this.hq=[];this._ex=null;this._ey=null;
    this.fx={spur:[],vx:0,vy:0,score:'',t:0};Saft.reset();   // v16.2
    if(istChef())this.serve(Math.random()<0.5?1:-1);
    this.score();this.hinweis();
    if(this.raf)cancelAnimationFrame(this.raf);
    const loop=()=>{this.tick();this.raf=requestAnimationFrame(loop);};this.raf=requestAnimationFrame(loop);
  },
  // fein B8: Hinweis je Gerät (Muster panzer.hinweis); die Maus zieht nur mit gedrückter Taste
  hinweis(){const g=$('g-pong'),h=g&&g.querySelector&&g.querySelector('.hint');if(!h)return;
    const pc=typeof matchMedia==='function'&&matchMedia('(hover: hover) and (pointer: fine)').matches;
    h.textContent=(pc?'Pfeiltasten ↑ ↓ oder W und S. Mit der Maus: Taste halten und ziehen.'
      :'Zieh deinen Schläger mit dem Finger.')+' Wer zuerst '+PONG_GOAL+' Punkte hat, gewinnt.';},
  ph(){const p=this.st?(this.st.sh+this.st.sj):0;return Math.max(34,this.PH-5*p);},
  serve(dir){
    const s=this.st;s.bx=230;s.by=150;
    const sp=3.4+0.4*(s.sh+s.sj);
    const ang=(Math.random()*0.6-0.3);
    s.vx=dir*sp*Math.cos(ang);s.vy=sp*Math.sin(ang)+(Math.random()<.5?-1:1)*1.2;
    s.serve=55;
  },
  tick(){
    const t=performance.now();
    const dt=this.lastFrame?Math.min(3,(t-this.lastFrame)/16.67):1;this.lastFrame=t;
    const s=this.st;
    let dy=0;
    if(this.keys.ArrowUp||this.keys.w)dy=-4.4*dt;
    if(this.keys.ArrowDown||this.keys.s)dy=4.4*dt;
    if(dy)this.myY=Math.max(0,Math.min(this.H-this.ph(),this.myY+dy));
    if(istChef()){
      // v14.1 F2 (Plan Teil C): Eingabe-SYMMETRIE — das eigene Paddel wirkt erst
      // nach der halben gemessenen Peer-RTT. Host und Gast fühlen dieselbe
      // Verzögerung; bei ungemessener RTT (0) verhält es sich exakt wie vorher.
      const oj=duellGegner(myJid);
      const d2=Math.min(60,((oj&&peers[oj]&&peers[oj].rtt)||0)/2);
      // Fälligkeiten monoton halten — sinkt die RTT, darf ein neuer Eintrag die
      // älteren nicht überholen (FIFO-Kopf würde sonst blockieren).
      const at=Math.max(t+d2,this.hq.length?this.hq[this.hq.length-1].at:0);
      this.hq.push({at,y:this.myY});
      while(this.hq.length&&this.hq[0].at<=t)s.hy=this.hq.shift().y;
      if(this.hq.length>120)this.hq.splice(0,this.hq.length-120);
    }
    if(istChef()&&!this.over){
      if(s.serve>0)s.serve-=dt;
      else{
        const pkt=this.schritt(dt);
        if(pkt==='j'){s.sj++;this.score();if(s.sj>=PONG_GOAL)this.finish();else this.serve(1);}
        if(pkt==='h'){s.sh++;this.score();if(s.sh>=PONG_GOAL)this.finish();else this.serve(-1);}
      }
    }
    // v14.1 F1 (Plan Teil C): dead reckoning — der Gast rechnet den Ball mit der
    // mitgereisten Geschwindigkeit LOKAL weiter, statt ihn RTT/2 alt anzuzeigen;
    // Korrekturen kommen weich (Lerp), Punkt/Aufschlag setzen hart neu.
    if(!istChef()&&this.net&&!this.over&&s.serve<=0){
      // Transit kompensieren: der Snapshot ist beim Eintreffen schon RTT/2 alt —
      // die eigene RTT-Messung (F0, rttMs) liefert die Schätzung ohne Uhren-Abgleich.
      const n=this.net,age=(t-n.at+(rttMs||0)/2)/16.67;
      let ex=n.bx+n.vx*age,ey=n.by+n.vy*age;
      const span=this.H-2*this.R;                      // y-Bounce spiegeln (fürs Auge)
      if(span>0){let k=Math.abs(ey-this.R)%(2*span);if(k>span)k=2*span-k;ey=this.R+k;}
      // An den Paddellinien endet das Raten: ob der Ball abprallt oder vorbei ist,
      // weiß nur der Host — dort auf die nächste Wahrheit warten statt durchfliegen.
      ex=Math.max(28,Math.min(432,ex));
      // Feed-Forward: das ZIEL bewegt sich jeden Frame — sein Delta fährt der
      // Anzeigeball 1:1 mit (sonst schleppt der Lerp im Gleitflug konstant
      // ~2 Frames nach); der Lerp gleicht nur noch Snapshot-Korrekturen aus.
      if(!this.dispB)this.dispB={x:ex,y:ey};
      else{
        this.dispB.x+=(ex-(this._ex??ex))+(ex-this.dispB.x)*0.35;
        this.dispB.y+=(ey-(this._ey??ey))+(ey-this.dispB.y)*0.35;
      }
      this._ex=ex;this._ey=ey;
      s.bx=this.dispB.x;s.by=this.dispB.y;
    }
    const iv=istChef()?33:40;
    if(this.spielt()&&t-this.lastPub>=iv){   // v16.9: Zuschauer senden nichts
      this.lastPub=Math.max(this.lastPub+iv,t-iv);   // v16.44 T1: Soll-Raster statt '>33' (24,8/s)
      if(istChef())rtSendSchnell({t:'ps',s:{bx:s.bx,by:s.by,vx:s.vx,vy:s.vy,hy:s.hy,jy:s.jy,sh:s.sh,sj:s.sj,sv:s.serve>0?1:0,lv:this.lv}});
      else rtSendSchnell({t:'py',y:this.myY});
    }
    this.draw();
  },
  // Ballphysik eines Takts (nur Chef; ohne DOM, damit _tests/pong_sim.js sie misst). Rückgabe 'h'/'j' = Punkt links/rechts.
  // Teilschritte halten den Ball auch bei großem dt aus Pfeilern und Banden heraus.
  schritt(dt){
    const s=this.st,R=this.R,H=this.H,W=this.W,L=this.L(),PH=this.ph();
    const n=!(L.b||L.t)?1:Math.max(1,Math.ceil(Math.max(Math.abs(s.vx),Math.abs(s.vy))*dt/6)),d=dt/n;   // „Klassisch“: ein Schritt wie bis v16.64
    for(let k=0;k<n;k++){
      const px=s.bx,py=s.by;
      s.bx+=s.vx*d;s.by+=s.vy*d;
      if(s.by<R){s.by=R;s.vy=Math.abs(s.vy);}
      if(s.by>H-R){s.by=H-R;s.vy=-Math.abs(s.vy);}
      for(const [x,y,b,h] of (L.b||[])){                // Pfeiler: von der Seite → vx kippt, von oben/unten → vy kippt
        if(s.bx+R>x&&s.bx-R<x+b&&s.by+R>y&&s.by-R<y+h){
          if(px+R<=x||px-R>=x+b){s.vx=-s.vx;s.bx=s.vx<0?x-R:x+b+R;}
          else{s.vy=-s.vy;s.by=s.vy<0?y-R:y+h+R;}}
      }
      if(L.t&&Math.abs(s.by-H/2)>L.t/2){                // Bande neben dem engen Tor
        // Die Bande spielt den Ball auf die Mitte des Gegentors: Sonst läuft er als Billardbahn zwischen den Banden,
        // keiner trifft, keiner punktet (Sim: Partien über 20 min). So muss der Gegner ihn halten.
        // Ziel über Kreuz: von der oberen Bande in die untere Torhälfte und umgekehrt (genau Mitte hält ein stehender Schläger ewig)
        const zumTor=v=>(H/2-Math.sign(s.by-H/2)*(L.t/2-15)-s.by)*Math.abs(v)/(W-2*R-8);
        if(s.bx-R<4&&s.vx<0){s.bx=4+R;s.vx=Math.abs(s.vx);s.vy=zumTor(s.vx);}
        if(s.bx+R>W-4&&s.vx>0){s.bx=W-4-R;s.vx=-Math.abs(s.vx);s.vy=zumTor(s.vx);}
      }
      if(s.bx-R<28&&s.bx>18&&s.by>s.hy-6&&s.by<s.hy+PH+6&&s.vx<0){
        s.vx=-s.vx*1.05;s.vy+=((s.by-(s.hy+PH/2))/PH)*3;}
      if(s.bx+R>432&&s.bx<442&&s.by>s.jy-6&&s.by<s.jy+PH+6&&s.vx>0){
        s.vx=-s.vx*1.05;s.vy+=((s.by-(s.jy+PH/2))/PH)*3;}
      s.vx=Math.max(-11,Math.min(11,s.vx));s.vy=Math.max(-8,Math.min(8,s.vy));
      if(s.bx<-10)return 'j';
      if(s.bx>W+10)return 'h';
    }
    return '';
  },
  onRt(from,d){
    const s=this.st;if(!s)return;
    if(d.t==='py'){if(istChef()&&from===duellGegner(myJid))s.jy=d.y;return;}   // v16.9: nur der Chef nimmt das Gegner-Paddel
    if(d.t==='ps'&&!istChef()){
      if(!this.spielt())s.jy=d.s.jy;                  // v16.9: Zuschauer sehen auch das rechte Paddel
      if(d.s.lv!=null&&d.s.lv!==this.lv)this.lv=d.s.lv|0;   // v16.65: Feld des Hosts gilt
      const sc=(s.sh!==d.s.sh||s.sj!==d.s.sj);
      s.bx=d.s.bx;s.by=d.s.by;s.hy=d.s.hy;s.sh=d.s.sh;s.sj=d.s.sj;
      s.serve=d.s.sv?30:0;
      // v14.1 F1: Snapshot + Ball-v als Extrapolations-Basis merken.
      // Ein vx-Vorzeichenwechsel = Paddel-Treffer: EREIGNIS, hart übernehmen —
      // sonst zieht der Lerp den Ball sichtbar durchs Paddel (nur Wand-Bounces
      // simuliert der Gast selbst, die bleiben weich).
      const flip=this.net&&(Math.sign(this.net.vx)!==Math.sign(d.s.vx||0)
        ||(this.L().b&&Math.sign(this.net.vy)!==Math.sign(d.s.vy||0)));   // v16.65: Abprall am Pfeiler auch hart übernehmen
      this.net={bx:d.s.bx,by:d.s.by,vx:d.s.vx||0,vy:d.s.vy||0,at:performance.now()};
      if(sc||d.s.sv||flip)this.dispB=null;             // Punkt/Aufschlag/Treffer: hart neu aufsetzen
      if(sc)this.score();
      if(s.sh>=PONG_GOAL||s.sj>=PONG_GOAL)this.finish();
      return;
    }
    // v13.4 (Codex 2.1): pw trägt den Endstand — er kommt sonst VOR dem letzten
    // periodischen ps an und der Joiner kürte mit altem Stand den falschen Sieger.
    if(d.t==='pw'){if(d.s){s.sh=d.s.sh;s.sj=d.s.sj;this.score();}this.finish();}
  },
  score(){
    duellFarbenSetzen($('g-pong'));
    $('pong-score').innerHTML='<span style="color:var(--a)">'+this.st.sh
      +'</span> : <span style="color:var(--b)">'+this.st.sj+'</span>';
  },
  finish(){
    if(this.over)return;this.over=true;
    if(istChef())rtSend({t:'pw',s:{sh:this.st.sh,sj:this.st.sj}});   // v13.4: Endstand mitsenden
    const sj=this.st.sh>=PONG_GOAL?duellIds()[0]:duellIds()[1];duellEnde(sj);   // v16.9
    const iWin=sj===myJid;
    const opp=sj;
    const L=this.amL(),ich=L?this.st.sh:this.st.sj,du=L?this.st.sj:this.st.sh;
    if(this.spielt()&&typeof kampagneErgebnis==='function')kampagneErgebnis(pongSterne(ich,du));   // v16.65: Sterne (nur Solo gespeichert)
    setTimeout(()=>{if(game===gPong)showOverlay(iWin?'🏆 Du gewinnst!':'✨ '+nameOf(opp)+' gewinnt!',
      this.st.sh+' : '+this.st.sj);},500);
  },
  // v16.2 POLITUR: Neon-Halle · leuchtende Schläger · Ball mit Schweif · Funken,
  // Ruck und Ton bei Treffer/Wand/Punkt. Reine Darstellung — Physik und Netz
  // bleiben unberührt; Ereignisse werden aus der Ballbahn ERKANNT (Richtungs-
  // wechsel), damit Host und Gast sie gleich sehen.
  fx:{spur:[],vx:0,vy:0,score:'',t:0},
  ereignisse(s){
    const f=this.fx,dx=s.vx!==undefined&&istChef()?s.vx:(this.net?this.net.vx:0);
    const key=s.sh+':'+s.sj;
    if(f.score&&key!==f.score){                         // Punkt!
      const links=s.sh>+f.score.split(':')[0];
      const x=links?this.W-20:20;
      Saft.funken(x,s.by||this.H/2,links?duellFarbe(0):duellFarbe(1),34,5,40);
      Saft.schuettel(9);Saft.blitz(links?duellFarbe(0):duellFarbe(1),0.18);Klang.punkt();
    }
    f.score=key;
    const PHe=this.ph(),aufHoehe=y=>s.by>y-8&&s.by<y+PHe+8;   // v16.65: Abprall an Pfeiler/Bande ist kein Treffer (kein Funke in Spielerfarbe)
    const sp=this.spielt(),li=sp&&this.amL()?this.myY:s.hy,re=sp&&!this.amL()?this.myY:s.jy;   // wie gezeichnet
    const amSchlaeger=(s.bx<70&&aufHoehe(li))||(s.bx>this.W-70&&aufHoehe(re));
    if(s.serve<=0&&f.vx&&dx&&Math.sign(dx)!==Math.sign(f.vx)&&!amSchlaeger){Saft.funken(s.bx,s.by,'#c9c0ff',6,2,18);Klang.wand();}
    if(s.serve<=0&&f.vx&&dx&&Math.sign(dx)!==Math.sign(f.vx)&&amSchlaeger){   // Schläger-Treffer
      const farbe=dx>0?duellFarbe(0):duellFarbe(1);
      Saft.funken(s.bx,s.by,farbe,18,3.5);Saft.schuettel(3.5);Klang.treffer(dx>0?520:600);
    }
    f.vx=dx;
    if(s.serve<=0&&(s.by<=this.R+1.5||s.by>=this.H-this.R-1.5)){
      if(f.t<=0){Saft.funken(s.bx,s.by,'#eef2fa',6,2,18);Klang.wand();f.t=8;}
    }
    if(f.t>0)f.t--;
  },
  draw(){
    const cv=$('pong-cv'),s=this.st,W=this.W,H=this.H,ctx=buehneScharf(cv,W,H);
    this.ereignisse(s);
    ctx.clearRect(0,0,W,H);
    ctx.save();Saft.ruckAnwenden(ctx);
    // Halle: tiefer Verlauf + Gitterboden
    const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#0b1124');g.addColorStop(1,'#140d22');
    ctx.fillStyle=g;ctx.fillRect(-20,-20,W+40,H+40);
    ctx.strokeStyle='rgba(120,140,220,.07)';ctx.lineWidth=1;
    for(let x=0;x<=W;x+=23){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke();}
    for(let y=0;y<=H;y+=23){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke();}
    // Mittellinie leuchtend gestrichelt
    Saft.leucht(ctx,'#7d8db0',8,()=>{ctx.strokeStyle='rgba(160,175,215,.45)';ctx.lineWidth=2;ctx.setLineDash([8,10]);
      ctx.beginPath();ctx.moveTo(W/2,6);ctx.lineTo(W/2,H-6);ctx.stroke();ctx.setLineDash([]);});
    const Lv=this.L();                                 // v16.65: Pfeiler und Banden des Felds
    (Lv.b||[]).forEach(([x,y,b,h])=>Saft.leucht(ctx,'#9a8cff',14,()=>{ctx.fillStyle='rgba(154,140,255,.85)';
      ctx.beginPath();ctx.roundRect?ctx.roundRect(x,y,b,h,5):ctx.rect(x,y,b,h);ctx.fill();}));
    if(Lv.t){const o=H/2-Lv.t/2,u=H/2+Lv.t/2;
      Saft.leucht(ctx,'#9a8cff',12,()=>{ctx.strokeStyle='rgba(154,140,255,.9)';ctx.lineWidth=5;ctx.lineCap='round';
        ctx.beginPath();ctx.moveTo(3,3);ctx.lineTo(3,o);ctx.moveTo(3,u);ctx.lineTo(3,H-3);
        ctx.moveTo(W-3,3);ctx.lineTo(W-3,o);ctx.moveTo(W-3,u);ctx.lineTo(W-3,H-3);ctx.stroke();ctx.lineCap='butt';});}
    const L=this.amL(),PH=this.ph();
    const schl=(x,y,farbe)=>Saft.leucht(ctx,farbe,18,()=>{ctx.fillStyle=farbe;
      ctx.beginPath();ctx.roundRect?ctx.roundRect(x,y,this.PW,PH,5):ctx.rect(x,y,this.PW,PH);ctx.fill();});
    const zu=!this.spielt();                           // v16.9 Zuschauer: beide Paddel aus dem Zustand
    schl(18,zu?s.hy:(L?this.myY:s.hy),duellFarbe(0));
    schl(432,zu?s.jy:(L?s.jy:this.myY),duellFarbe(1));
    // Schweif
    const sp=this.fx.spur;
    if(s.serve<=0){sp.push({x:s.bx,y:s.by});if(sp.length>10)sp.shift();}else sp.length=0;
    sp.forEach((p,i)=>{ctx.globalAlpha=(i+1)/sp.length*0.35;ctx.fillStyle='#bcd4ff';
      ctx.beginPath();ctx.arc(p.x,p.y,this.R*(0.4+0.6*(i+1)/sp.length),0,7);ctx.fill();});
    ctx.globalAlpha=1;
    if(s.serve>0){
      const puls=0.35+0.25*Math.sin(performance.now()/160);
      ctx.globalAlpha=puls;
      Saft.leucht(ctx,'#ffffff',14,()=>{ctx.fillStyle='#eef2fa';ctx.beginPath();ctx.arc(s.bx,s.by,this.R,0,7);ctx.fill();});
      ctx.globalAlpha=1;
      ctx.font='800 15px system-ui';ctx.fillStyle='#9fb0d6';ctx.textAlign='center';
      ctx.fillText('Aufschlag …',W/2,34);ctx.textAlign='left';
    }else{
      Saft.leucht(ctx,'#ffffff',16,()=>{ctx.fillStyle='#f4f7ff';ctx.beginPath();ctx.arc(s.bx,s.by,this.R,0,7);ctx.fill();});
    }
    Saft.zeichne(ctx,1,W,H);
    ctx.restore();
  },
  onLeave(){showOverlay('✨ Spiel beendet','Dein Gegner hat den Raum verlassen.');},
  destroy(){if(this.raf)cancelAnimationFrame(this.raf);this.raf=0;}
};
addEventListener('keydown',e=>{if(gameId==='pong'&&gPong.spielt()){gPong.keys[e.key]=true;
  if(['ArrowUp','ArrowDown'].includes(e.key))e.preventDefault();}});
addEventListener('keyup',e=>{if(gameId==='pong')gPong.keys[e.key]=false;});
(function(){
  const cv=$('pong-cv');
  const mv=e=>{if(gameId!=='pong'||!gPong.spielt())return;
    const r=cv.getBoundingClientRect();
    const y=(e.clientY-r.top)*(gPong.H/r.height);
    gPong.myY=Math.max(0,Math.min(gPong.H-gPong.ph(),y-gPong.ph()/2));
    e.preventDefault();};
  cv.addEventListener('pointerdown',mv);
  cv.addEventListener('pointermove',e=>{if(e.buttons||e.pointerType==='touch')mv(e);});
})();

registerGame('pong',gPong);
