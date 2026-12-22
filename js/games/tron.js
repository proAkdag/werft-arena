/* ════════════════ SPIEL 5 · LICHTSPUR (2–4 · Realtime) ══════
   Jedes Gerät fährt nur die eigene Spur und urteilt nur über sich; der Gastgeber zählt die Runden.
   Nachrichten: tp Position (alle 50 ms und an jeder Ecke) · td ausgeschieden (s = gefahrene Strecke) · tw Rundenurteil
   (w Sieger oder null, p Stand, n Rundennummer, v versetzter Start, k kurze Pause, kn knapp, al Runde ohne Gegner) · th „bin da“ (neues oder neu geladenes Gerät)
   · tz Lage vom Gastgeber (p, n, v, W Feldgröße, zu = wer diese Runde zuschaut) · tx stummes Gerät scheidet aus.
   Bis v16.98 gibt es nur tp, td und tw{w}. Alle anderen Felder dürfen fehlen; v und k setzt der Gastgeber erst, wenn jedes
   Gerät sich mit th gemeldet hat, sonst gelten die alten Startplätze und die alte Pause.
   Eine Spur ist ein Streckenzug {x,y,s}: Start, Ecken, Kopf. s = gefahrene Strecke, bei gleichem Tempo also die Zeit. */
const TR_SCHRITT=1.5,TR_NAH=3.2,TR_KURVE=7,TR_FREI=8;   // Teilschritt · Treffer-Abstand · Mindestweg zwischen zwei Kurven · eigene jüngste Strecke
const TR_WARTE=300,TR_GLEICH=12,TR_STUMM=3000;           // ms auf späte td · Pixel Unterschied, ab dem ein knappes Ende entschieden ist · ms ohne Lebenszeichen
const TR_V=[[0,-1],[1,0],[0,1],[-1,0]];
// v10.1: Startpositionen aus der Feldgröße abgeleitet (vorher hart 320). versetzt: niemand startet frontal auf den anderen zu
function tronStarts(W,H,versetzt){const M=30,a=versetzt?.34:.5,b=1-a;
  return [{x:M,y:H*a,d:1},{x:W-M,y:H*b,d:3},{x:W*b,y:M,d:2},{x:W*a,y:H-M,d:0}];}
