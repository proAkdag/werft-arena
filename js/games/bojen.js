/* ═ bojen.js · Teil 2 von 2 aus bojen.js (Z109): Spielobjekt gBojen: Canvas, Eingabe, Animation, Bot
   Nur verschoben, nicht geändert; Reihenfolge in build.py JS_ORDER. */
/* ── SPIEL-CONTROLLER (Canvas + Touch + Maus + Tastatur + Animation) ── */
const BJ_ZUG_S=30,BJ_ZUG_KURZ=10;                       // Zugzeit im Raum; wer sie einmal verstreichen ließ, hat danach nur die kurze, bis er selbst wirft
// Reihenfolge der Levelwahl: freies Spiel, die Modi mit allen zugleich, dann die Buchten. Nach außen (L.lv) reist die Nummer in
// BJ_LEVEL, die auch ältere Geräte kennen, nicht der Platz in dieser Liste.
const BJ_WAHL=[BJ_LEVEL[0],...BJ_LEVEL.filter(L=>L.zugleich),...BJ_LEVEL.slice(1).filter(L=>!L.zugleich)];
// Geräte von vor der Speicherung nach Kennung haben ihre Sterne unter der alten Platznummer: Sie bleiben bei ihrer Bucht
BJ_LEVEL.forEach((L,i)=>{L.altIndex=L.zugleich?-1:i;});
const bojeWindText=w=>String(Math.abs(w)).replace('.',',');
const gBojen={
  buehne:'feld',title:'🎈 Bojen-Wurf',
  level:BJ_WAHL,                                        // Vertrag kampagne.js: Levelwahl vor dem Start
  // Freies Spiel, die Modi und die erste Bucht sind immer offen, danach je ein Stern im Level davor
  levelFrei(i,sterneVon){return i<=BJ_WAHL.length-BJ_LEVEL.filter(L=>!L.frei&&!L.zugleich).length||sterneVon(i-1)>=1;},
  // Vertrag kampagne.js: in den Buchten wirft man im Solo allein (Z21), also kein Bot-Chip
  ohneBot(i){const L=BJ_WAHL[i|0]||BJ_WAHL[0];return !L.frei&&!L.zugleich;},
  alleinLevel(i){const L=BJ_WAHL[i|0]||BJ_WAHL[0];return !L.frei&&(!L.zugleich||!!L.hafen);},   // Hafen geht auch ganz allein
  // Für soloWatch (Bestellung an den Orchestrator): Bot-Liga nur im freien Spiel; null = (noch) nichts zu buchen
  ligaSieg(){const st=this.st;if(!this.over||!st||!st.win||st.hafen||st.bucht||st.win==='D')return null;return st.win===myJid;},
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
      const lv=Math.max(0,BJ_LEVEL.indexOf(BJ_WAHL[typeof levelWahl==='function'?levelWahl()|0:0]));
      if(bojeLevel(lv).zugleich)this.zugleichStart(this.gen,seed,lv);else{
      // Solo in einer Bucht: allein mit Ballon-Vorrat, ohne Bot (Zero Z21); der Bot kommt nie an die Reihe
      let ids=orderIds();if(soloMode&&!bojeLevel(lv).frei)ids=ids.filter(j=>j!=='bot');
      this.L={id:'bojen',gen:this.gen,seed,lv,ids,wuerfe:[],z:BJ_ZUG_S};
      this.logik=bojeNeu(this.L.ids,seed,lv);
      publishG({...this.L,wuerfe:[]});}
    }else publishG({id:'bojen',gen:0,wurf:null,uhr:1,zg:1});   // uhr: zeigt die Zugzeit an · zg: kann die Modi, in denen alle zugleich werfen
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
    this.st=bojeLevel(L.lv).zugleich?this.neuerStand(L):bojeNeu(L.ids,L.seed,L.lv|0);this.angewandt=0;this.flugZ=null;this.gespannt=null;this.plus={};this.marken={};this.gefuehl={};this.neuT=performance.now();this.gesendet=-1;this.over=false;
    this.zieh=null;this.flug=null;this.botVorschau=null;this.floaters=[];this.wellen=[];this.bahnen={};this.weg=[];this.prallMarken=[];
    this.tropfen=[];this.saeulen=[];this.wackel={};this.stufe=0;this.band=null;this.pech=null;this.sprung=null;   // nur Darstellung
    this.t0=performance.now();this.lastTs=this.t0;Saft.reset();this.updateHud();
  },
  // Name und Farbe, wie sie beim ersten Sehen waren: Wer geht, behält beides, und die Farben der anderen rücken nicht nach
  person(j){let p=this.leute[j];const da=roster.some(x=>x[0]===j);
    if(!p||!p.da&&da)p=this.leute[j]={name:da?nameOf(j):'Jemand',farbe:da?colorOf(j):'#94a3b8',da};return p;},
  name(j){return j===myJid?myName:this.person(j).name;},
  farbe(j){return this.person(j).farbe;},
  takt(){
    if(isHost&&this.L&&this.L.runden&&!this.L.ids)this.zugleichTor();
    const L=this.leiter();if(!L||!L.ids){if(L&&L.alt&&!isHost)$('bj-info').textContent=bzUnd(L.alt)+(L.alt.length>1?' müssen':' muss')+' die Arena erst neu laden.';return;}
    if(!isHost&&L.gen+'|'+L.seed===this.altGen&&performance.now()<this.altBis)return;
    if(!this.st||this.stGen!==L.gen){this.stGen=L.gen;this.stSeed=L.seed;this.altGen=-1;this.starteAnzeige(L);}
    L.ids.forEach(j=>this.person(j));
    if(this.st.zugleich){this.taktZ();return;}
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
    if(!this.kannWerfen())return;if(this.st.zugleich){this.wirfZ(vx,vy);return;}
    const n=this.wuerfe().length;if(this.gesendet===n)return;this.gesendet=n;this.meinZug={vx,vy};this.kbZeig=false;this.traeumt[myJid]=false;
    if(isHost)this.annehmen(myJid,vx,vy);
    else publishG({id:'bojen',gen:this.leiter().gen,wurf:{n,vx,vy},uhr:1,zg:1});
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
      Klang.fein('gummi',{vol:.3,hoehe:.72,pan:this.pan(p.x),sonst:()=>Klang.tipp()});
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

  kannWerfen(){if(this.st&&this.st.zugleich)return this.kannZ();return !this.over&&!this.flug&&!this.botVorschau&&this.st&&this.angewandt===this.wuerfe().length&&this.st.ids[this.st.turnIdx]===myJid;},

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
    // Der Gummi schnellt vor: je mehr Kraft, desto lauter und höher. Der Steg federt, unter ihm läuft eine Welle weg.
    const kr=Math.min(1,Math.hypot(vx,vy)/BJ_MAX_V),sp0=bojeStartPos(turnIdx,this.st);
    this.band={t:performance.now(),k:kr,vx,vy,j:wer};this.stufe=0;
    Klang.fein('schnalz',{vol:.35+.65*kr,hoehe:.82+.36*kr,pan:this.pan(sp0.x),sonst:()=>Klang.wurf()});
    Saft.anstoss('bjSteg'+bojeSteg(turnIdx,this.st),4*kr);this.wellen.push({x:sp0.x,y:BJ_WASSER+4,r:10,l:.7});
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
      if(kopieBoje)this.weg.push({x:erg.ort.x,y:erg.ort.y,r:kopieBoje.r,gold:kopieBoje.gold,l:1});
      this.trefferBild(f,erg);
    }else this.danebenBild(f,erg,W0.auto);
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

  // Boje getroffen: Bild, Ton, Punkte. hoch: rückt die Zahl nach oben, wenn mehrere dieselbe Boje treffen
  trefferBild(f,erg,hoch,wort){
    const o=erg.ort,gut=erg.gold||erg.trick||erg.elf;if(!this.st.zugleich||f.wer===this.st.ids[this.st.turnIdx])this.sprung={j:f.wer,t:performance.now()};
    Klang.fein(erg.gold?'gold':'treffer',{vol:erg.gold?1:.85,hoehe:erg.trick&&!erg.gold?1.12:1,streu:.015,pan:this.pan(o.x),sonst:()=>Klang.boje()});
    Klang.fein('jubel',{vol:.6,start:erg.gold?.42:.3,pan:this.pan(bojeStartPos(f.turnIdx||0,this.st).x)});
    // Der Ballon platzt: Fetzen in seiner Farbe, das Wasser darin spritzt nach oben, bei Gold fliegen Sterne mit
    this.spritz(o.x,o.y,gut?26:18,4.6,Math.PI*1.25);Saft.splitter(o.x,o.y,[f.farbe,f.farbe,'#ffffff'],9,{tempo:4,leben:34,g:.2,gross:5});
    if(gut)Saft.funken(o.x,o.y,erg.trick?'#c4b5fd':'#ffd166',16,4,34);
    Saft.ring(o.x,o.y,erg.gold?'#ffd166':'#ffffff',gut?58:40,20,4);Saft.stoss(Math.sign(f.vx)*(gut?4:2.5),gut?4:2.5);
    this.wellen.push({x:o.x,y:BJ_WASSER+4,r:12,l:1},{x:o.x,y:BJ_WASSER+4,r:2,l:1});this.woge(o.x,gut?1:.7);
    const txt=wort?wort:erg.elf?'Treffer!':'+'+erg.pkt+(erg.trick?' Trickwurf!':(erg.gold?' ★':''));
    this.floaters.push({x:erg.ort.x,y:erg.ort.y-12-(hoch||0),txt,col:this.st.zugleich?f.farbe:erg.trick?'#c4b5fd':(erg.gold?'#ffd166':f.farbe),l:1});
    BotFig.punkt(f.wer);
  },
  danebenBild(f,erg,auto){
    const wx=erg.wasser.x,p=f.erg.pfad[f.erg.pfad.length-1],k=Math.min(1,Math.hypot(p[2],p[3])/13);
    Klang.fein('platsch',{vol:auto?.35:.45+.5*k,hoehe:1.12-.2*k,pan:this.pan(wx),sonst:()=>Klang.platsch()});
    this.wellen.push({x:wx,y:BJ_WASSER+3,r:6,l:1},{x:wx,y:BJ_WASSER+3,r:-8,l:1.1},{x:wx,y:BJ_WASSER+3,r:-24,l:1.2});
    this.saeulen.push({x:wx,k:.45+.55*k,l:1});this.spritz(wx,BJ_WASSER,auto?6:10+Math.round(k*12),2.6+2.6*k,1.5);this.woge(wx,.5+.5*k);
    if(!auto&&(!this.st.zugleich||f.wer===this.st.ids[this.st.turnIdx]))this.pech={j:f.wer,t:performance.now()};
    BotFig.pech(f.wer);
  },
  updateHud(){
    if(!this.st)return;if(this.st.zugleich){this.hudZ();return;}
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

  // ── Darstellung (Runde 2, 22.12.2026) ──
  pan(x){return (x/BJ_W-.5)*1.3;},                      // links auf dem Schirm klingt links
  // Tropfen: fliegen im Bogen und verschwinden im Wasser
  spritz(x,y,n,tempo,breit){
    for(let i=0,m=SAFT_RUHIG?n/2:n;i<m;i++){const w=-Math.PI/2+(Math.random()-.5)*breit,v=tempo*(.35+Math.random()*.75);this.tropfen.push({x:x+(Math.random()-.5)*8,y:y-2,vx:Math.cos(w)*v,vy:Math.sin(w)*v,r:1+Math.random()*1.6,l:1});}
    if(this.tropfen.length>70)this.tropfen.splice(0,this.tropfen.length-70);
  },
  // Eine Welle läuft vom Aufschlag weg und hebt die Bojen, erst die nahen, dann die fernen (nur Bild, die Regel kennt sie nicht)
  woge(x,k){if(SAFT_RUHIG)return;const t=performance.now();for(const b of this.st.bojen)if(!b.weg){const d=Math.abs(b.x-x);this.wackel[b.id]={t:t+d*4,k:k*Math.max(.15,1-d/330)};}},
  gewackelt(id){const w=this.wackel[id];if(!w)return 0;const q=(performance.now()-w.t)/1500;if(q<0)return 0;if(q>=1){delete this.wackel[id];return 0;}return w.k*(1-q)*(1-q)*Math.sin(q*19);},
  // Weicher Lichtfleck, je Farbe einmal gezeichnet (statt shadowBlur)
  fleck(ctx,farbe,px,py,rx,ry,a){
    if(a<=0)return;
    const b=this.vorrat('fleck'+farbe+rx+'|'+ry,-rx,-ry,2*rx,2*ry,k=>{k.scale(rx/32,ry/32);const g=k.createRadialGradient(0,0,0,0,0,32);g.addColorStop(0,farbe);g.addColorStop(1,'rgba(0,0,0,0)');k.fillStyle=g;k.fillRect(-32,-32,64,64);});
    ctx.globalAlpha=Math.min(1,a);this.stempel(ctx,b,px,py);ctx.globalAlpha=1;
  },
  // Was sich nicht ändert, wird einmal gemalt und dann nur noch aufgestempelt: Verläufe, Schrift und viele kleine Formen kosten sonst jedes Bild.
  // Das Bild deckt x0 … x0+w, y0 … y0+h ab
  vorrat(name,x0,y0,w,h,malen){
    const L=this._st||(this._st={});let b=L[name];
    if(!b){const m=this.punkt||1,n=this.punktH||m,c=document.createElement('canvas');c.width=Math.ceil(w*m);c.height=Math.ceil(h*n);const q=c.getContext('2d');q.scale(m,n);q.translate(-x0,-y0);malen(q);b=L[name]={c,x0,y0,w:c.width/m,h:c.height/n};}
    return b;
  },
  // Auf ganze Gerätepunkte gesetzt wird das Bild nur kopiert. Schief, gedreht oder gedehnt (genau) kostet es das Fünffache, mehr als kleine Formen neu zu malen
  stempel(ctx,b,x,y,genau){const p=this.punkt||1,n=this.punktH||p,X=x+b.x0,Y=y+b.y0;ctx.drawImage(b.c,genau?X:Math.round(X*p)/p,genau?Y:Math.round(Y*n)/n,b.w,b.h);},
  zeichne(ts){
    const cv=$('bj-cv');if(!cv||!this.st)return;
    const ctx=buehneScharf(cv,BJ_W,BJ_H),st=this.st,t=(ts-this.t0)/1000;
    const dt=Math.min(2.5,Math.max(0.2,(ts-(this.lastTs||ts))/16.67));
    this.lastTs=ts;this.cvB=cv.clientWidth||BJ_W;
    const pk=cv.width/BJ_W,ph=cv.height/BJ_H;if(this.punkt!==pk||this.punktH!==ph){this.punkt=pk;this.punktH=ph;this._st={};}   // Höhe und Breite sind um Bruchteile verschieden skaliert · Bilder in Gerätepunkten
    ctx.save();
    Saft.ruckAnwenden(ctx);

    const ku=this.kulisse(cv.width,cv.height),km=(ku.width-cv.width)/2,L=ctx.getTransform();ctx.save();ctx.setTransform(1,0,0,1,Math.round(L.e),Math.round(L.f));ctx.drawImage(ku,-km,-km);ctx.restore();   // 16 Punkte über den Rand, damit ein Stoß nichts freilegt
    // Lampe auf dem Kran blinkt ruhig, drei Möwen ziehen vorbei (nicht auf Geräten, die sparen müssen)
    if(!Saft.sparsam){
    const bl=Math.max(0,Math.sin(t*1.7));this.fleck(ctx,'#ff6b5e',584,203,9,9,bl*.9);
    ctx.strokeStyle='rgba(24,16,44,.6)';ctx.lineWidth=1.8;ctx.lineCap='round';ctx.beginPath();
    for(let i=0;i<3;i++){const x=((t*(9+i*2)+i*70+120)%760)-60,y=150+i*13+Math.sin(t*.7+i)*5,f=SAFT_RUHIG?2:Math.sin(t*6+i*1.9)*3.2;ctx.moveTo(x-6.5,y-2-f);ctx.quadraticCurveTo(x-2.5,y-3,x,y);ctx.quadraticCurveTo(x+2.5,y-3,x+6.5,y-2-f);}
    ctx.stroke();}
    // Wolken ziehen mit dem Wind: Richtung und Stärke sieht man am ganzen Himmel
    this.wolkeX=(this.wolkeX||0)+st.wind*0.32*dt;
    for(let i=0;i<5;i++){const gr=1+(i%3)*0.35,x=(((i*171+60+this.wolkeX*(0.7+gr*0.4))%820)+820)%820-90,y=66+(i*53)%96;this.stempel(ctx,this.vorrat('wolke'+i%3,-47*gr,-20*gr,94*gr,30*gr,q=>this.wolke(q,gr)),x,y);}
    if(Math.abs(st.wind)>=0.5){                          // Windfäden: lang und geschwungen, je stärker der Wind
      ctx.strokeStyle='rgba(219,234,254,0.32)';ctx.lineWidth=1.5;this.boeX=(this.boeX||0)+st.wind*1.1*dt;
      const len=(14+Math.abs(st.wind)*12)*Math.sign(st.wind);
      for(let i=0;i<8;i++){const x=(((i*117+this.boeX*(1+i%3*.25))%700)+700)%700-30,y=74+i*24,b=Math.sin(t*2+i)*4;ctx.beginPath();ctx.moveTo(x,y);ctx.bezierCurveTo(x+len*.35,y-b,x+len*.65,y+b,x+len,y);ctx.stroke();}   // einzeln gezogen: ein Pfad über den ganzen Himmel kostet mehr
    }
    // Wind als Zahl und Pfeil, der mit der Stärke wächst. Auf kleinen Schirmen wächst das Schild mit, damit man es lesen kann.
    const kl=Math.max(1,Math.min(1.75,15/(15*((cv.clientWidth||BJ_W)/BJ_W)))),wx=BJ_W/2,wy=14+16*kl,stark=Math.abs(st.wind)>=2.5;
    if(this.windAlt!==st.wind){if(this.windAlt!=null)Saft.anstoss('bjWind',.22);this.windAlt=st.wind;}   // neuer Wind: Das Schild meldet sich
    const ws=Math.abs(Saft.feder('bjWind',480));
    ctx.save();ctx.translate(wx,wy);ctx.scale(kl*(1+ws),kl*(1+ws));
    ctx.fillStyle='rgba(10,16,32,0.72)';ctx.beginPath();ctx.roundRect(-74,-15,148,30,15);ctx.fill();
    ctx.fillStyle=st.wind===0?'#dbeafe':stark?'#ffd166':'#93c5fd';ctx.font='800 15px system-ui,sans-serif';ctx.textBaseline='middle';ctx.textAlign='center';
    if(st.wind===0)ctx.fillText('Windstill',0,1);
    else{const s=st.wind>0?1:-1,l=14+Math.abs(st.wind)*8,z=SAFT_RUHIG?0:Math.sin(t*5)*1.6*s;ctx.fillText('Wind '+bojeWindText(st.wind),-s*26,1);
      ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=3.5;ctx.lineCap='round';const a=s*(40-l/2)+z,e=s*(40+l/2)+z;
      ctx.beginPath();ctx.moveTo(a,0);ctx.lineTo(e,0);ctx.moveTo(e-s*6,-5);ctx.lineTo(e,0);ctx.lineTo(e-s*6,5);ctx.stroke();}
    ctx.restore();

    // 3. Hindernisse: Pfahl (Holz, gelbe Marke) · Kaimauer (Stein) · Brückendeck (Planken) mit Steinpfeiler.
    //    Gezeichnet wird genau das Rechteck, an dem der Ballon abprallt (keine Zierteile, durch die er fliegt).
    for(const h of st.hindernis)this.zeichneHindernis(ctx,h);
    this.zeichneRest(ctx,st,t,dt);
    Saft.zeichne(ctx,dt,BJ_W,BJ_H);
    ctx.restore();
  },
  // Eine Wolke mit hellem Bauch: Die Sonne steht tief und leuchtet sie von unten an
  wolke(x,gr){
    x.scale(gr,gr);
    const g=x.createLinearGradient(0,-18,0,11);g.addColorStop(0,'rgba(120,96,150,.34)');g.addColorStop(.6,'rgba(214,140,160,.34)');g.addColorStop(1,'rgba(255,190,160,.5)');x.fillStyle=g;
    x.beginPath();for(const [cx,cy,a,b] of [[0,0,46,9],[-14,-6,20,9],[15,-8,25,11],[-30,-1,14,7]]){x.moveTo(cx+a,cy);x.ellipse(cx,cy,a,b,0,0,Math.PI*2);}x.fill();
  },
  // Abendrot über der Werft: einmal je Größe gezeichnet (Himmel, Sonne, Berge im Dunst, Kräne, Kaimauer mit Lichtern)
  kulisse(w,h){
    if(this._ku&&this._kuK===w+'|'+h)return this._ku;this._kuK=w+'|'+h;
    const c=document.createElement('canvas'),k=w/BJ_W,m=Math.round(16*k);c.width=w+2*m;c.height=h+2*m;   // Punkt auf Punkt, sonst rechnet das iPad jedes Bild neu um
    const x=c.getContext('2d',{alpha:false});x.setTransform(k,0,0,k,m,m);
    const g=x.createLinearGradient(0,0,0,BJ_WASSER);[[0,'#101a40'],[.35,'#3a2a66'],[.66,'#83406f'],[.88,'#cf6a62'],[1,'#f0a066']].forEach(s=>g.addColorStop(s[0],s[1]));
    x.fillStyle=g;x.fillRect(-16,-16,BJ_W+32,BJ_H+32);
    x.fillStyle='#fff';for(let i=0;i<34;i++){const r=(i*7%5)*.22+.5;x.globalAlpha=.4-((i*47)%110)/300;x.beginPath();x.arc((i*97+29)%BJ_W,(i*47+9)%110,r,0,7);x.fill();}x.globalAlpha=1;
    const so=x.createRadialGradient(470,236,8,470,236,210);so.addColorStop(0,'rgba(255,222,150,.85)');so.addColorStop(.2,'rgba(255,184,116,.42)');so.addColorStop(1,'rgba(255,150,110,0)');
    x.fillStyle=so;x.fillRect(250,20,406,270);const sg=x.createLinearGradient(0,214,0,258);sg.addColorStop(0,'#fff1c4');sg.addColorStop(1,'#ffb868');x.fillStyle=sg;x.beginPath();x.arc(470,237,23,0,7);x.fill();
    // Drei Bergketten: je weiter weg, desto heller im Dunst
    const berg=(f,y0,...p)=>{const v=x.createLinearGradient(0,y0-40,0,BJ_WASSER);v.addColorStop(0,f[0]);v.addColorStop(1,f[1]);x.fillStyle=v;x.beginPath();x.moveTo(-16,BJ_WASSER);x.lineTo(-16,y0);for(let i=0;i<p.length;i+=6)x.bezierCurveTo(...p.slice(i,i+6));x.lineTo(BJ_W+16,BJ_WASSER);x.fill();};
    berg(['#8a4a74','#d0776a'],236,60,212,110,232,170,238,230,214,300,222,360,252,430,268,520,214,656,228);
    berg(['#5f3565','#96505f'],250,90,232,150,262,240,256,330,250,360,268,430,274,500,270,560,240,656,248);
    berg(['#3d2350','#55304f'],268,110,254,190,276,300,272,390,268,450,284,520,276,570,266,610,262,656,262);
    x.strokeStyle='#2d1b40';x.lineWidth=3;x.lineJoin='round';                       // Hafenkran
    x.beginPath();x.moveTo(575,266);x.lineTo(584,212);x.lineTo(593,266);x.moveTo(579,240);x.lineTo(590,252);x.moveTo(604,218);x.lineTo(584,204);x.lineTo(538,214);x.lineTo(604,218);x.moveTo(548,214);x.lineTo(548,232);x.stroke();
    const ka=x.createLinearGradient(0,266,0,290);ka.addColorStop(0,'#3a2347');ka.addColorStop(1,'#20142f');x.fillStyle=ka;x.fillRect(-16,266,176,26);x.fillRect(520,266,136,26);
    x.fillRect(20,254,34,14);x.fillRect(74,258,24,10);x.fillRect(606,252,30,16);x.fillStyle='rgba(255,224,160,.35)';x.fillRect(-16,266,176,1);x.fillRect(520,266,136,1);
    for(let i=0;i<9;i++){const lx=i<5?10+i*30:534+(i-5)*28,l=x.createRadialGradient(lx+2,274,0,lx+2,274,9);l.addColorStop(0,'rgba(255,214,140,.6)');l.addColorStop(1,'rgba(255,214,140,0)');x.fillStyle=l;x.fillRect(lx-8,264,20,20);x.fillStyle='#ffe2a0';x.fillRect(lx,272,4,4);}
    const du=x.createLinearGradient(0,262,0,BJ_WASSER);du.addColorStop(0,'rgba(255,190,150,0)');du.addColorStop(1,'rgba(255,190,150,.24)');x.fillStyle=du;x.fillRect(-16,262,BJ_W+32,BJ_WASSER-262);   // Dunst über dem Wasser
    x.fillStyle=this.wasserFarbe(x);for(let i=0;i<3;i++)x.fillRect(-16,BJ_WASSER+4,BJ_W+32,BJ_H);   // dreimal: ganz deckend, sonst sieht man die Kante des Streifens davor
    this._ku=c;return c;
  },
  wasserStufen(){
    const L=this._st||(this._st={});if(L.stufen)return L.stufen;
    const p=this.punktH||1,rund=y=>Math.round(y*p)/p,q0=.3*(BJ_H-BJ_WASSER);   // dieselben Farben wie wasserFarbe bis zur zweiten Marke
    return L.stufen=Array.from({length:9},(_,i)=>{const o=BJ_WASSER+3+i*19/9,y=rund(o),q=Math.min(1,(o+1-BJ_WASSER)/q0);
      return ['rgba('+Math.round(122-64*q)+','+Math.round(82-26*q)+','+Math.round(124-8*q)+','+(.9+.05*q).toFixed(3)+')',y,rund(o+19/9)-y];});
  },
  wasserFarbe(x){const g=x.createLinearGradient(0,BJ_WASSER,0,BJ_H);g.addColorStop(0,'rgba(122,82,124,0.9)');g.addColorStop(.3,'rgba(58,56,116,0.95)');g.addColorStop(1,'rgba(12,20,48,0.99)');return g;},
  /* Der Werfer: ein Pinguin mit Schal in der Spielerfarbe. s: Blickrichtung. o: hupf 0 … 1 (Freude), lehnt (Winkel), zieht 0 … 1,
     wirft 0 … 1 (Schwung nach dem Loslassen), pech 0 … 1 (Flügel an den Kopf), auge [x, y] dorthin, wo etwas los ist */
  pinguin(ctx,x,y,s,farbe,o){
    const h=o.hupf||0,hoch=Math.abs(Math.sin(h*Math.PI*2)),pe=o.pech?Math.sin(Math.min(1,o.pech*5)*Math.PI/2)*Math.min(1,(1-o.pech)*5):0,w=o.wirft||0;
    ctx.fillStyle='rgba(20,8,20,'+(.35-hoch*.2)+')';ctx.beginPath();ctx.ellipse(x,y,12-hoch*4,2.6,0,0,7);ctx.fill();
    ctx.save();ctx.translate(x,y-hoch*14);ctx.scale(s,1);ctx.rotate((o.lehnt||0)+w*.34+pe*.1);
    const at=o.ruhig?0:Math.sin((o.t||0)*2.2+x)*.012,st=h>0?(hoch<.25?-.1:.07):w*.06-(o.zieht||0)*.05;ctx.scale(1-st,1+st+at);   // atmet, staucht sich beim Absprung
    const k=(f,...e)=>{ctx.fillStyle=f;ctx.beginPath();ctx.ellipse(...e,0,0,7);ctx.fill();};
    k('#f59e0b',-4,-1,5,2.4);k('#f59e0b',5,-1,5,2.4);
    k('#17233f',0,-16,11,16);k('#e6ecf6',3.4,-13,7.5,12);k('#ffffff',4,-14,6,10);
    ctx.save();ctx.translate(0,-26);ctx.rotate(pe*.22-(o.auge?Math.max(-.3,Math.min(.35,Math.atan2(-(o.auge[1]-y+30),Math.abs(o.auge[0]-x)+20)))*.5:0));ctx.translate(0,26);
    k('#17233f',0,-32,9.5,9);k('#ffffff',4,-31,5.5,6);
    const zu=!o.ruhig&&((o.t||0)*.31+x*.013)%1<.03,ax=5+(o.auge?.9:0),ay=-33+(o.auge?Math.max(-1.6,Math.min(1.4,(o.auge[1]-y+30)/70)):0)+pe*1.6;   // blinzelt ab und zu
    if(zu||pe>.3||h>0){ctx.strokeStyle='#0b1222';ctx.lineWidth=1.4;ctx.beginPath();if(h>0)ctx.arc(ax,-32,2.1,Math.PI,0);else{ctx.moveTo(ax-2,-32.6);ctx.lineTo(ax+2,-32.6);}ctx.stroke();}
    else{k('#0b1222',ax,ay,1.8,2.1);k('#ffffff',ax+.6,ay-.8,.6,.6);}
    ctx.fillStyle='#f59e0b';ctx.beginPath();ctx.moveTo(8,-32);ctx.lineTo(16,-29.5);ctx.lineTo(8,-27.5);ctx.fill();if(h>0){ctx.fillStyle='#d97706';ctx.beginPath();ctx.moveTo(8,-28);ctx.lineTo(14,-25.4);ctx.lineTo(8,-25.6);ctx.fill();}
    ctx.restore();
    ctx.strokeStyle='rgba(255,186,130,.55)';ctx.lineWidth=1.4;ctx.beginPath();if(s>0)ctx.arc(0,-16,11.2,-.75,.7);else ctx.arc(0,-16,11.2,Math.PI-.7,Math.PI+.75);ctx.stroke();   // Abendlicht an der Kante
    const fl=o.ruhig?0:Math.sin((o.t||0)*5)*(o.wind||0)*.9-(w*7);
    ctx.fillStyle=farbe;ctx.beginPath();ctx.roundRect(-10,-26,20,5.5,2.7);ctx.fill();ctx.beginPath();ctx.moveTo(-9,-25);ctx.quadraticCurveTo(-12+fl*.5,-18,-11+fl,-11);ctx.lineTo(-6+fl,-11);ctx.quadraticCurveTo(-6+fl*.4,-18,-4,-24);ctx.fill();
    ctx.strokeStyle='#17233f';ctx.lineWidth=5;ctx.lineCap='round';ctx.beginPath();
    if(h>0){const f=Math.sin(h*Math.PI*8)*3;ctx.moveTo(-8,-20);ctx.lineTo(-17,-30+f);ctx.moveTo(8,-20);ctx.lineTo(16,-31-f);}
    else if(pe>0){ctx.moveTo(-8,-20);ctx.lineTo(-8-4*pe,-20-12*pe);ctx.moveTo(8,-20);ctx.lineTo(9+2*pe,-20-14*pe);}
    else if(w>0){ctx.moveTo(7,-19);ctx.lineTo(8+9*w,-20-7*w);ctx.moveTo(-8,-19);ctx.lineTo(-10-5*w,-14);}
    else{const z=o.zieht||0;ctx.moveTo(7,-18);ctx.lineTo(14-8*z,-14+3*z);}
    ctx.stroke();ctx.restore();
  },
  // Vektor, der gerade gezeigt wird: eigener Finger, Tasten, Bot oder live das Ziel eines Mitspielers
  zielVektor(){
    if(this.zieh)return this.ziehVektor();
    if(this.gespannt&&!this.flugZ)return this.gespannt;
    if(this.kbZeig&&this.kannWerfen())return this.kbVektor();
    if(this.botVorschau)return {vx:this.botVorschau.vx,vy:this.botVorschau.vy,kraft:Math.min(1,Math.hypot(this.botVorschau.vx,this.botVorschau.vy)/BJ_MAX_V)};
    return this.fremd&&!this.flug&&performance.now()-this.fremd.t<900?this.fremd:null;
  },
  zeichneHindernis(ctx,h){
      const pr=this.prallH&&this.prallH.x===h.x&&this.prallH.y===h.y?Saft.feder('bjPrall',360):0;   // wackelt kurz, wenn ihn ein Ballon trifft
      const b=this.vorrat(['hin',h.x,h.y,h.w,h.h,h.deck?'d':h.mauer||h.pfeiler?'m':'p'].join('|'),h.x-6,h.y-6,h.w+12,Math.max(h.h,BJ_WASSER+4-h.y)+12,q=>this.hindernisBild(q,h));
      this.stempel(ctx,b,pr?pr*this.prallH.s:0,pr&&h.deck?Math.abs(pr)*.6:0,!!pr);
  },
  hindernisBild(ctx,h){
      const licht=(a,b,c)=>{const g=ctx.createLinearGradient(h.x,0,h.x+h.w,0);g.addColorStop(0,a);g.addColorStop(.7,b);g.addColorStop(1,c);return g;};
      if(h.deck){
        const g=ctx.createLinearGradient(0,h.y,0,h.y+h.h);g.addColorStop(0,'#a5754c');g.addColorStop(.35,'#7a5338');g.addColorStop(1,'#4b3022');ctx.fillStyle=g;ctx.strokeStyle='#2d1b18';ctx.lineWidth=1.5;
        ctx.beginPath();ctx.roundRect(h.x,h.y,h.w,h.h,3);ctx.fill();ctx.stroke();
        ctx.strokeStyle='rgba(30,18,10,0.55)';ctx.lineWidth=1;
        for(let px=h.x+16;px<h.x+h.w;px+=16){ctx.beginPath();ctx.moveTo(px,h.y+2);ctx.lineTo(px,h.y+h.h-2);ctx.stroke();}
        ctx.strokeStyle='rgba(255,214,160,.55)';ctx.beginPath();ctx.moveTo(h.x+3,h.y+1.2);ctx.lineTo(h.x+h.w-3,h.y+1.2);ctx.stroke();
        [h.x+8,h.x+h.w-8].forEach(lx=>{this.fleck(ctx,'#ffd166',lx,h.y+h.h/2,9,9,.7);ctx.fillStyle='#fff0c0';ctx.beginPath();ctx.arc(lx,h.y+h.h/2,2.2,0,7);ctx.fill();});
      }else if(h.mauer||h.pfeiler){
        ctx.fillStyle=licht('#3b4658','#566275','#8c7d80');ctx.strokeStyle='#232c3a';ctx.lineWidth=1.5;
        ctx.beginPath();ctx.roundRect(h.x,h.y,h.w,h.h,3);ctx.fill();ctx.stroke();
        ctx.strokeStyle='rgba(15,23,42,0.5)';ctx.lineWidth=1;
        for(let yy=h.y+14,r=0;yy<BJ_WASSER;yy+=14,r++){ctx.beginPath();ctx.moveTo(h.x,yy);ctx.lineTo(h.x+h.w,yy);ctx.stroke();
          const sx=h.x+(r%2?h.w*0.33:h.w*0.66);ctx.beginPath();ctx.moveTo(sx,yy-14);ctx.lineTo(sx,yy);ctx.stroke();}
        ctx.fillStyle='rgba(52,110,84,.55)';ctx.fillRect(h.x+1,BJ_WASSER-7,h.w-2,8);                                       // Algen an der Wasserlinie
      }else{
        ctx.fillStyle=licht('#4a2f25','#7b5239','#b98457');ctx.strokeStyle='#2a1913';ctx.lineWidth=1.5;
        ctx.beginPath();ctx.roundRect(h.x,h.y,h.w,h.h,5);ctx.fill();ctx.stroke();
        ctx.strokeStyle='rgba(32,18,12,.4)';ctx.lineWidth=1;ctx.beginPath();for(const q of [.3,.62]){ctx.moveTo(h.x+h.w*q,h.y+18);ctx.lineTo(h.x+h.w*q+1.5,BJ_WASSER);}ctx.stroke();   // Maserung
        ctx.fillStyle='#ffd166';ctx.fillRect(h.x+1,h.y+8,h.w-2,5);ctx.fillStyle='rgba(255,255,255,.35)';ctx.fillRect(h.x+2,h.y+1.5,h.w-4,2);
        ctx.fillStyle='rgba(52,110,84,.55)';ctx.fillRect(h.x+1,BJ_WASSER-6,h.w-2,7);
      }
  },
  // Wasserballon, einmal je Farbe gezeichnet: durchscheinend, unten dunkler, mit Knoten
  ballon(ctx,x,y,farbe,genau){
    this.stempel(ctx,this.vorrat('ballon'+farbe,-12,-12,24,24,q=>{
      q.fillStyle=farbe;q.beginPath();q.arc(0,0,9.5,0,7);q.fill();
      let g=q.createRadialGradient(-3,-4,1,0,0,10);g.addColorStop(0,'rgba(255,255,255,.75)');g.addColorStop(.3,'rgba(255,255,255,.16)');g.addColorStop(.65,'rgba(0,0,30,0)');g.addColorStop(1,'rgba(0,0,30,.42)');q.fillStyle=g;q.fill();
      q.strokeStyle='rgba(255,255,255,.6)';q.lineWidth=1;q.stroke();q.strokeStyle='rgba(255,210,160,.7)';q.lineWidth=1.2;q.beginPath();q.arc(0,0,7.8,.3,1.4);q.stroke();
      q.fillStyle='#fff';q.beginPath();q.ellipse(-3.4,-4,2.4,1.5,-.7,0,7);q.fill();}),x,y,genau);},
  zeichneRest(ctx,st,t,dt){
    // 4. Stege links & rechts · in den Buchten nur der linke Steg, in der Farbe des Werfers
    const n=st.ids.length,naechster=p=>{for(let k=0;k<n;k++){const i=(st.turnIdx+k)%n;if(bojeSteg(i,st)===p)return i;}return p;},jetzt=performance.now();
    const fv=this.flug||(this.flugZ&&(this.flugZ.fl.find(f=>f.wer===myJid&&!f.fertig)||this.flugZ.fl.find(f=>!f.fertig))),fb=fv?fv.erg.pfad[Math.min(fv.erg.pfad.length-1,Math.floor(fv.idx))]:null;
    if(st.zugleich)this.mannschaft(ctx,st,t);
    (st.einSteg?[[24,0]]:[[24,0],[BJ_W-104,1]]).forEach(([px,idx])=>{
      const j=st.ids[st.einSteg?st.turnIdx:naechster(idx)],col=this.farbe(j);
      const aktiv=(st.einSteg||bojeSteg(st.turnIdx,st)===idx)&&!this.over;
      const s=idx===0?1:-1,sx=idx===0?64:BJ_W-64,sy=BJ_WASSER-30,ziel=aktiv?this.zielVektor():null,kr=ziel?ziel.kraft:0;
      // Eigenes Spannen: Bei jeder Stufe ruckt der Gummi und quietscht etwas höher
      if(ziel&&(this.zieh||this.kbZeig)){const q=Math.floor(kr*6+.01);if(q>this.stufe)Klang.fein('gummi',{vol:.3+.5*kr,hoehe:.75+.75*kr,streu:.02,ab:60,pan:this.pan(sx)});this.stufe=q;}else if(aktiv&&!ziel)this.stufe=0;
      const dip=Saft.feder('bjSteg'+idx,520)+(ziel&&!SAFT_RUHIG?kr*1.2:0);
      // Holzsteg auf Pfosten, beim Werfer am Zug mit farbigem Rand; er federt beim Wurf
      const lx=idx===0?74:6;                             // Laterne am Ende des Stegs
      ctx.fillStyle='#2b1a24';ctx.fillRect(px+8,BJ_WASSER-14,6,34);ctx.fillRect(px+66,BJ_WASSER-14,6,34);ctx.fillStyle='rgba(255,186,130,.35)';ctx.fillRect(px+12.6,BJ_WASSER-12,1.4,14);ctx.fillRect(px+70.6,BJ_WASSER-12,1.4,14);
      ctx.save();ctx.translate(0,dip);
      this.stempel(ctx,this.vorrat('steg'+idx+(aktiv?col:''),-3,-24,86,17,q=>{
        q.fillStyle='#5b3a2c';q.beginPath();q.roundRect(0,-20,80,11,4);q.fill();
        q.fillStyle='#96633f';q.strokeStyle=aktiv?col:'#5b3a2c';q.lineWidth=aktiv?2.5:1.5;q.beginPath();q.roundRect(0,-22,80,9,4);q.fill();q.stroke();
        q.strokeStyle='rgba(43,26,36,.5)';q.lineWidth=1;q.beginPath();for(let i=1;i<5;i++){q.moveTo(i*16,-20);q.lineTo(i*16,-14);}q.stroke();}),px,BJ_WASSER);
      ctx.fillStyle='#2b1a24';ctx.fillRect(px+lx-1,BJ_WASSER-36,2,14);
      this.fleck(ctx,'#ffc861',px+lx,BJ_WASSER-38,17,17,.55+.08*Math.sin(t*3+idx*2));ctx.fillStyle='#fff0c0';ctx.beginPath();ctx.roundRect(px+lx-2.3,BJ_WASSER-41.5,4.6,6,1.5);ctx.fill();
      const sieger=this.over&&(st.win===j||st.win==='H'||st.allein&&st.sterne>0),sp=this.sprung&&(aktiv||this.over||n>1)&&this.sprung.j===j?(jetzt-this.sprung.t)/700:1;
      const wf=this.band&&this.band.j===j?(jetzt-this.band.t)/420:1,pq=this.pech&&this.pech.j===j&&!ziel?(jetzt-this.pech.t)/1100:1;
      this.pinguin(ctx,sx-s*24,BJ_WASSER-22,s,col,{t,ruhig:SAFT_RUHIG,wind:Math.abs(st.wind)/2+.3,hupf:sp<1?sp:sieger&&!SAFT_RUHIG?(t*1.3)%1||.001:0,lehnt:-0.26*kr,zieht:kr,wirft:wf<1?Math.sin(Math.min(1,wf*3)*Math.PI/2)*(1-wf):0,pech:pq<1?pq:0,
        auge:fb||(ziel?[sx+ziel.vx*20,sy+ziel.vy*20]:null)});
      const dt0=aktiv&&this.dranT&&j===myJid?(jetzt-this.dranT)/1400:1;
      if(dt0<1){ctx.globalAlpha=1-dt0;ctx.strokeStyle=col;ctx.lineWidth=3;ctx.beginPath();ctx.arc(sx,sy,12+dt0*46,0,7);ctx.stroke();ctx.globalAlpha=1;}
      // Schleuder: Der Ballon liegt bereit und wandert beim Ziehen mit. Bei voller Kraft zittert er.
      const zi=kr>.94&&!SAFT_RUHIG?Math.sin(jetzt/17)*.9:0,da=aktiv&&!this.flug&&!this.flugZ,bx=ziel?sx-ziel.vx*4.2+zi:sx,by=ziel?sy-ziel.vy*4.2:sy;
      const nx=ziel?-ziel.vx*.32:0,ny=ziel?Math.max(0,-ziel.vy*.16):0,gx=[sx-6+nx,sx+6+nx],gy=sy-5+ny;   // die Gabel biegt sich zum Gummi
      const gabel=()=>{ctx.lineCap='round';for(const [f,b] of [['#3f271e',5],['#8a5a3c',3]]){ctx.strokeStyle=f;ctx.lineWidth=b;ctx.beginPath();ctx.moveTo(sx,BJ_WASSER-22);ctx.lineTo(sx+nx*.3,sy+3);ctx.lineTo(gx[0],gy);ctx.moveTo(sx+nx*.3,sy+3);ctx.lineTo(gx[1],gy);ctx.stroke();}};
      gabel();
      if(ziel&&this.zieh&&this.meinZug){const mx=sx-Math.abs(this.meinZug.vx)*4.2*Math.sign(ziel.vx||s),my=sy-this.meinZug.vy*4.2;   // so weit zog ich beim letzten Mal
        ctx.strokeStyle='rgba(255,255,255,.75)';ctx.lineWidth=1.6;ctx.setLineDash([3,3]);ctx.beginPath();ctx.arc(mx,my,9.5,0,7);ctx.stroke();ctx.setLineDash([]);}
      const gummi=(x0,y0,x1,y1,b,f)=>{ctx.strokeStyle=f;ctx.lineWidth=b;ctx.beginPath();ctx.moveTo(gx[0],gy);ctx.quadraticCurveTo(x0,y0,x1,y1);ctx.quadraticCurveTo(x0+gx[1]-gx[0],y0,gx[1],gy);ctx.stroke();};
      if(ziel){const w=Math.hypot(ziel.vx,ziel.vy)||1,hx=bx-ziel.vx/w*8,hy=by-ziel.vy/w*8;                                              // Gummi greift hinter den Ballon und wird dünner
        gummi((gx[0]+hx)/2,(gy+hy)/2,hx,hy,4.6-2*kr,'#7a2f2a');gummi((gx[0]+hx)/2,(gy+hy)/2,hx,hy,2.6-1.2*kr,'#ff8f7a');
      }else{const q=this.band&&this.band.j===j?(jetzt-this.band.t)/460:1,a=q<1&&!SAFT_RUHIG?Math.cos(q*26)*(1-q)*(1-q)*24*this.band.k:0,w=this.band?Math.hypot(this.band.vx,this.band.vy)||1:1;
        gummi(sx,gy+3+(a?this.band.vy/w*a*.5:0),sx+(a?this.band.vx/w*a:0),gy+4+(a?this.band.vy/w*a:0),3,'#c4574a');}                       // nach dem Loslassen flattert er aus
      if(da){const w=ziel?Math.atan2(ziel.vy,ziel.vx):0,d=ziel?.16*kr:0,neu=ziel?1:Math.min(1,(jetzt-(this.zugAb||0))/260),g=SAFT_RUHIG?1:Math.max(.05,Ease.feder(neu));if(!ziel&&g===1)this.ballon(ctx,bx,by,col);else{ctx.save();ctx.translate(bx,by);ctx.rotate(w);ctx.scale((1+d)*g,(1-d*.8)*g);ctx.rotate(-w);this.ballon(ctx,0,0,col,true);ctx.restore();}}
      ctx.restore();
      if(ziel){                                         // Kraft als Balken mit Zahl, frei über dem Kopf
        const kl=Math.max(1,Math.min(1.75,BJ_W/(this.cvB||BJ_W))),kx=Math.max(36*kl,Math.min(BJ_W-36*kl,sx));
        ctx.fillStyle='rgba(10,16,32,.7)';ctx.beginPath();ctx.roundRect(kx-32*kl,205-22*kl,64*kl,25*kl,7);ctx.fill();
        ctx.font='800 '+Math.round(13*kl)+'px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#f8fafc';ctx.fillText('Kraft '+Math.round(ziel.kraft*100),kx,205-12*kl);
        ctx.fillStyle='rgba(255,255,255,.18)';ctx.fillRect(kx-26*kl,205-3*kl,52*kl,3*kl);ctx.fillStyle=ziel.kraft>.96?'#ffd166':col;ctx.fillRect(kx-26*kl,205-3*kl,52*kl*ziel.kraft,3*kl);}
    });

    // 5. Schwimmende Ziel-Bojen (Zahl sitzt frei über der Wasserlinie!). Strömung und Pendel: im Flug an der Lage
    //    zum Flugschritt (dieselbe Funktion wie die Logik), beim Zielen ruhig.
    const kFlug=this.flug?this.flug.idx:0;if(st.hafen){this.lichterkette(ctx,st,t);this.boote(ctx,st,t);}
    for(const b0 of st.bojen){
      if(b0.weg||b0.boot)continue;
      const b={...b0,x:bojeBX(st,b0,kFlug)},wa=this.gewackelt(b.id);
      const bob=Math.sin(t*2.4+b.phase)*2.6+wa*7;
      const by=b.baseY-8+bob+(st.zugleich&&!SAFT_RUHIG?(1-Ease.feder(Math.min(1,(performance.now()-this.neuT-150)/480)))*44:0);   // neue Bojen tauchen auf
      if(b.gold)this.fleck(ctx,'#ffcf4d',b.x,by,b.r+13,b.r+13,.55+.15*Math.sin(t*3));
      ctx.save();ctx.translate(b.x,by);ctx.rotate(Math.sin(t*1.7+b.phase)*.07+wa*.4);ctx.translate(-b.x,-by);
      ctx.strokeStyle='#e2e8f0';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(b.x,by-b.r+1);ctx.lineTo(b.x,by-b.r-11);ctx.stroke();
      const fw=(st.wind<0?-1:1)*(7+Math.abs(st.wind)*1.4),fl=SAFT_RUHIG?0:Math.sin(t*(4+Math.abs(st.wind)*2)+b.phase)*2;   // Fähnchen flattert im Wind
      ctx.fillStyle=b.gold?'#fff3c4':'#bbf7d0';ctx.beginPath();ctx.moveTo(b.x,by-b.r-11);ctx.quadraticCurveTo(b.x+fw*.5,by-b.r-10+fl,b.x+fw,by-b.r-7.5-fl*.6);ctx.quadraticCurveTo(b.x+fw*.5,by-b.r-5+fl,b.x,by-b.r-4);ctx.fill();
      const ruhig=Math.abs(wa)<.02;if(ruhig){ctx.restore();ctx.save();}
      this.bojeBild(ctx,b.x,by,b.r,b.gold,!ruhig,b.elf?'⚽':'+'+(b.pkt*(st.zugleich?bojeZFaktor(st):1)+(b.trick&&st.bonus?1:0)));
      // Trick-Boje: violetter, langsam drehender Strichkranz
      if(b.trick){
        ctx.save();ctx.strokeStyle='#c4b5fd';ctx.lineWidth=2.5;ctx.setLineDash([5,5]);ctx.lineDashOffset=-t*12;
        ctx.beginPath();ctx.arc(b.x,by,b.r+6,0,7);ctx.stroke();ctx.restore();
      }
      ctx.restore();
    }

    // Getroffene Boje: wird unter Wasser gedrückt, kippt und versinkt
    for(let i=this.weg.length-1;i>=0;i--){const w=this.weg[i];w.l-=.034*dt;if(w.l<=0){this.weg.splice(i,1);continue;}
      const q=1-w.l;ctx.save();ctx.globalAlpha=Math.min(1,w.l*2);ctx.translate(w.x,w.y+Ease.rein(q)*52+Math.sin(Math.min(1,q*4)*Math.PI)*7);ctx.rotate(q*.9);const d=Math.sin(Math.min(1,q*5)*Math.PI)*.22;ctx.scale(1+d,1-d);if(w.boot)this.bootBild(ctx,w.boot,0,0,t,.3*q);else this.bojeBild(ctx,0,0,w.r,w.gold,true);ctx.restore();}
    // Wassersäule nach einem Fehlwurf: schießt hoch und fällt in sich zusammen
    for(let i=this.saeulen.length-1;i>=0;i--){const w=this.saeulen[i];w.l-=.042*dt;if(w.l<=0){this.saeulen.splice(i,1);continue;}
      const q=1-w.l,h=(SAFT_RUHIG?12:46)*w.k*Math.sin(Math.min(1,q*1.15)*Math.PI),b=(5+q*9)*(.7+.5*w.k);if(h<=0)continue;
      ctx.globalAlpha=Math.min(.85,w.l*1.8);ctx.fillStyle='#a9dcf5';ctx.beginPath();ctx.moveTo(w.x-b*1.7,BJ_WASSER+3);ctx.quadraticCurveTo(w.x-b*.5,BJ_WASSER-h*.25,w.x-b*.45,BJ_WASSER-h);ctx.quadraticCurveTo(w.x,BJ_WASSER-h*1.22,w.x+b*.45,BJ_WASSER-h);ctx.quadraticCurveTo(w.x+b*.5,BJ_WASSER-h*.25,w.x+b*1.7,BJ_WASSER+3);ctx.fill();
      ctx.fillStyle='rgba(255,255,255,.75)';ctx.beginPath();ctx.ellipse(w.x-b*.1,BJ_WASSER-h*.72,b*.2,h*.26,0,0,7);ctx.fill();ctx.globalAlpha=1;}
    // 6. Hafen-Wasser (animierte Wellen)
    const welle=(x,k,v,a,p)=>Math.sin(x*k+t*v+p)*a+Math.sin(x*k*2.3-t*v*.7+p)*a*.4;
    // Das tiefe Wasser steht schon in der Kulisse. Davor liegt nur ein Streifen über Pfosten und Bojen, und nur der schmale Streifen an der Oberfläche folgt den Wellen
    
    // in neun Farbstufen auf ganzen Gerätepunkten: Ein durchscheinender Verlauf über die ganze Breite war der teuerste Befehl im Bild
    for(const [f,y,h] of this.wasserStufen()){ctx.fillStyle=f;ctx.fillRect(-18,y,BJ_W+36,h);}
    ctx.fillStyle='rgba(118,80,123,.9)';ctx.beginPath();ctx.moveTo(-18,BJ_WASSER+3);for(let x=-18;x<=BJ_W+18;x+=26)ctx.lineTo(x,Math.min(BJ_WASSER+3,BJ_WASSER+welle(x,.04,2.4,1.9,0)));ctx.lineTo(BJ_W+18,BJ_WASSER+3);ctx.fill();
    // Spiegelbilder: Bojen, Stege und Sonne zerlaufen im Wasser
    for(const b of st.bojen)if(!b.weg&&!b.boot&&!bojeVerdeckt(st,b,b.x)){const x=bojeBX(st,b,kFlug);ctx.fillStyle=b.gold?'#ffcf4d':'#2fd08f';for(let i=0;i<4;i++){ctx.globalAlpha=.34-i*.07;const w=b.r*(1.5-i*.22);ctx.fillRect(x-w/2+Math.sin(t*2.2+i*1.4+b.phase)*2.4,BJ_WASSER+6+i*5.5,w,2.4);}}ctx.globalAlpha=1;
    if(!bojeLevel(st.lv).nebel){ctx.fillStyle='rgba(255,206,140,.42)';for(let i=0;i<8;i++){const b=(50-i*4.5)*(1+.25*Math.sin(t*1.6+i*2));ctx.fillRect(470-b/2+Math.sin(t*1.1+i)*3,BJ_WASSER+5+i*8.5,b,2);}}
    // Wellenlinie als schmale Fläche statt als Strich über die ganze Breite
    ctx.fillStyle='rgba(190,225,255,0.5)';ctx.beginPath();for(let x=-18;x<=BJ_W+18;x+=26)ctx.lineTo(x,BJ_WASSER-.9+welle(x,.04,2.4,1.9,0));for(let x=658;x>=-18;x-=26)ctx.lineTo(x,BJ_WASSER+.9+welle(x,.04,2.4,1.9,0));ctx.fill();
    ctx.strokeStyle='rgba(150,190,240,.16)';ctx.lineWidth=1.6;if(!Saft.sparsam)for(let r=0;r<3;r++)for(let i=0;i<4;i++){const x=(((i*180+r*67+t*(6+r*5))%720)+720)%720-40,y=BJ_WASSER+20+r*17;if(x>BJ_W)continue;ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+13+r*4,y-3-r,x+26+r*8,y);ctx.stroke();}   // kleine Kämme ziehen vorbei
    ctx.fillStyle='rgba(8,14,38,.5)';ctx.beginPath();ctx.moveTo(-18,BJ_H+18);for(let x=-18;x<=BJ_W+18;x+=52)ctx.lineTo(x,BJ_H-13+welle(x,.022,-1.3,4,2));ctx.lineTo(BJ_W+18,BJ_H+18);ctx.fill();                                   // dunkle Dünung vorn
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
        const gx=k.createLinearGradient(Lz.nebel-36,0,Lz.nebel+10,0);gx.addColorStop(0,'rgba(112,88,124,0)');gx.addColorStop(1,'rgba(112,88,124,1)');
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
    if(this.zieh&&zeigV&&!st.zugleich&&this.kannWerfen())this.zeigeZielen(zeigV);
    if(zeigV&&zeigV!==this.gespannt){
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
    const geist=!this.flug&&!this.flugZ&&!this.over&&this.st&&this.bahnen&&this.bahnen[this.st.ids[this.st.turnIdx]];
    if(geist&&geist.pfad.length>1){
      ctx.save();ctx.globalAlpha=0.5;ctx.strokeStyle=geist.farbe;ctx.lineWidth=2;ctx.setLineDash([2,7]);ctx.lineCap='round';
      ctx.beginPath();geist.pfad.forEach((q,k)=>k?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]));ctx.stroke();ctx.restore();
    }
    // 8. Fliegende Wasserballons
    if(this.flug){const f=this.flug;this.zeichneFlug(ctx,st,f,dt);if(f.idx>=f.erg.pfad.length-1)this.wurfLanden();}
    if(st.zugleich)this.fliegenZ(ctx,st,dt);

    // Abprall-Marken (C7): 28 px gestrichelt in die neue Flugrichtung, verblassen in etwa 0,7 s
    const pm=this.prallMarken||[];
    for(let i=pm.length-1;i>=0;i--){const m=pm[i];m.l-=0.024*dt;if(m.l<=0){pm.splice(i,1);continue;}
      const v=Math.hypot(m.vx,m.vy)||1;ctx.save();ctx.globalAlpha=m.l*0.9;ctx.strokeStyle='#e2e8f0';ctx.lineWidth=2;ctx.setLineDash([4,4]);
      ctx.beginPath();ctx.moveTo(m.x,m.y);ctx.lineTo(m.x+m.vx/v*28,m.y+m.vy/v*28);ctx.stroke();ctx.restore();}
    // 9. Wasser-Ringe, Tropfen & schwebende Punkte
    for(let i=this.wellen.length-1;i>=0;i--){
      const w=this.wellen[i];w.r+=1.3*dt;w.l-=0.024*dt;
      if(w.l<=0){this.wellen.splice(i,1);continue;}
      if(w.r<=0)continue;                                // die nächste Welle startet etwas später
      ctx.strokeStyle='rgba(190,228,255,'+Math.min(.85,w.l*.85)+')';ctx.lineWidth=Math.max(.6,2.2*w.l);
      ctx.beginPath();ctx.ellipse(w.x,w.y,w.r,w.r*0.24,0,0,7);ctx.stroke();
    }
    ctx.fillStyle='#c4e9fb';
    for(let i=this.tropfen.length-1;i>=0;i--){const p=this.tropfen[i];p.vy+=.2*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.l-=.012*dt;
      if(p.l<=0||p.y>BJ_WASSER+4&&p.vy>0){this.tropfen.splice(i,1);continue;}
      ctx.globalAlpha=Math.min(1,p.l*1.4);ctx.beginPath();ctx.ellipse(p.x,p.y,p.r,p.r*(1+Math.min(1,Math.abs(p.vy)*.14)),0,0,7);ctx.fill();}
    ctx.globalAlpha=1;
    for(let i=this.floaters.length-1;i>=0;i--){
      const fl=this.floaters[i];fl.y-=0.7*dt;fl.l-=0.018*dt;fl.q=(fl.q||0)+dt/16;
      if(fl.l<=0){this.floaters.splice(i,1);continue;}
      const g=SAFT_RUHIG?1:Math.max(.05,Ease.feder(Math.min(1,fl.q)));ctx.save();ctx.translate(fl.x,fl.y);ctx.scale(g,g);
      ctx.globalAlpha=Math.min(1,fl.l*2);ctx.fillStyle=fl.col;ctx.font='900 26px system-ui,sans-serif';ctx.textAlign='center';ctx.lineWidth=5;ctx.lineJoin='round';ctx.strokeStyle='rgba(8,12,28,.75)';ctx.strokeText(fl.txt,0,0);
      ctx.fillText(fl.txt,0,0);ctx.restore();
    }
  },
  // Boje als Kugel mit weißem Zahlenfeld, je Art und Zahl einmal gezeichnet. Im ruhigen Wasser neigen sich nur Mast und Fähnchen, das ist auf der Kugel nicht zu sehen
  bojeBild(ctx,x,y,r,gold,genau,zahl){
    this.stempel(ctx,this.vorrat('boje'+r+(gold?'g':'')+(zahl||''),-r-2,-r-2,2*r+4,2*r+4,q=>{
      q.save();q.scale(r/18,r/18);                                   // Kugel mit Radius 18
      q.fillStyle=gold?'#f2b632':'#1fb879';q.beginPath();q.arc(0,0,18,0,7);q.fill();
      q.save();q.clip();q.fillStyle=gold?'#c97f13':'#0f7f58';q.fillRect(-20,7,40,14);q.fillStyle='rgba(255,255,255,.9)';q.fillRect(-20,5.4,40,2);q.restore();
      const g=q.createRadialGradient(-6,-8,2,0,0,19);g.addColorStop(0,'rgba(255,255,255,.55)');g.addColorStop(.35,'rgba(255,255,255,.08)');g.addColorStop(.7,'rgba(0,0,30,0)');g.addColorStop(1,'rgba(0,0,30,.45)');q.fillStyle=g;q.beginPath();q.arc(0,0,18,0,7);q.fill();
      q.fillStyle=gold?'#fff0bd':'#d7ffe9';q.beginPath();q.arc(0,0,12.4,0,7);q.fill();q.strokeStyle='rgba(9,19,28,.35)';q.lineWidth=1;q.stroke();
      q.strokeStyle='rgba(255,196,140,.8)';q.lineWidth=1.4;q.beginPath();q.arc(0,0,16.6,-.5,.9);q.stroke();q.strokeStyle='rgba(9,19,28,.6)';q.lineWidth=1.3;q.beginPath();q.arc(0,0,18,0,7);q.stroke();q.restore();
      if(zahl){q.fillStyle='#09131c';q.font=`900 ${gold?12:14}px system-ui,sans-serif`;q.textAlign='center';q.textBaseline='middle';q.fillText(zahl,0,1);}
    }),x,y,genau);
  },

  // Ein Ballon in der Luft (ruhiges, weiches Bogen-Tempo mit Interpolation)
  zeichneFlug(ctx,st,f,dt){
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
    f.spur.push([bx,by]);if(f.spur.length>18)f.spur.shift();
    // An jeder Prallstelle: Holz oder Stein klingt, es staubt, der Ballon staucht sich, dazu eine kurze gestrichelte Linie in die neue Richtung
    const pp=f.erg.prallPunkte||[];f.ppDone=f.ppDone||0;
    while(f.ppDone<pp.length&&f.idx>=pp[f.ppDone][0]){const [,px,py,pvx,pvy]=pp[f.ppDone++],kp=Math.min(1,Math.hypot(pvx,pvy)/9);
      const h=st.hindernis.find(q=>px+11>q.x&&px-11<q.x+q.w&&py+11>q.y&&py-11<q.y+q.h),fest=!!(h&&(h.mauer||h.pfeiler));
      Klang.fein(fest?'stein':'holz',{vol:.4+.6*kp,hoehe:.9+.2*kp,ab:70,pan:this.pan(px),sonst:()=>Klang.wand()});
      Saft.staub(px,py,fest?'#a3adbd':'#c79a70',4,{r:3,leben:24});Saft.splitter(px,py,fest?'#c3ccda':'#d8a878',4,{tempo:2.2,leben:22,gross:2.6});
      Saft.anstoss('bjBallon',.36*kp);if(h){this.prallH={x:h.x,y:h.y,s:pvx<0?1:-1};Saft.anstoss('bjPrall',2.6*kp);}
      (this.prallMarken=this.prallMarken||[]).push({x:px,y:py,vx:pvx,vy:pvy,l:1});}
    // Schatten auf dem Wasser: Man sieht, über welcher Boje der Ballon gerade ist. Je tiefer er fliegt, desto dichter
    const hoehe=Math.max(0,Math.min(1,(BJ_WASSER-by)/230));ctx.fillStyle='rgba(6,10,30,'+(.5-.34*hoehe)+')';ctx.beginPath();ctx.ellipse(bx,BJ_WASSER+7,11-5*hoehe,2.8-1.2*hoehe,0,0,7);ctx.fill();
    // Bahn als spitz zulaufendes Band, dazu fallen einzelne Tropfen
    const S=f.spur,m=S.length;if(m>2){ctx.fillStyle=f.farbe;ctx.globalAlpha=.42;ctx.beginPath();const re=[];
      for(let i=0;i<m;i++){const a=S[Math.max(0,i-1)],b=S[Math.min(m-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy)||1,w=6.5*i/(m-1);if(i)ctx.lineTo(S[i][0]-dy/d*w,S[i][1]+dx/d*w);else ctx.moveTo(S[0][0],S[0][1]);re.push([S[i][0]+dy/d*w,S[i][1]-dx/d*w]);}
      for(let i=m-1;i>0;i--)ctx.lineTo(re[i][0],re[i][1]);ctx.closePath();ctx.fill();ctx.globalAlpha=1;}
    if(!SAFT_RUHIG&&Math.random()<.22*dt&&this.tropfen.length<50)this.tropfen.push({x:bx,y:by+6,vx:bvx*.35,vy:bvy*.3,r:1+Math.random(),l:.8});
    // Wasser schwappt im Ballon: Er streckt sich in Flugrichtung und wabert nach dem Loslassen aus
    const ang=Math.atan2(bvy,bvx),stau=Saft.feder('bjBallon',380),wab=SAFT_RUHIG?0:Math.sin(f.idx*.75)*.17*Math.exp(-f.idx/16);
    const stretch=Math.max(.6,1+Math.min(0.22,Math.hypot(bvx,bvy)*0.014)+wab-stau);
    ctx.save();
    ctx.translate(bx,by);ctx.rotate(ang);ctx.scale(stretch,1/Math.sqrt(stretch));ctx.rotate(-ang);
    this.ballon(ctx,0,0,f.farbe,true);
    ctx.restore();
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
  const m=botMerk,g=gBojen,lg=g.logik;if(g.L&&g.L.runden){g.botZ(t);return;}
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
