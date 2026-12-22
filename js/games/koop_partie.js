/* ═ Kristallwacht · Partie (Datei 3 von 8, Reihenfolge in build.py JS_ORDER). Tore, Start, Heldenwerte, Wahl und Kauf, Händler, Markt.
   Rein: kein DOM, kein Netz, kein Spielzustand außerhalb von st. Node-Proben lesen alle Teile über _tests/_koop_quelle.js. */
// ── Tore
function kpToreStart(L,nSp){
  if(L.wild)return [];
  if(L.torWahl)return KP_TOR_FOLGE.slice(0,kpTorMin(nSp));
  return (L.tore||[]).filter(t=>!t[1]||nSp>=t[1]).map(t=>t[0]);}
const kpTorWahlOffen=st=>!!(st.held&&st.L.torWahl)&&st.pause>0&&st.k>0&&st.welle<=kpWellenZahl(st.L);
// Mehr Ertrag je Tor (Z37): jedes Tor über der Mindestzahl gibt +KP_TOR_BONUS auf Gold und Erfahrung
const kpTorBonus=st=>st.L.torWahl?1+KP_TOR_BONUS*Math.max(0,kpTorZaehlt(st)-st.torMin):1;
// „Ein Tor mehr“ (Zero 16.12.: die Spieler wählen die Anzahl, nicht die Lage): i wird nicht mehr beachtet, der Platz
// wird aus den freien Plätzen gewürfelt und steht sofort auf der Karte. Rückgabe true = geöffnet.
function kpTorOeffnen(st,j,i,ev){
  const frei=kpTorPool(st).filter(t=>!st.tore.includes(t));
  if(!st.w[j]||!kpTorOffen(st,j))return false;
  const pool=frei.length?frei:kpTorPool(st),t=pool[Math.floor(kpZufall(st)*pool.length)];   // alle Plätze offen: noch ein Trupp am selben Platz, ohne Obergrenze (Z122)
  st.tore.push(t);st.torWelle=st.welle;if(!(st.pause>0))st.torNeu=(st.torNeu|0)+1;(ev||[]).push(['tor',t,j]);return true;}
// Gegner je Tor (Z37: jedes offene Tor bringt gleich viele). Belagerung: d.n gilt für 2 Tore, also d.n/2 je Tor;
// Lernkarten: die Welle (× Spielerzahl wie bisher) verteilt sich gleich auf die festen Tore.
function kpProTor(st,d){const L=st.L,n=Math.max(1,st.tore.length);
  // Lernkarte mit Torwahl: die Welle gilt für die Mindestzahl, jedes Tor darüber bringt gleich viele mehr (wie Belagerung)
  if(L.torWahl&&!L.jeTor)return Math.max(1,Math.round(d.n*kpSkala(st.nW)*(L.nF||1)/Math.max(1,st.torMin)));
  const sk=L.skala?L.skala[Math.max(1,Math.min(4,st.nW))-1]:kpSkala(st.nW);   // L.skala (Probespiel): eigene Gegnerzahl je Spielerzahl
  return L.jeTor?Math.max(1,Math.round(d.n/2*(L.nF||1))):Math.max(1,Math.round(d.n*sk*(L.nF||1)/n));}
function kpWelleRest(st,w){
  if(st.L.wild)return kpWellenGroesse(w,st.nW)+(st.held?Math.round(w*1.5):0);
  const d=st.L.wellen[w-1];return d?kpProTor(st,d)*Math.max(1,st.tore.length):0;}
// Probespiel: Torzahl je Welle (toreN, sonst wie bisher) und Zange: zwei gegenüberliegende Tore (Platz i und i+4)
const kpTorZahl=(st,w)=>{const d=!st.L.wild&&st.L.wellen&&st.L.wellen[w-1];return d&&d.toreN||st.tore.length;};
function kpZangeLage(st,w){const d=!st.L.wild&&st.L.wellen&&st.L.wellen[w-1];if(!d||!st.tore.length)return;
  if(d.muster==='ueberfall'){const zahl=st.tore.length;st.tore=KP_UEBERFALL_TORE.slice(0,Math.min(st.tore.length,KP_UEBERFALL_TORE.length)).concat(st.tore.filter(t=>!KP_UEBERFALL_TORE.includes(t))).slice(0,zahl);while(st.tore.length<zahl)st.tore.push(KP_UEBERFALL_TORE[st.tore.length%KP_UEBERFALL_TORE.length]);return;}
  if(d.zange&&!st.L.belagerung)st.tore=[st.tore[0],(st.tore[0]+4)%8];}   // Probespiel: zwei gegenüberliegende Tore; Belagerung: alle Tore zugleich
