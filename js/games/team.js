/* ════════════════ SPIEL 3 · TEAM-RACE (2–4 · Koop) ══════════
   Ziel = 20 × Spielerzahl · Level 1 = 120 s, Limit Level 8.
   22.12.2026: Bis v16.98 sank die Zeit je Level um 15 s bis auf 15 s für 20 Aufgaben je Kind. Level 7 und 8 waren damit unmöglich
   (gemessen mit _tests/team_sim.js). Level 1 bis 3 sind unverändert, danach fällt die Zeit flacher. Scheitert ein Team, bleibt es
   im Level und bekommt je Versuch 15 s mehr (höchstens 60), statt wieder bei Level 1 zu beginnen.
   Zusatzfelder im Zustand g (dürfen fehlen, v16.98 kennt sie nicht): f kann das alles · rn Level läuft · vom Gastgeber: z Ziel, cr Team,
   se Beiträge, h Zusatzzeit-Stufe, en Frist. Ist ein Gerät ohne f im Raum, gilt „zurück auf Level 1“ für alle. */
const TEAM_MAXLVL=8;
const TEAM_S=[120,105,90,80,70,60,52,45],TEAM_HILFE=15,TEAM_STILL=8000;   // TEAM_STILL: so lange nach Zeitende wartet das Team auf ein stummes Gerät
const teamMs=lvl=>TEAM_S[Math.max(1,Math.min(TEAM_MAXLVL,lvl))-1]*1000;
// ── Bild: ein kleiner Dampfzug in den Bergen, jedes Kind ein Wagen in seiner Farbe. Reine Anzeige, Regeln und Netz kennen sie nicht. ──
const TEAM_LEITER=[0,2,4,7,9,12,14,16];                  // Serie: jede richtige Antwort eine Stufe höher (Halbtöne)
const TEAM_LOK='<svg viewBox="0 0 72 48" aria-hidden="true"><path d="M3 9h25v4H3z" fill="#2a1712"/><path d="M6 12h19v24H6z" fill="#c4472f"/><path d="M10 16h11v9H10z" fill="#ffe9a8"/><path d="M25 18h31q6 0 6 9t-6 9H25z" fill="#1f7f86"/><path d="M25 19.500h31q3 0 4 3H25z" fill="#63c5c6" opacity=".8"/>'
  +'<path d="M36 18h3v18h-3zM49 18h3v18h-3z" fill="#e9b949"/><path class="schlot" d="M47 4h11l-2.5 5v10h-6V9z" fill="#7a3b2a"/><path d="M46 3h13v3H46z" fill="#e9b949"/><path d="M32 18q0-7 4.5-7t4.5 7z" fill="#e9b949"/><circle cx="62" cy="24" r="3.5" fill="#fff3c4"/><path d="M4 35h60l6 9H60l-4-4H4z" fill="#2a1712"/>'
  +[[14,39,8],[34,39,8],[52,41,6]].map(q=>'<g class="rad"><circle cx="'+q[0]+'" cy="'+q[1]+'" r="'+q[2]+'" fill="#e9b949"/><circle cx="'+q[0]+'" cy="'+q[1]+'" r="'+(q[2]-2)+'" fill="#5b2a1e"/><path d="M'+(q[0]-q[2]+2)+' '+q[1]+'h'+(2*q[2]-4)+'M'+q[0]+' '+(q[1]-q[2]+2)+'v'+(2*q[2]-4)+'" stroke="#e9b949" stroke-width="1.6"/></g>').join('')+'</svg>';
