/* ═ Bojen-Wurf · Spielführung und Bild der Modi, in denen alle zugleich werfen. Erweitert gBojen (bojen.js), Regeln: bojen_zugleich.js
   Ablauf einer Runde: Alle zielen (Uhr auf jedem Gerät) → jedes Gerät schickt seinen Wurf als Wunsch {zw:{n,vx,vy}} → der Gastgeber
   sammelt, bis alle da sind oder die Zeit um ist → er hängt die Runde an L.runden → jedes Gerät lässt alle Ballons zugleich fliegen.
   Alte Geräte (bis v16.99) melden kein `zg`. Dann startet der Modus nicht, sondern nennt, wer aktualisieren muss. */
const BZ_ZEIT=12,BZ_ZEIT_1=20,BZ_ZEIT_TRAUM=5;         // Sekunden zum Zielen: sonst, in der ersten Runde, wenn nur noch Träumende fehlen
const bzRund=v=>Math.round(v*100)/100;
const bzUnd=n=>n.length>1?n.slice(0,-1).join(', ')+' und '+n[n.length-1]:(n[0]||'');
Object.assign(gBojen,{
  // ── Gastgeber ──
  zugleichStart(gen,seed,lv){
    this.L={id:'bojen',gen,seed,lv,ids:null,wuerfe:[],runden:[],da:[],z:BZ_ZEIT_1};this.logik=null;this.wz={};this.toreT=performance.now();
    publishG({...this.L});
  },
  // Kann jedes Gerät den Modus? Erst dann stehen Mitspieler in L.ids, vorher warten ältere Geräte ruhig auf ihrem Startbild.
  zugleichTor(){
    if(this.over)return;
    const ids=orderIds(),andere=ids.filter(j=>j!==myJid&&j!=='bot'),m=j=>players[j]&&players[j].id==='bojen'?players[j]:null;
    const alt=andere.filter(j=>m(j)&&!m(j).zg),still=andere.filter(j=>!m(j));
    if(alt.length){this.over=true;const n=alt.map(j=>nameOf(j));this.L={...this.L,alt:n};publishG({...this.L});
      showOverlay('🔄 Erst aktualisieren',bzUnd(n)+(n.length>1?' haben':' hat')+' eine ältere Arena. Lade sie dort neu, dann werfen alle zugleich.');return;}
    if(still.length&&performance.now()-this.toreT<15000)return;
    this.L={...this.L,ids:ids.filter(j=>!still.includes(j))};this.logik=this.neuerStand(this.L);publishG({...this.L});
  },
  zugleichLeite(){
    const lg=this.logik,L=this.L;if(!lg||lg.win)return;
    const n=L.runden.length;if(this.angewandt!==n||this.flugZ)return;       // erst fertig zeigen, dann sammeln: Die Uhr läuft für alle etwa gleich
    const dabei=this.dabeiZ(lg);
    for(const j of dabei){const g=players[j];if(j!==myJid&&j!=='bot'&&g&&g.id==='bojen'&&g.gen===L.gen&&g.zw&&g.zw.n===n)this.annehmenZ(j,[g.zw.vx,g.zw.vy]);}
    const fehlt=dabei.filter(j=>!this.wz[j]&&(j==='bot'||roster.some(x=>x[0]===j))),rest=this.restZ();
    // Nachlauf für den Weg: 3 s, auf der ruhigen Verbindung 12 s. Wer die letzte Runde verträumt hat, hält die anderen nur kurz auf.
    const nach=Math.max(0,...fehlt.map(j=>j===myJid||j==='bot'?0:peers[j]&&peers[j].mode==='poll'?12:3));
    const traum=fehlt.length>0&&fehlt.every(j=>this.traeumt[j])&&fehlt.length<dabei.length&&rest<=L.z-BZ_ZEIT_TRAUM;
    if(fehlt.length&&rest>-nach&&!traum)return;
    dabei.forEach(j=>this.traeumt[j]=!this.wz[j]);
    const w=this.wz;this.wz={};this.rundeRechnen(lg,w);
    this.L={...L,runden:L.runden.concat([w]),da:[],z:BZ_ZEIT};publishG({...this.L});
  },
  annehmenZ(j,v){
    if(this.wz[j]||!this.dabeiZ(this.logik).includes(j))return false;
    v=bojeZSchub(this.logik,v);if(!v)return false;
    this.wz[j]=[bzRund(v[0]),bzRund(v[1])];this.L={...this.L,da:Object.keys(this.wz)};publishG({...this.L});return true;
  },
  // ── Jedes Gerät ──
  neuerStand(L){const st=(bojeLevel(L.lv).hafen?bojeHNeu:bojeZNeu)(L.ids,L.seed,L.lv|0);this.vonX=null;this.zugT=-1e9;this.angelegt=[];this.lampeT=0;this.kapDa=this.kapGesagt=0;this.vornSetzen(st);return st;},
  vornSetzen(st){const i=st.ids.indexOf(myJid);st.turnIdx=i<0?0:i;},          // vorn an der Schleuder steht immer mein Pinguin
  dabeiZ(st){return st.hafen?st.ids:bojeZDabei(st);},
  rundeRechnen(st,w){return st.hafen?bojeHRunde(st,w):bojeZRunde(st,w);},
  restZ(){
    if(!this.st||this.flugZ||this.angewandt<this.runden().length)return 99;
    const key=this.stGen+'.'+this.angewandt,t=performance.now();if(this.zugKey!==key){this.zugKey=key;this.zugAb=t;this.tickS=99;}
    return ((this.leiter()||{}).z||BZ_ZEIT)-(t-this.zugAb)/1000;
  },
  runden(){const L=this.leiter();return (L&&L.runden)||[];},
  kannZ(){return !this.over&&!this.flugZ&&!this.gespannt&&this.angewandt===this.runden().length&&this.dabeiZ(this.st).includes(myJid)&&!((this.leiter()||{}).da||[]).includes(myJid);},
  wirfZ(vx,vy){
    if(!this.kannZ())return;const v=[bzRund(vx),bzRund(vy)],n=this.angewandt;
    this.gespannt={vx:v[0],vy:v[1],kraft:Math.min(1,Math.hypot(vx,vy)/BJ_MAX_V)};this.meinZug={vx,vy};this.kbZeig=false;Klang.fein('gummi',{vol:.6,hoehe:1.5,pan:-.5});
    if(isHost)this.annehmenZ(myJid,v);else publishG({id:'bojen',gen:this.leiter().gen,uhr:1,zg:1,zw:{n,vx:v[0],vy:v[1]}});
    this.hudZ();
  },
  taktZ(){
    if(isHost)this.zugleichLeite();
    if(!this.flugZ&&!this.over){
      const R=this.runden();
      const bis=this.angewandt===0&&R.length>1?0:1;      // neu geladen: gleich auf den Stand; nur zurückgefallen: die letzte Runde noch zeigen
      while(R.length-this.angewandt>bis){this.rundeRechnen(this.st,R[this.angewandt++]);this.vornSetzen(this.st);}
      if(this.angewandt<R.length)this.rundeStart(R[this.angewandt]);
      else if(this.restZ()<=0&&this.kannZ()){const v=this.zieh&&this.ziehVektor();if(v){this.zieh=null;this.wirfZ(v.vx,v.vy);}}   // Zeit um: der gespannte Wurf fliegt
    }
    this.hudZ();
  },
  rundeStart(w){
    const st=this.st,kopie=JSON.parse(JSON.stringify(st)),erg=this.rundeRechnen(kopie,w),t=performance.now(),sp=bojeStartPos(0,st);
    this.zieh=null;this.gespannt=null;this.plus={};this.marken={};
    const fl=Object.keys(erg).map(j=>({wer:j,farbe:this.farbe(j),erg:erg[j],vx:erg[j].v[0],vy:erg[j].v[1],idx:0,spur:[]}));
    fl.sort((a,b)=>(a.wer===myJid)-(b.wer===myJid));                              // der eigene Ballon liegt obenauf
    this.flugZ={w,fl,ab:t,ende:fl.length?0:t};
    const k=Math.max(0,...fl.map(f=>Math.hypot(f.vx,f.vy)/BJ_MAX_V)),ich=fl.find(f=>f.wer===st.ids[st.turnIdx])||fl[0];
    if(!fl.length)return;
    this.band={t,k:Math.min(1,k),vx:ich.vx,vy:ich.vy,j:st.ids[st.turnIdx]};
    Klang.fein('schnalz',{vol:.4+.6*Math.min(1,k),hoehe:.85+.3*k,pan:this.pan(sp.x),sonst:()=>Klang.wurf()});
    if(fl.length>1)Klang.fein('schnalz',{ab:0,vol:.4,hoehe:1.25,start:.05,pan:this.pan(sp.x)});
    Saft.anstoss('bjSteg0',4.5);this.wellen.push({x:sp.x,y:BJ_WASSER+4,r:10,l:.7});
  },
  // Ein Ballon ist angekommen: nur Bild, Ton und Punkte in der Anzeige. Der Stand folgt, wenn alle unten sind.
  landungZ(f){
    f.fertig=true;const e=f.erg;
    if(e.treffer!=null&&this.st.hafen){const n=this.marken[e.treffer]=(this.marken[e.treffer]||0)+1;this.trefferBild(f,e,(n-1)*26,e.nochmal?'Schon dein Treffer':e.versenkt?'Versenkt!':'Treffer!');this.wackel[e.treffer]={t:performance.now(),k:1.6};
    }else if(e.treffer!=null){const n=this.marken[e.treffer]=(this.marken[e.treffer]||0)+1;this.plus[f.wer]=(this.plus[f.wer]||0)+(e.pkt||0);
      this.trefferBild(f,e,(n-1)*26);this.wackel[e.treffer]={t:performance.now(),k:1};
    }else this.danebenBild(f,e,false);
    this.gefuehl[f.wer]={art:e.treffer!=null?'froh':'oje',t:performance.now()};
    if(f.wer===myJid)this.bahnen[myJid]={pfad:e.pfad,farbe:f.farbe};
  },
  rundeEnde(){
    const F=this.flugZ,alt=this.st.bojen;this.flugZ=null;this.angewandt++;this.plus={};
    const k=Math.max(0,...F.fl.map(f=>Math.floor(f.idx))),stand=JSON.parse(JSON.stringify(alt)),hafen=this.st.hafen;
    if(!hafen)alt.forEach(b=>{if(this.marken[b.id])this.weg.push({x:b.x,y:b.baseY-8,r:b.r,gold:b.gold,l:1});});
    this.rundeRechnen(this.st,F.w);this.vornSetzen(this.st);
    if(hafen){const da=this.st.bojen.map(b=>b.id).concat(this.st.angelegt);stand.forEach(b=>{b.x+=(b.drift||0)*k;if(!da.includes(b.id))this.weg.push({x:b.x,y:b.baseY-8,r:b.r,boot:b,l:1});});this.hafenVor(stand);}this.neuT=performance.now();this.marken={};this.wackel={};
    if(this.st.win){this.over=true;const g=this.stGen;setTimeout(()=>{if(game===gBojen&&this.over&&this.stGen===g)this.schlussZ();},900);}
    this.hudZ();
  },
  schlussZ(){
    if(this.st.hafen){this.schlussH();return;}
    const st=this.st,w=st.win,im=st.imStechen?' im Stechen':'',stand=st.ids.slice().sort((a,b)=>st.pkt[b]-st.pkt[a]).map(j=>this.name(j)+': '+st.pkt[j]).join(', ');
    if(w==='D')showOverlay('🤝 Unentschieden!',stand+'. Auch das Stechen blieb gleich.');
    else showOverlay(w===myJid?'🏆 Du triffst am besten'+im+'!':'✨ '+this.name(w)+' trifft am besten'+im+'!',stand);
  },
  hudZ(){
    const st=this.st;if(!st)return;if(st.hafen){this.hudH();return;}
    const setz=(id,feld,v)=>{if(this.hud[id]!==v){this.hud[id]=v;$(id)[feld]=v;}},da=(this.leiter()||{}).da||[],dabei=this.dabeiZ(st),ruhe=this.flugZ||this.over;
    setz('bj-stand','innerHTML',st.ids.map(j=>{const wirft=dabei.includes(j),ok=da.includes(j)||j===myJid&&this.gespannt;
      return '<span class="lf-pill'+(j===myJid?' bj-dran':'')+(roster.some(x=>x[0]===j)?'':' bj-fort')+'"><span class="cd" style="background:'+this.farbe(j)+'"></span><span class="nmk">'+esc(j===myJid?'Du':this.name(j))+'</span> <b>'+(st.pkt[j]+((this.plus||{})[j]||0))+'</b>'+
        (!ruhe&&wirft&&ok?'<i class="bj-ok" aria-label="hat gezielt">✓</i>':'')+'</span>';}).join(''));
    const letzte=!st.stechen&&st.runde===st.maxRunden;
    setz('bj-runde','textContent',st.stechen?'Stechen':letzte?'Letzte Runde: zählt doppelt':'Runde '+st.runde+' von '+st.maxRunden);
    let info='';const rest=Math.max(0,Math.ceil(this.restZ()));
    if(this.over||this.flugZ)info='';
    else if(this.kannZ()){
      info=(st.stechen?'Stechen! Triff die Boje.':st.runde===1?'Alle zielen zugleich. Zieh zurück und lass los!':letzte?'Alles zählt doppelt!':'Such dir eine Boje aus!')+(rest<=10?' Noch '+rest+' s.':'');
      if(rest<=3&&rest>0&&rest!==this.tickS){this.tickS=rest;Klang.countdown(false);}
    }else{const f=dabei.filter(j=>!da.includes(j)&&j!==myJid&&roster.some(x=>x[0]===j)).map(j=>this.name(j));
      info=!dabei.includes(myJid)?(st.stechen?'Stechen: '+dabei.map(j=>this.name(j)).join(' gegen '):'Du schaust zu.'):f.length===1?'Gespannt! '+f[0]+' zielt noch …':'Gespannt! Gleich fliegen alle.';}
    setz('bj-info','textContent',info);
  },
  // ── Bild ──
  fliegenZ(ctx,st,dt){
    const F=this.flugZ;if(!F)return;let offen=0;
    for(const f of F.fl){if(f.fertig)continue;offen++;this.zeichneFlug(ctx,st,f,dt);if(f.idx>=f.erg.pfad.length-1)this.landungZ(f);}
    const t=performance.now();if(!offen&&!F.ende)F.ende=t;
    if(F.ende&&t-F.ende>1000)this.rundeEnde();
  },
  // Die anderen stehen kleiner auf der Kaimauer. Sie werfen von derselben Stelle wie ich, jeder sieht sich selbst vorn an der Schleuder.
  mannschaft(ctx,st,t){
    const da=(this.leiter()||{}).da||[],jetzt=performance.now(),vorn=st.ids[st.turnIdx],fz=this.flugZ&&this.flugZ.fl.find(f=>!f.fertig),
      auge=fz?fz.erg.pfad[Math.min(fz.erg.pfad.length-1,Math.floor(fz.idx))]:null,dabei=this.dabeiZ(st);
    st.ids.filter(j=>j!==vorn).slice(0,3).forEach((j,i)=>{
      const x=109+i*16,g=this.gefuehl[j],q=g?(jetzt-g.t)/(g.art==='froh'?700:1100):1,s=this.over&&st.win===j&&!SAFT_RUHIG,fort=!roster.some(r=>r[0]===j);
      ctx.save();ctx.globalAlpha=fort?.35:1;ctx.translate(x,266);ctx.scale(.62,.62);
      this.pinguin(ctx,0,0,1,this.farbe(j),{t:t+i*1.3,ruhig:SAFT_RUHIG,wind:Math.abs(st.wind)/2+.3,hupf:g&&g.art==='froh'&&q<1?q:s||this.over&&st.win==='H'&&!SAFT_RUHIG?(t*1.3+i*.2)%1||.001:0,pech:g&&g.art==='oje'&&q<1?q:0,auge:auge&&[(auge[0]-x)/.62,(auge[1]-266)/.62]});
      ctx.restore();
      if(!this.flugZ&&!this.over&&dabei.includes(j)){const ok=da.includes(j);ctx.fillStyle=ok?'#34d399':'rgba(10,16,32,.7)';ctx.beginPath();ctx.arc(x,233,6.5,0,7);ctx.fill();ctx.fillStyle=ok?'#06251a':'#e2e8f0';ctx.font='900 9px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(ok?'✓':'…',x,ok?233.5:231.5);}
    });
  },
  // ── Bot ──
  botZ(t){
    const m=botMerk,lg=this.logik,L=this.L;if(!lg||!L||!L.ids||lg.win||this.flugZ||this.angewandt<L.runden.length||this.wz.bot||!this.dabeiZ(lg).includes('bot'))return;
    const key=L.gen+'z'+L.runden.length;if(m.bjKey!==key){m.bjKey=key;m.bDenk=t+1200+Math.min(4500,botRnd(...botP().denkMs)*1.4);}
    if(t<m.bDenk)return;const P=BJ_BOT_PROFIL[soloStufe]||[.3,.6];
    this.annehmenZ('bot',this.botWurfZ(lg,'bot',{klug:botP().klug,bojeStreu:P[0],bojeWind:P[1]}));
  },
  botWurfZ(lg,j,profil){return (lg.hafen?bojeHBotWurf:bojeZBotWurf)(lg,j,soloStufe,profil);}
});
