/* ════════════ SPIEL · BOJEN-WURF (1–4 · reihum · ruhiger Weg reicht) ═══════════════
   Herkunft: Antigravity-Prototyp v1 (D:\Antigravity\werft_arena_prototypen\games\bojen.js,
   13.12.2026, Zero: „ich gebe dir die freie hand die Prototypen zu bauen … Er integriert es dan“).
   Physik, Bojen, Wind, Pfähle und Zeichnung von Antigravity; in v16.30 ergänzt: Netzschicht,
   Bot-Anschluss über solo.js, größeres Feld.
   Werft-Bucht bei Abendrot: Ziehen und Loslassen wirft Wasserballons im Bogen über Pfähle bei
   Seitenwind auf schwimmende Bojen. Gelb +1, Gold +2.
   Ausbau Phase 2 (15.12.2026, Zero Z21–Z23, Entwurf _arbeit/bojen/ENTWURF.md):
   · Level 0 „Freies Spiel“: zwei Stege wie früher, Bojen spiegelgleich um die Mitte, die Runde
     wird zu Ende geworfen, Gleichstand → Elfmeterschießen. Ziel 5, höchstens 8 Runden.
   · Buchten (Level 1 …): alle werfen vom linken Steg. Allein (Solo) mit Ballon-Vorrat B, Ziel Z,
     Sterne: ★ Ziel · ★★ + Trickwurf · ★★★ + höchstens B3 Ballons. Mehrspieler: Ziel/Runden je
     Spielerzahl, Trick-Boje +1 (Trick-Bonus), Runde zu Ende werfen, Elfmeterschießen.
   Netz wie Fracht-Waage: Der Host prüft jeden Wurf an seinem Logik-Zustand (Tempo begrenzt)
   und veröffentlicht Seed, Level, Mitspieler und die Wurfliste; jedes Gerät spielt die Würfe
   mit Flugbahn nach. Jeder Zustand ist f(Seed, Level, Wurfliste), nie der Uhr. */
const BJ_W=640,BJ_H=360,BJ_WASSER=288,BJ_G=0.28,BJ_ZIEL=5,BJ_MAX_RUNDEN=8,BJ_MAX_V=13.2;
// Bucht-Karten im Mehrspieler: Ziel und Runden je Spielerzahl (Entwurf §4), Elfmeter höchstens 6 Runden
const BJ_MP_ZIEL=[0,5,8,7,6],BJ_MP_RUNDEN=[0,8,10,9,8],BJ_ELF_RUNDEN=6;
// Kampagne (Entwurf §2). bojen: x, gold (+2, kleiner), trick (Trick-Boje: ★★ im Solo, +1 im Mehrspieler).
// wind: [von,bis] je Wurf in 0,5er-Schritten (gleich = fest). pfahl: {x,h}. B/Z/B3: Ballons, Ziel, Meisterwurf.
// Eingestellt nach _tests/bojen_kampagne_test.js (Zielwerte Entwurf §5).
const BJ_LEVEL=[
  {name:'Freies Spiel',kapitel:'Freies Spiel',frei:true},
  {name:'Erster Wurf',kapitel:'Bucht 1 · Heimathafen',aufgabe:'Triff die Gold-Boje',
   wind:[0,0],bojen:[{x:190},{x:240},{x:300,gold:1,trick:1}],pfahl:[],B:12,Z:5,B3:7},
  {name:'Leichte Brise',kapitel:'Bucht 1 · Heimathafen',aufgabe:'Triff die ferne Boje',
   wind:[1.5,1.5],bojen:[{x:210},{x:270},{x:400,trick:1}],pfahl:[],B:12,Z:5,B3:7},
  {name:'Der erste Pfahl',kapitel:'Bucht 1 · Heimathafen',aufgabe:'Wirf über den Pfahl',
   wind:[-1,1],bojen:[{x:195},{x:250},{x:390,trick:1}],pfahl:[{x:330,h:45}],B:16,Z:4,B3:8},
];
const bojeLevel=lv=>BJ_LEVEL[lv|0]||BJ_LEVEL[0];

// Gemeinsamer Physik-Schritt (Simulation + Vorschau nutzen exakt dieselbe Formel!)
// Echter Luftwiderstand relativ zum Wind → sanftes Abbremsen/Mittragen, nie unnatürliches Rückwärtsfliegen.
function bojeStep(x,y,vx,vy,wind){
  const windVx=(wind||0)*1.35;
  const nvx=vx+(windVx-vx)*0.0085;
  const nvy=vy-vy*0.004+BJ_G;
  return{x:x+nvx,y:y+nvy,vx:nvx,vy:nvy};
}

function bjRng(seed){let s=seed>>>0||1;return()=>{s^=s<<13;s>>>=0;s^=s>>17;s^=s<<5;s>>>=0;return s/4294967296;};}

// Freies Spiel: 2 normale Bojen (+1) + 1 Gold-Boje (+2), Zonen spiegelgleich um die Mitte (Z23, Befund B3)
function bojeErzeugeBojen(runde,seed){
  const rnd=bjRng(seed+runde*97);
  const bojen=[];
  const zonen=[[180,260],[280,360],[380,460]];
  const goldIdx=Math.floor(rnd()*3);
  zonen.forEach(([a,b],i)=>{
    const gold=i===goldIdx;
    bojen.push({
      id:i,x:Math.round(a+rnd()*(b-a)),baseY:BJ_WASSER-6,
      r:gold?14:18,pkt:gold?2:1,gold,phase:rnd()*Math.PI*2,weg:false
    });
  });
  // Ab Runde 2: 1 Hafen-Pfahl um die Mitte (mit Sicherheitsabstand zu Bojen)
  const hindernis=[];
  if(runde>=2){
    let hx=Math.round(290+rnd()*40);
    for(let tries=0;tries<10;tries++){
      if(bojen.every(b=>Math.abs((hx+10)-b.x)>=36))break;
      hx=Math.round(230+rnd()*160);
    }
    const hh=48+Math.floor(rnd()*34);
    hindernis.push({x:hx,y:BJ_WASSER-hh,w:20,h:hh+16});
  }
  return{bojen,hindernis};
}
// Bucht: Bojen nach der Leveltabelle; ab dem zweiten Satz leicht versetzt (Seed + Satznummer)
function bojeBuchtBojen(L,seed,satz){
  const rnd=bjRng(seed+satz*131+7);
  return L.bojen.map((d,i)=>{
    const j=satz?Math.round((rnd()*2-1)*(d.trick&&L.pfahl.length?6:14)):0;
    return{id:satz*10+i,x:d.x+j,baseY:BJ_WASSER-6,r:d.gold?14:18,pkt:d.gold?2:1,gold:!!d.gold,trick:!!d.trick,
      phase:rnd()*Math.PI*2,weg:false};
  });
}
function bojeWindFuer(L,seed,n){
  const a=L.wind[0],b=L.wind[1];if(a===b)return a;
  return Math.round((a+bjRng(seed+n*7919+3)()*(b-a))*2)/2;
}

