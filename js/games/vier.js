/* ════════════ SPIEL · VIERERREIHE (nur 2 · ruhiger Weg reicht) ══════════
   v16.7 (Zero 12.12.: „na dann die neuen spiele“, PLAN_ARENA_V16 Teil 3).
   7 Spalten × 6 Reihen: Stein in eine Spalte fallen lassen, vier in einer Reihe
   (waagerecht, senkrecht, schräg) gewinnt. Zugspiel ohne Uhr — läuft über
   Blitz UND über das Glossar. Sync-Muster wie Blitz-Mühle: Generation gen,
   Bereit-Gate rdy===gen, Host-Brett ist Autorität, seq zählt Züge. */
const VIER_C=7;let VIER_R=6;                            // Reihen des laufenden Bretts: 6, im Kippbrett 7 (brettform() setzt sie nach dem Spielstand; auch die Bots lesen sie)
/* KIPPBRETT (Runde 2 Teil C, Zero 22.12.: gewählt „Kippbrett“): 7 × 7, jedes Kind darf einmal je Partie statt eines Wurfs das Brett
   um eine Vierteldrehung kippen, nach links oder rechts. Alle Steine rutschen neu. Vier beim einen: er gewinnt, egal wer kippte.
   Vier bei beiden: unentschieden. Ein volles Brett ist zu Ende, auch wenn noch jemand kippen dürfte (es rutscht ja nichts mehr).
   Im Stand v: kb=1 Kippbrett · k={H,J} Kipps übrig · z={d,s} letzter Kipp mit Richtung und Zugnummer · beide=1 beide haben vier.
   Messung der Regel: _tests/vier_balance.js. */