// Landschaft am Abend, einmal gemalt: hinten Himmel und Berge (steht), vorn Hügel mit Dorf (wandert mit dem Zug)
function teamLand(){
  const G=$('g-team');if(!G||!G.prepend||G.querySelector('.tmland'))return;
  const L=document.createElement('div');L.className='tmland';L.setAttribute('aria-hidden','true');
  let s=11;const z=()=>(s=s*16807%2147483647)/2147483647;
  const bau=(w,k,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;c.className=k;L.appendChild(c);return c.getContext('2d');};
  const v=(x,a,b,...f)=>{const g=x.createLinearGradient(0,a,0,b);f.forEach((q,i)=>g.addColorStop(i/(f.length-1),q));return g;};
  const kamm=(x,w,y,h,n,f)=>{x.fillStyle=f;x.beginPath();x.moveTo(0,720);let px=0,py=y+z()*h;x.lineTo(0,py);for(let i=1;i<=n;i++){const nx=w*i/n,ny=y+(i%2?0:h)*(.55+.45*z());x.lineTo((px+nx)/2+(z()-.5)*30,(py+ny)/2+(z()-.5)*18);x.lineTo(nx,ny);px=nx;py=ny;}x.lineTo(w,720);x.fill();};
  const x=bau(960,'fern',720);if(!x||!x.createLinearGradient)return;
  x.fillStyle=v(x,0,430,'#141a3c','#3a3468','#8a4f72','#d98560');x.fillRect(0,0,960,720);
  for(let i=0;i<70;i++){x.globalAlpha=.2+.5*z();x.fillStyle='#fff';x.fillRect(z()*960,z()*170,1.6,1.6);}x.globalAlpha=1;
  const m=x.createRadialGradient(250,330,10,250,330,330);m.addColorStop(0,'rgba(255,214,150,.75)');m.addColorStop(.3,'rgba(255,180,120,.28)');m.addColorStop(1,'rgba(255,170,120,0)');x.fillStyle=m;x.fillRect(0,0,960,660);
  kamm(x,960,215,85,11,v(x,200,480,'#6a4a78','#4a3a68'));kamm(x,960,310,70,9,v(x,280,560,'#443766','#2b2a52'));
  x.fillStyle=v(x,0,720,'rgba(8,10,28,.45)','rgba(8,10,28,.12)','rgba(8,10,28,.45)');x.fillRect(0,0,960,720);
  const y=bau(1300,'nah',350);y.translate(0,-370);       // nur der untere Teil bewegt sich: vordere Hügel mit Tannen und Fenstern
  const huegel=(a,b,p,f)=>{const h=q=>a+b*Math.sin(q/p)+b*.5*Math.sin(q/p*2.3+1);y.fillStyle=f;y.beginPath();y.moveTo(0,720);for(let q=0;q<=1300;q+=10)y.lineTo(q,h(q));y.lineTo(1300,720);y.fill();return h;};
  const h1=huegel(430,34,150,v(y,390,720,'#23344f','#142238'));
  for(let i=0;i<90;i++){const q=z()*1300,g=12+z()*20,b=h1(q)+4;y.fillStyle=z()<.5?'#1b2b45':'#16253c';y.beginPath();y.moveTo(q-g*.32,b);y.lineTo(q,b-g);y.lineTo(q+g*.32,b);y.fill();}
  for(const d of [180,620,1040])for(let i=0;i<6;i++){const q=d+i*21+z()*8,b=h1(q)+16+z()*10,w=13+z()*5;y.fillStyle='#0f1a2e';y.fillRect(q,b-11,w,13);y.beginPath();y.moveTo(q-3,b-11);y.lineTo(q+w/2,b-20);y.lineTo(q+w+3,b-11);y.fill();y.fillStyle='#ffd98a';y.fillRect(q+3,b-7,3,4);if(z()<.6)y.fillRect(q+w-6,b-7,3,4);}
  huegel(545,26,210,v(y,510,720,'#13243a','#0a1524'));
  G.prepend(L);
}
const gTeam={
  buehne:'form',title:'🤝 Team-Race',usesReady:true,
  level:1,tg:0,cur:null,c:0,fin:false,start:0,run:false,raf:0,ended:false,goal:40,
  myRdy:false,goDone:false,goSent:false,hilfe:0,falsch:0,folge:0,umSeit:0,
  neu(j){if(j===myJid||j==='bot')return true;const g=players[j];return !!(g&&g.id==='team'&&g.f);},
  alleNeu(){return roster.every(([j])=>this.neu(j));},
  init(){teamLand();this.tg++;if(typeof botTeam==='function')botTeam=botTeamZug;   // der Bot steht unten in dieser Datei (solo.js ruft botTeam)
    if((this.level===1||this.alleinAlt==null)&&typeof soloAllein!=='undefined'&&soloAllein)this.alleinAlt=soloMem().best.teamLvl||0;   // v16.55: Bestmarke vor dem Anlauf (soloWatch bucht schon beim Aufstieg)
    this.initLevel();},
  initLevel(){
    // v13.5 (Codex 2.6): Level-Besetzung + Namen EINFRIEREN — wer geht, nimmt
    // sein Erarbeitetes nicht mehr mit, und das Ziel passt zur Besetzung.
    this.crew=roster.map(([j])=>j);
    this.crewNames={};roster.forEach(([j,n])=>this.crewNames[j]=n);
    this.seen={};                                      // letzter bekannter Beitrag je Spieler
    this.goal=20*Math.max((typeof soloAllein!=='undefined'&&soloAllein)?1:2,this.crew.length);   // v16.55: allein 20 Aufgaben je Level (je Kopf wie zu zweit)
    this.c=0;this.fin=false;this.run=false;this.ended=false;
    this.myRdy=false;this.goDone=false;this.goSent=false;this.deadline=0;
    this.falsch=0;this.folge=0;this.umSeit=0;this.sek=99;this.chips='';
    this.zugSig='';this.balken=-1;this.sah=null;this.heiz={};this.dampfT=0;   // nur Anzeige: gebauter Zug, zuletzt gesehener Stand, wer wann geheizt hat
    this.aufgabe();
    $('team-msg').textContent='';
    $('team-lvl').textContent='Level '+this.level+(this.hilfe?' (+'+this.hilfe*TEAM_HILFE+' s)':'');
    $('team-ready').style.display='block';$('g-team').classList.add('tmvor');
    this.renderCount();
    const i=$('team-input');i.disabled=true;i.value='';
    this.pub();
    if(this.raf)cancelAnimationFrame(this.raf);
    const loop=()=>{this.tick();this.raf=requestAnimationFrame(loop);};this.raf=requestAnimationFrame(loop);
  },
  ready(){
    if(this.myRdy)return;this.myRdy=true;
    $('team-ready').style.display='none';
    this.warten();
    this.pub();this.checkRdy();
  },
  aufgabe(){this.cur=nextProblem();this.falsch=0;$('team-problem').textContent=this.cur.text;},
  warten(){                                            // sagt, auf wen das Team noch wartet
    if(!this.myRdy||this.goDone)return;
    const w=roster.map(([j])=>j).filter(j=>!this.rdyOf(j)).map(j=>nameOf(j));
    this.meldung(w.length?'Warte auf '+(w.length>2?w.length+' Kinder':w.join(' und '))+' …':'Gleich geht es los …','var(--muted)');},
  meldung(t,f){const m=$('team-msg');if(m.textContent!==t)m.textContent=t;m.style.color=f;},
  rdyOf(jid){
    if(jid===myJid)return this.myRdy;
    const g=this.gOf(jid);return !!(g&&g.rdy===this.level);
  },
  checkRdy(){
    if(!isHost||this.goSent)return;
    // v13.8 (Codex 2.6b): der Host legt EINE serverzeitbasierte Level-Deadline
    // fest — vorher startete jedes Gerät sein 120-s-Fenster nach eigenem
    // ctrl-Empfang + lokalem Countdown (Poll-Latenz verschob die Fenster).
    if(roster.every(([jid])=>this.rdyOf(jid))){this.goSent=true;
      publishCtrl({c:'go',ende:srvNow()+3000+this.ms()});}   // 3000 ≈ Countdown (4×700) + Puffer
  },
  onGo(c){
    if(this.goDone)return;this.goDone=true;$('g-team').classList.remove('tmvor');
    this.deadline=(c&&c.ende)||0;                      // gemeinsames Levelende (srv-Zeit)
    $('team-ready').style.display='none';
    $('team-msg').textContent='';
    this.pub();                                        // rn: Nachzügler erkennen daran, dass das Level läuft
    runCountdown(()=>{if(game===gTeam)this.go();});
  },
  go(){this.start=now();this.run=true;const i=$('team-input');i.disabled=false;i.focus();},
  pub(){const g={id:'team',tg:this.tg,lvl:this.level,c:this.c,fin:this.fin,rdy:this.myRdy?this.level:0,f:1,rn:this.goDone?1:0};
    if(isHost){g.z=this.goal;g.cr=this.crew.slice();g.se={...this.seen};g.h=this.hilfe;g.en=this.deadline;}
    publishG(g);},
  ms(){return teamMs(this.level)+this.hilfe*TEAM_HILFE*1000;},
  left(){
    if(this.run&&this.deadline)return Math.max(0,this.deadline-srvNow());   // v13.8: EIN Ende für alle
    return this.run?Math.max(0,this.ms()-(now()-this.start)):this.ms();     // Fallback (Nachzügler ohne ctrl-Payload)
  },
  gOf(jid){const g=jid===myJid?myG:players[jid];
    return (g&&g.id==='team'&&g.tg===this.tg&&g.lvl===this.level)?g:null;},
  // Beitrag eines Kindes: Er wächst nur (v13.5: übersteht den Austritt; seit 22.12. auch das Neuladen)
  beitrag(j){const g=this.gOf(j),s=this.seen||(this.seen={});if(g&&(g.c||0)>(s[j]||0))s[j]=g.c;return s[j]||0;},
  total(){let s=0;for(const j of (this.crew||[]))s+=this.beitrag(j);return s;},
  // Geht ein Kind, sinkt das Ziel um das, was ihm noch fehlte; kommt es wieder, gilt das alte Ziel
  ziel(){const c=this.crew||[],da=roster.map(r=>r[0]);if(!this.alleNeu())return this.goal;
    return this.goal-c.filter(j=>!da.includes(j)).reduce((s,j)=>s+Math.max(0,20-this.beitrag(j)),0);},
  allFin(){if(this.umSeit&&now()-this.umSeit>TEAM_STILL)return true;   // ein schlafendes Gerät hält das Team nicht auf
    return (this.crew||[]).every(j=>{const g=this.gOf(j);
    return g?g.fin:true;});},                          // v13.5: Abwesende blockieren das Levelende nicht
  // Wer während des Levels dazukommt, hilft mit; das Ziel bleibt
  dazu(){if(!this.alleNeu())return;roster.forEach(([j,n])=>{if(this.crew&&!this.crew.includes(j)&&this.gOf(j)){this.crew.push(j);this.crewNames[j]=n;}});},
  tick(){
    const l=this.left();
    const sec=Math.ceil(l/1000),i=$('team-input');
    const br=Math.round(Math.min(100,100*l/this.ms())*4)/4;if(br!==this.balken){this.balken=br;$('team-timerbar').style.width=br+'%';}   // nur wenn sich ein Punkt bewegt: sonst rechnet der Browser in jedem Bild das Layout neu
    if(sec!==this.sek){this.sek=sec;$('team-time').textContent=Math.floor(sec/60)+':'+('0'+(sec%60)).slice(-2);
      const eng=this.run&&!this.ended&&sec<=10;$('g-team').classList.toggle('tmknapp',eng);if(eng&&sec>0&&sec<=5&&!this.fin){Klang.fein('tick',{hoehe:1+(5-sec)*.05,streu:0,sonst:()=>Klang.countdown(false)});Regung.los($('team-time'),'puls',{dauer:300});}}
    if(this.run&&!this.fin&&this.cur&&i.value===String(this.cur.ans))this.submit();   // richtig getippt zählt sofort, ohne ✓
    if(this.run&&l<=0&&!this.fin&&!this.ended){
      this.fin=true;this.umSeit=now();$('team-input').disabled=true;
      this.meldung('⏱ Zeit um! Warte aufs Team …','var(--warn)');this.bremst();
      this.pub();this.judge();
    }else if(this.fin&&!this.ended&&this.umSeit&&now()-this.umSeit>TEAM_STILL)this.judge();
  },
  submit(){
    if(!this.run||this.fin||this.ended)return;
    const i=$('team-input');const v=parseInt(i.value,10);
    if(isNaN(v))return;
    if(v===this.cur.ans){
      this.c++;this.folge++;i.value='';this.treffer(this.cur);
      this.meldung(this.folge>=5?'✓ '+this.folge+' in Folge!':'✓',this.folge>=5?'var(--gold)':'var(--ok)');BotFig.punkt(myJid);
      this.pub();this.renderCount();this.judge();
      if(!this.ended)this.aufgabe();
    }else{
      this.falsch++;this.folge=0;Klang.fein(this.falsch>=2?'loesung':'daneben',{sonst:()=>Klang.daneben()});
      // Beim zweiten Mal die Lösung zeigen und weiter: Niemand hängt an einer Aufgabe fest
      if(this.falsch>=2){const t=this.cur.text+' = '+this.cur.ans;this.aufgabe();this.meldung(t,'var(--text)');Regung.los($('team-msg'),'drehen');Regung.los($('team-problem'),'drehen');}
      else this.meldung('✗ Noch einmal!','var(--warn)');
      i.classList.remove('shake');void i.offsetWidth;i.classList.add('shake');i.value='';
    }
  },
  onSnap(){
    // Aufholen, falls andere schon im nächsten Level sind
    for(const [jid] of roster){
      if(jid===myJid)continue;
      const g=players[jid];
      if(g&&g.id==='team'&&typeof g.tg==='number'&&g.tg>this.tg){
        // Nachzügler-Aufholen: Bereit-Gate überspringen, die anderen laufen schon
        const lief=this.goDone,frist=this.deadline,H=players['0'];   // „go“ kann vor dem Zustand angekommen sein
        this.tg=g.tg;this.level=g.lvl;this.hilfe=(players['0']&&players['0'].h)|0;this.initLevel();
        if(g.f&&!g.rn&&!lief)return;                            // das Level läuft noch nicht: ganz normal „Bereit“
        this.deadline=(H&&H.id==='team'&&H.tg===g.tg&&H.en)||(lief?frist:0);
        this.myRdy=true;this.goDone=true;$('team-ready').style.display='none';$('g-team').classList.remove('tmvor');
        this.pub();
        runCountdown(()=>{if(game===gTeam)this.go();});
        return;
      }
    }
    const h=isHost?null:players['0'];
    if(h&&h.id==='team'&&h.f&&h.tg===this.tg&&!this.ended){   // der Gastgeber weiß, was gilt
      if(h.lvl!==this.level&&!this.run){this.level=h.lvl;this.hilfe=h.h|0;this.initLevel();return;}
      if(h.lvl===this.level){
        if((h.h|0)!==this.hilfe&&!this.goDone){this.hilfe=h.h|0;$('team-lvl').textContent='Level '+this.level+(this.hilfe?' (+'+this.hilfe*TEAM_HILFE+' s)':'');}
        if(h.z&&h.z!==this.goal)this.goal=h.z;
        if(Array.isArray(h.cr)&&h.cr.some(j=>!this.crew.includes(j)))this.crew=h.cr.concat(this.crew.filter(j=>!h.cr.includes(j)));
        if(h.cr&&!h.cr.includes(myJid)&&this.crew.length>h.cr.length+1)this.crew=h.cr.concat([myJid]);
        if(h.se)for(const j in h.se)if((h.se[j]|0)>(this.seen[j]||0))this.seen[j]=h.se[j]|0;
        if((this.seen[myJid]||0)>this.c){this.c=this.seen[myJid];this.pub();}   // neu geladen: der eigene Beitrag ist noch da
      }
    }
    this.dazu();this.warten();
    if(isHost&&!this.ended){                             // neu geladen (Zähler kleiner als bekannt) oder dazugekommen: einmal sagen, was gilt
      this.total();const s=this.tg+'|'+this.crew.join()+'|'+this.crew.filter(j=>{const g=this.gOf(j);return g&&(g.c||0)<(this.seen[j]||0);}).map(j=>j+this.seen[j]).join();
      if(s!==this.gesagt){this.gesagt=s;this.pub();return;}}   // pub ruft onSnap erneut auf, dort geht es weiter
    this.checkRdy();this.renderCount();this.judge();
  },
  renderCount(){
    const tot=this.total(),ziel=this.ziel();
    if(this._tot!==undefined&&tot>this._tot){const c=$('team-count');c.classList.remove('plopp');void c.offsetWidth;c.classList.add('plopp');}
    this._tot=tot;
    $('team-count').textContent=tot+' / '+ziel;$('team-count').classList.toggle('tmgleich',tot>0&&ziel-tot<=5);
    this.zugZeigen(tot,ziel);
    $('team-split').textContent=(this.crew||[]).map(jid=>{
      const nm=jid===myJid?'Du':(this.crewNames&&this.crewNames[jid])||nameOf(jid);
      return nm+': '+this.beitrag(jid);   // v13.5: Ausgetretene behalten ihren Beitrag sichtbar
    }).join(', ');
    this.namen();
  },
  // Gemeinsame Bahn: Jeder Beitrag färbt ein Stück Schiene, darüber fährt der Zug mit einem Wagen je Kind. Einmal gebaut, dann nur bewegt.
  zugZeigen(tot,ziel){
    const B=$('team-bahn'),c=this.crew||[];if(!B||!B.querySelector||!B.style.setProperty)return;
    const sig=this.tg+'|'+c.join();
    if(sig!==this.zugSig){this.zugSig=sig;
      B.style.setProperty('--n',c.length);$('g-team').classList.toggle('tmlang',c.length>4);
      B.innerHTML='<div class="tmgleis">'+c.map(j=>'<div class="tseg" style="width:0;background:'+colorOf(j)+'"></div>').join('')+'</div>'+[25,50,75].map(p=>'<i class="tmsig" style="--p:'+p/100+'"></i>').join('')
        +'<i class="tmhalt"></i><div class="tmlauf"><div class="tmzug">'+c.slice().reverse().map(j=>{const n=j===myJid?'Du':(this.crewNames&&this.crewNames[j])||nameOf(j);
          return '<div class="wagen'+(j===myJid?' ich':'')+'" data-j="'+esc(j)+'" style="--f:'+colorOf(j)+'"><b>'+esc((String(n).match(/[\p{L}\p{N}]/u)||['?'])[0].toUpperCase())+'</b><i class="rad"></i><i class="rad zwei"></i></div>';}).join('')
        +'<div class="lok">'+TEAM_LOK+'</div></div></div>';}
    const p=ziel>0?Math.min(1,tot/ziel):0,da=roster.map(r=>r[0]);
    [...B.querySelectorAll('.tseg')].forEach((e,i)=>{e.style.width=(ziel>0?100*this.beitrag(c[i])/ziel:0)+'%';});
    B.style.setProperty('--w',p);B.querySelectorAll('.wagen').forEach(w=>w.classList.toggle('weg',!da.includes(w.dataset.j)));
    [...B.querySelectorAll('.tmsig')].forEach((e,i)=>e.classList.toggle('frei',p>=(i+1)/4));
    B.classList.toggle('nah',tot>0&&ziel-tot<=5);
    const nah=$('g-team').querySelector('.tmland .nah');if(nah&&!Saft.sparsam)nah.style.transform='translate3d('+(-p*20).toFixed(1)+'%,0,0)';
    this.regt(B,tot,ziel,c);
  },
  // Was ist seit dem letzten Blick dazugekommen? Doppelte Schnappschüsse ändern nichts, und nach dem Neuladen bleibt Altes still.
  regt(B,tot,ziel,c){
    const war=this.sah,neu={tot,ziel,j:{}};c.forEach(j=>neu.j[j]=this.beitrag(j));this.sah=neu;
    if(!war||!this.run||tot<=war.tot)return;
    const t=now();let fremd=0;
    c.forEach(j=>{const d=neu.j[j]-(war.j[j]===undefined?neu.j[j]:war.j[j]);if(d<=0||d>4)return;
      this.heiz[j]=t;if(j!==myJid)fremd++;this.heizt(B,j,d);});
    if(fremd)Klang.fein('mit',{vol:.45,ab:420,streu:.07});
    if(tot-war.tot>8||tot>=ziel)return;                   // großer Sprung (Nachzügler) oder schon am Ziel: kein Zuruf
    const v=Math.floor(4*war.tot/ziel),n=Math.floor(4*tot/ziel);
    if(war.ziel-war.tot>5&&ziel-tot<=5){Klang.fein('endspurt',{vol:.8});this.ruf(B,'Gleich da!');}
    else if(n>v&&n<4){const s=B.querySelectorAll('.tmsig')[n-1];Klang.fein('signal',{vol:.7});if(s){Regung.los(s,'huepf');Regung.funken(s,{n:8,weite:34,farben:['#7df0b8','#ffd166']});}if(n===2)this.ruf(B,'Halbzeit!');}
    else if(c.length>1&&t-this.dampfT>20000&&c.filter(j=>roster.some(r=>r[0]===j)).every(j=>t-(this.heiz[j]||-1e9)<6000)){   // alle haben eben mitgeheizt
      this.dampfT=t;Klang.fein('volldampf',{vol:.75});this.ruf(B,'Volldampf!');
      B.classList.add('voll');clearTimeout(this.vollT);this.vollT=setTimeout(()=>B.classList.remove('voll'),2600);}
  },
  ruf(B,t){const l=B.querySelector('.lok');if(l)Regung.schweb(l,t,'#ffe08c');},
  // Ein Wagen ruckt an, der Schlot stößt Dampf in der Farbe dieses Kindes aus
  heizt(B,j,n){
    const w=[...B.querySelectorAll('.wagen')].find(e=>e.dataset.j===j),l=B.querySelector('.lok');
    B.classList.add('faehrt');clearTimeout(this.fahrtT);this.fahrtT=setTimeout(()=>B.classList.remove('faehrt'),950);
    if(!w||!Regung.geht(w)||SAFT_RUHIG)return;
    w.animate([{transform:'none'},{transform:'translateY(-22%) scale(1.16,1.1)',offset:.3},{transform:'translateY(3%) scale(1.06,.9)',offset:.7},{transform:'none'}],{duration:380,easing:'ease-out'});
    l.animate([{transform:'none'},{transform:'translateX(4%) rotate(-3deg)',offset:.35},{transform:'none'}],{duration:420,easing:'ease-out'});
    const s=l.querySelector('.schlot');if(!s)return;const m=Regung.mitte(s),b=Math.max(9,m.b*1.1),f=colorOf(j);
    for(let i=0;i<Saft.menge(2+Math.min(2,n));i++){const g=b*(.8+Math.random()*.6),x=m.x-g/2,y=m.y-m.h/2-g/2;
      Regung.stueck('width:'+g+'px;height:'+g+'px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,'+f+' 75%)',
        [{transform:'translate('+x+'px,'+y+'px) scale(.4)',opacity:.95},{transform:'translate('+(x-b*(1+i*.9))+'px,'+(y-b*(.7+Math.random()*.5))+'px) scale(1.5)',opacity:.6,offset:.5},{transform:'translate('+(x-b*(2.6+i*1.3))+'px,'+(y-b*(.9+Math.random()*.7))+'px) scale(2.2)',opacity:0}],
        {duration:720+i*120,easing:'cubic-bezier(.15,.6,.4,1)'});}
  },
  // Eigene richtige Antwort: Die Aufgabe fliegt in den eigenen Wagen, die nächste steht im selben Bild da
  treffer(auf){
    const n=this.folge,fuenf=n%5===0,p=$('team-problem'),i=$('team-input');
    Klang.fein(fuenf?'serie':'richtig',{hoehe:fuenf?1:Math.pow(2,TEAM_LEITER[Math.min(TEAM_LEITER.length,n)-1]/12),streu:0,ab:0,vol:.85,sonst:()=>Klang.richtig()});
    if(!Regung.geht(p)||SAFT_RUHIG||this.total()+1>=this.ziel())return;   // die letzte Aufgabe fliegt nicht mehr über das Schlussbild
    p.animate([{transform:'translateX(26px) scale(.95)'},{transform:'none'}],{duration:170,easing:'cubic-bezier(.2,.9,.3,1)'});
    i.animate([{backgroundColor:'#1f8f5f',boxShadow:'0 0 0 5px rgba(61,220,151,.45)'},{}],{duration:360,easing:'ease-out'});
    const z=$('team-bahn').querySelector('.wagen.ich'),r=p.getBoundingClientRect();if(!z||!r.width)return;const m=Regung.mitte(z),x=r.left+r.width/2,y=r.top;
    const f=Regung.stueck('font:900 '+Math.round(Math.min(44,r.height*.4))+'px/1 var(--mono,monospace);font-style:normal;white-space:nowrap;color:#7df0b8;text-shadow:0 2px 0 #06281a,0 0 12px rgba(61,220,151,.5)',
      [{transform:'translate('+x+'px,'+y+'px) translate(-50%,-50%)',opacity:.95},{transform:'translate('+x+'px,'+(y-22)+'px) translate(-50%,-50%) scale(1.05)',opacity:1,offset:.3},{transform:'translate('+m.x+'px,'+m.y+'px) translate(-50%,-50%) scale(.22)',opacity:.2}],{duration:430,easing:'cubic-bezier(.4,.1,.5,1)'});
    if(f)f.textContent=auf.text+' = '+auf.ans;
    if(fuenf)Regung.funken(z,{n:12});
  },
  bremst(){                                             // Zeit um: Der Zug rollt aus, Dampf entweicht zur Seite
    Klang.fein('bremse',{vol:.8,streu:0});const l=$('team-bahn').querySelector('.lok');if(!l||!Regung.geht(l)||SAFT_RUHIG)return;
    $('team-bahn').querySelector('.tmzug').animate([{translate:'0'},{translate:'7px',offset:.35},{translate:'-3px',offset:.7},{translate:'0'}],{duration:520,easing:'ease-out'});
    const m=Regung.mitte(l);for(let i=0;i<6;i++){const g=m.h*.4;Regung.stueck('width:'+g+'px;height:'+g+'px;border-radius:50%;background:rgba(235,240,250,.75)',
      [{transform:'translate('+(m.x-g/2)+'px,'+(m.y+m.h*.1)+'px) scale(.4)',opacity:.8},{transform:'translate('+(m.x-g/2+(i-2.5)*m.b*.35)+'px,'+(m.y-m.h*(i%2)*.2)+'px) scale(1.7)',opacity:0}],{duration:600+i*40,easing:'ease-out'});}
  },
  ankunft(){                                            // Ziel erreicht: langer Pfiff, Papierschnipsel am Bahnhof
    Klang.fein('ankunft',{vol:.8,streu:0});const h=$('team-bahn').querySelector('.tmhalt');if(h)Regung.funken(h,{n:22,weite:120,eckig:true,farben:(this.crew||[]).map(j=>colorOf(j)).concat('#ffd166')});
  },
  // Ein Schild je Kind in seiner Farbe; steigt sein Beitrag, springt es und „+1“ fliegt hoch
  namen(){
    const k=$('team-crew');if(!k||!k.appendChild||!k.querySelector)return;
    const c=this.crew||[],sig=this.tg+'|'+c.join();
    if(sig!==this.chips){this.chips=sig;this.alt={};k.innerHTML='';
      c.forEach(j=>{const d=document.createElement('div');d.className='tmkind';if(d.style.setProperty)d.style.setProperty('--f',colorOf(j));
        d.innerHTML='<span class="nmk">'+(j===myJid?'Du':esc((this.crewNames&&this.crewNames[j])||nameOf(j)))+'</span><b>0</b>';k.appendChild(d);});}
    const da=roster.map(r=>r[0]);
    k.classList.toggle('tmviele',c.length>4);
    c.forEach((j,i)=>{const d=k.children[i],n=this.beitrag(j);if(!d||!d.querySelector)return;
      d.classList.toggle('tmweg',!da.includes(j));if(this.alt[j]===n)return;const b=d.querySelector('b');if(b)b.textContent=n;
      if(this.alt[j]!=null&&n>this.alt[j]&&d.animate){d.animate([{transform:'scale(1.16)'},{transform:'none'}],{duration:240});
        const p=document.createElement('i');p.textContent='+'+(n-this.alt[j]);d.appendChild(p);setTimeout(()=>p.remove&&p.remove(),700);}
      this.alt[j]=n;});
  },
  judge(){
    if(this.ended)return;
    const ziel=this.ziel(),tot=this.total();
    if(tot>=ziel){
      const rest=Math.floor(this.left()/1000),knapp=rest<=5?'Um Haaresbreite! ':rest+' Sekunden übrig! ';
      this.ankunft();this.ended=true;this.run=false;this.hilfe=0;$('team-input').disabled=true;
      const allein=(typeof soloAllein!=='undefined'&&soloAllein);                // v16.55: allein „du“ statt „ihr“
      if(this.level>=TEAM_MAXLVL){
        this.level=1;
        showOverlay('🏆 LIMIT ERREICHT!','Level '+TEAM_MAXLVL+' geknackt — '+(allein?'du bist eine Legende!':'ihr seid Legenden!'),'🔁 Nochmal von vorn');
      }else{
        this.level++;
        const s=Math.ceil(teamMs(this.level)/1000);
        showOverlay('🎉 Level geschafft!',knapp+'Level '+this.level+': '+s+' Sekunden für '+20*Math.max(allein?1:2,roster.length)+' Aufgaben.','🚀 Level '+this.level+'!');
      }
    }else if(this.fin&&this.allFin()){
      this.ended=true;
      const reached=this.level,fehlt=ziel-tot,nah=fehlt<=3?'Nur '+fehlt+(fehlt===1?' hat':' haben')+' gefehlt! ':'';
      if(this.alleNeu()){                                // im Level bleiben, mit etwas mehr Zeit
        this.hilfe=Math.min(4,this.hilfe+1);
        const allein=typeof soloAllein!=='undefined'&&soloAllein,alt=this.alleinAlt||0;if(allein)this.alleinAlt=Math.max(alt,reached);
        showOverlay('💥 '+tot+' von '+ziel,nah+'Bis Level '+reached+' gekommen. '+(allein?(reached>alt&&alt>1?'Neue Bestmarke! Vorher: Level '+alt+'. ':alt>reached?'Deine Bestmarke: Level '+alt+'. ':''):'')
          +(allein?'Du bekommst ':'Ihr bekommt ')+TEAM_HILFE*this.hilfe+' Sekunden mehr.','🔁 Noch einmal Level '+reached);
        return;}
      this.level=1;this.hilfe=0;
      if((typeof soloAllein!=='undefined'&&soloAllein)){const alt=this.alleinAlt||0;                     // Stand vor diesem Anlauf
        showOverlay('💥 '+this.total()+' von '+this.goal,'Bis Level '+reached+' gekommen. '+(reached>alt&&alt>1?'Neue Bestmarke! Vorher: Level '+alt+'.':alt>reached?'Deine Bestmarke: Level '+alt+'.':'Schaffst du mehr?'),'🔁 Neuer Anlauf');}
      else showOverlay('💥 '+this.total()+' von '+this.goal,'Bis Level '+reached+' gekommen — schafft ihr mehr?','🔁 Neuer Anlauf');
    }
  },
  onLeave(){this.checkRdy();this.renderCount();this.judge();},
  destroy(){if(this.raf)cancelAnimationFrame(this.raf);this.raf=0;this.level=1;this.tg=0;this.hilfe=0;this.alleinAlt=null;$('g-team').classList.remove('tmknapp');
    $('team-ready').style.display='none';}
};
// fein B11 (Betatest 2B): am PC nimmt das Feld nur Ziffern an (Ergebnisse sind nie negativ)
$('team-input').addEventListener('input',e=>{const i=e.target,v=i.value.replace(/\D/g,'').slice(0,4);if(v!==i.value)i.value=v;});
bindNumpad('team-pad','team-input',()=>gTeam.submit());   // v13.7: eigenes Pad statt iPad-Tastatur
$('team-pad').addEventListener('pointerdown',e=>{if(e.target.closest&&e.target.closest('button')&&!$('team-input').disabled)Klang.fein('taste',{vol:.5,streu:.05,ab:0});});   // Klick schon beim Aufsetzen des Fingers
$('team-ready').onclick=()=>gTeam.ready();

