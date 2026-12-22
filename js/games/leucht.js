/* ════════════ SPIEL · LEUCHTFEUER (2–8 · ruhiger Weg reicht) ════════════════
   Herkunft: Antigravity-Prototyp (D:\Antigravity\werft_arena_prototypen\games\leucht.js,
   13.12.2026, Zero: „ich gebe dir die freie hand die Prototypen zu bauen … Er integriert es dan“).
   Spiellogik, Bojen und Klänge von Antigravity; Netzschicht, Bot-Anschluss und Großformat
   in v16.28 ergänzt (der Prototyp lief nur lokal gegen einen Bot).
   5 leuchtende Hafen-Bojen spielen eine wachsende Licht- und Marimba-Folge vor
   (C-Dur-Pentatonik). Alle spielen gleichzeitig dieselbe Folge nach.
   · 5 Runden: Länge 3 → 4 → 5 → 6 → 7.
   · Kein Ausscheiden: jeder richtige Schritt +1, ganze Folge +2 Bonus.
   · Nachtauftrag 22.12.: Nach einem falschen Tipp zeigt sich die richtige Boje und es geht weiter (nur wenn der Gastgeber
     L.w=1 schickt, sonst endet die Runde wie in v16.98: ein Raum, eine Regel). Sichtbare Frist, geteilte Spitze → eine Stechrunde.
     Ganz allein wächst die Folge nach Runde 5 weiter, solange alles stimmt.
   · Ohne Ton und farbenblind spielbar: 5 Farben + 5 Symbole + Nummern 1–5.
   Netz wie Schätzduell: Der Host ist Spielleiter (Runde, Seed, Phase, Ergebnisse);
   jedes Gerät erzeugt die Folge aus dem Seed selbst und sendet nur sein Ergebnis. */
const LF_RUNDEN=5,LF_LAENGEN=[3,4,5,6,7,7],LF_AUF=4200,LF_SPERRE=450;   // sechster Eintrag: Stechen (v16.98 klemmt dort auch auf 7)
const LF_LEVEL=[{id:'LF1',name:'Klassisch',kapitel:'Spielart',ohneSterne:true,text:'Merk dir das Muster'},
  {id:'LF2',name:'Signalkette',ab:16101,kapitel:'Spielart',ohneSterne:true,text:'Reihum hängt ihr Bojen an'}];   // leucht_kette.js
const lfAllein=()=>typeof soloAllein!=='undefined'&&soloAllein;
const lfLaenge=r=>r>LF_RUNDEN&&lfAllein()?r+2:LF_LAENGEN[Math.min(LF_LAENGEN.length-1,Math.max(0,r-1))];
const lfFristMs=r=>6000+lfLaenge(r)*2000;               // Zeit zum Nachtippen: 12 s in Runde 1, 20 s in Runde 5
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
  const len=lfLaenge(runde);
  const out=[];
  for(let i=0;i<len;i++){
    let b=Math.floor(rnd()*LF_BOJEN.length);
    // nie dreimal dieselbe Boje hintereinander (bleibt melodisch)
    if(i>=2&&out[i-1]===b&&out[i-2]===b)b=(b+1+Math.floor(rnd()*4))%LF_BOJEN.length;
    out.push(b);
  }
  return out;
}
// weiter: jeder richtige Platz zählt; sonst (alter Gastgeber) nur bis zum ersten Fehler
function leuchtWerten(folge,eingaben,weiter){
  let ok=0;
  for(let i=0;i<folge.length;i++){if(eingaben[i]===folge[i])ok++;else if(!weiter)break;}
  const perfekt=ok===folge.length;
  return {ok,len:folge.length,perfekt,pkt:ok+(perfekt?2:0)};
}
function leuchtBotErgebnis(folge,profil,rnd){
  rnd=rnd||Math.random;
  const sicher=profil.leuchtSicher!=null?profil.leuchtSicher:4;
  const fehler=profil.leuchtFehler!=null?profil.leuchtFehler:0.15;
  const weiter=!!(gLeucht.L&&gLeucht.L.w);let ok=0,daneben=0;   // spielt nach derselben Regel; nach einem Fehler verliert er leichter den Faden
  for(let i=0;i<folge.length;i++){
    const chance=i<sicher?(fehler*0.25):(fehler*(1+(i-sicher)*0.55));
    if(rnd()<chance*(weiter?1.15:1)+(daneben?0.2:0)){daneben++;if(!weiter)break;}
    else ok++;
  }
  const perfekt=ok===folge.length;
  return {ok,len:folge.length,perfekt,pkt:ok+(perfekt?2:0)};
}
// Host rechnet die Punkte aus ok/Länge selbst nach (kein Gerät kann sich Punkte schicken)
function leuchtPruefe(e,runde){
  const len=lfLaenge(runde);
  const ok=Math.max(0,Math.min(len,Math.floor(+((e&&e.ok)||0))));
  const perfekt=ok===len;
  return {ok,len,perfekt,pkt:ok+(perfekt?2:0)};
}
const lfSchrittMs=r=>Math.max(430,580-r*28);
const lfZeigeMs=r=>550+lfLaenge(r)*lfSchrittMs(r)+220;

