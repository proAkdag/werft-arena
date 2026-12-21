/* ═ bojen.js · Teil 1 von 2 aus bojen.js (Z109): Reiner Kern: Wurf, Wellen, Wertung
   Nur verschoben, nicht geändert; Reihenfolge in build.py JS_ORDER. */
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
// Kampagne (Entwurf §2). bojen: x, gold (+2, kleiner), trick (Trick-Boje: ★★ im Solo, +1 im Mehrspieler),
//   drift (px je Flugschritt, sonst L.stroemung), pendel {A,P} (pendelt um x, Phase aus der Wurfnummer).
// wind: [von,bis] je Wurf in 0,5er-Schritten (gleich = fest). pfahl: {x,h,w,mauer}. deck: Brückendeck {x,w,y,h}
//   mit Pfeiler am rechten Ende. stroemung: Drift aller Bojen während des Flugs. nebel: Sichtgrenze (nur Anzeige).
// tricks: Liste der Trickwurf-Bedingungen (★★ = alle mindestens einmal; Mehrspieler +1 je Treffer, der eine erfüllt):
//   {art:'boje'} Trick-Boje · 'treffer' jeder Treffer · 'prall' nach Abpraller · 'unter' Boje unter dem Deck, Bahn
//   blieb darunter · 'nebel' Boje im Nebel · 'serie' zweiter Treffer hintereinander · 'pfahl' über einen Pfahl;
//   dazu windMax (Wind ≤ …, Gegenwind) oder windAbs (|Wind| ≥ …). Ohne tricks gilt [{art:'boje'}].
// id: Kennung für die Sterne (kampagne.js); Positionen 0–3 unverändert seit v16.39, also ohne altIndex.
// B/Z/B3: Ballons, Ziel, Meisterwurf. Eingestellt nach _tests/bojen_kampagne_test.js (Zielwerte Entwurf §5).
const BJ_LEVEL=[
  {id:'frei',name:'Freies Spiel',kapitel:'Freies Spiel',frei:true,ohneSterne:true},
  {id:'b1l1',name:'Erster Wurf',kapitel:'Bucht 1: Heimathafen',aufgabe:'Triff die Gold-Boje',
   wind:[0,0],bojen:[{x:190},{x:240},{x:300,gold:1,trick:1}],pfahl:[],B:12,Z:5,B3:7},
  {id:'b1l2',name:'Leichte Brise',kapitel:'Bucht 1: Heimathafen',aufgabe:'Triff die ferne Boje',
   wind:[1.5,1.5],bojen:[{x:210},{x:270},{x:400,trick:1}],pfahl:[],B:12,Z:5,B3:7},
  {id:'b1l3',name:'Der erste Pfahl',kapitel:'Bucht 1: Heimathafen',aufgabe:'Wirf über den Pfahl',
   wind:[-1,1],bojen:[{x:195},{x:250},{x:390,trick:1}],pfahl:[{x:330,h:45}],B:16,Z:4,B3:8},
  // Bucht 2 · Windkap: Wind wechselt je Wurf
  {id:'b2l1',name:'Windfahne',kapitel:'Bucht 2: Windkap',aufgabe:'Triff bei Gegenwind ←',
   wind:[-2,2],bojen:[{x:220},{x:330},{x:440}],pfahl:[],tricks:[{art:'treffer',windMax:-1}],B:9,Z:5,B3:8},
  {id:'b2l2',name:'Gegen den Wind',kapitel:'Bucht 2: Windkap',aufgabe:'Triff die Gold-Boje gegen den Wind',
   wind:[-3,-3],bojen:[{x:230},{x:330},{x:420,gold:1,trick:1}],pfahl:[],B:12,Z:5,B3:5},
  {id:'b2l3',name:'Sturmkap',kapitel:'Bucht 2: Windkap',aufgabe:'Triff bei Sturm (Wind 2,5 oder mehr)',
   wind:[-3,3],bojen:[{x:200},{x:260},{x:390}],pfahl:[{x:320,h:60}],tricks:[{art:'treffer',windAbs:2.5}],B:16,Z:6,B3:12},
  // Bucht 3 · Pfahlwald: mehrere hohe Pfähle, Kaimauer mit Abpraller
  {id:'b3l1',name:'Zwei Pfähle',kapitel:'Bucht 3: Pfahlwald',aufgabe:'Triff die Boje zwischen den Pfählen',
   wind:[0,0],bojen:[{x:200},{x:250},{x:355,trick:1}],pfahl:[{x:300,h:120},{x:400,h:120}],B:14,Z:6,B3:7},
  {id:'b3l2',name:'Pfahlgasse',kapitel:'Bucht 3: Pfahlwald',aufgabe:'Triff die Boje in der Pfahlgasse',
   wind:[-1.5,-1.5],bojen:[{x:170},{x:210},{x:355,trick:1}],pfahl:[{x:260,h:100},{x:300,h:100},{x:400,h:100}],B:21,Z:10,B3:16},
  {id:'b3l3',name:'An die Bande',kapitel:'Bucht 3: Pfahlwald',aufgabe:'Triff über die Bande (Abpraller)',
   wind:[0,0],bojen:[{x:200},{x:260},{x:405,trick:1}],pfahl:[{x:350,h:150},{x:440,h:200,w:26,mauer:1}],
   tricks:[{art:'prall'}],B:17,Z:8,B3:10},
  // Bucht 4 · Brückenbucht: Brückendeck als Decke (prallt auch von unten ab)
  {id:'b4l1',name:'Unter der Brücke',kapitel:'Bucht 4: Brückenbucht',aufgabe:'Triff unter der Brücke',
   wind:[0,0],bojen:[{x:165},{x:200},{x:400}],pfahl:[],deck:{x:220,w:240,y:170,h:16},tricks:[{art:'unter'}],B:11,Z:8,B3:10},
  {id:'b4l2',name:'Über und unter',kapitel:'Bucht 4: Brückenbucht',aufgabe:'Triff unter und hinter der Brücke',
   wind:[0,0],bojen:[{x:165},{x:200},{x:400},{x:510,trick:1}],pfahl:[],deck:{x:220,w:240,y:170,h:16},
   tricks:[{art:'unter'},{art:'boje'}],B:15,Z:6,B3:11},
  {id:'b4l3',name:'Brückenpfeiler',kapitel:'Bucht 4: Brückenbucht',aufgabe:'Triff unter der Brücke bei Gegenwind ←',
   wind:[-1.5,1.5],bojen:[{x:165},{x:200},{x:400}],pfahl:[{x:330,h:40}],deck:{x:220,w:240,y:170,h:16},
   tricks:[{art:'unter',windMax:-0.5}],B:19,Z:11,B3:14},
  // Bucht 5 · Strömungsbucht: Bojen treiben, solange der Ballon fliegt; Pendelbojen
  {id:'b5l1',name:'Treibgut',kapitel:'Bucht 5: Strömungsbucht',aufgabe:'Triff die schnelle Gold-Boje',
   wind:[0,0],stroemung:0.20,bojen:[{x:200},{x:260},{x:330,gold:1,trick:1,drift:0.40}],pfahl:[],B:13,Z:9,B3:7},
  {id:'b5l2',name:'Wanderbojen',kapitel:'Bucht 5: Strömungsbucht',aufgabe:'Triff die wandernde Gold-Boje',
   wind:[0,0],bojen:[{x:220},{x:300,pendel:{A:40,P:120}},{x:400,gold:1,trick:1,pendel:{A:40,P:120}}],pfahl:[],B:10,Z:7,B3:5},
  {id:'b5l3',name:'Strudel',kapitel:'Bucht 5: Strömungsbucht',aufgabe:'Doppeltreffer: zweimal hintereinander',
   wind:[-2,2],stroemung:0.25,bojen:[{x:200},{x:260},{x:400}],pfahl:[{x:330,h:80}],tricks:[{art:'serie'}],B:16,Z:8,B3:10},
  // Bucht 6 · Nebelbucht mit Leuchtturm: Nebel verdeckt ferne Bojen, der Leuchtturm zeigt sie kurz
  {id:'b6l1',name:'Nebelbank',kapitel:'Bucht 6: Nebelbucht',aufgabe:'Blindwurf: Triff eine Boje im Nebel',
   wind:[0,0],nebel:330,bojen:[{x:210},{x:270},{x:400},{x:460}],pfahl:[],tricks:[{art:'nebel'}],B:11,Z:7,B3:7},
  {id:'b6l2',name:'Leuchtfeuer',kapitel:'Bucht 6: Nebelbucht',aufgabe:'Triff die Leuchtboje im Nebel',
   wind:[-1.5,1.5],nebel:300,bojen:[{x:200},{x:245},{x:400,trick:1}],pfahl:[{x:300,h:60}],B:19,Z:11,B3:13},
  {id:'b6l3',name:'Heimkehr',kapitel:'Bucht 6: Nebelbucht',aufgabe:'Drei Trickwürfe: über den Pfeiler, unter der Brücke, über die Bande',
   wind:[-2,2],nebel:380,bojen:[{x:150,drift:0.2},{x:260},{x:400},{x:445}],pfahl:[{x:475,h:200,w:26,mauer:1}],
   deck:{x:180,w:150,y:170,h:16},tricks:[{art:'pfahl'},{art:'unter'},{art:'prall'}],B:14,Z:8,B3:9},
];
const bojeLevel=lv=>BJ_LEVEL[lv|0]||BJ_LEVEL[0];
// Bot-Profil je Kader-Stufe im Bojen-Wurf: [Streuung, Windschätzung] (klug kommt aus BOT_KADER in solo.js).
// Steht über der Marke SPIEL-CONTROLLER, damit die Suite es aus der Quelle liest (eine Quelle, kein Drift).
// Phase 3 (Rest-Befund P4): Zwischen Pieps und Flinka liegen im Duell nur 66,9 %; Kuno muss in dieses Fenster.
// Streuung 0,78 (an 300 Läufen gesucht) ergab bei 2000 nur 53,4 % gegen Pieps; 0,66/0,25 → 56,8 % gegen Pieps,
// Flinka gegen Kuno 57,0 % (_arbeit/bojen/p3_kader_probe.txt). Die Zielwahl (klug) war nicht die Ursache.
const BJ_BOT_PROFIL=[null,[0.88,0],[0.66,0.25],[0.40,0.45],[0.14,0.90],[0.04,0.98]];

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
// Trick-Bojen mit Pfahl oder Deck und Bojen mit eng:1 liegen in engen Fenstern: dort nur ±6 px, sonst ±14 px.
function bojeBuchtBojen(L,seed,satz){
  const rnd=bjRng(seed+satz*131+7),eng=!!(L.pfahl.length||L.deck);
  return L.bojen.map((d,i)=>{
    const j=satz?Math.round((rnd()*2-1)*((d.trick&&eng)||d.eng?6:14)):0;
    const b={id:satz*10+i,x:d.x+j,baseY:BJ_WASSER-6,r:d.gold?14:18,pkt:d.gold?2:1,gold:!!d.gold,trick:!!d.trick,
      phase:rnd()*Math.PI*2,weg:false};
    const dr=d.drift!=null?d.drift:(L.stroemung||0);if(dr)b.drift=dr;
    if(d.pendel){b.pendel={A:d.pendel.A,P:d.pendel.P};}
    return b;
  });
}
// Hindernisse einer Bucht: Pfähle und Kaimauer, dazu das Brückendeck (prallt auch von unten ab) mit seinem Pfeiler
function bojeBuchtHindernis(L){
  const h=L.pfahl.map(p=>({x:p.x,y:BJ_WASSER-p.h,w:p.w||20,h:p.h+16,mauer:!!p.mauer}));
  if(L.deck){const d=L.deck;h.push({x:d.x,y:d.y,w:d.w,h:d.h,deck:true});
    h.push({x:d.x+d.w-14,y:d.y+d.h,w:14,h:BJ_WASSER+16-(d.y+d.h),pfeiler:true});}
  return h;
}
// Strömung: Bojen treiben nach rechts, am Buchtrand (x 500) tauchen sie bei x 170 wieder auf
const BJ_DRIFT_MIN=170,BJ_DRIFT_MAX=500;
const bjUmlauf=x=>{const w=BJ_DRIFT_MAX-BJ_DRIFT_MIN;while(x>BJ_DRIFT_MAX)x-=w;return x;};
// Lage einer Boje im Flugschritt k des laufenden Wurfs (k = 0: beim Zielen). Rein: liest st, schreibt nichts.
// Pendel: x + A·sin(2π(k + P·Wurfnummer·0,37)/P) · Strömung: x + drift·k (die Lage nach dem Wurf schreibt bojeWurfAnwenden fest)
function bojeBX(st,b,k){
  let x=b.x;
  if(b.pendel){const P=b.pendel.P;x+=b.pendel.A*Math.sin(2*Math.PI*(k+P*(st.wurf||0)*0.37)/P);}
  if(b.drift)x=bjUmlauf(x+b.drift*k);
  return x;
}
// Nebel (nur Anzeige): Bojen ab der Sichtgrenze sind verdeckt, außer im Elfmeterschießen
function bojeVerdeckt(st,b,x){const L=bojeLevel(st.lv);return !!(L.nebel&&!st.elf&&(x!=null?x:b.x)>=L.nebel);}
// Trickwurf-Bedingungen der Bucht, die dieser Wurf erfüllt (Indizes in L.tricks). Rein, aus Zustand und Wurfergebnis.
function bojeTricksVon(L){return L.tricks||(L.bojen&&L.bojen.some(b=>b.trick)?[{art:'boje'}]:[]);}
function bojeTrickPasst(st,L,t,erg,b,j){
  if(erg.treffer==null||!b)return false;
  if(t.windMax!=null&&!(st.wind<=t.windMax))return false;
  if(t.windAbs!=null&&!(Math.abs(st.wind)>=t.windAbs))return false;
  const bx=erg.ort.x;
  if(t.art==='boje')return !!b.trick;
  if(t.art==='treffer')return true;
  if(t.art==='prall')return erg.prall>=1;
  if(t.art==='nebel')return !!(L.nebel&&bx>=L.nebel);
  if(t.art==='serie')return !!(st.serie&&st.serie[j]>=1);
  if(t.art==='unter'){const d=L.deck;if(!d||!(bx>d.x&&bx<d.x+d.w))return false;
    const pkt=erg.pfad.filter(p=>p[0]>d.x&&p[0]<d.x+d.w);return pkt.length>0&&pkt.every(p=>p[1]-8>=d.y+d.h-0.01);}
  if(t.art==='pfahl')return erg.prall===0&&st.hindernis.some(h=>!h.deck&&!h.mauer&&bx>h.x+h.w);
  return false;
}
function bojeTrickErfuellt(st,erg,b,j){
  const L=bojeLevel(st.lv),out=[];
  bojeTricksVon(L).forEach((t,i)=>{if(bojeTrickPasst(st,L,t,erg,b,j))out.push(i);});
  return out;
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
    st.hindernis=bojeBuchtHindernis(L);st.serie={};st.trickSet={};
    st.ziel=st.allein?L.Z:BJ_MP_ZIEL[n];st.maxRunden=st.allein?999:BJ_MP_RUNDEN[n];
    if(st.allein){st.B=L.B;st.B3=L.B3;}
  }
  return st;
}