function bojeNeu(ids,seed,lv){
  const s=seed||Math.floor(Math.random()*1e9);
  const L=bojeLevel(lv);
  const pkt={};ids.forEach(j=>pkt[j]=0);
  const st={seed:s,ids:ids.slice(),lv:L.frei?0:(lv|0),runde:1,turnIdx:0,pkt,win:null,letzterWurf:null,
    wurf:0,zug:0,tricks:{},elf:null};
  if(L.frei){
    const rnd=bjRng(s+13);
    st.wind=Math.round((rnd()*8-4)*2)/2;                 // -4.0 .. +4.0 in 0.5er-Schritten
    const neu=bojeErzeugeBojen(1,s);st.bojen=neu.bojen;st.hindernis=neu.hindernis;
    st.ziel=BJ_ZIEL;st.maxRunden=BJ_MAX_RUNDEN;
  }else{
    const n=Math.min(4,ids.length);
    st.bucht=true;st.einSteg=true;st.allein=n===1;st.bonus=!st.allein;st.satz=0;
    st.wind=bojeWindFuer(L,s,0);st.bojen=bojeBuchtBojen(L,s,0);
    st.hindernis=L.pfahl.map(p=>({x:p.x,y:BJ_WASSER-p.h,w:20,h:p.h+16}));
    st.ziel=st.allein?L.Z:BJ_MP_ZIEL[n];st.maxRunden=st.allein?999:BJ_MP_RUNDEN[n];
    if(st.allein){st.B=L.B;st.B3=L.B3;}
  }
  return st;
}

// Steg eines Spielers (0 links, 1 rechts). Freies Spiel: Spieler 1/3 links, 2/4 rechts; bei ungerader Zahl
// wechselt jeder je Runde den Steg, sonst stünde einer allein an einer Seite. Buchten: alle links (Z23, Befund B8).
function bojeSteg(i,st){
  if(st&&st.einSteg)return 0;
  if(st&&st.ids.length%2===1)return(i+st.runde-1)%2;
  return i%2;
}
function bojeStartPos(turnIdx,st){
  return bojeSteg(turnIdx,st)===0?{x:64,y:BJ_WASSER-30,seite:1}:{x:BJ_W-64,y:BJ_WASSER-30,seite:-1};
}

// Reine deterministische Wurf-Simulation (für Host, Vorschau, Bot & Node-Testsuite!)
function bojeSimuliereWurf(st,turnIdx,vx,vy){
  const start=bojeStartPos(turnIdx,st);
  let x=start.x,y=start.y,cvx=vx,cvy=vy,prall=0;
  const pfad=[[x,y,cvx,cvy]];
  for(let k=0;k<280;k++){
    const next=bojeStep(x,y,cvx,cvy,st.wind);
    x=next.x;y=next.y;cvx=next.vx;cvy=next.vy;
    pfad.push([x,y,cvx,cvy]);
    // Hindernis-Abpraller (Trickshots!)
    for(const h of st.hindernis){
      if(x+8>h.x&&x-8<h.x+h.w&&y+8>h.y&&y-8<h.y+h.h){
        const links=Math.abs((x+8)-h.x),rechts=Math.abs((x-8)-(h.x+h.w)),oben=Math.abs((y+8)-h.y);
        if(oben<links&&oben<rechts){cvy=-Math.abs(cvy)*0.72;y=h.y-8;}
        else{cvx=-cvx*0.72;x=links<rechts?h.x-8:h.x+h.w+8;}
        prall++;
        if(prall>2)return{treffer:null,wasser:{x,y},pfad,prall,prallIdx:pfad.length-1};
      }
    }
    // Bojen-Treffer
    for(const b of st.bojen){
      if(b.weg)continue;
      const d=Math.hypot(x-b.x,y-(b.baseY-8));
      if(d<=b.r+7){
        return{treffer:b.id,pkt:b.pkt,gold:b.gold,ort:{x:b.x,y:b.baseY-8},pfad,prall};
      }
    }
    // Wasser oder Spielfeldrand
    if(y>=BJ_WASSER+6||x<-24||x>BJ_W+24){
      return{treffer:null,pkt:0,wasser:{x:Math.max(16,Math.min(BJ_W-16,x)),y:BJ_WASSER+2},pfad,prall};
    }
  }
  return{treffer:null,pkt:0,wasser:{x,y:BJ_WASSER+2},pfad,prall};
}

