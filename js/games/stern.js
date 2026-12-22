/* ═ stern.js · Teil 4 von 4 aus stern.js (Z109): {=Spielobjekt gStern und Bot
   Nur verschoben, nicht geändert; Reihenfolge in build.py JS_ORDER. */
const SF_TONLEITER=[523,587,659,784,880,1047,1175,1319,1568];   // C-Dur ohne Halbtöne
const SF_DUESEN=[[1,1,0],[2,-1,0],[4,0,1],[8,0,-1]];             // Bit der Richtung, Düse sitzt auf der Gegenseite
const gStern={
  ...SF_BILD,                                          // Zeichnen der Dinge: stern_bild.js
  ...SF_TAUSCHEN,                                      // Rollentausch zur Halbzeit: stern_tausch.js
  ...SF_WETTFLUG,                                      // zwei Schiffe um die Wette: stern_wettflug.js
  title:'🚀 Sternenflug',
  ohneEinen:true,buehne:'voll',                                       // v16.98: ganzer Schirm (js/fx/buehne.js), Kernfeld bleibt 320 × 320
  level:SF_WAHL,
  F:260,
  st:null,lv:null,lvI:0,myIn:0,btnIn:0,inputs:{},inZeit:{},vorbei:[],rufe:[],neig:0,kurs:0,serie:0,dispX:160,dispY:160,cam:null,
  stars:[],keys:{},raf:0,lastPub:0,lastFrame:0,flash:0,ended:false,
  gen:0,lauf:0,myRdy:false,flying:false,
  /* Solo-Freischaltung: wie im Gerüst (Level davor ≥ 1 ★), dazu Kapitelschwellen L.kapitelSterne
     (Summe aller Sterne) und der Endlosflug ab Kapitel 2 (Entwurf §2). */
  levelFrei(i,sterneVon){
    if(SF_WAHL[i]&&SF_WAHL[i].rennen)return true;
    const L=SF_LEVEL[i];if(!L)return false;
    if(L.endlos){const k2=SF_LEVEL.findIndex(x=>x.kapitel!==SF_LEVEL[0].kapitel);return k2<0||this.levelFrei(k2,sterneVon);}
    if(sterneVon(i)>=1)return true;                    // eigene Sterne halten ein Level offen (alte Geräte: L4 vor dem neuen L3)
    if(i>0&&sterneVon(i-1)<1)return false;
    // Kapitelschwelle: gilt für das ganze Kapitel (das erste Level trägt sie)
    let j=i;while(j>0&&SF_LEVEL[j-1].kapitel===L.kapitel)j--;
    const ks=SF_LEVEL[j].kapitelSterne;
    if(ks){let s=0;SF_LEVEL.forEach((_,m)=>{s+=sterneVon(m);});if(s<ks)return false;}
    return true;
  },
  roleOf(jid){
    const c=this.crew(jid),n=c.length;let i=c.indexOf(jid);
    if(this.ts&&i>=0){const s=this.wf?this.wf.schiffe[this.wf.tm.indexOf(c)]:this.st;i=sfTauschPlatz(i,n,s&&s.tn);}
    if(this.wf){if(i<0)return '';if(n===1)return 'XY';}
    if(n===1&&typeof soloAllein!=='undefined'&&soloAllein)return 'XY';   // v16.55: allein ohne Bot lenkt das Kind ↔ und ↕ (nicht, wenn im Raum der Partner geht)
    if(n<=2)return i===0?'X':'Y';
    if(n===3)return ['X','UP','DOWN'][i]||'UP';
    return ['LEFT','RIGHT','UP','DOWN'][i]||'UP';
  },
  roleLabel(r){
    const c=this.crew(myJid),partner=c.length===2?c.find(j=>j!==myJid):null;   // v16.26 (Liste B8)
    return {X:c.length===3?sfSym('stern')+'Kapitän: Du lenkst ↔ (links/rechts)':'Du lenkst ↔ (links/rechts)'+(partner?', '+esc(this.wfName(partner))+' lenkt ↕':''),
      Y:'Du lenkst ↕ (hoch/runter)','':this.wf?'Du schaust zu. Beim nächsten Rennen fliegst du mit':'Gleich wird ausgelost',XY:'Du fliegst allein und lenkst ↔ und ↕',LEFT:'Du bist ◀ — NUR links!',RIGHT:'Du bist ▶ — NUR rechts!',
      UP:'Du bist ▲ — NUR hoch!',DOWN:'Du bist ▼ — NUR runter!'}[r];
  },
  levelSetzen(i){                                      // Level i laden (Start oder Korrektur durch den Host)
    this.lvI=SF_WAHL[i]?i:SF_LEVEL.indexOf(SF_ENDLOS);this.lv=SF_WAHL[this.lvI];this.wf=null;if(this.ts)this.lv=sfTauschLevel(this.lv);
    this.st=sfNeu(this.lv,Math.random,playerCount());
    if(!isHost&&this.st.typ==='E')this.st.gates=[];      // Gäste bekommen die Zufallstore vom Host
    this.dispX=this.st.sx;this.dispY=this.st.sy;this.cam={x:this.st.sx,y:this.st.sy};
  },
  init(){
    this.wf=null;if(isHost)this.ts=this.tauschAn&&playerCount()>1&&(soloMode||!geraeteZuAlt(16101).length);else{const hg=players['0'];this.ts=!!(hg&&hg.id==='stern'&&hg.ts);}
    this.tnAlt=0;this.pauseWar=false;$('g-stern').classList.toggle('tausch',false);
    this.levelSetzen(levelWahl());
    if(this.gesperrt())return;
    if(this.lv.rennen){const hg=players['0'];if(isHost)this.wfAuslosen();else if(hg&&hg.wf&&hg.gen!==this.gen)this.wfSetzen(hg.wf);}
    if(isHost&&this.ts&&!this.tauschGeht())this.tauschSetzen(false);
    this.myIn=0;this.btnIn=0;this.inputs={};
    this.ended=false;this.flying=false;this.gen++;this.lauf++;this.zaehlt=false;this.anzahl=playerCount();this.paketT=0;this.myRdy=false;this.inZeit={};this.loslassen();
    this.flash=0;this.lastFrame=0;this.neig=0;this.neigV=0;this.nick=0;this.blickX=0;this.blickY=0;this.weg=0;this.eile=0;this.blase=0;this.blaseF='#8fc6ff';this.endeT=-1;this.sprungGetan=false;this.haeng={};this.flieger=[];this.spur=0;this.warnNr=-1;this.druckT='';this.gezuendet=false;this.kurs=0;this.serie=0;this.rufe=[];this.vorbei=[];this.nahTor=null;this.farben=null;
    this.fx=null;Saft.reset();                         // v16.2
    this.stars=[];
    for(let i=0;i<120;i++)this.stars.push({x:Math.random()*320-160,y:Math.random()*320-160,z:Math.random()*900+30});
    const role=this.roleOf(myJid);
    $('stern-role').innerHTML=this.auftrag()+this.roleLabel(role);   // v16.62: Symbol und esc() brauchen innerHTML
    $('stern-ready').style.display=this.lv.rennen&&!this.wf?'none':'block';
    this.buildCtl(role);this.laufKlasse(false);
    this.melden();this.tauschZeigen();
    this.score();
    if(this.raf)cancelAnimationFrame(this.raf);
    const loop=()=>{this.tick();this.raf=requestAnimationFrame(loop);};this.raf=requestAnimationFrame(loop);
  },
  melden(){const o={id:'stern',rdy:this.myRdy?this.gen:0,gen:this.gen};if(isHost&&this.wf)o.wf={sd:this.wf.sd,tm:this.wf.tm};if(isHost&&this.alt)o.alt=this.alt;if(isHost&&this.ts)o.ts=1;publishG(o);},
  /* Was dieses Level in diesem Raum nicht kann. Die Levelwahl sperrt ältere Geräte schon beim Tippen, aber „Nächstes Level“, „Noch mal“
     und ein Kind, das später kommt, gehen daran vorbei. Ein Schiff hat vier Plätze: Zu fünft bis acht geht es in den Wettflug. */
  gesperrt(){
    this.alt=null;if(!isHost||soloMode)return false;
    if(!this.lv.rennen&&playerCount()>4){toast('Ein Schiff hat vier Plätze. Ihr fliegt um die Wette.',6000);this.warten();setTimeout(()=>{if(game===gStern&&!this.lv.rennen)publishCtrl({c:'game',g:'stern',duell:null,lv:SF_LEVEL.length});},0);return true;}
    const alt=this.lv.ab?geraeteZuAlt(this.lv.ab):[];if(!alt.length)return false;
    this.alt=alt;this.gen++;this.warten();this.altZeigen(alt);return true;},
  warten(){this.ended=true;this.flying=false;this.myRdy=false;this.lauf++;if(this.raf)cancelAnimationFrame(this.raf);this.raf=0;$('stern-ready').style.display='none';$('stern-ctl').innerHTML='';$('stern-role').textContent='';this.tauschZeigen();this.melden();},
  altZeigen(alt){this.ended=true;showOverlay('🔄 Erst aktualisieren',alt.join(', ')+(alt.length>1?' haben':' hat')+' eine ältere Arena. Ladet sie dort neu, dann könnt ihr um die Wette fliegen.');},
  laufKlasse(an){const g=$('g-stern');if(g&&g.classList&&typeof g.classList.toggle==='function')g.classList.toggle('bn-lauf',an);},   // im Flug: Hinweis aus
  auftrag(){                                           // ein kurzer Satz, was zu tun ist (nur vor dem Start zu sehen)
    const L=this.lv||SF_ENDLOS,a=playerCount()===1,t=this.ts?(L.typ==='E'?'Nach je zehn Toren':'Zur Halbzeit')+' tauscht ihr die Plätze.<br>':'',satz=(e,m)=>'<b>'+(a?e:m)+'</b><br>'+t;
    if(L.rennen)return '<b>Wer zuerst im Ziel ist, gewinnt. Goldringe geben Schub.</b><br>'+t+(this.wf?this.wfAufstellung():'');
    if(L.typ!=='M')return satz('Flieg durch die Tore!','Fliegt durch die Tore!');
    const ware=L.kisten&&L.astros?'Kisten und Astronauten':L.kisten?'Kisten':L.astros?'Astronauten':'';
    if(!ware)return satz('Berühr den Kometen '+L.beruehr+'-mal!',L.kometen>1?'Berührt jeden Kometen '+L.beruehr+'-mal!':'Berührt den Kometen '+L.beruehr+'-mal!');
    return satz('Bring die '+ware+' zur grünen Station!','Bringt die '+ware+' zur grünen Station!');
  },
  // Finger und Tasten: was gedrückt ist, gehört diesem Gerät. Verliert die Seite den Blick, ist alles losgelassen.
  loslassen(){this.keys={};this.finger={};this.myIn=0;this.btnIn=0;this.btnXY={x:0,y:0};(this.knoepfe||[]).forEach(k=>k.b.classList&&k.b.classList.remove('an'));},
  buildCtl(role){                          // Halte-Buttons passend zur Rolle
    const el=$('stern-ctl');el.innerHTML='';if(el.dataset)el.dataset.rolle=role;
    this.rolle=role;this.knoepfe=[];this.finger={};this.fingerNr=0;this.btnIn=0;this.btnXY={x:0,y:0};
    if(!this.horcht&&el.addEventListener){this.horcht=true;
      [['pointerdown','drueck'],['pointermove','zieh'],['pointerup','weg'],['pointercancel','weg']].forEach(([t,a])=>el.addEventListener(t,e=>this.zeiger(e,a)));}
    const g=$('g-stern');if(g&&g.classList&&typeof g.classList.toggle==='function')g.classList.toggle('xy',role==='XY');   // C10: Lage quer in g_stern.css
    // v16.62: „Bereit“ im Markup aus shell.html (symbole ließ g-stern aus) mit Werft-Haken statt ✓
    const rd=$('stern-ready');if(rd&&typeof Sym!=='undefined'&&Sym.dom()&&/✓/.test(rd.textContent||''))Sym.setze(rd,'haken','Bereit');
    if(role==='XY'){this.buildCtlXY(el);return;}
    const defs={X:[['◀',-1],['▶',1]],Y:[['▲',-1],['▼',1]],
      '':[],LEFT:[['◀ HALTEN',1]],RIGHT:[['▶ HALTEN',1]],UP:[['▲ HALTEN',1]],DOWN:[['▼ HALTEN',1]]}[role];
    defs.forEach(([lbl,val])=>this.knopf(el,lbl,'e',val));
  },
  // v16.55 allein: links ◀ ▶ für den linken Daumen, rechts ▲ ▼ für den rechten; jede Gruppe hat ihre Achse, so geht schräg mit zwei Daumen
  buildCtlXY(el){
    const gruppe=s=>{const d=document.createElement('div');d.className='stxy stxy-'+s;el.appendChild(d);return d;};
    const links=gruppe('l'),rechts=gruppe('r');
    [['◀','x',-1],['▶','x',1],['▲','y',-1],['▼','y',1]].forEach(([lbl,a,val],k)=>this.knopf(k<2?links:rechts,lbl,a,val));
  },
  knopf(el,lbl,a,v){
    const b=document.createElement('button');
    b.className='btn btn-ghost';sfPfeil(b,lbl);
    b.style.cssText='width:110px;padding:20px 0;font-size:22px;touch-action:none';b.style.borderColor=colorOf(myJid);
    this.knoepfe.push({b,a,v});el.appendChild(b);
  },
  /* Ein Daumen darf von Knopf zu Knopf gleiten und bis 28 px daneben liegen. Gezählt wird je Finger; der zuletzt
     bewegte bestimmt die Achse. (Bis v16.98 blieb ein weggerutschter Finger stumm, und ein zweiter löschte den ersten.) */
  zeiger(e,art){
    const id=e.pointerId==null?0:e.pointerId;
    if(art==='weg'){if(!this.finger[id])return;delete this.finger[id];}
    else{
      if(art==='zieh'&&!(id in this.finger))return;
      let best=null,bd=28;
      for(const k of this.knoepfe){const r=k.b.getBoundingClientRect(),d=Math.hypot(Math.max(r.left-e.clientX,0,e.clientX-r.right),Math.max(r.top-e.clientY,0,e.clientY-r.bottom));if(d<bd){bd=d;best=k;}}
      if(art==='zieh'&&this.finger[id].k===best)return;
      if(art==='drueck'&&e.target&&e.target.setPointerCapture)try{e.target.setPointerCapture(id);}catch(x){}
      this.finger[id]={k:best,n:++this.fingerNr};
    }
    if(e.preventDefault)e.preventDefault();
    const aus={},an=new Set();
    for(const i in this.finger){const f=this.finger[i];if(!f.k)continue;an.add(f.k);const o=aus[f.k.a];if(!o||f.n>o.n)aus[f.k.a]={n:f.n,v:f.k.v};}
    this.btnIn=aus.e?aus.e.v:0;this.btnXY={x:aus.x?aus.x.v:0,y:aus.y?aus.y.v:0};
    for(const k of this.knoepfe)k.b.classList.toggle('an',an.has(k));
  },
  ready(){
    if(this.myRdy)return;this.myRdy=true;
    $('stern-ready').style.display='none';this.tauschZeigen();
    $('stern-role').innerHTML=this.roleLabel(this.roleOf(myJid))+'. Warte auf die anderen …';
    this.melden();
    this.checkReady();
  },
  rdyOf(jid){
    if(jid===myJid)return this.myRdy;
    const g=players[jid];return !!(g&&g.id==='stern'&&g.rdy===this.gen);
  },
  allRdy(){return roster.every(([jid])=>this.rdyOf(jid));},
  checkReady(){
    if(!isHost||this.flying||this.ended)return;
    if(this.allRdy()){
      rtSend({t:'sgo'});
      this.launch();
    }
  },
  launch(){
    if(this.flying)return;
    $('stern-role').innerHTML=this.roleLabel(this.roleOf(myJid));
    const lauf=this.lauf;this.zaehlt=true;runCountdown(()=>{if(game===gStern&&!this.ended&&lauf===this.lauf){this.flying=true;this.laufKlasse(true);}});
  },
  onSnap(){
    // v10.6: gen HOST-autoritativ (wie Schach/Imposter v10.5) — lokaler Zähler
    // driftet nach Raum-Wechsel, das eigene „Bereit" trug sonst die falsche gen.
    if(!isHost){
      const hg=players['0'];
      if(hg&&hg.id==='stern'&&hg.alt&&!this.ended){this.altZeigen(hg.alt);return;}
      if(hg&&hg.id==='stern'&&this.lv&&!this.ended&&!!hg.ts!==this.ts&&hg.gen===this.gen)this.tauschSetzen(hg.ts);
      if(hg&&hg.id==='stern'&&typeof hg.gen==='number'&&hg.gen!==this.gen){
        // Neue Runde mitten im Flug: Der Gastgeber hat nach einem Austritt die Rollen neu verteilt. Alles neu, sonst fliegt
        // dieses Gerät mit alten Knöpfen allein weiter, und keiner kann mehr „Bereit“ drücken (gemessen an v16.98).
        if(!this.ended&&(this.flying||this.zaehlt||this.rolle!==this.roleOf(myJid)))this.init();
        this.gen=hg.gen;this.tauschSetzen(hg.ts);
        if(!this.flying&&!this.myRdy)$('stern-ready').style.display='block';
        this.melden();
      }
      if(hg&&hg.id==='stern'&&hg.wf&&this.lv&&this.lv.rennen&&!this.ended&&(!this.wf||this.wf.sd!==hg.wf.sd)){this.wfSetzen(hg.wf);this.rolle='?';if(!this.flying&&!this.myRdy)$('stern-ready').style.display='block';}   // die Auslosung ist da
    }
    this.farben=null;
    if(!this.flying&&!this.ended&&this.rolle&&this.rolle!==this.roleOf(myJid)){   // Namensliste kam erst nach der neuen Runde
      this.buildCtl(this.roleOf(myJid));$('stern-role').innerHTML=this.auftrag()+this.roleLabel(this.rolle);}
    this.checkReady();
  },
  // Host: Richtungskräfte aller Spieler summieren (Rollen-Vorzeichen)
  force(){
    return sfKraft(this.eingaben());
  },
  eingaben(){if(this.wf)return this.wfEingaben(this.wf.ich,performance.now());return roster.map(([jid])=>[this.roleOf(jid),jid===myJid?this.myIn:(this.inputs[jid]||0)]);},
  // Ein Gast meldet seinen Druck rund 25-mal je Sekunde. Bleibt er still (Seite im Hintergrund, Netz weg), gilt sein Knopf nach 0,6 s als losgelassen.
  stille(t){for(const j in this.inputs)if(j!=='bot'&&this.inputs[j]&&t-(this.inZeit[j]||0)>600)this.inputs[j]=0;},
  tick(){
    const t=performance.now();
    const dt=this.dt=this.lastFrame?Math.min(3,(t-this.lastFrame)/16.67):1;this.lastFrame=t;
    if(isHost&&!this.ended&&!(this.wf&&this.flying)&&this.anzahl&&this.anzahl!==playerCount()){this.neuVerteilen();return;}   // ein Kind kam dazu
    const s=this.st,L=this.lv||SF_ENDLOS;
    this.tauschTakt(s);
    // Tastatur → mein Druck (rollenabhängig)
    const k=this.keys,role=this.roleOf(myJid);
    let kin=0;
    if(role==='X')kin=(k.ArrowLeft||k.a)?-1:(k.ArrowRight||k.d)?1:0;
    else if(role==='Y')kin=(k.ArrowUp||k.w)?-1:(k.ArrowDown||k.s)?1:0;
    else if(role==='LEFT')kin=(k.ArrowLeft||k.a)?1:0;
    else if(role==='RIGHT')kin=(k.ArrowRight||k.d)?1:0;
    else if(role==='UP')kin=(k.ArrowUp||k.w)?1:0;
    else if(role==='DOWN')kin=(k.ArrowDown||k.s)?1:0;
    this.myIn=kin!==0?kin:this.btnIn;      // Tastatur hat Vorrang, sonst Halte-Button
    if(role==='XY'){                       // v16.55 allein: beide Achsen, je Achse Tastatur vor Knopf; still = 0
      const bx=this.btnXY||{x:0,y:0};
      const x=(k.ArrowLeft||k.a)?-1:(k.ArrowRight||k.d)?1:bx.x,y=(k.ArrowUp||k.w)?-1:(k.ArrowDown||k.s)?1:bx.y;
      this.myIn=(x||y)?{x,y}:0;}
    this.fluggefuehl(s);
    const tempo=s.typ==='P'?L.tempo:(s.spd||2.2);
    this.weg+=tempo*(this.flying?3:0.6)*dt;this.eile=this.eile>0.02?this.eile*Math.pow(0.94,dt):0;
    for(const st of this.stars){st.z-=tempo*(this.flying?2.4+(SAFT_RUHIG?0:3*this.eile):0.5)*dt;
      if(st.z<18){st.x=Math.random()*320-160;st.y=Math.random()*320-160;st.z=900;}}
    if(this.wf)this.wfBild(dt);
    if(isHost&&this.flying&&!this.ended&&this.wf)this.wfTakt(t,dt);
    else if(isHost&&this.flying&&!this.ended){
      this.stille(t);const ein=this.eingaben();s.dr=sfDruck(ein);
      const ev=sfSchrittT(s,L,sfKraft(ein),dt,Math.random);
      this.dispX=s.sx;this.dispY=s.sy;
      const uhr=Math.floor(s.f/30);                      // Mission: Uhr zweimal je Sekunde, auch bei großem dt
      if(ev.length||(s.typ==='M'&&uhr!==this.uhr)){this.uhr=uhr;this.score();}
      if(s.ende)this.finish();
    }else if(!isHost){
      if(this.flying&&!this.ended&&t-this.paketT<300)(this.wf?this.wf.schiffe:[s]).forEach(x=>sfWeiter(x,L,dt));   // Bahn fließt zwischen den Schnappschüssen weiter; schweigt der Gastgeber, steht sie
      // v14.1 F3 (Plan Teil C): die EIGENE Kraft sofort lokal spüren — das Schiff
      // reagiert unter dem Finger, der Host-Zustand versöhnt weiter weich.
      if(this.flying&&this.myIn&&!sfPause(s)){
        const f=sfKraft([[this.roleOf(myJid),this.myIn]]),M=s.typ==='M',v=(M?SF_V_RAUM:SF_V_ROEHRE)*dt;
        const W=M?sfKarte(L).W-20:308,H=M?sfKarte(L).H-20:308,lo=M?20:12;
        this.dispX=Math.max(lo,Math.min(W,this.dispX+f.dx*v));
        this.dispY=Math.max(lo,Math.min(H,this.dispY+f.dy*v));
      }
      this.dispX+=(s.sx-this.dispX)*0.3;
      this.dispY+=(s.sy-this.dispY)*0.3;
    }
    const iv=isHost?33:40;
    if(t-this.lastPub>=iv){
      this.lastPub=Math.max(this.lastPub+iv,t-iv);    // v16.44 T1: Soll-Raster statt '>33' (24,8/s)
      if(isHost&&this.flying&&this.wf){if(!this.ended)rtSendSchnell(this.wfPaket());}
      else if(isHost&&this.flying){const o=sfSnap(s,this.lvI);o.gn=this.gen;rtSendSchnell({t:'ss',s:o});}
      else if(!isHost&&this.flying)rtSendSchnell({t:'si',v:this.myIn});
    }
    this.draw();
  },
  // Zündung beim Start und Fauchen der Steuerdüse: nur der eigene Druck auf dem eigenen Gerät klingt
  fluggefuehl(s){
    if(this.flying&&!this.gezuendet){this.gezuendet=true;if(!(s.f>60)){this.eile=2.4;Saft.anstoss('schiff',-0.3);Klang.fein('start',{vol:0.8,sonst:()=>{}});}}
    const m=this.myIn,d=m?(m.x!==undefined?m.x+','+m.y:String(m)):'';
    if(d!==this.druckT){this.druckT=d;if(d&&this.flying&&!this.ended){const r=this.rolle,x=m.x!==undefined?m.x:r==='X'?m:r==='LEFT'?-1:r==='RIGHT'?1:0;
      Klang.fein('duese',{vol:0.42,streu:0.08,ab:110,pan:-0.5*x,sonst:()=>{}});}}
  },
  onRt(from,d){
    if(d.t==='si'&&isHost){this.inZeit[from]=performance.now();const eng=v=>Math.max(-1,Math.min(1,+v||0)),v=d.v;this.inputs[from]=v&&typeof v==='object'?{x:eng(v.x),y:eng(v.y)}:eng(v);return;}
    if((d.t==='wf'||d.t==='we')&&!isHost){this.wfEmpfang(d);return;}
    if(d.t==='sgo'&&!isHost){this.launch();return;}
    if(d.t==='ss'&&!isHost){
      // Der Host bestimmt das Level: weicht meins ab (verpasster Start, Austritt), folge ich ihm.
      if(typeof d.s.lv==='number'&&d.s.lv!==this.lvI){this.levelSetzen(d.s.lv);this.fx=null;clog('stern: Level vom Host übernommen',d.s.lv);}
      const s=this.st,hg=players['0'];
      if(!this.flying&&d.s.gn!=null&&hg&&hg.id==='stern'&&d.s.gn!==hg.gen)return;   // verspätetes Paket der vorigen Runde
      if(!this.flying){this.flying=true;this.laufKlasse(true);}      // Sicherheitsnetz, falls sgo verpasst wurde
      if(!this.paketT)this.fx=null;                    // erstes Paket: Stand übernehmen, nichts Altes feiern
      this.paketT=performance.now();sfUebernehmen(s,d.s);
      this.score();
      return;
    }
    if(d.t==='sw'&&!isHost){
      if(typeof d.lv==='number'&&d.lv!==this.lvI)this.levelSetzen(d.lv);
      if(d.s)sfAnwenden(this.st,d.s);
      this.st.ende=d.ende||2;this.finish(d.sterne);
    }
  },
  score(){
    const s=this.st,L=this.lv||SF_ENDLOS;if(!s)return;if(this.wf){this.wfKopf();return;}
    let txt;
    if(s.typ==='P')txt='Tor '+s.ti+'/'+L.tore+'   '+sfSym('ring')+s.ringe;
    else if(s.typ==='M'){const K=sfKarte(L),teil=[];
      const n=a=>K.items.filter(it=>it.art===a).length,g=a=>K.items.filter((it,i)=>it.art===a&&s.iz[i]===2).length;
      if(n('kiste'))teil.push(sfSym('kiste')+g('kiste')+'/'+n('kiste'));
      if(n('astro'))teil.push(sfSym('astronaut')+g('astro')+'/'+n('astro'));
      if(K.kom.length){let a=0,b=0;K.kom.forEach((c,i)=>{a+=Math.min(c.n,s.kt[i]);b+=c.n;});teil.push(sfSym('komet')+a+'/'+b);}
      txt=teil.join('   ')+'   '+sfSym('uhr')+sfZeit(s.f);}
    else txt='Tor '+s.tore;
    $('stern-tore').innerHTML=txt;   // v16.62: Symbole (Text ohne Namen, nur Zahlen)
    const voll=Math.max(0,s.shields),leer=Math.max(0,(s.smax||L.schilde||0)-voll);
    $('stern-sh').innerHTML='<span class="sfvoll">'+sfSym('schild').repeat(voll)+'</span><span class="sfleer">'+sfSym('schild').repeat(leer)+'</span>';
  },
  finish(sterneHost){
    if(this.ended)return;this.ended=true;
    const s=this.st,L=this.lv||SF_ENDLOS;
    const sterne=typeof sterneHost==='number'?sterneHost:sfSterne(s,L);
    if(isHost)rtSend({t:'sw',lv:this.lvI,ende:s.ende,sterne,s:sfSnap(s,this.lvI),n:s.tore});
    if(L.typ==='E'&&L.rekord&&typeof kampagneRekord==='function')kampagneRekord(L.rekord,s.tore);   // Bestmarke (nur Solo, Vertrag)
    let titel,unter;
    const treffer=n=>n===0?'kein Treffer':n===1?'1 Treffer':n+' Treffer';
    const allein=playerCount()===1;                    // v16.55: allein „du“ statt „ihr“
    if(L.typ==='E'){titel='🛰 '+s.tore+(s.tore===1?' Tor!':' Tore!');unter='Schilde aufgebraucht — '+(allein?'beim nächsten Flug packst du mehr!':'zusammen packt ihr mehr!');}
    else if(s.ende===1&&L.typ==='P'){titel='🎉 Geschafft! Ziel erreicht';
      unter=s.ringe+' von '+L.ringe+' Ringen, '+treffer(s.treffer);}
    else if(s.ende===1){titel='🎉 Geschafft! Auftrag erfüllt';
      unter='Zeit '+sfZeit(s.f)+', '+treffer(s.treffer)+'. Für ★★ bis '+sfZeit(L.T2*60)+', für ★★★ bis '+sfZeit(L.T3*60)+' und höchstens 1 Treffer.';}
    else{titel='💫 Fast!';unter='Die Schilde sind leer'+(L.typ==='P'?' bei Tor '+s.ti+' von '+L.tore:'')+(allein?' — probier es gleich noch mal!':' — zusammen schafft ihr das!');}
    const lauf=this.lauf;setTimeout(()=>{if(game!==gStern||lauf!==this.lauf)return;
      kampagneErgebnis(sterne);
      showOverlay(titel,unter);},500);
  },
  /* ── Zeichnen ── */
  draw(){
    const cv=$('stern-cv'),ctx=cv.getContext('2d'),V=this.V=buehneMass(cv,320,320),dt=this.dt||1;
    const s=this.st||{typ:'E',gates:[],tore:0,shields:0},L=this.lv||SF_ENDLOS;
    buehneAn(ctx,V);this.himmel(ctx,s.typ==='M'?'raum':'roehre');   // wischen, bevor der Ruck das Bild verschiebt
    this.rueckmeldung(s,L);
    ctx.save();Saft.ruckAnwenden(ctx);
    if(this.endeT>=0)this.endeT+=dt;
    if(s.typ==='M')this.drawRaum(ctx,s,L);else this.drawRoehre(ctx,s,L);
    ctx.restore();this.rufeZeichnen(ctx);this.tauschBild(ctx,s);
    if(this.flash>0.05){ctx.fillStyle='rgba(255,138,95,'+(this.flash*0.26).toFixed(3)+')';
      ctx.fillRect(V.x0,V.y0,V.x1-V.x0,V.y1-V.y0);this.flash*=Math.pow(0.86,dt);}
  },
  /* Rückmeldung: Bild, Ton und Stoß eines Ereignisses kommen im selben Bild. Alles folgt aus Zählern im Zustand (sie steigen), darum
     läuft es bei Gastgeber und Gast gleich und genau einmal, auch wenn ein Paket doppelt kommt. Wer erst mitten im Flug dazukommt,
     beginnt mit dem Stand des ersten Pakets (onRt setzt fx zurück) und sieht nichts Altes. */
  rueckmeldung(s,L){
    const hl=s.hl?s.hl.length:0,kt=s.kt?s.kt.reduce((a,b)=>a+b,0):0,jetzt={tore:s.tore,sh:s.shields,rg:s.ringe||0,gl:s.geliefert||0,hl,kb:s.kb||0,kt,neu:s.neu||0,cp:s.cp||0,ti:s.ti||0,ri:s.ri||0,ai:s.ai||0,ki:s.ki||0,ende:s.ende||0};
    const fx=this.fx;this.fx=jetzt;if(!fx)return;
    const M=s.typ==='M',[x,y]=M?this.ort(this.dispX,this.dispY):[this.dispX,this.dispY],pan=Math.max(-0.7,Math.min(0.7,(x-160)/220));
    const neustart=jetzt.neu>fx.neu,verlust=s.shields<fx.sh&&!neustart,P=s.typ==='P'&&!neustart,S=P?sfStrecke(L):null,neu=(a,l)=>P&&jetzt[a]>fx[a]?S[l].slice(Math.max(fx[a],jetzt[a]-3),jetzt[a]).map((o,i)=>[o,Math.max(fx[a],jetzt[a]-3)+i]):[];
    // Was das Schiff eben passiert hat, rauscht am Rand vorbei
    const tor=s.tore>fx.tore,daneben=!neustart&&(P?s.ti-fx.ti>s.tore-fx.tore:s.typ==='E'&&s.shields<fx.sh),nt=this.nahTor;
    if((tor||daneben)&&nt&&!M){this.vorbei.push({a:'tor',g:{x:nt.x,y:nt.y,w:nt.w,h:nt.h},z:SF_TOR_Z,ok:tor});this.nahTor=null;}
    for(const [o,i] of neu('ri','ringe')){const ok=!!(s.rb>>i&1);if(!ok)this.vorbei.push({a:'ring',g:o,z:SF_TOR_Z});}
    for(const [o,i] of neu('ki','kap'))if(!(s.kb>>i&1))this.vorbei.push({a:'kapsel',g:o,z:SF_TOR_Z});
    for(const [o,i] of neu('ai','ast')){
      const g=sfAstPos(o,L,o.s),luft=Math.hypot(x-g.x,y-g.y)-g.r-SF_SCHIFF_R*0.8,seite=Math.max(-0.8,Math.min(0.8,(g.x-x)/70));
      if(verlust&&luft<8)Saft.splitter(g.x+(x-g.x)*0.6,g.y+(y-g.y)*0.6,['#cdbfae','#85766a','#4d4239'],18,{tempo:4.5,g:0,gross:10,leben:34});   // zerplatzt
      else this.vorbei.push({a:'ast',g,z:SF_TOR_Z,f:o.form,i});
      if(!verlust&&luft<46){Klang.fein('vorbei',{vol:0.75-luft/90,hoehe:1.15-o.r/90,pan:seite,sonst:()=>{}});
        if(luft<16){this.ruf('Knapp!','#bfe0ff');Saft.stoss(seite>0?-5:5,0);Saft.anstoss('schiff',0.16);}}
    }
    if(verlust||neustart||daneben)this.serie=0;
    if(tor){
      this.serie+=s.tore-fx.tore;this.eile=Math.max(this.eile,0.8);Saft.anstoss('schiff',-0.2);BotFig.punkt(myJid);
      if(nt)for(const [a,b] of [[0,0],[0.5,0],[1,0],[1,0.5],[1,1],[0.5,1],[0,1],[0,0.5]])Saft.funken(nt.x+nt.w*a,nt.y+nt.h*b,b===0.5||a===0.5?'#ffffff':'#7be0a8',2,2.2,24);
      const h=SF_TONLEITER[Math.min(this.serie,SF_TONLEITER.length)-1];   // jede Serie klettert die Leiter hoch
      Klang.fein('tor',{vol:0.62,hoehe:h/784,streu:0,pan,sonst:()=>Klang.marimba(h,0.3,0.16)});Klang.fein('vorbei',{vol:0.26,hoehe:1.35,pan,sonst:()=>{}});
      if(this.serie%5===0){this.ruf(this.serie+' in Folge!','#ffd166');this.eile=2;Saft.ring(x,y,'#ffd166',70,24,5);}
    }
    if(verlust){
      this.flash=1;this.blase=1;Saft.schuettel(5);Saft.anstoss('schiff',0.34);
      const wx=M?-(this.kx||0):nt?Math.sign(nt.x+nt.w/2-x):0,wy=M?-(this.ky||0):nt?Math.sign(nt.y+nt.h/2-y):0;Saft.stoss(wx*8,wy*8);
      Saft.splitter(x,y,['#a9c4ee','#5aa7ff','#ff8a5f'],10,{tempo:4,g:0,leben:30});Saft.funken(x,y,'#ff8a5f',14,3.4,28);
      Klang.fein('treffer',{vol:0.95,streu:0.06,pan,sonst:()=>Klang.crash()});this.ruf(this.wf?'Gebremst!':'−1 Schild','#ff8a5f');this.zucken('stern-sh','nein');
    }
    if(jetzt.rg>fx.rg){if(this.wf){this.eile=2.4;this.ruf('Schub!','#ffd166');}Saft.funken(x,y,'#fff1a8',10,2.4,22);Saft.ring(x,y,'#ffd166',34,18,5);Saft.anstoss('schiff',0.16);this.zucken('stern-tore','puls');Klang.fein('ring',{vol:0.6,streu:0,pan,sonst:()=>Klang.punkt()});}
    // Töne der Medienwerkstatt (assets/klang/kapsel|astronaut|komet|halbzeit.mp3), Ersatzton bleibt Rückfall
    if(jetzt.kb>fx.kb){this.blase=1;this.blaseF='#7be0a8';Saft.funken(x,y,'#7be0a8',16,2.4,26);Saft.ring(x,y,'#7be0a8',46,24,5);Klang.probe('kapsel')||Klang.punkt();this.ruf('+1 Schild','#7be0a8');this.zucken('stern-sh','plopp');}
    if(M&&hl>fx.hl){const it=sfKarte(L).items[s.hl[s.hl.length-1]];Saft.funken(x,y,'#e9b872',10,2,22);Saft.ring(x,y,'#ffd166',34,18,4);Saft.anstoss('schiff',0.2);
      if(!(it&&it.art==='astro'&&Klang.probe('astronaut')))Klang.fein('haken',{vol:0.8,pan,sonst:()=>Klang.zug()});}
    if(jetzt.gl>fx.gl){const o=sfKarte(L).station,[a,b]=this.ort(o.x,o.y);Saft.ring(a,b,'#7be0a8',74,30,7);Saft.funken(a,b,'#7be0a8',18,3,30);this.zucken('stern-tore','puls');
      Klang.fein('lieferung',{vol:0.8,streu:0,pan,sonst:()=>Klang.richtig()});BotFig.punkt(myJid);}
    if(kt>fx.kt){Saft.funken(x,y,'#9fe8ff',16,3.4,28);Saft.ring(x,y,'#d6f6ff',60,24,6);Saft.splitter(x,y,['#ffffff','#bdf0ff','#7fc4e8'],14,{tempo:4.5,g:0,gross:6,leben:36});Saft.anstoss('schiff',0.24);this.zucken('stern-tore','puls');
      Klang.probe('komet')||Klang.richtig();BotFig.punkt(myJid);}
    if(jetzt.cp>fx.cp&&!this.pauseWar){this.ruf('Halbzeit!','#ffb347');Saft.funken(x,y,'#ffb347',20,2.6,28);Saft.ring(x,y,'#ffb347',90,30,6);Klang.probe('halbzeit');}
    if(neustart){toast('🔁 Zurück zum Halbzeit-Tor — Schilde wieder voll!');Klang.fein('start',{vol:0.8,sonst:()=>Klang.zug()});this.dispX=s.sx;this.dispY=s.sy;this.vorbei=[];this.blase=1;this.blaseF='#7be0a8';this.eile=2;}
    if(jetzt.ende&&!fx.ende){                           // Schluss: der Sprung ins Ziel oder der Antrieb, der ausläuft
      this.endeT=0;
      if(jetzt.ende===1){Klang.fein('sprung',{vol:0.9,streu:0,sonst:()=>{}});Saft.ring(x,y,'#d6ffe8',60,24,6);if(!M)this.vorbei.push({a:'ziel',z:20,ok:true});}
      else{Klang.fein('aus',{vol:0.8,streu:0,start:0.14,sonst:()=>{}});Saft.staub(x,y,'#5b6478',4,{r:4,leben:44,breit:22});}
    }
  },
  zucken(id,art){if(typeof Regung!=='undefined')Regung.los($(id),art);},
  ort(x,y){const c=this.cam||{x,y},k=320/SF_SICHT;return [160+(x-c.x)*k,160+(y-c.y)*k];},   // Mission: Welt → Feld
  ruf(t,f){this.rufe=[{t,f,q:0}];},                    // kurzes Wort über dem Feld, das neueste ersetzt das alte
  rufeZeichnen(ctx){
    const r=this.rufe&&this.rufe[0];if(!r)return;r.q+=(this.dt||1)/70;if(r.q>=1){this.rufe=[];return;}
    const k=SAFT_RUHIG?1:Math.max(0.01,Ease.feder(Math.min(1,r.q*6)));
    ctx.save();ctx.globalAlpha=Math.min(1,(1-r.q)*2.5);ctx.textAlign='center';ctx.lineJoin='round';ctx.translate(160,58-r.q*12);ctx.scale(k,k);
    ctx.font='900 24px system-ui';ctx.strokeStyle='rgba(5,7,15,.85)';ctx.lineWidth=5;ctx.strokeText(r.t,0,0);ctx.fillStyle=r.f;ctx.fillText(r.t,0,0);ctx.restore();
  },
  // Himmel als CSS-Hintergrund der Leinwand (g_stern.css): kostet je Bild nur das Wischen. Ein Verlauf oder Bild über den
  // ganzen Schirm kostete im WebKit 10 bis 17 ms je Bild.
  himmel(ctx,art){
    if(this.himmelArt!==art){this.himmelArt=art;const c=$('stern-cv');if(c.dataset)c.dataset.himmel=art;}
    const V=this.V;ctx.clearRect(V.x0-20,V.y0-20,V.x1-V.x0+40,V.y1-V.y0+40);
  },
  drawRoehre(ctx,s,L){
    const V=this.V,dt=this.dt||1,F=this.F,fx=Math.max(160-V.x0,V.x1-160)/160,fy=Math.max(160-V.y0,V.y1-160)/160;   // Sterne bis an den Schirmrand
    const wx=(this.dispX-160)*0.16,wy=(this.dispY-160)*0.16,zu=1-Math.pow(0.9,dt);this.blickX+=(wx-this.blickX)*zu;this.blickY+=(wy-this.blickY)*zu;
    const X=(p,sc)=>this.punkt(p,sc,0),Y=(p,sc)=>this.punkt(p,sc,1),bx=this.blickX,by=this.blickY,t=performance.now()/1000;
    ctx.save();if(!SAFT_RUHIG){ctx.translate(160,160);ctx.rotate(-this.neig*0.07);ctx.translate(-160,-160);}   // das Bild legt sich leicht mit in die Kurve
    const weit=s.typ==='P'?Math.min(1,s.s/sfStrecke(L).ziel):Math.min(1,s.tore/30),pr=11+27*weit;
    this.planet(ctx,L,160+bx+30+34*weit,160+by-24-26*weit,pr,0.9);   // Reiseziel: der Planet wächst mit dem Weg
    const tempo=Math.min(1,(((s.typ==='P'?L.tempo:s.spd)||2.2)-2)/6),lang=18+40*tempo+(SAFT_RUHIG?0:90*this.eile);
    ctx.lineCap='round';
    for(let k=0;k<2;k++){                               // Sterne: ferne blass und bläulich, nahe hell; bei Eile werden sie zu Strichen
      ctx.strokeStyle=k?'#ffffff':'#9db4e6';
      for(let i=k;i<this.stars.length;i+=2){const st=this.stars[i],sc=F/(F+st.z),sc2=F/(F+st.z+lang);
        const x=160+bx*(1-sc)+st.x*fx*sc*2,y=160+by*(1-sc)+st.y*fy*sc*2;
        if(Math.abs(x-160-bx-30-34*weit)<pr&&Math.abs(y-160-by+24+26*weit)<pr&&sc<0.6)continue;
        ctx.globalAlpha=Math.min(1,sc*1.6);ctx.lineWidth=Math.max(1,2*sc);
        ctx.beginPath();ctx.moveTo(160+bx*(1-sc2)+st.x*fx*sc2*2,160+by*(1-sc2)+st.y*fy*sc2*2);ctx.lineTo(x,y);ctx.stroke();}}
    ctx.globalAlpha=1;this.roehre(ctx);
    // Was liegt vor dem Schiff? P: aus der Strecke (alle Geräte gleich), E: Tore vom Host
    const dinge=[];
    if(s.typ==='P'){
      const S=sfStrecke(L);
      for(let i=s.ti;i<S.tore.length&&i<s.ti+4;i++)dinge.push({a:'tor',g:sfTorPos(S.tore[i],L,s.s),z:S.tore[i].s-s.s,hz:i===S.hz});
      for(let i=s.ri;i<S.ringe.length&&i<s.ri+3;i++)if(!(s.rb>>i&1))dinge.push({a:'ring',g:S.ringe[i],z:S.ringe[i].s-s.s});
      for(let i=s.ki;i<S.kap.length&&i<s.ki+2;i++)dinge.push({a:'kapsel',g:S.kap[i],z:S.kap[i].s-s.s});
      for(let i=s.ai;i<S.ast.length&&i<s.ai+6;i++)dinge.push({a:'ast',g:sfAstPos(S.ast[i],L,s.s),f:S.ast[i].form,o:S.ast[i],z:S.ast[i].s-s.s,i});
      S.loch.forEach(o=>{if(o.s-s.s>-S.breit)dinge.push({a:'loch',g:o,z:Math.max(1,o.s-s.s)});});
      const zz=S.ziel-s.s;if(zz<1200&&!s.ende)dinge.push({a:'ziel',z:zz});
    }else for(const g of (s.gates||[]))dinge.push({a:'tor',g,z:g.z});
    const gz=this.wf?this.wfGegner().s-s.s:0;if(this.wf&&gz>0)dinge.push({a:'gegner',z:gz});
    dinge.sort((a,b)=>b.z-a.z);
    let vorn=null;
    for(let i=dinge.length-1;i>=0&&!vorn;i--)if(dinge[i].a==='tor'&&dinge[i].z>0)vorn=dinge[i];   // das nächste Tor zeigt, ob das Schiff hindurchpasst
    if(vorn){this.nahTor=vorn.g;const g=vorn.g;vorn.passt=this.dispX>g.x-SF_TOL&&this.dispX<g.x+g.w+SF_TOL&&this.dispY>g.y-SF_TOL&&this.dispY<g.y+g.h+SF_TOL;}
    for(const d of dinge)if(d.z<=1200&&d.z>=0)this.ding(ctx,d,L,t,Math.min(1,F/(F+d.z)*1.9));
    ctx.globalAlpha=1;if(this.wf){if(gz<=0)this.wfSchiff(ctx,gz);if(!this.ended)this.wfRing(ctx,this.dispX,this.dispY);}
    this.schiff(ctx,this.dispX,this.dispY);
    // Was eben passiert wurde, kommt am Schiff vorbei auf den Betrachter zu: Tor grün geschafft oder orange zerbrochen, Brocken, Ring, Kapsel
    const v=((s.typ==='P'?L.tempo:s.spd)||2.2)*3*dt;
    for(let i=this.vorbei.length-1;i>=0;i--){const d=this.vorbei[i];d.z-=v*(d.a==='tor'?1:1.15);if(d.z<-176){this.vorbei.splice(i,1);continue;}
      this.ding(ctx,d,L,t,d.a==='ast'?Math.max(0,Math.min(1,(100+d.z)/126))*0.75:Math.min(1,(176+d.z)/150)*(d.a==='ring'?0.6:1),true);}
    ctx.globalAlpha=1;Saft.zeichne(ctx,dt,320,320);ctx.restore();
    if(s.typ==='P'){                                   // Streckenbalken oben: wie weit noch bis zum Ziel, Halbzeit-Marke
      const S=sfStrecke(L),q=Math.min(1,s.s/S.ziel);if(this.wf){this.wfBalken(ctx,S);return;}
      ctx.fillStyle='rgba(255,255,255,.15)';ctx.fillRect(40,6,240,5);
      ctx.fillStyle='#7be0a8';ctx.fillRect(40,6,240*q,5);
      if(S.hz>=0){const hq=S.tore[S.hz].s/S.ziel;ctx.fillStyle=s.cp?'#ffb347':'rgba(255,179,71,.6)';ctx.fillRect(40+240*hq-1.5,3,3,11);}
      ctx.fillStyle='#ffffff';ctx.beginPath();ctx.moveTo(47+240*q,8.5);ctx.lineTo(36+240*q,3);ctx.lineTo(36+240*q,14);ctx.fill();   // das Schiff auf der Strecke
    }
  },
  ding(ctx,d,L,t,a,vorbei){                            // ein Ding der Röhre in Tiefe z, a = Deckkraft
    if(d.a==='gegner'){this.wfSchiff(ctx,d.z);return;}
    const F=this.F,sc=F/(F+d.z),x=this.punkt(d.g?d.g.x:160,sc,0),y=this.punkt(d.g?d.g.y:160,sc,1);
    if(d.a==='tor'){
      this.tor(ctx,d.g,d.z,vorbei?(d.ok?'#7be0a8':'#ff8a5f'):d.passt?'#7be0a8':d.hz?'#ffb347':d.z<140?'#ffd166':'#5aa7ff',d.passt||d.ok,a,vorbei&&!d.ok?Math.min(1,(SF_TOR_Z-d.z)/130+0.08):-1);
      if(d.hz&&!vorbei){ctx.globalAlpha=a;ctx.fillStyle='#ffb347';ctx.font='bold '+Math.max(9,22*sc)+'px system-ui';ctx.textAlign='center';ctx.fillText('½',x+d.g.w*sc/2,y-8*sc);}   // Halbzeit-Tor (Z12)
    }else if(d.a==='ring')this.goldring(ctx,x,y,d.g.r*sc,t,a);   // Goldring: freiwillig, für den zweiten Stern
    else if(d.a==='kapsel')this.kapselBild(ctx,x,y,d.g.r*sc,t,a);   // Schild-Kapsel: +1 Schild
    else if(d.a==='ast'){
      ctx.globalAlpha=a;this.asteroid(ctx,x,y,d.g.r*sc,d.f,t*0.4+d.i);if(vorbei)return;
      const p=sfAstPos(d.o,L,d.o.s);   // Warnring: Dieser Brocken trifft, wenn das Schiff bleibt, wo es ist
      if(d.z<650&&Math.hypot(this.dispX-p.x,this.dispY-p.y)<p.r+SF_SCHIFF_R*0.8){
        if(this.warnNr!==d.i&&this.flying&&!this.ended){this.warnNr=d.i;Klang.fein('warnung',{vol:0.45,streu:0,pan:(x-160)/220,ab:300,sonst:()=>{}});}
        ctx.globalAlpha=0.55+0.45*Math.sin(t*14);ctx.strokeStyle='#ff8a5f';ctx.lineWidth=Math.max(1.5,5*sc)*1.3;ctx.beginPath();ctx.arc(x,y,d.g.r*sc*1.25,0,6.283);ctx.stroke();}
    }else if(d.a==='loch'){ctx.globalAlpha=Math.min(0.6,sc*1.2);this.loch(ctx,x,y,d.g.R*sc,d.g.kern*sc,t);}   // nah färbte der Sog-Hof die ganze Röhre, darum gedämpft
    else{                                               // Ziel: großer Bogen über die ganze Röhre, Felder grün und weiß, das Licht läuft um
      const w=292*sc,l=x-w/2,o=y-w/2,n=8,h=w/n,b=Math.max(3,13*sc),lauf=Math.floor(t*6);ctx.globalAlpha=a;
      ctx.strokeStyle='#22345a';ctx.lineWidth=b*1.5;ctx.strokeRect(l,o,w,w);
      for(const f of [0,1]){ctx.fillStyle=f?'#e9fff3':'#3fc98a';ctx.beginPath();for(let i=0;i<n;i++)if((i+lauf)%2===f){ctx.rect(l+i*h,o-b/2,h,b);ctx.rect(l+i*h,o+w-b/2,h,b);ctx.rect(l-b/2,o+i*h,b,h);ctx.rect(l+w-b/2,o+i*h,b,h);}ctx.fill();}
      if(!vorbei){ctx.fillStyle='#7be0a8';ctx.font='900 '+Math.max(10,40*sc)+'px system-ui';ctx.textAlign='center';ctx.fillText('ZIEL',x,o+b+Math.max(10,40*sc));}
    }
  },
  // Z9: Missionen von oben · Kamera folgt · Randpfeil zum Ziel · Richtungen bildschirmfest
  drawRaum(ctx,s,L){
    const K=sfKarte(L),k=320/SF_SICHT,c=this.cam||(this.cam={x:this.dispX,y:this.dispY}),dt=this.dt||1,zu=1-Math.pow(0.85,dt),ax=c.x,ay=c.y;
    c.x+=(this.dispX-c.x)*zu;c.y+=(this.dispY-c.y)*zu;
    const mx=(ax-c.x)*k,my=(ay-c.y)*k;if(mx||my)for(const l of [Saft.teile,Saft.mehr])for(const p of l){p.x+=mx;p.y+=my;}   // Funken bleiben im All stehen, wenn die Kamera zieht
    const X=wx=>160+(wx-c.x)*k,Y=wy=>160+(wy-c.y)*k,V=this.V,bw=V.x1-V.x0,bh=V.y1-V.y0,sicht=(x,y,r)=>X(x)>V.x0-r*k-20&&X(x)<V.x1+20+r*k&&Y(y)>V.y0-r*k-20&&Y(y)<V.y1+20+r*k;
    const kr=isHost?this.force():sfKraft([[this.roleOf(myJid),this.myIn]]);this.kx=this.flying?kr.dx:0;this.ky=this.flying?kr.dy:0;
    for(let e=0;e<2;e++){                              // zwei Sternebenen: je näher, desto schneller zieht es vorbei; davor ein Planet
      ctx.fillStyle=e?'#ffffff':'#8fa8dc';
      for(let i=e;i<this.stars.length;i+=2){const st=this.stars[i],tief=e?0.62+0.3*(i%5)/5:0.18+0.2*(i%5)/5,g=e?2.2:1.3,px=V.x0+(((st.x/320+.5)*bw-c.x*k*tief*0.6)%bw+bw)%bw,py=V.y0+(((st.y/320+.5)*bh-c.y*k*tief*0.6)%bh+bh)%bh;
        ctx.globalAlpha=0.3+0.55*tief;ctx.fillRect(px,py,g,g);}
    }
    this.planet(ctx,L,V.x0+bw*0.8-(c.x-K.W/2)*k*0.1,V.y0+bh*0.27-(c.y-K.H/2)*k*0.1,Math.min(bw,bh)*0.15,1,true);
    ctx.strokeStyle='rgba(90,167,255,.35)';ctx.lineWidth=2;ctx.setLineDash([6,6]);   // Weltrand (weiche Wand)
    ctx.strokeRect(X(0),Y(0),K.W*k,K.H*k);ctx.setLineDash([]);
    const t=performance.now()/1000,f=s.f;
    K.loch.forEach(o=>{if(sicht(o.x,o.y,o.R))this.loch(ctx,X(o.x),Y(o.y),o.R*k,o.kern*k,t);});
    const so=K.station,sR=SF_STATION_R*k;              // Station: drehender Ring mit Lichtern
    if(sicht(so.x,so.y,SF_STATION_R*1.6))this.station(ctx,X(so.x),Y(so.y),sR,t,s.hl.length>0);
    const bogen=(x,y,r,q,farbe)=>{ctx.strokeStyle='rgba(5,9,22,.6)';ctx.lineWidth=7;ctx.beginPath();ctx.arc(x,y,r,0,6.283);ctx.stroke();ctx.strokeStyle=farbe;ctx.lineWidth=4;ctx.beginPath();ctx.arc(x,y,r,-1.571,-1.571+6.283*q);ctx.stroke();};
    if(s.hk===99&&s.halt>0)bogen(X(so.x),Y(so.y),sR+9,s.halt/SF_HALTEN,'#7be0a8');
    K.items.forEach((it,i)=>{
      if(s.iz[i]!==0)return;const p=sfItemPos(K,s,i,f);if(!sicht(p.x,p.y,30))return;
      if(it.art==='kiste')this.kiste(ctx,X(p.x),Y(p.y),1,Math.sin(t*0.6+i)*0.16);else this.astronaut(ctx,X(p.x),Y(p.y),1,t+i);
      if(s.hk===i&&s.halt>0)bogen(X(p.x),Y(p.y),25,s.halt/(it.art==='kiste'?SF_HALTEN:SF_HALTEN_ASTRO),'#ffd166');
    });
    const zettel=[];
    K.kom.forEach((cm,i)=>{                            // Komet: Kern, Schweif, Eisbrocken; erledigte verblassen
      const fertig=s.kt[i]>=cm.n,p=sfKom(cm,i,s,f);
      if(!fertig)sfEis(cm,i,s,f).forEach(e=>{if(sicht(e.x,e.y,10)){const r=e.r*k+1;ctx.fillStyle='#6fb4d6';ctx.beginPath();ctx.arc(X(e.x),Y(e.y),r,0,6.283);ctx.fill();ctx.fillStyle='#e9fbff';ctx.beginPath();ctx.arc(X(e.x)-r*0.25,Y(e.y)-r*0.25,r*0.55,0,6.283);ctx.fill();}});
      if(!sicht(p.x,p.y,150))return;
      const v=Math.hypot(p.vx,p.vy)||1;this.kometBild(ctx,X(p.x),Y(p.y),-p.vx/v,-p.vy/v,k,t+i,fertig?0.3:1);
      if(!fertig)zettel.push([(cm.n-s.kt[i])+'×',X(p.x),Y(p.y)-26]);
    });
    K.ast.forEach((a,i)=>{const p=sfRaumAst(K,a,f);if(sicht(p.x,p.y,p.r))this.asteroid(ctx,X(p.x),Y(p.y),p.r*k,a.form,t*0.5+i);});
    const sx=X(this.dispX),sy=Y(this.dispY),hin=Math.sin(this.kurs),her=-Math.cos(this.kurs);
    for(let n=this.flieger.length-1;n>=0;n--){const h=this.flieger[n];h.q+=dt/26;if(h.q>=1){this.flieger.splice(n,1);continue;}
      const q=Ease.beide(h.q),x=X(h.x+(so.x-h.x)*q),y=Y(h.y+(so.y-h.y)*q)-14*Math.sin(h.q*3.14),g=0.75*(1-0.7*q);
      if(K.items[h.i].art==='kiste')this.kiste(ctx,x,y,g,q*3);else this.astronaut(ctx,x,y,g,t);}
    if((this.kx||this.ky)&&!this.ended&&!SAFT_RUHIG){this.spur+=dt;if(this.spur>3){this.spur=0;Saft.staub(sx-hin*16,sy-her*16,'#7fa6e8',1,{r:2.4,vx:-hin*0.8,vy:-her*0.8,leben:30,breit:4});}}
    Saft.zeichne(ctx,dt,320,320);
    if(f<s.unv&&!s.ende&&Math.floor(t*10)%2)ctx.globalAlpha=0.45;   // nach einem Treffer kurz blinken
    this.schiff(ctx,sx,sy,true);ctx.globalAlpha=1;
    // Ladung am Seil: kommt vom Fundort heran, schwingt in Kurven nach; beim Abliefern fliegt sie in die Station
    for(const i in this.haeng)if(s.iz[i]!==1){const h=this.haeng[i];if(s.iz[i]===2)this.flieger.push({i,x:c.x+(sx+h.x-160)/k,y:c.y+(sy+h.y-160)/k,q:0});delete this.haeng[i];}
    s.hl.forEach((i,n)=>{
      let h=this.haeng[i];if(!h){const p=sfItemPos(K,s,i,f);h=this.haeng[i]={x:X(p.x)-sx,y:Y(p.y)-sy};if(Math.hypot(h.x,h.y)>60)h.x=h.y=0;}
      const q=(n-(s.hl.length-1)/2)*20,z=1-Math.pow(0.88,dt);h.x+=(-hin*38+her*q-h.x)*z;h.y+=(-her*38-hin*q-h.y)*z;
      ctx.strokeStyle='#c9b48a';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(sx-hin*9,sy-her*9);ctx.lineTo(sx+h.x,sy+h.y);ctx.stroke();
      if(K.items[i].art==='kiste')this.kiste(ctx,sx+h.x,sy+h.y,0.75,Math.atan2(h.y,h.x)-1.571);else this.astronaut(ctx,sx+h.x,sy+h.y,0.75,t+i);
    });
    ctx.font='900 15px system-ui';ctx.textAlign='center';ctx.lineJoin='round';   // wie oft noch: über Komet und Schiff, damit es lesbar bleibt
    for(const [w,x,y] of zettel){ctx.strokeStyle='rgba(5,9,22,.85)';ctx.lineWidth=4;ctx.strokeText(w,x,y);ctx.fillStyle='#ffffff';ctx.fillText(w,x,y);}
    const z=s.ende?null:sfZiel(s,L,0);                 // Randpfeil bzw. Puls am Ziel
    if(z){const zx=X(z.x),zy=Y(z.y),farbe=z.art==='station'?'#7be0a8':z.art==='komet'?'#9fe8ff':'#ffd166';
      if(zx<V.x0+14||zx>V.x1-14||zy<V.sy0+14||zy>V.sy1-14){   // Pfeil am Rand des Schirms, unter der Kopfleiste und über den Knöpfen
        const w=Math.atan2(zy-160,zx-160),r=Math.min(((zx>160?V.x1-160:160-V.x0)-14)/Math.abs(Math.cos(w)||1e-6),((zy>160?V.sy1-160:160-V.sy0)-14)/Math.abs(Math.sin(w)||1e-6))-(SAFT_RUHIG?0:3+3*Math.sin(t*6));
        ctx.save();ctx.translate(160+Math.cos(w)*r,160+Math.sin(w)*r);ctx.rotate(w);ctx.globalAlpha=0.75+0.25*Math.sin(t*6);
        ctx.scale(1.35,1.35);ctx.beginPath();ctx.moveTo(10,0);ctx.lineTo(-8,-9);ctx.lineTo(-4,0);ctx.lineTo(-8,9);ctx.closePath();ctx.strokeStyle='rgba(5,9,22,.8)';ctx.lineWidth=3;ctx.stroke();ctx.fillStyle=farbe;ctx.fill();ctx.restore();
      }else if(!(s.halt>0)){ctx.strokeStyle=farbe;ctx.globalAlpha=0.5+0.4*Math.sin(t*5);ctx.lineWidth=2;
        ctx.beginPath();ctx.arc(zx,zy,(z.art==='station'?sR+9:26)+3*Math.sin(t*5),0,6.283);ctx.stroke();ctx.globalAlpha=1;}
    }
  },
  /* Schiff. Röhre: von hinten, neigt sich in die Kurve · Raum: von oben, Nase in Flugrichtung. Nur Bild, das Lenken bleibt direkt (Z10):
     Der Rumpf schwingt beim Neigen etwas nach und staucht sich bei einem Stoß, der Ort folgt sofort.
     Steuerdüsen: Jede gedrückte Richtung zündet auf der Gegenseite, in der Farbe des Kindes, das sie drückt.
     Schluss: Im Ziel springt es zum Fluchtpunkt (Röhre) oder dreht eine Rolle (Mission); ohne Schilde treibt es mit dunklem Triebwerk davon. */
  schiff(ctx,x,y,raum){
    const s=this.st,dt=this.dt||1,t=performance.now()/70,eig=!isHost&&this.flying&&!sfPause(s)?sfDruck([[this.rolle||this.roleOf(myJid),this.myIn]]):0,dr=this.flying&&!this.ended&&!sfPause(s)?(s.dr||0)|eig:0;
    const dx=(dr&2?1:0)-(dr&1?1:0),dy=(dr&8?1:0)-(dr&4?1:0),F=this.farben||(this.farben=this.duesenFarben()),aus=s.ende===2&&this.endeT>=0,ziel=s.ende===1&&this.endeT>=0,a0=ctx.globalAlpha;
    let w,g=1;
    if(raum){if(dx||dy){let d=Math.atan2(dx,-dy)-this.kurs;d=Math.atan2(Math.sin(d),Math.cos(d));this.kurs+=d*(1-Math.pow(0.78,dt));}w=this.kurs;}
    else{                                              // Feder: neigt sich zügig und pendelt einmal kurz nach
      const n=Math.min(2,dt);this.neigV+=((dx*0.42-this.neig)*0.1-this.neigV*0.36)*n;this.neig+=this.neigV*n;this.nick+=(dy-this.nick)*(1-Math.pow(0.82,dt));w=this.neig;}
    if(aus&&!SAFT_RUHIG){w+=this.endeT*0.022;y+=this.endeT*0.4;x+=Math.sin(this.endeT*0.05)*4;if(this.endeT<60&&Math.random()<0.16*dt)Saft.staub(x,y-8,'#5b6478',1,{r:4,leben:40,vy:-0.9});}
    if(ziel&&!SAFT_RUHIG){
      const q=Math.min(1,this.endeT/30);
      if(raum)w+=6.2832*Ease.beide(q);
      else{const e=Ease.rein(q);this.eile=Math.max(this.eile,0.6+2.6*q);x+=(160+this.blickX-x)*e;y+=(160+this.blickY-y)*e;g=1-0.97*e;
        if(q>=1){if(!this.sprungGetan){this.sprungGetan=true;Saft.ring(x,y,'#d6ffe8',130,28,6);Saft.funken(x,y,'#d6ffe8',16,4,26);}
          this.schein(ctx,'#d6ffe8',x,y,46,Math.max(0,1-(this.endeT-30)/26));return;}}
    }
    const schub=(raum?(dx||dy?1.3:0.5):1-0.55*this.nick)*(1+Math.min(1.2,this.eile*0.5)),fl=(8+3*Math.sin(t)+Math.random()*2)*schub,st=Saft.feder('schiff',300);
    ctx.save();ctx.translate(x,y);ctx.scale(g,g);
    if(!aus)this.schein(ctx,'#ffb14a',-Math.sin(w)*17,Math.cos(w)*17,(13+fl*0.7),0.5);
    ctx.globalAlpha=a0;
    if(dr)for(const [bit,ux,uy] of SF_DUESEN)if(dr&bit)for(const [br,lg,f] of [[5.5,17,F[bit]],[2.5,9,'#ffffff']]){   // Flamme: außen Farbe, innen weiß
      const l=lg*(0.8+Math.random()*0.5);ctx.fillStyle=f;ctx.beginPath();
      ctx.moveTo(ux*15-uy*br,uy*17+ux*br);ctx.lineTo(ux*15+uy*br,uy*17-ux*br);ctx.lineTo(ux*(15+l),uy*(17+l));ctx.closePath();ctx.fill();}
    ctx.rotate(w);ctx.scale(1+st,1-st-(raum?0:0.05*Math.abs(this.nick)));
    if(!aus)for(const [br,lg,f] of [[3.4,1,'#ff9a3c'],[1.7,0.55,'#fff3c4']]){ctx.fillStyle=f;for(const u of [-7,7]){ctx.beginPath();ctx.moveTo(u-br,6);ctx.lineTo(u+br,6);ctx.lineTo(u,8+fl*lg);ctx.closePath();ctx.fill();}}
    if(!Bild.zeichne(ctx,'st_schiff',0,-5,42,42,-Math.PI/2,'#5aa7ff')){
      ctx.fillStyle='#cfe0ff';ctx.strokeStyle='#5aa7ff';ctx.lineWidth=1.5;ctx.beginPath();
      ctx.moveTo(0,-13);ctx.lineTo(15,7);ctx.lineTo(5,4);ctx.lineTo(0,8);ctx.lineTo(-5,4);ctx.lineTo(-15,7);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.fillStyle='#5aa7ff';ctx.beginPath();ctx.moveTo(0,-7);ctx.lineTo(3.5,1);ctx.lineTo(-3.5,1);ctx.closePath();ctx.fill();}
    ctx.restore();
    if(this.blase>0.03){this.schildBlase(ctx,x,y,this.blase,this.blaseF);this.blase*=Math.pow(0.93,dt);}else{this.blase=0;this.blaseF='#8fc6ff';}
  },
  duesenFarben(){                                       // welches Kind lenkt welche Richtung
    const F={1:'#5aa7ff',2:'#5aa7ff',4:'#5aa7ff',8:'#5aa7ff'};
    for(const jid of this.crew(this.wf&&!this.wf.dabei?this.wf.tm[0][0]:myJid)){const r=this.roleOf(jid),c=wfIstBot(jid)?'#cfd8ea':colorOf(jid);for(const b of r==='XY'?[1,2,4,8]:r==='X'?[1,2]:r==='Y'?[4,8]:[SF_BIT[r]])F[b]=c;}
    return F;
  },
  /* Die Rollen hängen an der Zahl der Kinder. Geht eins oder kommt eins dazu, beginnt die Runde auf allen Geräten neu. Der Weg ist
     der Befehl „rem“ wie bei „Noch mal“, denn den verstehen auch Gäste mit v16.98 (dort lenkte ▲ danach nach unten). */
  neuVerteilen(){
    toast('Rollen neu verteilt. Macht kurz neu bereit!');
    if(typeof started!=='undefined'&&started&&game===gStern&&gameId==='stern')publishCtrl({c:'rem'});else this.init();
  },
  onLeave(jid){delete this.inputs[jid];
    // v13.4 (Codex 2.7): Rollen hängen an der Spielerzahl — nach einem Austritt
    // passen Label/Halteknöpfe nicht mehr zur Auswertung. Host setzt die Runde
    // neu auf (gen++), die Joiner ziehen über die gen-Adoption nach.
    if(this.wf&&this.flying){this.farben=null;return;}   // Wettflug: ein Bot übernimmt den Platz
    if(!this.ended&&isHost){this.neuVerteilen();return;}
    this.checkReady();},
  destroy(){if(this.raf)cancelAnimationFrame(this.raf);this.raf=0;this.lauf++;
    $('stern-ready').style.display='none';$('stern-tausch').style.display='none';$('stern-ctl').innerHTML='';}
};
$('stern-ready').onclick=()=>gStern.ready();
$('stern-tausch').onclick=()=>gStern.tauschTippen();
// v16.61: Buchstaben klein, damit W A S D auch mit Feststelltaste lenken
const sfSym=(n,g)=>typeof Sym!=='undefined'?Sym.html(n,g):'';   // v16.62: Werft-Symbol als SVG-Text (ohne symbole.js leer)
// v16.62: Halte-Knöpfe mit Werft-Pfeil (pfeil-*), Rest als Text („HALTEN“); ohne symbole.js das Zeichen
const SF_PFEIL={'◀':['pfeil-links','links'],'▶':['pfeil-rechts','rechts'],'▲':['pfeil-hoch','hoch'],'▼':['pfeil-runter','runter']};
function sfPfeil(b,lbl){const p=SF_PFEIL[lbl[0]],rest=lbl.slice(1).trim();
  if(p&&typeof Sym!=='undefined'&&Sym.dom()&&Sym.da(p[0])){Sym.setze(b,p[0],'');if(rest){const w=document.createElement('small');w.textContent=rest;b.appendChild(w);}b.setAttribute('aria-label',p[1]+(rest?' '+rest.toLowerCase():''));}
  else b.textContent=lbl;}