// Steg eines Spielers (0 links, 1 rechts). Freies Spiel: Spieler 1/3 links, 2/4 rechts. Buchten: alle links (Z23, B8).
// Ungerade Zahl (Phase 3, Rest-Befund P4): Wer allein an einem Steg steht, hat die nahen Bojen für sich (gemessen zu
// dritt: 60,2 % Treffer je Wurf statt 52,6–55,0 %). Bis v16.44 stand immer Platz 2 allein (42,1 % Siege). Jetzt
// steht der Beginner der Runde allein (er wechselt je Runde, also wandert der Alleinplatz) und die Seiten wechseln
// je Runde. Gemessen (_arbeit/bojen/p3_p4_ursache.js, 2000 Partien): 32,5 / 33,6 / 33,9 %; die anderen fünf
// Varianten (Alleinplatz 2. oder 3. der Runde, mit/ohne Seitenwechsel) lagen bei bis zu 36,7 %.
function bojeSteg(i,st){
  if(st&&st.einSteg)return 0;
  const n=st?st.ids.length:2;
  if(n%2===1){const r=st.runde-1,k=((i-r)%n+n)%n;return((k===0?1:0)+r)%2;}
  return i%2;
}
function bojeStartPos(turnIdx,st){
  return bojeSteg(turnIdx,st)===0?{x:64,y:BJ_WASSER-30,seite:1}:{x:BJ_W-64,y:BJ_WASSER-30,seite:-1};
}

