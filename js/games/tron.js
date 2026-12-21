/* ════════════════ SPIEL 5 · LICHTSPUR (2–4 · Realtime) ══════ */
// v10.1: Startpositionen aus der Feldgröße abgeleitet (vorher hart 320)
function tronStarts(W,H){const M=30;
  return [{x:M,y:H/2,d:1},{x:W-M,y:H/2,d:3},{x:W/2,y:M,d:2},{x:W/2,y:H-M,d:0}];}
// v16.61: Joypad über einen Alias, damit Suiten diese Datei auch ohne js/fx/joypad.js laden (stille Attrappe)
const trJp=typeof Joypad!=='undefined'?Joypad:{an:()=>false,ein(){},aus(){},stick:()=>({reset(){}}),kreuz:()=>({}),wischen(){},beiWechsel(){}};
const gTron={
  buehne:'feld',title:'🌀 Lichtspur',
  W:320,H:320,SP:2.3,starts:null,
  me:null,dir:1,nextDir:1,trails:{},pos:{},alive:{},wins:{},
  roundOn:false,raf:0,lastPub:0,lastFrame:0,ended:false,
  init(){
    // v10.1: Feld wächst mit der Spielerzahl — 2:320 · 3:380 · 4:440.
    // Konsistent auf allen Geräten: roster steht beim Start-Ctrl bereits fest.
    this.W=this.H=Math.min(440,320+60*Math.max(0,playerCount()-2));
    const cv=$('tron-cv');cv.width=this.W;cv.height=this.H;
    this.starts=tronStarts(this.W,this.H);
    this.knoepfe();                                    // fein B7: Richtungsknöpfe, größeres Feld, Hinweis je Gerät
    this.wins={};roster.forEach(([jid])=>this.wins[jid]=0);
    this.ended=false;
    this.score();
    if(this.raf)cancelAnimationFrame(this.raf);
    const loop=()=>{this.tick();this.raf=requestAnimationFrame(loop);};this.raf=requestAnimationFrame(loop);
    this.resetRound();
  },
  resetRound(){
    this.trails={};this.pos={};this.alive={};this.fxTot={};Saft.reset();   // v16.2
    roster.forEach(([jid])=>{
      const st=this.starts[idxOf(jid)%4];
      this.pos[jid]={x:st.x,y:st.y};
      this.trails[jid]=[{x:st.x,y:st.y}];
      this.alive[jid]=true;
      if(jid===myJid){this.me={x:st.x,y:st.y};this.dir=st.d;this.nextDir=st.d;}
    });
    this.roundOn=false;this.lastFrame=0;
    let k=3;const el=$('count');el.style.display='flex';el.textContent='3';
    clearInterval(countT);
    countT=setInterval(()=>{k--;
      if(k>0)el.textContent=k;else if(k===0)el.textContent='LOS!';
      else{clearInterval(countT);countT=null;el.style.display='none';
        if(game===gTron&&!this.ended)this.roundOn=true;}
    },600);
  },
  turn(d){if((d+2)%4!==this.dir)this.nextDir=d;this.knopfLicht(d);},
  // fein B7 (Betatest 2A): dieselben ◀ ▲ ▼ ▶ wie in der Schlangen-Arena (Klasse snpad), aus JS gebaut,
  // weil shell.html geteilt ist. Die Anzeigegröße regelt games.css (Gewerk mobil, Betatest T1: kein Inline-Stil,
  // er schlug die Querformat-Regeln); die Feldgröße für die Logik (this.W) bleibt.
  knoepfe(){
    const g=$('g-tron'),cv=$('tron-cv');if(!g||!cv||!g.querySelector)return;
    if(!$('tron-pad')&&document.createElement){
      const pad=document.createElement('div');pad.className='snpad';pad.id='tron-pad';   // v16.61: Steuerkreuz (Joypad) statt Knopfreihe
      trJp.kreuz(pad,{onDir:d=>{if(gameId==='tron')gTron.turn(d);}});
      trJp.beiWechsel(()=>{if(game===gTron)gTron.knoepfe();});
      const h=g.querySelector('.hint');if(h&&h.parentNode===g)g.insertBefore(pad,h);else g.appendChild(pad);
    }
    const h=g.querySelector('.hint');if(!h)return;
    h.textContent=(trJp.an()?'Wische auf dem Feld oder lenke mit dem Steuerkreuz.':'Pfeiltasten oder W A S D lenken.')
      +' Berühre keine Spur! Wer 3 Runden gewinnt, hat gewonnen.';
  },
  knopfLicht(d){
    const b=document.querySelector&&document.querySelector('#tron-pad [data-d="'+d+'"]');
    if(!b||!b.animate)return;
    b.animate([{background:'rgba(255,209,102,.55)',borderColor:'#ffd166'},{background:'#0b101c'}],{duration:SAFT_RUHIG?120:260,easing:'ease-out'});
  },
  tick(){
    const t=performance.now();
    const dt=this.lastFrame?Math.min(3,(t-this.lastFrame)/16.67):1;this.lastFrame=t;
    if(this.roundOn&&this.alive[myJid]&&!this.ended){
      this.dir=this.nextDir;
      const v=[[0,-1],[1,0],[0,1],[-1,0]][this.dir];
      this.me.x+=v[0]*this.SP*dt;this.me.y+=v[1]*this.SP*dt;
      this.pos[myJid]=this.me;
      const tr=this.trails[myJid],last=tr[tr.length-1];
      if(Math.hypot(this.me.x-last.x,this.me.y-last.y)>3)tr.push({x:this.me.x,y:this.me.y});
      if(this.hit())this.die();
      else if(t-this.lastPub>50){this.lastPub=t;rtSend({t:'tp',x:this.me.x,y:this.me.y});}
    }
    this.draw();
  },
  hit(){
    const m=this.me;
    if(m.x<3||m.x>this.W-3||m.y<3||m.y>this.H-3)return true;
    for(const jid in this.trails){
      const tr=this.trails[jid],skip=jid===myJid?5:0;
      for(let i=0;i<tr.length-skip;i++){
        if(Math.hypot(m.x-tr[i].x,m.y-tr[i].y)<3.2)return true;
      }
    }
    return false;
  },
  die(){
    if(!this.alive[myJid])return;
    this.alive[myJid]=false;
    rtSend({t:'td'});
    setTimeout(()=>this.settle(),450);
  },
  onRt(from,d){
    if(this.ended)return;
    if(d.t==='tp'){
      if(!this.trails[from])return;
      const tr=this.trails[from],last=tr[tr.length-1];
      const dx=d.x-last.x,dy=d.y-last.y,dist=Math.hypot(dx,dy);
      const steps=Math.max(1,Math.floor(dist/3));
      for(let i=1;i<=steps;i++)tr.push({x:last.x+dx*i/steps,y:last.y+dy*i/steps});
      this.pos[from]={x:d.x,y:d.y};
    }
    if(d.t==='td'){this.alive[from]=false;if(isHost)setTimeout(()=>this.settle(),450);}
    if(d.t==='tw'&&!isHost){this.settleApply(d.w);return;}   // v13.5: Host-Urteil übernehmen
  },
  settle(){
    // v13.5 (Codex 2.5): NUR der Host wertet die Runde — vorher urteilte jedes
    // Gerät 450 ms nach seinem lokalen Kenntnisstand, spät eintreffende td-Pakete
    // ließen die Clients auseinanderlaufen (Sieger hier, Wiederholung dort).
    if(this.ended||!this.roundOn||!isHost)return;
    const living=roster.map(([j])=>j).filter(j=>this.alive[j]);
    if(living.length>1)return;                        // noch mehrere am Leben → weiter
    const w=living[0]||null;
    rtSend({t:'tw',w});                               // EIN Urteil für alle
    this.settleApply(w);
  },
  settleApply(w){
    if(this.ended||!this.roundOn)return;
    this.roundOn=false;
    if(w){this.wins[w]=(this.wins[w]||0)+1;Saft.blitz(colorOf(w),0.22);Klang.punkt();}   // v16.2 Rundensieg
    else toast('Alle gleichzeitig! Runde wird wiederholt.');
    this.score();
    if(w&&this.wins[w]>=3){
      this.ended=true;
      const iWin=w===myJid;
      setTimeout(()=>{if(game===gTron)showOverlay(iWin?'🏆 Du gewinnst!':'✨ '+nameOf(w)+' gewinnt!',
        roster.map(([j])=>(j===myJid?'Du':nameOf(j))+': '+(this.wins[j]||0)).join(', '));},600);
    }else setTimeout(()=>{if(game===gTron)this.resetRound();},1100);
  },
  score(){
    const el=$('tron-score');el.innerHTML='';
    roster.forEach(([jid,name])=>{
      const d=document.createElement('div');d.className='chip';
      d.innerHTML='<span class="cd" style="background:'+colorOf(jid)+'"></span>'
        +'<span class="nmk">'+(jid===myJid?'Du':esc(name))+'</span>'+'<b>'+(this.wins[jid]||0)+'</b>';
      el.appendChild(d);
    });
  },
  // v16.2 POLITUR: Glühgitter · Lichtspuren mit Schein (zwei Striche statt
  // shadowBlur — iPad-8-schonend) · leuchtender Kopf · Explosion + Ton beim
  // Aufprall · Aufblitzen in Siegerfarbe. Ereignisse aus dem alive-Wechsel erkannt.
  fxTot:{},
  draw(){
    const W=this.W,H=this.H,ctx=buehneScharf($('tron-cv'),W,H);
    for(const jid in this.alive){                       // Aufprall erkennen (eigener + fremder)
      if(this.fxTot[jid]===true&&this.alive[jid]===false){
        const p=this.pos[jid];
        if(p){Saft.funken(p.x,p.y,colorOf(jid),30,3.2,36);Saft.funken(p.x,p.y,'#ffffff',10,2,20);}
        Saft.schuettel(jid===myJid?7:3.5);Klang.crash();
      }
      this.fxTot[jid]=this.alive[jid];
    }
    ctx.clearRect(0,0,W,H);
    ctx.save();Saft.ruckAnwenden(ctx);
    ctx.fillStyle='#070b18';ctx.fillRect(-20,-20,W+40,H+40);
    ctx.strokeStyle='rgba(90,167,255,.10)';ctx.lineWidth=1;
    for(let x=0;x<=W;x+=20){ctx.beginPath();ctx.moveTo(x+.5,0);ctx.lineTo(x+.5,H);ctx.stroke();}
    for(let y=0;y<=H;y+=20){ctx.beginPath();ctx.moveTo(0,y+.5);ctx.lineTo(W,y+.5);ctx.stroke();}
    ctx.lineCap='round';ctx.lineJoin='round';
    for(const jid in this.trails){
      const tr=this.trails[jid];
      if(tr.length<2)continue;
      const pfad=()=>{ctx.beginPath();ctx.moveTo(tr[0].x,tr[0].y);for(const p of tr)ctx.lineTo(p.x,p.y);ctx.stroke();};
      ctx.strokeStyle=colorOf(jid);
      ctx.globalAlpha=this.alive[jid]?0.22:0.1;ctx.lineWidth=9;pfad();   // Schein
      ctx.globalAlpha=this.alive[jid]?1:0.45;ctx.lineWidth=3;pfad();     // Kern
      ctx.globalAlpha=1;
    }
    for(const jid in this.pos){
      const p=this.pos[jid];
      if(this.alive[jid]){
        Saft.leucht(ctx,colorOf(jid),16,()=>{ctx.fillStyle='#ffffff';ctx.beginPath();ctx.arc(p.x,p.y,4.2,0,7);ctx.fill();});
        ctx.strokeStyle=colorOf(jid);ctx.lineWidth=2;ctx.beginPath();ctx.arc(p.x,p.y,6.5,0,7);ctx.stroke();
      }else{ctx.fillStyle='#5b6684';ctx.beginPath();ctx.arc(p.x,p.y,4,0,7);ctx.fill();}
    }
    Saft.zeichne(ctx,1,W,H);
    ctx.restore();
  },
  onLeave(jid){delete this.trails[jid];delete this.pos[jid];this.alive[jid]=false;
    this.score();this.settle();},
  destroy(){if(this.raf)cancelAnimationFrame(this.raf);this.raf=0;
    clearInterval(countT);countT=null;$('count').style.display='none';}
};
addEventListener('keydown',e=>{
  if(gameId!=='tron')return;
  const k=String(e.key||''),m={ArrowUp:0,ArrowRight:1,ArrowDown:2,ArrowLeft:3,w:0,d:1,s:2,a:3}[k.length===1?k.toLowerCase():k];   // v16.61: auch mit Feststelltaste
  if(m!==undefined){gTron.turn(m);e.preventDefault();}
});
(function(){                                          // v16.61 Joypad: Wischen ohne Abheben (der Anker wandert mit)
  const cv=$('tron-cv');
  if(typeof Joypad==='undefined'||!cv||typeof cv.addEventListener!=='function')return;
  trJp.wischen(cv,{schwelle:18,aktiv:()=>gameId==='tron',onDir:d=>gTron.turn(d)});
})();

