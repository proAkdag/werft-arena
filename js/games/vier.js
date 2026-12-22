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
  v:null,gen:0,myRdy:false,los:false,over:false,serie:null,ids:[],weg:0,uhr:0,vor:-1,_alt:null,_letzt:-1,
  // v16.9 Duell: Rollen aus this.paar(); Zuschauer haben keine Rolle und geben nichts ein
  // Das Paar bleibt, auch wenn einer der beiden kurz fehlt: duellIds() nähme dann die ersten zwei im Raum, ein Zuschauer bekäme mitten in der Partie eine Rolle
  paar(){const da=orderIds();return this.ids.length===2&&this.ids.some(j=>!da.includes(j))?this.ids:duellIds();},
  chef(){return this.paar()[0]===myJid;},
  role(){const d=this.paar();return myJid===d[0]?'H':(myJid===d[1]?'J':null);},
  oppRole(){return this.role()==='H'?'J':'H';},
  oppJid(){return this.role()?this.paar().find(j=>j!==myJid):this.paar()[1];},
  jidVon(rolle){const d=this.paar();return rolle==='H'?d[0]:d[1];},
  init(){
    const bd=$('vier-brett');
    if(!bd.children.length){
      for(let c=0;c<VIER_C;c++){const sp=document.createElement('div');sp.className='vspalte';sp.dataset.c=c;
        sp.onclick=e=>{if(e&&e.detail>0)return;this.tap(c);};   // Finger und Maus wirft zeigen() beim Loslassen; hier nur Tastatur und Skripte
        for(let r=0;r<VIER_R;r++){const z=document.createElement('div');z.className='vzelle';z.dataset.i=r*VIER_C+c;sp.appendChild(z);}
        bd.appendChild(sp);}
      this.zeigen(bd);
    brettTastatur(bd,VIER_C,'Viererreihe: Spalte wählen',c=>'Spalte '+(c+1));   // v16.60 (U4)
    }
    this.gen=spielGen();                               // v16.9: gemeinsame Rundennummer (ctrl-seq), nicht mehr je Gerät gezählt
    this.v={gen:this.gen,seq:0,board:Array(VIER_C*VIER_R).fill(''),turn:this.beginnt(),win:null,line:[]};
    this.myRdy=false;this.los=false;this.over=false;this._alt=null;this._letzt=-1;this.vor=-1;this.ids=duellIds();
    $('vier-ready').style.display=this.role()?'block':'none';
    this.weg=0;clearInterval(this.uhr);this.uhr=setInterval(()=>this.fehlt(),500);
    this.pub();this.render();
  },
  /* Wer beginnt (Nacht 22.12.): Der Verlierer der letzten Partie, aber nur gegen denselben Gegner. Früher merkte sich jedes
     Gerät seine eigene letzte Partie. War der Gegner da nicht dabei (neu geladen, anderes Paar), hielten sich beide für den Ersten,
     beide warfen, und danach war niemand mehr dran, oder von Anfang an niemand. Jetzt entscheidet der Chef des Duells, siehe anfang(). */
  beginnt(){const d=this.paar(),s=this.serie;return s&&s.paar===d.slice().sort().join()&&s.jid===d[1]?'J':'H';},
  anfang(){                                            // vor dem ersten Stein: eine Meinung, wer beginnt
    const g=this.oppG();if(!this.role()||!g||!g.v||g.v.gen!==this.gen||g.v.seq||this.v.seq||g.v.turn===this.v.turn)return;
    if(!this.chef()||!g.f)this.v.turn=g.v.turn;          // der Gast folgt dem Chef; ein Gerät ohne f (alte Fassung) kann nicht folgen, dann folgt der Chef
    else return;
    this.pub();
  },
  pub(){if(this.role())publishG({id:'vier',v:this.v,rdy:this.myRdy?this.gen:0,f:1});},
  ready(){if(this.myRdy)return;this.myRdy=true;$('vier-ready').style.display='none';this.pub();this.checkReady();this.render();},
  oppG(){const g=players[this.oppJid()];return (g&&g.id==='vier')?g:null;},
  gVon(j){const g=j===myJid?myG:players[j];return (g&&g.id==='vier')?g:null;},
  checkReady(){
    if(this.los)return;
    this.anfang();
    if(this.role()){const g=this.oppG();if(this.myRdy&&g&&g.rdy===this.gen){this.los=true;this.render();}return;}
    const d=this.paar().map(j=>this.gVon(j));             // Zuschauer: los, wenn beide bereit sind
    if(d.every(g=>g&&g.rdy&&g.rdy===(g.v&&g.v.gen))){this.los=true;this.render();}
  },
  myTurn(){return this.los&&!this.over&&this.v.turn===this.role();},
  tap(c){
    this.vor=-1;
    if(!this.myTurn()){if(this.los&&!this.over&&this.role())this.wackeln($('vier-info'));return;}   // nicht dran: der Text oben sagt, wer
    const b=this.v.board,i=vierZiel(b,c);
    if(i<0){Klang.daneben();this.wackeln($('vier-brett').children[c]);return;}                   // Spalte voll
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
      if(!this.chef()&&gg>this.gen){                     // v16.9: wer nicht Chef des Duells ist, folgt dessen Generation
        this.gen=gg;this.v=g.v;this.myRdy=false;this.los=false;this.over=!!g.v.win;this._alt=null;
        $('vier-ready').style.display='block';
      }else if(gg===this.gen&&(g.v.seq>this.v.seq||(!this.chef()&&g.v.seq===this.v.seq&&g.v.seq>0&&g.v.board.join()!==this.v.board.join()))){
        this.v=JSON.parse(JSON.stringify(g.v));}       // gleich viele Züge, anderes Brett: Es gilt das des Chefs
    }
    this.checkReady();this.render();
    if(this.v&&this.v.win)this.finish();
  },
  render(){
    if(!this.v)return;
    const b=this.v.board,neu=this._alt?b.map((x,i)=>x&&this._alt[i]!==x):null;
    const erst=!this._alt;this._alt=b.slice();
    if(neu&&neu.some(Boolean))this._letzt=neu.lastIndexOf(true);
    else if(erst)this._letzt=-1;
    const me=this.role();
    const vb=$('vier-brett');
    const ganz=this.ids.every(j=>orderIds().includes(j));   // fehlt einer, bleiben die Farben stehen
    if(ganz)duellFarbenSetzen($('g-vier'));
    const fk=duellFarbe(0)+duellFarbe(1);
    if(vb&&ganz&&this._farbKey!==fk){const ch=Bild.gefaerbt('v4_stein',duellFarbe(0)),cj=Bild.gefaerbt('v4_stein',duellFarbe(1));
      if(ch&&cj){this._farbKey=fk;vb.style.setProperty('--v4-H','url('+ch.toDataURL()+')');vb.style.setProperty('--v4-J','url('+cj.toDataURL()+')');vb.classList.add('mitbild');}}
    document.querySelectorAll('#vier-brett .vzelle').forEach(z=>{
      const i=+z.dataset.i,x=b[i];
      let cls='vzelle'+(x?' '+x:'');
      if(neu&&neu[i]){const ms=this.fallen(z,i,x);cls+=' fall';z.style.setProperty('--fd',ms+'ms');}
      else if(z.classList.contains('fall'))cls+=' fall';  // neu gezeichnet, während er noch fällt
      if(i===this._letzt&&!this.v.win)cls+=' letzt';
      if(this.over&&this.v.line&&this.v.line.includes(i))cls+=' sieg';
      z.className=cls;
    });
    if(this.v.turn!=='J'||this.v.win)vierSchweben(-1);
    const am=this.los&&!this.v.win?this.v.turn:'',gb=$('g-vier');
    gb.classList.toggle('am-H',am==='H');gb.classList.toggle('am-J',am==='J');gb.classList.toggle('ende',this.over&&!!(this.v.line&&this.v.line.length));
    this.vorschau();
    document.querySelectorAll('#vier-brett .vspalte').forEach(sp=>{
      sp.classList.toggle('kann',this.myTurn()&&vierZiel(b,+sp.dataset.c)>=0);
      sp.classList.toggle('ich-'+me,true);
    });
    const info=$('vier-info'),opp=nameOf(this.oppJid());
    const e=this.v.win;
    if(e){info.innerHTML=e==='D'?'Das Brett ist voll.':'<b style="color:'+duellFarbe(e==='H'?0:1)+'">Vier in einer Reihe!</b>';return;}
    if(!me){info.innerHTML=(this.los?esc(nameOf(this.jidVon(this.v.turn)))+' ist dran …':'Gleich geht es los …');return;}
    const stein='<span class="vmini '+me+'"></span>';
    if(!this.los)info.innerHTML=this.myRdy?'Warte auf '+esc(opp)+' …':'Du spielst '+stein+'. Bereit?';
    else if(this.myTurn())info.innerHTML='Du '+stein+' bist dran. '+(this.v.seq<2?'Tippe auf eine Spalte!':'');
    else info.innerHTML=esc(opp)+' überlegt …';
  },
  // v16.9: Zuschauer übernehmen den neuesten Stand eines der beiden Spieler
  zuschauen(){
    const st=this.paar().map(j=>this.gVon(j)).filter(g=>g&&g.v);
    st.sort((a,b)=>(b.v.gen-a.v.gen)||(b.v.seq-a.v.seq));
    if(st[0]&&(!this.v||st[0].v.gen>this.v.gen||(st[0].v.gen===this.v.gen&&st[0].v.seq>this.v.seq))){
      if(this.v&&st[0].v.gen>this.v.gen){this.over=false;this.los=false;this._alt=null;this._letzt=-1;}
      this.v=JSON.parse(JSON.stringify(st[0].v));this.gen=this.v.gen;}
    this.checkReady();this.render();
    if(this.v&&this.v.win)this.finish();
  },
  finish(){
    if(this.over)return;this.over=true;
    setTimeout(()=>{if(game===gVier&&this.over){this.render();if(this.v.line&&this.v.line.length)Klang.punkt();}},this.flug||0);   // erst landet der letzte Stein, dann leuchtet die Reihe
    const d=this.paar();
    if(this.v.win==='D'){duellEnde(null);setTimeout(()=>{if(game===gVier)showOverlay('🤝 Unentschieden!','Das Brett ist voll.');},1200);
      this.serie={paar:d.slice().sort().join(),jid:this.beginnt()==='H'?d[1]:d[0]};return;}   // unentschieden: der andere beginnt
    this.serie={paar:d.slice().sort().join(),jid:this.v.win==='H'?d[1]:d[0]};         // wer verlor, beginnt
    const sj=this.jidVon(this.v.win);duellEnde(sj);
    const titel=sj===myJid?'🏆 Du gewinnst!':'✨ '+nameOf(sj)+' gewinnt!';
    setTimeout(()=>{if(game===gVier)showOverlay(titel,'Vier in einer Reihe!');},2200);   // Zeit, die Reihe zu sehen
  },
  // Der Stein fällt hinter dem Brett durch die Löcher: ein Bild für den Flug, die Zelle zeigt ihn erst nach der Landung
  fallen(z,i,x){
    const r=Math.floor(i/VIER_C),ms=Math.round(170+150*Math.sqrt(r+1)),sp=z.parentNode;this.flug=ms;
    if(!sp||typeof sp.querySelector!=='function'||(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)){Klang.zug();this.flug=0;return 0;}
    const f=document.createElement('div');f.className='vflug';f.innerHTML='<i class="'+x+'"></i>';
    f.style.setProperty('--fd',ms+'ms');f.style.setProperty('--r',r);sp.appendChild(f);
    setTimeout(()=>Klang.zug(),ms*0.72);               // Ton beim Aufschlag
    setTimeout(()=>{if(f.remove)f.remove();z.classList.remove('fall');},ms);
    return ms;
  },
  wackeln(e){if(!e||!e.classList||!e.offsetWidth)return;e.classList.remove('wackelt');void e.offsetWidth;e.classList.add('wackelt');},
  // Vorschau: Aufsetzen zeigt, wo der Stein landet, Ziehen wechselt die Spalte, Loslassen wirft, neben dem Brett loslassen bricht ab
  vorschau(){
    const c=this.vor,i=c>=0&&this.myTurn()?vierZiel(this.v.board,c):-1;
    document.querySelectorAll('#vier-brett .vspalte').forEach(sp=>sp.classList.toggle('zielt',i>=0&&+sp.dataset.c===c));
    document.querySelectorAll('#vier-brett .vzelle').forEach(z=>z.classList.toggle('vor-'+this.role(),+z.dataset.i===i));
  },
  zeigen(bd){
    if(typeof bd.getBoundingClientRect!=='function')return;   // Node-Attrappe
    const spalte=e=>{const r=bd.getBoundingClientRect(),d=24;
      if(e.clientX<r.left-d||e.clientX>r.right+d||e.clientY<r.top-d||e.clientY>r.bottom+d)return -1;
      return Math.max(0,Math.min(VIER_C-1,Math.floor((e.clientX-r.left)/r.width*VIER_C)));};
    const setz=c=>{if(c!==this.vor){this.vor=c;this.vorschau();}};
    let halt=null;
    bd.addEventListener('pointerdown',e=>{if(halt!==null||e.button>0)return;halt=e.pointerId;try{bd.setPointerCapture(halt);}catch(x){}setz(spalte(e));});
    bd.addEventListener('pointermove',e=>{if(e.pointerId===halt||(halt===null&&e.pointerType==='mouse'))setz(spalte(e));});
    bd.addEventListener('pointerup',e=>{if(e.pointerId!==halt)return;halt=null;const c=spalte(e);setz(-1);if(c>=0)this.tap(c);});
    bd.addEventListener('pointercancel',e=>{if(e.pointerId===halt){halt=null;setz(-1);}});
    bd.addEventListener('pointerleave',()=>{if(halt===null)setz(-1);});
  },
  /* Ein Spieler fehlt im Raum (drei oder mehr Kinder; zu zweit führt der Kern ins Menü). Der Kern sagt es nur dem Gastgeber,
     ein Gast wartete für immer. Darum sieht jedes Gerät selbst in die Raumliste. Kommt der Spieler zurück, geht es weiter. */
  fehlt(){
    if(game!==gVier||!this.v||this.over||(typeof paarAktiv==='function'&&paarAktiv()))return;
    const da=orderIds(),t=performance.now();
    if(this.ids.every(j=>da.includes(j))){if(this.weg===-1)$('overlay').classList.remove('active');this.weg=0;return;}
    if(!this.weg)this.weg=t;
    else if(this.weg>0&&t-this.weg>4000){this.weg=-1;
      showOverlay('✨ Spiel beendet',this.role()?'Dein Gegner hat den Raum verlassen.':'Ein Spieler hat den Raum verlassen.');}
  },
  onLeave(){},                                         // Spieler und Zuschauer, die gehen: fehlt() sieht es auf jedem Gerät
  destroy(){clearInterval(this.uhr);$('vier-ready').style.display='none';}
};
$('vier-ready').onclick=()=>gVier.ready();

registerGame('vier',gVier);