function kpZangeTrupps(st,rnd){let n=0;
  for(const t of st.tore){if((st.torRest[t]|0)<=0)continue;const m=Math.min(st.torRest[t],1+Math.floor(rnd()*(st.L.trupp||1)));st.torRest[t]-=m;
    for(let i=0;i<m;i++)st.s.push(kpGegner(st,rnd,t,i));n+=m;}
  return n;}
function kpWelleStart(st,w){st.rest=st.restStart=kpWelleRest(st,w);st.torRest={};st.torNeu=0;
  const d=!st.L.wild&&st.L.wellen[w-1];if(d){const m=kpProTor(st,d);st.tore.forEach(t=>st.torRest[t]=(st.torRest[t]|0)+m);
    if(d.muster==='sprint'&&st.tore.length){const alle=m*st.tore.length;st.tore.forEach(t=>st.torRest[t]=0);st.torRest[st.tore[0]]=alle;}}}   // Sprint: alles durch ein Tor
function kpTorNaechstes(st){const n=st.tore.length;
  for(let i=0;i<n;i++){const t=st.tore[(st.torNr+i)%n];if((st.torRest[t]|0)>0){st.torNr=(st.torNr+i+1)%n;return t;}}
  return -1;}
// Startplätze gleichmäßig auf einem Kreis um den Kristall, Felsen ausweichend. Zero 16.12.: die Torlage ist verborgen,
// darum richten sich die Startplätze nicht mehr nach den Toren (früher: abseits der Linien Tor → Kristall), sonst verrieten sie die Lage.
function kpStartWinkel(st,n){return [...Array(n)].map((_,i)=>i/Math.max(1,n)*Math.PI*2);}
function kpStartPlatz(st,a){
  return kpFreiPunkt(st,KP_W/2+Math.cos(a)*KP_START_R,KP_H/2+Math.sin(a)*KP_START_R);}
