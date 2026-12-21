/* ════════════ SPIEL · VIERERREIHE (nur 2 · ruhiger Weg reicht) ══════════
   v16.7 (Zero 12.12.: „na dann die neuen spiele“, PLAN_ARENA_V16 Teil 3).
   7 Spalten × 6 Reihen: Stein in eine Spalte fallen lassen, vier in einer Reihe
   (waagerecht, senkrecht, schräg) gewinnt. Zugspiel ohne Uhr — läuft über
   Blitz UND über das Glossar. Sync-Muster wie Blitz-Mühle: Generation gen,
   Bereit-Gate rdy===gen, Host-Brett ist Autorität, seq zählt Züge. */
const VIER_C=7,VIER_R=6;
function vierSieg(b,wer){                              // → Gewinnlinie (Indizes) oder null
  const at=(r,c)=>(r>=0&&r<VIER_R&&c>=0&&c<VIER_C)?b[r*VIER_C+c]:'';
  for(let r=0;r<VIER_R;r++)for(let c=0;c<VIER_C;c++){
    if(at(r,c)!==wer)continue;
    for(const [dr,dc] of [[0,1],[1,0],[1,1],[1,-1]]){
      const L=[];for(let k=0;k<4;k++){if(at(r+dr*k,c+dc*k)!==wer)break;L.push((r+dr*k)*VIER_C+c+dc*k);}
      if(L.length===4)return L;
    }
  }
  return null;
}
// v16.35 (Liste E2): der Bot zeigt vor dem Wurf, wo er hinwill; -1 nimmt die Markierung weg
function vierSchweben(c){document.querySelectorAll('#vier-brett .vspalte').forEach(sp=>sp.classList.toggle('botschwebt',+sp.dataset.c===c));}
function vierZiel(b,c){for(let r=VIER_R-1;r>=0;r--)if(!b[r*VIER_C+c])return r*VIER_C+c;return -1;}
const gVier={
  buehne:'brett',title:'🔴 Viererreihe',
  v:null,gen:0,myRdy:false,los:false,over:false,nextStarter:'H',_alt:null,
  // v16.9 Duell: Rollen aus duellIds(); Zuschauer haben keine Rolle und geben nichts ein
  role(){const d=duellIds();return myJid===d[0]?'H':(myJid===d[1]?'J':null);},
  oppRole(){return this.role()==='H'?'J':'H';},
  oppJid(){return this.role()?duellGegner(myJid):duellIds()[1];},
  jidVon(rolle){const d=duellIds();return rolle==='H'?d[0]:d[1];},
  init(){
    const bd=$('vier-brett');
    if(!bd.children.length){
      for(let c=0;c<VIER_C;c++){const sp=document.createElement('div');sp.className='vspalte';sp.dataset.c=c;
        sp.onclick=()=>this.tap(c);
        for(let r=0;r<VIER_R;r++){const z=document.createElement('div');z.className='vzelle';z.dataset.i=r*VIER_C+c;sp.appendChild(z);}
        bd.appendChild(sp);}
    brettTastatur(bd,VIER_C,'Viererreihe: Spalte wählen',c=>'Spalte '+(c+1));   // v16.60 (U4)
    }
    this.gen=spielGen();                               // v16.9: gemeinsame Rundennummer (ctrl-seq), nicht mehr je Gerät gezählt
    this.v={gen:this.gen,seq:0,board:Array(VIER_C*VIER_R).fill(''),turn:this.nextStarter,win:null,line:[]};
    this.myRdy=false;this.los=false;this.over=false;this._alt=null;
    $('vier-ready').style.display=this.role()?'block':'none';
    this.pub();this.render();
  },
  pub(){if(this.role())publishG({id:'vier',v:this.v,rdy:this.myRdy?this.gen:0});},
  ready(){if(this.myRdy)return;this.myRdy=true;$('vier-ready').style.display='none';this.pub();this.checkReady();this.render();},
  oppG(){const g=players[this.oppJid()];return (g&&g.id==='vier')?g:null;},
  gVon(j){const g=j===myJid?myG:players[j];return (g&&g.id==='vier')?g:null;},
  checkReady(){
    if(this.los)return;
    if(this.role()){const g=this.oppG();if(this.myRdy&&g&&g.rdy===this.gen){this.los=true;this.render();}return;}
    const d=duellIds().map(j=>this.gVon(j));             // Zuschauer: los, wenn beide bereit sind
    if(d.every(g=>g&&g.rdy&&g.rdy===(g.v&&g.v.gen))){this.los=true;this.render();}
  },
  myTurn(){return this.los&&!this.over&&this.v.turn===this.role();},
  tap(c){
    if(!this.myTurn())return;
    const b=this.v.board,i=vierZiel(b,c);
    if(i<0){Klang.daneben();return;}                   // Spalte voll
    const me=this.role();b[i]=me;
    const L=vierSieg(b,me);
    if(L){this.v.win=me;this.v.line=L;}
    else if(b.every(x=>x))this.v.win='D';
    else this.v.turn=this.oppRole();
    this.v.seq++;
    this.pub();this.render();
    if(this.v.win)this.finish();
  },
  onSnap(){
    if(!this.role()){this.zuschauen();return;}
    const g=this.oppG();
    if(g&&g.v&&this.v){
      const gg=g.v.gen||0;
      if(!istChef()&&gg>this.gen){                     // v16.9: wer nicht Chef des Duells ist, folgt dessen Generation
        this.gen=gg;this.v=g.v;this.myRdy=false;this.los=false;this.over=!!g.v.win;this._alt=null;
        $('vier-ready').style.display='block';
      }else if(gg===this.gen&&g.v.seq>this.v.seq){this.v=g.v;}
    }
    this.checkReady();this.render();
    if(this.v&&this.v.win)this.finish();
  },
  render(){
    if(!this.v)return;
    const b=this.v.board,neu=this._alt?b.map((x,i)=>x&&this._alt[i]!==x):null;
    if(neu&&neu.some(Boolean))Klang.zug();
    this._alt=b.slice();
    const me=this.role();
    const vb=$('vier-brett');
    duellFarbenSetzen($('g-vier'));
    const fk=duellFarbe(0)+duellFarbe(1);
    if(vb&&this._farbKey!==fk){const ch=Bild.gefaerbt('v4_stein',duellFarbe(0)),cj=Bild.gefaerbt('v4_stein',duellFarbe(1));
      if(ch&&cj){this._farbKey=fk;vb.style.setProperty('--v4-H','url('+ch.toDataURL()+')');vb.style.setProperty('--v4-J','url('+cj.toDataURL()+')');vb.classList.add('mitbild');}}
    document.querySelectorAll('#vier-brett .vzelle').forEach(z=>{
      const i=+z.dataset.i,x=b[i];
      let cls='vzelle'+(x?' '+x:'');
      if(neu&&neu[i]){cls+=' fall';z.style.setProperty('--fall',(Math.floor(i/VIER_C)+1)*-100+'%');}
      if(this.v.line&&this.v.line.includes(i))cls+=' sieg';
      z.className=cls;
    });
    if(this.v.turn!=='J'||this.v.win)vierSchweben(-1);
    document.querySelectorAll('#vier-brett .vspalte').forEach(sp=>{
      sp.classList.toggle('kann',this.myTurn()&&vierZiel(b,+sp.dataset.c)>=0);
      sp.classList.toggle('ich-'+me,true);
    });
    const info=$('vier-info'),opp=nameOf(this.oppJid());
    if(!me){const d=duellIds();info.innerHTML=this.v.win?'':(this.los?esc(nameOf(this.jidVon(this.v.turn)))+' ist dran …':'Gleich geht es los …');return;}
    const stein='<span class="vmini '+me+'"></span>';
    if(this.v.win)info.innerHTML='';
    else if(!this.los)info.innerHTML=this.myRdy?'Warte auf '+esc(opp)+' …':'Du spielst '+stein+' — bereit?';
    else if(this.myTurn())info.innerHTML='Du '+stein+' bist dran — tippe eine Spalte!';
    else info.innerHTML=esc(opp)+' überlegt …';
  },
  // v16.9: Zuschauer übernehmen den neuesten Stand eines der beiden Spieler
  zuschauen(){
    const st=duellIds().map(j=>this.gVon(j)).filter(g=>g&&g.v);
    st.sort((a,b)=>(b.v.gen-a.v.gen)||(b.v.seq-a.v.seq));
    if(st[0]&&(!this.v||st[0].v.gen>this.v.gen||(st[0].v.gen===this.v.gen&&st[0].v.seq>this.v.seq))){
      if(this.v&&st[0].v.gen>this.v.gen){this.over=false;this.los=false;this._alt=null;}
      this.v=JSON.parse(JSON.stringify(st[0].v));this.gen=this.v.gen;}
    this.checkReady();this.render();
    if(this.v&&this.v.win)this.finish();
  },
  finish(){
    if(this.over)return;this.over=true;this.render();
    if(this.v.win==='D'){duellEnde(null);setTimeout(()=>{if(game===gVier)showOverlay('🤝 Unentschieden!','Das Brett ist voll.');},700);return;}
    this.nextStarter=this.v.win==='H'?'J':'H';         // wer verlor, beginnt
    const sj=this.jidVon(this.v.win);duellEnde(sj);
    const titel=sj===myJid?'🏆 Du gewinnst!':'✨ '+nameOf(sj)+' gewinnt!';
    setTimeout(()=>{if(game===gVier)showOverlay(titel,'Vier in einer Reihe!');},900);
  },
  onLeave(){showOverlay('✨ Spiel beendet','Dein Gegner hat den Raum verlassen.');},
  destroy(){$('vier-ready').style.display='none';}
};
$('vier-ready').onclick=()=>gVier.ready();

registerGame('vier',gVier);
