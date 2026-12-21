/* ════════════ SPIEL · LEUCHTFEUER (2–8 · ruhiger Weg reicht) ════════════════
   Herkunft: Antigravity-Prototyp (D:\Antigravity\werft_arena_prototypen\games\leucht.js,
   13.12.2026, Zero: „ich gebe dir die freie hand die Prototypen zu bauen … Er integriert es dan“).
   Spiellogik, Bojen und Klänge von Antigravity; Netzschicht, Bot-Anschluss und Großformat
   in v16.28 ergänzt (der Prototyp lief nur lokal gegen einen Bot).
   5 leuchtende Hafen-Bojen spielen eine wachsende Licht- und Marimba-Folge vor
   (C-Dur-Pentatonik). Alle spielen gleichzeitig dieselbe Folge nach.
   · 5 Runden: Länge 3 → 4 → 5 → 6 → 7.
   · Kein Ausscheiden: jeder richtige Schritt +1, ganze Folge +2 Bonus.
   · Ohne Ton und farbenblind spielbar: 5 Farben + 5 Symbole + Nummern 1–5.
   Netz wie Schätzduell: Der Host ist Spielleiter (Runde, Seed, Phase, Ergebnisse);
   jedes Gerät erzeugt die Folge aus dem Seed selbst und sendet nur sein Ergebnis. */
const LF_RUNDEN=5,LF_LAENGEN=[3,4,5,6,7],LF_AUF=4200,LF_FRIST=30000;
const LF_BOJEN=[
  {id:0,name:'Welle', col:'#5aa7ff',glow:'rgba(90,167,255,0.65)', hz:523.25,
   svg:'<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"><path d="M4 21c3.5-6 7-6 10.5 0s7 6 10.5 0 4.5-4 7-1"/></svg>'},
  {id:1,name:'Sonne', col:'#ff8a5f',glow:'rgba(255,138,95,0.65)', hz:587.33,
   svg:'<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"><circle cx="18" cy="18" r="6" fill="currentColor"/><path d="M18 4v4M18 28v4M4 18h4M28 18h4M8.1 8.1l2.8 2.8M25.1 25.1l2.8 2.8M27.9 8.1l-2.8 2.8M10.9 25.1l-2.8 2.8"/></svg>'},
  {id:2,name:'Stern', col:'#3ddc97',glow:'rgba(61,220,151,0.65)', hz:659.25,
   svg:'<svg viewBox="0 0 36 36" fill="currentColor"><path d="M18 4l4.1 8.6 9.4 1.3-6.8 6.5 1.7 9.4L18 25.3 9.6 29.8l1.7-9.4-6.8-6.5 9.4-1.3z"/></svg>'},
  {id:3,name:'Mond',  col:'#b493ff',glow:'rgba(180,147,255,0.65)',hz:783.99,
   svg:'<svg viewBox="0 0 36 36" fill="currentColor"><path d="M24.5 23.5A11 11 0 0 1 13.5 7.5a11.5 11.5 0 1 0 14 14.5 10.8 10.8 0 0 1-3 1.5z"/></svg>'},
  {id:4,name:'Anker', col:'#ffd166',glow:'rgba(255,209,102,0.65)',hz:880.00,
   svg:'<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="8.5" r="3"/><path d="M18 11.5V29M12 16h12M9 22a9 9 0 0 0 18 0"/></svg>'}
];
function lfRng(seed){let s=seed>>>0||1;return()=>{s^=s<<13;s>>>=0;s^=s>>17;s^=s<<5;s>>>=0;return s/4294967296;};}
function leuchtFolge(runde,seed){
  const rnd=lfRng((seed||1)+runde*251);
  const len=LF_LAENGEN[Math.min(LF_LAENGEN.length-1,Math.max(0,runde-1))];
  const out=[];
  for(let i=0;i<len;i++){
    let b=Math.floor(rnd()*LF_BOJEN.length);
    // nie dreimal dieselbe Boje hintereinander (bleibt melodisch)
    if(i>=2&&out[i-1]===b&&out[i-2]===b)b=(b+1+Math.floor(rnd()*4))%LF_BOJEN.length;
    out.push(b);
  }
  return out;
}
function leuchtWerten(folge,eingaben){
  let ok=0;
  for(let i=0;i<folge.length;i++){if(eingaben[i]===folge[i])ok++;else break;}
  const perfekt=ok===folge.length;
  return {ok,len:folge.length,perfekt,pkt:ok+(perfekt?2:0)};
}
function leuchtBotErgebnis(folge,profil,rnd){
  rnd=rnd||Math.random;
  const sicher=profil.leuchtSicher!=null?profil.leuchtSicher:4;
  const fehler=profil.leuchtFehler!=null?profil.leuchtFehler:0.15;
  let ok=0;
  for(let i=0;i<folge.length;i++){
    const chance=i<sicher?(fehler*0.25):(fehler*(1+(i-sicher)*0.55));
    if(rnd()<chance)break;
    ok++;
  }
  const perfekt=ok===folge.length;
  return {ok,len:folge.length,perfekt,pkt:ok+(perfekt?2:0)};
}
// Host rechnet die Punkte aus ok/Länge selbst nach (kein Gerät kann sich Punkte schicken)
function leuchtPruefe(e,runde){
  const len=LF_LAENGEN[Math.min(LF_LAENGEN.length-1,Math.max(0,runde-1))];
  const ok=Math.max(0,Math.min(len,Math.floor(+((e&&e.ok)||0))));
  const perfekt=ok===len;
  return {ok,len,perfekt,pkt:ok+(perfekt?2:0)};
}
const lfSchrittMs=r=>Math.max(430,580-r*28);
const lfZeigeMs=r=>550+LF_LAENGEN[Math.min(4,Math.max(0,r-1))]*lfSchrittMs(r)+220;

