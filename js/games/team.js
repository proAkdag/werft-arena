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
const gTeam={
  buehne:'form',title:'🤝 Team-Race',usesReady:true,
  level:1,tg:0,cur:null,c:0,fin:false,start:0,run:false,raf:0,ended:false,goal:40,
  myRdy:false,goDone:false,goSent:false,hilfe:0,falsch:0,folge:0,umSeit:0,
  neu(j){if(j===myJid||j==='bot')return true;const g=players[j];return !!(g&&g.id==='team'&&g.f);},
  alleNeu(){return roster.every(([j])=>this.neu(j));},
  init(){this.tg++;if(typeof botTeam==='function')botTeam=botTeamZug;   // der Bot steht unten in dieser Datei (solo.js ruft botTeam)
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
    $('team-timerbar').style.width=Math.min(100,100*l/this.ms())+'%';
    if(sec!==this.sek){this.sek=sec;$('team-time').textContent=Math.floor(sec/60)+':'+('0'+(sec%60)).slice(-2);
      const eng=this.run&&!this.ended&&sec<=10;$('g-team').classList.toggle('tmknapp',eng);if(eng&&sec>0&&sec<=5&&!this.fin)Klang.countdown(false);}
    if(this.run&&!this.fin&&this.cur&&i.value===String(this.cur.ans))this.submit();   // richtig getippt zählt sofort, ohne ✓
    if(this.run&&l<=0&&!this.fin&&!this.ended){
      this.fin=true;this.umSeit=now();$('team-input').disabled=true;
      this.meldung('⏱ Zeit um! Warte aufs Team …','var(--warn)');
      this.pub();this.judge();
    }else if(this.fin&&!this.ended&&this.umSeit&&now()-this.umSeit>TEAM_STILL)this.judge();
  },
  submit(){
    if(!this.run||this.fin||this.ended)return;
    const i=$('team-input');const v=parseInt(i.value,10);
    if(isNaN(v))return;
    if(v===this.cur.ans){
      this.c++;this.folge++;i.value='';
      this.meldung(this.folge>=5?'✓ '+this.folge+' in Folge!':'✓',this.folge>=5?'var(--gold)':'var(--ok)');Klang.richtig();BotFig.punkt(myJid);
      this.pub();this.renderCount();this.judge();
      if(!this.ended)this.aufgabe();
    }else{
      this.falsch++;this.folge=0;Klang.daneben();
      // Beim zweiten Mal die Lösung zeigen und weiter: Niemand hängt an einer Aufgabe fest
      if(this.falsch>=2){const t=this.cur.text+' = '+this.cur.ans;this.aufgabe();this.meldung(t,'var(--text)');}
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
    // v16.4: gemeinsame Bahn — jeder Beitrag als Segment in seiner Farbe, Läufer an der Spitze
    const bahn=$('team-bahn');
    if(bahn){
      const seg=(this.crew||[]).map(jid=>{const n=this.beitrag(jid);
        return '<div class="tseg" style="width:'+Math.min(100,100*n/ziel)+'%;background:'+colorOf(jid)+'"></div>';}).join('');
      bahn.innerHTML='<div class="tfuell">'+seg+'<span class="laeufer" style="color:var(--gold)"></span></div><span class="ziel">🏁</span>';
    }
    $('team-split').textContent=(this.crew||[]).map(jid=>{
      const nm=jid===myJid?'Du':(this.crewNames&&this.crewNames[jid])||nameOf(jid);
      return nm+': '+this.beitrag(jid);   // v13.5: Ausgetretene behalten ihren Beitrag sichtbar
    }).join(', ');
    this.namen();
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
      this.ended=true;this.run=false;this.hilfe=0;$('team-input').disabled=true;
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
