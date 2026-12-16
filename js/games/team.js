/* ════════════════ SPIEL 3 · TEAM-RACE (2–4 · Koop) ══════════
   Ziel = 20 × Spielerzahl · Level 1 = 120 s, jedes Level −15 s, Limit Level 8 */
const TEAM_MAXLVL=8;
const teamMs=lvl=>(120-15*(lvl-1))*1000;
const gTeam={
  title:'🤝 Team-Race',usesReady:true,
  level:1,tg:0,cur:null,c:0,fin:false,start:0,run:false,raf:0,ended:false,goal:40,
  myRdy:false,goDone:false,goSent:false,
  init(){this.tg++;
    if(this.level===1&&typeof soloAllein!=='undefined'&&soloAllein)this.alleinAlt=soloMem().best.teamLvl||0;   // v16.55: Bestmarke vor dem Anlauf (soloWatch bucht schon beim Aufstieg)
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
    this.cur=nextProblem();
    $('team-problem').textContent=this.cur.text;
    $('team-msg').textContent='';
    $('team-lvl').textContent='Level '+this.level;
    $('team-ready').style.display='block';
    this.renderCount();
    const i=$('team-input');i.disabled=true;i.value='';
    this.pub();
    if(this.raf)cancelAnimationFrame(this.raf);
    const loop=()=>{this.tick();this.raf=requestAnimationFrame(loop);};this.raf=requestAnimationFrame(loop);
  },
  ready(){
    if(this.myRdy)return;this.myRdy=true;
    $('team-ready').style.display='none';
    $('team-msg').textContent='Warte aufs Team …';$('team-msg').style.color='var(--muted)';
    this.pub();this.checkRdy();
  },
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
    if(this.goDone)return;this.goDone=true;
    this.deadline=(c&&c.ende)||0;                      // gemeinsames Levelende (srv-Zeit)
    $('team-ready').style.display='none';
    $('team-msg').textContent='';
    runCountdown(()=>{if(game===gTeam)this.go();});
  },
  go(){this.start=now();this.run=true;const i=$('team-input');i.disabled=false;i.focus();},
  pub(){publishG({id:'team',tg:this.tg,lvl:this.level,c:this.c,fin:this.fin,
    rdy:this.myRdy?this.level:0});},
  ms(){return teamMs(this.level);},
  left(){
    if(this.run&&this.deadline)return Math.max(0,this.deadline-srvNow());   // v13.8: EIN Ende für alle
    return this.run?Math.max(0,this.ms()-(now()-this.start)):this.ms();     // Fallback (Nachzügler ohne ctrl-Payload)
  },
  gOf(jid){const g=jid===myJid?myG:players[jid];
    return (g&&g.id==='team'&&g.tg===this.tg&&g.lvl===this.level)?g:null;},
  total(){let s=0;for(const j of (this.crew||[])){const g=this.gOf(j);
    if(g)this.seen[j]=g.c||0;                          // v13.5: Beitrag merken — übersteht den Austritt
    s+=g?(g.c||0):(this.seen[j]||0);}return s;},
  allFin(){return (this.crew||[]).every(j=>{const g=this.gOf(j);
    return g?g.fin:true;});},                          // v13.5: Abwesende blockieren das Levelende nicht
  tick(){
    const l=this.left();
    $('team-timerbar').style.width=(100*l/this.ms())+'%';
    const sec=Math.ceil(l/1000);
    $('team-time').textContent=Math.floor(sec/60)+':'+('0'+(sec%60)).slice(-2);
    if(this.run&&l<=0&&!this.fin&&!this.ended){
      this.fin=true;$('team-input').disabled=true;
      $('team-msg').textContent='⏱ Zeit um! Warte aufs Team …';
      $('team-msg').style.color='var(--warn)';
      this.pub();this.judge();
    }
  },
  submit(){
    if(!this.run||this.fin||this.ended)return;
    const i=$('team-input');const v=parseInt(i.value,10);
    if(isNaN(v))return;
    if(v===this.cur.ans){
      this.c++;i.value='';
      $('team-msg').textContent='✓';$('team-msg').style.color='var(--ok)';Klang.richtig();BotFig.punkt(myJid);
      this.pub();this.renderCount();this.judge();
      if(!this.ended){this.cur=nextProblem();$('team-problem').textContent=this.cur.text;}
    }else{
      $('team-msg').textContent='✗';$('team-msg').style.color='var(--warn)';Klang.daneben();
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
        this.tg=g.tg;this.level=g.lvl;this.initLevel();
        this.myRdy=true;this.goDone=true;$('team-ready').style.display='none';
        this.pub();
        runCountdown(()=>{if(game===gTeam)this.go();});
        return;
      }
    }
    this.checkRdy();this.renderCount();this.judge();
  },
  renderCount(){
    const tot=this.total();
    if(this._tot!==undefined&&tot>this._tot){const c=$('team-count');c.classList.remove('plopp');void c.offsetWidth;c.classList.add('plopp');}
    this._tot=tot;
    $('team-count').textContent=tot+' / '+this.goal;
    // v16.4: gemeinsame Bahn — jeder Beitrag als Segment in seiner Farbe, Läufer an der Spitze
    const bahn=$('team-bahn');
    if(bahn){
      const seg=(this.crew||[]).map(jid=>{const g=this.gOf(jid);const n=g?(g.c||0):(this.seen[jid]||0);
        return '<div class="tseg" style="width:'+Math.min(100,100*n/this.goal)+'%;background:'+colorOf(jid)+'"></div>';}).join('');
      bahn.innerHTML='<div class="tfuell">'+seg+'<span class="laeufer" style="color:var(--gold)"></span></div><span class="ziel">🏁</span>';
    }
    $('team-split').textContent=(this.crew||[]).map(jid=>{
      const g=this.gOf(jid);
      const nm=jid===myJid?'Du':(this.crewNames&&this.crewNames[jid])||nameOf(jid);
      return nm+': '+(g?(g.c||0):(this.seen[jid]||0));   // v13.5: Ausgetretene behalten ihren Beitrag sichtbar
    }).join(', ');
  },
  judge(){
    if(this.ended)return;
    if(this.total()>=this.goal){
      this.ended=true;this.run=false;$('team-input').disabled=true;
      const allein=(typeof soloAllein!=='undefined'&&soloAllein);                // v16.55: allein „du“ statt „ihr“
      if(this.level>=TEAM_MAXLVL){
        this.level=1;
        showOverlay('🏆 LIMIT ERREICHT!','Level '+TEAM_MAXLVL+' geknackt — '+(allein?'du bist eine Legende!':'ihr seid Legenden!'),'🔁 Nochmal von vorn');
      }else{
        this.level++;
        const s=Math.ceil(teamMs(this.level)/1000);
        showOverlay('🎉 Level geschafft!','Level '+this.level+': nur noch '+s+' Sekunden für '+this.goal+' Aufgaben!','🚀 Level '+this.level+'!');
      }
    }else if(this.fin&&this.allFin()){
      this.ended=true;
      const reached=this.level;this.level=1;
      if((typeof soloAllein!=='undefined'&&soloAllein)){const alt=this.alleinAlt||0;                     // Stand vor diesem Anlauf
        showOverlay('💥 '+this.total()+' von '+this.goal,'Bis Level '+reached+' gekommen. '+(reached>alt&&alt>1?'Neue Bestmarke! Vorher: Level '+alt+'.':alt>reached?'Deine Bestmarke: Level '+alt+'.':'Schaffst du mehr?'),'🔁 Neuer Anlauf');}
      else showOverlay('💥 '+this.total()+' von '+this.goal,'Bis Level '+reached+' gekommen — schafft ihr mehr?','🔁 Neuer Anlauf');
    }
  },
  onLeave(){this.checkRdy();this.renderCount();this.judge();},
  destroy(){if(this.raf)cancelAnimationFrame(this.raf);this.raf=0;this.level=1;this.tg=0;
    $('team-ready').style.display='none';}
};
$('team-input').addEventListener('keydown',e=>{if(e.key==='Enter')gTeam.submit();});
// fein B11 (Betatest 2B): am PC nimmt das Feld nur Ziffern an (Ergebnisse sind nie negativ)
$('team-input').addEventListener('input',e=>{const i=e.target,v=i.value.replace(/\D/g,'').slice(0,4);if(v!==i.value)i.value=v;});
bindNumpad('team-pad','team-input',()=>gTeam.submit());   // v13.7: eigenes Pad statt iPad-Tastatur
$('team-ready').onclick=()=>gTeam.ready();

registerGame('team',gTeam);
