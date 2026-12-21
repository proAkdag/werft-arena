/* ═ panzer.js · Teil 3 von 3 aus panzer.js (Z109): Spielobjekt gPanzer und Bot
   Nur verschoben, nicht geändert; Reihenfolge in build.py JS_ORDER. */
/* ── Spielobjekt ─────────────────────────────────────────────────────────────── */
const pzFarbe=(st,j)=>{const p=st&&st.p[j];return p&&p.profil?PZ_PROFIL[p.profil].farbe:colorOf(j);};
const pzName=(st,j)=>{const p=st&&st.p[j];if(p&&p.profil){const P=PZ_PROFIL[p.profil];return P.emoji+' '+P.name;}return j===myJid?'Du':nameOf(j);};
const gPanzer={
  buehne:'feld',title:'🛡️ Panzerduell',
  level:PZ_LEVEL,
  levelFrei(i,sterneVon){const L=PZ_LEVEL[i];return !!(L&&(L.frei||i===0||sterneVon(i-1)>=1));},
  ohneBot(lv){const L=PZ_LEVEL[lv];return !!(L&&L.art!=='arena');},   // Feldzug: der Kader-Bot spielt nicht mit (Vertrag v16.39, Bot-Chip weg)
  st:null,L:null,ein:{},mein:pzEingabeNeu(),siege:{},bil:null,kiMerk:{},raf:0,takt:0,lauf:false,over:false,pause:false,lastPub:0,ligaSieg:null,
  init(){
    this.L=PZ_LEVEL[levelWahl()]||PZ_ARENA_STANDARD;
    this.siege={};this.bil=pzBilanzNeu();this.ligaSieg=null;this.zeitGast=0;this.schussGast=0;
    this.over=false;this.mein=pzEingabeNeu();Saft.reset();if(this.stick)this.stick.reset();pzJp.ein('links');this.hinweis();   // neues Spiel: keine hängenden Finger oder Tasten aus dem letzten
    if(this.raf)cancelAnimationFrame(this.raf);
    const loop=()=>{this.zeichne();this.raf=requestAnimationFrame(loop);};this.raf=requestAnimationFrame(loop);
    this.runde();
  },
  // Phase 3 (Z42/Z44): Hinweis je Gerät; Tasten nur, wo Maus und Tastatur sind (hover + feiner Zeiger)
  hinweis(){const g=$('g-panzer'),h=g&&g.querySelector&&g.querySelector('.hint');if(!h)return;
    const pc=typeof matchMedia==='function'&&matchMedia('(hover: hover) and (pointer: fine)').matches;
    if(pzJp.an()){h.textContent='Links lenkst du. Tippe aufs Feld: Der Turm dreht dorthin und schießt. Der runde Knopf schießt, wohin der Turm zeigt.';return;}
    h.textContent=pc?'W A S D oder die Pfeile fahren. Die Maus zielt, ein Klick schießt. Die Leertaste schießt auch. Kugeln prallen an Wänden ab.'
      :'Ein Finger fährt. Tippe mit einem zweiten Finger auf dein Ziel, dann dreht der Turm und schießt. Feuer schießt dorthin, wohin der Turm zeigt.';},
  kinder(){return orderIds().filter(j=>j!=='bot'||this.L.art==='arena');},
  runde(){
    this.st=pzNeu(orderIds(),this.L);this.ein={};this.kiMerk={};this.mein.f=0;this.lauf=false;this.pause=false;   // Phase 3: Finger und Tasten bleiben über die Runde gehalten, nur der Schusszähler beginnt neu
    clearInterval(this.takt);this.stand();
    runCountdown(()=>{if(game!==gPanzer||this.over)return;this.lauf=true;this.eingabe();
      if(isHost){let t0=performance.now();this.takt=setInterval(()=>{const t=performance.now(),dt=Math.min(3,(t-t0)/16.67);t0=t;this.schritt(dt);},16);}});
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
      (w!==undefined?rtSend:rtSendSchnell)({t:'ps',p,k:this.st.k.map(k=>[Math.round(k.x),Math.round(k.y)]),lv:levelWahl(),n:Math.round(this.st.t),
        sc:this.st.sc?this.st.sc.map(s=>s.weg?1:0).join(''):undefined});}
    if(w!==undefined){this.pause=true;clearInterval(this.takt);pzBilanzRunde(this.bil,this.st,w);
      setTimeout(()=>{if(game===gPanzer)this.rundeEnde(w,true);},900);}
  },
  // Seite des Kindes auf diesem Gerät: im Feldzug das Team 's', in Arenen die eigene Kennung
  meineSeite(){return this.L.art==='arena'?myJid:'s';},
  rundeEnde(w,senden,sn){
    const ziel=pzZielRunden(this.L);
    if(w){this.siege[w]=(this.siege[w]||0)+1;}
    const fertig=!!(w&&this.siege[w]>=ziel);
    let sterne=sn;
    if(senden){if(fertig)sterne=pzSterne(this.L,this.bil,this.meineSeite(),this.kinder().length);
      rtSend({t:'pw',w,sn:fertig&&this.L.art!=='arena'?sterne:undefined,zeit:Math.round(this.bil.zeit),schuss:this.bil.schuss.s||0});}
    if(w){Saft.blitz(w==='s'?'#ffd166':w==='k'?pzFarbe(this.st,'k1'):colorOf(w),0.22);Klang.punkt();}
    else toast('Unentschieden — die Runde wird wiederholt.');
    this.stand();
    if(fertig){this.over=true;this.lauf=false;
      setTimeout(()=>{if(game===gPanzer)this.ende(w,sterne);},600);}
    else setTimeout(()=>{if(game===gPanzer&&!this.over)this.runde();},1300);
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
    rtSend({t:'pi',z:g(m.z),f:m.f,r:m.r,w:g(m.w),zw:g(m.zw)});},
  feuer(){if(!this.lauf||this.over)return;const p=this.st&&this.st.p[myJid];if(!p||!p.lebt)return;
    const m=this.mein;m.zw=m.w?[m.w[0],m.w[1]]:null;m.f++;this.eingabe();},   // Ziel beim Auslösen festhalten (Tippen und Loslassen im selben Takt)
  onRt(from,d){
    if(d.t==='pi'&&isHost){this.ein[from]={z:d.z,f:d.f,r:d.r||null,w:d.w||null,zw:d.zw};return;}   // zw fehlt bei alten Gästen → undefined → w
    if(d.t==='ps'&&!isHost&&this.st){
      if(d.lv!=null&&d.lv!==levelWahl()){              // Gast hat ein anderes Level: der Host gilt
        levelNr=d.lv;this.L=PZ_LEVEL[d.lv]||PZ_ARENA_STANDARD;this.st=pzNeu(orderIds(),this.L);this.stand();}
      for(const j in d.p){const q=this.st.p[j]||(this.st.p[j]={});const [x,y,a,s,l,tw]=d.p[j];
        q.zx=x;q.zy=y;q.a=a;q.tw=tw!=null?tw:a;q.s=s;q.lebt=!!l;if(q.x==null){q.x=x;q.y=y;}}
      this.st.k=d.k.map(([x,y])=>({x,y}));
      if(d.sc&&this.st.sc)this.st.sc.forEach((s,i)=>{s.weg=d.sc[i]==='1';});
      if(d.n!=null)this.st.t=d.n;
      if(d.ev)this.ereignisse(d.ev);                    // ältere Hosts schickten ev im Schnappschuss
      if(!this.lauf){this.lauf=true;this.eingabe();}     // Phase 3: was im Countdown gezielt/gedrückt wurde, geht jetzt los
      return;
    }
    if(d.t==='pe'&&!isHost&&this.st){this.ereignisse(d.ev||[]);return;}
    if(d.t==='pw'&&!isHost){this.lauf=false;this.zeitGast=d.zeit;this.schussGast=d.schuss;this.rundeEnde(d.w,false,d.sn);}
  },
  ereignisse(ev){
    ev.forEach(e=>{
      if(e[0]==='schuss'){if(e[1]===myJid)Klang.tipp();(this.schussT=this.schussT||{})[e[1]]=performance.now();}   // C1: Blitz und Rückstoß
      if(e[0]==='abprall')Klang.wand();
      if(e[0]==='sturm'){this.st.sturm=true;toast('🌪️ Sturm! Kugeln prallen jetzt dreimal ab.');Saft.blitz('#9fd3ff',0.18);}
      if(e[0]==='scheibe'){Klang.punkt();Saft.funken(e[3],e[4],'#ffd166',14,2,22);
        if(this.st&&this.st.sc&&this.st.sc[e[1]])this.st.sc[e[1]].weg=true;}
      if(e[0]==='treffer'||e[0]==='raus')(this.puffs=this.puffs||[]).push({x:e[2],y:e[3],g:e[0]==='raus'?54:34,t:performance.now()});
      if(e[0]==='treffer'){Klang.treffer(e[1]===myJid?420:700);Saft.funken(e[2],e[3],pzFarbe(this.st,e[1]),12,2,20);if(e[1]===myJid)Saft.schuettel(5);}
      if(e[0]==='raus'){Klang.crash();Saft.funken(e[2],e[3],pzFarbe(this.st,e[1]),30,3,34);Saft.schuettel(e[1]===myJid?8:3);}
    });
    this.stand();
  },
  stand(){
    const st=this.st,L=this.L||PZ_ARENA_STANDARD;
    const chip=(j,extra)=>{const p=st&&st.p[j];
      return '<div class="chip"><span class="cd" style="background:'+pzFarbe(st,j)+'"></span>'+'<span class="nmk">'+esc(pzName(st,j))+'</span>'+(extra||'')
        +' <span class="pzschild">'+(p?(p.lebt?pzSym('schild').repeat(Math.max(0,p.s)):pzSym('pause')):'')+'</span></div>';};
    if(L.art==='arena'){$('pz-stand').innerHTML=orderIds().map(j=>chip(j,' '+pzSym('pokal').repeat(this.siege[j]||0))).join('');return;}
    const kinder=st?Object.keys(st.p).filter(j=>st.team&&st.team[j]==='s'):[];
    let h=kinder.map(j=>chip(j)).join('');
    if(L.art==='scheiben'&&st&&st.sc){const weg=st.sc.filter(s=>s.weg).length;
      h+='<div class="chip">'+pzSym('zielscheibe')+weg+'/'+st.sc.length+'</div><div class="chip">'+pzSym('uhr')+Math.floor((st.t||0)/60)+' s</div>';}
    else if(st){h+='<div class="chip pzrunden">Runden '+(this.siege.s||0)+' : '+(this.siege.k||0)+'</div>'
      +Object.keys(st.p).filter(j=>st.team&&st.team[j]==='k').map(j=>chip(j)).join('');}
    $('pz-stand').innerHTML=h;
  },
  zeichne(){
    const cv=$('pz-cv'),x=cv.getContext('2d'),st=this.st;if(!st)return;
    const pu=pzPuffer(cv.clientWidth,window.devicePixelRatio);
    if(cv.width!==pu.w||cv.height!==pu.h){cv.width=pu.w;cv.height=pu.h;}
    x.setTransform(pu.w/PZ_W,0,0,pu.h/PZ_H,0,0);
    if(!isHost)for(const j in st.p){const q=st.p[j];if(q.zx!=null){q.x+=(q.zx-q.x)*0.4;q.y+=(q.zy-q.y)*0.4;}}
    if(st.art==='scheiben'&&performance.now()-(this.uhrT||0)>500){this.uhrT=performance.now();this.stand();}   // Uhr im Stand
    x.save();Saft.ruckAnwenden(x);
    x.fillStyle='#0c1424';x.fillRect(-20,-20,PZ_W+40,PZ_H+40);
    if(!Bild.flaeche(x,'pz_boden',PZ_W,PZ_H)){
      x.strokeStyle='rgba(90,167,255,.07)';x.lineWidth=1;
      for(let gx=0;gx<=PZ_W;gx+=32){x.beginPath();x.moveTo(gx,0);x.lineTo(gx,PZ_H);x.stroke();}
      for(let gy=0;gy<=PZ_H;gy+=32){x.beginPath();x.moveTo(0,gy);x.lineTo(PZ_W,gy);x.stroke();}
    }
    if(st.sturm){x.strokeStyle='rgba(159,211,255,'+(0.35+0.25*Math.sin(performance.now()/180))+')';x.lineWidth=6;x.strokeRect(3,3,PZ_W-6,PZ_H-6);}
    const kiste=Bild.img('pz_block');
    x.fillStyle='#2a3650';(st.bl||PZ_BLOECKE).forEach(([bx,by,bw,bh])=>{
      if(kiste){const k=Math.min(bw,bh);for(let ox=0;ox<bw-0.5;ox+=k)for(let oy=0;oy<bh-0.5;oy+=k)x.drawImage(kiste,bx+ox,by+oy,Math.min(k,bw-ox),Math.min(k,bh-oy));return;}
      x.fillRect(bx,by,bw,bh);x.fillStyle='#3a4866';x.fillRect(bx,by,bw,4);x.fillStyle='#2a3650';});
    if(st.sc)st.sc.forEach(s=>{if(s.weg)return;                // Zielscheibe aus Code (Ringe)
      [[PZ_SC_R,'#f4f1e8'],[PZ_SC_R*0.68,'#e0564f'],[PZ_SC_R*0.36,'#f4f1e8']].forEach(([r,f])=>{x.fillStyle=f;x.beginPath();x.arc(s.x,s.y,r,0,7);x.fill();});});
    const jetzt=performance.now();
    for(const j in st.p){const p=st.p[j];if(p.x==null)continue;const f=pzFarbe(st,j);
      const tw=p.tw==null?(p.a||0):p.tw;               // Phase 3: Wanne (p.a) und Turm (p.tw) einzeln gedreht
      // C1 (Betatest Antigravity): nach dem Schuss 3 Bilder Mündungsblitz, Turm 2,5 px zurück und in 120 ms wieder vor
      const seit=jetzt-((this.schussT||{})[j]||-1e9),ruck=seit<120?2.5*(1-seit/120):0,ct=Math.cos(tw),sn=Math.sin(tw);
      const tx=p.x-ct*ruck,ty=p.y-sn*ruck;
      if(j===myJid&&p.lebt&&this.lauf){x.save();x.strokeStyle='rgba(255,255,255,.35)';x.lineWidth=1.5;x.setLineDash([4,4]);   // Rohr-Sichtlinie 40 px
        x.beginPath();x.moveTo(p.x+ct*(PZ_R+6),p.y+sn*(PZ_R+6));x.lineTo(p.x+ct*(PZ_R+46),p.y+sn*(PZ_R+46));x.stroke();x.restore();}
      if(Bild.da('pz_panzer')&&Bild.da('pz_turm')){x.globalAlpha=p.lebt?1:0.25;
        Bild.zeichne(x,'pz_panzer',p.x,p.y,PZ_R*2.4,PZ_R*2.4,p.a||0,f);Bild.zeichne(x,'pz_turm',tx,ty,PZ_R*2.4,PZ_R*2.4,tw);x.globalAlpha=1;}
      else{
        x.save();x.translate(p.x,p.y);x.rotate(p.a||0);x.globalAlpha=p.lebt?1:0.25;
        x.fillStyle='#1b2234';x.fillRect(-PZ_R,-PZ_R,PZ_R*2,5);x.fillRect(-PZ_R,PZ_R-5,PZ_R*2,5);   // Ketten
        x.fillStyle=f;x.beginPath();x.roundRect?x.roundRect(-PZ_R+2,-PZ_R+4,PZ_R*2-4,PZ_R*2-8,4):x.rect(-PZ_R+2,-PZ_R+4,PZ_R*2-4,PZ_R*2-8);x.fill();
        x.rotate(tw-(p.a||0));x.translate(-ruck,0);     // Turm, mit Rückstoß
        x.fillStyle='#ffffff';x.globalAlpha*=0.85;x.fillRect(2,-2.5,PZ_R+4,5);                     // Rohr
        x.beginPath();x.arc(0,0,5,0,7);x.fill();
        x.restore();
      }
      if(p.lebt&&seit<50){const mx=p.x+ct*(PZ_R+9),my=p.y+sn*(PZ_R+9);   // Mündungsblitz (≈ 3 Bilder)
        x.save();x.globalAlpha=1-seit/50;x.fillStyle='#ffe08a';x.beginPath();x.arc(mx,my,5.5,0,7);x.fill();
        x.fillStyle='#ffffff';x.beginPath();x.arc(mx,my,2.5,0,7);x.fill();x.restore();}
      if(p.profil&&p.lebt){x.font='13px system-ui';x.textAlign='center';x.fillText(PZ_PROFIL[p.profil].emoji,p.x,p.y-PZ_R-4);}   // Kommandant erkennbar
      if(j===myJid&&p.lebt){x.strokeStyle='rgba(255,255,255,.5)';x.lineWidth=1.5;x.beginPath();x.arc(p.x,p.y,PZ_R+5,0,7);x.stroke();}
    }
    st.k.forEach(k=>Bild.zeichne(x,'pz_kugel',k.x,k.y,PZ_KR*2.6,PZ_KR*2.6)||Saft.leucht(x,'#ffd166',10,()=>{x.fillStyle='#ffd166';x.beginPath();x.arc(k.x,k.y,PZ_KR,0,7);x.fill();}));
    const ich=st.p[myJid];
    if(ich&&ich.lebt&&this.mein.w){const [zx,zy]=this.mein.w;   // Phase 3: Zielkreuz des eigenen Turms (Maus, Zielfinger)
      x.strokeStyle='rgba(255,255,255,.55)';x.lineWidth=1.5;x.beginPath();x.arc(zx,zy,7,0,7);
      x.moveTo(zx-11,zy);x.lineTo(zx-4,zy);x.moveTo(zx+4,zy);x.lineTo(zx+11,zy);x.moveTo(zx,zy-11);x.lineTo(zx,zy-4);x.moveTo(zx,zy+4);x.lineTo(zx,zy+11);x.stroke();}
    if(ich&&!ich.lebt&&this.lauf&&!this.over){x.fillStyle='rgba(255,255,255,.8)';x.font='800 17px system-ui';x.textAlign='center';x.fillText('Du schaust zu, bis die Runde endet …',PZ_W/2,PZ_H/2);}
    if(st.sturm){x.fillStyle='rgba(159,211,255,.9)';x.font='800 13px system-ui';x.textAlign='left';
      if(typeof Sym!=='undefined'&&Sym.zeichne(x,'sturm',18,PZ_H-15,14,'rgba(159,211,255,.9)'))x.fillText('Sturm',28,PZ_H-10);else x.fillText('🌪️ Sturm',10,PZ_H-10);}
    const pj=performance.now();this.puffs=(this.puffs||[]).filter(q=>pj-q.t<520);
    this.puffs.forEach(q=>{const a=(pj-q.t)/520,g=q.g*(0.7+0.6*a);x.globalAlpha=1-a;Bild.zeichne(x,'pz_puff',q.x,q.y,g,g);x.globalAlpha=1;});
    Saft.zeichne(x,1,PZ_W,PZ_H);
    x.restore();
  },
  onLeave(j){if(this.st&&this.st.p[j])this.st.p[j].lebt=false;this.stand();},
  destroy(){if(this.raf)cancelAnimationFrame(this.raf);this.raf=0;clearInterval(this.takt);this.takt=0;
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
  $('pz-feuer').addEventListener('pointerdown',e=>{gPanzer.feuer();e.preventDefault();});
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