registerGame('tron',gTron);
// ── Bot (v16.62 aus solo.js hierher verlegt, Muster v16.36; gehört dem Gewerk joypad) ──
function botTronFrei(x,y){                             // frei? (Wand + alle Spuren, wie hit())
  if(x<3||x>gTron.W-3||y<3||y>gTron.H-3)return false;
  for(const jid in gTron.trails){
    const tr=gTron.trails[jid],skip=jid==='bot'?8:0;   // eigene jüngste Punkte ausnehmen
    for(let i=0;i<tr.length-skip;i++)
      if(Math.hypot(x-tr[i].x,y-tr[i].y)<3.2)return false;
  }
  return true;
}
function botTronRay(x,y,d,max){                        // freie Strecke in Richtung d (px)
  const v=[[0,-1],[1,0],[0,1],[-1,0]][d];
  for(let s=4;s<=max;s+=4)if(!botTronFrei(x+v[0]*s,y+v[1]*s))return s-4;
  return max;
}
function botTron(t){
  const m=botMerk,g=gTron;
  if(g.ended)return;
  if(!g.roundOn){                                      // vor dem Start: auf Startplatz syncen
    const p=g.pos&&g.pos['bot'];
    if(p&&g.starts){m.tron={x:p.x,y:p.y,dir:g.starts[idxOf('bot')%4].d,dead:false};m.tronT=0;}
    return;
  }
  if(!m.tron||m.tron.dead||!g.alive['bot'])return;
  const look=botP().tronLook;
  const dt=m.tronT?Math.min(200,t-m.tronT):60;m.tronT=t;
  let steps=Math.max(1,Math.round(dt/16.67)),turned=false;
  const b=m.tron;
  while(steps-->0&&!b.dead){
    if(!turned&&botTronRay(b.x,b.y,b.dir,look)<look){  // Gefahr voraus → links/rechts abwägen
      const L=(b.dir+3)%4,R=(b.dir+1)%4;
      const rl=botTronRay(b.x,b.y,L,look*2),rr=botTronRay(b.x,b.y,R,look*2);
      if(botKlug())b.dir=rl>rr?L:(rr>rl?R:(Math.random()<0.5?L:R));
      else b.dir=Math.random()<0.5?L:R;
      turned=true;                                     // max 1 Drehung pro Tick — kein Zickzack
    }
    const w=[[0,-1],[1,0],[0,1],[-1,0]][b.dir];
    b.x+=w[0]*g.SP;b.y+=w[1]*g.SP;
    if(!botTronFrei(b.x,b.y)){                         // ehrlich gestorben — wie ein echter Peer
      b.dead=true;botRt({t:'tp',x:b.x,y:b.y});botRt({t:'td'});return;
    }
  }
  botRt({t:'tp',x:b.x,y:b.y});
}
