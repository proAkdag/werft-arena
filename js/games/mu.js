/* ════════════════ SPIEL 2 · BLITZ-MÜHLE (nur 2) ═════════════ */
// v11.1 Zugzeit-ESKALATION (Zero-Entscheid): Lege-Phase konstant 5 s; ab der
// Verlege-Phase sinkt die Zugzeit pro Zug um 0,25 s bis zum Boden 2,5 s.
// Deterministisch aus mu.seq — beide Geräte sehen zwingend dieselbe Zugzeit.
// Der Timeout-Zufallszug wird so zur natürlichen Patt-Auflösung; das
// Unentschieden-Netz (24 Verlege-Züge → Draw) greift praktisch nie.
const MU_MS=5000,MU_MS_MIN=2500,MU_MS_STEP=250,MU_LEGE=6,MU_MAXZUG=MU_LEGE+24;
const WINS=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
const gMu={
  buehne:'brett',title:'⚡ Blitz-Mühle',
  mu:null,sel:-1,raf:0,deadline:0,curMs:MU_MS,timerOn:false,over:false,nextStarter:'H',
  gen:0,myRdy:false,startedMu:false,
  zugMs(){const s=this.mu?this.mu.seq:0;
    return s<MU_LEGE?MU_MS:Math.max(MU_MS_MIN,MU_MS-MU_MS_STEP*(s-MU_LEGE));},
  checkDraw(){if(!this.mu.win&&this.mu.seq>=MU_MAXZUG){this.mu.win='D';this.mu.line=[];}},
  // v16.9 Duell: Rollen aus duellIds(); Zuschauer (role null) geben nichts ein
  role(){const d=duellIds();return myJid===d[0]?'H':(myJid===d[1]?'J':null);},
  oppRole(){return this.role()==='H'?'J':'H';},
  oppJid(){return this.role()?duellGegner(myJid):duellIds()[1];},
  jidVon(r){const d=duellIds();return r==='H'?d[0]:d[1];},
  init(){
    const bd=$('mu-board');
    if(!bd.children.length){for(let i=0;i<9;i++){const c=document.createElement('div');
      c.className='mucell';c.dataset.i=i;c.onclick=()=>this.tap(i);bd.appendChild(c);}}
    brettTastatur(bd,3,'Mühle-Brett',i=>'Feld '+['oben links','oben Mitte','oben rechts','Mitte links','Mitte','Mitte rechts','unten links','unten Mitte','unten rechts'][i]);   // v16.60 (U4)
    this.gen=spielGen();                               // v16.9: gemeinsame Rundennummer (ctrl-seq), nicht mehr je Gerät gezählt
    this.mu={gen:this.gen,seq:0,board:['','','','','','','','',''],turn:this.nextStarter,
      placed:{H:0,J:0},win:null,line:[]};
    this.sel=-1;this.over=false;this.myRdy=false;this.startedMu=false;
    $('mu-ready').style.display=this.role()?'block':'none';
    this.pub();this.render();
    if(this.raf)cancelAnimationFrame(this.raf);
    const loop=()=>{this.tickTimer();this.raf=requestAnimationFrame(loop);};this.raf=requestAnimationFrame(loop);
  },
  pub(){if(this.role())publishG({id:'mu',mu:this.mu,rdy:this.myRdy?this.gen:0});},
  ready(){if(this.myRdy)return;this.myRdy=true;$('mu-ready').style.display='none';
    this.pub();this.checkReady();this.render();},
  oppG(){const g=players[this.oppJid()];return (g&&g.id==='mu')?g:null;},
  oppRdy(){const g=this.oppG();return !!(g&&g.rdy===this.gen);},
  checkReady(){
    if(this.startedMu)return;
    if(!this.role()){const ok=duellIds().every(j=>{const g=players[j]||(j===myJid?myG:null);return g&&g.id==='mu'&&g.rdy===this.gen;});
      if(ok){this.startedMu=true;this.render();}return;}
    if(this.myRdy&&this.oppRdy()){this.startedMu=true;this.maybeStartTimer();}
  },
  myTurn(){return this.startedMu&&!this.over&&this.mu.turn===this.role();},
  phase(){return (this.mu.placed.H<3||this.mu.placed.J<3)?'place':'move';},
  // Nachbarschaft auf dem 3×3-Brett: nur waagerecht und senkrecht (Zero 16.12.: kein schräges Ziehen).
  // Verlegen nur auf ein ANGRENZENDES freies Feld — kein Teleportieren. Schräge Dreierreihen gewinnen weiter.
  ADJ:[[1,3],[0,2,4],[1,5],[0,4,6],[1,3,5,7],[2,4,8],[3,7],[4,6,8],[5,7]],
  adj(a,b){return this.ADJ[a].includes(b);},
  tap(i){
    if(!this.myTurn())return;
    const b=this.mu.board,me=this.role();
    if(this.phase()==='place'){if(b[i])return;this.doMove({place:i});}
    else{
      if(b[i]===me){this.sel=(this.sel===i?-1:i);this.render();return;}
      if(!b[i]&&this.sel>=0){
        if(!this.adj(this.sel,i)){toast('Nur waagerecht oder senkrecht auf ein Nachbarfeld!');return;}
        this.doMove({from:this.sel,to:i});
      }
    }
  },
  doMove(m){
    const b=this.mu.board,me=this.role();
    if(m.place!==undefined){b[m.place]=me;this.mu.placed[me]++;}
    else{b[m.from]='';b[m.to]=me;}
    this.sel=-1;
    for(const L of WINS){if(b[L[0]]===me&&b[L[1]]===me&&b[L[2]]===me){this.mu.win=me;this.mu.line=L;}}
    if(!this.mu.win)this.mu.turn=this.oppRole();
    this.mu.seq++;
    this.checkDraw();                                   // v11.1: Sicherheitsnetz
    this.pub();this.stopTimer();this.render();
    if(this.mu.win)this.finish();
  },
  onSnap(){
    if(!this.role()){                                  // v16.9 Zuschauer: neuesten Stand eines Spielers übernehmen
      const st=duellIds().map(j=>players[j]).filter(g=>g&&g.id==='mu'&&g.mu&&(g.mu.gen||0)===this.gen)
        .sort((a,b)=>b.mu.seq-a.mu.seq);
      if(st[0]&&st[0].mu.seq>this.mu.seq)this.mu=JSON.parse(JSON.stringify(st[0].mu));
      this.checkReady();this.render();if(this.mu&&this.mu.win)this.finish();return;
    }
    const g=this.oppG();
    if(g&&g.mu&&this.mu){
      const gg=g.mu.gen||0;
      // v13.5 (Codex 2.2): Host-Brett ist Autorität — nur der JOINER folgt einer
      // höheren Generation. Vorher kaperte ein Joiner-Altzähler Brett und Runde.
      if(!istChef()&&gg>this.gen){                     // v16.9: Chef des Duells statt Host
        this.gen=gg;this.mu=g.mu;this.sel=-1;this.myRdy=false;this.startedMu=false;
        this.over=!!this.mu.win;$('mu-ready').style.display='block';
      }else if(gg===this.gen&&g.mu.seq>this.mu.seq){this.mu=g.mu;this.sel=-1;}
    }
    this.checkReady();this.render();
    if(this.mu&&this.mu.win)this.finish();
    else this.maybeStartTimer();
  },
  maybeStartTimer(){
    if(this.myTurn()&&!this.timerOn){
      this.curMs=this.zugMs();                          // v11.1: Zugzeit dieses Zugs
      this.deadline=performance.now()+this.curMs;this.timerOn=true;
    }
    this.render();
  },
  stopTimer(){this.timerOn=false;$('mu-timerbar').style.width='0%';},
  tickTimer(){
    if(!this.timerOn)return;
    const rest=this.deadline-performance.now();
    $('mu-timerbar').style.width=Math.max(0,100*rest/this.curMs)+'%';   // v11.1: relativ zur aktuellen Zugzeit
    if(rest<=0){this.stopTimer();if(this.myTurn())this.autoMove();}
  },
  autoMove(){
    const b=this.mu.board,me=this.role();
    const free=[];b.forEach((v,i)=>{if(!v)free.push(i)});
    if(!free.length)return;
    if(this.phase()==='place'){toast('⏱ Zeit um — Zufallszug!');
      this.doMove({place:free[Math.floor(Math.random()*free.length)]});return;}
    // Verlege-Phase: nur legale (benachbarte) Züge auslosen
    const legal=[];
    b.forEach((v,i)=>{if(v===me)for(const t of this.ADJ[i])if(!b[t])legal.push({from:i,to:t});});
    if(legal.length){toast('⏱ Zeit um — Zufallszug!');
      this.doMove(legal[Math.floor(Math.random()*legal.length)]);}
    else{toast('Kein Zug möglich — '+nameOf(this.oppJid())+' ist dran.');   // Blockade: aussetzen
      this.sel=-1;this.mu.turn=this.oppRole();this.mu.seq++;
      this.checkDraw();                                 // v11.1: Aussetzen zählt mit
      this.pub();this.stopTimer();this.render();
      if(this.mu.win)this.finish();}
  },
  render(){
    if(!this.mu)return;
    const b=this.mu.board;
    // v16.2: jeder Zug (eigener wie fremder) klingt · neu gesetzter Stein ploppt
    const sig=b.join(',');
    if(this._sig!==undefined&&sig!==this._sig){Klang.zug();this._neu=b.map((v,i)=>v&&this._alt[i]!==v);}
    else this._neu=null;
    this._alt=b.slice();this._sig=sig;
    duellFarbenSetzen($('g-mu'));
    document.querySelectorAll('#mu-board .mucell').forEach((c,i)=>{
      const v=b[i];
      // v16.4: gezeichnete Steine (SVG) statt Schriftzeichen — überall gleich dick und mittig
      if(c._v!==v){c._v=v;c.innerHTML=!v?'':(v==='H'
        ?'<svg viewBox="0 0 40 40" class="mustein"><path d="M11 11 L29 29 M29 11 L11 29"/></svg>'
        :'<svg viewBox="0 0 40 40" class="mustein"><circle cx="20" cy="20" r="11"/></svg>');
        c.setAttribute('aria-label',!v?'leer':(v==='H'?'✕':'◯'));}
      c.className='mucell'+(v?' '+v:'');
      if(this.sel===i)c.classList.add('sel');
      if(this.sel>=0&&!v&&this.adj(this.sel,i))c.classList.add('can');   // legale Zielfelder zeigen
      if(this.mu.line&&this.mu.line.includes(i))c.classList.add('win');
      if(this._neu&&this._neu[i])c.classList.add('plopp');   // v16.2
      if(!this.myTurn()&&!this.mu.win)c.classList.add('dim');
    });
    const info=$('mu-info');
    const sym=this.role()==='H'?'✕':'◯';
    const oppName2=nameOf(this.oppJid());
    if(!this.role()){info.textContent=this.mu.win?'':(this.startedMu?nameOf(this.jidVon(this.mu.turn))+' ist dran …':'Gleich geht es los …');}   // v16.9 Zuschauer
    else if(this.mu.win)info.textContent='';
    else if(!this.startedMu)info.textContent=this.myRdy?'Warte auf '+oppName2+' …':'Du spielst '+sym+' — bereit?';
    else if(this.myTurn())info.textContent=this.phase()==='place'
      ?'Du ('+sym+') bist dran — Stein legen!':'Du ('+sym+') bist dran — Stein verlegen!';
    else info.textContent=oppName2+' überlegt … Du spielst '+sym;
    // fein C6: Zähler der eigenen Steine in der Lege-Phase (Zuschauer sehen den alten Satz)
    const rest=this.role()?3-(this.mu.placed[this.role()]||0):-1;
    $('mu-hint').textContent=this.phase()==='place'
      ?(rest>0?'Noch '+rest+(rest===1?' Stein':' Steine')+' setzen. 3 in einer Reihe gewinnt.'
        :rest===0?'Alle deine Steine liegen. 3 in einer Reihe gewinnt.':'Jeder legt 3 Steine — 3 in einer Reihe gewinnt.')
      :'Antippen: eigener Stein → freies Nachbarfeld, nur waagerecht oder senkrecht. ⚡ '
        +String(this.zugMs()/1000).replace('.',',')+' s pro Zug — es wird schneller!';
  },
  finish(){
    if(this.over)return;this.over=true;this.stopTimer();this.render();
    if(this.mu.win==='D'){                              // v11.1: Unentschieden-Netz
      duellEnde(null);
      setTimeout(()=>{if(game===gMu)showOverlay('🤝 Unentschieden!',
        '24 Züge ohne Mühle — auf ein Neues!');},700);
      return;                                           // Starter bleibt für die nächste Runde
    }
    this.nextStarter=(this.mu.win==='H')?'J':'H';
    const sj=this.jidVon(this.mu.win);duellEnde(sj);   // v16.9
    setTimeout(()=>{if(game===gMu)showOverlay(sj===myJid?'🏆 Du gewinnst!':'✨ '+nameOf(sj)+' gewinnt!',
      'Drei in einer Reihe!');},700);
  },
  onLeave(){showOverlay('✨ Spiel beendet','Dein Gegner hat den Raum verlassen.');},
  destroy(){if(this.raf)cancelAnimationFrame(this.raf);this.raf=0;this.stopTimer();
    $('mu-ready').style.display='none';}
};
$('mu-ready').onclick=()=>gMu.ready();

registerGame('mu',gMu);