addEventListener('blur',()=>{if(gameId==='stern')gStern.loslassen();});
if(document.addEventListener)document.addEventListener('visibilitychange',()=>{if(document.hidden&&gameId==='stern')gStern.loslassen();});
const sfTaste=e=>{const k=String(e.key||'');return k.length===1?k.toLowerCase():k;};
addEventListener('keydown',e=>{if(gameId==='stern'){gStern.keys[sfTaste(e)]=true;
  if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))e.preventDefault();}});
addEventListener('keyup',e=>{if(gameId==='stern')gStern.keys[sfTaste(e)]=false;});

registerGame('stern',gStern);
// ── Bot (v16.36 aus solo.js hierher verlegt) · v16.38 Pilot C: schätzt mit Fehler, lässt los ──
function botStern(t){
  const m=botMerk,g=gStern;
  if(!g.st||g.ended)return;
  if(m.sternGen!==g.gen){                              // neue Runde: kurz „gucken", dann bereit
    m.sternGen=g.gen;m.sternRdyAt=t+botRnd(400,1000);m.sternRdy=false;
    m.sternV=0;m.sternDecT=0;m.sternBis=0;
    return;
  }
  if(!m.sternRdy){
    if(t<m.sternRdyAt)return;
    m.sternRdy=true;
    botUp({id:'stern',rdy:g.gen,gen:g.gen});
    return;
  }
  if(!g.flying)return;
  if(m.sternV&&t>=m.sternBis){m.sternV=0;botRt({t:'si',v:0});}   // Loslass-Regel: Ziel erreicht → loslassen
  if(t-m.sternDecT<botP().sternMs)return;   // Reaktionszeit der Stufe
  m.sternDecT=t;
  const fe=SF_FEHL_KADER[soloStufe]||SF_FEHL.mittel;
  const e=sfEntscheid(g.st,g.lv||SF_ENDLOS,g.roleOf('bot'),fe[0],fe[1],Math.random,fe[2]);
  m.sternBis=t+e.frames*16.67;
  if(e.v!==m.sternV){m.sternV=e.v;botRt({t:'si',v:e.v});}      // inputs.bot persistiert — nur Wechsel senden
}
