/* ═ bojen.js · Teil 2 von 2 aus bojen.js (Z109): Spielobjekt gBojen: Canvas, Eingabe, Animation, Bot
   Nur verschoben, nicht geändert; Reihenfolge in build.py JS_ORDER. */
/* ── SPIEL-CONTROLLER (Canvas + Touch + Maus + Tastatur + Animation) ── */
const gBojen={
  buehne:'feld',title:'🎈 Bojen-Wurf',
  level:BJ_LEVEL,                                       // Vertrag kampagne.js: Levelwahl vor dem Start
  // Freies Spiel und Level 1 sind immer offen, danach je ein Stern im Level davor
  levelFrei(i,sterneVon){return i<=1||sterneVon(i-1)>=1;},
  // Vertrag kampagne.js: in den Buchten wirft man im Solo allein (Z21), also kein Bot-Chip
  ohneBot(lv){return !bojeLevel(lv).frei;},
  // Für soloWatch (Bestellung an den Orchestrator): Bot-Liga nur im freien Spiel; null = (noch) nichts zu buchen
  ligaSieg(){const st=this.st;if(!this.over||!st||!st.win||st.bucht||st.win==='D')return null;return st.win===myJid;},
  st:null,raf:0,over:false,
  zieh:null,flug:null,botVorschau:null,
  floaters:[],wellen:[],kbAng:46,kbPow:0.68,t0:0,lastTs:0,

  L:null,gen:0,logik:null,angewandt:0,gesendet:-1,loop:0,stGen:-1,
  leiter(){return isHost?(myG&&myG.id==='bojen'?myG:null):(players['0']&&players['0'].id==='bojen'?players['0']:null);},
  wuerfe(){const L=this.leiter();return (L&&L.wuerfe)||[];},
  init(){
    this.over=false;this.st=null;this.angewandt=0;this.gesendet=-1;this.stGen=-1;
    if(isHost){
      this.gen++;const seed=Math.floor(Math.random()*1e9);
      const lv=typeof levelWahl==='function'?levelWahl()|0:0;
      // Solo in einer Bucht: allein mit Ballon-Vorrat, ohne Bot (Zero Z21); der Bot kommt nie an die Reihe
      let ids=orderIds();if(soloMode&&!bojeLevel(lv).frei)ids=ids.filter(j=>j!=='bot');
      this.L={id:'bojen',gen:this.gen,seed,lv,ids,wuerfe:[]};
      this.logik=bojeNeu(this.L.ids,seed,lv);
      publishG({...this.L,wuerfe:[]});
    }else publishG({id:'bojen',gen:0,wurf:null});
    $('bj-info').textContent='Gleich geht es los …';$('bj-stand').innerHTML='';
    this.bindInputs();this.bindKeys();this.hinweis();
    clearInterval(this.loop);this.loop=setInterval(()=>this.takt(),200);
    if(this.raf)cancelAnimationFrame(this.raf);
    const loop=(ts)=>{this.zeichne(ts);this.raf=requestAnimationFrame(loop);};
    this.raf=requestAnimationFrame(loop);
  },
  // Hinweis je Gerät (Betatest Antigravity, wie Panzerduell): Tasten nur, wo Maus und Tastatur sind
  hinweis(){const g=$('g-bojen'),h=g&&g.querySelector&&g.querySelector('canvas ~ .hint');if(!h)return;
    const pc=typeof matchMedia==='function'&&matchMedia('(hover: hover) and (pointer: fine)').matches;
    h.textContent='Ziehen und loslassen, überall im Feld (kurz ziehen = abbrechen)'+(pc?'. Tasten: ↑ ↓ Winkel, ← → Kraft, Leertaste wirft':'');},
  starteAnzeige(L){
    this.st=bojeNeu(L.ids,L.seed,L.lv|0);this.angewandt=0;this.gesendet=-1;this.over=false;
    this.zieh=null;this.flug=null;this.botVorschau=null;this.floaters=[];this.wellen=[];this.bahnen={};
    this.t0=performance.now();this.lastTs=this.t0;Saft.reset();this.updateHud();
  },
  takt(){
    const L=this.leiter();if(!L||!L.ids)return;
    if(!this.st||this.stGen!==L.gen){this.stGen=L.gen;this.starteAnzeige(L);}
    if(isHost)this.leite();
    this.nachspielen();
  },
  // Host: Wurf des Spielers am Zug annehmen; wer den Raum verlassen hat, für den wirft die Werft
  leite(){
    const lg=this.logik;if(!lg||lg.win)return;
    const wer=lg.ids[lg.turnIdx],g=players[wer];
    if(wer!==myJid&&wer!=='bot'&&g&&g.id==='bojen'&&g.gen===this.L.gen&&g.wurf&&g.wurf.n===this.L.wuerfe.length)this.annehmen(wer,g.wurf.vx,g.wurf.vy);
    else if(wer!=='bot'&&!roster.some(([j])=>j===wer)){const w=bojeBotWurf(lg,lg.turnIdx,{klug:0.5,bojeStreu:0.4,bojeWind:0.5});this.annehmen(wer,w.vx,w.vy);}
  },
  annehmen(wer,vx,vy){
    const lg=this.logik;if(!lg||lg.win||lg.ids[lg.turnIdx]!==wer)return false;
    vx=+vx;vy=+vy;if(!isFinite(vx)||!isFinite(vy))return false;
    vx=Math.max(-BJ_MAX_V,Math.min(BJ_MAX_V,vx));vy=Math.max(-BJ_MAX_V,Math.min(-1.4,vy));
    bojeWurfAnwenden(lg,lg.turnIdx,vx,vy);
    this.L.wuerfe.push({vx,vy,wer});
    publishG({...this.L,wuerfe:this.L.wuerfe.slice()});
    return true;
  },
  nachspielen(){
    if(!this.st||this.flug||this.over)return;
    const W=this.wuerfe();
    if(this.angewandt<W.length)this.starteWurf(W[this.angewandt].vx,W[this.angewandt].vy);
    else this.updateHud();
  },
  // eigener Wurf: Host nimmt direkt an, Mitspieler senden den Wunsch
  wirf(vx,vy){
    if(!this.kannWerfen())return;
    const n=this.wuerfe().length;if(this.gesendet===n)return;this.gesendet=n;
    if(isHost)this.annehmen(myJid,vx,vy);
    else publishG({id:'bojen',gen:this.leiter().gen,wurf:{n,vx,vy}});
  },

  bindInputs(){
    const cv=$('bj-cv');if(!cv||cv.dataset.bound)return;
    cv.dataset.bound='1';
    const pt=e=>{
      const r=cv.getBoundingClientRect();
      return{x:(e.clientX-r.left)*(BJ_W/r.width),y:(e.clientY-r.top)*(BJ_H/r.height)};
    };
    cv.addEventListener('pointerdown',e=>{
      if(!this.kannWerfen())return;
      try{cv.setPointerCapture(e.pointerId);}catch(_){}   // ohne aktiven Zeiger (nachgestellte Berührung) wirft sie; Ziehen geht trotzdem
      const p=pt(e);
      this.zieh={id:e.pointerId,x0:p.x,y0:p.y,x:p.x,y:p.y};
      Klang.tipp();
    });
    cv.addEventListener('pointermove',e=>{
      if(!this.zieh||this.zieh.id!==e.pointerId)return;
      const p=pt(e);this.zieh.x=p.x;this.zieh.y=p.y;
    });
    const end=e=>{
      if(!this.zieh||this.zieh.id!==e.pointerId)return;
      const v=this.ziehVektor();
      this.zieh=null;
      if(v)this.wirf(v.vx,v.vy);
    };
    cv.addEventListener('pointerup',end);
    cv.addEventListener('pointercancel',()=>{this.zieh=null;});
  },
  // Tastatur bei jedem Start neu anmelden (Betatest A11: lag hinter dem bound-Wächter des Canvas, destroy() meldete sie
  // aber ab → ab dem zweiten Start, Nächstes Level oder Rückspiel, war die Tastatur tot). Muster leucht.js bindKeys().
  bindKeys(){
    if(this._onKey)window.removeEventListener('keydown',this._onKey);
    this._onKey=e=>{
      if(game!==gBojen||!this.kannWerfen())return;
      if(e.key==='ArrowUp'){this.kbAng=Math.min(78,this.kbAng+3);e.preventDefault();}
      else if(e.key==='ArrowDown'){this.kbAng=Math.max(15,this.kbAng-3);e.preventDefault();}
      else if(e.key==='ArrowRight'){this.kbPow=Math.min(1,this.kbPow+0.06);e.preventDefault();}
      else if(e.key==='ArrowLeft'){this.kbPow=Math.max(0.28,this.kbPow-0.06);e.preventDefault();}
      else if(e.key===' '||e.key==='Enter'){
        e.preventDefault();
        const rad=this.kbAng*Math.PI/180,spd=this.kbPow*BJ_MAX_V,dir=bojeStartPos(this.st.turnIdx,this.st).seite;
        this.wirf(Math.cos(rad)*spd*dir,-Math.sin(rad)*spd);
      }
    };
    window.addEventListener('keydown',this._onKey);
  },

  kannWerfen(){return !this.over&&!this.flug&&!this.botVorschau&&this.st&&this.angewandt===this.wuerfe().length&&this.st.ids[this.st.turnIdx]===myJid;},

  ziehVektor(){
    if(!this.zieh)return null;
    const dx=this.zieh.x0-this.zieh.x,dy=this.zieh.y0-this.zieh.y;
    const len=Math.hypot(dx,dy);
    if(len<18)return null;                               // zu kurz = sicherer Abbruch beim Umgreifen
    const skal=Math.min(1,len/140)*BJ_MAX_V;
    let vx=(dx/len)*skal,vy=(dy/len)*skal;
    // Sanfter Schutz: nicht gerade nach unten ins eigene Boot werfen
    if(vy>-1.4)vy=-1.4;
    return{vx,vy,kraft:Math.min(1,len/140)};
  },

  starteWurf(vx,vy){
    if(this.flug||this.over)return;
    const turnIdx=this.st.turnIdx;
    const wer=this.st.ids[turnIdx];
    const farbe=colorOf(wer);
    // Erst simulieren, dann flüssig animieren — am Ende Zustand fortschreiben
    const kopie=JSON.parse(JSON.stringify(this.st));
    const erg=bojeSimuliereWurf(kopie,turnIdx,vx,vy);
    this.flug={turnIdx,wer,farbe,vx,vy,erg,idx:0,spur:[]};
    Klang.wurf();
    this.updateHud();
  },

  wurfLanden(){
    const f=this.flug;this.flug=null;
    if(!f)return;
    this.angewandt++;
    const erg=bojeWurfAnwenden(this.st,f.turnIdx,f.vx,f.vy);
    (this.bahnen=this.bahnen||{})[f.wer]={pfad:f.erg.pfad,farbe:f.farbe};   // S11: letzte Bahn je Werfer bleibt als Geist stehen
    if(erg.treffer!=null){
      Klang.boje();
      Saft.funken(erg.ort.x,erg.ort.y,erg.gold?'#ffd166':f.farbe,erg.gold?26:18,4.2,32);
      Saft.schuettel(erg.gold?6:3.5);
      const txt=erg.elf?'Treffer!':'+'+erg.pkt+(erg.trick?' Trickwurf!':(erg.gold?' ★':''));
      this.floaters.push({x:erg.ort.x,y:erg.ort.y-12,txt,col:erg.trick?'#c4b5fd':(erg.gold?'#ffd166':f.farbe),l:1});
      BotFig.punkt(f.wer);
    }else{
      Klang.platsch();
      this.wellen.push({x:erg.wasser.x,y:BJ_WASSER+3,r:6,l:1});
      Saft.funken(erg.wasser.x,BJ_WASSER,'#7dd3fc',10,2.4,20);
      BotFig.pech(f.wer);
    }
    this.updateHud();
    if(this.st.win){
      this.over=true;
      setTimeout(()=>{
        if(game!==gBojen)return;
        const st=this.st,w=st.win;
        if(st.allein){                                   // Solo in der Bucht: Sterne, nie ein Verliererbild
          const L=bojeLevel(st.lv),p=st.pkt[st.ids[0]]||0;
          if(typeof kampagneErgebnis==='function')kampagneErgebnis(st.sterne);   // vor showOverlay (Vertrag)
          if(st.sterne>0){
            const was=st.sterne===3?'Meisterwurf: mit '+st.wurf+' von '+st.B+' Ballons!':
              st.sterne===2?'Trickwurf geschafft. Mit höchstens '+st.B3+' Ballons gibt es den dritten Stern.':
              'Ziel geschafft. Für den zweiten Stern: '+L.aufgabe+'.';
            showOverlay('🎈 '+L.name+' geschafft!',p+' Punkte mit '+st.wurf+' Ballons. '+was);
          }else showOverlay('Fast!','Noch '+(st.ziel-p)+(st.ziel-p===1?' Punkt':' Punkte')+' bis zum Ziel. Probier es gleich noch mal.');
          return;
        }
        const stand=st.ids.map(j=>(j===myJid?myName:nameOf(j))+': '+(st.pkt[j]||0)).join(', ');
        const elf=st.elfSieg?' im Elfmeterschießen':'';
        if(w==='D')showOverlay('🤝 Unentschieden!',stand+'. Auch das Elfmeterschießen blieb gleich.');
        else showOverlay(w===myJid?'🏆 Du triffst am besten'+elf+'!':'✨ '+nameOf(w)+' trifft am besten'+elf+'!',stand);
      },700);
      return;
    }
  },

  updateHud(){
    if(!this.st)return;
    const st=this.st;
    const wer=st.ids[st.turnIdx],L=bojeLevel(st.lv);
    // Wind steht nur im Badge über dem Spielfeld (Betatest Antigravity B4: „Windstill“ stand doppelt)
    if(st.allein){
      const j=st.ids[0],nT=bojeTricksVon(L).length,erf=((st.trickSet||{})[j]||[]).length,tr=nT>0&&erf>=nT;
      const zahl=nT>1?` (${erf}/${nT})`:'';
      $('bj-stand').innerHTML=`<span class="lf-pill">🎈 Ballons <b>${Math.max(0,st.B-st.wurf)}</b></span>`+
        `<span class="lf-pill">Punkte <b>${st.pkt[j]||0}</b>/${st.ziel}</span>`+
        `<span class="lf-pill bj-trick${tr?' ok':''}">${tr?'✓':'○'} ${esc(L.aufgabe)}${zahl}</span>`;
      $('bj-runde').textContent=L.name;
    }else{
      $('bj-stand').innerHTML=st.ids.map(j=>
        `<span class="lf-pill"><span class="cd" style="background:${colorOf(j)}"></span><span class="nmk">${esc(j===myJid?myName:nameOf(j))}</span> <b>${st.pkt[j]||0}</b>/${st.ziel}</span>`
      ).join('');
      $('bj-runde').textContent=st.elf?`⚽ Elfmeterschießen, Runde ${st.elf.runde}`:
        `${st.bucht?L.name+', ':''}Runde ${Math.min(st.runde,st.maxRunden)}/${st.maxRunden}`;
    }
    if(this.over)$('bj-info').textContent='';
    else if(this.flug)$('bj-info').textContent='Platsch oder Volltreffer …?';
    else if(st.elf)$('bj-info').textContent=wer===myJid?'Elfmeter! Ein Ballon auf die Boje in der Mitte.':nameOf(wer)+' wirft den Elfmeter …';
    else if(wer===myJid)$('bj-info').textContent=st.bucht&&(L.tricks||st.bojen.some(b=>b.trick&&!b.weg))?'Zieh zurück und lass los. Trickwurf: '+L.aufgabe+(st.bonus?' (+1)':''):'Zieh zurück und lass los — triff die Bojen!';
    else $('bj-info').textContent=nameOf(wer)+' zielt …';
  },

  zeichne(ts){
    const cv=$('bj-cv');if(!cv||!this.st)return;
    const ctx=buehneScharf(cv,BJ_W,BJ_H),st=this.st,t=(ts-this.t0)/1000;
    const dt=Math.min(2.5,Math.max(0.2,(ts-(this.lastTs||ts))/16.67));
    this.lastTs=ts;
    ctx.save();
    Saft.ruckAnwenden(ctx);

    // 1. Abendrot-Werft-Himmel (komplett frei über dem Flugfeld!)
    const sky=ctx.createLinearGradient(0,0,0,BJ_WASSER);
    sky.addColorStop(0,'#0b1122');sky.addColorStop(0.62,'#1b2140');sky.addColorStop(1,'#402c48');
    ctx.fillStyle=sky;ctx.fillRect(0,0,BJ_W,BJ_WASSER);

    // Dezente Sterne + Mond
    ctx.fillStyle='rgba(234,240,251,0.5)';
    for(let i=0;i<22;i++){
      const sx=(i*97+29)%BJ_W,sy=(i*43+14)%(BJ_WASSER*0.52);
      ctx.fillRect(sx,sy,1.8,1.8);
    }
    ctx.fillStyle='#fef3c7';ctx.beginPath();ctx.arc(545,48,14,0,7);ctx.fill();

    // Sehr flache, ferne Hafen-Gebäude nur ganz am äußersten Rand (nie im Flugfeld!)
    ctx.fillStyle='rgba(12,18,34,0.48)';
    ctx.fillRect(0,BJ_WASSER-34,96,34);
    ctx.fillRect(BJ_W-96,BJ_WASSER-30,96,30);
    ctx.fillStyle='rgba(255,209,102,0.22)';
    [16,32,48,64].forEach(wx=>ctx.fillRect(wx,BJ_WASSER-24,7,7));
    [BJ_W-78,BJ_W-62,BJ_W-46,BJ_W-30].forEach(wx=>ctx.fillRect(wx,BJ_WASSER-20,7,7));

    // Dezente animierte Wind-Streifen am Himmel (machen Windrichtung sofort spürbar!)
    if(Math.abs(st.wind)>=0.5){
      ctx.strokeStyle='rgba(147,197,253,0.22)';ctx.lineWidth=1.5;ctx.lineCap='round';
      for(let i=0;i<7;i++){
        const speed=st.wind*26;
        const wx=((i*117+t*speed)%BJ_W+BJ_W)%BJ_W;
        const wy=68+i*24;
        const len=14+Math.abs(st.wind)*6;
        ctx.beginPath();ctx.moveTo(wx,wy);ctx.lineTo(wx+(st.wind>0?len:-len),wy);ctx.stroke();
      }
    }

    // 2. Wind-Anzeige oben in der Mitte (gut lesbar!)
    const wbx=BJ_W/2,wby=30;
    ctx.fillStyle='rgba(15,22,38,0.78)';ctx.strokeStyle='rgba(90,167,255,0.35)';ctx.lineWidth=1.5;
    ctx.beginPath();ctx.roundRect(wbx-86,wby-16,172,32,16);ctx.fill();ctx.stroke();
    ctx.fillStyle='#eaf0fb';ctx.font='700 13px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
    if(st.wind===0){
      ctx.fillText('🌬️ Windstill',wbx,wby);
    }else{
      const pfeil=st.wind>0?'➜':'⬅';
      const balken='▪'.repeat(Math.max(1,Math.round(Math.abs(st.wind))));
      ctx.fillStyle=Math.abs(st.wind)>=2.5?'#ffd166':'#93c5fd';
      ctx.fillText(`Wind ${st.wind>0?balken+' '+pfeil:pfeil+' '+balken}`,wbx,wby);
    }

    // 3. Hindernisse: Pfahl (Holz, gelbe Marke) · Kaimauer (Stein) · Brückendeck (Planken) mit Steinpfeiler.
    //    Gezeichnet wird genau das Rechteck, an dem der Ballon abprallt (keine Zierteile, durch die er fliegt).
    for(const h of st.hindernis)this.zeichneHindernis(ctx,h);
    this.zeichneRest(ctx,st,t,dt);
    Saft.zeichne(ctx,1,BJ_W,BJ_H);
    ctx.restore();
  },
  zeichneHindernis(ctx,h){
      if(h.deck){
        ctx.fillStyle='#6b4a32';ctx.strokeStyle='#a8774f';ctx.lineWidth=2;
        ctx.beginPath();ctx.roundRect(h.x,h.y,h.w,h.h,3);ctx.fill();ctx.stroke();
        ctx.strokeStyle='rgba(30,18,10,0.55)';ctx.lineWidth=1;
        for(let px=h.x+16;px<h.x+h.w;px+=16){ctx.beginPath();ctx.moveTo(px,h.y+2);ctx.lineTo(px,h.y+h.h-2);ctx.stroke();}
        ctx.fillStyle='#ffd166';[h.x+6,h.x+h.w-10].forEach(lx=>{ctx.beginPath();ctx.arc(lx,h.y+h.h/2,2.2,0,7);ctx.fill();});
      }else if(h.mauer||h.pfeiler){
        ctx.fillStyle=h.mauer?'#475569':'#4b5563';ctx.strokeStyle='#64748b';ctx.lineWidth=2;
        ctx.beginPath();ctx.roundRect(h.x,h.y,h.w,h.h,3);ctx.fill();ctx.stroke();
        ctx.strokeStyle='rgba(15,23,42,0.5)';ctx.lineWidth=1;
        for(let yy=h.y+14,r=0;yy<BJ_WASSER;yy+=14,r++){ctx.beginPath();ctx.moveTo(h.x,yy);ctx.lineTo(h.x+h.w,yy);ctx.stroke();
          const sx=h.x+(r%2?h.w*0.33:h.w*0.66);ctx.beginPath();ctx.moveTo(sx,yy-14);ctx.lineTo(sx,yy);ctx.stroke();}
      }else{
        ctx.fillStyle='#5c3d2e';ctx.strokeStyle='#8b5e3c';ctx.lineWidth=2;
        ctx.beginPath();ctx.roundRect(h.x,h.y,h.w,h.h,5);ctx.fill();ctx.stroke();
        ctx.fillStyle='#ffd166';ctx.fillRect(h.x+2,h.y+8,h.w-4,4);
      }
  },
  zeichneRest(ctx,st,t,dt){
    // 4. Piers / Boote links (Du) & rechts (Bot) · in den Buchten nur der linke Steg, in der Farbe des Werfers
    const n=st.ids.length,naechster=p=>{for(let k=0;k<n;k++){const i=(st.turnIdx+k)%n;if(bojeSteg(i,st)===p)return i;}return p;};
    (st.einSteg?[[24,0]]:[[24,0],[BJ_W-104,1]]).forEach(([px,idx])=>{
      const col=colorOf(st.ids[st.einSteg?st.turnIdx:naechster(idx)]);
      const aktiv=(st.einSteg||bojeSteg(st.turnIdx,st)===idx)&&!this.over;
      ctx.fillStyle='#24304c';ctx.strokeStyle=aktiv?col:'#3b4a6b';ctx.lineWidth=aktiv?2.5:1.5;
      ctx.beginPath();ctx.roundRect(px,BJ_WASSER-22,80,26,8);ctx.fill();ctx.stroke();
      // Kleiner Werfer-Turm
      const sp=idx===0?{x:64,y:BJ_WASSER-30}:{x:BJ_W-64,y:BJ_WASSER-30};
      ctx.fillStyle=col;ctx.beginPath();ctx.arc(sp.x,sp.y,11,0,7);ctx.fill();
      ctx.fillStyle='#0a1526';ctx.beginPath();ctx.arc(sp.x,sp.y,4.5,0,7);ctx.fill();
    });

    // 5. Schwimmende Ziel-Bojen (Zahl sitzt frei über der Wasserlinie!). Strömung und Pendel: im Flug an der Lage
    //    zum Flugschritt (dieselbe Funktion wie die Logik), beim Zielen ruhig.
    const kFlug=this.flug?this.flug.idx:0;
    for(const b0 of st.bojen){
      if(b0.weg)continue;
      const b={...b0,x:bojeBX(st,b0,kFlug)};
      const bob=Math.sin(t*2.4+b.phase)*2.6;
      const by=b.baseY-8+bob;
      // Kleiner Leucht-Mast auf der Boje
      ctx.strokeStyle='rgba(234,240,251,0.6)';ctx.lineWidth=2;
      ctx.beginPath();ctx.moveTo(b.x,by-b.r);ctx.lineTo(b.x,by-b.r-7);ctx.stroke();
      ctx.fillStyle=b.gold?'#fffbeb':'#a7f3d0';ctx.beginPath();ctx.arc(b.x,by-b.r-8,2.5,0,7);ctx.fill();
      Saft.leucht(ctx,b.gold?'#ffd166':'#3ddc97',b.gold?16:10,()=>{
        ctx.fillStyle=b.gold?'#ffd166':'#3ddc97';
        ctx.beginPath();ctx.arc(b.x,by,b.r,0,7);ctx.fill();
      });
      // Weißer Ring + Punkte-Label
      ctx.strokeStyle='rgba(255,255,255,0.65)';ctx.lineWidth=2;
      ctx.beginPath();ctx.arc(b.x,by,b.r-4,0,7);ctx.stroke();
      ctx.fillStyle='#09131c';ctx.font=`900 ${b.gold?12:14}px system-ui,sans-serif`;
      ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillText(b.elf?'⚽':'+'+(b.pkt+(b.trick&&st.bonus?1:0)),b.x,by+1);
      // Trick-Boje: violetter, langsam drehender Strichkranz (Platzhalter aus Code bis Phase 4)
      if(b.trick){
        ctx.save();ctx.strokeStyle='#c4b5fd';ctx.lineWidth=2.5;ctx.setLineDash([5,5]);ctx.lineDashOffset=-t*12;
        ctx.beginPath();ctx.arc(b.x,by,b.r+6,0,7);ctx.stroke();ctx.restore();
      }
    }

    // 6. Hafen-Wasser (animierte Wellen)
    const wat=ctx.createLinearGradient(0,BJ_WASSER,0,BJ_H);
    wat.addColorStop(0,'rgba(26,70,120,0.88)');wat.addColorStop(1,'rgba(9,19,35,0.98)');
    ctx.fillStyle=wat;ctx.fillRect(0,BJ_WASSER,BJ_W,BJ_H-BJ_WASSER);
    ctx.strokeStyle='rgba(125,211,252,0.35)';ctx.lineWidth=2;
    ctx.beginPath();
    for(let x=0;x<=BJ_W;x+=16){
      const wy=BJ_WASSER+Math.sin(x*0.04+t*2.8)*2.5;
      if(x===0)ctx.moveTo(x,wy);else ctx.lineTo(x,wy);
    }
    ctx.stroke();
    const Lz=bojeLevel(st.lv);
    // Strömung: Pfeile auf dem Wasser, die nur ziehen, solange ein Ballon fliegt (wie die Bojen)
    if(st.bucht&&!st.elf&&st.bojen.some(b=>b.drift)){
      this.stromT=(this.stromT||0)+(this.flug?dt*0.6:0);
      ctx.strokeStyle='rgba(165,243,252,0.5)';ctx.lineWidth=1.6;
      for(let i=0;i<9;i++){const sx=BJ_DRIFT_MIN-30+((i*47+this.stromT*0.5*16)%(BJ_DRIFT_MAX-BJ_DRIFT_MIN+60)),sy=BJ_WASSER+12+(i%3)*14;
        ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(sx+14,sy);ctx.lineTo(sx+9,sy-4);ctx.moveTo(sx+14,sy);ctx.lineTo(sx+9,sy+4);ctx.stroke();}
    }
    // Nebel (Bucht 6, nur Anzeige): verdeckt Bojen ab der Sichtgrenze; der Leuchtturm lichtet ihn alle 4 s für 1,2 s
    if(Lz.nebel&&!st.elf){
      const licht=(t%4)<1.2,a=licht?0.30+0.25*Math.abs(Math.sin((t%4)/1.2*Math.PI)-1):1;
      // Nebelform einmal je Sichtgrenze als Bild: links weicher Rand (46 px), oben weicher Auslauf von y 44 bis 124
      // (Betatest B12: die Oberkante war messerscharf und schnitt den Mond). Je Bild nur ein drawImage, Deckkraft a.
      // Die Bojen liegen bei y ≈ 260–290, weit unter dem Auslauf, und bleiben außerhalb des Lichts ganz verdeckt.
      if(!this.nebelBild||this.nebelBildX!==Lz.nebel){
        const c=document.createElement('canvas');c.width=BJ_W;c.height=BJ_WASSER+8;const k=c.getContext('2d');
        const gx=k.createLinearGradient(Lz.nebel-36,0,Lz.nebel+10,0);gx.addColorStop(0,'rgba(71,85,105,0)');gx.addColorStop(1,'rgba(71,85,105,1)');
        k.fillStyle=gx;k.fillRect(Lz.nebel-36,0,BJ_W,c.height);
        k.globalCompositeOperation='destination-in';
        const gy=k.createLinearGradient(0,44,0,124);gy.addColorStop(0,'rgba(0,0,0,0)');gy.addColorStop(0.5,'rgba(0,0,0,0.45)');gy.addColorStop(1,'rgba(0,0,0,1)');
        k.fillStyle=gy;k.fillRect(0,0,BJ_W,c.height);
        this.nebelBild=c;this.nebelBildX=Lz.nebel;
      }
      ctx.globalAlpha=a;ctx.drawImage(this.nebelBild,0,0);ctx.globalAlpha=1;
      // Der Nebel verdeckt nur Bojen (Entwurf): Pfähle, Mauer und Brücke bleiben sichtbar, sonst ist die Bande blind
      for(const h of st.hindernis)if(h.x+h.w>Lz.nebel-36)this.zeichneHindernis(ctx,h);
      // Leuchtturm am rechten Rand mit Lichtkegel
      ctx.fillStyle='#e2e8f0';ctx.beginPath();ctx.moveTo(606,BJ_WASSER);ctx.lineTo(612,BJ_WASSER-86);ctx.lineTo(628,BJ_WASSER-86);ctx.lineTo(634,BJ_WASSER);ctx.fill();
      ctx.fillStyle='#ef4444';[BJ_WASSER-30,BJ_WASSER-62].forEach(yy=>ctx.fillRect(609,yy,22,9));
      ctx.fillStyle=licht?'#fde68a':'#78716c';ctx.fillRect(613,BJ_WASSER-98,14,12);
      if(licht){ctx.fillStyle='rgba(253,230,138,0.20)';ctx.beginPath();ctx.moveTo(620,BJ_WASSER-92);
        ctx.lineTo(Lz.nebel-10,BJ_WASSER-150);ctx.lineTo(Lz.nebel-10,BJ_WASSER+4);ctx.closePath();ctx.fill();}
    }

    // 7. Ziel-Vorschau beim Ziehen (exakt dieselbe bojeStep-Physik, 20 Punkte = erste ~30 %)
    const zeigV=this.zieh?this.ziehVektor():(this.botVorschau?{vx:this.botVorschau.vx,vy:this.botVorschau.vy,kraft:0.7}:null);
    if(zeigV){
      const sp=bojeStartPos(st.turnIdx,st);
      const col=colorOf(st.ids[st.turnIdx]);
      let px=sp.x,py=sp.y,vx=zeigV.vx,vy=zeigV.vy;
      ctx.fillStyle=col;
      const kMax=Lz.nebel&&!st.elf?10:22;              // im Nebel nur die ersten Punkte der Bahn (Blindwurf)
      for(let k=0;k<kMax;k++){
        const next=bojeStep(px,py,vx,vy,st.wind);
        px=next.x;py=next.y;vx=next.vx;vy=next.vy;
        if(k%2===1)continue;
        const pIdx=k/2;
        ctx.globalAlpha=0.82-pIdx*0.06;
        ctx.beginPath();ctx.arc(px,py,4.0-pIdx*0.18,0,7);ctx.fill();
      }
      ctx.globalAlpha=1;
      // Schleuder-Gummi am Werfer
      if(this.zieh){
        ctx.strokeStyle=col;ctx.lineWidth=2.5;
        ctx.beginPath();ctx.moveTo(sp.x,sp.y);ctx.lineTo(sp.x-zeigV.vx*4.2,sp.y-zeigV.vy*4.2);ctx.stroke();
      }
    }

    // 7b. S11 (Codex P2): die letzte Flugbahn des Werfers, der dran ist, als blasse Punktlinie zum Nachjustieren
    const geist=!this.flug&&!this.over&&this.st&&this.bahnen&&this.bahnen[this.st.ids[this.st.turnIdx]];
    if(geist&&geist.pfad.length>1){
      ctx.save();ctx.globalAlpha=0.3;ctx.strokeStyle=geist.farbe;ctx.lineWidth=2;ctx.setLineDash([2,7]);ctx.lineCap='round';
      ctx.beginPath();geist.pfad.forEach((q,k)=>k?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]));ctx.stroke();ctx.restore();
    }
    // 8. Fliegender Wasserballon (ruhiges, weiches Bogen-Tempo mit Interpolation + Richtung-Stretch!)
    if(this.flug){
      const f=this.flug;
      f.idx+=0.68*dt;
      const maxI=f.erg.pfad.length-1;
      const i0=Math.min(maxI,Math.floor(f.idx));
      const i1=Math.min(maxI,i0+1);
      const frac=Math.max(0,Math.min(1,f.idx-i0));
      const p0=f.erg.pfad[i0],p1=f.erg.pfad[i1];
      const bx=p0[0]+(p1[0]-p0[0])*frac;
      const by=p0[1]+(p1[1]-p0[1])*frac;
      const bvx=p0[2]+(p1[2]-p0[2])*frac;
      const bvy=p0[3]+(p1[3]-p0[3])*frac;
      f.spur.push([bx,by]);if(f.spur.length>24)f.spur.shift();
      // Betatest C7: an jeder Prallstelle ein kurzes Funkeln und eine kurze gestrichelte Linie in die neue Richtung
      const pp=f.erg.prallPunkte||[];f.ppDone=f.ppDone||0;
      while(f.ppDone<pp.length&&f.idx>=pp[f.ppDone][0]){const [,px,py,pvx,pvy]=pp[f.ppDone++];
        Saft.funken(px,py,'#e2e8f0',10,2.4,16);(this.prallMarken=this.prallMarken||[]).push({x:px,y:py,vx:pvx,vy:pvy,l:1});}
      // Sanfte Bogen-Spur
      f.spur.forEach(([sx,sy],k)=>{
        ctx.globalAlpha=(k/f.spur.length)*0.52;ctx.fillStyle=f.farbe;
        ctx.beginPath();ctx.arc(sx,sy,2.0+(k/f.spur.length)*3.4,0,7);ctx.fill();
      });
      ctx.globalAlpha=1;
      // Leichter Stretch entlang der Flugrichtung für natürliches Gewicht
      const ang=Math.atan2(bvy,bvx);
      const stretch=1+Math.min(0.22,Math.hypot(bvx,bvy)*0.014);
      ctx.save();
      ctx.translate(bx,by);ctx.rotate(ang);ctx.scale(stretch,1/Math.sqrt(stretch));
      Saft.leucht(ctx,f.farbe,16,()=>{
        ctx.fillStyle=f.farbe;ctx.beginPath();ctx.arc(0,0,9.5,0,7);ctx.fill();
      });
      ctx.fillStyle='rgba(255,255,255,0.72)';ctx.beginPath();ctx.arc(-2.5,-2.5,2.6,0,7);ctx.fill();
      ctx.restore();
      if(f.idx>=maxI)this.wurfLanden();
    }

    // Abprall-Marken (C7): 28 px gestrichelt in die neue Flugrichtung, verblassen in etwa 0,7 s
    const pm=this.prallMarken||[];
    for(let i=pm.length-1;i>=0;i--){const m=pm[i];m.l-=0.024*dt;if(m.l<=0){pm.splice(i,1);continue;}
      const v=Math.hypot(m.vx,m.vy)||1;ctx.save();ctx.globalAlpha=m.l*0.9;ctx.strokeStyle='#e2e8f0';ctx.lineWidth=2;ctx.setLineDash([4,4]);
      ctx.beginPath();ctx.moveTo(m.x,m.y);ctx.lineTo(m.x+m.vx/v*28,m.y+m.vy/v*28);ctx.stroke();ctx.restore();}
    // 9. Wasser-Ringe & schwebende Punkte
    for(let i=this.wellen.length-1;i>=0;i--){
      const w=this.wellen[i];w.r+=1.4;w.l-=0.035;
      if(w.l<=0){this.wellen.splice(i,1);continue;}
      ctx.strokeStyle=`rgba(125,211,252,${w.l})`;ctx.lineWidth=2;
      ctx.beginPath();ctx.ellipse(w.x,w.y,w.r,w.r*0.32,0,0,7);ctx.stroke();
    }
    for(let i=this.floaters.length-1;i>=0;i--){
      const fl=this.floaters[i];fl.y-=0.9;fl.l-=0.022;
      if(fl.l<=0){this.floaters.splice(i,1);continue;}
      ctx.globalAlpha=fl.l;ctx.fillStyle=fl.col;ctx.font='900 20px system-ui,sans-serif';ctx.textAlign='center';
      ctx.fillText(fl.txt,fl.x,fl.y);ctx.globalAlpha=1;
    }
  },

  destroy(){
    cancelAnimationFrame(this.raf);this.raf=0;clearInterval(this.loop);this.loop=0;
    if(this._onKey){window.removeEventListener('keydown',this._onKey);this._onKey=null;}
  }
};