// opt.frei: wählbare Helden (Solo: freigeschaltete; Mehrspieler: alle) · opt.ohneAufstieg: Gegenfall · opt.ohneJagd: Gegenfall G2
// opt.saat: Saat des Zustands-Zufalls (Torlage), ohne Angabe zufällig
function kpNeu(ids,L,opt){
  L=L||KP_ALT;opt=opt||{};
  const nSp=ids.length,nW=L.belagerung?KP_WELT:nSp,held=!!L.helden,frei=(L.alleHelden?KP_HELDEN_LISTE:(opt.frei||KP_HELDEN_LISTE)).filter(h=>KP_HELDEN[h]);
  const kMax=L.kristall||KP_KRISTALL;
  const st={L,w:{},s:[],k:kMax,kMax,welle:1,rest:0,spawn:0,pause:held?(L.torWahl?L.pause:Math.min(300,L.pause||KP_PAUSE)):KP_PAUSE,n:0,
    nSp,nW,tore:[],torMin:0,torRest:{},torNr:0,torLage:0,saat:(opt.saat!=null?opt.saat:Math.floor(Math.random()*4294967296))|0,phase:'spiel',boss:0,held,
    gitter:null,offen:true,hf:{},fluss:null,flussN:0,ph:0,
    frei:frei.length?frei:['schmied'],wahlBis:KP_WAHLZEIT,bereit:{},zonen:[],buff:{},neu:[],aufw:{},kasse:{},goldT:0,kbT:0,auszeiten:0,
    ohneAufstieg:!!opt.ohneAufstieg,ohneJagd:!!opt.ohneJagd};
  kpToreWuerfeln(st,kpToreStart(L,nW).length);       // Lage für Welle 1 (Wilde Wache: keine Tore, Gegner von allen Rändern)
  st.torMin=L.torWahl&&!L.tore?kpTorMin(nW):st.tore.length;   // Lernkarte mit Torwahl (II-4): Mindestzahl = Torzahl des Levels
  kpRandPruefen(st);                                  // Feld, Gitter, Wege und Sicht der Phase (Lernkarten: 480 × 320 wie bisher)
  const winkel=held?kpStartWinkel(st,nSp):[...Array(nSp)].map((_,i)=>i/Math.max(1,nSp)*Math.PI*2);
  ids.forEach((j,i)=>{const [x,y]=kpStartPlatz(st,winkel[i]);st.w[j]=held?kpHeldNeu(st,x,y):{x,y,cool:0,pkt:0,zaps:0};});
  if(held){if(st.frei.length===1)ids.forEach(j=>kpHeldSetzen(st,j,st.frei[0]));else st.phase='held';}
  kpWelleStart(st,1);
  return st;
}
function kpHeldNeu(st,x,y){
  return {x,y,held:null,lp:100,stufe:1,xp:0,fp:1,rang:[0,0,0],cd:[0,0,0],acool:0,gold:0,items:((st&&st.L&&st.L.start)||[]).slice(),trank:0,
    kraft:0,sk:KP_STAERKEN_LISTE.map(()=>0),tot:0,pkt:0,angr:0,glueh:0,gew:0,gewT:0,schutzW:0,unv:0,lpPlus:st&&st.aufw?kpAufwWert(st,'leben'):0};
}
function kpHeldSetzen(st,j,h){const p=st.w[j];p.held=h;p.lp=kpLpMax(p);kpAngebotNeu(st,j);}
function kpWaechterNeu(st,j){   // Nachzügler: Held mit dem ersten freien Helden (Wahl ist dann vorbei), steht am Kristall
  const [x,y]=kpFreiPunkt(st,KP_W/2,KP_H/2+KP_TREFF+KP_WR+6);
  if(!st.held)return st.w[j]={x,y,cool:0,pkt:0,zaps:0};
  // Wiederbeitritt: ein abgemeldeter Held kommt mit allem zurück (kpAbmelden), sonst gilt das Händlerbuch
  // Abgang vor der eigenen Wahl: nach der Heldenwahl bekommt der Rückkehrer den ersten freien Helden wie jeder Nachzügler
  const alt=st.weg&&st.weg[j];if(alt){delete st.weg[j];alt.x=x;alt.y=y;st.w[j]=alt;if(!alt.held&&st.phase!=='held')kpHeldSetzen(st,j,st.frei[0]);return alt;}
  const p=st.w[j]=kpHeldNeu(st,x,y);if(st.phase!=='held')kpHeldSetzen(st,j,st.frei[0]);
  if(st.buch&&st.buch[j])kpBuchAnwenden(st,p,st.buch[j]);return p;}
// Abgang eines Spielers (für gKoop.onLeave): Der Held wird geparkt, Stufe, Gold und Käufe bleiben (bis v16.97 nur im
// Probespiel). Wiedererkannt wird die Kennung (jid): fest bei Anmeldung über Logineo, sonst je Beitritt neu
function kpAbmelden(st,j){if(st.w[j]){if(st.held)(st.weg=st.weg||{})[j]=st.w[j];delete st.w[j];}if(st.bereit)delete st.bereit[j];}
// Rückkehr nach der Auszeit (Z41: kein Schutzring): direkt neben dem Kristall, auf der Seite, wo der Held fiel
function kpRueckkehr(st,p){const a=Math.atan2(p.y-KP_H/2,p.x-KP_W/2)||0,r=KP_TREFF+KP_WR+4;
  const [x,y]=kpFreiPunkt(st,KP_W/2+Math.cos(a)*r,KP_H/2+Math.sin(a)*r);p.x=x;p.y=y;}