// Sternregel (Entwurf §2): ★ Ziel mit dem Vorrat · ★★ + Trickwurf · ★★★ + höchstens B3 Ballons
function bojeSterne(st,j){
  let s=(st.pkt[j]||0)>=st.ziel?1:0;
  if(s&&(st.tricks[j]||0)>0)s=2;
  if(s===2&&st.wurf<=st.B3)s=3;
  return s;
}
// Ende einer Runde: ein Führender gewinnt, bei Gleichstand Elfmeterschießen (Zero Z23: „Elfmeterschießen“)
function bojeEntscheide(st){
  const max=Math.max(...st.ids.map(j=>st.pkt[j]||0));
  const top=st.ids.map((j,i)=>i).filter(i=>(st.pkt[st.ids[i]]||0)===max);
  if(top.length===1){st.win=st.ids[top[0]];return;}
  st.elf={reihe:top,pos:0,runde:1,treffer:[]};
  bojeElfAufstellen(st);
}
// Elfmeter: die Gleichen werfen nacheinander je einen Ballon auf eine Boje in der Mitte (gleich weit von
// beiden Stegen), windstill, ohne Pfahl. Trifft nach einer Runde ein Teil und der Rest nicht, scheiden die
// Verfehler aus. Jede Runde wird die Boje kleiner. Nach 6 Runden ohne Entscheidung: Unentschieden.
function bojeElfAufstellen(st){
  const e=st.elf;st.turnIdx=e.reihe[e.pos];st.wind=0;st.hindernis=[];
  st.bojen=[{id:900+e.runde*10+e.pos,x:BJ_W/2,baseY:BJ_WASSER-6,r:Math.max(10,18-2*(e.runde-1)),pkt:0,
    gold:true,trick:false,elf:true,phase:0,weg:false}];
}
function bojeElfWurf(st,erg){
  const e=st.elf;e.treffer.push(erg.treffer!=null);erg.elf=true;erg.pkt=0;
  e.pos++;
  if(e.pos<e.reihe.length){bojeElfAufstellen(st);return;}
  const tr=e.reihe.filter((_,k)=>e.treffer[k]);
  if(tr.length>0&&tr.length<e.reihe.length)e.reihe=tr;
  if(e.reihe.length===1){st.win=st.ids[e.reihe[0]];st.elfSieg=true;return;}
  e.runde++;e.pos=0;e.treffer=[];
  if(e.runde>BJ_ELF_RUNDEN){st.win='D';return;}
  bojeElfAufstellen(st);
}

function bojeWurfAnwenden(st,turnIdx,vx,vy){
  const erg=bojeSimuliereWurf(st,turnIdx,vx,vy);
  const j=st.ids[turnIdx];
  st.wurf=(st.wurf||0)+1;
  st.letzterWurf={j,turnIdx,vx,vy,erg};
  if(st.elf){bojeElfWurf(st,erg);return erg;}
  if(erg.treffer!=null){
    const b=st.bojen.find(x=>x.id===erg.treffer);
    if(b){b.weg=true;erg.trick=!!b.trick;}
    if(erg.trick){st.tricks[j]=(st.tricks[j]||0)+1;if(st.bonus){erg.pkt+=1;erg.bonus=true;}}
    st.pkt[j]=(st.pkt[j]||0)+erg.pkt;
  }
  const L=bojeLevel(st.lv);
  // Solo in der Bucht: bis zum Ziel oder bis der Ballon-Vorrat leer ist
  if(st.allein){
    if(st.pkt[j]>=st.ziel){st.win=j;st.sterne=bojeSterne(st,j);return erg;}
    if(st.wurf>=st.B){st.win='aus';st.sterne=0;return erg;}
    if(st.bojen.every(b=>b.weg||b.trick)){st.satz++;st.bojen=bojeBuchtBojen(L,st.seed,st.satz);}
    st.wind=bojeWindFuer(L,st.seed,st.wurf);st.runde++;
    return erg;
  }
  // Reihum: die Runde wird zu Ende geworfen (Z23), erst dann wird entschieden. Wer beginnt, wechselt
  // je Runde (A B · B A … wie beim Elfmeter), sonst sucht sich der Beginner immer die Bojen aus (Befund B5).
  const n=st.ids.length;
  st.zug=(st.zug||0)+1;
  const rundeAus=st.zug>=n,alleWeg=st.bojen.every(b=>b.weg);
  if(rundeAus){
    const max=Math.max(...st.ids.map(i=>st.pkt[i]||0));
    if(max>=st.ziel||st.runde>=st.maxRunden){bojeEntscheide(st);return erg;}
    st.runde++;st.zug=0;st.turnIdx=(st.runde-1)%n;
  }else st.turnIdx=(st.turnIdx+1)%n;
  if(st.bucht){
    if(alleWeg||(rundeAus&&st.bojen.filter(b=>!b.weg).length<=1)){st.satz++;st.bojen=bojeBuchtBojen(L,st.seed,st.satz);}
    st.wind=bojeWindFuer(L,st.seed,st.wurf);
    return erg;
  }
  // Freies Spiel: Wind je Runde, neue Bojen wenn (fast) leer, ab Runde 2 ein Pfahl
  if(rundeAus||alleWeg){
    const rnd=bjRng(st.seed+st.runde*313+(alleWeg?7:0));
    st.wind=Math.round((rnd()*8-4)*2)/2;
    if(alleWeg||rundeAus||st.bojen.filter(b=>!b.weg).length<=1){   // frischer Satz je Runde: die Gold-Boje wartet nicht auf den Beginner
      const neu=bojeErzeugeBojen(st.runde,st.seed+st.runde*19);
      st.bojen=neu.bojen;st.hindernis=neu.hindernis;
    }else if(st.runde>=2&&st.hindernis.length===0){
      let hx=Math.round(290+rnd()*40);
      for(let tries=0;tries<12;tries++){
        if(st.bojen.every(b=>b.weg||Math.abs((hx+10)-b.x)>=36))break;
        hx=Math.round(220+rnd()*180);
      }
      const hh=48+Math.floor(rnd()*34);
      st.hindernis=[{x:hx,y:BJ_WASSER-hh,w:20,h:hh+16}];
    }
  }
  return erg;
}