const gLeucht={
  buehne:'form',title:'💡 Leuchtfeuer',
  L:null,gen:0,r:0,ergR:0,meinErg:null,folge:[],eingaben:[],phase:'',timers:[],loop:0,_auf:0,
  leiter(){return isHost?(myG&&myG.id==='leucht'?myG:null):(players['0']&&players['0'].id==='leucht'?players['0']:null);},
  init(){
    this.r=0;this.ergR=0;this.meinErg=null;this._auf=0;this.phase='';this.clearTimers();
    this.baueBojen();this.bindKeys();
    if(isHost){this.gen++;this.L={id:'leucht',gen:this.gen,r:0,phase:'start',pkt:{},t:now()};publishG(this.L);}
    else publishG({id:'leucht',gen:0,r:0,erg:null});
    $('lf-runde').textContent='';$('lf-info').textContent='Gleich geht es los …';
    $('lf-erg').innerHTML='';$('lf-dots').innerHTML='';
    this.setBojenAktiv(false);this.stand({pkt:{}});
    clearInterval(this.loop);this.loop=setInterval(()=>this.takt(),250);
  },
  clearTimers(){this.timers.forEach(t=>clearTimeout(t));this.timers=[];},
  later(fn,ms){const id=setTimeout(fn,ms);this.timers.push(id);return id;},
  takt(){if(isHost)this.leite();this.folgen();},
  // ── Host: Spielleitung ──
  leite(){
    const L=this.L;if(!L)return;const t=now();
    if(L.phase==='start'&&t-L.t>1500)this.neueRunde();
    else if(L.phase==='spiel'){
      const alle=roster.every(([j])=>this.ergVon(j)!=null);
      if(alle||t-L.t>lfZeigeMs(L.r)+LF_FRIST+LF_LAENGEN[L.r-1]*3000)this.aufloesen();
    }
    else if(L.phase==='auf'&&t-L.t>LF_AUF){
      if(L.r>=LF_RUNDEN){L.phase='ende';L.t=t;publishG({...L});}
      else this.neueRunde();
    }
  },
  neueRunde(){
    const L=this.L;L.r++;L.seed=Math.floor(Math.random()*1e9);L.phase='spiel';L.t=now();L.erg=null;
    publishG({...L});
  },
  ergVon(j){
    if(j===myJid)return this.ergR===this.L.r?this.meinErg:null;
    const g=players[j];return (g&&g.id==='leucht'&&g.gen===this.L.gen&&g.r===this.L.r)?g.erg:null;
  },
  aufloesen(){
    const L=this.L;
    const liste=roster.map(([j])=>({j,e:this.ergVon(j)})).filter(x=>x.e)
      .map(x=>{const e=leuchtPruefe(x.e,L.r);return {j:x.j,ok:e.ok,len:e.len,perfekt:e.perfekt,p:e.pkt};});
    liste.forEach(x=>{L.pkt[x.j]=(L.pkt[x.j]||0)+x.p;});
    liste.sort((a,b)=>b.p-a.p);
    L.erg=liste;L.phase='auf';L.t=now();
    publishG({...L});
  },
  // ── alle: dem Leiter folgen ──
  folgen(){
    const L=this.leiter();if(!L||(!L.r&&L.phase!=='ende'))return;
    if(L.phase==='spiel'&&this.r!==L.r){this.r=L.r;this.starteRunde(L);}
    if(L.phase==='auf'&&this._auf!==L.r){this._auf=L.r;this.zeigeErgebnis(L);}
    if(L.phase==='ende'&&this._auf!=='ende'){this._auf='ende';this.ende(L);}
  },
  baueBojen(){
    const wrap=$('lf-bojen');if(!wrap||wrap.querySelector('.lf-boje'))return;
    wrap.innerHTML=LF_BOJEN.map(b=>'<button type="button" class="lf-boje" data-b="'+b.id+'" style="--bc:'+b.col+';--bglow:'+b.glow+'" aria-label="'+b.name+' ('+(b.id+1)+')">'
      +'<span class="lf-ring"></span><span class="lf-sym">'+b.svg+'</span><span class="lf-num">'+(b.id+1)+'</span></button>').join('');
    wrap.querySelectorAll('.lf-boje').forEach(btn=>btn.addEventListener('pointerdown',e=>{e.preventDefault();gLeucht.tippe(+btn.dataset.b);}));
  },
  bindKeys(){
    if(this._onKey)window.removeEventListener('keydown',this._onKey);
    this._onKey=e=>{if(game!==gLeucht||this.phase!=='tippen')return;
      if(e.key>='1'&&e.key<='5'){e.preventDefault();this.tippe(+e.key-1);}};
    window.addEventListener('keydown',this._onKey);
  },
  leuchteBoje(id,dauer,ton){
    const btn=document.querySelector('#lf-bojen .lf-boje[data-b="'+id+'"]');if(!btn)return;
    btn.classList.remove('an');void btn.offsetWidth;btn.classList.add('an');
    if(ton!==false)Klang.leucht(id,LF_BOJEN[id].hz);
    this.later(()=>btn.classList.remove('an'),dauer||360);
  },
  punkteZeigen(fehlerBei){
    $('lf-dots').innerHTML=this.folge.map((_,i)=>'<span class="lf-dot'+(i<this.eingaben.length?' ok':(fehlerBei===i?' hinweis':''))+'"></span>').join('');
  },
  setBojenAktiv(an){document.querySelectorAll('#lf-bojen .lf-boje').forEach(b=>b.classList.toggle('bereit',an));},
  starteRunde(L){
    this.clearTimers();
    this.folge=leuchtFolge(L.r,L.seed);this.eingaben=[];this.meinErg=null;this.phase='zeigen';
    $('lf-runde').textContent='Runde '+L.r+' von '+LF_RUNDEN+': '+this.folge.length+' Signale';
    $('lf-info').textContent='Schau genau hin und merk dir das Muster …';
    $('lf-erg').innerHTML='';this.setBojenAktiv(false);this.punkteZeigen(-1);this.stand(L);
    const schritt=lfSchrittMs(L.r);
    this.later(()=>{
      this.folge.forEach((b,i)=>this.later(()=>{if(game===gLeucht)this.leuchteBoje(b,Math.round(schritt*0.62),true);},i*schritt));
      this.later(()=>{if(game!==gLeucht||this.r!==L.r)return;
        this.phase='tippen';this.setBojenAktiv(true);
        $('lf-info').textContent='Du bist dran — tippe das Muster nach!';},this.folge.length*schritt+220);
    },550);
  },
  tippe(id){
    if(this.phase!=='tippen')return;
    const idx=this.eingaben.length,soll=this.folge[idx];
    if(id===soll){
      this.leuchteBoje(id,280,true);this.eingaben.push(id);this.punkteZeigen(-1);
      if(this.eingaben.length===this.folge.length)this.abgeben();
    }else{
      // sanft: kein Buzzer, die gesuchte Boje blinkt kurz als Hilfe
      Klang.daneben();this.punkteZeigen(idx);this.daneben(id);
      const h=document.querySelector('#lf-bojen .lf-boje[data-b="'+soll+'"]');
      if(h){h.classList.add('hilfe');this.later(()=>h.classList.remove('hilfe'),700);}
      this.abgeben();
    }
  },
  // fein B10 (Betatest 2A): die falsch getippte Boje wackelt kurz und blinkt bernsteinfarben, nie rot.
  // Deckkraft steht in den Schlüsselbildern, weil abgeben() die Bojen gleich danach dimmt.
  daneben(id){
    const b=document.querySelector&&document.querySelector('#lf-bojen .lf-boje[data-b="'+id+'"]');
    if(!b||!b.animate)return;
    const glanz='0 0 26px 5px rgba(255,177,77,.75)',rand='#ffb14d';
    b.animate(SAFT_RUHIG?[{opacity:1,borderColor:rand,boxShadow:glanz},{opacity:1,borderColor:rand,boxShadow:glanz,offset:.7},{}]
      :[{opacity:1,transform:'translateX(0)',borderColor:rand,boxShadow:glanz},{opacity:1,transform:'translateX(-7px) rotate(-3deg)',offset:.2},
        {opacity:1,transform:'translateX(7px) rotate(3deg)',offset:.4},{opacity:1,transform:'translateX(-5px) rotate(-2deg)',offset:.6},
        {opacity:1,transform:'translateX(3px)',borderColor:rand,boxShadow:glanz,offset:.8},{}],{duration:SAFT_RUHIG?500:560,easing:'ease-out'});
  },
  abgeben(){
    const L=this.leiter();if(!L)return;
    const e=leuchtWerten(this.folge,this.eingaben);
    this.phase='warten';this.setBojenAktiv(false);this.meinErg=e;this.ergR=this.r;
    if(e.perfekt){Klang.punkt();LF_BOJEN.forEach((b,i)=>this.later(()=>this.leuchteBoje(b.id,180,false),i*55));}
    $('lf-info').textContent=(e.perfekt?'Stark! Volle Folge + Bonus!':e.ok?'Gut gemerkt: '+e.ok+' von '+e.len+'.':'Knapp daneben! Unten siehst du das Muster.')   // fein: nie „0 von 3“ loben+(playerCount()>1?' Warte auf die anderen …':'');
    if(!e.perfekt)$('lf-erg').innerHTML=this.musterHtml();
    if(!isHost)publishG({id:'leucht',gen:L.gen,r:this.r,erg:e});
  },
  musterHtml(){
    return '<div class="lf-muster">Muster: '+this.folge.map(id=>'<span class="lf-chip" style="border-color:'+LF_BOJEN[id].col+';color:'+LF_BOJEN[id].col+'">'+(id+1)+'</span>').join(' → ')+'</div>';
  },
  zeigeErgebnis(L){
    this.phase='auf';this.setBojenAktiv(false);this.clearTimers();
    const zeile=x=>'<div class="lf-row"><span class="cd" style="background:'+colorOf(x.j)+'"></span><span class="lf-rn">'+(x.j===myJid?'Du':esc(nameOf(x.j)))+'</span>'
      +'<span class="lf-rb">'+(x.perfekt?'★ Perfekt!':x.ok+'/'+x.len+' richtig')+'</span><b>+'+x.p+'</b></div>';
    const fehlt=roster.filter(([j])=>!(L.erg||[]).some(x=>x.j===j)).map(([j])=>'<div class="lf-row"><span class="cd" style="background:'+colorOf(j)+'"></span><span class="lf-rn">'+(j===myJid?'Du':esc(nameOf(j)))+'</span><span class="lf-rb">kein Ergebnis</span><b>+0</b></div>').join('');
    const mein=(L.erg||[]).find(x=>x.j===myJid);
    $('lf-erg').innerHTML=(mein&&mein.perfekt?'':this.musterHtml())+(L.erg||[]).map(zeile).join('')+fehlt;
    $('lf-info').textContent=L.r<LF_RUNDEN?'Die nächste Runde kommt gleich …':'Das war die letzte Runde!';
    const e=L.erg||[];
    if(e[0]&&(e.length<2||e[0].p>e[1].p))BotFig.punkt(e[0].j);
    if(!(mein&&mein.perfekt))Klang.tipp();
    this.stand(L);
  },
  stand(L){
    $('lf-stand').innerHTML=roster.map(([j])=>'<span class="lf-pill"><span class="cd" style="background:'+colorOf(j)+'"></span>'+(j===myJid?'Du':esc(nameOf(j)))+' <b>'+((L.pkt||{})[j]||0)+'</b></span>').join('');
  },
  ende(L){
    this.phase='ende';this.setBojenAktiv(false);this.stand(L);
    const st=roster.map(([j])=>({j,p:(L.pkt||{})[j]||0})).sort((a,b)=>b.p-a.p);
    const sub=st.map(x=>(x.j===myJid?'Du':nameOf(x.j))+': '+x.p).join(', ');
    if((typeof soloAllein!=='undefined'&&soloAllein)){                          // v16.55: allein zählt die Bestmarke
      const p=st[0]?st[0].p:0,f=n=>n+(n===1?' Punkt':' Punkte'),b=alleinBestmarke('punkte',p,f);
      setTimeout(()=>{if(game===gLeucht)showOverlay(b.neu&&b.alt>0?'🎉 Neue Bestmarke!':'💡 '+f(p)+' gemerkt!',(b.neu&&b.alt>0?f(p)+'. ':'')+b.text);},400);
      return;}
    setTimeout(()=>{if(game!==gLeucht)return;
      if(st.length>1&&st[0].p===st[1].p)showOverlay('🤝 Gleichauf!',sub);
      else showOverlay(st[0]&&st[0].j===myJid?'🏆 Du merkst dir am meisten!':'✨ '+nameOf(st[0]?st[0].j:'')+' merkt sich am meisten!',sub);},400);
  },
  onSnap(){},
  onLeave(){},
  destroy(){
    clearInterval(this.loop);this.loop=0;this.clearTimers();
    if(this._onKey){window.removeEventListener('keydown',this._onKey);this._onKey=null;}
  }
};
registerGame('leucht',gLeucht);
