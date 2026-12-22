/* ═ Bojen-Wurf · Regeln „Hafen verteidigen“ (22.12.2026, Zero): Alle gegen die Boote, gemeinsam vom selben Steg.
   Rundenablauf wie „Alle zugleich“ (bojen_zugleich.js): alle zielen, alle Ballons fliegen, dann rücken die Boote ein Stück vor.
   Ein Boot ist für den Regelkern eine Boje (x, baseY, r) mit Zusätzen: art, hp (nötige Treffer), zug (Strecke je Runde),
   von (wer schon traf), drift (fährt auch im Flug). Erreicht ein Boot den Kai, geht eine Lampe aus. Geht die letzte aus, ist es vorbei.
   Reiner Kern: Zustand = f(Seed, Spielerzahl, Rundenliste). */
BJ_LEVEL.push({id:'hafen',name:'Hafen verteidigen',ab:16101,text:'Gemeinsam gegen die Boote',kapitel:'Alle auf einmal',zugleich:true,hafen:true});
const BH_KAI=172,BH_START=575,BH_LAMPEN=5,BH_LETZTE=11;     // Kai (hier geht eine Lampe aus), Start der Boote, letzte Runde mit neuen Booten
// ruder: ein Treffer · flitzer: klein, schnell, fährt auch im Flug · frachter: braucht zwei verschiedene Kinder · kapitaen: am Schluss, zählt jeden Treffer
const BH_ART={ruder:{r:18,hp:1,zug:70},flitzer:{r:15,hp:1,zug:100,drift:-.28},frachter:{r:24,hp:2,zug:54},kapitaen:{r:28,hp:0,zug:66}};
// Neue Boote je Runde, wächst langsam. BH_MENGE: Faktor je Kinderzahl, gemessen mit _tests/bojen_hafen_sim.js, damit das Spiel
// allein, zu zweit, zu dritt und zu viert etwa gleich schwer ist (zu viert treffen oft zwei dasselbe Boot).
const BH_DRUCK=[.60,.55,.62,.70,.74,.80,.85,.90,.95,1,0],BH_MENGE=[0,1.2,2.1,2.8,3.5];
// Zu dritt und zu viert fahren die Boote schneller und öfter als Frachter: Mehr Boote passen nicht nebeneinander, ohne dass sie Schlange stehen
// Kind und Rechner: weniger Boote als bei zwei Kindern, sonst wäre es mit Pieps schwerer als ganz allein
const BH_MIT_BOT=1.6;
const BH_TEMPO=[0,1,1.1,1.25,1.4],BH_FRACHT=[0,.2,.24,.34,.42];
const bojeHBoot=(st,art,x)=>{const A=BH_ART[art];st.nr++;return {id:st.nr,boot:art,x,baseY:BJ_WASSER-6,r:A.r,pkt:0,gold:false,phase:st.nr*1.7,weg:false,hp:art==='kapitaen'?1+st.ids.length*2:art==='frachter'&&st.ids.length<2?1:A.hp,zug:Math.round(A.zug*(BH_TEMPO[st.ids.length]||1.4)),von:[],...(A.drift?{drift:A.drift}:{})};};
function bojeHNeu(ids,seed,lv){
  const st={zugleich:true,hafen:true,einSteg:true,lv,seed,ids:ids.slice(),pkt:{},runde:1,maxRunden:BH_LETZTE,turnIdx:0,wurf:0,win:null,stechen:null,
    bojen:[],hindernis:[],wind:0,lampen:BH_LAMPEN,rest:.5,nr:0,versenkt:0};
  ids.forEach(j=>st.pkt[j]=0);bojeHNachschub(st);return st;
}
// Neue Boote und Wind der Runde: nur aus Seed, Runde und Spielerzahl
function bojeHNachschub(st){
  const rnd=bjRng(st.seed+st.runde*6151+17);rnd();const n=st.ids.length,neu=[];
  st.wind=st.runde<3?0:Math.round((rnd()*2-1)*Math.min(2.5,st.runde*.3)*2)/2;
  if(st.runde===BH_LETZTE)neu.push('kapitaen');
  else if(st.runde<BH_LETZTE){
    st.rest+=BH_DRUCK[st.runde-1]*(st.ids.includes('bot')?BH_MIT_BOT:BH_MENGE[n]||n*.7);
    while(st.rest>=1){const u=rnd(),art=st.runde>=3&&u<(BH_FRACHT[n]||.42)&&st.rest>=1.8?'frachter':st.runde>=3&&u>.76?'flitzer':'ruder';neu.push(art);st.rest-=art==='frachter'?1.8:1;}
  }
  neu.forEach((art,i)=>st.bojen.push(bojeHBoot(st,art,BH_START+i*30-Math.round(rnd()*40))));
  bojeHAbstand(st);
}
// Boote liegen nie ineinander: Wer aufschließt, bleibt hinter dem vorderen. So sieht jedes Kind, welches Boot es nimmt
function bojeHAbstand(st){st.bojen.sort((a,b)=>a.x-b.x);for(let i=1;i<st.bojen.length;i++){const v=st.bojen[i-1],b=st.bojen[i];b.x=Math.max(b.x,v.x+(v.r+b.r)*1.15);}}
// Eine Runde: alle Ballons fliegen durch dieselbe Lage, dann zählen die Treffer, dann fahren die Boote
function bojeHRunde(st,w){
  const erg={};
  for(const j of st.ids){const v=bojeZSchub(st,w[j]);if(!v)continue;const e=bojeSimuliereWurf(st,0,v[0],v[1]);e.v=v;e.pkt=0;erg[j]=e;}
  // Erst alle Treffer dieser Runde sammeln, dann rechnen: Treffen zwei dasselbe Boot, zählt es für beide, egal wer zuerst in der Liste steht
  const vorher={};st.bojen.forEach(b=>vorher[b.id]=b.von.slice());
  for(const j in erg){const e=erg[j];if(e.treffer==null)continue;const b=st.bojen.find(q=>q.id===e.treffer);e.boot=b.boot;
    if(b.boot==='frachter'&&st.ids.length>1&&vorher[b.id].includes(j)){e.nochmal=true;continue;}                                  // ein anderes Kind muss ran
    st.pkt[j]++;b.von.push(j);b.hp=Math.max(0,b.hp-1);}
  st.bojen.forEach(b=>{if(b.hp<=0){b.weg=true;st.versenkt++;for(const j in erg)if(erg[j].treffer===b.id&&!erg[j].nochmal)erg[j].versenkt=true;}});
  st.angelegt=[];
  st.bojen.forEach(b=>{if(b.weg)return;b.x-=b.zug;if(b.x<=BH_KAI){b.weg=true;b.am=true;st.angelegt.push(b.id);st.lampen-=b.boot==='kapitaen'?2:1;}});
  st.bojen=st.bojen.filter(b=>!b.weg);st.wurf++;
  if(st.lampen<=0){st.lampen=0;st.win='aus';return erg;}
  if(st.runde>=BH_LETZTE&&!st.bojen.length){st.win='H';return erg;}
  st.runde++;bojeHNachschub(st);return erg;
}
const bojeHSterne=st=>st.win!=='H'?0:st.lampen>=5?3:st.lampen>=3?2:1;
// Bots helfen: Sie nehmen meist das vorderste Boot, das sie noch treffen dürfen, je nach Charakter auch ein anderes
function bojeHZiel(st,j,stufe,rnd){
  const b=st.bojen.filter(q=>!(q.boot==='frachter'&&q.von.includes(j)&&st.ids.length>1));if(!b.length)return st.bojen[0]||null;
  const treu=[0,.45,.85,.35,.7,.8][stufe]||.6;return rnd()<treu?b[0]:b[Math.floor(rnd()*b.length)];
}
function bojeHBotWurf(st,j,stufe,profil,rnd){
  rnd=rnd||Math.random;const z=bojeHZiel(st,j,stufe,rnd);if(!z)return [6,-8];
  const v=bojeBotWurf({...st,bojen:[z]},0,{...profil,klug:0},rnd);return [v.vx,v.vy];
}
