/* ════════════ SPIEL · FRACHT-WAAGE (gemeinsam · 1–4 · ruhiger Weg reicht) ═════════
   Herkunft: Antigravity-Prototyp v2 (D:\Antigravity\werft_arena_prototypen\games\waage.js,
   13.12.2026, Zero: „ich gebe dir die freie hand die Prototypen zu bauen … Er integriert es dan“).
   Spiellogik, Physik, Kran und Zeichnung von Antigravity; in v16.29 ergänzt: Netzschicht,
   Bot-Anschluss über solo.js, ohne die Stufen-Knöpfe des Prototyps.
   Alle zusammen beladen 5 immer größere Frachtschiffe (6 → 8 → 10 Ladeplätze), reihum je
   ein Container, ohne dass das Schiff zu stark kippt. Breite Container (↔) belegen 2 Plätze,
   hohe (↕) stapeln 2 Stufen und kippeln stärker, Anker beruhigen.
   Netz: Der Host nimmt Züge an und prüft sie an seinem Logik-Zustand; er veröffentlicht nur
   Seed, Mitspieler und die Liste der Züge. Jedes Gerät spielt diese Züge mit Kran und Fall
   selbst nach — waageAblegen ist deterministisch, darum sehen alle dasselbe Schiff. */
const WG_W=640,WG_H=360,WG_MAX_KIPP=23,WG_MAX_H=4;
const WG_STAGES=[
  {nr:1,name:'Küstenschiff',  slots:6, anzahl:6,  duenung:0.4, maxG:3, lang:0, hoch:0, anker:0, gradProM:2.25, maxKipp:23},
  {nr:2,name:'Linienfrachter',slots:8, anzahl:8,  duenung:1.0, maxG:3, lang:2, hoch:0, anker:0, gradProM:1.95, maxKipp:22},
  {nr:3,name:'Hochsee-Kahn',  slots:8, anzahl:9,  duenung:1.7, maxG:4, lang:1, hoch:2, anker:1, gradProM:1.90, maxKipp:21},
  {nr:4,name:'Groß-Frachter', slots:10,anzahl:10, duenung:2.0, maxG:4, lang:2, hoch:2, anker:1, gradProM:1.75, maxKipp:20},
  {nr:5,name:'Werft-Riese',   slots:10,anzahl:12, duenung:2.6, maxG:4, lang:3, hoch:2, anker:1, gradProM:1.85, maxKipp:18}
];

function wgRng(seed){let s=seed>>>0||1;return()=>{s^=s<<13;s>>>=0;s^=s>>17;s>>>=0;return s/4294967296;};}

function waageStage(level){return WG_STAGES[Math.max(0,Math.min(WG_STAGES.length-1,(level||1)-1))];}

// Hebelarm je Slot (nie 0! Bei 6 → -3..-1,+1..+3 · bei 8 → -4..-1,+1..+4 · bei 10 → -5..-1,+1..+5)
function waageArm(s,slots){
  const h=slots/2;
  return s<h?(s-h):(s-h+1);
}

// Geometrie-Layout (symmetrisch um die mittlere Schiffs-Brücke, passt sauber in 640 px)
function waageLayout(slots){
  const h=slots/2;
  const brueckeW=slots>=10?38:44;
  const slotW=slots>=10?46:(slots>=8?52:60);
  const dx=[];
  for(let s=0;s<slots;s++){
    if(s<h){
      const idxVonMitte=h-s;                             // h .. 1
      dx.push(-(brueckeW/2 + (idxVonMitte-0.5)*slotW));
    }else{
      const idxVonMitte=s-h+1;                           // 1 .. h
      dx.push(brueckeW/2 + (idxVonMitte-0.5)*slotW);
    }
  }
  const deckHalb=brueckeW/2+h*slotW+18;
  return{slots,half:h,brueckeW,slotW,dx,deckHalb};
}

function waageKistenListe(level,seed){
  const cfg=waageStage(level);
  const rnd=wgRng(seed+level*173);
  const liste=[];
  // Typ-Markierungen verteilen (nie Lang-Container als allerletzten Not-Stein)
  const rollen=Array(cfg.anzahl).fill('norm');
  let pos=1;
  for(let i=0;i<cfg.lang&&pos<cfg.anzahl-1;i++,pos+=2)rollen[pos]='lang';
  pos=2;
  for(let i=0;i<cfg.hoch&&pos<cfg.anzahl;i++,pos+=2){if(rollen[pos]==='norm')rollen[pos]='hoch';else if(pos+1<cfg.anzahl)rollen[pos+1]='hoch';}
  pos=Math.min(cfg.anzahl-1,3);
  for(let i=0;i<cfg.anker&&pos<cfg.anzahl;i++,pos+=3){if(rollen[pos]==='norm')rollen[pos]='anker';}

  for(let i=0;i<cfg.anzahl;i++){
    const typ=rollen[i];
    if(typ==='lang'){
      liste.push({g:2+Math.floor(rnd()*2),span:2,hoch:1,anker:false});       // Gewicht 2–3, 2 Felder breit
    }else if(typ==='hoch'){
      liste.push({g:2+Math.floor(rnd()*2),span:1,hoch:2,anker:false});       // Gewicht 2–3, 2 Stufen hoch
    }else if(typ==='anker'){
      liste.push({g:2,span:1,hoch:1,anker:true});                            // Stabilisierungs-Anker
    }else{
      liste.push({g:1+Math.floor(rnd()*cfg.maxG),span:1,hoch:1,anker:false});
    }
  }
  return liste;
}