// Reine deterministische Wurf-Simulation (für Host, Vorschau, Bot & Node-Testsuite!)
function bojeSimuliereWurf(st,turnIdx,vx,vy){
  const start=bojeStartPos(turnIdx,st);
  let x=start.x,y=start.y,cvx=vx,cvy=vy,prall=0,ds=0,pp=[];
  const pfad=[[x,y,cvx,cvy]];
  for(let k=0;k<280;k++){
    const next=bojeStep(x,y,cvx,cvy,st.wind);
    x=next.x;y=next.y;cvx=next.vx;cvy=next.vy;
    pfad.push([x,y,cvx,cvy]);
    // Hindernis-Abpraller (Trickshots!). Das Brückendeck kennt auch die Unterseite (Phase 3, Befund B9: vorher
    // sprangen 10 von 69 Stößen von unten über das Deck); Pfähle reichen bis unter das Wasser und brauchen sie nicht.
    for(const h of st.hindernis){
      if(x+8>h.x&&x-8<h.x+h.w&&y+8>h.y&&y-8<h.y+h.h){
        const links=Math.abs((x+8)-h.x),rechts=Math.abs((x-8)-(h.x+h.w)),oben=Math.abs((y+8)-h.y);
        const unten=h.deck?Math.abs((y-8)-(h.y+h.h)):1e9;
        if(unten<links&&unten<rechts&&unten<oben){cvy=Math.abs(cvy)*0.72;y=h.y+h.h+8;ds++;}
        else if(oben<links&&oben<rechts){cvy=-Math.abs(cvy)*0.72;y=h.y-8;}
        else{cvx=-cvx*0.72;x=links<rechts?h.x-8:h.x+h.w+8;}
        prall++;pp.push([pfad.length-1,x,y,cvx,cvy]);   // nur Anzeige: Funkeln an der Prallstelle
        if(prall>2)return{treffer:null,wasser:{x,y},pfad,prall,deckStoss:ds,prallPunkte:pp,prallIdx:pfad.length-1};
      }
    }
    // Bojen-Treffer (Strömung und Pendel: Lage im Flugschritt k+1)
    for(const b of st.bojen){
      if(b.weg)continue;
      const bx=bojeBX(st,b,k+1);
      const d=Math.hypot(x-bx,y-(b.baseY-8));
      if(d<=b.r+7){
        return{treffer:b.id,pkt:b.pkt,gold:b.gold,ort:{x:bx,y:b.baseY-8},pfad,prall,deckStoss:ds,prallPunkte:pp};
      }
    }
    // Wasser oder Spielfeldrand
    if(y>=BJ_WASSER+6||x<-24||x>BJ_W+24){
      return{treffer:null,pkt:0,wasser:{x:Math.max(16,Math.min(BJ_W-16,x)),y:BJ_WASSER+2},pfad,prall,deckStoss:ds,prallPunkte:pp};
    }
  }
  return{treffer:null,pkt:0,wasser:{x,y:BJ_WASSER+2},pfad,prall,deckStoss:ds,prallPunkte:pp};
}