// Spur bis (x,y) verlängern. Fehlt die Ecke dazwischen (Gerät mit v16.98), wird sie rechtwinklig ergänzt. Gibt den Index der ersten neuen Strecke zurück.
function trWeiter(tr,x,y,d0){
  const k=tr[tr.length-1],v=tr[tr.length-2],dx=x-k.x,dy=y-k.y;
  if(Math.abs(dx)>.5&&Math.abs(dy)>.5){
    const waag=v?Math.abs(k.x-v.x)>Math.abs(k.y-v.y):d0===1||d0===3,ab=trWeiter(tr,waag?x:k.x,waag?k.y:y,d0);
    trWeiter(tr,x,y,d0);return ab;}
  const l=Math.hypot(dx,dy);if(l<.01)return Math.max(1,tr.length-1);
  if(v&&(k.x-v.x)*dx+(k.y-v.y)*dy>.99*l*Math.hypot(k.x-v.x,k.y-v.y)){k.x=x;k.y=y;k.s=(k.s||0)+l;return tr.length-1;}   // geradeaus: nur der Kopf wandert
  tr.push({x,y,s:(k.s||0)+l});return tr.length-1;
}
// Abstand von (x,y) zur Spur, höchstens bis; ohne: jüngste Strecke, die nicht zählt (eigene Spur)
function trAbstand(tr,x,y,bis,ohne){
  const n=tr.length;if(!n)return bis;
  if(n===1)return ohne?bis:Math.min(bis,Math.hypot(x-tr[0].x,y-tr[0].y));
  const ende=(tr[n-1].s||0)-(ohne||0);let m=bis;
  for(let i=0;i<n-1;i++){
    const a=tr[i];let bx=tr[i+1].x,by=tr[i+1].y;
    if(ohne){if((a.s||0)>=ende)break;const sb=tr[i+1].s||0;if(sb>ende){const f=(ende-a.s)/(sb-a.s);bx=a.x+(bx-a.x)*f;by=a.y+(by-a.y)*f;}}
    const ex=bx-a.x,ey=by-a.y,q=ex*ex+ey*ey,u=q?Math.max(0,Math.min(1,((x-a.x)*ex+(y-a.y)*ey)/q)):0;
    const d=Math.hypot(x-a.x-ex*u,y-a.y-ey*u);if(d<m)m=d;
  }
  return m;
}
// v16.61: Joypad über einen Alias, damit Suiten diese Datei auch ohne js/fx/joypad.js laden (stille Attrappe)
const trJp=typeof Joypad!=='undefined'?Joypad:{an:()=>false,ein(){},aus(){},stick:()=>({reset(){}}),kreuz:()=>({}),wischen(){},beiWechsel(){}};
const gTron={
  ohneEinen:true,buehne:'feld',title:'🌀 Lichtspur',
  W:320,H:320,SP:2.3,starts:null,
  me:null,dir:1,nextDir:1,q:[],seitKurve:99,trails:{},pos:{},alive:{},wins:{},
  roundOn:false,raf:0,lastPub:0,lastFrame:0,ended:false,
  runde:0,urteil:0,versetzt:false,warte:false,neu:{},spaet:{},ende:{},letzt:{},meldung:null,startT:0,
  uhrT:0,neuT:0,                                       // Zeitgeber: Rundenurteil, nächste Runde
  init(){
    // v10.1: Feld wächst mit der Spielerzahl — 2:320 · 3:380 · 4:440.
    // Konsistent auf allen Geräten: roster steht beim Start-Ctrl bereits fest. Nachzügler bekommen W vom Gastgeber (tz).
    this.W=this.H=Math.min(440,320+60*Math.max(0,playerCount()-2));
    const cv=$('tron-cv');cv.width=this.W;cv.height=this.H;
    this.knoepfe();                                    // fein B7: Richtungsknöpfe, größeres Feld, Hinweis je Gerät
    this.wins={};roster.forEach(([jid])=>this.wins[jid]=0);
    clearTimeout(this.uhrT);clearTimeout(this.neuT);
    this.ended=false;this.runde=0;this.urteil=0;this.neu={};this.spaet={};this.warte=false;this.meldung=null;
    this.versetzt=this.alleNeu();                      // allein mit Pieps sofort; im Raum erst, wenn alle sich gemeldet haben
    if(this.raf)cancelAnimationFrame(this.raf);
    const loop=()=>{this.tick();this.raf=requestAnimationFrame(loop);};this.raf=requestAnimationFrame(loop);
    this.resetRound();
    if(!isHost)rtSend({t:'th'});
  },
  spieler(){return roster.map(([j])=>j).filter(j=>idxOf(j)<4);},   // ein fünftes Gerät schaut zu
  alleNeu(){return this.spieler().every(j=>j===myJid||j==='bot'||this.neu[j]);},
  // Startplatz. Ab drei Spielern wandern alle je Runde einen Platz weiter: Zu dritt gewann ein Platz rund 40 statt 33 Prozent.
  // urteil zählt der Gastgeber für alle; mit einem Gerät v16.98 im Raum (versetzt aus) bleiben die festen Plätze.
  platz(j){const n=this.spieler().length;return this.starts[(this.versetzt&&n>2?(idxOf(j)+this.urteil)%n:idxOf(j))%4];},
  aufstellen(){
    this.starts=tronStarts(this.W,this.H,this.versetzt);
    this.trails={};this.pos={};this.alive={};this.letzt={};
    this.spieler().forEach(jid=>{
      const st=this.platz(jid);
      this.pos[jid]={x:st.x,y:st.y};
      this.trails[jid]=[{x:st.x,y:st.y,s:0}];
      this.alive[jid]=true;
      if(jid===myJid){this.me=this.pos[jid];this.dir=st.d;this.nextDir=st.d;this.q=[];this.seitKurve=99;}
    });
  },
  resetRound(kurz){
    this.fxTot={};Saft.reset();   // v16.2
    this.ende={};this.spaet={};this.warte=false;this.runde++;this.meldung=null;
    this.aufstellen();
    this.roundOn=false;this.lastFrame=0;this.score();
    // 3, 2, 1, LOS! Beim „LOS!“ geht es wirklich los. 2400 ms wie in v16.98, damit alte Geräte im selben Augenblick starten.
    const takt=kurz?450:800,el=$('count');let k=3;
    el.style.display='flex';el.textContent='3';Klang.countdown(false);
    clearInterval(countT);
    countT=setInterval(()=>{k--;
      if(k>0){el.textContent=k;Klang.countdown(false);return;}
      if(k===0){el.textContent='LOS!';Klang.countdown(true);
        if(game===gTron&&!this.ended){this.roundOn=true;this.startT=performance.now();if(document.hidden)this.die();}return;}
      clearInterval(countT);countT=null;el.style.display='none';
    },takt);
  },
  // Lenken: bis zu zwei Kurven warten, damit zwei schnelle Tipps (hoch, zurück) beide gelten
  turn(d){
    this.knopfLicht(d);
    if(!this.roundOn){if((d+2)%4!==this.dir){this.q=[d];this.nextDir=d;}return;}   // vor dem Start: erste Richtung wählen
    const vor=this.q.length?this.q[this.q.length-1]:this.dir;
    if(d===vor||(d+2)%4===vor||this.q.length>=2)return;
    this.q.push(d);this.nextDir=d;
  },
  // fein B7 (Betatest 2A): dieselben ◀ ▲ ▼ ▶ wie in der Schlangen-Arena (Klasse snpad), aus JS gebaut,
  // weil shell.html geteilt ist. Die Anzeigegröße regelt games.css (Gewerk mobil, Betatest T1: kein Inline-Stil,
  // er schlug die Querformat-Regeln); die Feldgröße für die Logik (this.W) bleibt.
  knoepfe(){
    const g=$('g-tron'),cv=$('tron-cv');if(!g||!cv||!g.querySelector)return;
    if(!$('tron-pad')&&document.createElement){
      const pad=document.createElement('div');pad.className='snpad';pad.id='tron-pad';   // v16.61: Steuerkreuz (Joypad) statt Knopfreihe
      trJp.kreuz(pad,{onDir:d=>{if(gameId==='tron')gTron.turn(d);}});
      trJp.beiWechsel(()=>{if(game===gTron)gTron.knoepfe();});
      const h=g.querySelector('.hint');if(h&&h.parentNode===g)g.insertBefore(pad,h);else g.appendChild(pad);
    }
    const h=g.querySelector('.hint');if(!h)return;
    h.textContent=(trJp.an()?'Wische auf dem Feld oder lenke mit dem Steuerkreuz.':'Pfeiltasten oder W A S D lenken.')
      +' Berühre keine Spur und keinen Rand!';
  },
  knopfLicht(d){
    const b=document.querySelector&&document.querySelector('#tron-pad [data-d="'+d+'"]');
    if(!b||!b.animate)return;
    b.animate([{background:'rgba(255,209,102,.55)',borderColor:'#ffd166'},{background:'#0b101c'}],{duration:SAFT_RUHIG?120:260,easing:'ease-out'});
  },
  tick(){
    const t=performance.now(),luecke=this.lastFrame?t-this.lastFrame:16.67,ms=Math.min(120,luecke);this.lastFrame=t;
    if(luecke>1000)for(const j in this.letzt)this.letzt[j]=t;   // hier stand das Bild still: das Schweigen der anderen zählt neu
    if(this.roundOn&&!this.ended){
      if(this.alive[myJid])this.fahre(ms/16.67*this.SP,t);
      if(isHost)this.stumme(t);
    }
    this.draw(t);
  },
  // In Teilschritten fahren: so rutscht auch bei ruckelndem Bild niemand durch eine Spur
  fahre(weg,t){
    const tr=this.trails[myJid],me=this.me;
    while(weg>0){
      if(this.q.length&&this.seitKurve>=TR_KURVE){
        const d=this.q.shift();
        if(d!==this.dir){this.dir=d;this.seitKurve=0;this.lastPub=t;rtSend({t:'tp',x:me.x,y:me.y});   // Ecke genau melden
          Klang.ton(d%2?560:640,0.035,'triangle',0.045);if(this.startT&&t-this.startT>50)Saft.funken(me.x,me.y,colorOf(myJid),4,1.1,14);}
      }
      const l=Math.min(TR_SCHRITT,weg);weg-=l;this.seitKurve+=l;
      me.x+=TR_V[this.dir][0]*l;me.y+=TR_V[this.dir][1]*l;trWeiter(tr,me.x,me.y,this.dir);
      if(this.hit()){this.die();return;}
    }
    this.pos[myJid]=me;
    if(t-this.lastPub>50){this.lastPub=t;rtSend({t:'tp',x:me.x,y:me.y});this.knapp();}
  },
  hit(){
    const m=this.me;
    if(m.x<3||m.x>this.W-3||m.y<3||m.y>this.H-3)return true;
    for(const jid in this.trails)if(trAbstand(this.trails[jid],m.x,m.y,TR_NAH,jid===myJid?TR_FREI:0)<TR_NAH)return true;
    return false;
  },
  knapp(){                                             // Haarscharf an einer fremden Spur entlang: Funken
    const m=this.me;let d=9;for(const j in this.trails)if(j!==myJid)d=trAbstand(this.trails[j],m.x,m.y,d,0);
    if(d<9)Saft.funken(m.x,m.y,'#ffe9a8',3,1.6,12);
  },
  strecke(j){const tr=this.trails[j];return tr&&tr.length?tr[tr.length-1].s||0:0;},
  die(s){
    if(!this.alive[myJid])return;
    this.alive[myJid]=false;if(s==null)s=this.strecke(myJid);this.ende[myJid]=s;
    if(this.me)rtSend({t:'tp',x:this.me.x,y:this.me.y});
    rtSend({t:'td',s:Math.round(s*10)/10});
    this.gleichUrteil();
  },
  gleichUrteil(){if(!isHost)return;clearTimeout(this.uhrT);const n=this.runde;this.uhrT=setTimeout(()=>{if(game===gTron&&this.runde===n)this.settle();},TR_WARTE);},
  // Gastgeber: Wer drei Sekunden schweigt (App im Hintergrund, Netz weg), darf nicht durch Stehenbleiben gewinnen
  stumme(t){
    for(const j in this.alive){
      if(!this.alive[j]||j===myJid||j==='bot')continue;
      if(t-Math.max(this.startT,this.letzt[j]||0)<TR_STUMM)continue;
      this.alive[j]=false;this.ende[j]=this.strecke(j);rtSend({t:'tx',j});this.gleichUrteil();
    }
  },
  onRt(from,d){
    if(this.ended)return;
    if(d.t==='tp'){this.fremd(from,d);return;}
    if(d.t==='td'){this.alive[from]=false;this.ende[from]=d.s;if(isHost)this.gleichUrteil();return;}
    if(isHost){if(d.t==='th')this.gemeldet(from);return;}
    if(from!=='0')return;
    if(d.t==='tw'){                                    // v13.5: Host-Urteil übernehmen
      if(d.p){if(d.n<=this.urteil)return;this.urteil=d.n;}
      this.settleApply(d.w,d);return;}
    if(d.t==='tx'){this.alive[d.j]=false;return;}
    if(d.t==='tz')this.lage(d);
  },
  fremd(j,d){
    const tr=this.trails[j];if(!tr||!this.alive[j])return;
    this.letzt[j]=performance.now();
    const st=this.starts&&this.platz(j);
    // Erstes Lebenszeichen weit weg vom Startplatz (nachgekommenes Gerät, andere Fassung): Spur dort beginnen, kein Strich quer übers Feld
    if(tr.length===1&&Math.abs(d.x-tr[0].x)+Math.abs(d.y-tr[0].y)>45){tr[0].x=d.x;tr[0].y=d.y;}
    else{const ab=trWeiter(tr,d.x,d.y,st?st.d:1);if(this.roundOn&&this.alive[myJid])this.gekreuzt(tr,ab);}
    this.pos[j]={x:d.x,y:d.y};
  },
  // Die Spur des anderen kommt über das Netz etwas später an. Kreuzt ihr neues Stück meine Spur hinter mir, war einer von uns
  // zuerst da: Auf beiden Geräten zählt dieselbe Strecke s, darum scheidet genau der Zweite aus.
  gekreuzt(tr,ab){
    const m=this.trails[myJid];if(!m||!this.me)return;
    for(let i=Math.max(1,ab);i<tr.length;i++){const a=tr[i-1],b=tr[i],bw=Math.abs(b.x-a.x)>Math.abs(b.y-a.y);
      for(let k=m.length-1;k>0;k--){const p=m[k-1],q=m[k],mw=Math.abs(q.x-p.x)>Math.abs(q.y-p.y);if(mw===bw)continue;
        const x=bw?p.x:a.x,y=bw?a.y:p.y,W=bw?[a,b,p,q]:[p,q,a,b];   // W: erst die waagerechte, dann die senkrechte Strecke
        if(x<Math.min(W[0].x,W[1].x)||x>Math.max(W[0].x,W[1].x)||y<Math.min(W[2].y,W[3].y)||y>Math.max(W[2].y,W[3].y))continue;
        const ich=p.s+Math.abs(x-p.x)+Math.abs(y-p.y),er=a.s+Math.abs(x-a.x)+Math.abs(y-a.y);
        if(ich>er){this.me.x=x;this.me.y=y;this.die(ich);return;}
      }
    }
  },
  // Gastgeber: ein Gerät meldet sich. Beim ersten Countdown ist das der Normalfall; später ist es neu geladen oder nachgekommen.
  gemeldet(j){
    const start=this.runde===1&&!this.roundOn&&!this.urteil&&!this.neu[j];
    this.neu[j]=1;
    if(start){if(this.alleNeu()&&!this.versetzt){this.versetzt=true;this.aufstellen();this.sendeLage();}return;}
    if(this.wins[j]==null)this.wins[j]=0;
    this.spaet[j]=1;this.alive[j]=false;delete this.trails[j];delete this.pos[j];delete this.fxTot[j];
    this.sendeLage();this.score();if(this.roundOn)this.gleichUrteil();
  },
  sendeLage(){rtSend({t:'tz',p:this.wins,n:this.urteil,v:this.versetzt?1:0,W:this.W,zu:Object.keys(this.spaet)});},
  lage(d){
    if(d.p)this.wins={...d.p};
    const zu=(d.zu||[]).includes(myJid),v=!!d.v,anders=v!==this.versetzt||(d.W&&d.W!==this.W);
    this.versetzt=v;if(d.W)this.W=this.H=d.W;this.urteil=Math.max(this.urteil,d.n||0);
    if(!this.roundOn&&anders)this.aufstellen();
    if(zu){this.warte=true;this.roundOn=false;this.aufstellen();clearInterval(countT);countT=null;$('count').style.display='none';}
    (d.zu||[]).forEach(j=>{this.alive[j]=false;delete this.trails[j];delete this.pos[j];delete this.fxTot[j];});
    this.score();
  },
  settle(){
    // v13.5 (Codex 2.5): NUR der Host wertet die Runde — vorher urteilte jedes
    // Gerät 450 ms nach seinem lokalen Kenntnisstand, spät eintreffende td-Pakete
    // ließen die Clients auseinanderlaufen (Sieger hier, Wiederholung dort).
    if(this.ended||!this.roundOn||!isHost)return;
    const dabei=this.spieler().filter(j=>!this.spaet[j]),living=dabei.filter(j=>this.alive[j]);
    if(living.length>1)return;                        // noch mehrere am Leben → weiter
    let w=living[0]||null,knapp=0;
    if(!w&&dabei.length>1){                            // beide kurz nacheinander: wer länger fuhr, gewinnt
      const r=dabei.map(j=>({j,s:this.ende[j]!=null?this.ende[j]:this.strecke(j),alt:this.ende[j]==null})).sort((a,b)=>b.s-a.s);
      if(r[0].s-r[1].s>=(r[0].alt||r[1].alt?30:TR_GLEICH)){w=r[0].j;knapp=1;}   // Gerät mit v16.98 meldet keine Strecke: gröber urteilen
    }
    const allein=dabei.length<2&&Object.keys(this.spaet).length>0;if(allein)w=null;   // alle anderen laden gerade neu: Runde zählt nicht
    const neu=this.alleNeu(),d={t:'tw',w,n:++this.urteil,v:neu?1:0,k:neu?1:0,kn:knapp,al:allein?1:0};
    d.p={...this.wins};if(w)d.p[w]=(d.p[w]||0)+1;
    rtSend(d);                                        // EIN Urteil für alle
    this.settleApply(w,d);
  },
  settleApply(w,d){
    d=d||{};
    if(this.ended||(!this.roundOn&&!d.p))return;
    this.roundOn=false;clearInterval(countT);countT=null;$('count').style.display='none';
    if(d.p)this.wins={...d.p};else if(w)this.wins[w]=(this.wins[w]||0)+1;
    this.versetzt=!!d.v;
    if(w){Saft.blitz(colorOf(w),0.22);Klang.punkt();}   // v16.2 Rundensieg
    this.meldung={w,oben:d.kn?'Um Haaresbreite!':'',text:w?(w===myJid?'Runde für dich!':'Runde für '+nameOf(w)+'!'):d.al?'Jetzt sind alle da. Los geht es!':'Alle gleichzeitig! Noch einmal.',f:w?colorOf(w):'#ffd166',t:performance.now()};
    this.score();
    clearTimeout(this.neuT);
    if(w&&this.wins[w]>=3){
      this.ended=true;
      const iWin=w===myJid;
      setTimeout(()=>{if(game===gTron&&this.ended)showOverlay(iWin?'🏆 Du gewinnst!':'✨ '+nameOf(w)+' gewinnt!',
        this.spieler().map(j=>(j===myJid?'Du':nameOf(j))+': '+(this.wins[j]||0)).join(', '),null,{art:iWin?'sieg':'andere',gewinner:[w],runde:null});},900);
    }else this.neuT=setTimeout(()=>{if(game===gTron)this.resetRound(!!d.k);},1100);
  },
  score(){                                             // drei Lichter je Spieler: Wer alle anhat, gewinnt
    const el=$('tron-score');el.innerHTML='';
    this.spieler().forEach(jid=>{
      const d=document.createElement('div'),n=this.wins[jid]||0;d.className='chip'+(n===2?' trball':'');
      d.innerHTML='<span class="cd" style="background:'+colorOf(jid)+'"></span>'
        +'<span class="nmk">'+(jid===myJid?'Du':esc(nameOf(jid)))+'</span><b class="trpunkte" role="img" aria-label="'+n+' von 3 Runden">'
        +[0,1,2].map(i=>'<i'+(i<n?' class="an" style="background:'+colorOf(jid)+'"':'')+'></i>').join('')+'</b>';
      el.appendChild(d);
    });
  },
  // v16.2 POLITUR: Glühgitter · Lichtspuren mit Schein (Striche statt shadowBlur — iPad-8-schonend) · leuchtender Kopf ·
  // Explosion + Ton beim Aufprall · Aufblitzen in Siegerfarbe. Ereignisse aus dem alive-Wechsel erkannt.
  fxTot:{},
  draw(t){
    const W=this.W,H=this.H,ctx=buehneScharf($('tron-cv'),W,H);
    for(const jid in this.alive){                       // Aufprall erkennen (eigener + fremder)
      if(this.fxTot[jid]===true&&this.alive[jid]===false){
        const p=this.pos[jid];
        if(p){Saft.funken(p.x,p.y,colorOf(jid),30,3.2,36);Saft.funken(p.x,p.y,'#ffffff',10,2,20);this.wellen.push({x:p.x,y:p.y,f:colorOf(jid),t});}
        Saft.schuettel(jid===myJid?7:3.5);Klang.crash();
      }
      this.fxTot[jid]=this.alive[jid];
    }
    ctx.clearRect(0,0,W,H);
    ctx.save();Saft.ruckAnwenden(ctx);
    this.boden(ctx,W,H);
    ctx.lineCap='round';ctx.lineJoin='round';
    for(const jid in this.trails){
      const tr=this.trails[jid],lebt=this.alive[jid],p=this.kopf(jid,t);
      if(tr.length<2)continue;
      ctx.beginPath();ctx.moveTo(tr[0].x,tr[0].y);for(let i=1;i<tr.length;i++)ctx.lineTo(tr[i].x,tr[i].y);if(p)ctx.lineTo(p.x,p.y);
      ctx.strokeStyle=colorOf(jid);
      ctx.globalAlpha=lebt?0.24:0.14;ctx.lineWidth=10;ctx.stroke();     // Schein
      ctx.globalAlpha=lebt?1:0.6;ctx.lineWidth=3.4;ctx.stroke();        // Kern (auch ausgeschieden noch tödlich, darum gut sichtbar)
      if(lebt&&jid===myJid){ctx.globalAlpha=.6;ctx.strokeStyle='#ffffff';ctx.lineWidth=1.1;ctx.stroke();}   // weißer Kern: das ist meine Spur
      ctx.globalAlpha=1;
    }
    const seit=t-this.startT,vor=!this.roundOn&&!this.meldung&&!this.ended&&!this.warte;
    for(const jid in this.pos){
      const p=this.kopf(jid,t),f=colorOf(jid);if(!p)continue;
      if(!this.alive[jid]){ctx.fillStyle='#5b6684';ctx.beginPath();ctx.arc(p.x,p.y,4,0,7);ctx.fill();continue;}
      ctx.fillStyle=f;
      ctx.globalAlpha=.16;ctx.beginPath();ctx.arc(p.x,p.y,13,0,7);ctx.fill();
      ctx.globalAlpha=.3;ctx.beginPath();ctx.arc(p.x,p.y,9,0,7);ctx.fill();ctx.globalAlpha=1;
      ctx.beginPath();ctx.arc(p.x,p.y,6.5,0,7);ctx.fill();
      ctx.fillStyle='#ffffff';ctx.beginPath();ctx.arc(p.x,p.y,jid===myJid?4.6:3,0,7);ctx.fill();
      if(vor)this.startschild(ctx,jid,p,f,t);
      else if(jid===myJid&&this.roundOn&&seit<900){     // „das bin ich“: Ring läuft nach dem Start auseinander
        ctx.globalAlpha=1-seit/900;ctx.strokeStyle='#ffffff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(p.x,p.y,8+seit/30,0,7);ctx.stroke();ctx.globalAlpha=1;}
    }
    for(let i=this.wellen.length-1;i>=0;i--){const w=this.wellen[i],a=(t-w.t)/420;if(!(a<1)){this.wellen.splice(i,1);continue;}
      ctx.globalAlpha=(1-a)*.8;ctx.strokeStyle=w.f;ctx.lineWidth=3*(1-a)+.5;ctx.beginPath();ctx.arc(w.x,w.y,6+a*42,0,7);ctx.stroke();ctx.globalAlpha=1;}
    Saft.zeichne(ctx,1,W,H);
    ctx.restore();
    if(vor)this.kopfzeile(ctx,W);
    if(this.meldung)this.ansage(ctx,W,H*.46,this.meldung.oben,this.meldung.text,this.meldung.f);
    else if(this.warte)this.ansage(ctx,W,H*.1,'','Gleich fährst du mit!','#ffd166');
  },
  wellen:[],
  // Gitter und Rand ändern sich nie: einmal in der Auflösung der Leinwand vorgezeichnet, danach nur noch kopiert
  bodenBild:null,
  boden(ctx,W,H){
    const px=$('tron-cv').width;let b=this.bodenBild;
    if(!b||b.px!==px||b.W!==W){
      const cv=document.createElement('canvas');cv.width=px;cv.height=Math.round(px*H/W);const x=cv.getContext&&cv.getContext('2d');if(!x||!x.fillRect)return;
      x.scale(px/W,px/W);x.fillStyle='#070b18';x.fillRect(0,0,W,H);
      x.strokeStyle='rgba(90,167,255,.10)';x.lineWidth=1;x.beginPath();
      for(let i=20;i<W;i+=20){x.moveTo(i+.5,0);x.lineTo(i+.5,H);x.moveTo(0,i+.5);x.lineTo(W,i+.5);}
      x.stroke();
      x.strokeStyle='rgba(82,219,238,.16)';x.lineWidth=8;x.strokeRect(1,1,W-2,H-2);   // der Rand ist so tödlich wie eine Spur: er leuchtet
      x.strokeStyle='rgba(150,235,248,.85)';x.lineWidth=2;x.strokeRect(1,1,W-2,H-2);
      b=this.bodenBild={cv,px,W};
    }
    ctx.drawImage(b.cv,0,0,W,H);
  },
  // Anzeige-Ort des Kopfes: fremde Köpfe laufen zwischen zwei Paketen (50 ms) gleichmäßig weiter, statt zu springen
  zeig:{x:0,y:0},
  kopf(jid,t){
    const p=this.pos[jid],tr=this.trails[jid];if(!p||jid===myJid||!this.alive[jid]||!this.roundOn||!tr||tr.length<2)return p;
    const a=tr[tr.length-2],b=tr[tr.length-1],l=Math.hypot(b.x-a.x,b.y-a.y)||1,v=Math.max(0,Math.min(60,t-(this.letzt[jid]||t)))/16.67*this.SP;
    this.zeig.x=Math.max(3,Math.min(this.W-3,b.x+(b.x-a.x)/l*v));this.zeig.y=Math.max(3,Math.min(this.H-3,b.y+(b.y-a.y)/l*v));return this.zeig;
  },
  schrift(ctx,px){px=Math.max(px,14*320/($('tron-cv').clientWidth||320));ctx.font='800 '+px*this.W/320+'px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';},
  startschild(ctx,jid,p,f,t){                          // vor dem Start: Name und Richtung an jedem Kopf
    const ich=jid===myJid,d=ich?this.nextDir:this.platz(jid).d,v=TR_V[d],h=13+(ich?2.5*Math.sin(t/140):0),k=this.W/320;
    const x=p.x+v[0]*h,y=p.y+v[1]*h;
    ctx.fillStyle=ich?'#ffffff':f;ctx.beginPath();ctx.moveTo(x+v[0]*9,y+v[1]*9);ctx.lineTo(x-v[1]*6,y+v[0]*6);ctx.lineTo(x+v[1]*6,y-v[0]*6);ctx.fill();
    this.schrift(ctx,ich?13:10);const n=ich?'Du':nameOf(jid),b=Math.min(90*k,ctx.measureText(n).width||0)/2+4;
    ctx.fillStyle=ich?'#ffffff':f;ctx.fillText(n,Math.max(b,Math.min(this.W-b,p.x)),p.y+(p.y>this.H-60?-24:24)*k,90*k);
  },
  kopfzeile(ctx,W){                                    // zwischen den Runden: worum es geht
    const b=this.spieler().filter(j=>(this.wins[j]||0)===2),k=W/320;
    const s=b.length>1?'Diese Runde entscheidet!':b.length?(b[0]===myJid?'Dir fehlt noch eine Runde!':nameOf(b[0])+' fehlt noch eine Runde!'):this.runde===1?'Drei Runden bis zum Sieg':'Runde '+this.runde;
    this.schrift(ctx,13);ctx.fillStyle=b.length?'#ffd166':'rgba(233,239,252,.85)';ctx.fillText(s,W/2,W*.27,W*.8);
  },
  ansage(ctx,W,y,oben,text,f){
    const k=W/320;ctx.fillStyle='rgba(7,11,24,.78)';ctx.fillRect(0,y-30*k,W,60*k);
    ctx.fillStyle=f;ctx.fillRect(0,y-30*k,W,1.5*k);ctx.fillRect(0,y+28.5*k,W,1.5*k);
    if(oben){this.schrift(ctx,11);ctx.fillStyle='#ffd166';ctx.fillText(oben,W/2,y-15*k,W*.9);}
    this.schrift(ctx,21);ctx.fillStyle='#ffffff';ctx.fillText(text,W/2,y+(oben?7*k:0),W*.92);
  },
  onLeave(jid){delete this.trails[jid];delete this.pos[jid];this.alive[jid]=false;delete this.neu[jid];
    this.score();this.settle();},
  destroy(){if(this.raf)cancelAnimationFrame(this.raf);this.raf=0;clearTimeout(this.uhrT);clearTimeout(this.neuT);
    clearInterval(countT);countT=null;$('count').style.display='none';}
};
// Wer die App verlässt, fährt nicht weiter: Die Spur endet, statt stehen zu bleiben und so die Runde zu gewinnen
if(typeof document.addEventListener==='function')document.addEventListener('visibilitychange',()=>{if(document.hidden&&game===gTron&&gTron.roundOn&&!gTron.ended)gTron.die();});
addEventListener('keydown',e=>{
  if(gameId!=='tron')return;
  const k=String(e.key||''),m={ArrowUp:0,ArrowRight:1,ArrowDown:2,ArrowLeft:3,w:0,d:1,s:2,a:3}[k.length===1?k.toLowerCase():k];   // v16.61: auch mit Feststelltaste
  if(m!==undefined){gTron.turn(m);e.preventDefault();}
});
(function(){                                          // v16.61 Joypad: Wischen ohne Abheben (der Anker wandert mit)
  const cv=$('tron-cv');
  if(typeof Joypad==='undefined'||!cv||typeof cv.addEventListener!=='function')return;
  trJp.wischen(cv,{schwelle:18,aktiv:()=>gameId==='tron',onDir:d=>gTron.turn(d)});
})();

registerGame('tron',gTron);
// ── Bot (v16.62 aus solo.js hierher verlegt, Muster v16.36; gehört dem Gewerk joypad) ──
// 22.12.2026: Bis v16.98 schaute jeder Bot nur geradeaus (tronLook); Omega drehte am frühesten ab, sperrte sich selbst ein und
// war der schwächste (Kind-Modell: 60 % der Runden gegen Omega, 6 % gegen Kuno). Jetzt entscheidet diese Tabelle, gemessen mit
// _tests/tron_sim.js. sicht: Pixel bis zur Gefahr · takt: ms zwischen zwei Blicken · irrt: Anteil falscher Kurven ·
// raum: Anteil der Kurven mit Blick auf den freien Platz (sonst nur auf die gerade Strecke) · lust: Kurven ohne Not je Blick
//  Pieps: schaut kurz und selten, dreht oft falsch · Kuno: weite Sicht, ruhig · Flinka: fährt knapp und wild
//  Robo: genau, kaum Umwege · Omega: sieht fast immer, wo Platz ist
const TRON_BOT={1:{sicht:26,takt:200,irrt:.30,raum:0,lust:.03},2:{sicht:60,takt:190,irrt:.22,raum:.2,lust:.01},
  3:{sicht:24,takt:90,irrt:.12,raum:.4,lust:.07},4:{sicht:34,takt:90,irrt:.08,raum:.8,lust:.02},5:{sicht:34,takt:85,irrt:.06,raum:.85,lust:.02}};
function botTronFrei(x,y){                             // frei? (Wand + alle Spuren, wie hit())
  if(x<3||x>gTron.W-3||y<3||y>gTron.H-3)return false;
  for(const jid in gTron.trails)if(trAbstand(gTron.trails[jid],x,y,TR_NAH,jid==='bot'?TR_FREI:0)<TR_NAH)return false;
  return true;
}
function botTronRay(x,y,d,max){                        // freie Strecke in Richtung d (px)
  const v=TR_V[d];
  for(let s=4;s<=max;s+=4)if(!botTronFrei(x+v[0]*s,y+v[1]*s))return s-4;
  return max;
}
const TR_ZELLE=10;
function botTronPlatz(x,y,d){                          // freie Zellen (10 px), die man nach der Kurve erreichen kann
  const n=Math.ceil(gTron.W/TR_ZELLE),voll=new Uint8Array(n*n),z=w=>Math.max(0,Math.min(n-1,Math.floor(w/TR_ZELLE)));
  for(const j in gTron.trails){const tr=gTron.trails[j];
    for(let i=1;i<tr.length;i++){const a=tr[i-1],b=tr[i],x1=z(Math.max(a.x,b.x)),y1=z(Math.max(a.y,b.y));
      for(let c=z(Math.min(a.x,b.x));c<=x1;c++)for(let r=z(Math.min(a.y,b.y));r<=y1;r++)voll[r*n+c]=1;}}
  const s=z(y+TR_V[d][1]*TR_ZELLE)*n+z(x+TR_V[d][0]*TR_ZELLE);if(voll[s])return 0;
  const Q=[s];voll[s]=1;
  for(let i=0;i<Q.length;i++){const c=Q[i]%n,r=(Q[i]-c)/n;
    for(const v of TR_V){const c2=c+v[0],r2=r+v[1],k=r2*n+c2;if(c2>=0&&r2>=0&&c2<n&&r2<n&&!voll[k]){voll[k]=1;Q.push(k);}}}
  return Q.length;
}
function botTronWahl(b,P){                             // nach links, nach rechts oder geradeaus?
  const L=(b.dir+3)%4,R=(b.dir+1)%4,l=botTronRay(b.x,b.y,L,200),r=botTronRay(b.x,b.y,R,200);
  if(Math.max(l,r)<8)return b.dir;                     // beidseits zu: geradeaus bis zum Schluss
  if(Math.min(l,r)<8)return l>r?L:R;
  let z=l===r?(Math.random()<0.5?L:R):l>r?L:R;
  if(Math.random()<P.raum){const pl=botTronPlatz(b.x,b.y,L),pr=botTronPlatz(b.x,b.y,R);if(Math.abs(pl-pr)>4)z=pl>pr?L:R;}
  return Math.random()<P.irrt?(z===L?R:L):z;
}
function botTron(t){
  const m=botMerk,g=gTron;
  if(g.ended)return;
  if(!g.roundOn){                                      // vor dem Start: auf Startplatz syncen
    const p=g.pos&&g.pos['bot'];
    if(p&&g.starts&&!g.meldung){m.tron={x:p.x,y:p.y,dir:g.starts[idxOf('bot')%4].d,dead:false,kurve:99,blick:0};m.tronT=0;}
    return;
  }
  if(!m.tron||m.tron.dead||!g.alive['bot'])return;
  const P=TRON_BOT[soloStufe]||TRON_BOT[2],b=m.tron;
  let weg=(m.tronT?Math.min(200,t-m.tronT):60)/16.67*g.SP;m.tronT=t;   // genau so schnell wie das Kind, auch wenn der Takt schwankt
  if(b.kurve==null)b.kurve=99;
  while(weg>0){
    if(b.kurve>=TR_KURVE&&t>=(b.blick||0)){
      b.blick=t+P.takt*(.7+Math.random()*.6);
      if(botTronRay(b.x,b.y,b.dir,P.sicht)<P.sicht-3||(Math.random()<P.lust&&b.kurve>40)){
        const d=botTronWahl(b,P);
        if(d!==b.dir){b.dir=d;b.kurve=0;botRt({t:'tp',x:b.x,y:b.y});}
      }
    }
    const l=Math.min(TR_SCHRITT,weg);weg-=l;b.kurve+=l;
    b.x+=TR_V[b.dir][0]*l;b.y+=TR_V[b.dir][1]*l;
    if(!botTronFrei(b.x,b.y)){                         // ehrlich gestorben — wie ein echter Peer
      b.dead=true;botRt({t:'tp',x:b.x,y:b.y});botRt({t:'td',s:g.strecke('bot')});return;
    }
  }
  botRt({t:'tp',x:b.x,y:b.y});
}