function waageNeu(ids,seed,startLevel){
  const s=seed||Math.floor(Math.random()*1e9);
  const lvl=Math.max(1,Math.min(WG_STAGES.length,startLevel||1));
  const cfg=waageStage(lvl);
  return{
    seed:s,ids:ids.slice(),level:lvl,turnIdx:0,
    slots:cfg.slots,
    hoehen:Array(cfg.slots).fill(0),                     // aktuelle Stapelhöhe je Spalte (0..WG_MAX_H)
    pakete:[],                                           // {slot,y0,span,hoch,g,anker,wer}
    queue:waageKistenListe(lvl,s),
    verladen:0,gesamtVerladen:0,
    moment:0,zielWinkel:0,status:'spiel'                 // 'spiel' | 'schiff_voll' | 'gewonnen' | 'gekippt'
  };
}

// Prüft, ob kiste auf Start-Slot s passt (span=2 bleibt auf einer Brückenseite + braucht ebenes Fundament!)
function waageKannPlatz(hoehen,slots,slot,kiste){
  const span=kiste.span||1,hoch=kiste.hoch||1,half=slots/2;
  if(slot<0||slot+span>slots)return false;
  // Niemals über die Brücke in der Mitte legen!
  if(span===2&&slot<half&&slot+1>=half)return false;
  const h0=hoehen[slot];
  if(h0+hoch>WG_MAX_H)return false;
  if(span===2){
    // Beide Spalten müssen gleich hoch sein (oder max. 0 Unterschied) und unter WG_MAX_H bleiben
    if(hoehen[slot+1]!==h0)return false;
  }
  return true;
}

// Fallback-Regel: Falls für ein 2er-Paket nirgendwo ein exakt ebenes Paar frei ist,
// darf es auf dem höheren der beiden Nachbarplätze aufliegen (verhindert jede Sackgasse!)
function waageGueltigeZuege(st,kiste){
  const k=kiste||st.queue[0];
  if(!k)return[];
  const zuege=[];
  for(let s=0;s<st.slots;s++){
    if(waageKannPlatz(st.hoehen,st.slots,s,k))zuege.push({slot:s,y0:st.hoehen[s]});
  }
  if(zuege.length===0&&(k.span||1)===2){
    const half=st.slots/2;
    for(let s=0;s<st.slots-1;s++){
      if(s<half&&s+1>=half)continue;
      const y0=Math.max(st.hoehen[s],st.hoehen[s+1]);
      if(y0+(k.hoch||1)<=WG_MAX_H)zuege.push({slot:s,y0});
    }
  }
  return zuege;
}

function waageMoment(pakete,slots){
  let m=0,ankerDa=0;
  for(const p of pakete){
    const span=p.span||1,hoch=p.hoch||1;
    // Schwerpunkt horizontal: Mittelwert der belegten Arme
    const arm=span===2?(waageArm(p.slot,slots)+waageArm(p.slot+1,slots))/2:waageArm(p.slot,slots);
    // Schwerpunkt vertikal: höhere Stapel / Turm-Container verstärken Kippmoment spürbar (+16 % je Stufe über Deck)
    const cy=p.y0+hoch*0.5;
    const hoehenFaktor=1+Math.max(0,cy-0.5)*0.16;
    m+=p.g*arm*hoehenFaktor;
    if(p.anker)ankerDa++;
  }
  return m*Math.pow(0.85,ankerDa);
}

function waageWinkelVonMoment(m,level){
  return m*waageStage(level).gradProM;
}

function waageAblegen(st,slot){
  if(st.status!=='spiel')return{ok:false};
  const kiste=st.queue[0];
  if(!kiste)return{ok:false};
  const gueltig=waageGueltigeZuege(st,kiste);
  const treffer=gueltig.find(z=>z.slot===slot);
  if(!treffer)return{ok:false};

  st.queue.shift();
  const wer=st.ids[st.turnIdx];
  const span=kiste.span||1,hoch=kiste.hoch||1;
  const pkt={slot,y0:treffer.y0,span,hoch,g:kiste.g,anker:!!kiste.anker,wer};
  st.pakete.push(pkt);
  for(let k=0;k<span;k++)st.hoehen[slot+k]=treffer.y0+hoch;
  st.verladen++;st.gesamtVerladen++;
  st.moment=waageMoment(st.pakete,st.slots);
  st.zielWinkel=waageWinkelVonMoment(st.moment,st.level);

  const maxKipp=waageStage(st.level).maxKipp||WG_MAX_KIPP;
  const gekippt=Math.abs(st.zielWinkel)>maxKipp;
  if(gekippt){
    st.status='gekippt';
    return{ok:true,kiste:pkt,slot,wer,gekippt:true,winkel:st.zielWinkel};
  }
  if(st.queue.length===0){
    if(st.level>=WG_STAGES.length){
      st.status='gewonnen';
      return{ok:true,kiste:pkt,slot,wer,gewonnen:true,winkel:st.zielWinkel};
    }
    st.status='schiff_voll';
    return{ok:true,kiste:pkt,slot,wer,schiffVoll:true,winkel:st.zielWinkel};
  }
  st.turnIdx=(st.turnIdx+1)%st.ids.length;
  return{ok:true,kiste:pkt,slot,wer,winkel:st.zielWinkel};
}