// Bot-Zielberechnung nach Kader-Profil (Pieps/Kuno/Flinka/Robo/Omega).
// Phase 2: feineres Raster (12–78°, Tempo ab 2,5) und Ausweichen, wenn das Ziel unerreichbar ist (Befund B2);
// profil.trick: zielt zuerst auf die Trick-Boje (Löser für die Kampagnen-Simulation).
function bojeBotWurf(st,turnIdx,profil,rnd){
  rnd=rnd||Math.random;
  const aktive=st.bojen.filter(b=>!b.weg);
  const start=bojeStartPos(turnIdx,st),dir=start.seite;
  if(!aktive.length)return{vx:6*dir,vy:-8};
  // Flinka/Omega bevorzugen Gold-Bojen, Pieps wählt zufällig
  let ziel=aktive[Math.floor(rnd()*aktive.length)];
  if(profil.klug>=0.5){
    const gold=aktive.find(b=>b.gold);
    if(gold&&(profil.klug>=0.85||rnd()<0.65))ziel=gold;
  }
  if(profil.trick){const t=aktive.find(b=>b.trick);if(t)ziel=t;}
  // Suche per Raster auf geschätzten Wind (Bot schätzt Wind nur teils!)
  const merkSt={...st,wind:st.wind*(profil.bojeWind!=null?profil.bojeWind:0.6)};
  const suche=z=>{
    let best=null,bestDist=1e9;
    for(let ang=12;ang<=78;ang+=3){
      const rad=ang*Math.PI/180;
      for(let spd=2.5;spd<=BJ_MAX_V+1e-9;spd+=0.5){
        const vx=Math.cos(rad)*spd*dir,vy=-Math.sin(rad)*spd;
        if(vy>-1.4)continue;
        const sim=bojeSimuliereWurf(merkSt,turnIdx,vx,vy);
        if(sim.treffer===z.id)return{vx,vy,d:0};
        const end=sim.pfad[sim.pfad.length-1];
        const d=Math.hypot(end[0]-z.x,end[1]-(z.baseY-8));
        if(d<bestDist){bestDist=d;best={vx,vy,d};}
      }
    }
    return best;
  };
  let best=suche(ziel);
  if(best.d>0)for(const b of aktive){if(b===ziel)continue;const s=suche(b);if(s.d===0){best=s;break;}}
  const streu=profil.bojeStreu!=null?profil.bojeStreu:0.25;
  const jx=(rnd()*2-1)*streu*7.2,jy=(rnd()*2-1)*streu*6.0;
  const vx=Math.max(-BJ_MAX_V,Math.min(BJ_MAX_V,best.vx+jx));
  const vy=Math.max(-BJ_MAX_V,Math.min(-1.4,best.vy+jy));
  return{vx,vy};
}

