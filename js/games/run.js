/* ════════════════ SPIEL 1 · BLITZRECHNEN (2–4 · Poll-fähig) ═ */
const RUN_GOAL=20;
const gRun={
  title:'🏃 Blitzrechnen',usesReady:true,
  cur:null,start:0,done:false,ended:false,rg:0,myRdy:false,goDone:false,
  init(){
    this.done=false;this.ended=false;this.start=now();
    this.rg++;this.myRdy=false;this.goDone=false;
    publishG({id:'run',c:0,d:false,ms:0,rg:this.rg,rdy:0});
    this.cur=nextProblem();
    $('run-problem').textContent=this.cur.text;
    $('run-msg').textContent='';
    $('run-ready').style.display='block';
    this.renderBars();
    const i=$('run-input');i.disabled=true;i.value='';
  },
  ready(){
    if(this.myRdy)return;this.myRdy=true;
    $('run-ready').style.display='none';
    $('run-msg').textContent='Warte auf die anderen …';$('run-msg').style.color='var(--muted)';
    publishG({...myG,rdy:this.rg});
    this.checkRdy();
  },
  rdyOf(jid){
    if(jid===myJid)return this.myRdy;
    const g=players[jid];return !!(g&&g.id==='run'&&g.rg===this.rg&&g.rdy===this.rg);
  },
  checkRdy(){
    if(!isHost||this.goDone)return;
    if(roster.every(([jid])=>this.rdyOf(jid)))publishCtrl({c:'go'});
  },
  onGo(){
    if(this.goDone)return;this.goDone=true;
    $('run-ready').style.display='none';
    $('run-msg').textContent='';
    runCountdown(()=>{if(game===gRun)this.go();});
  },
  go(){this.start=now();const i=$('run-input');i.disabled=false;i.focus();},
  submit(){
    if(!this.goDone||this.done||this.ended)return;   // v16.47 (Betatest A7, Orchestrator — kein Gewerk für Blitzrechnen): erst nach dem Start
    const i=$('run-input');const v=parseInt(i.value,10);
    if(isNaN(v))return;
    if(v===this.cur.ans){
      const g={...myG,c:(myG.c||0)+1};
      i.value='';
      $('run-msg').textContent='✓';$('run-msg').style.color='var(--ok)';Klang.richtig();BotFig.punkt(myJid);
      const pr=$('run-problem');if(pr){pr.classList.remove('plopp');void pr.offsetWidth;pr.classList.add('plopp');}   // v16.2
      if(g.c>=RUN_GOAL){this.done=true;g.d=true;g.ms=now()-this.start;i.disabled=true;
        $('run-msg').textContent='🏁 Fertig!';$('run-msg').style.color='var(--a)';}
      publishG(g);
      this.renderBars();this.check();
      if(!this.done){this.cur=nextProblem();$('run-problem').textContent=this.cur.text;}
    }else{
      $('run-msg').textContent='✗ nochmal';$('run-msg').style.color='var(--warn)';Klang.daneben();
      i.classList.remove('shake');void i.offsetWidth;i.classList.add('shake');i.value='';
    }
  },
  onSnap(){this.adopt();this.checkRdy();this.renderBars();this.check();},
  adopt(){
    // v10.6 MESSBEFUND „Bereit wird nicht gesehen": rg zählt LOKAL und wird nie
    // zurückgesetzt — wer vorher in einem anderen Raum spielte, bringt einen
    // fremden Stand mit; sein rdy trägt dann das falsche rg und der Host wertet
    // es nie. Fix wie Schach/Imposter v10.5: rg HOST-autoritativ übernehmen und
    // das eigene rdy auf den Host-Stand umstempeln.
    if(isHost)return;
    const hg=players['0'];
    if(hg&&hg.id==='run'&&typeof hg.rg==='number'&&hg.rg!==this.rg){
      this.rg=hg.rg;
      if(!this.goDone&&!this.myRdy)$('run-ready').style.display='block';
      publishG({...myG,rg:this.rg,rdy:this.myRdy?this.rg:0});
    }
  },
  gOf(jid){const g=jid===myJid?myG:players[jid];return (g&&g.id==='run')?g:null;},
  // v16.2 R2: Rennbahn — Zeilen bleiben stehen und WACHSEN (vorher jedes Mal neu
  // gebaut → kein Gleiten), Läufer-Kopf an der Spitze, Zielflagge, Ankunft leuchtet.
  renderBars(){
    const el=$('run-bars');
    const key=roster.map(r=>r[0]).join(',');
    if(el.dataset.k!==key){
      el.dataset.k=key;el.innerHTML='';
      roster.forEach(([jid,name])=>{
        const me=jid===myJid;
        const row=document.createElement('div');row.className='bar-row';row.dataset.j=jid;
        row.innerHTML='<div class="bar-name" style="color:'+colorOf(jid)+'">'+(me?'Du':esc(name))+'</div>'
          +'<div class="bar-track bahn'+(me?' big':'')+'"><div class="bar-fill" style="background:'+colorOf(jid)
          +';color:'+colorOf(jid)+'"><span class="laeufer"></span></div><span class="ziel">🏁</span></div>'
          +'<div class="bar-num">0</div>';
        el.appendChild(row);
      });
    }
    roster.forEach(([jid])=>{
      const row=el.querySelector('[data-j="'+jid+'"]');if(!row)return;
      const g=this.gOf(jid)||{c:0};
      row.querySelector('.bar-fill').style.width=Math.min(100,100*(g.c||0)/RUN_GOAL)+'%';
      row.querySelector('.bar-num').textContent=g.c||0;
      row.classList.toggle('angekommen',!!g.d);
    });
  },
  check(){
    if(this.ended)return;
    const gs=roster.map(([jid])=>({jid,g:this.gOf(jid)}));
    if(gs.some(x=>!x.g))return;
    if(!gs.every(x=>x.g.d))return;
    this.ended=true;
    const rank=gs.slice().sort((a,b)=>a.g.ms-b.g.ms);
    const medals=['🥇','🥈','🥉'];                       // v10.6: ab Platz 4 nummerisch (8 Spieler!)
    const lines=rank.map((x,i)=>(medals[i]||((i+1)+'.'))+' '+(x.jid===myJid?'Du':nameOf(x.jid))
      +' — '+(x.g.ms/1000).toFixed(1)+' s').join('\n');
    const iWin=rank[0].jid===myJid;
    if((typeof soloAllein!=='undefined'&&soloAllein)){                          // v16.55: allein zählt die Bestzeit (soloWatch bucht sie gleich danach)
      const ms=rank[0].g.ms,alt=soloMem().best.runMs,s=x=>(x/1000).toFixed(1).replace('.',',')+' s';
      showOverlay(!alt||ms<alt?'🎉 Neue Bestzeit!':'🏁 Im Ziel!',RUN_GOAL+' Aufgaben in '+s(ms)+'. '+(!alt?'Dein Geist läuft ab jetzt mit dieser Zeit.':ms<alt?'Vorher: '+s(alt)+'.':'Deine Bestzeit: '+s(alt)+'.'));
      return;}
    showOverlay(iWin?'🏆 Du gewinnst!':'✨ '+nameOf(rank[0].jid)+' gewinnt!',lines);
  },
  onLeave(){this.checkRdy();this.renderBars();this.check();},
  destroy(){$('run-ready').style.display='none';}
};
$('run-input').addEventListener('keydown',e=>{if(e.key==='Enter')gRun.submit();});
bindNumpad('run-pad','run-input',()=>gRun.submit());   // v13.7: eigenes Pad statt iPad-Tastatur
$('run-ready').onclick=()=>gRun.ready();

registerGame('run',gRun);
