/* ═ stern.js · Wettflug: Regeln (22.12.2026, Zero: „Wettflug“). Reiner Kern, liegt auf stern_kern.js auf.
   Zwei Schiffe fliegen dieselbe Strecke, jedes mit eigener Mannschaft und eigenem Zustand. Sie stoßen nicht zusammen.
   Schilde zählen hier nicht: Ein verpasstes Tor oder ein Brocken bremst, ein Goldring gibt Schub. Wer zuerst im Ziel ist, gewinnt.
   Zusätzlich im Zustand eines Schiffs: v = Tempo als Vielfaches von L.tempo · schub = Frames Ringschub, die noch bleiben. */
const SF_RENNEN={id:'W1',altIndex:-1,name:'Wettflug',kapitel:'Gegeneinander',text:'Zwei Schiffe, eine Strecke',ab:16101,vorn:true,ohneSterne:true,rennen:true,sym:'rakete',
  typ:'P',seed:1818,tempo:2.8,tore:25,abstand:1.9,tor:105,sprung:95,ringe:12,ast:6,ar:[20,30],schilde:99,R2:0};
const SF_WAHL=SF_LEVEL.concat(SF_RENNEN);               // Levelwahl; hinten angehängt, denn der Platz ist die Nummer im Netz
const WF_START=0.5,WF_BREMSE=0.4,WF_ANLAUF=0.0065,WF_SCHUB=1.3,WF_SCHUB_DAUER=75;   // Tempo am Start, nach einem Fehler, Zuwachs je Frame, Ringschub
const WF_WIND=[0.12,0.18];                              // Windschatten: je Sekunde Rückstand so viel schneller, höchstens
const wfNeu=L=>Object.assign(sfNeu(L,Math.random,2),{v:WF_START,schub:0});
const wfVorsprung=(a,b,L)=>(a.s-b.s)/(L.tempo*180);     // in Sekunden bei vollem Tempo
// Ein Schritt für beide Schiffe. Rückgabe: Ereignisse je Schiff. Fertig, sobald eines im Ziel ist (wfSieger).
function wfSchritt(schiffe,L,kraefte,dt){
  const hinten=schiffe.map((s,i)=>Math.max(0,wfVorsprung(schiffe[1-i],s,L)));
  return schiffe.map((s,i)=>{
    const ev=sfSchrittT(s,L,kraefte[i],dt,Math.random);
    for(const e of ev)if(e[0]==='treffer'){s.v=WF_BREMSE;s.schub=0;}else if(e[0]==='ring')s.schub=WF_SCHUB_DAUER;
    s.schub=Math.max(0,s.schub-dt);
    const ziel=(s.schub>0?WF_SCHUB:1)*(1+Math.min(WF_WIND[1],hinten[i]*WF_WIND[0]));
    s.v=s.v<ziel?Math.min(ziel,s.v+WF_ANLAUF*(s.schub>0?3:1)*dt):Math.max(ziel,s.v-0.01*dt);
    return ev;});
}
// 0 oder 1 = dieses Schiff ist zuerst im Ziel, 2 = beide im selben Augenblick, -1 = noch offen
function wfSieger(schiffe){
  const [a,b]=schiffe;if(!a.ende&&!b.ende)return -1;
  if(a.ende&&b.ende)return a.s===b.s?2:a.s>b.s?0:1;
  return a.ende?0:1;
}
/* Mannschaften: ids gemischt abwechselnd auf beide Schiffe. Fehlt bei ungerader Zahl ein Kind, fliegt ein Bot mit („b1“).
   Allein gegen die Bots: das Kind mit seinem Bot gegen zwei Bots. */
function wfMannschaften(ids,rnd){
  if(ids.includes('bot'))return [ids.slice(),['b1','b2']];
  const l=ids.slice();for(let i=l.length-1;i>0;i--){const k=Math.floor(rnd()*(i+1));[l[i],l[k]]=[l[k],l[i]];}
  if(l.length%2)l.push('b1');
  return [l.filter((_,i)=>i%2===0),l.filter((_,i)=>i%2===1)];
}