const VIER_KIPP_AB=16101;                              // ab dieser Fassung (Haupt*1000+Neben) kennt ein Gerät das Kippbrett
const VIER_LEVEL=[{id:'V1',name:'Klassisch',text:'Vier Steine in eine Reihe',kapitel:'Bretter',ohneSterne:true},{id:'V2',name:'Kippbrett',ab:VIER_KIPP_AB,text:'Einmal das ganze Brett kippen',kapitel:'Bretter',ohneSterne:true}];
// Vierteldrehung, d=1 rechts herum, d=-1 links herum. steine: [{x Farbe, c Spalte, von Reihe nach der Drehung, bis Reihe nach dem Rutschen}]
function vierKippen(b,d){
  const N=VIER_C,dreh=Array(N*N).fill(''),neu=Array(N*N).fill(''),steine=[];
  b.forEach((x,i)=>{if(!x)return;const r=Math.floor(i/N),c=i%N;dreh[d>0?c*N+N-1-r:(N-1-c)*N+r]=x;});
  for(let c=0;c<N;c++){let z=N-1;for(let r=N-1;r>=0;r--){const x=dreh[r*N+c];if(!x)continue;neu[z*N+c]=x;steine.push({x,c,von:r,bis:z});z--;}}
  return {neu,steine};
}
// Kippt der Bot (Farbe J)? Rückgabe Richtung oder 0. Er kippt zum Sieg und, wenn er zwei Drohungen nicht mehr abwehren kann. Pieps sieht nur den Sieg.
function vierBotKipp(b,stufe){
  const klug=()=>Math.random()<(BOT_KADER[stufe]||BOT_KADER[2]).klug;
  const siege=(brett,w)=>{let n=0;for(let c=0;c<VIER_C;c++){const i=vierZiel(brett,c);if(i<0)continue;const x=brett.slice();x[i]=w;if(vierSieg(x,w))n++;}return n;};
  if(!b.some(Boolean)||siege(b,'J'))return 0;          // werfen reicht
  const wege=[1,-1].map(d=>({d,n:vierKippen(b,d).neu}));
  const s=wege.find(w=>vierSieg(w.n,'J')&&!vierSieg(w.n,'H'));if(s&&klug())return s.d;
  if(stufe>1&&siege(b,'H')>1&&klug()){const w=wege.find(w=>!vierSieg(w.n,'H')&&!siege(w.n,'H'));if(w)return w.d;}
  return 0;
}
const VIER_PFEIL=d=>'<svg viewBox="0 0 48 48" aria-hidden="true"'+(d<0?' style="transform:scaleX(-1)"':'')+'><rect x="14" y="20" width="20" height="20" rx="3" transform="rotate(18 24 30)"/><path d="M8 20A17 17 0 0 1 38 13"/><path d="M39 4v10H29"/></svg>';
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
// Klang (nur Darstellung): Tonhöhe je Reihe auf der Dur-Pentatonik, unten tief; die Siegreihe klingt als Dreiklang aufwärts
const VIER_LEITER=[0,2,4,7,9,12,14],VIER_DREIKLANG=[0,4,7,12],vierHoehe=h=>Math.pow(2,h/12),vierPan=c=>(c-3)/3*0.5;
const gVier={
  buehne:'brett',title:'🔴 Viererreihe',level:VIER_LEVEL,levelFrei:()=>true,
  v:null,gen:0,myRdy:false,los:false,over:false,serie:null,ids:[],weg:0,uhr:0,vor:-1,_alt:null,_letzt:-1,
  _wurf:-1e9,glanz:0,flug:0,_lebt:false,_amIch:false,      // Darstellung: so viele Steine der Siegreihe leuchten · Fallzeit des letzten Steins · seit dem Start fiel hier ein Stein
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
        sp.onclick=e=>{if(e&&e.detail>0&&performance.now()-this._wurf<900)return;this.tap(c);};   // Finger und Maus wirft zeigen() beim Loslassen; hier Tastatur, Skripte und jeder Tipp, der dort nicht ankam (iPad-Probe 31.12.: „konnte keinen stein legen“)
        bd.appendChild(sp);}
      this.zellen(bd);
      this.zeigen(bd);
      if($('g-vier').insertBefore)for(const w of ['H','J']){const st=document.createElement('div');st.className='vvorrat '+w;st.setAttribute('aria-hidden','true');$('g-vier').insertBefore(st,$('g-vier').firstChild);}   // Steinstapel neben dem Brett
    brettTastatur(bd,VIER_C,'Viererreihe: Spalte wählen',c=>'Spalte '+(c+1));   // v16.60 (U4)
    }
    this.gen=spielGen();                               // v16.9: gemeinsame Rundennummer (ctrl-seq), nicht mehr je Gerät gezählt
    if(this.alteGeraete())return;
    this.raus(bd);this.kippEnde();this.geist=0;this._kippS=0;this._bot=null;this.glanz=0;this.flug=0;this._lebt=false;this._amIch=false;this.linie(null);
    this.v=this.leer(levelNr===1);this.brettform();this.kippKnoepfe();
    this.myRdy=false;this.los=false;this.over=false;this._alt=null;this._letzt=-1;this.vor=-1;this.ids=duellIds();
    $('vier-ready').style.display=this.role()?'block':'none';
    this.weg=0;clearInterval(this.uhr);this.uhr=setInterval(()=>{this.fehlt();this.botKippt();},500);
    this.pub();this.render();
  },
  leer(kipp){const v={gen:this.gen,seq:0,board:Array(VIER_C*(kipp?7:6)).fill(''),turn:this.beginnt(),win:null,line:[]};
    if(kipp){v.kb=1;v.k={H:1,J:1};}return v;},
  nimm(v){this.v=JSON.parse(JSON.stringify(v));this.brettform();},   // fremder Stand: das Brett richtet sich nach ihm
  // Zahl der Reihen und Aussehen nach dem Stand. Spalten bleiben stehen (Tastatur, Zeiger), nur ihre Zellen wechseln.
  brettform(){const n=this.v.board.length/VIER_C,bd=$('vier-brett'),kb=!!this.v.kb;
    if(n!==VIER_R){VIER_R=n;[...bd.children].forEach(sp=>{sp.innerHTML='';});this.zellen(bd);this._alt=null;this._letzt=-1;}
    $('g-vier').classList.toggle('kb',kb);this.regel();},
  zellen(bd){[...bd.children].forEach((sp,c)=>{for(let r=0;r<VIER_R;r++){const z=document.createElement('div');z.className='vzelle';z.dataset.i=r*VIER_C+c;sp.appendChild(z);}});},
  regel(){                                             // ein Satz vor dem Start, für alle im Raum
    let t=$('vier-regel');if(!t){if(!$('g-vier').insertBefore)return;t=document.createElement('div');t.id='vier-regel';t.className='bn-text';$('g-vier').appendChild(t);}
    t.textContent='Du darfst das Brett einmal kippen. Dann rutschen alle Steine neu. Vier in einer Reihe gewinnt.';t.style.display=this.v.kb&&!this.los?'':'none';},
  /* Alte Geräte (vor v16.101) kennen das Kippbrett nicht. Der Gastgeber sieht ihre Fassung und startet es nicht. Läuft es trotzdem an
     (Paarbetrieb, in dem der Gastgeber selbst nicht mitspielt), meldet sich das alte Gerät ohne f:2: altesPaar() legt dann das klassische Brett auf. */
  alteGeraete(){
    if(levelNr!==1||!isHost||soloMode||paarAktiv())return false;
    const kann=v=>{const m=/(\d+)\.(\d+)/.exec(v||'');return v===APP_VERSION||(!!m&&+m[1]*1000+ +m[2]>=VIER_KIPP_AB);};
    const alt=Object.keys(peers).filter(j=>['p2p','poll'].includes(peers[j].mode)&&!kann(peers[j]._verV)).map(j=>nameOf(j));
    if(!alt.length)return false;
    this.v=null;clearInterval(this.uhr);toast('Für das Kippbrett '+(alt.length>1?'müssen ':'muss ')+paarNamenListe(alt)+' erst die Arena aktualisieren.',9000);
    setTimeout(()=>{if(game===gVier&&!this.v)publishCtrl({c:'menu'});},0);return true;},
  altesPaar(){const j=this.oppJid(),g=this.oppG();
    if(!this.v.kb||this.v.seq||!g||j==='bot'||g.f>=2||!g.v||g.v.gen!==this.gen)return;
    this.v=this.leer(false);this.brettform();this.kippKnoepfe();toast(nameOf(j)+' hat eine ältere Arena. Ihr spielt ohne Kippen.',9000);this.pub();},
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
  pub(){if(this.role())publishG({id:'vier',v:this.v,rdy:this.myRdy?this.gen:0,f:2});},
  ready(){if(this.myRdy)return;this.myRdy=true;$('vier-ready').style.display='none';this.pub();this.checkReady();this.render();},
  oppG(){const g=players[this.oppJid()];return (g&&g.id==='vier')?g:null;},
  gVon(j){const g=j===myJid?myG:players[j];return (g&&g.id==='vier')?g:null;},
  checkReady(){
    if(this.los||!this.v)return;
    if(this.role())this.altesPaar();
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
    if(i<0){Klang.fein('spalte_voll',{vol:0.8,pan:vierPan(c),sonst:()=>Klang.daneben()});this.wackeln($('vier-brett').children[c]);return;}                   // Spalte voll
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
    if(!this.v)return;                                 // Start abgelehnt (alteGeraete), gleich geht es ins Menü
    if(!this.role()){this.zuschauen();return;}
    const g=this.oppG();
    if(g&&g.v&&this.v){
      const gg=g.v.gen||0;
      if(!this.chef()&&gg>this.gen){                     // v16.9: wer nicht Chef des Duells ist, folgt dessen Generation
        this.gen=gg;this.kippEnde();this.nimm(g.v);this.kippKnoepfe();this.myRdy=false;this.los=false;this.over=!!g.v.win;this._alt=null;this._lebt=false;this.linie(null);this.glanz=g.v.win?4:0;
        $('vier-ready').style.display='block';
      }else if(gg===this.gen&&(g.v.seq>this.v.seq||(!this.chef()&&g.v.seq===this.v.seq&&g.v.seq>0&&g.v.board.join()!==this.v.board.join()))){
        this.nimm(g.v);}       // gleich viele Züge, anderes Brett: Es gilt das des Chefs
    }
    this.checkReady();this.render();
    if(this.v&&this.v.win)this.finish();
  },
  render(){
    if(!this.v)return;
    const kippt=!!(this.v.z&&this.v.z.s===this.v.seq&&this._kippS!==this.v.seq&&this._alt),vor=this._alt;
    if(this._kippS&&this.v.seq!==this._kippS)this.kippEnde();   // schon der nächste Zug: Schauwerk weg, das Brett zeigt den Stand
    if(kippt){this._alt=null;this._lebt=true;this.vor=-1;}
    const b=this.v.board,neu=this._alt?b.map((x,i)=>x&&this._alt[i]!==x):null;
    const erst=!this._alt;this._alt=b.slice();
    if(neu&&neu.some(Boolean))this._letzt=neu.lastIndexOf(true);
    else if(erst)this._letzt=-1;
    if(neu&&neu.some(Boolean))this._lebt=true;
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
      if(this.glanz&&this.v.line&&this.v.line.indexOf(i)>=0&&this.v.line.indexOf(i)<this.glanz)cls+=' sieg';
      z.className=cls;
    });
    if(kippt){this._kippS=this.v.seq;this.kipptGerade(vor,this.v.z.d);}
    if(this.v.turn!=='J'||this.v.win)vierSchweben(-1);
    this.kippStand();
    const am=this.los&&!this.v.win?this.v.turn:'',gb=$('g-vier');
    gb.classList.toggle('am-H',am==='H');gb.classList.toggle('am-J',am==='J');gb.classList.toggle('ende',this.glanz>0);
    if(gb.style.setProperty)for(const w of ['H','J'])gb.style.setProperty('--rest-'+w,Math.ceil(b.length/2)-b.filter(x=>x===w).length);
    const ich=this.myTurn(),in_=$('vier-info');
    if(ich&&!this._amIch&&this.v.seq>0)setTimeout(()=>{if(game===gVier&&this.myTurn())Regung.los(in_,'huepf');},this.flug);   // erst landet der Stein des anderen, dann meldet sich „Du bist dran“
    this._amIch=ich;
    this.vorschau();
    document.querySelectorAll('#vier-brett .vspalte').forEach(sp=>{
      sp.classList.toggle('kann',this.myTurn()&&vierZiel(b,+sp.dataset.c)>=0);
      sp.classList.toggle('ich-'+me,true);
    });
    this.regel();
    const info=$('vier-info'),opp=nameOf(this.oppJid());
    const e=this.v.win;
    if(e&&!this.glanz&&this._lebt&&(e!=='D'||this.v.beide))return;          // der letzte Stein fliegt noch: nichts verraten
    if(this.geist){info.innerHTML=this.kurz?'Zum Kippen länger drücken.':'Loslassen kippt das Brett.';return;}
    if(this._bot&&this._bot.d&&this._bot.s===this.v.seq)return;   // „will kippen …“ bleibt stehen
    if(e){info.innerHTML=this.v.beide?'Beide haben vier!':e==='D'?'Das Brett ist voll.':'<b style="color:'+duellFarbe(e==='H'?0:1)+'">Vier in einer Reihe!</b>';return;}
    if(!me){info.innerHTML=(this.los?esc(nameOf(this.jidVon(this.v.turn)))+' ist dran …':'Gleich geht es los …');return;}
    const stein='<span class="vmini '+me+'"></span>';
    if(!this.los)info.innerHTML=this.myRdy?'Warte auf '+esc(opp)+' …':'Du spielst '+stein+'. Bereit?';
    else if(typeof HAELFTE!=='undefined'&&HAELFTE)info.innerHTML=esc(nameOf(this.jidVon(this.v.turn)))+' <span class="vmini '+this.v.turn+'"></span> ist dran. '+(this.v.seq<2?'Tippe auf eine Spalte!':'');   // ein Brett für beide: Name statt „Du“
    else if(this.myTurn())info.innerHTML='Du '+stein+' bist dran. '+(this.v.seq<2?'Tippe auf eine Spalte!':'');
    else info.innerHTML=esc(opp)+' überlegt …';
  },
  // v16.9: Zuschauer übernehmen den neuesten Stand eines der beiden Spieler
  zuschauen(){
    const st=this.paar().map(j=>this.gVon(j)).filter(g=>g&&g.v);
    st.sort((a,b)=>(b.v.gen-a.v.gen)||(b.v.seq-a.v.seq));
    if(st[0]&&(!this.v||st[0].v.gen>this.v.gen||(st[0].v.gen===this.v.gen&&st[0].v.seq>this.v.seq))){
      if(this.v&&st[0].v.gen>this.v.gen){this.glanz=0;this._lebt=false;this.linie(null);this.over=false;this.los=false;this._alt=null;this._letzt=-1;}
      this.nimm(st[0].v);this.gen=this.v.gen;}
    this.checkReady();this.render();
    if(this.v&&this.v.win)this.finish();
  },
  finish(){
    if(this.over)return;this.over=true;
    if(!this._lebt){this.glanz=4;this.render();}         // dazugekommen, als schon alles entschieden war: Bild ja, Feuerwerk nein
    else {const g=this.gen;setTimeout(()=>{if(game===gVier&&this.over&&this.gen===g)this.leuchten();},this.flug||0);}   // erst landet der letzte Stein, dann leuchtet die Reihe
    const d=this.paar();
    const gen=this.gen,noch=()=>game===gVier&&this.gen===gen;   // ein altes Schlussbild legt sich nicht über die nächste Partie
    const gekippt=this.v.z&&this.v.z.s===this.v.seq?600:0;
    if(this.v.win==='D'){duellEnde(null);const satz=this.v.beide?'Beide haben vier in einer Reihe.':'Das Brett ist voll.';
      setTimeout(()=>{if(noch())showOverlay('🤝 Unentschieden!',satz);},gekippt?2800:1200);
      this.serie={paar:d.slice().sort().join(),jid:this.beginnt()==='H'?d[1]:d[0]};return;}   // unentschieden: der andere beginnt
    this.serie={paar:d.slice().sort().join(),jid:this.v.win==='H'?d[1]:d[0]};         // wer verlor, beginnt
    const sj=this.jidVon(this.v.win);duellEnde(sj);
    const titel=sj===myJid?'🏆 Du gewinnst!':'✨ '+nameOf(sj)+' gewinnt!';
    setTimeout(()=>{if(noch())showOverlay(titel,'Vier in einer Reihe!');},2200+gekippt);   // Zeit, die Reihe zu sehen
  },
  // Die Siegreihe zündet Stein für Stein, dann zieht sich ein goldener Strich hindurch. Fertig vor dem Schlussbild (2,2 s).
  leuchten(){
    const L=this.v.line,v=this.v,gen=this.gen,ich=this.role()===null||v.win===this.role();
    if(v.beide){this.glanz=8;this.render();}
    if(!L||!L.length||v.beide){Klang.fein('remis',{vol:0.8,streu:0});this.render();return;}
    const ruhig=SAFT_RUHIG,zellen=document.querySelectorAll('#vier-brett .vzelle');
    L.forEach((i,k)=>setTimeout(()=>{
      if(game!==gVier||!this.over||this.gen!==gen)return;
      this.glanz=k+1;this.render();
      Klang.fein('reihe',{vol:(ich?0.7:0.5)+0.08*k,hoehe:vierHoehe(VIER_DREIKLANG[k]),streu:0,pan:vierPan(i%VIER_C),sonst:()=>{if(!k)Klang.punkt();}});
      const z=[...zellen].find(e=>+e.dataset.i===i);
      if(z){Regung.los(z,'puls',{dauer:300});Regung.funken(z,{farben:['#ffd166','#fff3c4',duellFarbe(v.win==='H'?0:1)],n:k===3?14:7,dauer:600});}
      if(k===3)this.linie(L);
    },ruhig?0:k*140));
  },
  linie(L){                                            // Strich durch die Reihe, in Prozent des Bretts: übersteht Drehen und neue Größe
    const bd=$('vier-brett');if(typeof bd.querySelector!=='function'||typeof bd.getBoundingClientRect!=='function')return;
    const alt=bd.querySelector('.vlinie');if(alt&&alt.remove)alt.remove();
    if(!L)return;
    const m=i=>{const z=[...bd.querySelectorAll('.vzelle')].find(e=>+e.dataset.i===i).getBoundingClientRect(),b=bd.getBoundingClientRect();return [(z.left+z.width/2-b.left)/b.width,(z.top+z.height/2-b.top)/b.height,b.width/b.height];};
    const a=m(L[0]),z=m(L[3]),dx=z[0]-a[0],dy=(z[1]-a[1])/a[2],l=document.createElement('div');l.className='vlinie';
    l.style.cssText='left:'+a[0]*100+'%;top:'+a[1]*100+'%;width:'+Math.hypot(dx,dy)*100+'%;rotate:'+Math.atan2(dy,dx)+'rad';bd.appendChild(l);
  },
  // Rückspiel: Klappe auf, die Steine der letzten Partie fallen unten heraus. Nur Schauwerk über dem schon leeren Brett.
  raus(bd){
    if(typeof bd.querySelectorAll!=='function'||SAFT_RUHIG)return;
    bd.querySelectorAll('.vraus').forEach(e=>e.remove());
    if(!this.over||!bd.offsetWidth||VIER_R!==(levelNr===1?7:6))return;
    let n=0;
    [...bd.querySelectorAll('.vspalte')].forEach((sp,c)=>{const f=document.createElement('div');f.className='vflug vraus';
      sp.querySelectorAll('.vzelle').forEach((z,r)=>{const w=z.classList.contains('H')?'H':z.classList.contains('J')?'J':'';if(!w)return;n++;
        const i=document.createElement('i');i.className=w;i.style.cssText='--r:'+r+';animation:vraus .42s '+((VIER_R-1-r)*32+c*16)+'ms both cubic-bezier(.5,0,.9,.6)';f.appendChild(i);});
      if(f.childElementCount){sp.appendChild(f);setTimeout(()=>f.remove(),760);}});
    if(n)Klang.fein('raus',{vol:Math.min(0.85,0.35+n*0.03),streu:0.03});
  },
  // Der Stein fällt hinter dem Brett durch die Löcher: ein Bild für den Flug, die Zelle zeigt ihn erst nach der Landung.
  // Aufprall bei 64 %, Nachsprung bis 88 % (Bild: vflug in g_vier.css). Tiefer Fall heißt lauter und höher gesprungen.
  fallen(z,i,x){
    const r=Math.floor(i/VIER_C),c=i%VIER_C,ms=Math.round(170+150*Math.sqrt(r+1)),sp=z.parentNode,wucht=(r+1)/VIER_R;this.flug=ms;
    const ton=()=>Klang.fein('stein',{vol:0.55+0.4*wucht,hoehe:vierHoehe(VIER_LEITER[VIER_R-1-r]),streu:0.008,pan:vierPan(c),sonst:()=>Klang.zug()});
    if(!sp||typeof sp.querySelector!=='function'||SAFT_RUHIG){ton();this.flug=0;return 0;}
    const f=document.createElement('div');f.className='vflug';f.innerHTML='<i class="'+x+'"></i>';
    f.style.setProperty('--fd',ms+'ms');f.style.setProperty('--r',r);f.style.setProperty('--sprung',(-5-13*wucht).toFixed(1)+'%');sp.appendChild(f);
    Klang.fein('einwurf',{vol:0.6,pan:vierPan(c)});
    setTimeout(()=>{if(game!==gVier||!f.isConnected)return;ton();this.stossen(z,x,wucht);},ms*0.64);
    if(r>1)setTimeout(()=>{if(game===gVier&&f.isConnected)Klang.fein('klack',{vol:0.3+0.4*wucht,hoehe:vierHoehe(VIER_LEITER[VIER_R-1-r]/2),pan:vierPan(c)});},ms*0.88);
    setTimeout(()=>{if(f.remove)f.remove();z.classList.remove('fall');},ms);
    return ms;
  },
  stossen(z,x,wucht){                                  // Aufprall: das Brett gibt nach, Späne in der Farbe des Steins
    const bd=$('vier-brett'),k=(1+4*wucht).toFixed(1);
    if(Regung.geht(bd))bd.animate([{translate:'0 0'},{translate:'0 '+k+'px'},{translate:'0 -'+(k/3).toFixed(1)+'px'},{translate:'0 0'}],{duration:190,easing:'ease-out'});
    Regung.funken(z,{farben:[duellFarbe(x==='H'?0:1),'#dfe8ff'],n:Math.round(3+6*wucht),weite:z.offsetWidth*(0.55+0.25*wucht),dauer:360});
  },
  // ── Kippen ──
  kippDarf(){const b=this.v&&this.v.board;return this.myTurn()&&!!this.v.kb&&this.v.k[this.role()]>0&&b.some(Boolean);},
  kippen(d){
    this.geist=0;if(!this.kippDarf()){this.render();return;}
    this.v=this.gekippt(this.v,this.role(),d);
    this.pub();this.render();if(this.v.win)this.finish();
  },
  gekippt(v,w,d){                                      // neuer Stand nach dem Kipp von w (Kind oder Bot)
    const n=JSON.parse(JSON.stringify(v)),g=w==='H'?'J':'H';n.board=vierKippen(v.board,d).neu;n.k[w]--;n.seq++;n.z={d,s:n.seq};n.line=[];
    const a=vierSieg(n.board,w),b=vierSieg(n.board,g);
    if(a&&b){n.win='D';n.beide=1;n.line=a.concat(b);}else if(a||b){n.win=a?w:g;n.line=a||b;}else n.turn=g;
    return n;
  },
  // Der Bot kippt hier, botVier (solo.js) wirft nur. Er zeigt es kurz an, solange wartet sein Wurf.
  botKippt(){
    const v=this.v;if(!v||!v.kb||!this.los||this.over||v.turn!=='J'||this.jidVon('J')!=='bot'||!v.k.J)return;
    if(!this._bot||this._bot.s!==v.seq){const d=vierBotKipp(v.board,soloStufe);this._bot={s:v.seq,d,t:now()+1200};
      if(d){botMerk.vDenk=Infinity;botMerk.vWahl=null;vierSchweben(-1);this.neigen(d);$('vier-info').innerHTML=esc(nameOf('bot'))+' will kippen …';}return;}
    if(!this._bot.d||now()<this._bot.t)return;
    const d=this._bot.d;this._bot.d=0;botMerk.vDenk=0;botUp({id:'vier',v:this.gekippt(v,'J',d),rdy:this.gen});
  },
  neigen(d){const bd=$('vier-brett');if(bd.style&&bd.style.setProperty){const an=d&&!SAFT_RUHIG;bd.style.setProperty('--neig',(an?d*7:0)+'deg');bd.style.setProperty('--neigs',an?0.92:1);}},
  // Je Spieler ein Feld neben dem Brett: bei mir zwei Knöpfe, beim anderen das Zeichen, dass er noch kippen darf
  kippKnoepfe(){
    const gb=$('g-vier');if(typeof gb.querySelectorAll!=='function'||typeof gb.appendChild!=='function'||!gb.insertBefore)return;
    gb.querySelectorAll('.vkipp').forEach(e=>e.remove());if(!this.v.kb)return;
    for(const w of ['H','J']){const f=document.createElement('div');f.className='vkipp '+w;
      if(w===this.role())for(const d of [-1,1]){const k=document.createElement('button');k.type='button';k.className='vkippk';k.dataset.d=d;
        k.setAttribute('aria-label',d<0?'Brett nach links kippen':'Brett nach rechts kippen');k.innerHTML=VIER_PFEIL(d);this.kippGriff(k,d);f.appendChild(k);}
      else{f.innerHTML='<span class="vkippz">'+VIER_PFEIL(1)+'</span>';f.setAttribute('role','img');}
      gb.appendChild(f);}
  },
  // Halten zeigt die Geister-Steine, Loslassen kippt, vom Knopf wegziehen bricht ab (wie beim Wurf). Kurzes Antippen kippt nie: Es geht nur einmal.
  kippGriff(k,d){
    let halt=null,seit=0,weg=0;
    const zeig=x=>{this.kurz=false;if(this.geist===x)return;this.geist=x;if(x)Klang.fein('wahl',{vol:0.5,hoehe:0.8});this.render();},auf=()=>{const b=k.getBoundingClientRect();return e=>e.clientX>b.left-14&&e.clientX<b.right+14&&e.clientY>b.top-14&&e.clientY<b.bottom+14;};
    k.addEventListener('contextmenu',e=>e.preventDefault());
    k.addEventListener('pointerdown',e=>{if(halt!==null||e.button>0)return;e.preventDefault();if(!this.kippDarf()){this.wackeln(k);return;}
      clearTimeout(weg);halt=e.pointerId;seit=performance.now();try{k.setPointerCapture(halt);}catch(x){}zeig(d);});
    k.addEventListener('pointermove',e=>{if(e.pointerId===halt)zeig(this.kippDarf()&&auf()(e)?d:0);});
    k.addEventListener('pointerup',e=>{if(e.pointerId!==halt)return;halt=null;if(!auf()(e)||!this.geist){zeig(0);return;}
      if(performance.now()-seit>=350){this.kippen(d);return;}
      this.kurz=true;this.render();const s=this.v.seq;weg=setTimeout(()=>{if(this.v&&this.v.seq===s&&halt===null)zeig(0);},1600);});   // nur angetippt: kurz zeigen, nicht kippen
    k.addEventListener('pointercancel',e=>{if(e.pointerId===halt){halt=null;zeig(0);}});
    k.addEventListener('keydown',e=>{if(e.key==='Escape'){zeig(0);return;}if(e.key!=='Enter'&&e.key!==' ')return;e.preventDefault();if(e.repeat)return;
      if(!this.kippDarf())this.wackeln(k);else if(this.geist===d)this.kippen(d);else{clearTimeout(weg);zeig(d);}});   // Tastatur: erst zeigen, dann kippen
    k.addEventListener('blur',()=>{if(halt===null)zeig(0);});
  },
  kippStand(){                                         // Knöpfe und Zeichen nach dem Stand, dazu die Geister-Steine
    const gb=$('g-vier'),bd=$('vier-brett');if(typeof gb.querySelectorAll!=='function')return;
    if(!this.kippDarf())this.geist=0;
    if(!this._bot||!this._bot.d)this.neigen(this.geist);
    if(this.v.kb)for(const w of ['H','J'])gb.querySelectorAll('.vkipp.'+w).forEach(f=>{f.classList.toggle('leer',!this.v.k[w]);f.classList.toggle('darf',w===this.role()&&this.kippDarf());
      if(w!==this.role())f.setAttribute('aria-label',nameOf(this.jidVon(w))+(this.v.k[w]?' darf noch kippen':' hat schon gekippt'));});
    bd.classList.toggle('geist',!!this.geist);if(!this.geist)return;
    const n=vierKippen(this.v.board,this.geist).neu;
    bd.querySelectorAll('.vzelle').forEach(z=>{const x=n[+z.dataset.i];z.className='vzelle'+(x?' '+x+' gs':'');});
  },
  /* Das Brett dreht sich mit den alten Steinen, dann rutschen sie hinter den Löchern nach unten. Nur Schauwerk: Der neue Stand gilt sofort,
     ein Wurf währenddessen beendet es (render → kippEnde). Die Steine liegen auf einer eigenen Ebene, in Drehlage; solange das Brett
     dreht, steht die Ebene um dieselbe Vierteldrehung zurück, am Ende springen beide auf null, ohne dass man es sieht (das Lochraster ist quadratisch). */
  kipptGerade(alt,d){
    const bd=$('vier-brett');this.flug=0;this.neigen(0);$('vier-info').innerHTML='Das Brett kippt!';
    if(SAFT_RUHIG||!Regung.geht(bd)||!bd.offsetWidth){Klang.fein('steine',{vol:0.8,sonst:()=>Klang.zug()});return;}
    const {steine}=vierKippen(alt,d),T=460,e=document.createElement('div');e.className='vdreh';
    e.style.transform='rotate('+(-90*d)+'deg)';bd.classList.add('kippt');
    let ende=0;const bild=steine.map(s=>{const i=document.createElement('i');i.className=s.x;i.style.cssText='--c:'+s.c+';--r:'+s.von;e.appendChild(i);return i;});
    bd.appendChild(e);this._dreh=[bd.animate([[0,1],[d*50,.86,.5],[d*90,1]].map(([w,g,o])=>({transform:'translate(-50%,-50%) rotate('+w+'deg) scale('+g+')',...(o?{offset:o}:{})})),{duration:T,easing:'cubic-bezier(.45,0,.3,1)'})];
    Klang.fein('kippen',{vol:0.8,streu:0.02,pan:d*0.2,sonst:()=>Klang.zug()});
    steine.forEach((s,k)=>{const h=s.bis-s.von;if(!h)return;const ms=130+125*Math.sqrt(h),ab=T+s.c*14;ende=Math.max(ende,ab+ms);
      this._dreh.push(bild[k].animate([{translate:'0 0',easing:'cubic-bezier(.45,0,.9,.55)'},{translate:'0 calc('+h+'*var(--p))',offset:.74,easing:'ease-out'},
        {translate:'0 calc('+h+'*var(--p) - 7%)',offset:.87,easing:'ease-in'},{translate:'0 calc('+h+'*var(--p))'}],{duration:ms,delay:ab,fill:'forwards'}));});
    const seq=this.v.seq,noch=()=>game===gVier&&this._kippS===seq&&e.isConnected;
    setTimeout(()=>{if(noch()){e.style.transform='';e.className='vdreh faellt';}},T);   // die Maske kostet Bildzeit: erst, wenn die Steine zwischen den Löchern unterwegs sind
    this.flug=Math.round((ende||T)+20);
    if(ende)setTimeout(()=>{if(!noch())return;Klang.fein('steine',{vol:0.45+0.45*Math.min(1,steine.filter(s=>s.bis>s.von).length/10),sonst:()=>Klang.zug()});
      bd.animate([{translate:'0 0'},{translate:'0 5px'},{translate:'0 -2px'},{translate:'0 0'}],{duration:220,easing:'ease-out'});},T+150);
    setTimeout(()=>{if(noch())this.kippEnde();},this.flug);
  },
  kippEnde(){const bd=$('vier-brett');(this._dreh||[]).forEach(a=>a.cancel());this._dreh=null;if(typeof bd.querySelectorAll!=='function')return;
    bd.querySelectorAll('.vdreh').forEach(e=>{if(e.remove)e.remove();});bd.classList.remove('kippt');},
  wackeln(e){if(!e||!e.classList||!e.offsetWidth)return;e.classList.remove('wackelt');void e.offsetWidth;e.classList.add('wackelt');},
  // Vorschau: Aufsetzen zeigt, wo der Stein landet, Ziehen wechselt die Spalte, Loslassen wirft, neben dem Brett loslassen bricht ab
  vorschau(){
    const c=this.vor,i=c>=0&&this.myTurn()?vierZiel(this.v.board,c):-1;
    document.querySelectorAll('#vier-brett .vspalte').forEach(sp=>sp.classList.toggle('zielt',i>=0&&+sp.dataset.c===c));
    document.querySelectorAll('#vier-brett .vzelle').forEach(z=>z.classList.toggle('vor-'+this.role(),+z.dataset.i===i));
  },
  zeigen(bd){
    if(typeof bd.getBoundingClientRect!=='function')return;   // Node-Attrappe
    const spalte=e=>{const q=bd.getBoundingClientRect(),d=24,b=bd.offsetWidth/2,h=bd.offsetHeight/2,x=(q.left+q.right)/2,y=(q.top+q.bottom)/2,r={left:x-b,right:x+b,top:y-h,bottom:y+h,width:2*b};   // auch wenn sich das Brett gerade dreht
      if(e.clientX<r.left-d||e.clientX>r.right+d||e.clientY<r.top-d||e.clientY>r.bottom+d)return -1;
      return Math.max(0,Math.min(VIER_C-1,Math.floor((e.clientX-r.left)/r.width*VIER_C)));};
    let halt=null;
    const setz=c=>{if(c===this.vor)return;this.vor=c;this.vorschau();
      if(halt!==null&&c>=0&&this.myTurn())Klang.fein('wahl',{vol:0.45,ab:70,pan:vierPan(c),hoehe:1+c*0.03});};   // nur unter dem Finger, nicht bei schwebender Maus
    bd.addEventListener('pointerdown',e=>{if(e.button>0||(halt!==null&&!e.isPrimary))return;halt=e.pointerId;try{bd.setPointerCapture(halt);}catch(x){}setz(spalte(e));});
    bd.addEventListener('pointermove',e=>{if(e.pointerId===halt||(halt===null&&e.pointerType==='mouse'))setz(spalte(e));});
    bd.addEventListener('pointerup',e=>{if(e.pointerId!==halt)return;halt=null;const c=spalte(e);setz(-1);if(c>=0){this._wurf=performance.now();this.tap(c);}});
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
  destroy(){clearInterval(this.uhr);this.kippEnde();this.neigen(0);this.geist=0;$('vier-ready').style.display='none';}
};
$('vier-ready').onclick=()=>gVier.ready();

registerGame('vier',gVier);