// ── Heldenwerte aus Stufe, Gegenständen, Wirkungen und Kristall-Aufwertungen
const kpHat=(p,id)=>p.items.includes(id);
const kpNahK=(p,r)=>Math.hypot(p.x-KP_W/2,p.y-KP_H/2)<r;
const kpStaerkeF=(p,id)=>1+KP_STAERKEN[id].wert*kpStaerke(p,id);                 // Faktor einer Stärke in Prozent (kraft, tempo, weite)
const kpLpMax=p=>100+8*(p.stufe-1)+(kpHat(p,'mantel')?80:0)+(p.lpPlus||0)+(p.krone?KP_ALTAR.leben:0)+KP_STAERKEN.leben.wert*kpStaerke(p,'leben');   // lpPlus: Aufwertung Heldenleben (Z67)
const kpTempo=(st,p)=>KP_V*(kpHat(p,'stiefel')?1.25:1)*kpStaerkeF(p,'tempo');
const kpReichH=p=>KP_HELDEN[p.held].a.r*(kpHat(p,'fernrohr')||kpHat(p,'eiswind')?1.2:1)*kpStaerkeF(p,'weite');
const kpSchadenH=(st,p)=>KP_HELDEN[p.held].a.sch*(kpHat(p,'glut')?1+KP_GLUT:1)*(kpHat(p,'donner')?1+(st.L.markt?KP_DONNER_MARKT:KP_DONNER):1)*(p.krone?1+KP_ALTAR.kraft:1)*(1+0.08*(p.stufe-1))*(1+0.1*p.kraft)*(st.buff.leucht>0?1+st.buff.leuchtMehr:1)*kpStaerkeF(p,'kraft');
const kpFaehSchaden=(st,p,v)=>v*(1+0.05*(p.stufe-1))*(st.buff.leucht>0?1+st.buff.leuchtMehr:1)*kpStaerkeF(p,'kraft');
// v16.61: Joypad über einen Alias, damit Suiten diese Datei auch ohne js/fx/joypad.js laden (stille Attrappe)
const kpJp=typeof Joypad!=='undefined'?Joypad:{an:()=>false,ein(){},aus(){},stick:()=>({reset(){}}),kreuz:()=>({}),wischen(){},beiWechsel(){}};
const kpSym=(n,g)=>typeof Sym!=='undefined'?Sym.html(n,g):'';
// Z66: eigenes Kristallwacht-Symbol (Gruppe held|faehigkeit|laden|aufw, Spiel-ID), sonst das alte Emoji
const kpKwName=(g,id)=>typeof SYM_GRUPPEN!=='undefined'&&SYM_GRUPPEN.kristallwacht&&SYM_GRUPPEN.kristallwacht[g]&&SYM_GRUPPEN.kristallwacht[g][id];
const kpKw=(g,id,em)=>{const n=kpKwName(g,id);return n&&typeof Sym!=='undefined'&&Sym.da(n)?Sym.html(n):em;};   // v16.62: Werft-Symbol als SVG-Text (ohne symbole.js leer)
const kpAbkl=(p,f)=>Math.round(kpWert(KP_HELDEN[p.held].f[f].cd,p.rang[f])*(kpHat(p,'sanduhr')?0.8:1));
// Tastatur (Z42): gedrückte Tasten → Laufrichtung (schräg, wenn zwei zugleich). Rückgabe [dx,dy] (Länge 1) oder null.
const KP_TASTEN_LAUF={w:[0,-1],arrowup:[0,-1],s:[0,1],arrowdown:[0,1],a:[-1,0],arrowleft:[-1,0],d:[1,0],arrowright:[1,0]};
const KP_TASTEN_FAEH={'1':0,'2':1,'3':2,q:0,e:1,r:2};      // W läuft, darum Q/E/R statt Q/W/E
function kpTastenRichtung(tasten){let x=0,y=0;
  for(const t of tasten){const v=KP_TASTEN_LAUF[String(t).toLowerCase()];if(v){x+=v[0];y+=v[1];}}
  x=Math.sign(x);y=Math.sign(y);if(!x&&!y)return null;const l=Math.hypot(x,y);return [x/l,y/l];}
// Zielpunkt für gerichtete Fähigkeiten (Sprung): Finger/Maus z, sonst 100 px in Tastatur-Richtung r
const kpZielAus=(p,e)=>e&&e.z?e.z:e&&e.r&&p?[p.x+e.r[0]*100,p.y+e.r[1]*100]:null;
// ── Wahlen und Kauf: jedes Kind nur für die eigene Figur (Z13). Rückgabe true = angenommen.
function kpHeld(st,j,h){const p=st.w[j];
  if(!st.held||!p||st.phase!=='held'||!st.frei.includes(h))return false;kpHeldSetzen(st,j,h);return true;}
function kpLernbar(st,j,f){const p=st.w[j];if(!p||!p.held||p.fp<1||f<0||f>2)return false;
  const r=p.rang[f];return r<3&&p.stufe>=kpSchwelle(f,r+1);}