/* ── SPIEL-CONTROLLER (Canvas + Touch + Maus + Tastatur + Animation) ── */
const gBojen={
  title:'🎈 Bojen-Wurf',
  level:BJ_LEVEL,                                       // Vertrag kampagne.js: Levelwahl vor dem Start
  // Freies Spiel und Level 1 sind immer offen, danach je ein Stern im Level davor
  levelFrei(i,sterneVon){return i<=1||sterneVon(i-1)>=1;},
  st:null,raf:0,over:false,
  zieh:null,flug:null,botVorschau:null,
  floaters:[],wellen:[],kbAng:46,kbPow:0.68,t0:0,lastTs:0,

  L:null,gen:0,logik:null,angewandt:0,gesendet:-1,loop:0,stGen:-1,
  leiter(){return isHost?(myG&&myG.id==='bojen'?myG:null):(players['0']&&players['0'].id==='bojen'?players['0']:null);},
  wuerfe(){const L=this.leiter();return (L&&L.wuerfe)||[];},
  init(){
    this.over=false;this.st=null;this.angewandt=0;this.gesendet=-1;this.stGen=-1;
    if(isHost){
      this.gen++;const seed=Math.floor(Math.random()*1e9);
      const lv=typeof levelWahl==='function'?levelWahl()|0:0;
      // Solo in einer Bucht: allein mit Ballon-Vorrat, ohne Bot (Zero Z21); der Bot kommt nie an die Reihe
      let ids=orderIds();if(soloMode&&!bojeLevel(lv).frei)ids=ids.filter(j=>j!=='bot');
      this.L={id:'bojen',gen:this.gen,seed,lv,ids,wuerfe:[]};
      this.logik=bojeNeu(this.L.ids,seed,lv);
      publishG({...this.L,wuerfe:[]});
    }else publishG({id:'bojen',gen:0,wurf:null});
    $('bj-info').textContent='Gleich geht es los …';$('bj-stand').innerHTML='';
    this.bindInputs();
    clearInterval(this.loop);this.loop=setInterval(()=>this.takt(),200);
    if(this.raf)cancelAnimationFrame(this.raf);
    const loop=(ts)=>{this.zeichne(ts);this.raf=requestAnimationFrame(loop);};
    this.raf=requestAnimationFrame(loop);
  },
  starteAnzeige(L){
    this.st=bojeNeu(L.ids,L.seed,L.lv|0);this.angewandt=0;this.gesendet=-1;this.over=false;
    this.zieh=null;this.flug=null;this.botVorschau=null;this.floaters=[];this.wellen=[];
    this.t0=performance.now();this.lastTs=this.t0;Saft.reset();this.updateHud();
  },
  takt(){
    const L=this.leiter();if(!L||!L.ids)return;
    if(!this.st||this.stGen!==L.gen){this.stGen=L.gen;this.starteAnzeige(L);}
    if(isHost)this.leite();
    this.nachspielen();
  },
  // Host: Wurf des Spielers am Zug annehmen; wer den Raum verlassen hat, für den wirft die Werft
  leite(){
    const lg=this.logik;if(!lg||lg.win)return;
    const wer=lg.ids[lg.turnIdx],g=players[wer];
    if(wer!==myJid&&wer!=='bot'&&g&&g.id==='bojen'&&g.gen===this.L.gen&&g.wurf&&g.wurf.n===this.L.wuerfe.length)this.annehmen(wer,g.wurf.vx,g.wurf.vy);
    else if(wer!=='bot'&&!roster.some(([j])=>j===wer)){const w=bojeBotWurf(lg,lg.turnIdx,{klug:0.5,bojeStreu:0.4,bojeWind:0.5});this.annehmen(wer,w.vx,w.vy);}
  },
  annehmen(wer,vx,vy){
    const lg=this.logik;if(!lg||lg.win||lg.ids[lg.turnIdx]!==wer)return false;
    vx=+vx;vy=+vy;if(!isFinite(vx)||!isFinite(vy))return false;
    vx=Math.max(-BJ_MAX_V,Math.min(BJ_MAX_V,vx));vy=Math.max(-BJ_MAX_V,Math.min(-1.4,vy));
    bojeWurfAnwenden(lg,lg.turnIdx,vx,vy);
    this.L.wuerfe.push({vx,vy,wer});
    publishG({...this.L,wuerfe:this.L.wuerfe.slice()});
    return true;
  },
  nachspielen(){
    if(!this.st||this.flug||this.over)return;
    const W=this.wuerfe();
    if(this.angewandt<W.length)this.starteWurf(W[this.angewandt].vx,W[this.angewandt].vy);
    else this.updateHud();
  },
  // eigener Wurf: Host nimmt direkt an, Mitspieler senden den Wunsch
  wirf(vx,vy){
    if(!this.kannWerfen())return;
    const n=this.wuerfe().length;if(this.gesendet===n)return;this.gesendet=n;
    if(isHost)this.annehmen(myJid,vx,vy);
    else publishG({id:'bojen',gen:this.leiter().gen,wurf:{n,vx,vy}});
  },

  bindInputs(){
    const cv=$('bj-cv');if(!cv||cv.dataset.bound)return;
    cv.dataset.bound='1';
    const pt=e=>{
      const r=cv.getBoundingClientRect();
      return{x:(e.clientX-r.left)*(BJ_W/r.width),y:(e.clientY-r.top)*(BJ_H/r.height)};
    };
    cv.addEventListener('pointerdown',e=>{
      if(!this.kannWerfen())return;
      cv.setPointerCapture(e.pointerId);
      const p=pt(e);
      this.zieh={id:e.pointerId,x0:p.x,y0:p.y,x:p.x,y:p.y};
      Klang.tipp();
    });
    cv.addEventListener('pointermove',e=>{
      if(!this.zieh||this.zieh.id!==e.pointerId)return;
      const p=pt(e);this.zieh.x=p.x;this.zieh.y=p.y;
    });
    const end=e=>{
      if(!this.zieh||this.zieh.id!==e.pointerId)return;
      const v=this.ziehVektor();
      this.zieh=null;
      if(v)this.wirf(v.vx,v.vy);
    };
    cv.addEventListener('pointerup',end);
    cv.addEventListener('pointercancel',()=>{this.zieh=null;});

    this._onKey=e=>{
      if(game!==gBojen||!this.kannWerfen())return;
      if(e.key==='ArrowUp'){this.kbAng=Math.min(78,this.kbAng+3);e.preventDefault();}
      else if(e.key==='ArrowDown'){this.kbAng=Math.max(15,this.kbAng-3);e.preventDefault();}
      else if(e.key==='ArrowRight'){this.kbPow=Math.min(1,this.kbPow+0.06);e.preventDefault();}
      else if(e.key==='ArrowLeft'){this.kbPow=Math.max(0.28,this.kbPow-0.06);e.preventDefault();}
      else if(e.key===' '||e.key==='Enter'){
        e.preventDefault();
        const rad=this.kbAng*Math.PI/180,spd=this.kbPow*BJ_MAX_V,dir=bojeStartPos(this.st.turnIdx,this.st).seite;
        this.wirf(Math.cos(rad)*spd*dir,-Math.sin(rad)*spd);
      }
    };
    window.addEventListener('keydown',this._onKey);
  },

  kannWerfen(){return !this.over&&!this.flug&&!this.botVorschau&&this.st&&this.angewandt===this.wuerfe().length&&this.st.ids[this.st.turnIdx]===myJid;},

  ziehVektor(){
    if(!this.zieh)return null;
    const dx=this.zieh.x0-this.zieh.x,dy=this.zieh.y0-this.zieh.y;
    const len=Math.hypot(dx,dy);
    if(len<18)return null;                               // zu kurz = sicherer Abbruch beim Umgreifen
    const skal=Math.min(1,len/140)*BJ_MAX_V;
    let vx=(dx/len)*skal,vy=(dy/len)*skal;
    // Sanfter Schutz: nicht gerade nach unten ins eigene Boot werfen
    if(vy>-1.4)vy=-1.4;
    return{vx,vy,kraft:Math.min(1,len/140)};
  },

  starteWurf(vx,vy){
    if(this.flug||this.over)return;
    const turnIdx=this.st.turnIdx;
    const wer=this.st.ids[turnIdx];
    const farbe=colorOf(wer);
    // Erst simulieren, dann flüssig animieren — am Ende Zustand fortschreiben
    const kopie=JSON.parse(JSON.stringify(this.st));
    const erg=bojeSimuliereWurf(kopie,turnIdx,vx,vy);
    this.flug={turnIdx,wer,farbe,vx,vy,erg,idx:0,spur:[]};
    Klang.wurf();
    this.updateHud();
  },

  wurfLanden(){
    const f=this.flug;this.flug=null;
    if(!f)return;
    this.angewandt++;
    const erg=bojeWurfAnwenden(this.st,f.turnIdx,f.vx,f.vy);
    if(erg.treffer!=null){
      Klang.boje();
      Saft.funken(erg.ort.x,erg.ort.y,erg.gold?'#ffd166':f.farbe,erg.gold?26:18,4.2,32);
      Saft.schuettel(erg.gold?6:3.5);
      const txt=erg.elf?'Treffer!':'+'+erg.pkt+(erg.trick?' Trickwurf!':(erg.gold?' ★':''));
      this.floaters.push({x:erg.ort.x,y:erg.ort.y-12,txt,col:erg.trick?'#c4b5fd':(erg.gold?'#ffd166':f.farbe),l:1});
      BotFig.punkt(f.wer);
    }else{
      Klang.platsch();
      this.wellen.push({x:erg.wasser.x,y:BJ_WASSER+3,r:6,l:1});
      Saft.funken(erg.wasser.x,BJ_WASSER,'#7dd3fc',10,2.4,20);
      BotFig.pech(f.wer);
    }
    this.updateHud();
    if(this.st.win){
      this.over=true;
      setTimeout(()=>{
        if(game!==gBojen)return;
        const st=this.st,w=st.win;
        if(st.allein){                                   // Solo in der Bucht: Sterne, nie ein Verliererbild
          const L=bojeLevel(st.lv),p=st.pkt[st.ids[0]]||0;
          if(typeof kampagneErgebnis==='function')kampagneErgebnis(st.sterne);   // vor showOverlay (Vertrag)
          if(st.sterne>0){
            const was=st.sterne===3?'Meisterwurf: mit '+st.wurf+' von '+st.B+' Ballons!':
              st.sterne===2?'Trickwurf geschafft. Mit höchstens '+st.B3+' Ballons gibt es den dritten Stern.':
              'Ziel geschafft. Für den zweiten Stern: '+L.aufgabe+'.';
            showOverlay('🎈 '+L.name+' geschafft!',p+' Punkte mit '+st.wurf+' Ballons · '+was);
          }else showOverlay('Fast!','Noch '+(st.ziel-p)+(st.ziel-p===1?' Punkt':' Punkte')+' bis zum Ziel. Probier es gleich noch mal.');
          return;
        }
        const stand=st.ids.map(j=>(j===myJid?myName:nameOf(j))+': '+(st.pkt[j]||0)).join(' · ');
        const elf=st.elfSieg?' im Elfmeterschießen':'';
        if(w==='D')showOverlay('🤝 Unentschieden!',stand+' · auch das Elfmeterschießen blieb gleich');
        else showOverlay(w===myJid?'🏆 Du triffst am besten'+elf+'!':'✨ '+nameOf(w)+' trifft am besten'+elf+'!',stand);
      },700);
      return;
    }
  },

  updateHud(){
    if(!this.st)return;
    const st=this.st;
    const wer=st.ids[st.turnIdx],L=bojeLevel(st.lv);
    const wStr=st.wind===0?'Windstill':(st.wind>0?`Wind → ${st.wind.toFixed(1)}`:`Wind ← ${Math.abs(st.wind).toFixed(1)}`);
    if(st.allein){
      const j=st.ids[0],tr=(st.tricks[j]||0)>0;
      $('bj-stand').innerHTML=`<span class="lf-pill">🎈 Ballons <b>${Math.max(0,st.B-st.wurf)}</b></span>`+
        `<span class="lf-pill">Punkte <b>${st.pkt[j]||0}</b>/${st.ziel}</span>`+
        `<span class="lf-pill bj-trick${tr?' ok':''}">${tr?'✓':'○'} ${esc(L.aufgabe)}</span>`;
      $('bj-runde').textContent=`${L.name} · ${wStr}`;
    }else{
      $('bj-stand').innerHTML=st.ids.map(j=>
        `<span class="lf-pill"><span class="cd" style="background:${colorOf(j)}"></span>${esc(j===myJid?myName:nameOf(j))} <b>${st.pkt[j]||0}</b>/${st.ziel}</span>`
      ).join('');
      $('bj-runde').textContent=st.elf?`⚽ Elfmeterschießen · Runde ${st.elf.runde}`:
        `${st.bucht?L.name+' · ':''}Runde ${Math.min(st.runde,st.maxRunden)}/${st.maxRunden} · ${wStr}`;
    }
    if(this.over)$('bj-info').textContent='';
    else if(this.flug)$('bj-info').textContent='Platsch oder Volltreffer …?';
    else if(st.elf)$('bj-info').textContent=wer===myJid?'Elfmeter! Ein Ballon auf die Boje in der Mitte.':nameOf(wer)+' wirft den Elfmeter …';
    else if(wer===myJid)$('bj-info').textContent=st.bucht&&st.bojen.some(b=>b.trick&&!b.weg)?'Zieh zurück und lass los. Trickwurf: '+L.aufgabe+(st.bonus?' (+1)':''):'Zieh zurück und lass los — triff die Bojen!';
    else $('bj-info').textContent=nameOf(wer)+' zielt …';
  },

  zeichne(ts){
    const cv=$('bj-cv');if(!cv||!this.st)return;
    const ctx=cv.getContext('2d'),st=this.st,t=(ts-this.t0)/1000;
    const dt=Math.min(2.5,Math.max(0.2,(ts-(this.lastTs||ts))/16.67));
    this.lastTs=ts;
    ctx.save();
    Saft.ruckAnwenden(ctx);

    // 1. Abendrot-Werft-Himmel (komplett frei über dem Flugfeld!)
    const sky=ctx.createLinearGradient(0,0,0,BJ_WASSER);
    sky.addColorStop(0,'#0b1122');sky.addColorStop(0.62,'#1b2140');sky.addColorStop(1,'#402c48');
    ctx.fillStyle=sky;ctx.fillRect(0,0,BJ_W,BJ_WASSER);

    // Dezente Sterne + Mond
    ctx.fillStyle='rgba(234,240,251,0.5)';
    for(let i=0;i<22;i++){
      const sx=(i*97+29)%BJ_W,sy=(i*43+14)%(BJ_WASSER*0.52);
      ctx.fillRect(sx,sy,1.8,1.8);
    }
    ctx.fillStyle='#fef3c7';ctx.beginPath();ctx.arc(545,48,14,0,7);ctx.fill();

    // Sehr flache, ferne Hafen-Gebäude nur ganz am äußersten Rand (nie im Flugfeld!)
    ctx.fillStyle='rgba(12,18,34,0.48)';
    ctx.fillRect(0,BJ_WASSER-34,96,34);
    ctx.fillRect(BJ_W-96,BJ_WASSER-30,96,30);
    ctx.fillStyle='rgba(255,209,102,0.22)';
    [16,32,48,64].forEach(wx=>ctx.fillRect(wx,BJ_WASSER-24,7,7));
    [BJ_W-78,BJ_W-62,BJ_W-46,BJ_W-30].forEach(wx=>ctx.fillRect(wx,BJ_WASSER-20,7,7));

    // Dezente animierte Wind-Streifen am Himmel (machen Windrichtung sofort spürbar!)
    if(Math.abs(st.wind)>=0.5){
      ctx.strokeStyle='rgba(147,197,253,0.22)';ctx.lineWidth=1.5;ctx.lineCap='round';
      for(let i=0;i<7;i++){
        const speed=st.wind*26;
        const wx=((i*117+t*speed)%BJ_W+BJ_W)%BJ_W;
        const wy=68+i*24;
        const len=14+Math.abs(st.wind)*6;
        ctx.beginPath();ctx.moveTo(wx,wy);ctx.lineTo(wx+(st.wind>0?len:-len),wy);ctx.stroke();
      }
    }

    // 2. Wind-Anzeige oben in der Mitte (gut lesbar!)
    const wbx=BJ_W/2,wby=30;
    ctx.fillStyle='rgba(15,22,38,0.78)';ctx.strokeStyle='rgba(90,167,255,0.35)';ctx.lineWidth=1.5;
    ctx.beginPath();ctx.roundRect(wbx-86,wby-16,172,32,16);ctx.fill();ctx.stroke();
    ctx.fillStyle='#eaf0fb';ctx.font='700 13px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
    if(st.wind===0){
      ctx.fillText('🌬️ Windstill',wbx,wby);
    }else{
      const pfeil=st.wind>0?'➜':'⬅';
      const balken='▪'.repeat(Math.max(1,Math.round(Math.abs(st.wind))));
      ctx.fillStyle=Math.abs(st.wind)>=2.5?'#ffd166':'#93c5fd';
      ctx.fillText(`Wind ${st.wind>0?balken+' '+pfeil:pfeil+' '+balken}`,wbx,wby);
    }

    // 3. Hindernis-Pfahl (ab Runde 2)
    for(const h of st.hindernis){
      ctx.fillStyle='#5c3d2e';ctx.strokeStyle='#8b5e3c';ctx.lineWidth=2;
      ctx.beginPath();ctx.roundRect(h.x,h.y,h.w,h.h,5);ctx.fill();ctx.stroke();
      ctx.fillStyle='#ffd166';ctx.fillRect(h.x+2,h.y+8,h.w-4,4);
    }

    // 4. Piers / Boote links (Du) & rechts (Bot) · in den Buchten nur der linke Steg, in der Farbe des Werfers
    const n=st.ids.length,naechster=p=>{for(let k=0;k<n;k++){const i=(st.turnIdx+k)%n;if(bojeSteg(i,st)===p)return i;}return p;};
    (st.einSteg?[[24,0]]:[[24,0],[BJ_W-104,1]]).forEach(([px,idx])=>{
      const col=colorOf(st.ids[st.einSteg?st.turnIdx:naechster(idx)]);
      const aktiv=(st.einSteg||bojeSteg(st.turnIdx,st)===idx)&&!this.over;
      ctx.fillStyle='#24304c';ctx.strokeStyle=aktiv?col:'#3b4a6b';ctx.lineWidth=aktiv?2.5:1.5;
      ctx.beginPath();ctx.roundRect(px,BJ_WASSER-22,80,26,8);ctx.fill();ctx.stroke();
      // Kleiner Werfer-Turm
      const sp=idx===0?{x:64,y:BJ_WASSER-30}:{x:BJ_W-64,y:BJ_WASSER-30};
      ctx.fillStyle=col;ctx.beginPath();ctx.arc(sp.x,sp.y,11,0,7);ctx.fill();
      ctx.fillStyle='#0a1526';ctx.beginPath();ctx.arc(sp.x,sp.y,4.5,0,7);ctx.fill();
    });

    // 5. Schwimmende Ziel-Bojen (Zahl sitzt frei über der Wasserlinie!)
    for(const b of st.bojen){
      if(b.weg)continue;
      const bob=Math.sin(t*2.4+b.phase)*2.6;
      const by=b.baseY-8+bob;
      // Kleiner Leucht-Mast auf der Boje
      ctx.strokeStyle='rgba(234,240,251,0.6)';ctx.lineWidth=2;
      ctx.beginPath();ctx.moveTo(b.x,by-b.r);ctx.lineTo(b.x,by-b.r-7);ctx.stroke();
      ctx.fillStyle=b.gold?'#fffbeb':'#a7f3d0';ctx.beginPath();ctx.arc(b.x,by-b.r-8,2.5,0,7);ctx.fill();
      Saft.leucht(ctx,b.gold?'#ffd166':'#3ddc97',b.gold?16:10,()=>{
        ctx.fillStyle=b.gold?'#ffd166':'#3ddc97';
        ctx.beginPath();ctx.arc(b.x,by,b.r,0,7);ctx.fill();
      });
      // Weißer Ring + Punkte-Label
      ctx.strokeStyle='rgba(255,255,255,0.65)';ctx.lineWidth=2;
      ctx.beginPath();ctx.arc(b.x,by,b.r-4,0,7);ctx.stroke();
      ctx.fillStyle='#09131c';ctx.font=`900 ${b.gold?12:14}px system-ui,sans-serif`;
      ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillText(b.elf?'⚽':'+'+(b.pkt+(b.trick&&st.bonus?1:0)),b.x,by+1);
      // Trick-Boje: violetter, langsam drehender Strichkranz (Platzhalter aus Code bis Phase 4)
      if(b.trick){
        ctx.save();ctx.strokeStyle='#c4b5fd';ctx.lineWidth=2.5;ctx.setLineDash([5,5]);ctx.lineDashOffset=-t*12;
        ctx.beginPath();ctx.arc(b.x,by,b.r+6,0,7);ctx.stroke();ctx.restore();
      }
    }

    // 6. Hafen-Wasser (animierte Wellen)
    const wat=ctx.createLinearGradient(0,BJ_WASSER,0,BJ_H);
    wat.addColorStop(0,'rgba(26,70,120,0.88)');wat.addColorStop(1,'rgba(9,19,35,0.98)');
    ctx.fillStyle=wat;ctx.fillRect(0,BJ_WASSER,BJ_W,BJ_H-BJ_WASSER);
    ctx.strokeStyle='rgba(125,211,252,0.35)';ctx.lineWidth=2;
    ctx.beginPath();
    for(let x=0;x<=BJ_W;x+=16){
      const wy=BJ_WASSER+Math.sin(x*0.04+t*2.8)*2.5;
      if(x===0)ctx.moveTo(x,wy);else ctx.lineTo(x,wy);
    }
    ctx.stroke();

    // 7. Ziel-Vorschau beim Ziehen (exakt dieselbe bojeStep-Physik, 20 Punkte = erste ~30 %)
    const zeigV=this.zieh?this.ziehVektor():(this.botVorschau?{vx:this.botVorschau.vx,vy:this.botVorschau.vy,kraft:0.7}:null);
    if(zeigV){
      const sp=bojeStartPos(st.turnIdx,st);
      const col=colorOf(st.ids[st.turnIdx]);
      let px=sp.x,py=sp.y,vx=zeigV.vx,vy=zeigV.vy;
      ctx.fillStyle=col;
      for(let k=0;k<22;k++){
        const next=bojeStep(px,py,vx,vy,st.wind);
        px=next.x;py=next.y;vx=next.vx;vy=next.vy;
        if(k%2===1)continue;
        const pIdx=k/2;
        ctx.globalAlpha=0.82-pIdx*0.06;
        ctx.beginPath();ctx.arc(px,py,4.0-pIdx*0.18,0,7);ctx.fill();
      }
      ctx.globalAlpha=1;
      // Schleuder-Gummi am Werfer
      if(this.zieh){
        ctx.strokeStyle=col;ctx.lineWidth=2.5;
        ctx.beginPath();ctx.moveTo(sp.x,sp.y);ctx.lineTo(sp.x-zeigV.vx*4.2,sp.y-zeigV.vy*4.2);ctx.stroke();
      }
    }

    // 8. Fliegender Wasserballon (ruhiges, weiches Bogen-Tempo mit Interpolation + Richtung-Stretch!)
    if(this.flug){
      const f=this.flug;
      f.idx+=0.68*dt;
      const maxI=f.erg.pfad.length-1;
      const i0=Math.min(maxI,Math.floor(f.idx));
      const i1=Math.min(maxI,i0+1);
      const frac=Math.max(0,Math.min(1,f.idx-i0));
      const p0=f.erg.pfad[i0],p1=f.erg.pfad[i1];
      const bx=p0[0]+(p1[0]-p0[0])*frac;
      const by=p0[1]+(p1[1]-p0[1])*frac;
      const bvx=p0[2]+(p1[2]-p0[2])*frac;
      const bvy=p0[3]+(p1[3]-p0[3])*frac;
      f.spur.push([bx,by]);if(f.spur.length>24)f.spur.shift();
      // Sanfte Bogen-Spur
      f.spur.forEach(([sx,sy],k)=>{
        ctx.globalAlpha=(k/f.spur.length)*0.52;ctx.fillStyle=f.farbe;
        ctx.beginPath();ctx.arc(sx,sy,2.0+(k/f.spur.length)*3.4,0,7);ctx.fill();
      });
      ctx.globalAlpha=1;
      // Leichter Stretch entlang der Flugrichtung für natürliches Gewicht
      const ang=Math.atan2(bvy,bvx);
      const stretch=1+Math.min(0.22,Math.hypot(bvx,bvy)*0.014);
      ctx.save();
      ctx.translate(bx,by);ctx.rotate(ang);ctx.scale(stretch,1/Math.sqrt(stretch));
      Saft.leucht(ctx,f.farbe,16,()=>{
        ctx.fillStyle=f.farbe;ctx.beginPath();ctx.arc(0,0,9.5,0,7);ctx.fill();
      });
      ctx.fillStyle='rgba(255,255,255,0.72)';ctx.beginPath();ctx.arc(-2.5,-2.5,2.6,0,7);ctx.fill();
      ctx.restore();
      if(f.idx>=maxI)this.wurfLanden();
    }

    // 9. Wasser-Ringe & schwebende Punkte
    for(let i=this.wellen.length-1;i>=0;i--){
      const w=this.wellen[i];w.r+=1.4;w.l-=0.035;
      if(w.l<=0){this.wellen.splice(i,1);continue;}
      ctx.strokeStyle=`rgba(125,211,252,${w.l})`;ctx.lineWidth=2;
      ctx.beginPath();ctx.ellipse(w.x,w.y,w.r,w.r*0.32,0,0,7);ctx.stroke();
    }
    for(let i=this.floaters.length-1;i>=0;i--){
      const fl=this.floaters[i];fl.y-=0.9;fl.l-=0.022;
      if(fl.l<=0){this.floaters.splice(i,1);continue;}
      ctx.globalAlpha=fl.l;ctx.fillStyle=fl.col;ctx.font='900 20px system-ui,sans-serif';ctx.textAlign='center';
      ctx.fillText(fl.txt,fl.x,fl.y);ctx.globalAlpha=1;
    }

    Saft.zeichne(ctx,1,BJ_W,BJ_H);
    ctx.restore();
  },

  destroy(){
    cancelAnimationFrame(this.raf);this.raf=0;clearInterval(this.loop);this.loop=0;
    if(this._onKey){window.removeEventListener('keydown',this._onKey);this._onKey=null;}
  }
};