registerGame('team',gTeam);
/* ── Bot im Team-Race (22.12.2026, vorher in solo.js) ── Er hält mit dem Level Schritt: Von seinen 20 Aufgaben schafft er den Anteil
   TEAM_BOT, ganz gleich in welchem Level. Vorher rechnete er immer gleich schnell: Omega gewann Level 1 allein, und ab Level 4 half keiner mehr. */
const TEAM_BOT={1:.75,2:.85,3:1,4:1.1,5:1.3};
function botTeamZug(t){
  const m=botMerk,g=gTeam,key=g.tg+'_'+g.level,meld=fin=>botUp({id:'team',tg:g.tg,lvl:g.level,c:m.teamC,fin,rdy:g.level});
  const pause=()=>teamMs(g.level)/(20*(TEAM_BOT[soloStufe]||1))*(.6+.8*Math.random());
  if(m.teamKey!==key){m.teamKey=key;m.teamC=0;m.teamFin=false;m.teamNext=0;meld(false);return;}   // neues Level: Zähler zurück und bereit
  if(!g.run||g.ended||m.teamFin)return;
  if(g.left()<=0){m.teamFin=true;meld(true);return;}   // Zeit um
  if(!m.teamNext){m.teamNext=t+pause();return;}
  if(t<m.teamNext)return;
  m.teamC++;m.teamNext=t+pause();meld(false);BotFig.punkt('bot');
}