function kpLernen(st,j,f){if(!kpLernbar(st,j,f))return false;const p=st.w[j];p.rang[f]++;p.fp--;return true;}
// Kraft: Punkte, die keine Fähigkeit mehr nehmen kann (alle Ränge voll), werden ab Stufe 10 zu +10 % Grundschaden
function kpKraftPruefen(p){if(p.fp>0&&p.stufe>=10&&![0,1,2].some(f=>p.rang[f]<3&&p.stufe>=kpSchwelle(f,p.rang[f]+1))){p.kraft+=p.fp;p.fp=0;}}
const kpLadenOffen=st=>st.held&&!!st.L.laden&&st.phase==='spiel'&&st.pause>0&&st.k>0&&st.welle<=kpWellenZahl(st.L);
const kpAufwOffen=st=>kpLadenOffen(st)&&!!(st.L.belagerung||st.L.wild||st.L.aufw);   // Kampagne: ab II-2 (L.aufw)
// ── Händler auf der Karte (Probespiel). Er steht nach Welle H.ab (schon in der Pause danach) bis zum Ende von Welle H.bis,
//    auch während der Wellen. Nähe zeigt nur das Angebot; gekauft wird nur über einen eigenen Kauf-Wunsch ({t:'kk',g:ware}),
//    den der Host hier prüft: Held lebt und steht beim Händler, Gold reicht, Ware und Rezept noch nicht im Besitz.
//    Gast und Bühne leiten alles aus Leveldaten, Welle und Lage ab; kein eigenes Paketfeld.
function kpHaendler(st){const H=st.L&&st.L.haendler;return H&&st.held&&st.k>0&&st.welle>H.ab&&st.welle<=H.bis?H:null;}
const kpHaendlerNah=(st,p)=>{const H=kpHaendler(st);return !!(H&&p&&Math.hypot(p.x-H.x,p.y-H.y)<KP_HAENDLER_R);};
function kpHaendlerKann(st,j){const H=kpHaendler(st),p=st.w[j];
  return !!(H&&p&&p.held&&p.tot<=0&&kpHaendlerNah(st,p)&&!kpHat(p,H.ware)&&!kpHat(p,H.rezept.wird)&&p.gold>=H.preis);}
// Rezept: wer alle Teile aus rezept.aus hat, tauscht sie mit der Ware gegen rezept.wird (ein Platz statt drei)
function kpBuchAnwenden(st,p,b){const R=st.L.haendler.rezept;
  if(b===R.wird){p.items=p.items.filter(id=>!R.aus.includes(id));if(!kpHat(p,R.wird))p.items.push(R.wird);}else if(!kpHat(p,b))p.items.push(b);}
function kpHaendlerKauf(st,j,ev){if(!kpHaendlerKann(st,j))return false;const H=st.L.haendler,p=st.w[j];
  p.gold-=H.preis;const rez=H.rezept.aus.every(id=>kpHat(p,id)),neu=rez?H.rezept.wird:H.ware;
  kpBuchAnwenden(st,p,neu);(st.buch=st.buch||{})[j]=neu;(ev||[]).push(['kauf',j,neu]);return true;}
// ── Wechselnde Angebote (Zero 22.12., Idee D der Vorbilder): Beim Händler der Belagerung liegen je Held KP_ANGEBOT zufällige Sachen,
//    jede Welle neu; einmal je Welle darf er neu würfeln. Der Heiltrank ist immer da. Pechschutz: Wer ein Teil eines Rezepts trägt,
//    findet immer ein weiteres Teil davon; dazu liegt immer mindestens eine Angriffssache aus (KP_ANGRIFF), der Glutstein doppelt so oft.
//    Ohne das entschied der Zufall die Partie: vier Omega Normal 43 → 8 % (_arbeit/haerte/HAERTE.md). p.an = Angebote (Gekauftes bleibt am Platz stehen,
//    sonst rutschte beim Doppeltipp die nächste Karte unter den Finger), p.wf = Würfe übrig.
const KP_ANGEBOT=3,KP_ANGRIFF=['glut','glut','ring','sanduhr','klinge'];
function kpAngebotNeu(st,j,ohne){const p=st.w[j];if(!st.L.markt||!p||!p.held)return;
  const weg=new Set(ohne||[]),frei=KP_ITEM_LISTE.filter(id=>id!=='trank'&&!kpHatW(p,id)),aus=[],nimm=l=>{const id=l[Math.floor(kpZufall(st)*l.length)];aus.push(id);};
  const teile=[...new Set(KP_REZEPT_LISTE.filter(r=>!kpHat(p,r)&&KP_REZEPTE[r].aus.some(t=>kpHat(p,t))).flatMap(r=>KP_REZEPTE[r].aus))].filter(t=>frei.includes(t));
  const tNeu=teile.filter(t=>!weg.has(t));if(teile.length)nimm(tNeu.length?tNeu:teile);
  if(!aus.some(t=>KP_ANGRIFF.includes(t))){const l=KP_ANGRIFF.filter(t=>frei.includes(t)),n=l.filter(t=>!weg.has(t));if(l.length)nimm(n.length?n:l);}
  while(aus.length<KP_ANGEBOT){const l=frei.filter(id=>!aus.includes(id));if(!l.length)break;const n=l.filter(id=>!weg.has(id));nimm(n.length?n:l);}
  p.an=aus;if(!ohne)p.wf=1;}