registerGame('bojen',gBojen);
// ── Bot (v16.36 aus solo.js hierher verlegt; gehört jetzt dem Gewerk dieses Spiels) ──
// v16.30 Bojen-Wurf-Bot: zielt mit Antigravitys Profil (Streuung, wie gut er den Wind schätzt), zeigt kurz die Bahn, wirft
function botBojen(t){
  const m=botMerk,g=gBojen,lg=g.logik;
  if(!lg||!g.L||lg.win||lg.ids[lg.turnIdx]!=='bot')return;
  if(g.flug||g.angewandt<g.L.wuerfe.length)return;
  const key=g.L.gen+'.'+g.L.wuerfe.length;
  if(m.bjKey!==key){m.bjKey=key;m.bjWurf=null;m.bDenk=t+Math.min(1800,botRnd(...botP().denkMs)*0.8);}
  if(t<m.bDenk)return;
  const P=[null,[0.88,0],[0.78,0.20],[0.40,0.45],[0.14,0.90],[0.04,0.98]][soloStufe]||[0.3,0.6];
  if(!m.bjWurf){m.bjWurf=bojeBotWurf(lg,lg.turnIdx,{klug:botP().klug,bojeStreu:P[0],bojeWind:P[1]});g.botVorschau=m.bjWurf;m.bjZeit=t+520;return;}
  if(t<m.bjZeit)return;
  g.botVorschau=null;const w=m.bjWurf;m.bjWurf=null;m.bDenk=0;
  g.annehmen('bot',w.vx,w.vy);
}
