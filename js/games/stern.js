/* ═ stern.js · Teil 4 von 4 aus stern.js (Z109): {=Spielobjekt gStern und Bot
   Nur verschoben, nicht geändert; Reihenfolge in build.py JS_ORDER. */
const SF_TONLEITER=[523,587,659,784,880,1047,1175,1319,1568];   // C-Dur ohne Halbtöne
const SF_DUESEN=[[1,1,0],[2,-1,0],[4,0,1],[8,0,-1]];             // Bit der Richtung, Düse sitzt auf der Gegenseite
const gStern={
  title:'🚀 Sternenflug',
  ohneEinen:true,buehne:'voll',                                       // v16.98: ganzer Schirm (js/fx/buehne.js), Kernfeld bleibt 320 × 320
  level:SF_LEVEL,
  F:260,
  st:null,lv:null,lvI:0,myIn:0,btnIn:0,inputs:{},inZeit:{},vorbei:[],rufe:[],neig:0,kurs:0,serie:0,dispX:160,dispY:160,cam:null,
  stars:[],keys:{},raf:0,lastPub:0,lastFrame:0,shake:0,flash:0,ended:false,
  gen:0,lauf:0,myRdy:false,flying:false,
  /* Solo-Freischaltung: wie im Gerüst (Level davor ≥ 1 ★), dazu Kapitelschwellen L.kapitelSterne
     (Summe aller Sterne) und der Endlosflug ab Kapitel 2 (Entwurf §2). */
  levelFrei(i,sterneVon){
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
    const n=playerCount(),i=idxOf(jid);
    if(n===1&&typeof soloAllein!=='undefined'&&soloAllein)return 'XY';   // v16.55: allein ohne Bot lenkt das Kind ↔ und ↕ (nicht, wenn im Raum der Partner geht)
    if(n<=2)return i===0?'X':'Y';
    if(n===3)return ['X','UP','DOWN'][i]||'UP';
    return ['LEFT','RIGHT','UP','DOWN'][i]||'UP';
  },
  roleLabel(r){
    const partner=playerCount()===2?orderIds().find(j=>j!==myJid):null;   // v16.26 (Liste B8)
    return {X:playerCount()===3?sfSym('stern')+'Kapitän: Du lenkst ↔ (links/rechts)':'Du lenkst ↔ (links/rechts)'+(partner?', '+esc(nameOf(partner))+' lenkt ↕':''),
      Y:'Du lenkst ↕ (hoch/runter)',XY:'Du fliegst allein und lenkst ↔ und ↕',LEFT:'Du bist ◀ — NUR links!',RIGHT:'Du bist ▶ — NUR rechts!',
      UP:'Du bist ▲ — NUR hoch!',DOWN:'Du bist ▼ — NUR runter!'}[r];
  },
  levelSetzen(i){                                      // Level i laden (Start oder Korrektur durch den Host)
    this.lvI=SF_LEVEL[i]?i:SF_LEVEL.indexOf(SF_ENDLOS);this.lv=SF_LEVEL[this.lvI];
    this.st=sfNeu(this.lv,Math.random,playerCount());
    if(!isHost&&this.st.typ==='E')this.st.gates=[];      // Gäste bekommen die Zufallstore vom Host
    this.dispX=this.st.sx;this.dispY=this.st.sy;this.cam={x:this.st.sx,y:this.st.sy};
  },
  init(){
    this.levelSetzen(levelWahl());
    this.myIn=0;this.btnIn=0;this.inputs={};
    this.ended=false;this.flying=false;this.gen++;this.lauf++;this.zaehlt=false;this.anzahl=playerCount();this.paketT=0;this.myRdy=false;this.inZeit={};this.loslassen();
    this.shake=0;this.flash=0;this.lastFrame=0;this.neig=0;this.kurs=0;this.serie=0;this.rufe=[];this.vorbei=[];this.nahTor=null;this.farben=null;
    this.fx=null;Saft.reset();                         // v16.2
    this.stars=[];
    for(let i=0;i<120;i++)this.stars.push({x:Math.random()*320-160,y:Math.random()*320-160,z:Math.random()*900+30});
    const role=this.roleOf(myJid);
    $('stern-role').innerHTML=this.auftrag()+this.roleLabel(role);   // v16.62: Symbol und esc() brauchen innerHTML
    $('stern-ready').style.display='block';
    this.buildCtl(role);this.laufKlasse(false);
    publishG({id:'stern',rdy:0,gen:this.gen});
    this.score();
    if(this.raf)cancelAnimationFrame(this.raf);
    const loop=()=>{this.tick();this.raf=requestAnimationFrame(loop);};this.raf=requestAnimationFrame(loop);
  },
  laufKlasse(an){const g=$('g-stern');if(g&&g.classList&&typeof g.classList.toggle==='function')g.classList.toggle('bn-lauf',an);},   // im Flug: Hinweis aus
  auftrag(){                                           // ein kurzer Satz, was zu tun ist (nur vor dem Start zu sehen)
    const L=this.lv||SF_ENDLOS,a=playerCount()===1,satz=(e,m)=>'<b>'+(a?e:m)+'</b><br>';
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
      LEFT:[['◀ HALTEN',1]],RIGHT:[['▶ HALTEN',1]],UP:[['▲ HALTEN',1]],DOWN:[['▼ HALTEN',1]]}[role];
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
    $('stern-ready').style.display='none';
    $('stern-role').innerHTML=this.roleLabel(this.roleOf(myJid))+'. Warte auf die anderen …';
    publishG({id:'stern',rdy:this.gen,gen:this.gen});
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
      if(hg&&hg.id==='stern'&&typeof hg.gen==='number'&&hg.gen!==this.gen){
        // Neue Runde mitten im Flug: Der Gastgeber hat nach einem Austritt die Rollen neu verteilt. Alles neu, sonst fliegt
        // dieses Gerät mit alten Knöpfen allein weiter, und keiner kann mehr „Bereit“ drücken (gemessen an v16.98).
        if(!this.ended&&(this.flying||this.zaehlt||this.rolle!==this.roleOf(myJid)))this.init();
        this.gen=hg.gen;
        if(!this.flying&&!this.myRdy)$('stern-ready').style.display='block';
        publishG({id:'stern',rdy:this.myRdy?this.gen:0,gen:this.gen});
      }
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
  eingaben(){return roster.map(([jid])=>[this.roleOf(jid),jid===myJid?this.myIn:(this.inputs[jid]||0)]);},
  // Ein Gast meldet seinen Druck rund 25-mal je Sekunde. Bleibt er still (Seite im Hintergrund, Netz weg), gilt sein Knopf nach 0,6 s als losgelassen.
  stille(t){for(const j in this.inputs)if(j!=='bot'&&this.inputs[j]&&t-(this.inZeit[j]||0)>600)this.inputs[j]=0;},
  tick(){
    const t=performance.now();
    const dt=this.lastFrame?Math.min(3,(t-this.lastFrame)/16.67):1;this.lastFrame=t;
    if(isHost&&!this.ended&&this.anzahl&&this.anzahl!==playerCount()){this.neuVerteilen();return;}   // ein Kind kam dazu
    const s=this.st,L=this.lv||SF_ENDLOS;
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
    const tempo=s.typ==='P'?L.tempo:(s.spd||2.2);
    for(const st of this.stars){st.z-=tempo*(this.flying?2.4:0.5)*dt;
      if(st.z<18){st.x=Math.random()*320-160;st.y=Math.random()*320-160;st.z=900;}}
    if(isHost&&this.flying&&!this.ended){
      this.stille(t);const ein=this.eingaben();s.dr=sfDruck(ein);
      const ev=sfSchritt(s,L,sfKraft(ein),dt,Math.random);
      this.dispX=s.sx;this.dispY=s.sy;
      const uhr=Math.floor(s.f/30);                      // Mission: Uhr zweimal je Sekunde, auch bei großem dt
      if(ev.length||(s.typ==='M'&&uhr!==this.uhr)){this.uhr=uhr;this.score();}
      if(ev.length)this.ereignisse(ev);
      if(s.ende)this.finish();
    }else if(!isHost){
      if(this.flying&&!this.ended&&t-this.paketT<300)sfWeiter(s,L,dt);   // Bahn fließt zwischen den Schnappschüssen weiter; schweigt der Gastgeber, steht sie
      // v14.1 F3 (Plan Teil C): die EIGENE Kraft sofort lokal spüren — das Schiff
      // reagiert unter dem Finger, der Host-Zustand versöhnt weiter weich.
      if(this.flying&&this.myIn){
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
      if(isHost&&this.flying){const o=sfSnap(s,this.lvI);o.gn=this.gen;rtSendSchnell({t:'ss',s:o});}
      else if(!isHost&&this.flying)rtSendSchnell({t:'si',v:this.myIn});
    }
    this.draw();
  },
  ereignisse(ev){                                      // Ton und Funken (Host wie Gast)
    for(const [e] of ev){
      if(e==='treffer')this.wackeln();
    }
  },
  wackeln(){this.shake=typeof SAFT_RUHIG!=='undefined'&&SAFT_RUHIG?0:14;this.flash=1;},
  onRt(from,d){
    if(d.t==='si'&&isHost){this.inZeit[from]=performance.now();this.inputs[from]=Math.max(-1,Math.min(1,d.v||0));return;}
    if(d.t==='sgo'&&!isHost){this.launch();return;}
    if(d.t==='ss'&&!isHost){
      // Der Host bestimmt das Level: weicht meins ab (verpasster Start, Austritt), folge ich ihm.
      if(typeof d.s.lv==='number'&&d.s.lv!==this.lvI){this.levelSetzen(d.s.lv);this.fx=null;clog('stern: Level vom Host übernommen',d.s.lv);}
      const s=this.st,hg=players['0'];
      if(!this.flying&&d.s.gn!=null&&hg&&hg.id==='stern'&&d.s.gn!==hg.gen)return;   // verspätetes Paket der vorigen Runde
      if(!this.flying){this.flying=true;this.laufKlasse(true);}      // Sicherheitsnetz, falls sgo verpasst wurde
      if(d.s.sh<s.shields&&!(d.s.nu>(s.neu||0)))this.wackeln();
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
    const s=this.st,L=this.lv||SF_ENDLOS;if(!s)return;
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
    const cv=$('stern-cv'),ctx=cv.getContext('2d'),V=this.V=buehneMass(cv,320,320);
    const s=this.st||{typ:'E',gates:[],tore:0,shields:0},L=this.lv||SF_ENDLOS;
    buehneAn(ctx,V);
    ctx.save();
    if(this.shake>0.5){ctx.translate((Math.random()-.5)*this.shake,(Math.random()-.5)*this.shake);
      this.shake*=0.85;}
    // v16.2 POLITUR: Funken + Ton bei Tor und Treffer; v16.38 auch Ring, Kiste, Lieferung; Phase 3 Kapsel, Komet, Halbzeit.
    // Alles aus dem Zustand abgeleitet (Zähler steigen), darum gleich bei Host und Gast.
    const hl=s.hl?s.hl.length:0,kt=s.kt?s.kt.reduce((a,b)=>a+b,0):0;
    const fx=this.fx||(this.fx={tore:s.tore,sh:s.shields,rg:s.ringe||0,gl:s.geliefert||0,hl,kb:s.kb||0,kt,neu:s.neu||0,cp:s.cp||0,ti:s.ti||0});
    const fxX=s.typ==='M'?160:this.dispX,fxY=s.typ==='M'?160:this.dispY;
    const neustart=(s.neu||0)>fx.neu;
    const torDaneben=!neustart&&(s.typ==='P'?s.ti-fx.ti>s.tore-fx.tore:s.typ==='E'&&s.shields<fx.sh),nt=this.nahTor;
    if((s.tore>fx.tore||torDaneben)&&nt&&s.typ!=='M'){this.vorbei.push({x:nt.x,y:nt.y,w:nt.w,h:nt.h,ok:s.tore>fx.tore,q:0});this.nahTor=null;}
    if(s.shields<fx.sh||neustart||torDaneben)this.serie=0;
    if(s.tore>fx.tore){this.serie+=s.tore-fx.tore;Saft.funken(fxX,fxY,'#ffd166',16,2.6,26);BotFig.punkt(myJid);
      Klang.marimba(SF_TONLEITER[Math.min(this.serie,SF_TONLEITER.length)-1],0.3,0.16);   // jede Serie klettert die Leiter hoch
      if(this.serie%5===0)this.ruf(this.serie+' in Folge!','#ffd166');}
    if(s.shields<fx.sh&&!neustart){Saft.funken(fxX,fxY,'#ff8a5f',26,3.4,32);Klang.crash();this.ruf('−1 Schild','#ff8a5f');}
    if((s.ringe||0)>fx.rg){Saft.funken(fxX,fxY,'#fff1a8',12,2,22);Klang.punkt();}
    // Phase 4: Töne der Medienwerkstatt (assets/klang/kapsel|astronaut|komet|halbzeit.mp3), Ersatzton bleibt Rückfall
    if((s.kb||0)!==fx.kb&&(s.kb||0)>fx.kb){Saft.funken(fxX,fxY,'#7be0a8',18,2.4,26);Klang.probe('kapsel')||Klang.punkt();this.ruf('+1 Schild','#7be0a8');}
    if(s.typ==='M'&&hl>fx.hl){const neuIt=sfKarte(L).items[s.hl[s.hl.length-1]];Saft.funken(fxX,fxY,'#e9b872',14,2.2,24);
      if(!(neuIt&&neuIt.art==='astro'&&Klang.probe('astronaut')))Klang.zug();}
    if((s.geliefert||0)>fx.gl){Saft.funken(fxX,fxY,'#7be0a8',22,3,30);Klang.richtig();BotFig.punkt(myJid);}
    if(kt>fx.kt){Saft.funken(fxX,fxY,'#9fe8ff',22,3,30);Klang.probe('komet')||Klang.richtig();BotFig.punkt(myJid);}
    if((s.cp||0)>fx.cp){this.ruf('Halbzeit!','#ffb347');Saft.funken(fxX,fxY,'#ffb347',20,2.6,28);Klang.probe('halbzeit');}
    if(neustart){toast('🔁 Zurück zum Halbzeit-Tor — Schilde wieder voll!');Klang.zug();this.dispX=s.sx;this.dispY=s.sy;}
    Object.assign(fx,{tore:s.tore,sh:s.shields,rg:s.ringe||0,gl:s.geliefert||0,hl,kb:s.kb||0,kt,neu:s.neu||0,cp:s.cp||0,ti:s.ti||0});
    if(s.typ==='M')this.drawRaum(ctx,s,L);else this.drawRoehre(ctx,s,L);
    Saft.zeichne(ctx,1,320,320);this.rufeZeichnen(ctx);
    ctx.restore();
    if(this.flash>0.05){ctx.fillStyle='rgba(255,138,95,'+(this.flash*0.4).toFixed(3)+')';
      ctx.fillRect(V.x0,V.y0,V.x1-V.x0,V.y1-V.y0);this.flash*=0.88;}
  },
  ruf(t,f){this.rufe=[{t,f,q:0}];},                    // kurzes Wort über dem Feld, das neueste ersetzt das alte
  rufeZeichnen(ctx){
    const r=this.rufe&&this.rufe[0];if(!r)return;r.q+=1/70;if(r.q>=1){this.rufe=[];return;}
    ctx.save();ctx.globalAlpha=Math.min(1,(1-r.q)*2.5);ctx.textAlign='center';ctx.lineJoin='round';
    ctx.font='900 '+(24*(r.q<0.12?0.6+r.q*3.4:1)).toFixed(1)+'px system-ui';
    ctx.strokeStyle='rgba(5,7,15,.85)';ctx.lineWidth=5;ctx.strokeText(r.t,160,58-r.q*12);ctx.fillStyle=r.f;ctx.fillText(r.t,160,58-r.q*12);ctx.restore();
  },
  // Himmel als CSS-Hintergrund der Leinwand (g_stern.css): kostet je Bild nur das Wischen. Ein Verlauf oder Bild über den
  // ganzen Schirm kostete im WebKit 10 bis 17 ms je Bild.
  himmel(ctx,art){
    if(this.himmelArt!==art){this.himmelArt=art;const c=$('stern-cv');if(c.dataset)c.dataset.himmel=art;}
    const V=this.V;ctx.clearRect(V.x0-20,V.y0-20,V.x1-V.x0+40,V.y1-V.y0+40);
  },
  asteroid(ctx,x,y,r,form,dreh){                       // Asteroid aus Code: Umriss mit Saat, dreht sich langsam
    ctx.save();ctx.translate(x,y);ctx.rotate(dreh);
    const g=ctx.createRadialGradient(-r*0.3,-r*0.3,r*0.1,0,0,r);g.addColorStop(0,'#a89a8c');g.addColorStop(1,'#4d4239');
    ctx.fillStyle=g;ctx.beginPath();
    form.forEach((q,i)=>{const w=i/form.length*6.2832;const px=Math.cos(w)*r*q,py=Math.sin(w)*r*q;i?ctx.lineTo(px,py):ctx.moveTo(px,py);});
    ctx.closePath();ctx.fill();ctx.strokeStyle='#2b241f';ctx.lineWidth=Math.max(1,r*0.06);ctx.stroke();
    ctx.fillStyle='rgba(40,32,26,.45)';
    [[0.3,-0.2,0.22],[-0.35,0.25,0.16],[0.1,0.42,0.12]].forEach(([a,b,c])=>{ctx.beginPath();ctx.arc(a*r,b*r,c*r,0,6.283);ctx.fill();});
    ctx.restore();
  },
  loch(ctx,x,y,R,kern,t){                              // Schwarzes Loch: dunkler Sog-Hof, drehende Scheibe, Kern
    const g=ctx.createRadialGradient(x,y,kern*0.5,x,y,R);
    g.addColorStop(0,'rgba(120,60,200,.45)');g.addColorStop(0.5,'rgba(60,30,120,.18)');g.addColorStop(1,'rgba(20,10,40,0)');
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,R,0,6.283);ctx.fill();
    ctx.strokeStyle='rgba(200,160,255,.55)';ctx.lineWidth=Math.max(1,kern*0.15);
    for(let i=0;i<3;i++){ctx.beginPath();ctx.arc(x,y,kern*(1.6+i*0.7),t*(1.2-i*0.3)+i,t*(1.2-i*0.3)+i+2.4);ctx.stroke();}
    ctx.fillStyle='#000';ctx.beginPath();ctx.arc(x,y,kern,0,6.283);ctx.fill();
    ctx.strokeStyle='#c9a0ff';ctx.lineWidth=Math.max(1,kern*0.12);ctx.stroke();
  },
  // Flugröhre: Kanten und Rahmen in die Tiefe. Der Schirm zeigt mehr All als die Röhre; sie sagt, wie weit das Schiff kommt.
  roehre(ctx){
    const e=p=>160+(p-160)*0.18;ctx.strokeStyle='#5aa7ff';ctx.lineWidth=1.2;ctx.globalAlpha=0.16;
    ctx.beginPath();for(const a of [4,316])for(const b of [4,316]){ctx.moveTo(a,b);ctx.lineTo(e(a),e(b));}ctx.stroke();
    for(const q of [1,0.62,0.38,0.24]){const r=156*q;ctx.globalAlpha=0.05+0.17*q;ctx.strokeRect(160-r,160-r,2*r,2*r);}
    ctx.globalAlpha=1;
  },
  // v16.2 POLITUR: Tiefennebel · Sterne als Lichtstreifen · Tore als leuchtende Rahmen mit Eckmarken
  drawRoehre(ctx,s,L){
    const V=this.V,fx=Math.max(160-V.x0,V.x1-160)/160,fy=Math.max(160-V.y0,V.y1-160)/160;   // Sterne bis an den Schirmrand
    this.himmel(ctx,'roehre');
    const tempo=Math.min(1,(((s.typ==='P'?L.tempo:s.spd)||2.2)-2)/6);
    ctx.strokeStyle='#eef2fa';ctx.lineCap='round';
    for(const st of this.stars){
      const sc=this.F/(this.F+st.z),sc2=this.F/(this.F+st.z+18+40*tempo);
      const x=160+st.x*fx*sc*2,y=160+st.y*fy*sc*2,x2=160+st.x*fx*sc2*2,y2=160+st.y*fy*sc2*2;
      ctx.globalAlpha=Math.min(1,sc*1.6);ctx.lineWidth=Math.max(1,2*sc);
      ctx.beginPath();ctx.moveTo(x2,y2);ctx.lineTo(x,y);ctx.stroke();
    }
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
      const zz=S.ziel-s.s;if(zz<1200)dinge.push({a:'ziel',z:zz});
    }else for(const g of (s.gates||[]))dinge.push({a:'tor',g,z:g.z});
    dinge.sort((a,b)=>b.z-a.z);
    const t=performance.now()/1000;let vorn=null;
    for(let i=dinge.length-1;i>=0&&!vorn;i--)if(dinge[i].a==='tor'&&dinge[i].z>0)vorn=dinge[i];   // das nächste Tor zeigt, ob das Schiff hindurchpasst
    if(vorn){this.nahTor=vorn.g;const g=vorn.g;vorn.passt=this.dispX>g.x-SF_TOL&&this.dispX<g.x+g.w+SF_TOL&&this.dispY>g.y-SF_TOL&&this.dispY<g.y+g.h+SF_TOL;}
    for(const d of dinge){
      if(d.z>1200||d.z<0)continue;
      const sc=this.F/(this.F+Math.max(0,d.z)),px=p=>160+(p-160)*sc,lw=Math.max(1.5,5*sc);
      ctx.globalAlpha=Math.min(1,sc*1.9);
      if(d.a==='ring'){                                // Goldring: freiwillig, für den zweiten Stern
        ctx.strokeStyle='#ffd166';ctx.lineWidth=lw*1.2;
        ctx.beginPath();ctx.arc(px(d.g.x),px(d.g.y),d.g.r*sc,0,6.283);ctx.stroke();
        ctx.fillStyle='rgba(255,209,102,.18)';ctx.fill();continue;}
      if(d.a==='kapsel'){                              // Schild-Kapsel: grünes Kreuz im Kreis, +1 Schild
        const x=px(d.g.x),y=px(d.g.y),r=d.g.r*sc;
        ctx.fillStyle='rgba(123,224,168,.25)';ctx.beginPath();ctx.arc(x,y,r*1.3,0,6.283);ctx.fill();
        ctx.strokeStyle='#7be0a8';ctx.lineWidth=lw;ctx.beginPath();ctx.arc(x,y,r,0,6.283);ctx.stroke();
        ctx.fillStyle='#7be0a8';ctx.fillRect(x-r*0.55,y-r*0.16,r*1.1,r*0.32);ctx.fillRect(x-r*0.16,y-r*0.55,r*0.32,r*1.1);continue;}
      if(d.a==='ast'){this.asteroid(ctx,px(d.g.x),px(d.g.y),d.g.r*sc,d.f,t*0.4+d.i);
        const a=sfAstPos(d.o,L,d.o.s);   // Warnring: Dieser Brocken trifft, wenn das Schiff bleibt, wo es ist
        if(d.z<650&&Math.hypot(this.dispX-a.x,this.dispY-a.y)<a.r+SF_SCHIFF_R*0.8){ctx.globalAlpha=0.55+0.45*Math.sin(t*14);ctx.strokeStyle='#ff8a5f';ctx.lineWidth=lw*1.3;ctx.beginPath();ctx.arc(px(d.g.x),px(d.g.y),d.g.r*sc*1.25,0,6.283);ctx.stroke();}
        continue;}
      // Sichtbefund: nah färbte der Sog-Hof die ganze Röhre, darum gedämpft
      if(d.a==='loch'){ctx.globalAlpha=Math.min(0.6,sc*1.2);this.loch(ctx,px(d.g.x),px(d.g.y),d.g.R*sc,d.g.kern*sc,t);continue;}
      if(d.a==='ziel'){                                // Ziel: großer Bogen über die ganze Röhre
        const x=px(14),w=292*sc;ctx.strokeStyle='#7be0a8';ctx.lineWidth=lw*2;
        ctx.setLineDash([10*sc,8*sc]);ctx.strokeRect(x,x,w,w);ctx.setLineDash([]);
        ctx.fillStyle='#7be0a8';ctx.font='bold '+Math.max(10,40*sc)+'px system-ui';ctx.textAlign='center';
        ctx.fillText('ZIEL',160,x+30*sc+Math.max(10,40*sc)*0.4);continue;}
      const g=d.g,nah=d.z<140,farbe=d.passt?'#7be0a8':d.hz?'#ffb347':nah?'#ffd166':'#5aa7ff';
      const x=px(g.x),y=px(g.y),w=g.w*sc,h=g.h*sc;
      if(d.passt){ctx.fillStyle='rgba(123,224,168,.3)';ctx.fillRect(x,y,w,h);}
      ctx.strokeStyle=farbe;ctx.lineWidth=lw*3;ctx.globalAlpha*=0.25;ctx.strokeRect(x,y,w,h);   // Schein
      ctx.globalAlpha=Math.min(1,sc*1.9);ctx.lineWidth=d.passt?lw*1.5:lw;ctx.strokeRect(x,y,w,h);
      const e=Math.min(w,h)*0.18;ctx.lineWidth=lw*1.6;ctx.strokeStyle=d.passt?'#c9ffe0':'#ffffff';   // Eckmarken
      [[x,y,1,1],[x+w,y,-1,1],[x,y+h,1,-1],[x+w,y+h,-1,-1]].forEach(([a,b,dx,dy])=>{
        ctx.beginPath();ctx.moveTo(a+dx*e,b);ctx.lineTo(a,b);ctx.lineTo(a,b+dy*e);ctx.stroke();});
      if(d.hz){ctx.fillStyle='#ffb347';ctx.font='bold '+Math.max(9,22*sc)+'px system-ui';ctx.textAlign='center';   // Halbzeit-Tor (Z12)
        ctx.fillText('½',x+w/2,y-4*sc);}
    }
    // Das eben durchflogene Tor rauscht am Rand vorbei: grün geschafft, orange zerbrochen
    for(let i=this.vorbei.length-1;i>=0;i--){const v=this.vorbei[i];v.q+=1/22;if(v.q>=1){this.vorbei.splice(i,1);continue;}
      const k=0.95+v.q*v.q*1.6+v.q*0.3,x=160+(v.x-160)*k,y=160+(v.y-160)*k,w=v.w*k,h=v.h*k,l=v.ok?0:v.q*22;
      ctx.globalAlpha=1-v.q;ctx.lineWidth=5+4*v.q;ctx.strokeStyle=v.ok?'#7be0a8':'#ff8a5f';
      if(v.ok)ctx.strokeRect(x,y,w,h);else{ctx.beginPath();ctx.moveTo(x+w*0.4-l,y-l);ctx.lineTo(x-l,y-l);ctx.lineTo(x-l,y+h*0.4-l);ctx.moveTo(x+w*0.6+l,y-l);ctx.lineTo(x+w+l,y-l);ctx.lineTo(x+w+l,y+h*0.4-l);
        ctx.moveTo(x-l,y+h*0.6+l);ctx.lineTo(x-l,y+h+l);ctx.lineTo(x+w*0.4-l,y+h+l);ctx.moveTo(x+w+l,y+h*0.6+l);ctx.lineTo(x+w+l,y+h+l);ctx.lineTo(x+w*0.6+l,y+h+l);ctx.stroke();}}
    ctx.globalAlpha=1;
    if(s.typ==='P'){                                   // Streckenbalken oben: wie weit noch bis zum Ziel, Halbzeit-Marke
      const S=sfStrecke(L),q=Math.min(1,s.s/S.ziel);
      ctx.fillStyle='rgba(255,255,255,.15)';ctx.fillRect(40,6,240,5);
      ctx.fillStyle='#7be0a8';ctx.fillRect(40,6,240*q,5);
      if(S.hz>=0){const hq=S.tore[S.hz].s/S.ziel;ctx.fillStyle=s.cp?'#ffb347':'rgba(255,179,71,.6)';ctx.fillRect(40+240*hq-1.5,3,3,11);}
    }
    this.schiff(ctx,this.dispX,this.dispY);
  },
  // Z9: Missionen von oben · Kamera folgt · Randpfeil zum Ziel · Richtungen bildschirmfest
  drawRaum(ctx,s,L){
    const K=sfKarte(L),k=320/SF_SICHT,c=this.cam||(this.cam={x:this.dispX,y:this.dispY});
    c.x+=(this.dispX-c.x)*0.15;c.y+=(this.dispY-c.y)*0.15;
    const X=wx=>160+(wx-c.x)*k,Y=wy=>160+(wy-c.y)*k,V=this.V,bw=V.x1-V.x0,bh=V.y1-V.y0,sicht=(x,y,r)=>X(x)>V.x0-r*k-20&&X(x)<V.x1+20+r*k&&Y(y)>V.y0-r*k-20&&Y(y)<V.y1+20+r*k;
    this.himmel(ctx,'raum');
    for(const st of this.stars){                       // zwei Sternebenen mit Parallaxe
      const tief=st.z/930,px=V.x0+(((st.x/320+.5)*bw-c.x*k*(0.2+0.4*tief))%bw+bw)%bw,py=V.y0+(((st.y/320+.5)*bh-c.y*k*(0.2+0.4*tief))%bh+bh)%bh;
      ctx.globalAlpha=0.3+0.5*tief;ctx.fillStyle='#eef2fa';ctx.fillRect(px,py,tief>0.6?2.2:1.2,tief>0.6?2.2:1.2);
    }
    ctx.globalAlpha=1;
    ctx.strokeStyle='rgba(90,167,255,.35)';ctx.lineWidth=2;ctx.setLineDash([6,6]);   // Weltrand (weiche Wand)
    ctx.strokeRect(X(0),Y(0),K.W*k,K.H*k);ctx.setLineDash([]);
    const t=performance.now()/1000,f=s.f;
    K.loch.forEach(o=>{if(sicht(o.x,o.y,o.R))this.loch(ctx,X(o.x),Y(o.y),o.R*k,o.kern*k,t);});
    const so=K.station;                                // Station: drehender Ring mit Lichtern
    this.station(ctx,X(so.x),Y(so.y),SF_STATION_R*k,t,s.hl.length>0);
    const bogen=(x,y,r,q,farbe)=>{ctx.strokeStyle=farbe;ctx.lineWidth=4;ctx.beginPath();ctx.arc(x,y,r,-1.571,-1.571+6.283*q);ctx.stroke();};
    if(s.hk===99&&s.halt>0)bogen(X(so.x),Y(so.y),SF_STATION_R*k+6,s.halt/SF_HALTEN,'#7be0a8');
    K.items.forEach((it,i)=>{
      if(s.iz[i]!==0)return;const p=sfItemPos(K,s,i,f);if(!sicht(p.x,p.y,30))return;
      if(it.art==='kiste')this.kiste(ctx,X(p.x),Y(p.y),1);else this.astronaut(ctx,X(p.x),Y(p.y),1,t+i);
      if(s.hk===i&&s.halt>0)bogen(X(p.x),Y(p.y),20,s.halt/(it.art==='kiste'?SF_HALTEN:SF_HALTEN_ASTRO),'#ffd166');
    });
    K.kom.forEach((cm,i)=>{                            // Komet: Kern, Schweif, Eisbrocken; erledigte verblassen
      const fertig=s.kt[i]>=cm.n,p=sfKom(cm,i,s,f);
      if(!fertig)sfEis(cm,i,s,f).forEach(e=>{if(sicht(e.x,e.y,10)){ctx.fillStyle='#bfefff';ctx.beginPath();ctx.arc(X(e.x),Y(e.y),e.r*k+1,0,6.283);ctx.fill();}});
      if(!sicht(p.x,p.y,120))return;
      const v=Math.hypot(p.vx,p.vy)||1,ux=-p.vx/v,uy=-p.vy/v;
      ctx.globalAlpha=fertig?0.3:1;
      const g=ctx.createLinearGradient(X(p.x),Y(p.y),X(p.x+ux*120),Y(p.y+uy*120));
      g.addColorStop(0,'rgba(159,232,255,.8)');g.addColorStop(1,'rgba(159,232,255,0)');
      ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(X(p.x-uy*18),Y(p.y+ux*18));ctx.lineTo(X(p.x+ux*120),Y(p.y+uy*120));ctx.lineTo(X(p.x+uy*18),Y(p.y-ux*18));ctx.closePath();ctx.fill();
      const kg=ctx.createRadialGradient(X(p.x),Y(p.y),1,X(p.x),Y(p.y),20*k);kg.addColorStop(0,'#ffffff');kg.addColorStop(1,'#9fe8ff');
      ctx.fillStyle=kg;ctx.beginPath();ctx.arc(X(p.x),Y(p.y),20*k,0,6.283);ctx.fill();
      if(!fertig){ctx.fillStyle='#ffffff';ctx.font='bold 10px system-ui';ctx.textAlign='center';ctx.fillText((cm.n-s.kt[i])+'×',X(p.x),Y(p.y)-18);}
      ctx.globalAlpha=1;
    });
    K.ast.forEach((a,i)=>{const p=sfRaumAst(K,a,f);if(sicht(p.x,p.y,p.r))this.asteroid(ctx,X(p.x),Y(p.y),p.r*k,a.form,t*0.5+i);});
    const sx=X(this.dispX),sy=Y(this.dispY);
    s.hl.forEach((i,n)=>{                              // Ladung am Seil, hängt etwas nach (bis 2 Kisten, bis 3 Astronauten)
      const hx=sx-this.kraftX()*6+(n-(s.hl.length-1)/2)*14,hy=sy+24+n%2*6;
      ctx.strokeStyle='#c9b48a';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(sx,sy+6);ctx.lineTo(hx,hy-8);ctx.stroke();
      if(K.items[i].art==='kiste')this.kiste(ctx,hx,hy,0.75);else this.astronaut(ctx,hx,hy,0.75,t+i);
    });
    if(f<s.unv&&Math.floor(t*10)%2)ctx.globalAlpha=0.45;   // nach einem Treffer kurz blinken
    this.schiff(ctx,sx,sy,true);ctx.globalAlpha=1;
    const z=sfZiel(s,L,0);                             // Randpfeil bzw. Puls am Ziel
    if(z){const zx=X(z.x),zy=Y(z.y),farbe=z.art==='station'?'#7be0a8':z.art==='komet'?'#9fe8ff':'#ffd166';
      if(zx<V.x0+14||zx>V.x1-14||zy<V.sy0+14||zy>V.sy1-14){   // Pfeil am Rand des Schirms, unter der Kopfleiste und über den Knöpfen
        const w=Math.atan2(zy-160,zx-160),r=Math.min(((zx>160?V.x1-160:160-V.x0)-14)/Math.abs(Math.cos(w)||1e-6),((zy>160?V.sy1-160:160-V.sy0)-14)/Math.abs(Math.sin(w)||1e-6));
        const ax=160+Math.cos(w)*r,ay=160+Math.sin(w)*r;
        ctx.save();ctx.translate(ax,ay);ctx.rotate(w);ctx.fillStyle=farbe;
        ctx.globalAlpha=0.75+0.25*Math.sin(t*6);
        ctx.scale(1.35,1.35);ctx.beginPath();ctx.moveTo(10,0);ctx.lineTo(-8,-9);ctx.lineTo(-4,0);ctx.lineTo(-8,9);ctx.closePath();ctx.fill();ctx.restore();
      }else{ctx.strokeStyle=farbe;ctx.globalAlpha=0.5+0.4*Math.sin(t*5);ctx.lineWidth=2;
        ctx.beginPath();ctx.arc(zx,zy,26+3*Math.sin(t*5),0,6.283);ctx.stroke();ctx.globalAlpha=1;}
    }
  },
  kraftX(){const f=isHost?this.force():sfKraft([[this.roleOf(myJid),this.myIn]]);return f.dx;},
  station(ctx,x,y,R,t,ruft){                            // Ring mit Speichen, Nabe und Lichtern; trägt das Schiff etwas, leuchtet der Landeplatz
    ctx.fillStyle=ruft?'rgba(123,224,168,'+(0.2+0.1*Math.sin(t*5)).toFixed(3)+')':'rgba(123,224,168,.08)';ctx.beginPath();ctx.arc(x,y,R,0,6.283);ctx.fill();
    ctx.strokeStyle='#33506b';ctx.lineWidth=4;ctx.beginPath();for(let i=0;i<3;i++){const w=t*0.25+i*1.047;ctx.moveTo(x-Math.cos(w)*R,y-Math.sin(w)*R);ctx.lineTo(x+Math.cos(w)*R,y+Math.sin(w)*R);}ctx.stroke();
    ctx.lineWidth=7;ctx.beginPath();ctx.arc(x,y,R,0,6.283);ctx.stroke();ctx.strokeStyle='#7be0a8';ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(x,y,R,0,6.283);ctx.stroke();
    ctx.fillStyle='#22384f';ctx.beginPath();ctx.arc(x,y,R*0.3,0,6.283);ctx.fill();ctx.stroke();
    for(let i=0;i<6;i++){const w=t*0.8+i*1.047;ctx.fillStyle=i%2?'#7be0a8':'#ffffff';ctx.beginPath();ctx.arc(x+Math.cos(w)*R,y+Math.sin(w)*R,2.5,0,6.283);ctx.fill();}
  },
  kiste(ctx,x,y,g){                                     // Platzhalter aus Code (Phase 4: Blender-Bildfolge)
    const a=13*g;ctx.fillStyle='#b8834a';ctx.fillRect(x-a,y-a,2*a,2*a);
    ctx.strokeStyle='#6e4a25';ctx.lineWidth=2;ctx.strokeRect(x-a,y-a,2*a,2*a);
    ctx.beginPath();ctx.moveTo(x-a,y-a);ctx.lineTo(x+a,y+a);ctx.moveTo(x+a,y-a);ctx.lineTo(x-a,y+a);ctx.stroke();
  },
  astronaut(ctx,x,y,g,t){                               // Platzhalter aus Code: Anzug, Helm, winkender Arm (Phase 4: Blender)
    ctx.save();ctx.translate(x,y);ctx.scale(g,g);ctx.rotate(Math.sin(t*0.7)*0.3);
    ctx.fillStyle='#f2f2f2';ctx.strokeStyle='#8a95a8';ctx.lineWidth=1.5;
    ctx.beginPath();ctx.roundRect?ctx.roundRect(-7,-2,14,16,4):ctx.rect(-7,-2,14,16);ctx.fill();ctx.stroke();
    ctx.beginPath();ctx.arc(0,-8,8,0,6.283);ctx.fill();ctx.stroke();
    ctx.fillStyle='#5aa7ff';ctx.beginPath();ctx.arc(1.5,-8.5,4.5,0,6.283);ctx.fill();
    ctx.strokeStyle='#f2f2f2';ctx.lineWidth=3;ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(7,1);ctx.lineTo(13,-6+Math.sin(t*5)*3);ctx.stroke();
    ctx.restore();
  },
  /* Schiff. Röhre: von hinten, neigt sich in die Kurve · Raum: von oben, Nase in Flugrichtung. Nur Bild, das Lenken bleibt direkt (Z10).
     Steuerdüsen: Jede gedrückte Richtung zündet auf der Gegenseite, in der Farbe des Kindes, das sie drückt. */
  schiff(ctx,x,y,raum){
    const s=this.st,t=performance.now()/70,eig=!isHost&&this.flying?sfDruck([[this.rolle||this.roleOf(myJid),this.myIn]]):0,dr=this.flying&&!this.ended?(s.dr||0)|eig:0;
    const dx=(dr&2?1:0)-(dr&1?1:0),dy=(dr&8?1:0)-(dr&4?1:0),F=this.farben||(this.farben=this.duesenFarben());
    let w;if(raum){if(dx||dy){let d=Math.atan2(dx,-dy)-this.kurs;d=Math.atan2(Math.sin(d),Math.cos(d));this.kurs+=d*0.22;}w=this.kurs;}
    else{this.neig+=(dx*0.42-this.neig)*0.22;w=this.neig;}
    const schub=raum?(dx||dy?1.3:0.5):dy<0?1.7:dy>0?0.6:1,fl=(8+3*Math.sin(t)+Math.random()*2)*schub;
    ctx.save();ctx.translate(x,y);
    if(dr){
      for(const [bit,ux,uy] of SF_DUESEN)if(dr&bit)for(const [br,lg,f] of [[5.5,15,F[bit]],[2.5,8,'#ffffff']]){   // Flamme: außen Farbe, innen weiß
        const l=lg*(0.8+Math.random()*0.5);ctx.fillStyle=f;ctx.beginPath();
        ctx.moveTo(ux*15-uy*br,uy*17+ux*br);ctx.lineTo(ux*15+uy*br,uy*17-ux*br);ctx.lineTo(ux*(15+l),uy*(17+l));ctx.closePath();ctx.fill();}
      if(raum&&s.f<s.unv&&Math.floor(t*0.7)%2)ctx.globalAlpha=0.45;}
    ctx.rotate(w);
    ctx.fillStyle='#ffb14a';
    for(const u of [-7,7]){ctx.beginPath();ctx.moveTo(u-3,6);ctx.lineTo(u+3,6);ctx.lineTo(u,8+fl);ctx.closePath();ctx.fill();}
    if(Bild.zeichne(ctx,'st_schiff',0,-5,42,42,-Math.PI/2,'#5aa7ff')){ctx.restore();return;}
    ctx.fillStyle='#cfe0ff';ctx.strokeStyle='#5aa7ff';ctx.lineWidth=1.5;ctx.beginPath();
    ctx.moveTo(0,-13);ctx.lineTo(15,7);ctx.lineTo(5,4);ctx.lineTo(0,8);ctx.lineTo(-5,4);ctx.lineTo(-15,7);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle='#5aa7ff';ctx.beginPath();ctx.moveTo(0,-7);ctx.lineTo(3.5,1);ctx.lineTo(-3.5,1);ctx.closePath();ctx.fill();
    ctx.restore();
  },
  duesenFarben(){                                       // welches Kind lenkt welche Richtung
    const F={1:'#5aa7ff',2:'#5aa7ff',4:'#5aa7ff',8:'#5aa7ff'};
    for(const [jid] of roster){const r=this.roleOf(jid),c=colorOf(jid);for(const b of r==='XY'?[1,2,4,8]:r==='X'?[1,2]:r==='Y'?[4,8]:[SF_BIT[r]])F[b]=c;}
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
    if(!this.ended&&isHost){this.neuVerteilen();return;}
    this.checkReady();},
  destroy(){if(this.raf)cancelAnimationFrame(this.raf);this.raf=0;this.lauf++;
    $('stern-ready').style.display='none';$('stern-ctl').innerHTML='';}
};
$('stern-ready').onclick=()=>gStern.ready();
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