function waageNaechstesSchiff(st,zielLevel){
  st.level=zielLevel!=null?Math.max(1,Math.min(WG_STAGES.length,zielLevel)):st.level+1;
  const cfg=waageStage(st.level);
  st.slots=cfg.slots;
  st.hoehen=Array(cfg.slots).fill(0);
  st.pakete=[];
  st.queue=waageKistenListe(st.level,st.seed);
  st.verladen=0;st.moment=0;st.zielWinkel=0;
  st.status='spiel';
  st.turnIdx=(st.turnIdx+1)%st.ids.length;
}

// Team-Bot wählt gültigen Ladeplatz nach Charakter (unterstützt 1×1, 2×1 & 1×2!)
function waageBotZug(st,profil,rnd){
  rnd=rnd||Math.random;
  const zuege=waageGueltigeZuege(st);
  if(!zuege.length||!st.queue.length)return 0;
  const k=st.queue[0];
  const bewertet=zuege.map(z=>{
    const test=st.pakete.concat([{slot:z.slot,y0:z.y0,span:k.span||1,hoch:k.hoch||1,g:k.g,anker:!!k.anker}]);
    const w=Math.abs(waageWinkelVonMoment(waageMoment(test,st.slots),st.level));
    return{slot:z.slot,w};
  }).sort((a,b)=>a.w-b.w);
  const maxKipp=waageStage(st.level).maxKipp||WG_MAX_KIPP;
  const sicher=bewertet.filter(x=>x.w<=maxKipp-2.5);
  const pool=sicher.length?sicher:bewertet;
  const fehler=profil.waageFehler!=null?profil.waageFehler:0.15;
  if(pool.length>1&&rnd()<fehler){
    const spreiz=Math.max(2,Math.min(4,Math.floor(pool.length*0.6)));
    const idx=Math.min(pool.length-1,1+Math.floor(rnd()*spreiz));
    return pool[idx].slot;
  }
  return pool[0].slot;
}

/* ── SPIEL-CONTROLLER (Kran-Animation, Schaukel-Physik, 6/8/10-Slot-Rendering) ── */
const WG_KISTEN_COL={1:'#3ddc97',2:'#5aa7ff',3:'#ffb454',4:'#b493ff'};
const WG_UNIT_H=24;

