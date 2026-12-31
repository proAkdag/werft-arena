/* ════════════════ SPIEL 2 · BLITZ-MÜHLE (nur 2) ═════════════ */
// v11.1 Zugzeit-ESKALATION (Zero-Entscheid): Lege-Phase konstant 5 s; ab der
// Verlege-Phase sinkt die Zugzeit pro Zug um 0,25 s bis zum Boden 2,5 s.
// Deterministisch aus mu.seq — beide Geräte sehen zwingend dieselbe Zugzeit.
// Der Timeout-Zufallszug wird so zur natürlichen Patt-Auflösung; das
// Unentschieden-Netz (24 Verlege-Züge → Draw) greift praktisch nie.
// 22.12.2026 DIE MITTE IST FÜR DIE ERSTEN ZWEI STEINE ZU: Vollständig durchgerechnet (_tests/mu_loeser.js, 3602 Stellungen) gewinnt, wer in
// der Mitte beginnt, immer (fünfter eigener Zug). Gilt die Sperre für beide ersten Steine, kann niemand
// den Sieg erzwingen, weder aus der Ecke noch von der Kante. Ein Gerät mit v16.98 kennt sie nicht, sein Stein wird angenommen.
const MU_MITTE=4,MU_WEG=20000;                          // MU_WEG: so viel ms über die Zugzeit hinaus gilt der andere als weg
const MU_MS=5000,MU_MS_MIN=2500,MU_MS_STEP=250,MU_LEGE=6,MU_MAXZUG=MU_LEGE+24;
const WINS=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
// Brett, Stein und Deckel sind gerechnete Bilder (_werkzeug/mu_bilder.py): einmal als Regeln eintragen, so blitzt beim Zug nichts leer auf
function muBilder(){
  if(typeof Image==='undefined'||!document.head||$('mu-bilder')||!Bild.src)return;
  const e=document.createElement('style'),u=n=>'url('+Bild.src(n)+')';e.id='mu-bilder';
  e.textContent='#g-mu{--stein:'+u('mu_stein')+';--deckel:'+u('mu_deckel')+'}#g-mu #mu-board{background-image:'+u('mu_brett')+'}#g-mu::before{background-image:'+u('sc_tisch')+'}';
  document.head.appendChild(e);
}
const gMu={
  buehne:'brett',title:'⚡ Blitz-Mühle',
  mu:null,sel:-1,raf:0,deadline:0,curMs:MU_MS,timerOn:false,over:false,serie:null,weg:0,fehltT:0,
  gen:0,myRdy:false,startedMu:false,ids:[],stand:{k:'',H:0,J:0},uhrSeq:-1,uhrT:0,uhrBild:0,tick:0,zug:null,
  zugMs(){const s=this.mu?this.mu.seq:0;
    return s<MU_LEGE?MU_MS:Math.max(MU_MS_MIN,MU_MS-MU_MS_STEP*(s-MU_LEGE));},
  checkDraw(){if(!this.mu.win&&this.mu.seq>=MU_MAXZUG){this.mu.win='D';this.mu.line=[];}},
  // v16.9 Duell: Rollen aus duellIds(); Zuschauer (role null) geben nichts ein
  // Das Paar bleibt, auch wenn einer der beiden fehlt: duellIds() nähme dann die ersten zwei im Raum, ein Zuschauer bekäme eine Rolle
  paar(){const da=orderIds();return this.ids.length===2&&this.ids.some(j=>!da.includes(j))?this.ids:duellIds();},
  chef(){return this.paar()[0]===myJid;},
  role(){const d=this.paar();return myJid===d[0]?'H':(myJid===d[1]?'J':null);},
  oppRole(){return this.role()==='H'?'J':'H';},
  oppJid(){const d=this.paar();return this.role()?d.find(j=>j!==myJid):d[1];},
  jidVon(r){const d=this.paar();return r==='H'?d[0]:d[1];},
  // Wer verlor, beginnt, aber nur gegen denselben Gegner. Einig sind sich beide Geräte über den Chef (onSnap).
  beginnt(){const d=this.paar(),s=this.serie;return s&&s.paar===d.slice().sort().join()&&s.jid===d[1]?'J':'H';},
  init(){
    this.ids=duellIds();if(this.weg===-1)$('overlay').classList.remove('active');this.weg=0;this.fehltT=0;
    const bd=$('mu-board');
    if(!bd.children.length){for(let i=0;i<9;i++){const c=document.createElement('div');
      c.className='mucell';c.dataset.i=i;c.onclick=()=>this.tap(i);bd.appendChild(c);}
      this.ziehen(bd);this.lage(bd);muBilder();}
    brettTastatur(bd,3,'Mühle-Brett',i=>'Feld '+['oben links','oben Mitte','oben rechts','Mitte links','Mitte','Mitte rechts','unten links','unten Mitte','unten rechts'][i]);   // v16.60 (U4)
    this.gen=spielGen();                               // v16.9: gemeinsame Rundennummer (ctrl-seq), nicht mehr je Gerät gezählt
    this.mu={gen:this.gen,seq:0,board:['','','','','','','','',''],turn:this.beginnt(),
      placed:{H:0,J:0},win:null,line:[]};
    this.sel=-1;this.over=false;this.myRdy=false;this.startedMu=false;this.zug=null;this.uhrSeq=-1;this.geschoben=false;
    const sk=this.ids.join('|')+(soloMode?'|'+soloStufe:'');if(this.stand.k!==sk)this.stand={k:sk,H:0,J:0};   // Stand der Partien dieser beiden, bis sie wechseln
    this.ansage('');this.linie(null);this._gesehen=-1;
    if(typeof botMu==='function')botMu=botMuZug;         // der Bot der Mühle steht unten in dieser Datei (solo.js ruft botMu)
    $('mu-ready').style.display=this.role()?'block':'none';
    this.pub();this.render();
    if(this.raf)cancelAnimationFrame(this.raf);
    const loop=()=>{this.tickTimer();this.raf=requestAnimationFrame(loop);};this.raf=requestAnimationFrame(loop);
  },
  pub(){if(this.role())publishG({id:'mu',mu:this.mu,rdy:this.myRdy?this.gen:0,st:[this.stand.H,this.stand.J]});},
  ready(){if(this.myRdy)return;this.myRdy=true;$('mu-ready').style.display='none';
    this.pub();this.checkReady();this.render();},
  oppG(){const g=players[this.oppJid()];return (g&&g.id==='mu')?g:null;},
  oppRdy(){const g=this.oppG();return !!(g&&g.rdy===this.gen);},
  checkReady(){
    if(this.startedMu)return;
    if(!this.role()){const ok=this.paar().every(j=>{const g=players[j]||(j===myJid?myG:null);return g&&g.id==='mu'&&g.rdy===this.gen;});
      if(ok){this.startedMu=true;this.render();}return;}
    if(this.myRdy&&this.oppRdy()){this.startedMu=true;this.maybeStartTimer();}
  },
  myTurn(){return this.startedMu&&!this.over&&this.mu.turn===this.role();},
  phase(){return (this.mu.placed.H<3||this.mu.placed.J<3)?'place':'move';},
  // Nachbarschaft auf dem 3×3-Brett: nur waagerecht und senkrecht (Zero 16.12.: kein schräges Ziehen).
  // Verlegen nur auf ein ANGRENZENDES freies Feld — kein Teleportieren. Schräge Dreierreihen gewinnen weiter.
  ADJ:[[1,3],[0,2,4],[1,5],[0,4,6],[1,3,5,7],[2,4,8],[3,7],[4,6,8],[5,7]],
  adj(a,b){return this.ADJ[a].includes(b);},
  gesperrt(i){return i===MU_MITTE&&this.mu.seq<2;},   // die ersten zwei Steine der Partie
  // Eigene Steine, die auf das freie Feld i rutschen können
  wege(i){const b=this.mu.board,me=this.role();return this.ADJ[i].filter(j=>b[j]===me);},
  nein(i){const c=document.querySelectorAll('#mu-board .mucell')[i];Klang.fein('fest',{vol:.6,pan:this.seite(i),sonst:()=>Klang.daneben()});
    if(c&&c.animate)c.animate([{transform:'translateX(0)'},{transform:'translateX(-7px)'},{transform:'translateX(7px)'},{transform:'translateX(0)'}],{duration:220});},
  tap(i){
    if(!this.myTurn())return;
    const b=this.mu.board,me=this.role();
    if(this.phase()==='place'){
      if(b[i])return;
      if(this.gesperrt(i)){this.nein(i);toast('Die Mitte öffnet erst beim dritten Stein.');return;}
      this.doMove({place:i});}
    else{
      if(b[i]===me){this.sel=(this.sel===i?-1:i);if(this.sel>=0)Klang.fein('heben',{vol:.45,pan:this.seite(i)});this.render();return;}
      if(b[i]){this.nein(i);return;}
      if(this.sel>=0&&this.adj(this.sel,i)){this.doMove({from:this.sel,to:i});return;}
      if(this.sel>=0){this.nein(i);toast('Nur waagerecht oder senkrecht auf ein Nachbarfeld!');return;}
      // Kein Stein gewählt: Kann nur einer hierher, rutscht er sofort (ein Tipp statt zwei)
      const w=this.wege(i);
      if(w.length===1)this.doMove({from:w[0],to:i});
      else{this.nein(i);toast(w.length?'Welcher Stein? Tippe ihn an.':'Von hier kommt keiner hin.');}
    }
  },
  // Stein mit dem Finger auf das Nachbarfeld ziehen; ein kurzer Tipp läuft weiter über tap()
  ziehen(bd){
    if(typeof bd.getBoundingClientRect!=='function')return;
    const feld=(x,y)=>{const f=[...bd.children].findIndex(c=>{const q=c.getBoundingClientRect();return x>=q.left&&x<=q.right&&y>=q.top&&y<=q.bottom;});return f;};
    const stein=i=>bd.children[i]&&bd.children[i].firstChild;
    const los=()=>{const z=this.zug;this.zug=null;if(z&&stein(z.i))stein(z.i).style.transform='';return z;};
    bd.addEventListener('pointerdown',e=>{if(this.zug)return;const i=feld(e.clientX,e.clientY);
      if(i<0||!this.myTurn()||this.phase()!=='move'||this.mu.board[i]!==this.role())return;
      this.zug={i,x:e.clientX,y:e.clientY,id:e.pointerId,weit:false,seq:this.mu.seq};});
    bd.addEventListener('pointermove',e=>{const z=this.zug;if(!z||e.pointerId!==z.id)return;
      if(z.seq!==this.mu.seq||!this.myTurn()){los();return;}
      const dx=e.clientX-z.x,dy=e.clientY-z.y;if(!z.weit&&Math.hypot(dx,dy)<14)return;
      if(!z.weit){z.weit=true;if(this.sel!==z.i)Klang.fein('heben',{vol:.45,pan:this.seite(z.i)});this.sel=z.i;this.render();try{bd.setPointerCapture(z.id);}catch(_){}}
      if(stein(z.i))stein(z.i).style.transform='translate('+dx+'px,'+dy+'px) scale(1.06)';});
    ['pointerup','pointercancel'].forEach(n=>bd.addEventListener(n,e=>{if(!this.zug||e.pointerId!==this.zug.id)return;
      const z=los();if(!z.weit)return;z.ab=true;this.geschoben=performance.now();
      const t=n==='pointerup'?feld(e.clientX,e.clientY):-1;
      if(t<0||t===z.i||z.seq!==this.mu.seq||!this.myTurn()){this.sel=-1;this.render();return;}
      this.sel=z.i;if(this.mu.board[t]||!this.adj(z.i,t)){this.nein(t);this.sel=-1;this.render();return;}
      this.gezogen=true;this.tap(t);this.gezogen=false;}));
    bd.addEventListener('click',e=>{if(this.geschoben&&performance.now()-this.geschoben<80){e.stopPropagation();e.preventDefault();}this.geschoben=0;},true);   // der Klick nach dem Ziehen zählt nicht noch einmal
  },
  // ── Gefühl (Runde 2): nur Bild und Ton ──
  seite(i){return (i%3-1)*.45;},                        // linke Spalte klingt links
  stein(i){const c=document.querySelectorAll('#mu-board .mucell')[i];return c&&c.firstChild&&c.firstChild.animate?c.firstChild:null;},
  // Stein fällt in die Mulde: von oben, setzt auf, federt kurz. Staub aus der Mulde, das Brett gibt ein wenig nach
  aufsetzen(i,v,kurz){
    const el=this.stein(i),bd=$('mu-board');
    Klang.fein('stein',{vol:.85,hoehe:v==='H'?1:.88,pan:this.seite(i),start:kurz||SAFT_RUHIG?0:.07,sonst:()=>Klang.zug()});
    if(!el||SAFT_RUHIG)return;
    el.animate(kurz?[{scale:1.1},{scale:.95},{scale:1}]:[{scale:1.5,translate:'-7% -14%',opacity:.8},{scale:1.02,translate:'0 0',opacity:1,offset:.38},{scale:'1.07 .93',offset:.55},{scale:'.98 1.02',offset:.78},{scale:1,translate:'0 0'}],{duration:kurz?170:240,easing:'ease-in'});
    if(bd.animate)bd.animate([{translate:'0 0'},{translate:'0 .35%'},{translate:'0 0'}],{duration:130,delay:kurz?0:80,easing:'ease-out'});
    if(!kurz)setTimeout(()=>{if(game===gMu&&el.isConnected)Regung.funken(el,{farben:['#c89a63','#8d6239','#e6c595'],n:7,dauer:360,eckig:true,weite:el.clientWidth*.72||50});},85);
  },
  rutschen(i,von,felder,v){
    const c=felder[i];Klang.fein('schieb',{vol:.75,hoehe:v==='H'?1:.9,pan:this.seite(i),sonst:()=>Klang.zug()});
    if(!c||!c.firstChild||!c.firstChild.animate||!felder[von])return;
    const x=felder[von].offsetLeft-c.offsetLeft,y=felder[von].offsetTop-c.offsetTop,q=!!x;
    if(SAFT_RUHIG){c.firstChild.animate([{opacity:0},{opacity:1}],{duration:90});return;}
    c.firstChild.animate([{translate:x+'px '+y+'px',scale:1},{translate:x*.45+'px '+y*.45+'px',scale:q?'1.05 .97':'.97 1.05',offset:.42},{translate:'0 0',scale:q?'.94 1.05':'1.05 .94',offset:.78},{translate:'0 0',scale:1}],{duration:250,easing:'ease-in-out'});
  },
  deckelAuf(){                                         // dritter Stein: Der Messingdeckel dreht sich auf und rutscht weg, die Mitte ist frei
    Klang.fein('deckel',{vol:.7,start:.22,streu:0});
    const c=document.querySelectorAll('#mu-board .mucell')[MU_MITTE];if(!c||!c.animate||!document.body)return;
    const d=document.createElement('i');d.className='mudeckel';c.appendChild(d);const weg=()=>d.remove();
    const a=d.animate(SAFT_RUHIG?[{opacity:1},{opacity:0}]:[{rotate:'0deg',scale:1,opacity:1},{rotate:'100deg',scale:1.06,opacity:1,offset:.45},{rotate:'140deg',scale:1.12,translate:'0 -22%',opacity:1,offset:.6},{rotate:'150deg',scale:.9,translate:'0 -95%',opacity:0}],{duration:SAFT_RUHIG?200:620,delay:200,easing:'ease-in-out',fill:'both'});
    a.onfinish=weg;a.oncancel=weg;
  },
  // Mühle zu: Die drei Steine springen nacheinander, je ein Ton, das Licht läuft durch die Reihe
  schliessen(L){
    const ich=this.mu.win===this.role()||!this.role();
    Klang.fein(ich?'muehle':'muehle_andere',{vol:ich?.95:.65,streu:0,start:.2});
    if(SAFT_RUHIG)return;
    L.forEach((i,n)=>{const el=this.stein(i);if(!el)return;
      el.animate([{translate:'0 0',scale:1},{translate:'0 -13%',scale:1.12,offset:.4},{translate:'0 0',scale:'1.06 .94',offset:.75},{translate:'0 0',scale:1}],{duration:300,delay:200+n*110,easing:'ease-out'});
      if(ich)setTimeout(()=>{if(game===gMu&&this.over)Regung.funken(el,{farben:['#ffd166','#fff3c4','#ffb35c'],n:7,dauer:620});},260+n*110);});
  },
  // Schicht über dem Brett: Siegreihe und kurze Ansage
  lage(bd){
    if($('mu-lage')&&$('mu-lage').parentNode||!bd.parentNode||!bd.parentNode.insertBefore)return;
    const l=document.createElement('div');l.id='mu-lage';l.className='bn-brett mulage';l.setAttribute('aria-hidden','true');
    l.innerHTML='<svg viewBox="0 0 300 300"><path id="mu-linie" d=""/></svg><div id="mu-ansage" class="muansage"></div>';bd.parentNode.insertBefore(l,bd.nextSibling);},
  linie(L){const p=$('mu-linie');if(!p||!p.setAttribute)return;
    if(!L||!L.length){p.setAttribute('d','');return;}
    const m=i=>[(i%3)*103+47,Math.floor(i/3)*103+47],[a,b]=[m(L[0]),m(L[2])],dx=Math.sign(b[0]-a[0])*26,dy=Math.sign(b[1]-a[1])*26;
    p.setAttribute('d','M'+(a[0]-dx)+' '+(a[1]-dy)+'L'+(b[0]+dx)+' '+(b[1]+dy));},
  ansage(t){const a=$('mu-ansage');if(!a)return;a.textContent=t;if(!t||!a.animate)return;
    a.animate([{opacity:0,transform:'scale(.7)'},{opacity:1,transform:'scale(1)',offset:.15},{opacity:1,transform:'scale(1)',offset:.75},{opacity:0,transform:'scale(1.05)'}],{duration:1200,easing:'ease-out',fill:'forwards'});},
  doMove(m,fuer){                                       // fuer: Rolle des abwesenden Gegners (fremdZug), sonst die eigene
    const b=this.mu.board,me=fuer||this.role();
    if(m.place!==undefined){b[m.place]=me;this.mu.placed[me]++;}
    else{b[m.from]='';b[m.to]=me;}
    this.sel=-1;
    for(const L of WINS){if(b[L[0]]===me&&b[L[1]]===me&&b[L[2]]===me){this.mu.win=me;this.mu.line=L;}}
    if(!this.mu.win)this.mu.turn=me==='H'?'J':'H';
    this.mu.seq++;
    this.checkDraw();                                   // v11.1: Sicherheitsnetz
    this.pub();this.stopTimer();this.render();
    if(this.mu.win)this.finish();
  },
  onSnap(){
    if(!this.role()){                                  // v16.9 Zuschauer: neuesten Stand eines Spielers übernehmen
      const st=this.paar().map(j=>players[j]).filter(g=>g&&g.id==='mu'&&g.mu&&(g.mu.gen||0)===this.gen)
        .sort((a,b)=>b.mu.seq-a.mu.seq);
      if(st[0]&&(st[0].mu.seq>this.mu.seq||(!this.mu.seq&&!st[0].mu.seq)))this.mu=JSON.parse(JSON.stringify(st[0].mu));
      this.checkReady();this.render();if(this.mu&&this.mu.win)this.finish();return;
    }
    const g=this.oppG();
    if(g&&g.mu&&this.mu){
      const gg=g.mu.gen||0;
      // v13.5 (Codex 2.2): Host-Brett ist Autorität — nur der JOINER folgt einer
      // höheren Generation. Vorher kaperte ein Joiner-Altzähler Brett und Runde.
      if(!this.chef()&&gg>this.gen){                     // v16.9: Chef des Duells statt Host
        this.gen=gg;this.mu=g.mu;this.sel=-1;this.myRdy=false;this.startedMu=false;
        this.over=!!this.mu.win;$('mu-ready').style.display='block';
      }else if(gg===this.gen&&(g.mu.seq>this.mu.seq||((!this.chef()||(!Array.isArray(g.st)&&!g.mu.seq))&&g.mu.seq===this.mu.seq&&(g.mu.turn!==this.mu.turn||g.mu.board.join()!==this.mu.board.join())))){
        // Gleicher Zug, anderes Brett oder anderer Beginner (neu geladen, Zug für den Abwesenden): der Chef des Duells gilt.
        // Vor dem ersten Stein folgt er einem Gerät mit v16.98 (ohne Feld st): Das kann nicht folgen, sonst wäre niemand oder jeder dran
        this.mu=g.mu;this.sel=-1;this.stopTimer();}
      // Stand der Partien: Wer neu geladen hat, übernimmt den vollständigeren vom anderen (Feld st, fehlt bei v16.98)
      if(gg===this.gen&&Array.isArray(g.st)&&!g.mu.win&&!this.mu.win&&g.st[0]+g.st[1]>this.stand.H+this.stand.J){this.stand.H=g.st[0]|0;this.stand.J=g.st[1]|0;}
      // Neu geladen mitten in der Partie: Sie läuft schon, also gleich wieder mitspielen statt noch einmal „Bereit“
      if(!this.myRdy&&gg===this.gen&&g.rdy===this.gen&&g.mu.seq>0&&!g.mu.win){this.myRdy=true;$('mu-ready').style.display='none';this.pub();}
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
  stopTimer(){this.timerOn=false;},
  // Zeitbalken für beide: Er läuft in der Farbe dessen, der dran ist. Die Uhr des anderen ist geschätzt (ab dem Eingang seines Zuges).
  balken(rest,wer,eilig){
    const b=$('mu-timerbar'),z=Math.round(Math.max(0,Math.min(1,rest))*200)/200;
    if(b._z!==z){b._z=z;if(b.style.setProperty)b.style.setProperty('--rest',z);}
    const k=(wer||'')+(eilig?' eilig':'');if(b._k!==k){b._k=k;b.className=k;}
  },
  tickTimer(){
    const t=performance.now(),dt=Math.max(0,t-this.uhrBild),luecke=dt>1000;this.uhrBild=t;
    if(!this.mu)return;
    if(this.uhrSeq!==this.mu.seq||!this.startedMu||luecke){this.uhrSeq=this.mu.seq;this.uhrT=t;this.tick=0;}   // neuer Zug; nach einer Bildlücke (App im Hintergrund) neu zählen
    if(t-this.fehltT>500){this.fehltT=t;this.fehlt();}
    if(this.weg){this.uhrT+=dt;this.deadline+=dt;return;}   // einer fehlt: die Uhr steht
    if(!this.startedMu||this.over){this.balken(this.over?0:1,'',false);return;}
    if(!this.timerOn){
      const ms=this.zugMs();this.balken(1-(t-this.uhrT)/ms,this.mu.turn,false);
      if(this.role()&&this.mu.turn!==this.role()&&!soloMode&&t-this.uhrT>ms+MU_WEG)this.fremdZug();
      return;}
    const rest=this.deadline-t;
    this.balken(rest/this.curMs,this.mu.turn,rest<1600);
    if(rest<1600&&rest>0&&this.tick<(rest<800?2:1)){this.tick=rest<800?2:1;Klang.fein('tick',{vol:.7,hoehe:rest<800?1.19:1,streu:0,sonst:()=>Klang.countdown(false)});}
    if(rest<=0){this.stopTimer();if(this.myTurn())this.autoMove();}
  },
  zugListe(me){const b=this.mu.board,l=[];           // alle erlaubten Züge einer Rolle
    if(this.phase()==='place')b.forEach((v,i)=>{if(!v&&!this.gesperrt(i))l.push({place:i});});
    else b.forEach((v,i)=>{if(v===me)for(const z of this.ADJ[i])if(!b[z])l.push({from:i,to:z});});
    return l;},
  // Der andere ist weg (App gewechselt, Netz fort): Nach seiner Zugzeit und zwanzig Sekunden (ruhiger Weg gemessen: Antwort nach höchstens 4,8 s) zieht der Zufall für ihn, sonst stünde die Partie
  fremdZug(){const l=this.zugListe(this.oppRole());if(!l.length)return;
    toast(nameOf(this.oppJid())+' ist gerade weg. Zufallszug!');this.doMove(l[Math.floor(Math.random()*l.length)],this.oppRole());this.maybeStartTimer();},
  autoMove(){
    const l=this.zugListe(this.role());
    if(l.length){toast('⏱ Zeit um: Zufallszug!');this.doMove(l[Math.floor(Math.random()*l.length)]);return;}
    toast('Kein Zug möglich. '+nameOf(this.oppJid())+' ist dran.');   // Blockade: aussetzen (kommt auf diesem Brett nicht vor)
    this.sel=-1;this.mu.turn=this.oppRole();this.mu.seq++;
    this.checkDraw();                                   // v11.1: Aussetzen zählt mit
    this.pub();this.stopTimer();this.render();
    if(this.mu.win)this.finish();
  },
  render(){
    if(!this.mu)return;
    const b=this.mu.board;
    // v16.2: jeder Zug (eigener wie fremder) klingt · neu gesetzter Stein ploppt
    const sig=b.join(',');
    let von=-1,auf=-1;
    if(this._sig!==undefined&&sig!==this._sig){
      this._neu=b.map((v,i)=>v&&this._alt[i]!==v);
      const weg=b.map((v,i)=>!v&&this._alt[i]?i:-1).filter(i=>i>=0),da=b.map((v,i)=>this._neu[i]?i:-1).filter(i=>i>=0);
      if(weg.length===1&&da.length===1&&this._alt[weg[0]]===b[da[0]])von=weg[0];   // geschoben: der Stein rutscht sichtbar
      this._letzt=da.length===1?da[0]:-1;
      if(da.length===1&&weg.length<2){auf=da[0];this._gesehen=this.mu.seq;}   // genau ein Zug: Bild und Ton; ein nachgeladener Stand kommt still
    }
    else this._neu=null;
    if(this.mu.seq===6&&this.startedMu&&this._phase===5&&!this.mu.win){this.ansage('Jetzt schieben!');Klang.fein('wechsel',{vol:.7,streu:0,start:.25});}
    if(this.mu.seq===2&&this._phase===1&&this.startedMu)this.deckelAuf();
    this._phase=this.mu.seq;
    this._alt=b.slice();this._sig=sig;
    duellFarbenSetzen($('g-mu'));
    const dran=this.myTurn(),schieben=dran&&this.phase()==='move',felder=document.querySelectorAll('#mu-board .mucell');
    felder.forEach((c,i)=>{
      const v=b[i];
      // v16.4: gezeichnete Steine (SVG) statt Schriftzeichen — überall gleich dick und mittig
      if(c._v!==v){c._v=v;c.innerHTML=!v?'':(v==='H'
        ?'<svg viewBox="0 0 40 40" class="mustein"><path class="mulicht" d="M13 13 L27 27 M27 13 L13 27"/><path d="M13 13 L27 27 M27 13 L13 27"/></svg>'
        :'<svg viewBox="0 0 40 40" class="mustein"><circle class="mulicht" cx="20" cy="20" r="8.6"/><circle cx="20" cy="20" r="8.6"/></svg>');
        c.setAttribute('aria-label',!v?'leer':(v==='H'?'✕':'◯'));}
      c.className='mucell'+(v?' '+v:'');
      if(this.sel===i)c.classList.add('sel');
      if(this.sel>=0&&!v&&this.adj(this.sel,i))c.classList.add('can');   // legale Zielfelder zeigen
      if(this.mu.line&&this.mu.line.includes(i))c.classList.add('win');
      if(v&&i===this._letzt&&this.mu.seq>0&&!this.mu.win&&v!==this.role())c.classList.add('letzt');   // letzter Zug des anderen
      if(!v&&this.gesperrt(i)&&!this.mu.win)c.classList.add('zu');
      if(schieben&&this.sel<0&&v===this.role()&&this.ADJ[i].some(z=>!b[z]))c.classList.add('zieh');
      if(!dran&&!this.mu.win)c.classList.add('dim');
    });
    if(auf>=0){if(von>=0&&!this.gezogen)this.rutschen(auf,von,felder,b[auf]);else this.aufsetzen(auf,b[auf],von>=0);}
    const info=$('mu-info');
    const sym=this.role()==='H'?'✕':'◯';
    const oppName2=nameOf(this.oppJid());
    if(!this.role()){info.textContent=this.mu.win?'':(this.startedMu?nameOf(this.jidVon(this.mu.turn))+' ist dran …':'Gleich geht es los …');}   // v16.9 Zuschauer
    else if(this.mu.win)info.textContent='';
    else if(!this.startedMu)info.textContent=this.myRdy?'Warte auf '+oppName2+' …':'Du spielst '+sym+'. Bereit?';
    else if(typeof HAELFTE!=='undefined'&&HAELFTE)info.textContent=nameOf(this.jidVon(this.mu.turn))+' ('+(this.mu.turn==='H'?'✕':'◯')+') ist dran: '+(this.mu.placed[this.mu.turn]<3?'Leg':'Schieb')+' einen Stein!';   // ein Brett für beide: Name statt „Du“
    else if(this.myTurn())info.textContent=this.phase()==='place'
      ?'Du ('+sym+') bist dran: Leg einen Stein!':'Du ('+sym+') bist dran: Schieb einen Stein!';
    else info.textContent=oppName2+' ist dran. Du spielst '+sym;
    // fein C6: Zähler der eigenen Steine in der Lege-Phase (Zuschauer sehen den alten Satz)
    const rest=this.role()?3-(this.mu.placed[this.role()]||0):-1;
    const uebrig=MU_MAXZUG-this.mu.seq,h=$('mu-hint'),t=this.mu.win?'':this.phase()==='place'
      ?(this.mu.seq<2?'Die Mitte ist für die ersten zwei Steine zu. Drei in einer Reihe gewinnen.'
        :rest>0?'Noch '+rest+(rest===1?' Stein':' Steine')+' setzen. Drei in einer Reihe gewinnen.'
        :rest===0?'Alle deine Steine liegen. Gleich wird geschoben.':'Jeder legt 3 Steine. Drei in einer Reihe gewinnen.')
      :uebrig<=6?(uebrig===1?'Letzter Zug!':'Noch '+uebrig+' Züge, dann ist es unentschieden.')
      :'Schieb einen Stein auf ein freies Nachbarfeld. Nie schräg. Die Zeit wird knapper!';
    if(h.textContent!==t)h.textContent=t;
  },
  finish(){
    if(this.over)return;this.over=true;this.stopTimer();this.render();this.linie(this.mu.line);
    if(this.mu.win!=='D'&&this._gesehen===this.mu.seq)this.schliessen(this.mu.line);   // nur wer den letzten Zug gesehen hat, nicht nach Neuladen
    if(this.mu.win==='D'){                              // v11.1: Unentschieden-Netz
      duellEnde(null);
      setTimeout(()=>{if(game===gMu)showOverlay('🤝 Unentschieden!',
        'Keiner hat drei in einer Reihe. '+this.standText(),null,{art:'gleich',stand:this.standListe()});},700);
      return;                                           // Starter bleibt für die nächste Runde
    }
    this.serie={paar:this.paar().slice().sort().join(),jid:this.jidVon(this.mu.win==='H'?'J':'H')};
    this.stand[this.mu.win]++;
    const sj=this.jidVon(this.mu.win);duellEnde(sj);   // v16.9
    setTimeout(()=>{if(game===gMu)showOverlay(sj===myJid?'🏆 Du gewinnst!':'✨ '+nameOf(sj)+' gewinnt!',
      'Drei in einer Reihe! '+this.standText(),null,{stand:this.standListe()});},1100);
  },
  standListe(){return [{j:this.ids[0],p:this.stand.H},{j:this.ids[1],p:this.stand.J}];},
  standText(){const n=i=>this.ids[i]===myJid?'Du':nameOf(this.ids[i]);return 'Stand: '+n(0)+' '+this.stand.H+', '+n(1)+' '+this.stand.J+'.';},
  // Ein Spieler fehlt im Raum mit drei oder mehr (zu zweit führt der Kern ins Menü). Der Kern sagt es nur dem Gastgeber, darum sieht
  // jedes Gerät selbst in die Raumliste. Er kann wiederkommen, dann geht es weiter. (Muster schach.js)
  fehlt(){
    if(this.over||!this.mu||this.mu.win||(typeof paarAktiv==='function'&&paarAktiv()))return;
    const da=orderIds(),t=performance.now();
    if(this.ids.every(j=>da.includes(j))){if(this.weg===-1)$('overlay').classList.remove('active');this.weg=0;return;}
    if(!this.weg)this.weg=t||1;
    else if(this.weg>0&&t-this.weg>4000){this.weg=-1;showOverlay('✨ Spiel beendet',this.role()?'Dein Gegner hat den Raum verlassen.':'Ein Spieler hat den Raum verlassen.');}
  },
  onLeave(jid){                                        // nur im Paarbetrieb; sonst fehlt()
    if(typeof paarAktiv!=='function'||!paarAktiv()||(jid!=null&&!this.ids.includes(jid)))return;
    this.over=true;this.stopTimer();showOverlay('✨ Spiel beendet',this.role()?'Dein Gegner hat den Raum verlassen.':'Ein Spieler hat den Raum verlassen.');},
  destroy(){if(this.raf)cancelAnimationFrame(this.raf);this.raf=0;this.stopTimer();
    $('mu-ready').style.display='none';}
};
$('mu-ready').onclick=()=>gMu.ready();

registerGame('mu',gMu);
/* ── Bot der Mühle (22.12.2026, vorher in solo.js) ──────────────────────────────────────────────────────────────────────
   Das Brett ist klein genug, um jede Stellung vorab auszurechnen (muWerte). Die Stufe entscheidet, wie oft der Bot hinsieht:
   sieht: eigene Dreierreihe · blockt: vermeidet Züge, nach denen das Kind sofort gewinnt · tief: zieht nach der Rechnung.
   Vorher war Kuno (Stufe 2) schwerer als Flinka (3) und Robo (4). Gemessen mit _tests/mu_sim.js. */
const MU_BOT={1:{sieht:.55,blockt:.25,tief:0},2:{sieht:.85,blockt:.6,tief:.1},3:{sieht:.95,blockt:.75,tief:.15},4:{sieht:1,blockt:.9,tief:.3},5:{sieht:1,blockt:.98,tief:.42}};
let muWerteKarte=null;
// Wert je Stellung aus Sicht dessen, der zieht: +n gewinnt in n Zügen, −n verliert, 0 offen. Schlüssel: Brett (x ich, o der andere) | Steine
function muDrei(b,p){return WINS.some(L=>b[L[0]]===p&&b[L[1]]===p&&b[L[2]]===p);}
function muDreh(b){let r='';for(const c of b)r+=c==='x'?'o':c==='o'?'x':'.';return r;}
function muFolgen(b,n){const r=[],setz=(z,i,j)=>{let a='';for(let k=0;k<9;k++)a+=k===i?'x':k===j?'.':b[k];r.push({z,sieg:muDrei(a,'x'),k:muDreh(a)+'|'+Math.min(6,n+1)});};
  if(n<6){for(let i=0;i<9;i++)if(b[i]==='.')setz({place:i},i,-1);}
  else for(let i=0;i<9;i++)if(b[i]==='x')for(const j of gMu.ADJ[i])if(b[j]==='.')setz({from:i,to:j},j,i);
  return r;}
function muWerte(){
  if(muWerteKarte)return muWerteKarte;
  const S=new Map([['.........|0',0]]),F=new Map(),Q=['.........|0'];
  for(let q=0;q<Q.length;q++){const [b,n]=Q[q].split('|'),f=muFolgen(b,+n);F.set(Q[q],f);
    if(f.some(x=>x.sieg))S.set(Q[q],1);
    for(const x of f)if(!x.sieg&&!S.has(x.k)){S.set(x.k,0);Q.push(x.k);}}
  for(let d=2,still=0;still<2;d++){const neu=[];
    for(const k of Q){if(S.get(k))continue;let gut=false,alle=true,max=0;
      for(const x of F.get(k)){const v=S.get(x.k);if(v===1-d)gut=true;if(v<=0)alle=false;else if(v>max)max=v;}
      if(gut)neu.push([k,d]);else if(alle&&max===d-1)neu.push([k,-d]);}
    neu.forEach(([k,v])=>S.set(k,v));still=neu.length?0:still+1;}
  return muWerteKarte=S;}
// Zug für die Rolle „wer“ im Zustand mu, gespielt wie Stufe P
function muBotWahl(mu,wer,P){
  let b='';for(const v of mu.board)b+=!v?'.':v===wer?'x':'o';
  const n=mu.placed.H+mu.placed.J,S=muWerte();
  let z=muFolgen(b,Math.min(6,n)).filter(x=>!(n<2&&x.z.place===MU_MITTE));if(!z.length)return null;
  const w=x=>S.get(x.k);
  if(Math.random()<P.sieht){const s=z.find(x=>x.sieg);if(s)return s.z;}
  if(Math.random()<P.blockt){const s=z.filter(x=>x.sieg||w(x)!==1);if(s.length)z=s;}
  if(Math.random()<P.tief){const g=x=>x.sieg?999:w(x)<0?500+w(x):w(x)===0?0:w(x)-500,m=Math.max(...z.map(g));z=z.filter(x=>g(x)===m);}
  return z[Math.floor(Math.random()*z.length)].z;}
function botMuZug(t){
  const m=botMerk,g=gMu;if(!g.mu)return;
  if(m.muGen!==g.gen){m.muGen=g.gen;m.muDenk=0;botUp({id:'mu',mu:g.mu,rdy:g.gen});return;}   // neue Runde: bereit
  if(!g.startedMu||g.over||g.mu.win||g.mu.turn!=='J')return;   // der Bot ist immer der zweite Spieler (roster[1])
  if(!m.muDenk){m.muDenk=t+Math.min(botRnd(...botP().denkMs),g.zugMs()-300);return;}   // nie länger, als ein Kind Zeit hätte
  if(t<m.muDenk)return;m.muDenk=0;
  const mu=JSON.parse(JSON.stringify(g.mu)),z=muBotWahl(mu,'J',MU_BOT[soloStufe]||MU_BOT[2]);
  if(!z)mu.turn='H';
  else{if(z.place!==undefined){mu.board[z.place]='J';mu.placed.J++;}else{mu.board[z.from]='';mu.board[z.to]='J';}
    for(const L of WINS)if(L.every(i=>mu.board[i]==='J')){mu.win='J';mu.line=L;}
    if(!mu.win)mu.turn='H';}
  mu.seq++;if(!mu.win&&mu.seq>=MU_MAXZUG){mu.win='D';mu.line=[];}
  botUp({id:'mu',mu,rdy:g.gen});
}