const kpImAngebot=(st,p,id)=>!st.L.markt||id==='trank'||(p.an||[]).includes(id);
function kpWuerfeln(st,j,ev){const p=st.w[j];if(!st.L.markt||!p||!p.held||!(p.wf>0)||!kpSachenOffen(st,j))return false;
  p.wf--;kpAngebotNeu(st,j,p.an);(ev||[]).push(['wuerfel',j]);return true;}
function kpKauf(st,j,id,ev){const H=st.L&&st.L.haendler;if(H&&id===H.ware)return kpHaendlerKauf(st,j,ev);
  const p=st.w[j],I=KP_ITEM_LISTE.includes(id)&&KP_ITEMS[id];
  if(!p||!p.held||!I||!kpSachenOffen(st,j)||p.gold<I.preis||!kpImAngebot(st,p,id))return false;
  if(p.items.length>=KP_PLAETZE)return false;
  if(kpHat(p,id))return false;                    // gleiche Wirkung zweimal hilft nicht; Heiltrank: nur einer zugleich (O2, 17.12.)
  const altMax=kpLpMax(p);p.gold-=I.preis;p.items.push(id);if(id==='trank')p.trank=I.ladung;
  p.lp+=kpLpMax(p)-altMax;return true;}
function kpVerkauf(st,j,i){const p=st.w[j];if(!p||!p.held||!kpSachenOffen(st,j)||!p.items[i]||KP_ITEMS[p.items[i]].rezept)return false;
  const id=p.items[i],altMax=kpLpMax(p);p.items.splice(i,1);p.gold+=Math.floor(KP_ITEMS[id].preis/2);
  if(id==='trank')p.trank=0;p.lp=Math.min(kpLpMax(p),Math.max(1,p.lp-(altMax-kpLpMax(p))));return true;}
function kpBereit(st,j){if(!st.held||!st.w[j]||st.pause<=0)return false;st.bereit[j]=1;return true;}
// Kristall-Aufwertung (Z41): ein Tipp zahlt vom eigenen Gold ein, was noch fehlt (oder alles, was man hat)
function kpEinzahlen(st,j,id,ev){const p=st.w[j],A=KP_AUFW_LISTE.includes(id)&&KP_AUFW[id];
  if(!p||!p.held||!A||!kpKaufOffen(st,j))return false;const n=st.aufw[id]|0;if(n>=kpAufwMax(id))return false;
  const preis=kpAufwPreis(id,n,st.nW),m=Math.min(Math.floor(p.gold),preis-(st.kasse[id]|0));if(m<=0)return false;
  p.gold-=m;st.kasse[id]=(st.kasse[id]|0)+m;
  if(st.kasse[id]>=preis){st.kasse[id]=0;st.aufw[id]=n+1;if(id==='haut'){st.k+=3;st.kMax+=3;}
    if(id==='leben')for(const i in st.w){const q=st.w[i],alt=kpLpMax(q);q.lpPlus=KP_AUFW.leben.wert[n];q.lp=Math.max(0,q.lp)+kpLpMax(q)-alt;}(ev||[]).push(['aufw',id,n+1,j]);}
  return true;}
