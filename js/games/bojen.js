/* ═ bojen.js · Teil 2 von 2 aus bojen.js (Z109): Spielobjekt gBojen: Canvas, Eingabe, Animation, Bot
   Nur verschoben, nicht geändert; Reihenfolge in build.py JS_ORDER. */
/* ── SPIEL-CONTROLLER (Canvas + Touch + Maus + Tastatur + Animation) ── */
const BJ_ZUG_S=30,BJ_ZUG_KURZ=10;                       // Zugzeit im Raum; wer sie einmal verstreichen ließ, hat danach nur die kurze, bis er selbst wirft
const bojeWindText=w=>String(Math.abs(w)).replace('.',',');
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

  altGen:-1,altBis:0,leute:{},fremd:null,meinZug:null,kbZeig:false,
  L:null,gen:0,logik:null,angewandt:0,gesendet:-1,loop:0,stGen:-1,
  leiter(){return isHost?(myG&&myG.id==='bojen'?myG:null):(players['0']&&players['0'].id==='bojen'?players['0']:null);},
  wuerfe(){const L=this.leiter();return (L&&L.wuerfe)||[];},
  init(){
    if(this.stGen>=0){this.altGen=this.stGen+'|'+this.stSeed;this.altBis=performance.now()+5000;}   // Rückspiel beim Gast: Bis der Gastgeber neu aufstellt, liegt noch der alte Stand da
    this.leute={};this.fremd=null;this.meinZug=null;this.kbZeig=false;this.traeumt={};this.zugKey='';this.hud={};this.weg=[];
    this.over=false;this.st=null;this.angewandt=0;this.gesendet=-1;this.stGen=-1;
    if(isHost){
      this.gen++;const seed=Math.floor(Math.random()*1e9);
      const lv=typeof levelWahl==='function'?levelWahl()|0:0;
      // Solo in einer Bucht: allein mit Ballon-Vorrat, ohne Bot (Zero Z21); der Bot kommt nie an die Reihe
      let ids=orderIds();if(soloMode&&!bojeLevel(lv).frei)ids=ids.filter(j=>j!=='bot');
      this.L={id:'bojen',gen:this.gen,seed,lv,ids,wuerfe:[],z:BJ_ZUG_S};
      this.logik=bojeNeu(this.L.ids,seed,lv);
      publishG({...this.L,wuerfe:[]});
    }else publishG({id:'bojen',gen:0,wurf:null,uhr:1});   // uhr: dieses Gerät zeigt die Zugzeit an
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
    this.zieh=null;this.flug=null;this.botVorschau=null;this.floaters=[];this.wellen=[];this.bahnen={};this.weg=[];this.prallMarken=[];
    this.t0=performance.now();this.lastTs=this.t0;Saft.reset();this.updateHud();
  },
  // Name und Farbe, wie sie beim ersten Sehen waren: Wer geht, behält beides, und die Farben der anderen rücken nicht nach
  person(j){let p=this.leute[j];const da=roster.some(x=>x[0]===j);
    if(!p||!p.da&&da)p=this.leute[j]={name:da?nameOf(j):'Jemand',farbe:da?colorOf(j):'#94a3b8',da};return p;},
  name(j){return j===myJid?myName:this.person(j).name;},
  farbe(j){return this.person(j).farbe;},
  takt(){
    const L=this.leiter();if(!L||!L.ids)return;
    if(!isHost&&L.gen+'|'+L.seed===this.altGen&&performance.now()<this.altBis)return;
    if(!this.st||this.stGen!==L.gen){this.stGen=L.gen;this.stSeed=L.seed;this.altGen=-1;this.starteAnzeige(L);}
    L.ids.forEach(j=>this.person(j));
    // Zeit um, während der Finger noch zieht: Der gespannte Wurf fliegt, statt zu verfallen
    if(this.zieh&&!soloMode&&this.kannWerfen()&&this.zugRest()<=0){const v=this.ziehVektor();if(v){this.zieh=null;this.wirf(v.vx,v.vy);}}
    if(isHost)this.leite();
    this.nachspielen();
  },
  // Host: Wurf des Spielers am Zug annehmen. Ist er gegangen oder träumt er, plumpst sein Ballon neben den Steg (kein Punkt, keine Wartezeit).
  // Es bleibt ein gewöhnlicher Wurf in der Liste, darum spielen ihn auch ältere Geräte richtig nach.
  leite(){
    const lg=this.logik;if(!lg||lg.win)return;
    const wer=lg.ids[lg.turnIdx],g=players[wer],n=this.L.wuerfe.length;
    if(wer!==myJid&&wer!=='bot'&&g&&g.id==='bojen'&&g.gen===this.L.gen&&g.wurf&&g.wurf.n===n){this.traeumt[wer]=false;this.annehmen(wer,g.wurf.vx,g.wurf.vy);return;}
    if(wer==='bot'||soloMode)return;
    const fort=!roster.some(([j])=>j===wer);
    // Nachlauf für den Weg: 3 s, auf der ruhigen Verbindung 12 s. Ein Gerät ohne Uhr (bis v16.98) warnt sein Kind nicht, es bekommt 90 s.
    const P=peers[wer],nach=wer===myJid?0:!(g&&g.uhr)?90-(this.L.z||BJ_ZUG_S):P&&P.mode==='poll'?12:3;
    if(fort||(!this.flug&&this.angewandt===n&&this.zugRest()<=-nach)){
      if(!fort)this.traeumt[wer]=true;
      this.annehmen(wer,bojeStartPos(lg.turnIdx,lg).seite*1.2,-1.4,1);
    }
  },
  // Sekunden bis zum Ende der Zugzeit, auf jedem Gerät ab dem Moment gezählt, in dem der Zug dort zu sehen war
  zugRest(){
    if(!this.st||this.flug||this.angewandt<this.wuerfe().length)return 99;
    const key=this.stGen+'.'+this.angewandt,t=performance.now();
    if(this.zugKey!==key){this.zugKey=key;this.zugAb=t;this.tickS=99;
      if(!soloMode&&!this.over&&this.st.ids[this.st.turnIdx]===myJid&&this.st.ids.length>1){Klang.karte();this.dranT=t;}}
    const z=(this.leiter()||{}).z;return z?z-(t-this.zugAb)/1000:99;   // älterer Gastgeber: keine Uhr
  },
  annehmen(wer,vx,vy,auto){
    const lg=this.logik;if(!lg||lg.win||lg.ids[lg.turnIdx]!==wer)return false;
    vx=+vx;vy=+vy;if(!isFinite(vx)||!isFinite(vy))return false;
    vx=Math.max(-BJ_MAX_V,Math.min(BJ_MAX_V,vx));vy=Math.max(-BJ_MAX_V,Math.min(-1.4,vy));
    bojeWurfAnwenden(lg,lg.turnIdx,vx,vy);
    this.L.wuerfe.push(auto?{vx,vy,wer,auto:1}:{vx,vy,wer});
    this.L.z=!lg.win&&this.traeumt[lg.ids[lg.turnIdx]]?BJ_ZUG_KURZ:BJ_ZUG_S;
    publishG({...this.L,wuerfe:this.L.wuerfe.slice()});
    return true;
  },
  nachspielen(){
    if(!this.st||this.flug||this.over)return;
    const W=this.wuerfe();
    // Neu geladen oder lange weg gewesen: alles bis auf den letzten Wurf sofort nachrechnen, statt minutenlang zuzusehen
    if(W.length-this.angewandt>2)while(W.length-this.angewandt>1){const w=W[this.angewandt++],i=this.st.turnIdx,j=this.st.ids[i],e=bojeWurfAnwenden(this.st,i,w.vx,w.vy);
      if(!w.auto)this.bahnen[j]={pfad:e.pfad,farbe:this.farbe(j)};}
    if(this.angewandt<W.length)this.starteWurf(W[this.angewandt].vx,W[this.angewandt].vy);
    else this.updateHud();
  },
  // eigener Wurf: Host nimmt direkt an, Mitspieler senden den Wunsch
  wirf(vx,vy){
    if(!this.kannWerfen())return;
    const n=this.wuerfe().length;if(this.gesendet===n)return;this.gesendet=n;this.meinZug={vx,vy};this.kbZeig=false;this.traeumt[myJid]=false;
    if(isHost)this.annehmen(myJid,vx,vy);
    else publishG({id:'bojen',gen:this.leiter().gen,wurf:{n,vx,vy},uhr:1});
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
      if(this.zieh&&this.zieh.id!==e.pointerId&&performance.now()-this.zieh.t<1000)return;   // zweiter Finger oder Handballen: der erste zielt weiter
      try{cv.setPointerCapture(e.pointerId);}catch(_){}   // ohne aktiven Zeiger (nachgestellte Berührung) wirft sie; Ziehen geht trotzdem
      const p=pt(e);
      this.zieh={id:e.pointerId,x0:p.x,y0:p.y,x:p.x,y:p.y,t:performance.now()};this.kbZeig=false;
      Klang.tipp();
    });
    cv.addEventListener('pointermove',e=>{
      if(!this.zieh||this.zieh.id!==e.pointerId)return;
      const p=pt(e);this.zieh.x=p.x;this.zieh.y=p.y;this.zieh.t=performance.now();
    });
    const end=e=>{
      if(!this.zieh||this.zieh.id!==e.pointerId)return;
      const v=this.ziehVektor();
      this.zieh=null;
      if(v)this.wirf(v.vx,v.vy);
    };
    cv.addEventListener('pointerup',end);
    cv.addEventListener('pointercancel',e=>{if(this.zieh&&this.zieh.id===e.pointerId)this.zieh=null;});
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
        const v=this.kbVektor();this.wirf(v.vx,v.vy);return;
      }else return;
      this.kbZeig=true;                                // Tasten zeigen dieselbe Vorschau wie der Finger
    };
    window.addEventListener('keydown',this._onKey);
  },

  kannWerfen(){return !this.over&&!this.flug&&!this.botVorschau&&this.st&&this.angewandt===this.wuerfe().length&&this.st.ids[this.st.turnIdx]===myJid;},

  kbVektor(){const rad=this.kbAng*Math.PI/180,spd=this.kbPow*BJ_MAX_V;
    return {vx:Math.cos(rad)*spd*bojeStartPos(this.st.turnIdx,this.st).seite,vy:-Math.sin(rad)*spd,kraft:this.kbPow};},
  // Die anderen sehen live, wohin jemand zielt (nur Anzeige, nur über die schnelle Verbindung; ältere Geräte überhören es)
  zeigeZielen(v){const t=performance.now();if(soloMode||t-(this.zielT||0)<100)return;this.zielT=t;
    const q=x=>Math.round(x*100)/100;rtSendSchnell({t:'bz',n:this.angewandt,vx:q(v.vx),vy:q(v.vy)});},
  onRt(from,d){
    if(!d||d.t!=='bz'||!this.st||this.over||from===myJid||this.st.ids[this.st.turnIdx]!==from||d.n!==this.angewandt)return;
    if(!Number.isFinite(d.vx)||!Number.isFinite(d.vy))return;
    this.fremd={vx:d.vx,vy:d.vy,kraft:Math.min(1,Math.hypot(d.vx,d.vy)/BJ_MAX_V),t:performance.now()};
  },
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
    const farbe=this.farbe(wer);this.zieh=null;this.fremd=null;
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
    const kopieBoje=f.erg.treffer!=null&&this.st.bojen.find(b=>b.id===f.erg.treffer);
    const erg=bojeWurfAnwenden(this.st,f.turnIdx,f.vx,f.vy);
    const W0=this.wuerfe()[this.angewandt-1]||{};
    if(!W0.auto)(this.bahnen=this.bahnen||{})[f.wer]={pfad:f.erg.pfad,farbe:f.farbe};   // S11: letzte Bahn je Werfer bleibt als Geist stehen
    if(W0.auto&&roster.some(x=>x[0]===f.wer))this.floaters.push({x:erg.wasser?Math.max(110,Math.min(530,erg.wasser.x)):320,y:BJ_WASSER-50,txt:'Zeit um',col:'#e2e8f0',l:1.2});
    if(erg.treffer!=null){
      const bt=kopieBoje;if(bt)this.weg.push({x:erg.ort.x,y:erg.ort.y,r:bt.r,gold:bt.gold,l:1});this.sprung={j:f.wer,t:performance.now()};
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
        const stand=st.ids.map(j=>this.name(j)+': '+(st.pkt[j]||0)).join(', ');
        const elf=st.elfSieg?' im Elfmeterschießen':'';
        if(w==='D')showOverlay('🤝 Unentschieden!',stand+'. Auch das Elfmeterschießen blieb gleich.');
        else showOverlay(w===myJid?'🏆 Du triffst am besten'+elf+'!':'✨ '+this.name(w)+' trifft am besten'+elf+'!',stand);
      },700);
      return;
    }
  },

  updateHud(){
    if(!this.st)return;
    const st=this.st,wer=st.ids[st.turnIdx],L=bojeLevel(st.lv);
    const setz=(id,feld,v)=>{if(this.hud[id]!==v){this.hud[id]=v;$(id)[feld]=v;}};
    let stand,runde,info='';
    if(st.allein){
      stand=`<span class="lf-pill">🎈 Ballons <b>${Math.max(0,st.B-st.wurf)}</b></span>`+`<span class="lf-pill">Punkte <b>${st.pkt[st.ids[0]]||0}</b>/${st.ziel}</span>`;
      runde=L.name;
    }else{
      stand=st.ids.map((j,i)=>
        `<span class="lf-pill${i===st.turnIdx&&!st.win?' bj-dran':''}${roster.some(x=>x[0]===j)?'':' bj-fort'}"><span class="cd" style="background:${this.farbe(j)}"></span><span class="nmk">${esc(this.name(j))}</span> <b>${st.pkt[j]||0}</b>/${st.ziel}</span>`
      ).join('');
      runde=st.elf?`⚽ Elfmeterschießen, Runde ${st.elf.runde}`:`${st.bucht?L.name+', ':''}Runde ${Math.min(st.runde,st.maxRunden)}/${st.maxRunden}`;
    }
    const tricks=st.bucht?bojeTricksVon(L):[],rest=soloMode?99:Math.ceil(this.zugRest()),uhr=rest<=10?' Noch '+Math.max(0,rest)+' s.':'';
    if(this.over)info='';
    else if(wer===myJid){
      if(st.elf)info='Elfmeter! Ein Ballon auf die Boje in der Mitte.';
      else{
        // Die Trickwurf-Aufgabe steht nur hier, mit Haken, sobald sie geschafft ist (Betatest: sie stand doppelt und auf dem Handy abgeschnitten)
        const erf=((st.trickSet||{})[myJid]||[]).length,tr=!tricks.length?'':(erf>=tricks.length?'✓ ':'')+(tricks.length>1?'':'Trickwurf: ')+L.aufgabe+(tricks.length>1?` (${erf}/${tricks.length})`:'')+(st.bonus?' (+1)':'');
        info=tr||(this.meinZug?'Triff die Bojen!':'Zieh zurück und lass los. Triff die Bojen!');
      }
      if(uhr&&!this.flug){info='Du bist dran!'+uhr;if(rest<=5&&rest>0&&rest!==this.tickS){this.tickS=rest;Klang.countdown(false);}}
    }else info=this.name(wer)+(st.elf?' wirft den Elfmeter …':' zielt …')+uhr;
    setz('bj-stand','innerHTML',stand);setz('bj-runde','textContent',runde);setz('bj-info','textContent',info);
  },

  zeichne(ts){
    const cv=$('bj-cv');if(!cv||!this.st)return;
    const ctx=buehneScharf(cv,BJ_W,BJ_H),st=this.st,t=(ts-this.t0)/1000;
    const dt=Math.min(2.5,Math.max(0.2,(ts-(this.lastTs||ts))/16.67));
    this.lastTs=ts;this.cvB=cv.clientWidth||BJ_W;
    ctx.save();
    Saft.ruckAnwenden(ctx);

    ctx.drawImage(this.kulisse(cv.width,cv.height),0,0,BJ_W,BJ_H);
    // Wolken ziehen mit dem Wind: Richtung und Stärke sieht man am ganzen Himmel
    this.wolkeX=(this.wolkeX||0)+st.wind*0.32*dt;
    ctx.fillStyle='rgba(255,214,222,0.13)';
    for(let i=0;i<5;i++){const gr=1+(i%3)*0.35,x=(((i*171+60+this.wolkeX*(0.7+gr*0.4))%820)+820)%820-90,y=66+(i*53)%96;
      ctx.beginPath();ctx.ellipse(x,y,46*gr,9*gr,0,0,7);ctx.ellipse(x-14*gr,y-6*gr,20*gr,9*gr,0,0,7);ctx.ellipse(x+15*gr,y-8*gr,25*gr,11*gr,0,0,7);ctx.fill();}
    if(Math.abs(st.wind)>=0.5){
      ctx.strokeStyle='rgba(219,234,254,0.34)';ctx.lineWidth=1.5;ctx.lineCap='round';this.boeX=(this.boeX||0)+st.wind*1.1*dt;
      const len=10+Math.abs(st.wind)*9;
      for(let i=0;i<8;i++){const x=(((i*117+this.boeX)%700)+700)%700-30,y=74+i*24;
        ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+(st.wind>0?len:-len),y);ctx.stroke();}
    }
    // Wind als Zahl und Pfeil, der mit der Stärke wächst. Auf kleinen Schirmen wächst das Schild mit, damit man es lesen kann.
    const kl=Math.max(1,Math.min(1.75,15/(15*((cv.clientWidth||BJ_W)/BJ_W)))),wx=BJ_W/2,wy=14+16*kl,stark=Math.abs(st.wind)>=2.5;
    ctx.save();ctx.translate(wx,wy);ctx.scale(kl,kl);
    ctx.fillStyle='rgba(10,16,32,0.72)';ctx.beginPath();ctx.roundRect(-74,-15,148,30,15);ctx.fill();
    ctx.fillStyle=st.wind===0?'#dbeafe':stark?'#ffd166':'#93c5fd';ctx.font='800 15px system-ui,sans-serif';ctx.textBaseline='middle';ctx.textAlign='center';
    if(st.wind===0)ctx.fillText('Windstill',0,1);
    else{const s=st.wind>0?1:-1,l=14+Math.abs(st.wind)*8;ctx.fillText('Wind '+bojeWindText(st.wind),-s*26,1);
      ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=3.5;ctx.lineCap='round';const a=s*(40-l/2),e=s*(40+l/2);
      ctx.beginPath();ctx.moveTo(a,0);ctx.lineTo(e,0);ctx.moveTo(e-s*6,-5);ctx.lineTo(e,0);ctx.lineTo(e-s*6,5);ctx.stroke();}
    ctx.restore();

    // 3. Hindernisse: Pfahl (Holz, gelbe Marke) · Kaimauer (Stein) · Brückendeck (Planken) mit Steinpfeiler.
    //    Gezeichnet wird genau das Rechteck, an dem der Ballon abprallt (keine Zierteile, durch die er fliegt).
    for(const h of st.hindernis)this.zeichneHindernis(ctx,h);
    this.zeichneRest(ctx,st,t,dt);
    Saft.zeichne(ctx,dt,BJ_W,BJ_H);
    ctx.restore();
  },
  // Abendrot über der Werft: einmal je Größe gezeichnet (Himmel, Sonne, Hügel, Kräne)
  kulisse(w,h){
    if(this._ku&&this._ku.width===w&&this._ku.height===h)return this._ku;
    const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.setTransform(w/BJ_W,0,0,h/BJ_H,0,0);
    const g=x.createLinearGradient(0,0,0,BJ_WASSER);[[0,'#111a3c'],[.4,'#35275c'],[.72,'#7a3a68'],[.92,'#c25a62'],[1,'#e08a62']].forEach(s=>g.addColorStop(s[0],s[1]));
    x.fillStyle=g;x.fillRect(0,0,BJ_W,BJ_H);
    x.fillStyle='rgba(255,255,255,0.55)';for(let i=0;i<34;i++){const r=(i*7%5)*.22+.5;x.globalAlpha=.7-((i*47)%110)/170;x.beginPath();x.arc((i*97+29)%BJ_W,(i*47+9)%110,r,0,7);x.fill();}x.globalAlpha=1;
    const so=x.createRadialGradient(470,268,8,470,268,150);so.addColorStop(0,'rgba(255,214,140,.75)');so.addColorStop(.25,'rgba(255,170,110,.32)');so.addColorStop(1,'rgba(255,150,110,0)');
    x.fillStyle=so;x.fillRect(300,100,340,190);x.fillStyle='#ffe0a3';x.beginPath();x.arc(470,270,24,0,7);x.fill();
    x.fillStyle='#4b2a55';x.beginPath();x.moveTo(0,BJ_WASSER);x.lineTo(0,252);x.bezierCurveTo(90,232,150,262,240,258);x.bezierCurveTo(330,254,360,268,430,276);x.bezierCurveTo(500,270,560,240,BJ_W,250);x.lineTo(BJ_W,BJ_WASSER);x.fill();
    // Hafenkräne nur als ferne Schattenrisse an den Rändern
    x.strokeStyle='#38204a';x.lineWidth=3;x.lineJoin='round';
    for(const [bx,s] of [[584,-1]]){x.beginPath();x.moveTo(bx-9,266);x.lineTo(bx,212);x.lineTo(bx+9,266);x.moveTo(bx-20*s,218);x.lineTo(bx,204);x.lineTo(bx+46*s,214);x.lineTo(bx-20*s,218);x.moveTo(bx+36*s,214);x.lineTo(bx+36*s,232);x.stroke();}
    x.fillStyle='#38204a';x.fillRect(0,266,150,24);x.fillRect(530,266,110,24);x.fillStyle='rgba(255,214,140,.55)';for(let i=0;i<9;i++)x.fillRect(i<5?10+i*26:542+(i-5)*24,272,5,5);
    this._ku=c;return c;
  },
  // Der Werfer: ein Pinguin mit Schal in der Spielerfarbe. s: Blickrichtung, hupf: 0 … 1 nach einem Treffer
  pinguin(ctx,x,y,s,farbe,hupf,lehnt){
    ctx.save();ctx.translate(x,y-Math.abs(Math.sin(hupf*Math.PI*2))*13);ctx.scale(s,1);ctx.rotate(lehnt||0);
    const k=(f,...e)=>{ctx.fillStyle=f;ctx.beginPath();ctx.ellipse(...e,0,0,7);ctx.fill();};
    k('#f59e0b',-4,-1,5,2.4);k('#f59e0b',5,-1,5,2.4);
    k('#17233f',0,-16,11,16);k('#f8fafc',3,-13,7.5,12);
    k('#17233f',0,-32,9.5,9);k('#f8fafc',4,-31,5.5,6);k('#0b1222',5,-33,1.7,2);
    ctx.fillStyle='#f59e0b';ctx.beginPath();ctx.moveTo(8,-32);ctx.lineTo(16,-29.5);ctx.lineTo(8,-27.5);ctx.fill();
    ctx.fillStyle=farbe;ctx.beginPath();ctx.roundRect(-10,-26,20,5.5,2.7);ctx.fill();ctx.beginPath();ctx.roundRect(-10,-24,5,13,2.5);ctx.fill();
    ctx.strokeStyle='#17233f';ctx.lineWidth=5;ctx.lineCap='round';ctx.beginPath();
    if(hupf>0){ctx.moveTo(-8,-20);ctx.lineTo(-17,-30);ctx.moveTo(8,-20);ctx.lineTo(16,-31);}else{ctx.moveTo(7,-18);ctx.lineTo(14,-14);}
    ctx.stroke();ctx.restore();
  },
  // Vektor, der gerade gezeigt wird: eigener Finger, Tasten, Bot oder live das Ziel eines Mitspielers
  zielVektor(){
    if(this.zieh)return this.ziehVektor();
    if(this.kbZeig&&this.kannWerfen())return this.kbVektor();
    if(this.botVorschau)return {vx:this.botVorschau.vx,vy:this.botVorschau.vy,kraft:Math.min(1,Math.hypot(this.botVorschau.vx,this.botVorschau.vy)/BJ_MAX_V)};
    return this.fremd&&!this.flug&&performance.now()-this.fremd.t<900?this.fremd:null;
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
  ballon(ctx,x,y,farbe){ctx.fillStyle=farbe;ctx.beginPath();ctx.arc(x,y,9.5,0,7);ctx.fill();ctx.strokeStyle='rgba(255,255,255,.55)';ctx.lineWidth=1.2;ctx.stroke();
    ctx.fillStyle='rgba(255,255,255,.75)';ctx.beginPath();ctx.arc(x-3,y-3,2.6,0,7);ctx.fill();},
  zeichneRest(ctx,st,t,dt){
    // 4. Piers / Boote links (Du) & rechts (Bot) · in den Buchten nur der linke Steg, in der Farbe des Werfers
    const n=st.ids.length,naechster=p=>{for(let k=0;k<n;k++){const i=(st.turnIdx+k)%n;if(bojeSteg(i,st)===p)return i;}return p;};
    (st.einSteg?[[24,0]]:[[24,0],[BJ_W-104,1]]).forEach(([px,idx])=>{
      const j=st.ids[st.einSteg?st.turnIdx:naechster(idx)],col=this.farbe(j);
      const aktiv=(st.einSteg||bojeSteg(st.turnIdx,st)===idx)&&!this.over;
      // Holzsteg auf Pfosten, beim Werfer am Zug mit farbigem Rand
      ctx.fillStyle='#2b1a24';ctx.fillRect(px+8,BJ_WASSER-14,6,34);ctx.fillRect(px+66,BJ_WASSER-14,6,34);
      ctx.fillStyle='#8a5a3c';ctx.strokeStyle=aktiv?col:'#5b3a2c';ctx.lineWidth=aktiv?2.5:1.5;
      ctx.beginPath();ctx.roundRect(px,BJ_WASSER-22,80,11,4);ctx.fill();ctx.stroke();
      ctx.strokeStyle='rgba(43,26,36,.5)';ctx.lineWidth=1;ctx.beginPath();for(let i=1;i<5;i++){ctx.moveTo(px+i*16,BJ_WASSER-20);ctx.lineTo(px+i*16,BJ_WASSER-13);}ctx.stroke();
      const s=idx===0?1:-1,sx=idx===0?64:BJ_W-64,sy=BJ_WASSER-30,ziel=aktiv?this.zielVektor():null;
      const sp=this.sprung&&(aktiv||this.over||st.ids.length>1)&&this.sprung.j===j?(performance.now()-this.sprung.t)/700:1;
      this.pinguin(ctx,sx-s*24,BJ_WASSER-22,s,col,sp<1?sp:0,ziel?-0.16*ziel.kraft:0);
      const dt0=aktiv&&this.dranT&&j===myJid?(performance.now()-this.dranT)/1400:1;
      if(dt0<1){ctx.globalAlpha=1-dt0;ctx.strokeStyle=col;ctx.lineWidth=3;ctx.beginPath();ctx.arc(sx,sy,12+dt0*46,0,7);ctx.stroke();ctx.globalAlpha=1;}
      // Schleuder: Der Ballon liegt bereit und wandert beim Ziehen mit
      const da=aktiv&&!this.flug,bx=ziel?sx-ziel.vx*4.2:sx,by=ziel?sy-ziel.vy*4.2:sy;
      ctx.strokeStyle='#5b3a2c';ctx.lineWidth=4;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(sx,BJ_WASSER-22);ctx.lineTo(sx,sy+3);ctx.lineTo(sx-6,sy-5);ctx.moveTo(sx,sy+3);ctx.lineTo(sx+6,sy-5);ctx.stroke();
      if(ziel&&this.zieh&&this.meinZug){const mx=sx-Math.abs(this.meinZug.vx)*4.2*Math.sign(ziel.vx||s),my=sy-this.meinZug.vy*4.2;   // so weit zog ich beim letzten Mal
        ctx.strokeStyle='rgba(255,255,255,.75)';ctx.lineWidth=1.6;ctx.setLineDash([3,3]);ctx.beginPath();ctx.arc(mx,my,9.5,0,7);ctx.stroke();ctx.setLineDash([]);}
      if(ziel){ctx.strokeStyle='#f1f5f9';ctx.lineWidth=2.4;ctx.beginPath();ctx.moveTo(sx-6,sy-5);ctx.lineTo(bx,by);ctx.lineTo(sx+6,sy-5);ctx.stroke();}
      if(da)this.ballon(ctx,bx,by,col);
      if(ziel){                                         // Kraft als Balken mit Zahl, frei über dem Kopf
        const kl=Math.max(1,Math.min(1.75,BJ_W/(this.cvB||BJ_W))),kx=Math.max(36*kl,Math.min(BJ_W-36*kl,sx));
        ctx.fillStyle='rgba(10,16,32,.7)';ctx.beginPath();ctx.roundRect(kx-32*kl,205-22*kl,64*kl,25*kl,7);ctx.fill();
        ctx.font='800 '+Math.round(13*kl)+'px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#f8fafc';ctx.fillText('Kraft '+Math.round(ziel.kraft*100),kx,205-12*kl);
        ctx.fillStyle=ziel.kraft>.96?'#ffd166':col;ctx.fillRect(kx-26*kl,205-3*kl,52*kl*ziel.kraft,3*kl);}
    });

    // 5. Schwimmende Ziel-Bojen (Zahl sitzt frei über der Wasserlinie!). Strömung und Pendel: im Flug an der Lage
    //    zum Flugschritt (dieselbe Funktion wie die Logik), beim Zielen ruhig.
    const kFlug=this.flug?this.flug.idx:0;
    for(const b0 of st.bojen){
      if(b0.weg)continue;
      const b={...b0,x:bojeBX(st,b0,kFlug)};
      const bob=Math.sin(t*2.4+b.phase)*2.6;
      const by=b.baseY-8+bob;
      const c=b.gold?'#ffcf4d':'#2fd08f';
      ctx.save();ctx.translate(b.x,by);ctx.rotate(Math.sin(t*1.7+b.phase)*.07);ctx.translate(-b.x,-by);
      ctx.strokeStyle='#e2e8f0';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(b.x,by-b.r);ctx.lineTo(b.x,by-b.r-9);ctx.stroke();
      ctx.fillStyle=b.gold?'#fff3c4':'#bbf7d0';ctx.beginPath();ctx.moveTo(b.x,by-b.r-10);ctx.lineTo(b.x+(st.wind<0?-9:9),by-b.r-7);ctx.lineTo(b.x,by-b.r-4);ctx.fill();   // Fähnchen steht im Wind
      ctx.fillStyle=c;ctx.globalAlpha=.22;ctx.beginPath();ctx.arc(b.x,by,b.r+(b.gold?7:4),0,7);ctx.fill();ctx.globalAlpha=1;
      ctx.beginPath();ctx.arc(b.x,by,b.r,0,7);ctx.fill();ctx.strokeStyle='rgba(9,19,28,.55)';ctx.lineWidth=1.5;ctx.stroke();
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
      ctx.restore();
    }

    // Getroffene Boje: taucht mit einem Ring weg, statt einfach zu fehlen
    for(let i=this.weg.length-1;i>=0;i--){const w=this.weg[i];w.l-=.045*dt;if(w.l<=0){this.weg.splice(i,1);continue;}
      ctx.globalAlpha=w.l;ctx.fillStyle=w.gold?'#ffcf4d':'#2fd08f';ctx.beginPath();ctx.arc(w.x,w.y+(1-w.l)*26,w.r*(.6+.4*w.l),0,7);ctx.fill();
      ctx.strokeStyle='#fff';ctx.lineWidth=3*w.l;ctx.beginPath();ctx.arc(w.x,w.y,w.r+(1-w.l)*34,0,7);ctx.stroke();ctx.globalAlpha=1;}
    // 6. Hafen-Wasser (animierte Wellen)
    if(!this.wat||this.watC!==ctx){this.watC=ctx;const g=ctx.createLinearGradient(0,BJ_WASSER,0,BJ_H);g.addColorStop(0,'rgba(58,62,120,0.9)');g.addColorStop(1,'rgba(12,20,48,0.99)');this.wat=g;}
    ctx.fillStyle=this.wat;ctx.fillRect(0,BJ_WASSER,BJ_W,BJ_H-BJ_WASSER);
    if(!bojeLevel(st.lv).nebel){ctx.fillStyle='rgba(255,196,130,.3)';for(let i=0;i<6;i++){const b=44-i*5+Math.sin(t*1.6+i)*7;ctx.fillRect(470-b/2,BJ_WASSER+7+i*10,b,2);}}   // Sonne auf dem Wasser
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
    const zeigV=this.zielVektor();
    if(this.zieh&&zeigV&&this.kannWerfen())this.zeigeZielen(zeigV);
    if(zeigV){
      const sp=bojeStartPos(st.turnIdx,st);
      const col='#f8fafc';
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
    }

    // 7b. S11 (Codex P2): die letzte Flugbahn des Werfers, der dran ist, als blasse Punktlinie zum Nachjustieren
    const geist=!this.flug&&!this.over&&this.st&&this.bahnen&&this.bahnen[this.st.ids[this.st.turnIdx]];
    if(geist&&geist.pfad.length>1){
      ctx.save();ctx.globalAlpha=0.5;ctx.strokeStyle=geist.farbe;ctx.lineWidth=2;ctx.setLineDash([2,7]);ctx.lineCap='round';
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
      this.ballon(ctx,0,0,f.farbe);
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
      const w=this.wellen[i];w.r+=1.4*dt;w.l-=0.035*dt;
      if(w.l<=0){this.wellen.splice(i,1);continue;}
      ctx.strokeStyle=`rgba(125,211,252,${w.l})`;ctx.lineWidth=2;
      ctx.beginPath();ctx.ellipse(w.x,w.y,w.r,w.r*0.32,0,0,7);ctx.stroke();
    }
    for(let i=this.floaters.length-1;i>=0;i--){
      const fl=this.floaters[i];fl.y-=0.7*dt;fl.l-=0.018*dt;
      if(fl.l<=0){this.floaters.splice(i,1);continue;}
      ctx.globalAlpha=Math.min(1,fl.l*2);ctx.fillStyle=fl.col;ctx.font='900 24px system-ui,sans-serif';ctx.textAlign='center';ctx.lineWidth=5;ctx.lineJoin='round';ctx.strokeStyle='rgba(8,12,28,.75)';ctx.strokeText(fl.txt,fl.x,fl.y);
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
