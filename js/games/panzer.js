/* ═ panzer.js · Teil 3 von 3 aus panzer.js (Z109): Spielobjekt gPanzer und Bot
   Nur verschoben, nicht geändert; Reihenfolge in build.py JS_ORDER. */
/* ── Spielobjekt ─────────────────────────────────────────────────────────────── */
const pzFarbe=(st,j)=>{const p=st&&st.p[j];return p&&p.profil?PZ_PROFIL[p.profil].farbe:colorOf(j);};
const pzName=(st,j)=>{const p=st&&st.p[j];if(p&&p.profil){const P=PZ_PROFIL[p.profil];return P.emoji+' '+P.name;}return j===myJid?'Du':nameOf(j);};
const gPanzer={
  ohneEinen:true,buehne:'feld',title:'🛡️ Panzerduell',
  level:PZ_LEVEL,
  levelFrei(i,sterneVon){const L=PZ_LEVEL[i];return !!(L&&(L.frei||i===0||sterneVon(i-1)>=1));},
  ohneBot(lv){const L=PZ_LEVEL[lv];return !!(L&&L.art!=='arena');},   // Feldzug: der Kader-Bot spielt nicht mit (Vertrag v16.39, Bot-Chip weg)
  st:null,L:null,ein:{},mein:pzEingabeNeu(),siege:{},bil:null,kiMerk:{},raf:0,takt:0,lauf:false,over:false,pause:false,lastPub:0,ligaSieg:null,
  init(){
    this.L=PZ_LEVEL[levelWahl()]||PZ_ARENA_STANDARD;
    this.siege={};this.neu={};this.banner=null;this.bereit=0;this.bil=pzBilanzNeu();this.ligaSieg=null;this.zeitGast=0;this.schussGast=0;
    this.over=false;this.mein=pzEingabeNeu();Saft.reset();if(this.stick)this.stick.reset();pzJp.ein('links');this.hinweis();   // neues Spiel: keine hängenden Finger oder Tasten aus dem letzten
    if(this.raf)cancelAnimationFrame(this.raf);
    const loop=()=>{this.zeichne();this.raf=requestAnimationFrame(loop);};this.raf=requestAnimationFrame(loop);
    this.runde();
  },
  // Phase 3 (Z42/Z44): Hinweis je Gerät; Tasten nur, wo Maus und Tastatur sind (hover + feiner Zeiger)
  hinweis(){const g=$('g-panzer'),h=g&&g.querySelector&&g.querySelector('.hint');if(!h)return;
    const pc=typeof matchMedia==='function'&&matchMedia('(hover: hover) and (pointer: fine)').matches;
    if(pzJp.an()){h.textContent='Links fährst du. Tippe auf dein Ziel, dann schießt du.';return;}
    h.textContent=pc?'W A S D fährt, die Maus zielt, ein Klick schießt.'
      :'Ein Finger fährt, der zweite tippt aufs Ziel und schießt.';},
  kinder(){return orderIds().filter(j=>j!=='bot'||this.L.art==='arena');},
  // kurz = ab Runde 2: PZ_BEREIT ms Aufstellung statt des ganzen Countdowns (nur, wenn alle Geräte das können, siehe rundeEnde)
  runde(kurz){
    this.banner=null;this.treff={};this.rundeT=performance.now();
    this.st=pzNeu(orderIds(),this.L);this.ein={};this.kiMerk={};this.mein.f=0;this.lauf=false;this.pause=false;   // Phase 3: Finger und Tasten bleiben über die Runde gehalten, nur der Schusszähler beginnt neu
    clearInterval(this.takt);this.stand();
    const los=()=>{if(game!==gPanzer||this.over)return;this.bereit=0;this.rundeT=performance.now();this.lauf=true;this.eingabe();
      if(isHost){let t0=performance.now();this.takt=setInterval(()=>{const t=performance.now(),dt=Math.min(3,(t-t0)/16.67);t0=t;this.schritt(dt);},16);}};
    clearTimeout(this.losT);
    if(kurz){this.bereit=performance.now()+PZ_BEREIT;this.losT=setTimeout(()=>{if(game===gPanzer)Klang.countdown(true);los();},PZ_BEREIT);}
    else runCountdown(los);
  },
  schritt(dt){
    if(!this.lauf||this.over||this.pause)return;
    this.ein[myJid]=this.mein;
    const tm=performance.now();
    for(const j in this.st.p){const p=this.st.p[j];if(!p.profil)continue;
      const e=pzKI(this.st,j,PZ_PROFIL[p.profil],this.kiMerk[j]=this.kiMerk[j]||{},tm);if(e)this.ein[j]=e;}
    const ev=pzSchritt(this.st,this.ein,dt);pzBilanzEv(this.bil,this.st,ev);this.ereignisse(ev);
    const w=pzRundeVorbei(this.st);
    if(tm-this.lastPub>45||ev.length||w!==undefined){this.lastPub=tm;
      if(ev.length)rtSend({t:'pe',ev});                 // v16.44: Ereignisse zuverlässig (Schuss, Treffer, Sturm, Scheibe)
      const p={};for(const j in this.st.p){const q=this.st.p[j];p[j]=[Math.round(q.x),Math.round(q.y),Math.round(q.a*100)/100,q.s,q.lebt?1:0,Math.round((q.tw==null?q.a:q.tw)*100)/100];}   // [5] Turm (Phase 3)
      // Schlusszustand der Runde zuverlässig: danach schweigt der Takt bis zur nächsten Runde
      (w!==undefined?rtSend:rtSendSchnell)({t:'ps',p,k:this.st.k.map(k=>[Math.round(k.x),Math.round(k.y),k.von,Math.round(k.vx*10)/10,Math.round(k.vy*10)/10]),lv:levelWahl(),n:Math.round(this.st.t),
        sg:this.siege,st:this.st.sturm?1:undefined,        // ab v16.99: Rundenstand und Sturm für Nachzügler, Kugeln mit Schütze und Tempo
        sc:this.st.sc?this.st.sc.map(s=>s.weg?1:0).join(''):undefined});}
    if(w!==undefined){this.pause=true;clearInterval(this.takt);pzBilanzRunde(this.bil,this.st,w);
      setTimeout(()=>{if(game===gPanzer)this.rundeEnde(w,true);},PZ_NACH);}
  },
  // Seite des Kindes auf diesem Gerät: im Feldzug das Team 's', in Arenen die eigene Kennung
  meineSeite(){return this.L.art==='arena'?myJid:'s';},
  // kz/sg nur beim Gast (aus pw): kurze Pause · Rundenstand des Gastgebers (gilt vor dem eigenen Zählen, Nachzügler kennen die ersten Runden nicht)
  rundeEnde(w,senden,sn,kz,sg){
    const ziel=pzZielRunden(this.L);
    if(sg)this.siege=Object.assign({},sg);else if(w)this.siege[w]=(this.siege[w]||0)+1;
    if(senden)kz=orderIds().every(j=>j===myJid||j==='bot'||this.neu[j]);   // ein Gerät vor v16.99 im Raum: alle warten den alten Countdown ab
    const fertig=!!(w&&this.siege[w]>=ziel);
    let sterne=sn;
    if(senden){if(fertig)sterne=pzSterne(this.L,this.bil,this.meineSeite(),this.kinder().length);
      rtSend({t:'pw',w,sn:fertig&&this.L.art!=='arena'?sterne:undefined,zeit:Math.round(this.bil.zeit),schuss:this.bil.schuss.s||0,kz:kz?1:undefined,sg:this.siege});}
    if(w){Saft.blitz(w==='s'?'#ffd166':w==='k'?pzFarbe(this.st,'k1'):colorOf(w),0.22);if(w===this.meineSeite())Klang.punkt();else Klang.zug();}
    this.banner=this.standText(w);
    this.stand();
    if(fertig){this.over=true;this.lauf=false;
      setTimeout(()=>{if(game===gPanzer)this.ende(w,sterne);},600);}
    else setTimeout(()=>{if(game===gPanzer&&!this.over)this.runde(kz);},kz?PZ_BANNER:PZ_BANNER_ALT);
  },
  // Zwei Zeilen für die Pause: wer die Runde hat, und wie es steht (mit dem Satz, der die nächste Runde spannend macht)
  standText(w){
    const L=this.L,S=this.siege,ziel=pzZielRunden(L),ids=orderIds();
    if(L.art==='scheiben')return null;
    const viele=this.kinder().length>1,ki=pzName(this.st,'k1'),du=this.meineSeite();
    const wer=j=>j==='s'?(viele?'euch':'dich'):j==='k'?ki:j===myJid?'dich':nameOf(j);
    const t=w?'Runde für '+wer(w):'Unentschieden',farbe=!w?'#dfe6f5':w==='s'?'#ffd166':w==='k'?pzFarbe(this.st,'k1'):colorOf(w);
    const feld=L.art!=='arena'?['s','k']:ids,stand=feld.length===2?(S[du]||0)+' : '+(S[feld.find(j=>j!==du)]||0):w?(S[w]+' von '+ziel):'';
    const knapp=feld.filter(j=>(S[j]||0)===ziel-1);
    if(!w)return {t,farbe,u:'Die Runde zählt nicht'};
    if(S[w]>=ziel||!knapp.length)return {t,farbe,u:stand};
    if(knapp.length>1)return {t,farbe,u:stand+', die nächste kann entscheiden'};
    const k=knapp[0],dativ=k==='s'?(viele?'euch':'dir'):k===myJid?'dir':wer(k);
    return {t,farbe,u:stand+', '+dativ+' fehlt noch eine'};
  },
  ende(w,sterne){
    const L=this.L,ki=this.st&&this.st.p.k1&&this.st.p.k1.profil?PZ_PROFIL[this.st.p.k1.profil]:null;
    if(L.art==='arena'){
      if(soloMode){this.ligaSieg=w===myJid;               // v16.37 B1: nur Arenen zählen für die Liga
        kampagneErgebnis(pzSterne(L,this.bil,myJid,1));}
      else kpgRunde=null;                              // Mehrspieler gegeneinander: keine Sterne (Entwurf §2)
      showOverlay(w===myJid?'🏆 Du gewinnst!':'✨ '+nameOf(w)+' gewinnt!',
        orderIds().map(j=>(j===myJid?'Du':nameOf(j))+': '+(this.siege[j]||0)).join(', '));
      return;
    }
    kampagneErgebnis(w==='s'?(sterne|0):0);
    if(L.art==='scheiben'){const n=this.st.sc?this.st.sc.length:0;
      showOverlay('🏆 Geschafft!',n+' Scheiben in '+Math.round(this.bil.zeit||this.zeitGast||0)+' s, '+(this.bil.schuss.s||this.schussGast||0)+' Schüsse');return;}
    const name=ki?ki.name:'Der Kommandant',stand=(this.siege.s||0)+' : '+(this.siege.k||0);
    if(w==='s')showOverlay('🏆 Geschafft!',name+' ist besiegt, '+stand);
    else showOverlay('💪 Fast!',name+' gewinnt '+(this.siege.k||0)+' : '+(this.siege.s||0)+' — noch mal?');
  },
  // Gast → Host. nurZiel (Maus, Zielfinger): höchstens alle 40 ms, das Letzte kommt nach (pi läuft zuverlässig)
  eingabe(nurZiel){if(isHost||!this.lauf)return;const t=performance.now();
    if(nurZiel&&t-(this.tPi||0)<40){if(!this.piNach)this.piNach=setTimeout(()=>{this.piNach=0;this.eingabe();},45);return;}
    this.tPi=t;const m=this.mein,g=a=>a?[Math.round(a[0]),Math.round(a[1])]:null;
    rtSend({t:'pi',z:g(m.z),f:m.f,r:m.r,w:g(m.w),zw:g(m.zw),v:1});},                        // v:1 = kann die kurze Pause (ab v16.99)
  // ziel (Tipp auf Stick oder Feuer-Knopf, unter dem ein Gegner steht): dorthin statt in Turmrichtung
  feuer(ziel){if(!this.lauf||this.over)return;const p=this.st&&this.st.p[myJid];if(!p||!p.lebt)return;
    const m=this.mein,z=ziel||m.w;m.zw=z?[z[0],z[1]]:null;m.f++;   // Ziel beim Auslösen festhalten (Tippen und Loslassen im selben Takt)
    const t=performance.now();if(m.zw)this.tipp={x:m.zw[0],y:m.zw[1],t};
    if(this.ladeAnteil(t)<0.5&&(this.schussT||{})[myJid]>(this.rundeT||0)||pzKugeln(this.st,myJid)>1){this.leerT=t;Klang.wand();}   // noch nicht geladen: der Ring am Panzer zuckt
    this.eingabe();},
  // Nachladen des eigenen Rohrs 0…1, auf jedem Gerät aus dem letzten Schuss-Ereignis gerechnet
  ladeAnteil(t){if(!this.lauf)return 0;const s=(this.schussT||{})[myJid],r=this.rundeT||0;
    if(s==null||s<r)return Math.min(1,(t-r)/(PZ_COOL_START*16.67));
    return Math.min(1,(t-s)/((this.st.sturm?PZ_STURM_COOL:PZ_COOL)*16.67));},
  // Gegner oder Scheibe höchstens r Spielpunkte neben pos: [x,y] oder null
  zielBei(pos,r){const st=this.st;if(!st)return null;let best=null,bd=r;
    const nimm=(x,y)=>{const d=Math.hypot(x-pos[0],y-pos[1]);if(d<bd){bd=d;best=[x,y];}};
    for(const j in st.p){const p=st.p[j];if(j!==myJid&&p.lebt&&!pzFreund(st,j,myJid))nimm(p.x,p.y);}
    if(st.sc)st.sc.forEach(s=>{if(!s.weg)nimm(s.x,s.y);});return best;},
  onRt(from,d){
    if(d.t==='pi'&&isHost){if(d.v)(this.neu=this.neu||{})[from]=1;
      this.ein[from]={z:d.z,f:d.f,r:d.r||null,w:d.w||null,zw:d.zw};return;}   // zw fehlt bei alten Gästen → undefined → w
    if(d.t==='ps'&&!isHost&&this.st){
      if(d.lv!=null&&d.lv!==levelWahl()){              // Gast hat ein anderes Level: der Host gilt
        levelNr=d.lv;this.L=PZ_LEVEL[d.lv]||PZ_ARENA_STANDARD;this.st=pzNeu(orderIds(),this.L);this.stand();}
      for(const j in d.p){const q=this.st.p[j]||(this.st.p[j]={});const [x,y,a,s,l,tw]=d.p[j];
        q.zx=x;q.zy=y;q.a=a;q.tw=tw!=null?tw:a;q.s=s;q.lebt=!!l;if(q.x==null){q.x=x;q.y=y;}
        if(q.ba==null){q.ba=q.a;q.bt=q.tw;}}                 // ba/bt: gezeigte Winkel, gleiten in zeichne() nach
      if(d.sg){for(const j in this.st.p)if(!d.p[j])this.st.p[j].lebt=false;   // mitten in der Runde dazugekommen: erst zuschauen, kein Geisterpanzer
        this.siege=Object.assign({},d.sg);if(d.st)this.st.sturm=true;}
      this.st.k=d.k.map(([x,y,von,vx,vy])=>({x,y,von,vx,vy,vor:0}));
      if(d.sc&&this.st.sc)this.st.sc.forEach((s,i)=>{s.weg=d.sc[i]==='1';});
      if(d.n!=null)this.st.t=d.n;
      if(d.ev)this.ereignisse(d.ev);                    // ältere Hosts schickten ev im Schnappschuss
      if(!this.lauf){this.lauf=true;this.eingabe();}     // Phase 3: was im Countdown gezielt/gedrückt wurde, geht jetzt los
      return;
    }
    if(d.t==='pe'&&!isHost&&this.st){this.ereignisse(d.ev||[]);return;}
    if(d.t==='pw'&&!isHost){this.lauf=false;this.zeitGast=d.zeit;this.schussGast=d.schuss;this.rundeEnde(d.w,false,d.sn,!!d.kz,d.sg);}
  },
  ereignisse(ev){
    ev.forEach(e=>{
      if(e[0]==='schuss'){if(e[1]===myJid)Klang.tipp();(this.schussT=this.schussT||{})[e[1]]=performance.now();}   // C1: Blitz und Rückstoß
      if(e[0]==='abprall'){Klang.wand();Saft.funken(e[1],e[2],'#ffe9b0',4,1.2,12);}
      if(e[0]==='puff')Saft.funken(e[1],e[2],'#aab4c8',5,1,14);
      if(e[0]==='sturm'){this.st.sturm=true;this.sturmT=performance.now();Klang.horn();Saft.blitz('#9fd3ff',0.18);}
      if(e[0]==='scheibe'){Klang.punkt();Saft.funken(e[3],e[4],'#ffd166',14,2,22);
        if(this.st&&this.st.sc&&this.st.sc[e[1]])this.st.sc[e[1]].weg=true;}
      if(e[0]==='treffer'||e[0]==='raus')(this.puffs=this.puffs||[]).push({x:e[2],y:e[3],g:e[0]==='raus'?54:34,t:performance.now()});
      if(e[0]==='treffer'){(this.treff=this.treff||{})[e[1]]=performance.now();if(e[4]===myJid&&e[1]!==myJid)Saft.schuettel(2.5);
        Klang.treffer(e[1]===myJid?420:700);Saft.funken(e[2],e[3],pzFarbe(this.st,e[1]),12,2,20);if(e[1]===myJid)Saft.schuettel(5);}
      if(e[0]==='raus'){Klang.crash();Saft.funken(e[2],e[3],pzFarbe(this.st,e[1]),30,3,34);Saft.schuettel(e[1]===myJid?8:3);}
    });
    this.stand();
  },
  stand(){
    const st=this.st,L=this.L||PZ_ARENA_STANDARD;
    const chip=(j,extra)=>{const p=st&&st.p[j];
      return '<div class="chip"><span class="cd" style="background:'+pzFarbe(st,j)+'"></span>'+'<span class="nmk">'+esc(pzName(st,j))+'</span>'+(extra||'')
        +' <span class="pzschild">'+(p?(p.lebt?pzSym('schild').repeat(Math.max(0,p.s)):pzSym('pause')):'')+'</span></div>';};
    const setze=h=>{if(h!==this.standHtml||!$('pz-stand').innerHTML){this.standHtml=h;$('pz-stand').innerHTML=h;}};   // nur bei Änderung: Abpraller kommen dauernd
    if(L.art==='arena'){setze(orderIds().map(j=>chip(j,' '+pzSym('pokal').repeat(this.siege[j]||0))).join(''));return;}
    const kinder=st?Object.keys(st.p).filter(j=>st.team&&st.team[j]==='s'):[];
    let h=kinder.map(j=>chip(j)).join('');
    if(L.art==='scheiben'&&st&&st.sc){const weg=st.sc.filter(s=>s.weg).length;
      h+='<div class="chip">'+pzSym('zielscheibe')+weg+'/'+st.sc.length+'</div><div class="chip">'+pzSym('uhr')+Math.floor((st.t||0)/60)+' s</div>';}
    else if(st){h+='<div class="chip pzrunden">Runden '+(this.siege.s||0)+' : '+(this.siege.k||0)+'</div>'
      +Object.keys(st.p).filter(j=>st.team&&st.team[j]==='k').map(j=>chip(j)).join('');}
    setze(h);
  },
  // Schriftgröße im Spielmaß: nie unter 14 px auf dem Schirm
  schrift(px){return Math.max(px,14*PZ_W/(this.breite||PZ_W));},
  // Beschriftung mit dunklem Grund, mittig um x (bleibt im Feld)
  schild(x,t,px,py,gr,farbe){const f=this.schrift(gr);x.font='800 '+f+'px system-ui,-apple-system,sans-serif';x.textAlign='center';x.textBaseline='middle';
    const b=x.measureText(t).width+f*0.9,mx=Math.max(b/2+3,Math.min(PZ_W-b/2-3,px)),my=Math.max(f*0.8,Math.min(PZ_H-f*0.8,py));
    x.fillStyle='rgba(11,16,28,.78)';x.beginPath();if(x.roundRect)x.roundRect(mx-b/2,my-f*0.72,b,f*1.44,f*0.5);else x.rect(mx-b/2,my-f*0.72,b,f*1.44);x.fill();
    x.fillStyle=farbe||'#ffffff';x.fillText(t,mx,my+f*0.04);x.textBaseline='alphabetic';},
  // Stick und Feuer-Knopf durchsichtig, wenn darunter ein Panzer oder eine Scheibe steht. Maße nur alle 40 Bilder (Layout schonen)
  durch(cv,st){
    const E=this.durchE=this.durchE||[$('pz-stick'),$('pz-feuer')];
    if(cv&&cv.getBoundingClientRect&&!(--this.durchN>0&&this.durchR)){this.durchN=40;const c=cv.getBoundingClientRect(),k=PZ_W/(c.width||PZ_W);
      this.durchR=E.map(e=>{if(!e||!e.getBoundingClientRect)return null;const b=e.getBoundingClientRect();
        return b.width?[(b.left-c.left)*k-PZ_R,(b.top-c.top)*k-PZ_R,(b.right-c.left)*k+PZ_R,(b.bottom-c.top)*k+PZ_R]:null;});}
    for(let i=0;i<2;i++){const e=E[i],r=st&&this.durchR&&this.durchR[i];if(!e||!e.classList||typeof e.classList.toggle!=='function')continue;let an=false;
      if(r){for(const j in st.p){const p=st.p[j];if(p.lebt&&p.x>r[0]&&p.x<r[2]&&p.y>r[1]&&p.y<r[3])an=true;}
        if(st.sc)for(const s of st.sc)if(!s.weg&&s.x>r[0]&&s.x<r[2]&&s.y>r[1]&&s.y<r[3])an=true;}
      if(e._durch!==an){e._durch=an;e.classList.toggle('pz-durch',an);}}
  },
  zeichne(){
    const cv=$('pz-cv'),st=this.st;if(!st)return;
    const x=typeof buehneScharf==='function'?buehneScharf(cv,PZ_W,PZ_H):cv.getContext('2d');   // scharf, höchstens BUEHNE_PX Bildpunkte
    const jetzt=performance.now(),db=Math.min(3,(jetzt-(this.bildT||jetzt))/16.67);this.bildT=jetzt;this.breite=cv.clientWidth||PZ_W;
    const bl=st.bl||PZ_BLOECKE,vorspann=!this.lauf||jetzt-(this.rundeT||0)<1600;
    this.durch(cv,st);
    if(!isHost){                                       // Gast: zwischen zwei Paketen (45 ms) weich weiterrechnen
      const g=1-Math.pow(0.6,db);
      for(const j in st.p){const q=st.p[j];if(q.zx==null)continue;q.x+=(q.zx-q.x)*g;q.y+=(q.zy-q.y)*g;
        if(q.ba!=null){q.ba+=pzWinkelDiff(q.a,q.ba)*g;q.bt+=pzWinkelDiff(q.tw,q.bt)*g;}}
      for(const k of st.k){if(k.vx==null||k.vor>8||!this.lauf)continue;const nx=k.x+k.vx*db,ny=k.y+k.vy*db;k.vor+=db;
        if(!pzImBlock(nx,ny,PZ_KR,bl)){k.x=nx;k.y=ny;}else k.vor=99;}}
    if(st.art==='scheiben'&&jetzt-(this.uhrT||0)>500){this.uhrT=jetzt;this.stand();}   // Uhr im Stand
    x.save();Saft.ruckAnwenden(x);
    x.fillStyle='#0c1424';x.fillRect(-20,-20,PZ_W+40,PZ_H+40);
    if(!Bild.flaeche(x,'pz_boden',PZ_W,PZ_H)){
      x.strokeStyle='rgba(90,167,255,.07)';x.lineWidth=1;
      for(let gx=0;gx<=PZ_W;gx+=32){x.beginPath();x.moveTo(gx,0);x.lineTo(gx,PZ_H);x.stroke();}
      for(let gy=0;gy<=PZ_H;gy+=32){x.beginPath();x.moveTo(0,gy);x.lineTo(PZ_W,gy);x.stroke();}
    }
    if(st.sturm){x.strokeStyle='rgba(159,211,255,'+(0.35+0.25*Math.sin(jetzt/180))+')';x.lineWidth=6;x.strokeRect(3,3,PZ_W-6,PZ_H-6);}
    const kiste=Bild.img('pz_block');
    bl.forEach(([bx,by,bw,bh])=>{                          // ganze Kisten, leicht gestreckt statt einer angeschnittenen am Ende
      if(kiste){const k=Math.min(bw,bh),nx=Math.max(1,Math.round(bw/k)),ny=Math.max(1,Math.round(bh/k)),w=bw/nx,h=bh/ny;
        for(let i=0;i<nx;i++)for(let n=0;n<ny;n++)x.drawImage(kiste,bx+i*w,by+n*h,w,h);return;}
      x.fillStyle='#2a3650';x.fillRect(bx,by,bw,bh);x.fillStyle='#3a4866';x.fillRect(bx,by,bw,4);});
    if(st.sc)st.sc.forEach(s=>{if(s.weg)return;                // Zielscheibe aus Code (Ringe)
      [[PZ_SC_R,'#f4f1e8'],[PZ_SC_R*0.68,'#e0564f'],[PZ_SC_R*0.36,'#f4f1e8']].forEach(([r,f])=>{x.fillStyle=f;x.beginPath();x.arc(s.x,s.y,r,0,7);x.fill();});});
    const ich=st.p[myJid];
    if(ich&&ich.lebt&&ich.x!=null&&(this.lauf||this.bereit)){                 // Vorschau: bis zur Wand und der erste Abprall, so lernt man den Bandenschuss
      const w=isHost||ich.bt==null?(ich.tw==null?ich.a:ich.tw):ich.bt,B=pzBahn(bl,ich.x,ich.y,w,22,this.bahn=this.bahn||{n:0,xy:[]}),q=B.xy;
      if(B.n>1){x.save();x.setLineDash([4,5]);x.lineWidth=1.6;x.strokeStyle='rgba(255,255,255,.38)';
        x.beginPath();x.moveTo(q[0],q[1]);x.lineTo(q[2],q[3]);x.stroke();
        if(B.n>2){x.strokeStyle='rgba(255,224,138,.5)';x.beginPath();x.moveTo(q[2],q[3]);x.lineTo(q[4],q[5]);x.stroke();}
        x.restore();}}
    // Lagehinweis oben, gezeichnet unter Panzern und Kugeln: Er verdeckt nie jemanden
    const neuSturm=st.sturm&&jetzt-(this.sturmT||-1e9)<3000,zu=ich&&!ich.lebt&&this.lauf&&!this.over&&!this.banner;
    if(neuSturm)this.schild(x,'Sturm! Kugeln prallen jetzt dreimal ab',PZ_W/2,16,13,'#9fd3ff');
    else if(zu||st.sturm)this.schild(x,zu?(st.sturm?'Sturm. Du schaust zu':'Du schaust zu, gleich geht es weiter'):'Sturm',PZ_W/2,16,11,st.sturm?'#9fd3ff':'#dfe6f5');
    if(this.tipp&&jetzt-this.tipp.t<300){const a=(jetzt-this.tipp.t)/300;    // Antwort auf jeden Tipp, sofort am Finger
      x.strokeStyle='rgba(255,224,138,'+(1-a)+')';x.lineWidth=2.5;x.beginPath();x.arc(this.tipp.x,this.tipp.y,20-12*a,0,7);x.stroke();}
    for(const j in st.p){const p=st.p[j];if(p.x==null)continue;const f=pzFarbe(st,j),wa=(!isHost&&p.ba!=null?p.ba:p.a)||0;
      const tw=!isHost&&p.bt!=null?p.bt:p.tw==null?wa:p.tw;                 // Wanne und Turm einzeln gedreht
      // C1 (Betatest Antigravity): nach dem Schuss 3 Bilder Mündungsblitz, Turm 2,5 px zurück und in 120 ms wieder vor
      const seit=jetzt-((this.schussT||{})[j]||-1e9),ruck=seit<120?2.5*(1-seit/120):0,ct=Math.cos(tw),sn=Math.sin(tw);
      const tx=p.x-ct*ruck,ty=p.y-sn*ruck,tr=jetzt-((this.treff||{})[j]||-1e9);
      if(p.lebt){                                          // Farbteller und Schildring: wer das ist und wie viel er noch aushält, ohne nach oben zu sehen
        x.globalAlpha=0.26;x.fillStyle=f;x.beginPath();x.arc(p.x,p.y,PZ_R+5,0,7);x.fill();x.globalAlpha=1;
        const n=p.sm=Math.max(p.sm||(p.profil?1:PZ_SCHILD),p.s),br=Math.PI*2/n,lu=n>1?0.24:0;x.lineWidth=3;
        for(let i=0;i<n;i++){x.strokeStyle=i<p.s?f:'rgba(255,255,255,.16)';x.beginPath();x.arc(p.x,p.y,PZ_R+5.5,-Math.PI/2+i*br+lu/2,-Math.PI/2+(i+1)*br-lu/2);x.stroke();}
        if(j===myJid){                                       // eigener Panzer: weißer Ring außen, füllt sich beim Nachladen
          const la=this.ladeAnteil(jetzt),leer=jetzt-(this.leerT||-1e9)<160;x.lineWidth=leer?3:1.8;x.strokeStyle=leer?'#ff9f5a':la<1?'rgba(255,255,255,.55)':'rgba(255,255,255,.95)';
          x.beginPath();x.arc(p.x,p.y,PZ_R+10,-Math.PI/2,-Math.PI/2+Math.PI*2*Math.max(0.02,la));x.stroke();}}
      if(Bild.da('pz_panzer')&&Bild.da('pz_turm')){x.globalAlpha=p.lebt?1:0.25;
        Bild.zeichne(x,'pz_panzer',p.x,p.y,PZ_R*2.4,PZ_R*2.4,wa,f);Bild.zeichne(x,'pz_turm',tx,ty,PZ_R*2.4,PZ_R*2.4,tw);x.globalAlpha=1;}
      else{
        x.save();x.translate(p.x,p.y);x.rotate(wa);x.globalAlpha=p.lebt?1:0.25;
        x.fillStyle='#1b2234';x.fillRect(-PZ_R,-PZ_R,PZ_R*2,5);x.fillRect(-PZ_R,PZ_R-5,PZ_R*2,5);   // Ketten
        x.fillStyle=f;x.beginPath();x.roundRect?x.roundRect(-PZ_R+2,-PZ_R+4,PZ_R*2-4,PZ_R*2-8,4):x.rect(-PZ_R+2,-PZ_R+4,PZ_R*2-4,PZ_R*2-8);x.fill();
        x.rotate(tw-wa);x.translate(-ruck,0);     // Turm, mit Rückstoß
        x.fillStyle='#ffffff';x.globalAlpha*=0.85;x.fillRect(2,-2.5,PZ_R+4,5);                     // Rohr
        x.beginPath();x.arc(0,0,5,0,7);x.fill();
        x.restore();
      }
      if(p.lebt&&seit<50){const mx=p.x+ct*(PZ_R+9),my=p.y+sn*(PZ_R+9);   // Mündungsblitz (≈ 3 Bilder)
        x.save();x.globalAlpha=1-seit/50;x.fillStyle='#ffe08a';x.beginPath();x.arc(mx,my,5.5,0,7);x.fill();
        x.fillStyle='#ffffff';x.beginPath();x.arc(mx,my,2.5,0,7);x.fill();x.restore();}
      if(tr<260){const a=tr/260;                             // Treffer: Panzer blitzt weiß, ein Ring läuft nach außen
        x.globalAlpha=(1-a)*0.75;x.fillStyle='#ffffff';x.beginPath();x.arc(p.x,p.y,PZ_R+2,0,7);if(tr<130)x.fill();
        x.strokeStyle='#ffffff';x.lineWidth=3;x.beginPath();x.arc(p.x,p.y,PZ_R+6+22*a,0,7);x.stroke();x.globalAlpha=1;}
      if(p.profil&&p.lebt&&!vorspann){x.font='13px system-ui,-apple-system,sans-serif';x.textAlign='center';x.fillStyle='#ffffff';x.fillText(PZ_PROFIL[p.profil].emoji,p.x,p.y-PZ_R-9);}   // Kommandant erkennbar
    }
    for(const k of st.k){const f=k.von!=null?pzFarbe(st,k.von):'#ffd166';     // Kugel mit Schweif in der Farbe des Schützen
      if(k.vx!=null){const l=Math.min(6,k.seit==null?3:k.seit);x.globalAlpha=0.6;x.strokeStyle=f;x.lineWidth=5;x.lineCap='round';
        x.beginPath();x.moveTo(k.x-k.vx*l,k.y-k.vy*l);x.lineTo(k.x,k.y);x.stroke();x.globalAlpha=1;x.lineCap='butt';}
      if(!Bild.zeichne(x,'pz_kugel',k.x,k.y,PZ_KR*2.6,PZ_KR*2.6)){x.fillStyle='#ffd166';x.beginPath();x.arc(k.x,k.y,PZ_KR,0,7);x.fill();}
      x.strokeStyle=f;x.lineWidth=1.6;x.beginPath();x.arc(k.x,k.y,PZ_KR+1.2,0,7);x.stroke();}
    if(ich&&ich.lebt&&this.mein.w){const [zx,zy]=this.mein.w;   // Phase 3: Zielkreuz des eigenen Turms (Maus, Zielfinger)
      x.strokeStyle='rgba(255,255,255,.55)';x.lineWidth=1.5;x.beginPath();x.arc(zx,zy,7,0,7);
      x.moveTo(zx-11,zy);x.lineTo(zx-4,zy);x.moveTo(zx+4,zy);x.lineTo(zx+11,zy);x.moveTo(zx,zy-11);x.lineTo(zx,zy-4);x.moveTo(zx,zy+4);x.lineTo(zx,zy+11);x.stroke();}
    const pu=this.puffs=this.puffs||[];while(pu.length&&jetzt-pu[0].t>520)pu.shift();
    pu.forEach(q=>{const a=(jetzt-q.t)/520,g=q.g*(0.7+0.6*a);x.globalAlpha=1-a;Bild.zeichne(x,'pz_puff',q.x,q.y,g,g);x.globalAlpha=1;});
    Saft.zeichne(x,db||1,PZ_W,PZ_H);
    x.restore();
    // ── Texte: ruckeln nicht mit; Stand und Namen nur, wenn gerade nicht gekämpft wird oder die Runde beginnt ──
    if(vorspann&&!this.banner&&!this.over&&st.art!=='scheiben')for(const j in st.p){const p=st.p[j];if(p.x==null||!p.lebt)continue;   // zu Rundenbeginn: wer ist wer
      let n=pzName(st,j);if(n.length>12)n=n.slice(0,11)+'…';this.schild(x,n,p.x,p.y+(p.y>PZ_H*0.7?-34:34),11,pzFarbe(st,j));}
    if(this.bereit&&!this.lauf)this.schild(x,'Runde '+this.nummer(),PZ_W/2,PZ_H/2,22);
    if(this.banner&&!this.over){this.schild(x,this.banner.t,PZ_W/2,PZ_H/2-15,22,this.banner.farbe);if(this.banner.u)this.schild(x,this.banner.u,PZ_W/2,PZ_H/2+18,13);}
  },
  nummer(){let n=1;for(const j in this.siege)n+=this.siege[j];return n;},
  // Reißt die schnelle Verbindung ab (host.js, ohneEinen), ist der Panzer für diese Runde raus. Beim Scheibenschießen gibt es keine
  // nächste Runde: Dort bleibt er stehen, bis das Kind wieder lenkt.
  onLeave(j){const q=this.st&&this.st.p[j];if(q){if(this.st.art==='scheiben')delete this.ein[j];else q.lebt=false;}this.stand();},
  destroy(){if(this.raf)cancelAnimationFrame(this.raf);this.raf=0;clearInterval(this.takt);this.takt=0;clearTimeout(this.losT);this.durch(null,null);
    if(this.stick)this.stick.reset();pzJp.aus();}
};
(function(){
  const cv=$('pz-cv');
  // v16.61 Joypad: Stick links fährt, 💥 rechts am Daumen, das Feld bleibt frei zum Zielen (Lage: css/joypad.css)
  const g=$('g-panzer');
  if(g&&typeof g.appendChild==='function'&&typeof document.createElement==='function'){
    const z=document.createElement('div');z.id='pz-stick';g.appendChild(z);
    gPanzer.stick=pzJp.stick(z,{onVec:v=>{if(gameId!=='panzer')return;const m=gPanzer.mein;m.stickR=v;pzRichtung(m);gPanzer.eingabe();}});
    pzJp.beiWechsel(()=>{if(game===gPanzer)gPanzer.hinweis();});}
  // Phase 3 (Z44): Rollen je Finger in pzZeiger, hier nur DOM → Spielmaß
  const pos=e=>{const b=cv.getBoundingClientRect();return [(e.clientX-b.left)/b.width*PZ_W,(e.clientY-b.top)/b.height*PZ_H];};
  const zeiger=art=>e=>{if(gameId!=='panzer')return;
    if(art==='down'&&e.pointerType!=='mouse')try{cv.setPointerCapture(e.pointerId);}catch(_){}   // nachgebildete Zeiger werfen hier
    const was=pzZeiger(gPanzer.mein,art,e.pointerId,e.pointerType,pos(e),e.button,pzJp.an());
    if(was==='feuer')gPanzer.feuer();else if(was)gPanzer.eingabe(was==='ziel');
    if(was&&e.cancelable)e.preventDefault();};
  cv.addEventListener('pointerdown',zeiger('down'));cv.addEventListener('pointermove',zeiger('move'));
  cv.addEventListener('pointerup',zeiger('up'));cv.addEventListener('pointercancel',zeiger('up'));
  cv.addEventListener('contextmenu',e=>{if(gameId==='panzer')e.preventDefault();});
  $('pz-feuer').addEventListener('pointerdown',e=>{gPanzer.feuer(gPanzer.zielBei(pos(e),30));e.preventDefault();});
  // Der Stick verdeckt eine Feldecke: Ein kurzer Tipp ohne Lenken auf einen Gegner oder eine Scheibe darunter schießt dorthin
  {const s=$('pz-stick');let ab=null;if(s&&typeof s.addEventListener==='function'){
    s.addEventListener('pointerdown',e=>{ab={id:e.pointerId,x:e.clientX,y:e.clientY,t:performance.now()};});
    s.addEventListener('pointerup',e=>{const a=ab;ab=null;if(!a||a.id!==e.pointerId||gameId!=='panzer'||performance.now()-a.t>250||Math.hypot(e.clientX-a.x,e.clientY-a.y)>7)return;
      const z=gPanzer.zielBei(pos(e),24);if(z)gPanzer.feuer(z);});}}
  const schreibt=e=>e.target&&/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName||'');
  addEventListener('keydown',e=>{if(gameId!=='panzer'||schreibt(e))return;
    if(e.key===' '){gPanzer.feuer();e.preventDefault();return;}
    if(pzTaste(gPanzer.mein,e.key,true)){gPanzer.eingabe();e.preventDefault();}});
  addEventListener('keyup',e=>{if(gameId==='panzer'&&pzTaste(gPanzer.mein,e.key,false))gPanzer.eingabe();});
  addEventListener('blur',()=>{const m=gPanzer.mein;if(m.tasten.size){m.tasten.clear();m.r=null;if(gameId==='panzer')gPanzer.eingabe();}});
})();

registerGame('panzer',gPanzer);
// ── Bot (v16.36 aus solo.js hierher verlegt; gehört dem Gewerk dieses Spiels) ──
// Ausbau 15.12.: spielt nur in Arenen (im Feldzug steuert der Host die KI-Panzer selbst), mit dem Profil der Kader-Stufe
function botPanzer(t){
  const st=gPanzer.st;
  if(!gPanzer.lauf||gPanzer.over||gPanzer.pause||!st||!st.p.bot||!st.p.bot.lebt)return;
  const e=pzKI(st,'bot',PZ_PROFIL[PZ_KADER_PROFIL[soloStufe]||'kuno'],botMerk.pz=botMerk.pz||{},t);   // eigenes Fach im geteilten botMerk
  if(e)botRt({t:'pi',z:e.z,f:e.f,w:e.w});              // Phase 3: der Bot zielt mit dem Turm
}