// Stärke kaufen (Stufe 4.1): nur für die eigene Figur, eine Stufe je Tipp, offen, wo auch die Kristall-Aufwertungen offen sind
// (Belagerung, Wilde Wache, Kampagne ab II-2; die Lernkarten davor bleiben, wie sie gemessen sind)
const kpStaerkenOffen=st=>kpAufwOffen(st);
// Kauf im Lauf (Stufe 4.2, Level mit L.lauf: die Belagerung): Stärken und Kasse gibt es jederzeit, auch mitten in der Welle,
// aber nur für einen lebenden Helden nah am Kristall (KP_KAUF_R). Wer kaufen will, verlässt dafür seinen Posten.
// Der Laden der Pause führt in diesen Leveln nur noch Sachen, Tore und Geben. Der Host prüft den Ort bei jedem Kauf.
// Vor der ersten Welle ist der Ort frei (die Helden starten weiter draußen). KP_KAUF_TOL: Spielraum des Hosts über den Kreis
// hinaus, den das Kind sieht (sein Gerät zeigt den eigenen Helden leicht versetzt). Zwischen den Wellen liegen KP_UEBERGANG
// Schritte (5 s), nach einem Boss KP_UEBERGANG_BOSS (10 s); sind alle bereit, 2 s wie bisher.
const KP_KAUF_R=75,KP_KAUF_TOL=15,KP_UEBERGANG=300,KP_UEBERGANG_BOSS=600;
const kpVorStart=st=>st.welle===1&&st.pause>0;
const kpAmKristall=(st,p,r)=>!!(st.held&&st.phase==='spiel'&&st.k>0&&st.welle<=kpWellenZahl(st.L)&&p&&p.held&&!(p.tot>0)&&(kpVorStart(st)||kpNahK(p,r||KP_KAUF_R+KP_KAUF_TOL)));
const kpKaufOffen=(st,j)=>st.L.lauf?kpAmKristall(st,st.w[j]):kpAufwOffen(st);       // Stärken, Kasse
// Sachen kaufen und verkaufen: mit Markt beim Händler am Rand (vor Welle 1 überall), sonst am Kristall bzw. im Laden der Pause
const kpSachenOffen=(st,j)=>{const p=st.w[j];if(!st.L.lauf)return kpLadenOffen(st);
  if(!st.L.markt)return kpAmKristall(st,p);return !!(st.held&&st.phase==='spiel'&&st.k>0&&p&&p.held&&!(p.tot>0)&&(kpVorStart(st)||kpMarktNah(st,p)));};
// Tore: vor der ersten Welle überall (das Team wählt sie beim Start), danach am Kristall, auch in der Welle
const kpTorOffen=(st,j)=>st.L.lauf?!!(st.held&&st.L.torWahl&&st.w[j]&&st.k>0&&(kpVorStart(st)||kpAmKristall(st,st.w[j]))):kpTorWahlOffen(st);
// Ein Tor, das mitten in der Welle aufgeht, bringt erst ab der nächsten Welle Gegner, Beute und Torzoll (st.torNeu: so viele
// gingen in dieser Welle auf; kpWelleStart setzt die Zahl zurück)
const kpTorZaehlt=st=>st.tore.length+(st.torMinus|0)-(st.torNeu|0);   // durch Nester geschlossene Tore zählen für die Beute weiter
function kpStaerkeKauf(st,j,id,ev){const p=st.w[j],i=KP_STAERKEN_LISTE.indexOf(id);
  if(!p||!p.held||i<0||!kpKaufOffen(st,j))return false;const preis=kpStaerkePreis(p,id);
  if(preis==null||p.gold<preis)return false;
  const altMax=kpLpMax(p);p.gold-=preis;(p.sk=p.sk||KP_STAERKEN_LISTE.map(()=>0))[i]++;p.lp+=kpLpMax(p)-altMax;(ev||[]).push(['staerke',j,id,p.sk[i]]);return true;}
// Gold geben (Z43): nur in der Pause, nur eigenes Gold, nicht an sich selbst
function kpGeben(st,j,an,m,ev){m=Math.floor(+m);const p=st.w[j],q=st.w[an];
  if(!p||!q||!(st.L.lauf?kpAmKristall(st,p):kpLadenOffen(st))||j===an||!p.held||!q.held||!(m>0)||p.gold<m)return false;
  p.gold-=m;q.gold+=m;(ev||[]).push(['gibt',j,an,m]);return true;}
// Beute (Z43): gleichmäßig auf alle Helden der Partie (auch gerade gefallene)
function kpBeute(st,g){const ids=Object.keys(st.w).filter(i=>st.w[i].held);if(!ids.length||!(g>0))return;const je=g/ids.length;ids.forEach(i=>st.w[i].gold+=je);}