const gWaage={
  title:'⚖️ Fracht-Waage',
  st:null,raf:0,over:false,
  winkel:0,omega:0,kranPx:WG_W/2-54,zielSlot:2,fall:null,
  schiffX:0,auslauf:false,hoverSlot:-1,t0:0,

  L:null,gen:0,logik:null,angewandt:0,gesendet:-1,loop:0,stGen:-1,
  leiter(){return isHost?(myG&&myG.id==='waage'?myG:null):(players['0']&&players['0'].id==='waage'?players['0']:null);},
  zuege(){const L=this.leiter();return (L&&L.zuege)||[];},
  init(){
    this.over=false;this.st=null;this.angewandt=0;this.gesendet=-1;this.stGen=-1;
    if(isHost){
      this.gen++;const seed=Math.floor(Math.random()*1e9);
      this.L={id:'waage',gen:this.gen,seed,ids:orderIds(),zuege:[]};
      this.logik=waageNeu(this.L.ids,seed,1);
      publishG({...this.L,zuege:[]});
    }else publishG({id:'waage',gen:0,zug:null});
    $('wg-info').textContent='Gleich geht es los …';$('wg-stand').innerHTML='';
    this.bindInputs();this.hinweis();
    clearInterval(this.loop);this.loop=setInterval(()=>this.takt(),200);
    if(this.raf)cancelAnimationFrame(this.raf);
    const loop=(ts)=>{this.schrittAnim(ts);this.zeichne(ts);this.raf=requestAnimationFrame(loop);};
    this.raf=requestAnimationFrame(loop);
  },
  // Anzeige-Zustand aus Seed und Mitspielern aufbauen (auf allen Geräten gleich)
  starteAnzeige(L){
    this.st=waageNeu(L.ids,L.seed,1);this.angewandt=0;this.gesendet=-1;this.over=false;this.winkel=0;this.omega=0;
    const z=waageGueltigeZuege(this.st);
    this.zielSlot=z.length?z[0].slot:0;
    this.kranPx=this.paketCenterX(this.zielSlot,this.st.queue[0]);
    this.fall=null;this.schiffX=0;this.auslauf=false;this.hoverSlot=-1;
    this.t0=performance.now();Saft.reset();this.updateHud();
  },
  takt(){
    const L=this.leiter();if(!L||!L.ids)return;
    if(!this.st||this.stGen!==L.gen){this.stGen=L.gen;this.starteAnzeige(L);}
    if(isHost)this.leite();
    this.nachspielen();
    this.updateHud();
  },
  // Host: Zug des Spielers am Zug annehmen; wer den Raum verlassen hat, dessen Platz zieht die Werft sicher
  leite(){
    const lg=this.logik;if(!lg||lg.status!=='spiel')return;
    const wer=lg.ids[lg.turnIdx];
    const g=players[wer];
    if(wer!==myJid&&wer!=='bot'&&g&&g.id==='waage'&&g.gen===this.L.gen&&g.zug&&g.zug.n===this.L.zuege.length)this.annehmen(wer,g.zug.slot);
    else if(wer!=='bot'&&!roster.some(([j])=>j===wer))this.annehmen(wer,waageBotZug(lg,{waageFehler:0}));
  },
  annehmen(wer,slot){
    const lg=this.logik;if(!lg||lg.status!=='spiel'||lg.ids[lg.turnIdx]!==wer)return false;
    if(!waageGueltigeZuege(lg).some(z=>z.slot===slot))return false;
    const erg=waageAblegen(lg,slot);if(!erg.ok)return false;
    if(erg.schiffVoll)waageNaechstesSchiff(lg);
    this.L.zuege.push({slot,wer});
    publishG({...this.L,zuege:this.L.zuege.slice()});
    return true;
  },
  // alle: noch nicht gezeigte Züge der Reihe nach mit Kran und Fall nachspielen
  nachspielen(){
    if(!this.st||this.fall||this.auslauf||this.over||this.st.status!=='spiel')return;
    const Z=this.zuege();
    if(this.angewandt<Z.length)this.waehleSlot(Z[this.angewandt].slot);
  },
  // eigener Tipp: Host nimmt direkt an, Mitspieler senden den Wunsch
  tippeSlot(s){
    if(!this.kannLegen())return;
    const k=this.st.queue[0];if(!k)return;
    if(!waageGueltigeZuege(this.st,k).some(z=>z.slot===s)){Klang.daneben();toast('Hier passt dieser Container nicht hin!');return;}
    const n=this.zuege().length;if(this.gesendet===n)return;this.gesendet=n;
    if(isHost)this.annehmen(myJid,s);
    else publishG({id:'waage',gen:this.leiter().gen,zug:{n,slot:s}});
  },

  layout(){return waageLayout(this.st?this.st.slots:6);},

  paketCenterX(slot,kiste){
    const L=this.layout();
    const span=(kiste&&kiste.span)||1;
    if(span===2&&slot+1<L.slots)return WG_W/2+(L.dx[slot]+L.dx[slot+1])/2;
    return WG_W/2+L.dx[Math.max(0,Math.min(L.slots-1,slot))];
  },

  naechsterGueltigerSlot(xPx){
    const zuege=waageGueltigeZuege(this.st);
    if(!zuege.length)return -1;
    const k=this.st.queue[0];
    let best=zuege[0].slot,bd=1e9;
    for(const z of zuege){
      const cx=this.paketCenterX(z.slot,k);
      const d=Math.abs(xPx-cx);
      if(d<bd){bd=d;best=z.slot;}
    }
    return best;
  },

  bindInputs(){
    this.bindKeys();                                   // fein A11: Tasten bei jedem Start neu, destroy() meldet sie ab
    const cv=$('wg-cv');if(!cv||cv.dataset.bound)return;
    cv.dataset.bound='1';
    const xVonEvent=e=>{
      const r=cv.getBoundingClientRect();
      return(e.clientX-r.left)*(WG_W/r.width);
    };
    cv.addEventListener('pointermove',e=>{
      if(!this.kannLegen()){this.hoverSlot=-1;return;}
      const s=this.naechsterGueltigerSlot(xVonEvent(e));
      if(s>=0){this.hoverSlot=s;this.zielSlot=s;}
    });
    cv.addEventListener('pointerleave',()=>{this.hoverSlot=-1;});
    cv.addEventListener('pointerdown',e=>{
      if(!this.kannLegen())return;
      const s=this.naechsterGueltigerSlot(xVonEvent(e));
      if(s>=0)this.tippeSlot(s);
    });
  },
  // fein A11 (Betatest #14): vorher hing der Tasten-Hörer hinter dem Guard cv.dataset.bound; destroy() meldet
  // ihn ab, also war ab dem Rückspiel die Tastatur tot. Jetzt eigene Anmeldung, Muster leucht.js bindKeys().
  bindKeys(){
    if(this._onKey)return;
    this._onKey=e=>{
      if(game!==gWaage||!this.kannLegen())return;
      const zuege=waageGueltigeZuege(this.st).map(z=>z.slot);
      if(!zuege.length)return;
      if(e.key==='ArrowLeft'){
        const idx=zuege.indexOf(this.zielSlot);
        this.zielSlot=zuege[Math.max(0,(idx<0?0:idx)-1)];e.preventDefault();
      }else if(e.key==='ArrowRight'){
        const idx=zuege.indexOf(this.zielSlot);
        this.zielSlot=zuege[Math.min(zuege.length-1,(idx<0?0:idx)+1)];e.preventDefault();
      }else if(e.key===' '||e.key==='Enter'){
        if(zuege.includes(this.zielSlot))this.tippeSlot(this.zielSlot);
        else this.tippeSlot(zuege[0]);
        e.preventDefault();
      }
    };
    window.addEventListener('keydown',this._onKey);
  },

  kannLegen(){return !this.over&&!this.fall&&!this.auslauf&&this.st&&this.st.status==='spiel'&&this.angewandt===this.zuege().length&&this.st.ids[this.st.turnIdx]===myJid;},

  waehleSlot(s){
    if(this.fall||this.auslauf||this.over||this.st.status!=='spiel')return;
    const k=this.st.queue[0];if(!k)return;
    const treffer=waageGueltigeZuege(this.st,k).find(z=>z.slot===s);
    if(!treffer){Klang.daneben();toast('Hier passt dieser Container nicht hin!');return;}
    this.zielSlot=s;
    this.fall={slot:s,y0:treffer.y0,kiste:k,y:82,vy:0,phase:'fahren'};
    Klang.tipp();
  },

  kisteAufgesetzt(slot){
    const erg=waageAblegen(this.st,slot);
    if(!erg.ok)return;
    this.angewandt++;
    const k=erg.kiste;
    const arm=k.span===2?(waageArm(slot,this.st.slots)+waageArm(slot+1,this.st.slots))/2:waageArm(slot,this.st.slots);
    this.omega+=arm*k.g*(this.st.slots>=10?0.18:0.28);
    const fx=this.paketCenterX(slot,k),fy=242-(k.y0+k.hoch)*WG_UNIT_H;
    Saft.funken(fx,fy,k.anker?'#ffd166':(WG_KISTEN_COL[k.g]||'#5aa7ff'),15,3.2,24);
    if(erg.gekippt){
      Klang.kippen();Saft.schuettel(7);
      this.over=true;BotFig.pech(erg.wer);this.updateHud();
      setTimeout(()=>{
        if(game!==gWaage)return;
        if((typeof soloAllein!=='undefined'&&soloAllein)){                      // v16.55: allein „du“ und Bestmarke Container
          const n=this.st.gesamtVerladen-1,b=alleinBestmarke('container',n,x=>x+' Container');
          showOverlay('✨ Fast! Schiff geschaukelt!','Du hast '+n+' Container sicher verladen (Schiff '+this.st.level+' von '+WG_STAGES.length+'). '+b.text,'🔁 Noch mal');
          return;}
        showOverlay('✨ Fast! Schiff geschaukelt!',
          `Zusammen ${this.st.gesamtVerladen-1} Container sicher verladen (Schiff ${this.st.level}\u00A0von\u00A0${WG_STAGES.length}).`,
          '🔁 Nochmal zusammen!');
      },950);
      return;
    }
    Klang.container();
    if(erg.gewonnen){
      Klang.punkt();Saft.funken(WG_W/2,210,'#ffd166',38,5,38);
      this.over=true;this.updateHud();BotFig.reagiere('jubel',2200);
      setTimeout(()=>{
        if(game!==gWaage)return;
        if((typeof soloAllein!=='undefined'&&soloAllein)){
          const n=this.st.gesamtVerladen,b=alleinBestmarke('container',n,x=>x+' Container');
          showOverlay(`🏆 Alle ${WG_STAGES.length} Schiffe sicher im Hafen!`,`Du hast ${n} Container perfekt ausbalanciert! `+b.text,'🔁 Noch mal');
          return;}
        showOverlay(`🏆 Alle ${WG_STAGES.length} Schiffe sicher im Hafen!`,
          `Zusammen ${this.st.gesamtVerladen} Container perfekt ausbalanciert!`,
          '🔁 Nochmal zusammen!');
      },900);
      return;
    }
    if(erg.schiffVoll){
      Klang.horn();Saft.funken(WG_W/2,220,'#3ddc97',26,4.2,32);
      BotFig.reagiere('jubel',1600);
      this.auslauf=true;
      const nextCfg=waageStage(this.st.level+1);
      toast(`🚢 Schiff ${this.st.level} voll! Nächstes: ${nextCfg.name} (${nextCfg.slots} Plätze) …`);
      this.updateHud();
      setTimeout(()=>{
        if(game!==gWaage||this.over)return;
        waageNaechstesSchiff(this.st);
        const z=waageGueltigeZuege(this.st);
        this.zielSlot=z.length?z[0].slot:0;
        this.winkel=0;this.omega=0;this.schiffX=-WG_W*0.8;this.auslauf=false;
        this.updateHud();
      },1350);
      return;
    }
    // Falls nächstes Paket ein 2er ist, sicherstellen, dass zielSlot gültig ist
    const z=waageGueltigeZuege(this.st);
    if(z.length&&!z.some(x=>x.slot===this.zielSlot))this.zielSlot=z[0].slot;
    this.updateHud();
  },

  // fein (Malpunkt, Tafel 14): Hinweis je Gerät ohne „·“ als Trenner (der Text in shell.html wird hier überschrieben)
  hinweis(){const g=$('g-waage'),h=g&&g.querySelector&&g.querySelector('.hint');if(!h)return;
    const pc=typeof matchMedia==='function'&&matchMedia('(hover: hover) and (pointer: fine)').matches;
    h.textContent=(pc?'← → wählt den Platz, die Leertaste lässt los. Klicken geht auch.':'Tippe links oder rechts der Brücke.')
      +' ↔ belegt 2 Plätze. ↕ stapelt 2 hoch, das kippelt mehr.';},
  updateHud(){
    if(!this.st)return;
    const st=this.st,cfg=waageStage(st.level);
    const wer=st.ids[st.turnIdx];
    // fein C3: Neigung färbt sich wie die Libelle (Anteil an maxKipp: unter 55 % Mint, bis 82 % Gold, darüber warmes Orange, nie Rot);
    // Schwellen als Anteil, weil maxKipp je Schiff 18–23° ist (bei 23° also ab 12,7° Gold, ab 18,9° Orange)
    const kq=Math.abs(st.zielWinkel)/(cfg.maxKipp||WG_MAX_KIPP),kf=kq<0.55?'#3ddc97':(kq<0.82?'#ffd166':'#ff8a5f');
    $('wg-stand').innerHTML=
      `<span class="lf-pill">🚢 <b>${cfg.name}</b>,&nbsp;Schiff ${st.level}&nbsp;von&nbsp;${WG_STAGES.length}</span>`+
      `<span class="lf-pill">📦 <b>${st.verladen}</b>/${cfg.anzahl}</span>`+
      `<span class="lf-pill" id="wg-neigung" style="border-color:${kf};color:${kf}">⚖️ <b>${Math.round(Math.abs(st.zielWinkel))}°</b>/${cfg.maxKipp}°</span>`;
    const k=st.queue[0];
    const kTyp=k?(k.span===2?' (breit: 2 Plätze!)':(k.hoch===2?' (Turm: 2 hoch!)':(k.anker?' (Anker: stabilisiert!)':''))):'';
    if(this.over)$('wg-info').textContent='';
    else if(this.auslauf)$('wg-info').textContent=`${cfg.name} sticht in See!`;
    else if(wer===myJid)$('wg-info').textContent=`Tippe einen Ladeplatz links oder rechts der Brücke${kTyp}`;
    else $('wg-info').textContent=nameOf(wer)+' steuert den Kran …';
  },

  schrittAnim(ts){
    if(!this.st)return;
    const t=(ts-this.t0)/1000,cfg=waageStage(this.st.level);
    const k=this.fall?this.fall.kiste:this.st.queue[0];
    const zielPx=this.paketCenterX(this.fall?this.fall.slot:this.zielSlot,k);
    this.kranPx+=(zielPx-this.kranPx)*0.24;
    if(this.auslauf)this.schiffX+=8.2;
    else this.schiffX+=(0-this.schiffX)*0.12;
    const welle=Math.sin(t*1.6)*cfg.duenung;
    const ziel=this.st.status==='gekippt'?(this.st.zielWinkel>0?38:-38):(this.st.zielWinkel+welle);
    this.omega+=(ziel-this.winkel)*0.075;
    this.omega*=0.84;
    this.winkel+=this.omega;
    if(this.fall){
      if(this.fall.phase==='fahren'){
        if(Math.abs(this.kranPx-zielPx)<4){this.kranPx=zielPx;this.fall.phase='fallen';}
      }else{
        this.fall.vy+=0.95;this.fall.y+=this.fall.vy;
        const zielY=258-this.fall.y0*WG_UNIT_H;
        if(this.fall.y>=zielY){
          const s=this.fall.slot;this.fall=null;
          this.kisteAufgesetzt(s);
        }
      }
    }
  },

  zeichneKiste(ctx,cx,bottomY,k,slotW,alpha){
    const span=k.span||1,hoch=k.hoch||1;
    const w=span*slotW-8,h=hoch*WG_UNIT_H-3;
    const col=k.anker?'#ffd166':(WG_KISTEN_COL[k.g]||'#5aa7ff');
    ctx.save();if(alpha!=null)ctx.globalAlpha=alpha;
    ctx.fillStyle=col;ctx.strokeStyle='#0a1322';ctx.lineWidth=2;
    ctx.beginPath();ctx.roundRect(cx-w/2,bottomY-h,w,h,5);ctx.fill();ctx.stroke();
    // Rippen
    ctx.strokeStyle='rgba(255,255,255,0.22)';ctx.lineWidth=1.4;
    const nRip=span===2?5:3;
    for(let i=1;i<=nRip;i++){
      const rx=cx-w/2+(w/(nRip+1))*i;
      ctx.beginPath();ctx.moveTo(rx,bottomY-h+4);ctx.lineTo(rx,bottomY-4);ctx.stroke();
    }
    ctx.fillStyle='#09131c';ctx.font=`900 ${slotW<48?12:14}px system-ui,sans-serif`;
    ctx.textAlign='center';ctx.textBaseline='middle';
    const label=k.anker?('⚓'+k.g):(span===2?('↔ '+k.g):(hoch===2?('↕ '+k.g):String(k.g)));
    ctx.fillText(label,cx,bottomY-h/2+1);
    ctx.restore();
  },

  zeichne(ts){
    const cv=$('wg-cv');if(!cv||!this.st)return;
    const ctx=cv.getContext('2d'),st=this.st,t=(ts-this.t0)/1000;
    const L=this.layout();
    ctx.save();Saft.ruckAnwenden(ctx);

    // 1. Hafen-Hintergrund
    const bg=ctx.createLinearGradient(0,0,0,WG_H);
    bg.addColorStop(0,'#0b1122');bg.addColorStop(0.76,'#15213c');bg.addColorStop(1,'#0d2747');
    ctx.fillStyle=bg;ctx.fillRect(0,0,WG_W,WG_H);

    // 2. Gleichgewichts-Libelle (Mint → Gold → warmes Orange, kein Rot)
    const lx=WG_W/2,ly=22,lw=206;
    ctx.fillStyle='rgba(15,22,38,0.82)';ctx.strokeStyle='rgba(90,167,255,0.3)';ctx.lineWidth=1.5;
    ctx.beginPath();ctx.roundRect(lx-lw/2,ly-10,lw,20,10);ctx.fill();ctx.stroke();
    ctx.fillStyle='rgba(61,220,151,0.38)';ctx.fillRect(lx-14,ly-6,28,12);
    const maxKipp=waageStage(st.level).maxKipp||WG_MAX_KIPP;
    const ratio=Math.max(-1,Math.min(1,this.winkel/maxKipp));
    const bx=lx+ratio*(lw/2-11);
    const bCol=Math.abs(ratio)<0.55?'#3ddc97':(Math.abs(ratio)<0.82?'#ffd166':'#ff8a5f');
    Saft.leucht(ctx,bCol,10,()=>{ctx.fillStyle=bCol;ctx.beginPath();ctx.arc(bx,ly,7,0,7);ctx.fill();});

    // Vorschau nächste Kiste oben rechts
    if(st.queue.length>1){
      const nk=st.queue[1];
      ctx.fillStyle='rgba(20,26,41,0.86)';ctx.strokeStyle='rgba(53,65,96,0.9)';ctx.lineWidth=1;
      ctx.beginPath();ctx.roundRect(WG_W-126,8,116,40,10);ctx.fill();ctx.stroke();
      ctx.fillStyle='#7d8db0';ctx.font='600 10px system-ui,sans-serif';ctx.textAlign='left';
      ctx.fillText('DANACH:',WG_W-118,21);
      const nCol=nk.anker?'#ffd166':(WG_KISTEN_COL[nk.g]||'#5aa7ff');
      ctx.fillStyle=nCol;ctx.font='800 13px system-ui,sans-serif';
      ctx.fillText((nk.anker?'⚓ ':'')+'Gew. '+nk.g,WG_W-118,38);
      // fein C3 (Betatest 2A): Mini-Form statt Text-Kürzel, breit = 2 Kästchen nebeneinander, Turm = 2 übereinander
      const mb=13,mh=10,sp=nk.span===2?2:1,ho=nk.hoch===2?2:1,mx=WG_W-18-sp*mb,my=43-ho*mh;
      ctx.strokeStyle='#0a1322';ctx.lineWidth=1.5;
      for(let i=0;i<sp;i++)for(let j=0;j<ho;j++){ctx.fillStyle=nCol;ctx.beginPath();ctx.roundRect(mx+i*mb,my+j*mh,mb-1,mh-1,2);ctx.fill();ctx.stroke();}
      if(sp===2||ho===2){ctx.fillStyle='#7d8db0';ctx.font='700 11px system-ui,sans-serif';ctx.textAlign='right';
        ctx.fillText(sp===2?'↔':'↕',mx-4,40);ctx.textAlign='left';}
    }

    // 3. Kran-Schiene + Laufkatze + aktuelle Kiste
    ctx.fillStyle='#24304c';ctx.fillRect(36,52,WG_W-72,7);
    const kx=this.kranPx,aktivCol=colorOf(st.ids[st.turnIdx]);
    ctx.fillStyle=aktivCol;ctx.beginPath();ctx.roundRect(kx-20,46,40,17,6);ctx.fill();
    const curK=this.fall?this.fall.kiste:st.queue[0];
    if(this.fall){
      ctx.strokeStyle='#cbd5e1';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(kx,63);ctx.lineTo(kx,this.fall.y-(curK.hoch||1)*WG_UNIT_H);ctx.stroke();
      this.zeichneKiste(ctx,kx,this.fall.y,curK,L.slotW,1);
    }else if(curK&&st.status==='spiel'&&!this.auslauf){
      const hK=(curK.hoch||1)*WG_UNIT_H;
      ctx.strokeStyle='#cbd5e1';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(kx,63);ctx.lineTo(kx,78);ctx.stroke();
      this.zeichneKiste(ctx,kx,78+hK,curK,L.slotW,1);
      if(this.kannLegen()){
        ctx.save();ctx.strokeStyle='rgba(90,167,255,0.22)';ctx.lineWidth=2;ctx.setLineDash([5,6]);
        ctx.beginPath();ctx.moveTo(kx,78+hK+2);ctx.lineTo(kx,256);ctx.stroke();ctx.restore();
      }
    }

    // 4. Frachtschiff (dreht sich um die mittlere Brücke!)
    ctx.save();
    ctx.translate(WG_W/2+this.schiffX,276);
    ctx.rotate(this.winkel*Math.PI/180);

    // Schiffs-Brücke exakt in der Mitte (sichtbarer Drehpunkt — kein Mittelfeld!)
    const bw=L.brueckeW-6;
    ctx.fillStyle='#243554';ctx.strokeStyle='#5aa7ff';ctx.lineWidth=1.8;
    ctx.beginPath();ctx.roundRect(-bw/2,-56,bw,46,6);ctx.fill();ctx.stroke();
    ctx.fillStyle='#93c5fd';ctx.fillRect(-bw/2+6,-48,bw-12,10);
    ctx.fillStyle='#ffd166';ctx.fillRect(-2.5,-68,5,12);
    ctx.beginPath();ctx.arc(0,-70,3.2,0,7);ctx.fill();

    // Ladeplätze auf Deck markieren + gültiges Hover-Ziel hervorheben
    const aktiveSpan=(curK&&curK.span)||1;
    const zuege=this.kannLegen()?waageGueltigeZuege(st):[];
    const aktivTreffer=zuege.find(z=>z.slot===this.zielSlot);
    for(let s=0;s<L.slots;s++){
      const sx=L.dx[s];
      const markiert=aktivTreffer&&(s===aktivTreffer.slot||(aktiveSpan===2&&s===aktivTreffer.slot+1));
      ctx.fillStyle=markiert?'rgba(90,167,255,0.24)':'rgba(255,255,255,0.04)';
      ctx.strokeStyle=markiert?'#5aa7ff':'rgba(125,141,176,0.22)';
      ctx.lineWidth=markiert?2:1;
      ctx.beginPath();ctx.roundRect(sx-(L.slotW-8)/2,-32,L.slotW-8,22,4);ctx.fill();ctx.stroke();
      // Höhen-Punkte (0..4)
      for(let p=0;p<WG_MAX_H;p++){
        ctx.fillStyle=p<st.hoehen[s]?'#ffd166':'rgba(234,240,251,0.16)';
        ctx.beginPath();ctx.arc(sx-9+p*6,-4,2,0,7);ctx.fill();
      }
    }

    // Geister-Umriss für breites/hohes Paket auf dem Zielplatz
    if(aktivTreffer&&curK){
      const cx=aktiveSpan===2?(L.dx[aktivTreffer.slot]+L.dx[aktivTreffer.slot+1])/2:L.dx[aktivTreffer.slot];
      const by=-10-aktivTreffer.y0*WG_UNIT_H;
      this.zeichneKiste(ctx,cx,by,curK,L.slotW,0.26);
    }

    // Gestapelte Pakete zeichnen
    for(const p of st.pakete){
      const cx=(p.span===2)?(L.dx[p.slot]+L.dx[p.slot+1])/2:L.dx[p.slot];
      const by=-10-p.y0*WG_UNIT_H;
      this.zeichneKiste(ctx,cx,by,p,L.slotW,1);
    }

    // Schiffsrumpf (skaliert sauber für 6 / 8 / 10 Plätze!)
    const dh=L.deckHalb;
    ctx.fillStyle='#1f2d47';ctx.strokeStyle='#5aa7ff';ctx.lineWidth=2;
    ctx.beginPath();
    ctx.moveTo(-dh,-10);ctx.lineTo(dh,-10);ctx.lineTo(dh-28,34);ctx.lineTo(-dh+28,34);ctx.closePath();
    ctx.fill();ctx.stroke();
    ctx.fillStyle='#ff8a5f';ctx.fillRect(-dh+12,-10,(dh-12)*2,5);
    ctx.fillStyle='#ffd166';
    const nBul=L.slots>=10?8:6;
    for(let i=0;i<nBul;i++){
      const px=-dh+48+((dh*2-96)/(nBul-1))*i;
      ctx.beginPath();ctx.arc(px,12,4,0,7);ctx.fill();
    }
    ctx.restore();

    // 5. Hafenwasser
    const wat=ctx.createLinearGradient(0,288,0,WG_H);
    wat.addColorStop(0,'rgba(26,76,128,0.82)');wat.addColorStop(1,'rgba(8,20,38,0.98)');
    ctx.fillStyle=wat;ctx.fillRect(0,288,WG_W,WG_H-288);
    ctx.strokeStyle='rgba(125,211,252,0.4)';ctx.lineWidth=2;
    ctx.beginPath();
    for(let x=0;x<=WG_W;x+=16){
      const wy=288+Math.sin(x*0.035+t*2.4)*3;
      if(x===0)ctx.moveTo(x,wy);else ctx.lineTo(x,wy);
    }
    ctx.stroke();

    Saft.zeichne(ctx,1,WG_W,WG_H);
    ctx.restore();
  },

  destroy(){
    cancelAnimationFrame(this.raf);this.raf=0;clearInterval(this.loop);this.loop=0;
    if(this._onKey){window.removeEventListener('keydown',this._onKey);this._onKey=null;}
  }
};

registerGame('waage',gWaage);