// Sternregel (Entwurf §2): ★ Ziel mit dem Vorrat · ★★ + Trickwurf · ★★★ + höchstens B3 Ballons
function bojeSterne(st,j){
  let s=(st.pkt[j]||0)>=st.ziel?1:0;
  const n=bojeTricksVon(bojeLevel(st.lv)).length,erf=(st.trickSet&&st.trickSet[j])||[];
  if(s&&(st.tricks[j]||0)>0&&erf.length>=n)s=2;   // ★★: jede Trickwurf-Bedingung der Bucht mindestens einmal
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
  const L=bojeLevel(st.lv);
  if(erg.treffer!=null){
    const b=st.bojen.find(x=>x.id===erg.treffer);
    const erf=st.bucht?bojeTrickErfuellt(st,erg,b,j):[];
    if(b){b.weg=true;erg.trick=erf.length>0;}
    if(erg.trick){st.tricks[j]=(st.tricks[j]||0)+1;erg.trickArt=erf;if(st.bonus){erg.pkt+=1;erg.bonus=true;}
      const s=st.trickSet[j]=st.trickSet[j]||[];erf.forEach(i=>{if(!s.includes(i))s.push(i);});}
    st.pkt[j]=(st.pkt[j]||0)+erg.pkt;
  }
  if(st.bucht){
    st.serie[j]=erg.treffer!=null?(st.serie[j]||0)+1:0;
    // Strömung: die Lage nach dem Flug gilt ab jetzt (Summe der Flugschritte aller Würfe, rein nachrechenbar)
    const k=erg.pfad.length-1;
    for(const b of st.bojen)if(!b.weg&&b.drift){erg.drift=(erg.drift||0)+b.drift*k;b.x=bojeBX(st,b,k);}
  }
  // Solo in der Bucht: bis zum Ziel oder bis der Ballon-Vorrat leer ist
  if(st.allein){
    if(st.pkt[j]>=st.ziel){st.win=j;st.sterne=bojeSterne(st,j);return erg;}
    if(st.wurf>=st.B){st.win='aus';st.sterne=0;return erg;}
    // Neuer Satz: wenn nur Trick-Bojen übrig sind. Level mit Bedingungs-Tricks (L.tricks, ab Bucht 2) schon bei einer
    // übrigen Boje: sonst wartet die letzte (oft die hinter dem Pfahl) allein (L6: 29 % statt 58 % Treffer je Wurf).
    const rest=st.bojen.filter(b=>!b.weg);
    if(rest.every(b=>b.trick)||(L.tricks&&rest.length<=1)){st.satz++;st.bojen=bojeBuchtBojen(L,st.seed,st.satz);}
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
  // Suche per Raster auf geschätzten Wind (Bot schätzt Wind nur teils!)
  const merkSt={...st,wind:st.wind*(profil.bojeWind!=null?profil.bojeWind:0.6)};
  const suche=(z,pred)=>{
    let best=null,bestDist=1e9;
    for(let ang=12;ang<=78;ang+=3){
      const rad=ang*Math.PI/180;
      for(let spd=2.5;spd<=BJ_MAX_V+1e-9;spd+=0.5){
        const vx=Math.cos(rad)*spd*dir,vy=-Math.sin(rad)*spd;
        if(vy>-1.4)continue;
        const sim=bojeSimuliereWurf(merkSt,turnIdx,vx,vy);
        if(sim.treffer===z.id&&(!pred||pred(sim,z)))return{vx,vy,d:0};
        if(pred)continue;
        const end=sim.pfad[sim.pfad.length-1];
        const d=Math.hypot(end[0]-z.x,end[1]-(z.baseY-8));
        if(d<bestDist){bestDist=d;best={vx,vy,d};}
      }
    }
    return best||{vx:6*dir,vy:-8,d:1e9};
  };
  // Löser (profil.trick): sucht einen Wurf, der eine noch offene Trickwurf-Bedingung erfüllt (dasselbe Prädikat
  // wie die Wertung). Windbedingungen liest er am echten Wind (das Kind sieht die Anzeige); passt keiner, normal.
  let best=null;
  if(profil.trick&&st.bucht){
    const j=st.ids[turnIdx],L=bojeLevel(st.lv),erf=(st.trickSet&&st.trickSet[j])||[];
    bojeTricksVon(L).some((t,i)=>{
      if(erf.includes(i))return false;
      if(t.windMax!=null&&!(st.wind<=t.windMax))return false;
      if(t.windAbs!=null&&!(Math.abs(st.wind)>=t.windAbs))return false;
      const nur={...t,windMax:null,windAbs:null};
      const pred=(sim,b)=>bojeTrickPasst({...merkSt,wind:st.wind},L,nur,sim,b,j);
      const kand=aktive.filter(b=>t.art!=='boje'||b.trick);
      for(const b of kand){const s=suche(b,pred);if(s.d===0){best=s;return true;}}
      return false;
    });
  }
  if(!best){
    best=suche(ziel);
    if(best.d>0)for(const b of aktive){if(b===ziel)continue;const s=suche(b);if(s.d===0){best=s;break;}}
  }
  const streu=profil.bojeStreu!=null?profil.bojeStreu:0.25;
  const jx=(rnd()*2-1)*streu*7.2,jy=(rnd()*2-1)*streu*6.0;
  const vx=Math.max(-BJ_MAX_V,Math.min(BJ_MAX_V,best.vx+jx));
  const vy=Math.max(-BJ_MAX_V,Math.min(-1.4,best.vy+jy));
  return{vx,vy};
}