registerGame('bojen',gBojen);
// ── Bot (v16.36 aus solo.js hierher verlegt; gehört jetzt dem Gewerk dieses Spiels) ──
// v16.30 Bojen-Wurf-Bot: zielt mit Antigravitys Profil (Streuung, wie gut er den Wind schätzt), zeigt kurz die Bahn, wirft
function botBojen(t){
  const m=botMerk,g=gBojen,lg=g.logik;
  if(!lg||!g.L||lg.win||lg.ids[lg.turnIdx]!=='bot')return;
  if(g.flug||g.angewandt<g.L.wuerfe.length)return;
  const key=g.L.gen+'.'+g.L.wuerfe.length;
  if(m.bjKey!==key){m.bjKey=key;m.bjWurf=null;m.bDenk=t+Math.min(1800,botRnd(...botP().denkMs)*0.8);}
  if(t<m.bDenk)return;
  const P=BJ_BOT_PROFIL[soloStufe]||[0.3,0.6];
  if(!m.bjWurf){m.bjWurf=bojeBotWurf(lg,lg.turnIdx,{klug:botP().klug,bojeStreu:P[0],bojeWind:P[1]});g.botVorschau=m.bjWurf;m.bjZeit=t+520;return;}
  if(t<m.bjZeit)return;
  g.botVorschau=null;const w=m.bjWurf;m.bjWurf=null;m.bDenk=0;
  g.annehmen('bot',w.vx,w.vy);
}
