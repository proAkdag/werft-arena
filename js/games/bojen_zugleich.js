/* ═ Bojen-Wurf · Regeln der Modi, in denen alle zugleich werfen (22.12.2026, Zero: „Alle werfen zugleich“)
   Reiner Kern, liegt auf bojen_kern.js auf und ändert dort nichts. Jede Runde: Alle zielen dieselbe Zeit, dann fliegen alle
   Ballons auf einmal. Faire Lage (Zero): Jedes Kind wirft von derselben Stelle auf dieselben Bojen, bei demselben Wind und über
   denselben Pfahl. Ballons stoßen nicht zusammen, und eine getroffene Boje zählt für jeden, der sie in dieser Runde trifft:
   So hängt kein Ergebnis davon ab, wer an welcher Stelle der Liste steht oder wessen Gerät schneller ist.
   Zustand = f(Seed, Rundenliste). Eine Runde in der Liste: {jid:[vx,vy], …}; wer fehlt, hat nicht geworfen. */
const BZ_RUNDEN=6,BZ_STECHEN=4;                        // sechs Runden, die letzte zählt doppelt; danach höchstens vier Stechen
const BZ_ZONEN=[[165,205,1,18],[270,320,2,18],[445,505,3,14]];   // Boje je Runde: von, bis, Punkte, Radius
// Neue Level hinten an: Die Nummer eines alten Levels bleibt, wie ältere Geräte sie kennen (Anzeigefolge: gBojen.level)
BJ_LEVEL.push({id:'zugleich',name:'Alle zugleich',ab:16101,text:'Alle werfen im selben Moment',kapitel:'Alle auf einmal',zugleich:true,ohneSterne:true});
const BZ_LV=BJ_LEVEL.length-1;
const bojeZSchub=(st,v)=>v&&isFinite(v[0])&&isFinite(v[1])?[Math.max(-BJ_MAX_V,Math.min(BJ_MAX_V,+v[0])),Math.max(-BJ_MAX_V,Math.min(-1.4,+v[1]))]:null;

function bojeZNeu(ids,seed,lv){
  const st={zugleich:true,einSteg:true,lv,seed,ids:ids.slice(),pkt:{},runde:1,maxRunden:BZ_RUNDEN,turnIdx:0,wurf:0,win:null,stechen:null};
  ids.forEach(j=>st.pkt[j]=0);bojeZAufstellen(st);return st;
}
// Lage einer Runde: nur aus Seed und Rundennummer, für alle gleich
function bojeZAufstellen(st){
  const rnd=bjRng(st.seed+st.runde*7919+31),z=(a,b)=>Math.round(a+rnd()*(b-a));rnd();
  if(st.stechen){                                      // Stechen: eine Boje, jede Runde kleiner, kein Wind
    st.wind=0;st.hindernis=[];
    st.bojen=[{id:st.runde*10,x:320,baseY:BJ_WASSER-6,r:Math.max(10,18-2*(st.stechen.n-1)),pkt:0,gold:true,elf:true,phase:0,weg:false}];return;
  }
  // Der Wind wächst mit den Runden: erst ruhig, am Ende bis 4
  const stark=Math.min(4,st.runde*.8);st.wind=st.runde===1?0:Math.round((rnd()*2-1)*stark*2)/2;
  st.bojen=BZ_ZONEN.map(([a,b,p,r],i)=>({id:st.runde*10+i,x:z(a,b),baseY:BJ_WASSER-6,r,pkt:p,gold:p===3,phase:rnd()*6.28,weg:false}));
  // Ab Runde 3 steht ein Pfahl zwischen der mittleren und der fernen Boje, mit genug Platz dahinter
  const ph=z(44,64),px=z(348,362);st.hindernis=st.runde>=3?[{x:px,y:BJ_WASSER-ph,w:20,h:ph+16}]:[];
}
const bojeZFaktor=st=>!st.hafen&&!st.stechen&&st.runde===st.maxRunden?2:1;
const bojeZDabei=st=>st.stechen?st.stechen.ids:st.ids;   // wer in dieser Runde wirft
// Eine Runde anwenden. Jeder Ballon fliegt für sich durch dieselbe Lage. Rückgabe {jid: Wurfergebnis}
function bojeZRunde(st,w){
  const erg={},f=bojeZFaktor(st);
  for(const j of bojeZDabei(st)){const v=bojeZSchub(st,w[j]);if(!v)continue;
    const e=bojeSimuliereWurf(st,0,v[0],v[1]);e.v=v;if(e.treffer!=null&&!st.stechen){e.pkt*=f;st.pkt[j]+=e.pkt;}else if(st.stechen){e.elf=true;e.pkt=0;}
    erg[j]=e;}
  st.wurf++;
  if(st.stechen){
    const s=st.stechen,tr=s.ids.filter(j=>erg[j]&&erg[j].treffer!=null);
    if(tr.length&&tr.length<s.ids.length)s.ids=tr;
    if(s.ids.length===1){st.win=s.ids[0];st.imStechen=true;}
    else if(s.n>=BZ_STECHEN)st.win='D';
    else{s.n++;st.runde++;bojeZAufstellen(st);}
    return erg;
  }
  if(st.runde>=st.maxRunden){
    const m=Math.max(...st.ids.map(j=>st.pkt[j])),vorn=st.ids.filter(j=>st.pkt[j]===m);
    if(vorn.length===1){st.win=vorn[0];return erg;}
    st.stechen={ids:vorn,n:1};
  }
  st.runde++;bojeZAufstellen(st);return erg;
}
// Welche Boje nimmt ein Bot? Jeder Charakter wählt anders: Pieps irgendeine, Kuno die sichere, Flinka die ferne,
// Robo rechnet, Omega auch und spielt mit Vorsprung sicher.
function bojeZZiel(st,j,stufe,rnd){
  const b=st.bojen;if(b.length===1)return b[0];
  if(stufe===2)return rnd()<.7?b[0]:b[1];
  if(stufe===3)return rnd()<.6?b[2]:b[1];
  if(stufe===4)return rnd()<.5?b[1]:b[2];
  if(stufe===5){const vor=st.pkt[j]-Math.max(0,...st.ids.filter(i=>i!==j).map(i=>st.pkt[i]));return vor>=3&&st.runde>=st.maxRunden-1?b[0]:b[2];}
  return b[Math.floor(rnd()*b.length)];
}
function bojeZBotWurf(st,j,stufe,profil,rnd){
  rnd=rnd||Math.random;const v=bojeBotWurf({...st,bojen:[bojeZZiel(st,j,stufe,rnd)]},0,profil,rnd);return [v.vx,v.vy];
}