const lfKlang=(n,o,sonst)=>{if(Klang.fein)Klang.fein(n,Object.assign({sonst},o));else if(sonst)sonst();};
const lfRegt=()=>typeof Regung!=='undefined';
const gLeucht={
  buehne:'form',title:'💡 Leuchtfeuer',level:LF_LEVEL,levelFrei:()=>true,alleinLevel:lv=>lv!==1,
  L:null,gen:0,r:0,ergR:0,meinErg:null,folge:[],eingaben:[],phase:'',timers:[],feier:[],aus:{},loop:0,_auf:0,genZu:0,genAb:-1,sperre:0,
  leiter(){return isHost?(myG&&myG.id==='leucht'?myG:null):(players['0']&&players['0'].id==='leucht'?players['0']:null);},
  init(){
    this.r=0;this.ergR=0;this.meinErg=null;this._auf=0;this.phase='';this.genZu=0;this.sperre=0;this._stand='';this._pkt=null;this.clearTimers();this.feierAus();
    this.baueBojen();this.bindKeys();LK.start();
    if(isHost&&levelWahl()===1&&!lfAllein())LK.los();
    else if(isHost){this.gen++;this.L={id:'leucht',gen:this.gen,r:0,phase:'start',pkt:{},t:now()};publishG(this.L);}
    else publishG({id:'leucht',gen:0,r:0,erg:null});
    $('lf-runde').textContent='';$('lf-info').textContent='Gleich geht es los …';
    $('lf-erg').innerHTML='';$('lf-dots').innerHTML='';this.frist(0);this.licht(0);
    this.setBojenAktiv(false);this.stand({pkt:{}});
    clearInterval(this.loop);this.loop=setInterval(()=>this.takt(),250);
  },
  frist(ms){const f=$('lf-frist');if(!f)return;f.classList.remove('an');f.classList.remove('knapp');if(!ms)return;void f.offsetWidth;f.style.setProperty('--lfd',ms+'ms');f.classList.add('an');this.later(()=>f.classList.add('knapp'),ms-3000);},
  licht(a){const s=$('lf-stage');if(s&&s.style.setProperty)s.style.setProperty('--licht',a);},   // der Leuchtturm wird mit jedem richtigen Schritt heller
  // Nachricht oben: neuer Satz schwebt ein, steht aber sofort da
  sag(t,art){const e=$('lf-info');if(e.textContent===t)return;e.textContent=t;if(lfRegt())Regung.los(e,art||'einflug',{dauer:260});},
  boje(id){return document.querySelector('#lf-bojen .lf-boje[data-b="'+id+'"]');},
  // Ringe auf dem Wasser unter einer Boje
  wellen(b,farbe){
    if(!lfRegt()||SAFT_RUHIG||Saft.sparsam||!Regung.geht(b))return;const m=Regung.mitte(b);if(!m.b)return;
    const w=m.b*1.15,h=w*.26,x=m.x-w/2,y=m.y+m.h*.5-h/2;
    Regung.stueck('width:'+w+'px;height:'+h+'px;border:2px solid '+farbe+';border-radius:50%;box-sizing:border-box',
      [{transform:'translate('+x+'px,'+y+'px) scale(.7)',opacity:.8},{transform:'translate('+x+'px,'+y+'px) scale(1.5)',opacity:0}],{duration:620,easing:'ease-out'});
  },
  // Alles richtig: Der Leuchtturm schwenkt, und das eigene Muster klingt noch einmal schnell als Melodie. Eigene Uhren, denn das Ergebnis löscht die der Runde.
  feierAus(){this.feier.forEach(t=>clearTimeout(t));this.feier=[];},
  feiern(){
    this.feierAus();const spaeter=(f,ms)=>this.feier.push(setTimeout(()=>{if(game===gLeucht)f();},ms));
    this.folge.forEach((id,i)=>spaeter(()=>{lfKlang('leucht_'+(id+1),{vol:.4,streu:0,ab:20});const b=this.boje(id),l=b&&b.querySelector('.lf-licht');
      if(l&&l.animate)l.animate([{opacity:.9},{opacity:0}],{duration:300,easing:'ease-out'});if(b&&lfRegt())Regung.los(b,'puls',{dauer:240});},260+i*95));
    const ende=260+this.folge.length*95;
    spaeter(()=>{lfKlang('perfekt',{vol:.75},()=>Klang.punkt());const s=document.querySelector('#lf-stage .lf-strahl');
      const la=document.querySelector('#lf-stage .lf-lampe');
      if(s&&s.animate&&la&&la.getBoundingClientRect&&!SAFT_RUHIG){const a=s.getBoundingClientRect(),m=la.getBoundingClientRect();   // gedreht wird um die Lampe
        s.style.transformOrigin=(m.left+m.width/2-a.left)+'px '+(m.top+m.height/2-a.top)+'px';}
      if(s&&s.animate&&!SAFT_RUHIG)s.animate([{transform:'rotate(0deg)'},{transform:'rotate(9deg)',offset:.3},{transform:'rotate(-22deg)',offset:.7},{transform:'rotate(0deg)'}],{duration:1500,easing:'ease-in-out'});
      const d=$('lf-dots');if(d&&d.children&&lfRegt()){Regung.reihe(d.children,'huepf',45);Regung.funken(d,{n:14,weite:120});}},ende);
  },
  clearTimers(){this.timers.forEach(t=>clearTimeout(t));this.timers=[];},
  later(fn,ms){const id=setTimeout(fn,ms);this.timers.push(id);return id;},
  takt(){const s=$('lf-stage');if(Saft.sparsam&&s&&s.classList)s.classList.add('lf-ruhe');   // schwaches Gerät: Wasser und Boot stehen
    if(isHost){if(LK.an(this.L))LK.leite();else this.leite();}
    const L=this.leiter();if(LK.an(L))LK.folgen(L);else this.folgen();},
  // ── Host: Spielleitung ──
  leite(){
    const L=this.L;if(!L)return;const t=now();
    if(L.phase==='start'&&t-L.t>1500)this.neueRunde();
    else if(L.phase==='spiel'){
      const alle=roster.every(([j])=>this.ergVon(j)!=null);
      // jedes Gerät gibt nach seiner Frist selbst ab; die Reserve deckt den Weg (ruhig dauert er länger)
      if(alle||t-L.t>lfZeigeMs(L.r)+lfFristMs(L.r)+(typeof pollPeerCount==='function'&&pollPeerCount()>0?9000:3000))this.aufloesen();
    }
    else if(L.phase==='auf'&&t-L.t>LF_AUF){
      if(L.r<LF_RUNDEN)this.neueRunde();
      else if(lfAllein()&&(L.erg||[]).some(x=>x.perfekt))this.neueRunde();
      else if(!lfAllein()&&!L.stechen&&this.spitzeGeteilt(L)){L.stechen=1;this.neueRunde();}   // eine Stechrunde für alle, danach gilt Gleichstand (wie Schätzduell)
      else{L.phase='ende';L.t=t;publishG({...L});}
    }
  },
  spitzeGeteilt(L){const p=roster.map(([j])=>(L.pkt||{})[j]||0),m=Math.max(...p);return p.filter(x=>x===m).length>1;},
  neueRunde(){
    const L=this.L;L.r++;L.seed=Math.floor(Math.random()*1e9);L.phase='spiel';L.w=1;L.t=now();L.erg=null;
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
    // Nach „Rückspiel“ trägt der erste Schnappschuss noch den alten Zustand: das schon gezeigte Ende nie noch einmal zeigen
    if(L.phase==='ende'&&L.gen===this.genAb)return;
    if(this.genZu!==L.gen){this.genZu=L.gen;this.r=0;this._auf=0;}
    if(L.phase==='spiel'){this.stand(L);}
    if(L.phase==='spiel'&&this.r!==L.r){this.r=L.r;this.starteRunde(L);}
    if(L.phase==='auf'&&this._auf!==L.r){this._auf=L.r;this.zeigeErgebnis(L);}
    if(L.phase==='ende'&&this._auf!=='ende'){this._auf='ende';this.genAb=L.gen;this.ende(L);}
  },
  baueBojen(){
    const wrap=$('lf-bojen');if(!wrap||wrap.querySelector('.lf-boje'))return;
    wrap.innerHTML=LF_BOJEN.map(b=>'<button type="button" class="lf-boje" data-b="'+b.id+'" style="--bc:'+b.col+';--bglow:'+b.glow+'" aria-label="'+b.name+' ('+(b.id+1)+')">'
      +'<span class="lf-spiegel"></span><span class="lf-glut"></span><span class="lf-licht"></span><span class="lf-sym">'+b.svg+'</span><span class="lf-num">'+(b.id+1)+'</span></button>').join('');
    wrap.querySelectorAll('.lf-boje').forEach(btn=>btn.addEventListener('pointerdown',e=>{e.preventDefault();gLeucht.tippe(+btn.dataset.b);}));
  },
  bindKeys(){
    if(this._onKey)window.removeEventListener('keydown',this._onKey);
    this._onKey=e=>{if(game!==gLeucht||this.phase!=='tippen'&&this.phase!=='anhaengen')return;
      if(e.key>='1'&&e.key<='5'){e.preventDefault();if(!e.repeat)this.tippe(+e.key-1);}};
    window.addEventListener('keydown',this._onKey);
  },
  leuchteBoje(id,dauer,ton){
    const btn=document.querySelector('#lf-bojen .lf-boje[data-b="'+id+'"]');if(!btn)return;
    btn.classList.remove('an');void btn.offsetWidth;btn.classList.add('an');
    if(ton!==false)Klang.leucht(id,LF_BOJEN[id].hz);
    if(btn.animate&&!SAFT_RUHIG)btn.animate([{scale:.92},{scale:1.1,offset:.35},{scale:1}],{duration:300,easing:'ease-out'});   // zuckt zusammen, flammt auf
    this.wellen(btn,LF_BOJEN[id].col);
    clearTimeout(this.aus[id]);this.aus[id]=this.later(()=>btn.classList.remove('an'),dauer||360);   // dieselbe Boje zweimal schnell: der erste Aus-Timer gilt nicht mehr
  },
  punkteZeigen(fehlerBei){
    $('lf-dots').innerHTML=this.folge.map((_,i)=>'<span class="lf-dot'+(i<this.eingaben.length?(this.eingaben[i]===this.folge[i]?' ok':' hinweis'):(fehlerBei===i?' hinweis':''))+'"></span>').join('');
  },
  bojenAus(){document.querySelectorAll('#lf-bojen .lf-boje').forEach(b=>b.classList.remove('an','hilfe'));},   // wenn ihre Aus-Timer gelöscht sind
  setBojenAktiv(an){document.querySelectorAll('#lf-bojen .lf-boje').forEach(b=>b.classList.toggle('bereit',an));},
  starteRunde(L){
    this.clearTimers();this.feierAus();
    const neu=this.phase!=='';   // beim Einsteigen mitten in die Partie kein großer Auftritt
    this.folge=leuchtFolge(L.r,L.seed);this.eingaben=[];this.meinErg=null;this.phase='zeigen';
    $('lf-runde').textContent=L.r<=LF_RUNDEN?'Runde '+L.r+' von '+LF_RUNDEN:lfAllein()?'Runde '+L.r:'Stechen!';
    this.sag('Merk dir das Muster!');if(lfRegt())Regung.los($('lf-runde'),'plopp');
    if(L.r>LF_RUNDEN&&!lfAllein())lfKlang('stechen',{vol:.8});else if(neu||L.r===1)lfKlang('runde',{vol:.5,streu:0});
    $('lf-erg').innerHTML='';this.setBojenAktiv(false);this.punkteZeigen(-1);this.stand(L);this.frist(0);this.licht(0);this.sperre=0;
    const schritt=lfSchrittMs(L.r);
    this.later(()=>{
      this.folge.forEach((b,i)=>this.later(()=>{if(game!==gLeucht)return;this.leuchteBoje(b,Math.round(schritt*0.62),true);const d=$('lf-dots').children[i];if(d){d.classList.add('zeigt');if(lfRegt())Regung.los(d,'plopp',{dauer:220});}},i*schritt));
      this.later(()=>{if(game!==gLeucht||this.r!==L.r)return;
        this.phase='tippen';this.setBojenAktiv(true);
        this.sag('Jetzt du: Tippe es nach!','plopp');lfKlang('du',{vol:.55,streu:0});if(lfRegt())Regung.reihe(document.querySelectorAll('#lf-bojen .lf-boje'),'huepf',45,{dauer:300});this.frist(lfFristMs(L.r));
        this.later(()=>{if(game===gLeucht&&this.phase==='tippen')this.abgeben(true);},lfFristMs(L.r));this.punkteZeigen(-1);},this.folge.length*schritt+220);
    },550);
  },
  tippe(id){
    if(LK.an(this.leiter())){LK.tippe(id);return;}
    if(this.phase!=='tippen'||performance.now()<this.sperre)return;   // nach einem Fehler kurz Ruhe: ein Doppeltipp kostet nicht zwei Schritte
    const idx=this.eingaben.length,soll=this.folge[idx],L=this.leiter(),weiter=!!(L&&L.w);
    if(id===soll){
      this.leuchteBoje(id,280,true);this.eingaben.push(id);
      if(lfRegt()&&!Saft.sparsam)Regung.funken(this.boje(id),{farben:[LF_BOJEN[id].col,'#ffffff'],n:6,dauer:420});
    }else{
      // sanft: kein Buzzer, die gesuchte Boje blinkt kurz als Hilfe
      lfKlang('blubb',{vol:.6,ab:0},()=>Klang.daneben());this.daneben(id);this.wellen(this.boje(id),'#9fd3ff');
      const h=document.querySelector('#lf-bojen .lf-boje[data-b="'+soll+'"]');
      if(h){h.classList.add('hilfe');this.later(()=>h.classList.remove('hilfe'),700);}
      if(!weiter){this.punkteZeigen(idx);this.abgeben();return;}
      this.eingaben.push(id);this.sperre=performance.now()+LF_SPERRE;
    }
    this.punkteZeigen(-1);{const d=$('lf-dots').children,e=d&&d[idx];if(e&&lfRegt())Regung.los(e,'plopp',{dauer:240});}
    this.licht(this.eingaben.filter((x,i)=>x===this.folge[i]).length/this.folge.length);
    if(this.eingaben.length===this.folge.length)this.abgeben();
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
  abgeben(zeitUm){
    const L=this.leiter();if(!L)return;
    const e=leuchtWerten(this.folge,this.eingaben,!!L.w);
    this.phase='warten';this.setBojenAktiv(false);this.frist(0);this.meinErg=e;this.ergR=this.r;
    if(e.perfekt)this.feiern();
    // fein: nie „0 von 3“ loben
    this.sag((zeitUm?'Die Zeit ist um. ':'')+(e.perfekt?'Stark! Alles richtig, plus 2 Bonus!':e.ok?'Gut gemerkt: '+e.ok+' von '+e.len+'.':'Das war knifflig. Unten siehst du das Muster.')
      +(playerCount()>1?'\nWarte auf die anderen …':''),e.perfekt?'plopp':'einflug');
    if(!e.perfekt)$('lf-erg').innerHTML=this.musterHtml();
    if(!isHost)publishG({id:'leucht',gen:L.gen,r:this.r,erg:e});
    this.stand(L);
  },
  musterHtml(){
    return '<div class="lf-muster">'+this.folge.map(id=>'<span class="lf-chip" style="color:'+LF_BOJEN[id].col+'" aria-label="'+LF_BOJEN[id].name+'">'+LF_BOJEN[id].svg+'</span>').join('')+'</div>';
  },
  zeigeErgebnis(L){
    this.phase='auf';this.setBojenAktiv(false);this.clearTimers();this.frist(0);
    this.bojenAus();
    const liste=[],
      zeile=x=>'<div class="lf-row'+(x.j===myJid?' ich':'')+'"><span class="cd" style="background:'+colorOf(x.j)+'"></span><span class="lf-rn">'+(x.j===myJid?'Du':esc(nameOf(x.j)))+'</span>'
      +'<span class="lf-rb">'+(x.perfekt?'★ ':'')+x.ok+' von '+x.len+'</span><b>+'+x.p+'</b></div>';
    (L.erg||[]).forEach(x=>{if(roster.some(([j])=>j===x.j))liste.push(zeile(x));});
    roster.forEach(([j])=>{if(!(L.erg||[]).some(x=>x.j===j))liste.push(zeile({j,ok:0,len:lfLaenge(L.r),p:0}));});
    const mein=(L.erg||[]).find(x=>x.j===myJid),weiter=L.r<LF_RUNDEN||(lfAllein()?!!(mein&&mein.perfekt):!L.stechen&&this.spitzeGeteilt(L));
    $('lf-erg').innerHTML=(this.folge.length?this.musterHtml():'')+(lfAllein()?'':'<div class="lf-liste">'+liste.join('')+'</div>');
    if(lfRegt()&&$('lf-erg').querySelectorAll)Regung.reihe($('lf-erg').querySelectorAll('.lf-row,.lf-chip'),'einflug',38);
    this.sag(!weiter?'Das war die letzte Runde!':L.r<LF_RUNDEN?'Gleich kommt die nächste Runde.':lfAllein()?'Weiter! Jetzt kommt ein Zeichen dazu.':'Gleichstand an der Spitze! Eine Runde entscheidet.');
    const e=L.erg||[];
    if(e[0]&&(e.length<2||e[0].p>e[1].p))BotFig.punkt(e[0].j);
    if(!(mein&&mein.perfekt))lfKlang('punkte',{vol:.5,hoehe:mein&&mein.len?.9+.2*mein.ok/mein.len:.9,streu:0},()=>Klang.tipp());
    this.stand(L);
  },
  // hat j in dieser Runde schon abgegeben? (auch auf den Geräten der Gäste)
  fertigIst(j,L){if(j===myJid)return this.ergR===L.r&&this.r===L.r&&!!this.meinErg;
    const g=players[j];return !!(g&&g.id==='leucht'&&g.gen===L.gen&&g.r===L.r&&g.erg);},
  stand(L){
    const h=roster.map(([j])=>'<span class="chip'+(L.phase==='spiel'&&this.fertigIst(j,L)?' fertig':'')+'"><span class="cd" style="background:'+colorOf(j)+'"></span><span class="nmk">'+(j===myJid?'Du':esc(nameOf(j)))+'</span><b>'+((L.pkt||{})[j]||0)+'</b></span>').join('');
    if(h!==this._stand){this._stand=h;const el=$('lf-stand');el.innerHTML=h;
      // neue Punkte zählen hoch; nach dem Neuladen steht der Stand einfach da
      const alt=this._pkt,neu={};roster.forEach(([j],n)=>{const p=neu[j]=(L.pkt||{})[j]||0,k=el.children&&el.children[n];
        if(alt&&j in alt&&p>alt[j]&&k&&k.querySelector&&lfRegt()){const b=k.querySelector('b');if(b)Regung.zahl(b,alt[j],p,{dauer:450});Regung.los(k,'huepf');}});
      this._pkt=neu;}
  },
  ende(L){
    this.phase='ende';this.setBojenAktiv(false);this.frist(0);this.stand(L);
    const st=roster.map(([j])=>({j,p:(L.pkt||{})[j]||0})).sort((a,b)=>b.p-a.p);
    const sub=st.map(x=>(x.j===myJid?'Du':nameOf(x.j))+': '+x.p).join(', ');
    if((typeof soloAllein!=='undefined'&&soloAllein)){                          // v16.55: allein zählt die Bestmarke
      const p=st[0]?st[0].p:0,f=n=>n+(n===1?' Punkt':' Punkte'),b=alleinBestmarke('punkte',p,f);
      setTimeout(()=>{if(game===gLeucht)showOverlay(b.neu&&b.alt>0?'🎉 Neue Bestmarke!':'💡 '+f(p)+' gemerkt!',(b.neu&&b.alt>0?f(p)+'. ':'')+b.text);},400);
      return;}
    setTimeout(()=>{if(game!==gLeucht)return;
      ergebnisRang(st,'Du merkst dir am meisten!',n=>n+' merkt sich am meisten!',sub);},400);
  },
  onSnap(){},
  onLeave(){},
  destroy(){
    clearInterval(this.loop);this.loop=0;this.clearTimers();this.feierAus();
    if(this._onKey){window.removeEventListener('keydown',this._onKey);this._onKey=null;}
  }
};
registerGame('leucht',gLeucht);
