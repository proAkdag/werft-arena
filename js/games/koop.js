/* ════════════ SPIEL · KRISTALLWACHT (Hero-Defense · 1–4 · braucht Blitz) ══
   v16.18 (Zero 13.12.): Alle zusammen schützen den Kristall. Fällt der Kristall: „Fast!“, nie Schuld.
   Phase 2 (15.12.): Kampagne als Daten (KP_LEVEL), Gegner auf festen Wegen (Wegpunktlisten, O(1) je Gegner).
   Phase 2b (15.12., Zero Z25–Z33, Bauplan `_arbeit/kristall/ENTWURF_HELDEN.md`): Hero-Defense.
   Jedes Kind wählt einen Helden (5, freigeschaltet über Sterne, Z29/Z32), läuft per Finger, greift
   automatisch an und zündet 3 Fähigkeiten über Daumen-Knöpfe (Z27). Erfahrung → Stufe 1–15 → Fähigkeitspunkt,
   Gold → Laden zwischen den Wellen; beides wählt jedes Kind nur für die eigene Figur (Z13) und nur in der
   Partie (Z15). Hauptmodus: die große Belagerung, 24 Wellen, Bosse bei 6/12/18/24, Stufen Normal/Hart/Unmöglich (Z31).
   Rollen- und Kartenwahl (Phase 2) sind mit den Helden entfallen (Z33).
   Phase 3 (15.12., Zero Z37/Z41–Z43, `_arbeit/kristall/p3/`): freies Feld statt Straßen (Gegner finden über ein
   Flussfeld auf einem 16-px-Gitter um Felsen herum), Tore statt Wege (Belagerung: die Spieler öffnen sie zu Beginn
   und in jeder Pause, jedes Tor bringt gleich viele Gegner, jedes Tor über der Mindestzahl mehr Beute), kein
   Schutzring, Kristall-Aufwertungen aus einer gemeinsamen Kasse, Jäger greifen Helden an, Auszeit fest 20 s,
   Beute gleichmäßig auf alle verteilt, „Gold geben“ nur in der Pause, Tastatur am PC (Richtung statt Zielpunkt).
   Ohne Level (`kpNeu(ids)`, Prüfstand `_tests/koop_test.js`) gelten die alten Wächter-Regeln von v16.18.
   Host rechnet (kpSchritt, rein und testbar). Netz: Laufziel {t:'ki',z} oder Richtung {t:'ki',r} · Held {t:'kh',h} ·
   Fähigkeit {t:'kf',f} · Punkt {t:'kl',f} · Kauf {t:'kk',g} · Verkauf {t:'kx',i} · bereit {t:'kb'} · Tor {t:'kt',i} ·
   Einzahlen {t:'ka',a} · Stärke {t:'kv',a} · Geben {t:'kg',an,m} · Zustand {t:'ks'}.
   Alles vor dem Spielobjekt gKoop ist rein (keine DOM-, Netz- oder Spielzustände) und wird
   von `_tests/koop_sim.js` und den Suiten `_tests/koop_*` direkt geladen. */
// KP_KR: Kristall im Bild (v16.82: 22 → 25, Zero 17.12. „kann auch leicht größer sein“) · KP_TREFF: hier kommen Gegner am Kristall an
// (fest 28 wie bis v16.81, nicht mehr an KP_KR gebunden) · KP_KR_FEST: so nah kommt eine Heldenmitte der Kristallmitte (Hindernis)
const KP_W=480,KP_H=320,KP_KR=25,KP_WR=11,KP_REICH=60,KP_COOL=22,KP_V=2.2,KP_WELLEN=5,KP_KRISTALL=10,KP_PAUSE=150,
  KP_WAHLZEIT=1200,KP_MAXGEGNER=40,KP_TREFF=28,KP_KR_FEST=32,KP_STUFE_MAX=15,KP_PLAETZE=4,KP_ZIEL=150,
  KP_AUSZEIT=1200,KP_JAGD=170,KP_TOR_MAX=8,KP_TOR_BONUS=0.1,KP_ZELLE=16,KP_START_R=110,KP_MAXGEGNER_B=240,KP_JAGD_WACHS=0.8,KP_UEBER=400,KP_TOR_ZOLL=10,KP_UNM_HP=0.875,KP_HART_HP=0.96,KP_NORM_HP=0.385,KP_HART_K=23,KP_LEBEN_VIER=1.27,KP_BOSS_VIER=1.8,KP_TEILBOSS_K=3,KP_TEIL_TEMPO=1.3,KP_W18_N=24,KP_W18_HP=0.5,KP_LEBEN_SOLO=0.95,KP_BOSS_SOLO=0.5;   // allein (nur Simulation, Meister-Bot Z47)
// Z67 (Zero 16.12. abends, „Helden sollen Schaden erleiden … Spacing … hart, damit sich Leben-Upgrades lohnen“):
//   KP_HIEB_K Kraft-Faktor der Hiebe · KP_HIEB_T Takt-Faktor · KP_HIEB_WACHS Hiebkraft wächst mit dem Wellenleben hoch diesem Wert
//   KP_UNV Schonzeit nach einem Hieb (Frames) · KP_RUECK Rückstoß (px) · KP_KONTAKT Rest des Berührungsschadens
//   KP_WEICH_CD Abklingzeit des Ausweichers (Frames) · KP_WEICH_WEIT Sprungweite (px)
const KP_HIEB_K=2.5,KP_HIEB_T=1,KP_HIEB_WACHS=0.5,KP_UNV=36,KP_RUECK=14,KP_KONTAKT=0.35,KP_WEICH_CD=150,KP_WEICH_WEIT=40,KP_BOT_WEICH=0.85;
// Heiltrank (Zero zum Zielband Z67: „Trank schwächer“): Preis, Ladungen, Leben je Schluck
const KP_TRANK_PREIS=40,KP_TRANK_LADUNG=3,KP_TRANK_HEIL=50;
// CP 1 (17.12., Zweitprüfung Codex §1): Spott der Schildträgerin, Richtungsschild, Glutstein in Prozent.
//   KP_SPOTT Bindung (Frames) · KP_SPOTT_FREI Immunität danach, für alle Helden zusammen · KP_SPOTT_WEIT Abstand, ab dem die Bindung reißt
//   KP_SCHILD_OFFEN offenes Fenster nach dem Hieb · KP_SCHILD_DREH Drehung je Frame (rad) · KP_SCHILD_WINKEL halbe Breite des Schilds (rad)
//   KP_SCHILD_SICHT Abstand, in dem sich das Schild zum Helden dreht · KP_GLUT Glutstein als Anteil des Grundschadens
const KP_SPOTT=150,KP_SPOTT_FREI=180,KP_SPOTT_WEIT=130,KP_SCHILD_OFFEN=72,KP_SCHILD_DREH=0.025,KP_SCHILD_WINKEL=1.05,KP_SCHILD_SICHT=90,KP_GLUT=1.2;
const KP_GW=KP_W/KP_ZELLE,KP_GH=KP_H/KP_ZELLE;          // Gitter 30 × 20 Zellen (Lernkarten; die Belagerung wächst, siehe KP_RAND)
// Wachsende Karte (Stufe 5, Zero 21.12. „B und C“, Plan CP 3): Der Kristall bleibt bei (240,160), die Welt wächst um ihn herum.
// Felder [x0,y0,x1,y1] je Phase, auf das 16-px-Gitter gelegt (Plan: 648 × 432 und 840 × 560): 480 × 320 · 640 × 416 ab Welle 7 ·
// 832 × 544 ab Welle 13. Tore, Händler und Felsen der äußeren Ringe wandern mit (kpTorP, kpMarkt, KP_FELS_AUSSEN).
const KP_RAND=[null,[0,0,480,320],[-80,-48,560,368],[-176,-112,656,432]],KP_WACHS_AB=[0,1,7,13];
// Zero 21.12. „Gegner außen schneller“: in den äußeren Ringen laufen Gegner schneller, damit die längeren Wege (Tor bis Kristall
// 218 → 299 → 396 Schritte) Hart nicht leichter machen (Z106: so hart wie v16.94). Bosse behalten ihr Tempo.
const KP_WACHS_TEMPO=[1,1,1.12,1.25];
const KP_FELS_AUSSEN={2:[[-48,144,32,32],[224,-32,32,32],[224,336,32,32]],3:[[-144,144,32,32],[176,-80,32,32],[272,-80,32,32],[176,384,32,32],[272,384,32,32]]};
const kpPhase=(L,w)=>L&&L.wachsen?(w>=KP_WACHS_AB[3]?3:w>=KP_WACHS_AB[2]?2:1):1;
const kpR=st=>(st&&st.rand)||KP_RAND[1];
// ── Helden (ENTWURF_HELDEN (b)). Zeiten in Schritten (60 je Sekunde). a = Grundangriff, f = drei Fähigkeiten.
//    Fähigkeit 3 („groß“) erst ab Stufe 6. Werte je Rang als Liste [Rang 1, Rang 2, Rang 3].
const KP_HELDEN={
  schmied:{em:'⚒️',name:'Funkenschmied',farbe:'#ff9a3c',rolle:'Flächenschaden',wesen:'laut, mutig, steht vorne',
    a:{sch:2.4,r:50,cd:48,flaeche:{r:30,n:2,f:0.4}},       // CP 1: langsam, Hauptziel und zwei schwächere Nebentreffer
    f:[{id:'funkenwurf',em:'💥',name:'Funkenwurf',txt:'Schaden im Kreis',cd:480,sch:[6,10,14],r:40},
       {id:'gluehen',em:'🔥',name:'Glühen',txt:'greift doppelt so schnell an',cd:840,dauer:[240,300,360]},
       {id:'funkenregen',em:'🌋',name:'Funkenregen',txt:'großer Schaden rundherum',cd:3600,sch:[30,45,60],r:90}]},
  eis:{em:'❄️',name:'Eiswächterin',farbe:'#8fd8ff',rolle:'Kontrolle',wesen:'ruhig, plant voraus',frei:{kap:'I',sterne:4},
    a:{sch:1.1,r:80,cd:42,lang:60},                       // CP 1: große Reichweite, Frost erneuert seine Dauer (stapelt nicht)
    f:[{id:'frostlanze',em:'🧊',name:'Frostlanze',txt:'Linie, friert ein',cd:600,sch:[8,12,16],eis:90,lang:150,breit:16},
       {id:'eisfeld',em:'❄️',name:'Eisfeld',txt:'Feld macht langsam',cd:960,r:60,dauer:[180,240,300]},
       {id:'grossfrost',em:'🌨️',name:'Großer Frost',txt:'friert alle ein',cd:4500,eis:[180,240,300]}]},
  kette:{em:'🔗',name:'Kettenkapitän',farbe:'#ffe066',rolle:'Schwärme',wesen:'witzig, schnell',frei:{kap:'I',sterne:8},
    a:{sch:0.9,r:65,cd:24,sprung:[0.7,0.4]},              // CP 1: schnell, zwei Sprünge über verschiedene Ziele, der zweite schwächer
    f:[{id:'kettenblitz',em:'⚡',name:'Kettenblitz',txt:'springt von Gegner zu Gegner',cd:540,sch:[5,7,9],spr:[4,5,6],r:60},
       {id:'sprung',em:'💨',name:'Sprung',txt:'springt weit',cd:[720,600,480],weit:120},
       {id:'gewitter',em:'⛈️',name:'Gewitter',txt:'Blitze auf alle',cd:4200,dauer:480,takt:30,sch:[8,10,12]}]},
  schild:{em:'🛡️',name:'Schildträgerin',farbe:'#b8c4ff',rolle:'Schutz',wesen:'ruhig, beschützt',frei:{kap:'II',sterne:4},
    a:{sch:1.25,r:40,cd:30,spott:1},                       // CP 1: kurz und schnell, der Grundtreffer bindet einen Gegner (Spott)
    f:[{id:'schildstoss',em:'🛡️',name:'Schildstoß',txt:'schiebt zurück',cd:540,sch:[6,10,14],r:50,weit:40},
       {id:'kristallschild',em:'💠',name:'Kristallschild',txt:'Kristall unverwundbar',cd:1800,dauer:[240,300,360]},
       {id:'bollwerk',em:'🧱',name:'Bollwerk',txt:'hält Gegner fest',cd:3600,r:70,dauer:[360,420,480]}]},
  laterne:{em:'🏮',name:'Laternenkind',farbe:'#ffd2f0',rolle:'Hilfe und Gold',wesen:'neugierig, hilft',frei:{kap:'II',sterne:8},
    a:{sch:1.1,r:60,cd:36,heil:{jede:3,r:80,wert:8,selbst:4}},   // CP 1: jeder dritte Treffer heilt den schwächsten Verbündeten in der Nähe
    f:[{id:'licht',em:'✨',name:'Licht',txt:'heilt Helden in der Nähe',cd:720,heil:[20,30,40],r:80},
       {id:'goldglanz',em:'🪙',name:'Goldglanz',txt:'mehr Gold für alle',cd:2400,dauer:600,mehr:[0.3,0.5,0.7]},
       {id:'leuchtturm',em:'🗼',name:'Leuchtturm',txt:'alle Helden stärker',cd:4800,dauer:600,mehr:[0.3,0.5,0.7]}]},
};
const KP_HELDEN_LISTE=Object.keys(KP_HELDEN);
// Rang-Schwellen: Fähigkeit 1 und 2 Rang 1/2/3 ab Stufe 1/5/9, Fähigkeit 3 ab Stufe 6/10/14
const kpSchwelle=(f,rang)=>(f<2?[1,5,9]:[6,10,14])[rang-1];
const kpXpFuer=n=>Math.round(40*Math.pow(n,1.5));   // Gesamterfahrung für Stufe n (Stufe 2: 113 · 5: 447 · 10: 1265 · 15: 2324)
const kpWert=(v,r)=>Array.isArray(v)?v[Math.max(0,Math.min(v.length-1,r-1))]:v;
// ── Laden (ENTWURF_HELDEN (d)): je Held höchstens 4 Plätze, Verkauf zum halben Preis, alles nur in der Partie (Z15)
const KP_ITEMS={
  trank:   {em:'🧪',name:'Heiltrank',     txt:'+'+KP_TRANK_HEIL+' Leben, wenn es knapp wird ('+KP_TRANK_LADUNG+'×)',preis:KP_TRANK_PREIS,ladung:KP_TRANK_LADUNG},
  stiefel: {em:'👢',name:'Flinke Stiefel',txt:'Tempo +25 %',preis:80},
  fernrohr:{em:'🔭',name:'Fernrohr',      txt:'Reichweite +20 %',preis:90},
  glut:    {em:'🔥',name:'Glutstein',     txt:'Grundschaden +'+Math.round(KP_GLUT*100)+' %',preis:110},
  sanduhr: {em:'⏳',name:'Sanduhr',       txt:'Abklingzeiten −20 %',preis:140},
  magnet:  {em:'🧲',name:'Goldmagnet',    txt:'+30 % Beute für alle aus deinen Treffern',preis:120},
  mantel:  {em:'🧥',name:'Eisenmantel',   txt:'Leben +80',preis:100},
  ring:    {em:'💍',name:'Funkenring',    txt:'jeder 4. Angriff doppelt',preis:160},
  klinge:  {em:'🗡️',name:'Sturmklinge',   txt:'Angriff springt weiter',preis:220},
  amulett: {em:'📿',name:'Frostamulett',  txt:'Angriff macht langsam',preis:200},
  // Phase 3 (Z43, Auszeit fest 20 s): die frühere Rückkehrlaterne (halbe Auszeit) ist umgewidmet
  laterne2:{em:'🕯️',name:'Schutzlaterne', txt:'fängt einmal je Welle das Fallen ab',preis:90},
  // Probespiel (Stufe 3, 17.12.): nur beim Händler auf der Karte, nie im Laden (rezept:1). Am Ende, damit alte Indizes bleiben.
  kern:    {em:'💠',name:'Donnerkern',    txt:'Ein Teil der Donnerklinge.',preis:0,rezept:1},
  donner:  {em:'🌩️',name:'Donnerklinge',  txt:'Aus Ring, Klinge und Kern. Jeder Angriff trifft härter.',preis:0,rezept:1},
  // Stufe 4.3 (Markt der Belagerung): nur als Rezept beim Händler am Rand
  phoenix: {em:'🔆',name:'Phönixschutz',  txt:'Aus Ring, Amulett und Laterne. Fängt dich einmal je Welle früh auf.',preis:0,rezept:1},
};
// Laden und Kind-Modell sehen nur die Ladenware; das Netz packt alle Sachen über KP_ITEM_PACK (gleiche Indizes, Händlerware hinten)
const KP_ITEM_LISTE=Object.keys(KP_ITEMS).filter(id=>!KP_ITEMS[id].rezept),KP_ITEM_PACK=Object.keys(KP_ITEMS);
// Probespiel: KP_HAENDLER_R Abstand, in dem der Händler sein Angebot zeigt und verkauft (px) · KP_DONNER Grundschaden-Zuschlag der Donnerklinge
const KP_HAENDLER_R=34,KP_DONNER=0.6,KP_DONNER_MARKT=0.3;   // Belagerung (Markt): Zero 21.12. „Donnerklinge schwächer“ (+30 % statt +60 %), Probespiel unverändert
// ── Stufe 4.3 · Markt am Rand der Belagerung (L.markt): zwei Rezepte aus vier Grundteilen (Vorlage Codex, „Relikte“).
//    Beide brauchen Funkenring und Schutzlaterne; dazu die Sturmklinge (Donnerklinge) oder das Frostamulett (Phönixschutz).
//    Wer zwei der drei Teile trägt, bekommt beim Händler das dritte und gleich das Ergebnis: ein Platz statt drei. Vor dem
//    dritten Teil kann man noch umplanen. Das Ergebnis trägt die Wirkung aller drei Teile und eine eigene dazu:
//    Donnerklinge +30 % Grundschaden (KP_DONNER_MARKT); Phönixschutz fängt einmal je Welle unter 35 % Leben auf (70 % Leben, stößt Gegner weg).
//    Der Händler steht ab Welle ab+1 bis zum Ende; Kauf nur in seiner Nähe (Spielraum wie am Kristall). Das Probespiel behält
//    seinen eigenen Händler (L.haendler) unverändert.
// Zero 21.12. „der Shop sollte auch getrennt sein“: der Händler steht von Welle 1 an und verkauft auch die Sachen (der Kristall nicht mehr)
const KP_MARKT={x:452,y:160,ab:0};
const KP_REZEPTE={donner:{aus:['ring','klinge','laterne2']},phoenix:{aus:['ring','amulett','laterne2']}};
const KP_REZEPT_LISTE=Object.keys(KP_REZEPTE);
const KP_PHOENIX_Q=0.35,KP_PHOENIX_LP=0.7,KP_PHOENIX_R=70;
function kpMarkt(st){const M=st.L&&st.L.markt;if(!(M&&st.held&&st.k>0&&st.phase==='spiel'&&st.welle>M.ab&&st.welle<=kpWellenZahl(st.L)))return null;
  if(!(st.ph>1))return M;const R=st.rand;   // wachsende Karte: der Händler bleibt am Rand
  return st.marktP||(st.marktP={x:KP_W/2+(M.x-KP_W/2)*(R[2]-R[0])/KP_W,y:KP_H/2+(M.y-KP_H/2)*(R[3]-R[1])/KP_H,ab:M.ab});}
const kpMarktNah=(st,p,r)=>{const M=kpMarkt(st);return !!(M&&p&&p.held&&!(p.tot>0)&&Math.hypot(p.x-M.x,p.y-M.y)<(r||KP_HAENDLER_R+KP_KAUF_TOL));};
// Angebot je Rezept: höchstens ein Teil fehlt, das Ergebnis fehlt noch → {fehlt: Teil oder null, preis: Ladenpreis des Teils}
function kpRezeptAngebot(st,j,id){const p=st.w[j],R=KP_REZEPTE[id];if(!p||!p.held||!R||kpHat(p,id))return null;
  const fehlt=R.aus.filter(t=>!kpHat(p,t));if(fehlt.length>1)return null;
  return {fehlt:fehlt[0]||null,preis:fehlt.length?KP_ITEMS[fehlt[0]].preis:0};}
function kpRezeptKauf(st,j,id,ev){const p=st.w[j],A=kpRezeptAngebot(st,j,id);
  if(!A||!kpMarktNah(st,p)||p.gold<A.preis)return false;
  const altMax=kpLpMax(p);p.gold-=A.preis;p.items=p.items.filter(t=>!KP_REZEPTE[id].aus.includes(t));p.items.push(id);
  p.lp=Math.max(1,p.lp+kpLpMax(p)-altMax);(ev||[]).push(['kauf',j,id]);return true;}

// ── Stärken (Stufe 4.1, Zero 21.12.): vier persönliche Werte. Jedes Kind kauft sie im Laden für die eigene Figur (Z13),
//    der Preis steigt je Stufe (preis.length = Zahl der Stufen), wert = Zuwachs je Stufe. Sie lösen Kraftquelle und Antrieb ab:
//    Beide lagen in der gemeinsamen Kasse, die Kraftquelle zum festen Preis und 40-mal. Zu viert bekam jedes Kind die volle
//    Wirkung zum Viertelpreis (gemessen `_tests/koop_bilanz.js`: Eiswurm 12,7 s → 4,5 s, in Welle 24 alles gekauft).
const KP_STAERKEN={
  kraft:{em:'💪',name:'Kraft',     txt:'Schaden +10 % je Stufe',       wert:0.10,preis:[60,90,130,180,240]},
  tempo:{em:'💨',name:'Tempo',     txt:'läuft 6 % schneller je Stufe', wert:0.06,preis:[50,80,120,170]},
  leben:{em:'❤️',name:'Leben',     txt:'+30 Leben je Stufe',           wert:30,  preis:[40,70,110,160,220]},
  weite:{em:'🎯',name:'Reichweite',txt:'trifft 8 % weiter je Stufe',   wert:0.08,preis:[60,90,130,180]},
};
const KP_STAERKEN_LISTE=Object.keys(KP_STAERKEN);
const kpStaerke=(p,id)=>(p.sk&&p.sk[KP_STAERKEN_LISTE.indexOf(id)])|0;             // Stufe einer Stärke (0 = nichts gekauft)
const kpStaerkePreis=(p,id)=>KP_STAERKEN[id].preis[kpStaerke(p,id)];               // undefined = ausgebaut
// ── Kristall-Aufwertungen (Z41): gemeinsame Kasse im Laden; jedes Kind zahlt nur, was es selbst einzahlt (Z13).
//    Stufen 1–3 (Kristallhaut wiederholbar). r: Wirkkreis um den Kristall in px, wert je Stufe.
const KP_AUFW={
  kaelte: {em:'🧊',name:'Kälte-Aura', txt:'Gegner nah am Kristall langsamer',preis:[150,300,500],r:[90,110,130],wert:[0.25,0.35,0.45]},
  quelle: {em:'💧',name:'Heilquelle', txt:'Helden nah am Kristall heilen',preis:[150,300,500],r:110,wert:[4,7,11]},
  blitz:  {em:'🔮',name:'Kristallblitz',txt:'Kristall trifft Gegner in der Nähe',preis:[200,450,800],r:110,wert:[5,10,16],takt:60},
  leben:  {em:'💗',name:'Heldenleben',txt:'alle Helden mehr Leben',preis:[60,150,280],wert:[60,120,180]},   // Z67: Leben-Kauf lohnt
  haut:   {em:'💎',name:'Kristallhaut',txt:'Kristall +3 Leben (immer wieder)',preis:n=>120+60*n,wieder:12},
};
const KP_AUFW_LISTE=Object.keys(KP_AUFW);
const kpAufwMax=id=>KP_AUFW[id].wieder||3;
// Die Kasse gehört allen: zu dritt und zu viert kostet jede Stufe mehr, sonst zahlt jedes Kind nur ein Drittel oder Viertel
const KP_KASSE_SKALA=[1,1,1.5,2];
const kpAufwPreis=(id,n,nSp)=>{const P=KP_AUFW[id].preis;   // n = Stufe, die schon steht · nSp = Spielerzahl (ohne Angabe: Grundpreis)
  return Math.round((typeof P==='function'?P(n):P[n])*KP_KASSE_SKALA[Math.max(1,Math.min(4,nSp||1))-1]);};
const kpAufwWert=(st,id,k)=>{const n=(st.aufw&&st.aufw[id])|0;if(!n)return 0;const v=KP_AUFW[id][k||'wert'];return Array.isArray(v)?v[n-1]:v;};
// ── Gegner. Wächter-Modus (ohne Level) nutzt nur s/f/b mit Leben 1–3.
//    Heldenmodus: hp Grundleben, xp/gold Beute, dps Schaden je Sekunde an Helden in Berührung, k Schaden am Kristall.
const KP_TYPEN={
  s:{schaden:1},                                     // Schleimi (Wächter-Modus: Leben 1–3 aus der Mischung)
  f:{hp:1,v:2.2,schaden:1,klein:1},                  // Flitzer
  b:{schaden:5,boss:1},                              // Boss (Leben aus dem Level)
};
const KP_HTYPEN={
  s1:{hp:3, xp:4, gold:2,dps:4, k:1,r:8},
  s2:{hp:6, xp:6, gold:3,dps:5, k:1,r:9},
  s3:{hp:10,xp:9, gold:4,dps:6, k:1,r:10},
  f: {hp:3, xp:5, gold:3,dps:3, k:1,r:7,v:2.2},
  p: {hp:24,xp:10,gold:5,dps:8, k:2,r:11,v:0.7,ruest:1},        // Panzerschale: jeder Grundangriff −1 Schaden
  t: {hp:10,xp:8, gold:4,dps:5, k:1,r:10,teil:'s1'},            // Teiler: zerfällt in zwei Schleimis
  h: {hp:16,xp:12,gold:6,dps:6, k:2,r:10,v:0.85,schutz:40},     // Schildträger: Nachbarn nehmen halben Schaden
  j: {hp:20,xp:9, gold:5,dps:12,k:1,r:9, v:2.0,jagd:1},
  a: {hp:9, xp:10,gold:5,dps:4, k:1,r:9, v:1.15,weich:1},       // Ausweicher (Z67): springt zurück, wenn ein Held in Angriffsweite kommt         // Jäger (Z43): jagt den nächsten Helden in KP_JAGD px;
                                                                // Schaden wächst mit den Wellen (× Wellenleben^KP_JAGD_WACHS)
  r: {hp:14,xp:9, gold:5,dps:5, k:1,r:10,v:0.8,front:1},
  x: {hp:8, xp:9, gold:5,dps:3, k:1,r:9, v:0.95,fern:105,schuss:240,ziel:130,kite:70,spuck:14},   // Spucker (Stufe 4.4, Zero „Ranger“): siehe kpSchritt
  y: {hp:10,xp:12,gold:6,dps:3, k:1,r:9, v:0.85,heilR:55,heilTakt:120,heilQ:0.12},   // Heiler (Stufe 5, ab Hart): heilt alle heilTakt Schritte die Gegner in heilR um heilQ ihres Lebens (keine Bosse, keine anderen Heiler)       // Schildschleimi (CP 1): vorn ein Schild (KP_STUFEN.schildVorn), nach dem Hieb offen
  g: {hp:120,xp:15,gold:8,dps:10,k:1,r:10,glied:1},             // Glied des Eiswurms (Phase 3: k 2 → 1, 8 Glieder × 2 = 16 ≥ Kristall 15 war eine Wand)
  b: {hp:400,xp:120,gold:60,dps:12,k:5,r:26},                   // Boss (Leben aus der Welle)
};
// Absicht je Art (Z43): jagd = Jäger, sonst Kristall-Läufer. Jäger schalten um: nächster lebender Held in KP_JAGD px,
// sonst zum Kristall. Läufer schaden Helden nur im Vorbeigehen (Berührung), Jäger bleiben am Helden und greifen an.
const KP_TYP_LISTE=['s','f','b','p','t','h','g','j','a','r','x','y'];
const KP_MIX_LISTE=['s1','s2','s3','f','p','t','h','j','a','r','x','y'];
// Heiler ab Hart in der Belagerung ab Welle KP_DRUCK_AB: Anteil KP_HEIL_GRUND + KP_HEIL_JE je Spieler über einem
const KP_HEIL_GRUND=0.03,KP_HEIL_JE=0.01;
// Stufe 4.4 (Zero 21.12., Z98: Druck ab Welle 8 über „Ranger und Ausweichen“): In der Belagerung kommen ab Welle 8 Spucker dazu und
// mehr Ausweicher, beides wächst mit der Spielerzahl (allein wenig, zu viert viel). Anteile in der Mischung, je Spieler über einem.
const KP_DRUCK_AB=8,KP_SPUCK_GRUND=0.03,KP_SPUCK_JE=0.03,KP_WEICH_JE=0.03;
// Spucker auf Helden: der Klecks landet nach KP_SPUCK_FLUG Schritten im Kreis KP_SPUCK_R dort, wo der Held beim Spucken stand
const KP_SPUCK_R=20,KP_SPUCK_FLUG=40;
// Hiebe (Z67, Swingtimer): r = Reichweite über die Berührung hinaus (px), k = Kraft, t = Takt bis zum Hieb (Frames).
//   Klein kurz, schwach, schnell · Panzerschale kurz, stark, langsam · Jäger mittel · Boss weit, stark, deutliches Ausholen.
//   Die Reichweite kleiner Gegner bleibt unter dem Grundangriff der Helden (Schildträgerin 40 px): wer klug steht, trifft und wird nicht getroffen.
const KP_HIEB={s1:{r:5,k:7,t:100},s2:{r:6,k:9,t:100},s3:{r:7,k:12,t:110},f:{r:4,k:5,t:70},p:{r:8,k:22,t:160},t:{r:6,k:10,t:110},
  h:{r:9,k:12,t:120},j:{r:14,k:14,t:90},g:{r:10,k:12,t:120},b:{r:34,k:28,t:190},a:{r:6,k:9,t:100},r:{r:7,k:12,t:110}};
// Allein (Zero 16.12., Solo ohne Bot): eigene Stellschrauben für ein Kind allein, gemessen mit `_tests/koop_sim.js` (Team allein).
//   KP_SKALA_SOLO Gegnerzahl der Lernkarten · KP_LEBEN_LK_SOLO Gegnerleben in Lernkarten und Wilder Wache · KP_WILD_SOLO Gegnerzahl
//   der Wilden Wache · Belagerung: KP_LEBEN_SOLO × Stufe.solo (Unmöglich bleibt bei KP_LEBEN_SOLO, Z47 Meister allein).
const KP_SKALA_SOLO=0.4,KP_LEBEN_LK_SOLO=0.58,KP_BOSS_LK_SOLO=0.25,KP_WILD_SOLO=0.45,KP_WILD_JAGD=0.15,KP_NORM_SOLO=0.225,KP_HART_SOLO=0.92,KP_LK_ZWEI=1.1;   // KP_LK_ZWEI (CP 1): Gegnerleben der Lernkarten zu zweit
const kpSkala=n=>[KP_SKALA_SOLO,1,1.25,1.5][Math.max(1,Math.min(4,n))-1];   // Gegner je Welle nach Spielerzahl (ENTWURF §4)
const KP_UNM_VIER=1.05;
const kpLebenSkala=(n,L)=>n>=4&&L&&L.stufeDaten&&L.stufeDaten.vier?KP_LEBEN_VIER*L.stufeDaten.vier:n<=1?(L&&L.belagerung?KP_LEBEN_SOLO*((L.stufeDaten&&L.stufeDaten.solo)||1):KP_LEBEN_LK_SOLO):
  [KP_LEBEN_SOLO,L&&!L.belagerung&&!L.wild?KP_LK_ZWEI:1,1.1,KP_LEBEN_VIER][Math.max(1,Math.min(4,n))-1];   // Phase 3: zu viert 1,2 → KP_LEBEN_VIER
const kpBossSkala=n=>[KP_BOSS_SOLO,1,1.4,KP_BOSS_VIER][Math.max(1,Math.min(4,n))-1];   // Phase 3: zu viert 1,8 → KP_BOSS_VIER (Wand Welle 18)
// ── Tore (Z37/Z41): acht Eingänge am Rand; die Gegner laufen von dort frei über das Feld.
//    Lernkarten: Zahl der Tore je Level ([Tor, ab so vielen Spielern], es zählt nur die Anzahl). Belagerung: die Spieler öffnen sie selbst.
//    Zero 16.12. („die sollen nicht fest bleiben … sie können zufällig von jeder seite kommen“): Die ZAHL der offenen Tore
//    bestimmt die Gegnermenge, die LAGE würfelt der Host zu Beginn jeder Pause neu aus den acht Plätzen (L.torPool: nur diese; heute nutzt kein Level ihn, Zero 16.12. „überall immer“).
const KP_TORE=[[130,6],[350,6],[474,90],[474,230],[350,314],[130,314],[6,230],[6,90]];
const KP_TOR_FOLGE=[0,4,2,6,1,5,3,7];               // Mindest-Tore: gegenüberliegend verteilt (Prüfstände, die Tore von Hand setzen)
const KP_TORE_LK=[[0],[0],[0,3],[0,4]];             // Zahl der Tore in Lernkarten: 2 allein und zu zweit, 3 zu dritt, 4 zu viert (Lage gewürfelt, verborgen)
// Zufall im Zustand (gesät): Torlage und „ein Tor mehr“ ohne eigenen Zufallsparameter, in der Simulation wiederholbar
function kpZufall(st){let t=st.saat=(st.saat+0x6D2B79F5)|0;t=Math.imul(t^t>>>15,1|t);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;}
const kpTorPool=st=>st.L.torPool||KP_TORE.map((_,i)=>i);
// Neue Lage für n Tore: n verschiedene Plätze aus dem Pool, zufällige Reihenfolge (Boss-Tor und Bot-Verteilung folgen ihr)
// Reicht der Pool nicht für mehr als n Plätze (I-3 zu dritt: 4 Tore, 4 Plätze), würfelt die Lage aus allen acht, sonst stünde sie fest
function kpToreWuerfeln(st,n){let pool=kpTorPool(st).slice();if(pool.length<=n)pool=KP_TORE.map((_,i)=>i);const aus=[];n=Math.max(0,Math.min(n,pool.length));
  while(aus.length<n)aus.push(pool.splice(Math.floor(kpZufall(st)*pool.length),1)[0]);
  st.tore=aus;st.torNr=0;st.torLage=(st.torLage|0)+1;return aus;}
const kpTorMin=n=>Math.max(1,Math.min(KP_TOR_MAX,n)); // Mindestzahl je Spielerzahl: ein Tor je Kind
// Felsen [x,y,b,h] in px (auf das Gitter gerundet). Belagerung: vier Säulen um den Kristall, zwei Riegel am Rand.
const KP_FELS_BELAGERUNG=[[160,96,32,32],[288,96,32,32],[160,192,32,32],[288,192,32,32],[48,144,32,32],[400,144,32,32]];
// ── Die große Belagerung (ENTWURF_HELDEN (e)): 24 Wellen als Daten, erzeugt aus vier Abschnitten.
//    Je Abschnitt: Anzahl (2 Spieler) von–bis, Mischung, Tempo; Bosse bei 6/12/18/24.
const KP_BELAGERUNG={
  abschnitte:[
    {von:1, bis:5, n:[14,22],mix:w=>({s1:Math.max(.2,.7-.1*w),s2:.3,s3:w>=4?.1:0,f:w>=3?.2:0,j:w>=3?.1:0}),tempo:1},
    {von:7, bis:11,n:[24,32],mix:()=>({s1:.15,s2:.24,s3:.15,f:.12,p:.12,t:.13,j:.1,a:.06}),tempo:1.04},
    {von:13,bis:17,n:[32,40],mix:()=>({s1:.1,s2:.19,s3:.2,f:.1,p:.12,t:.11,h:.1,j:.12,a:.06}),tempo:1.08,nacht:1},
    {von:19,bis:23,n:[40,40],mix:()=>({s2:.14,s3:.25,f:.12,p:.15,t:.12,h:.13,j:.14,a:.06}),tempo:1.15}],
  // Boss-Leben hier als Grundwert; im Spiel × Wachstum^(Welle−1) × Stufe × Spielerzahl (kpBossSkala)
  bosse:{
    6: {n:16,name:'Großglibber',boss:{hp:180,v:0.22,wurf:300,tor:0}},
    12:{n:20,name:'Eiswurm',boss:{glieder:8,hp:45,v:0.3,tor:1}},
    18:{n:KP_W18_N,name:'Spaltermutter',boss:{hp:380,v:0.2,teil:2,teilHp:160,tor:2,stufeF:'w18'}},
    24:{n:12,name:'Schattenschleim',boss:{hp:650,v:0.16,wurf:360,wurfTyp:'h',teil:2,teilHp:220,tor:0,end:1}}},
  wachstum:1.06,                                     // Gegnerleben je Welle (gemessen: mit 1,07 holten Helden ab Welle 18 nicht mehr auf)
};
// Stufen (Z31): Normal · Hart · Unmöglich (möglich, verlangt Können). hp/n: Faktor auf Leben/Anzahl, k: Kristall.
// Gestimmt per Simulation (`_tests/koop_belagerung_test.js`, Zielwerte im Level): Normal für Kind + Pieps,
// Hart für vier gut spielende Kinder (etwa jede zweite Partie), Unmöglich nur mit bester Wahl (selten, > 0 %).
const KP_STUFEN={
  normal:    {name:'Normal',    hp:KP_NORM_HP,n:0.9, k:25,tempo:0.95,solo:KP_NORM_SOLO,schildVorn:0.5},
  hart:      {name:'Hart',      w18:KP_W18_HP,hp:KP_HART_HP,n:1.0, k:KP_HART_K,tempo:1,solo:KP_HART_SOLO,schildVorn:0.25},
  unmoeglich:{name:'Unmöglich', hp:KP_UNM_HP, n:1.05,k:15,tempo:1.08,schildVorn:0.25,vier:KP_UNM_VIER},
};
// Wellen-Muster (Zero 21.12. „schlauere Gegnerwellen“, Plan CP 3): ab Welle 8, nie in Boss-Wellen. Die Stufen staffeln sich über die
// Muster: Normal nur Zange und Sprint, Hart alle vier, Unmöglich zusätzlich in jeder Welle ab 8.
//   zange    alle Tore schicken ihre Trupps im selben Schritt („Nein, nicht von da!“)
//   phalanx  vorn Schildschleimis, dahinter Spucker (je Trupp)
//   sprint   ein Schwarm Flitzer durch ein einziges Tor
//   ueberfall die Tore liegen auf der Seite des Händlers
// Beim Wellenbeginn zeigen Pfeile an den Toren und ein Wort das Muster (2 s).
const KP_MUSTER={normal:{9:'zange',13:'sprint',16:'zange',21:'sprint'},
  hart:{8:'zange',9:'phalanx',10:'sprint',11:'ueberfall',14:'zange',15:'phalanx',16:'sprint',17:'ueberfall',20:'zange',21:'phalanx',22:'sprint',23:'ueberfall'},
  unmoeglich:'alle'};
const KP_MUSTER_FOLGE=['zange','phalanx','sprint','ueberfall'],KP_UEBERFALL_TORE=[2,3,1,4];
const KP_MUSTER_NAME={zange:'Zange! Sie kommen von allen Seiten zugleich.',phalanx:'Phalanx! Vorn Schilde, dahinter Spucker.',sprint:'Sprint! Flitzer durch ein Tor.',ueberfall:'Überfall am Händler!'};
function kpMusterFuer(stufe,w){const M=KP_MUSTER[stufe];if(!M||w<KP_DRUCK_AB)return null;return M==='alle'?KP_MUSTER_FOLGE[(w-KP_DRUCK_AB)%4]:M[w]||null;}
function kpBelagerungWellen(stufe){
  const B=KP_BELAGERUNG,wellen=[];
  for(let w=1;w<=24;w++){
    const bo=B.bosse[w];
    if(bo){const vor=B.abschnitte.filter(a=>a.bis<w).pop()||B.abschnitte[0];
      wellen.push({n:bo.n,mix:vor.mix(vor.bis),tempo:vor.tempo,boss:Object.assign({name:bo.name},bo.boss),pause:1800,hpW:Math.pow(B.wachstum,w-1)});continue;}
    const a=B.abschnitte.find(a=>w>=a.von&&w<=a.bis),t=(w-a.von)/Math.max(1,a.bis-a.von);
    const mu=kpMusterFuer(stufe,w);
    wellen.push({n:Math.round(a.n[0]+(a.n[1]-a.n[0])*t),mix:mu==='sprint'?{f:.8,s1:.2}:a.mix(w),tempo:a.tempo*(mu==='sprint'?1.1:1),nacht:a.nacht,hpW:Math.pow(B.wachstum,w-1),
      muster:mu||undefined,zange:mu==='zange'?1:undefined});
  }
  return wellen;
}
function kpBelagerung(stufe,ziel){
  const S=KP_STUFEN[stufe];
  return {id:'B-'+stufe,rekord:'welle_'+stufe,rekordText:n=>n>24?'geschafft':'Welle '+n+' von 24',name:'Belagerung: '+S.name,kapitel:'Die große Belagerung',farbe:'#3a1f5c',helden:1,laden:1,
    belagerung:1,stufe,stufeDaten:S,kristall:S.k,tempo:0.42*S.tempo,hpF:S.hp,nF:S.n,takt:30,trupp:3,spawnDauer:36,pause:1200,maxGegner:KP_MAXGEGNER_B,
    torWahl:1,jeTor:1,lauf:1,markt:KP_MARKT,fels:KP_FELS_BELAGERUNG,wachsen:1,wellen:kpBelagerungWellen(stufe),ohneSterne:1,ziel};
}
// ── Kampagne: Kapitel I (Grundlagen) · Kapitel II (Aufstieg und Laden) · Belagerung · Wilde Wache.
//    ziel: Zielwerte der Suiten (Siegquote als Anteil, Dauer-Median in s) · Solo = Kind-Modell + Pieps.
const KP_LEVEL=[
  {id:'I-1',name:'Erste Wache',kapitel:'Ⅰ: Kristallgarten',farbe:'#2e6b3a',helden:1,tempo:0.4,takt:70,trupp:2,spawnDauer:26,hpF:0.7,pause:300,
   lehre:'Lauf zu den Schleimis. Dein Held greift von selbst an.',
   tore:[[0],[5,3],[4,4]],
   wellen:[{n:14,mix:{s1:.8,s2:.2}},{n:18,mix:{s1:.7,s2:.3}},{n:22,mix:{s1:.6,s2:.4}},{n:26,mix:{s1:.5,s2:.5}}],
   ziel:{allein:[0.9,1],solo:[0.9,1],still:[0,0.30],dauer:[120,300]}},
  {id:'I-2',name:'Kreuzweg',kapitel:'Ⅰ: Kristallgarten',farbe:'#2e6b3a',helden:1,laden:1,tempo:0.45,takt:50,trupp:3,spawnDauer:26,hpF:0.7,pause:600,
   lehre:'Nach jeder Welle kannst du einkaufen.',
   tore:[[0],[4],[7,3],[3,4]],
   wellen:[{n:12,mix:{s1:.6,s2:.4}},{n:16,mix:{s1:.5,s2:.5}},{n:20,mix:{s1:.4,s2:.5,s3:.1}},{n:24,mix:{s1:.3,s2:.5,s3:.2}}],
   ziel:{allein:[0.85,1],solo:[0.85,1],still:[0,0.10],dauer:[120,300]}},
  {id:'I-3',name:'Engstelle',kapitel:'Ⅰ: Kristallgarten',farbe:'#2e6b3a',helden:1,laden:1,tempo:0.55,takt:30,trupp:4,spawnDauer:28,hpF:0.7,pause:600,
   lehre:'Flitzer sind schnell. Felsen halten sie auf, nutze die Engstelle.',
   // Zero 16.12. („überall immer“): auch hier kommen die Tore von allen acht Plätzen; der Riegel bremst nur, wer von oben kommt
   tore:[[0],[1],[7],[4,3]],fels:[[0,112,208,16],[272,112,208,16]],
   wellen:[{n:16,mix:{s1:.3,s2:.4,f:.3}},{n:20,mix:{s1:.2,s2:.4,s3:.1,f:.3}},{n:24,mix:{s1:.1,s2:.4,s3:.2,f:.3}},
           {n:28,mix:{s2:.4,s3:.3,f:.3}},{n:32,mix:{s2:.3,s3:.4,f:.3}}],
   ziel:{allein:[0.8,1],solo:[0.8,1],still:[0,0.10],dauer:[120,300],drei:[0,0.6]}},
  {id:'I-4',name:'König Glibber',kapitel:'Ⅰ: Kristallgarten',farbe:'#2e6b3a',helden:1,laden:1,hiebF:0.6,tempo:0.52,takt:45,trupp:3,spawnDauer:28,hpF:0.8,pause:600,
   lehre:'Der Boss kommt. Zünde deine Fähigkeit.',
   tore:KP_TORE_LK,
   wellen:[{n:18,mix:{s1:.6,s2:.4}},{n:20,mix:{s1:.5,s2:.5}},{n:22,mix:{s1:.4,s2:.4,s3:.2}},
           {n:12,mix:{s1:.6,s2:.4},boss:{name:'König Glibber',hp:230,v:0.2,wurf:240,tor:0}}],
   ziel:{allein:[0.5,0.9],solo:[0.65,0.9],stark:[0.95,1],still:[0,0.10],dauer:[120,300]}},
  {id:'II-1',altIndex:-1,name:'Erste Stufen',kapitel:'Ⅱ: Kristallhöhle',farbe:'#24476b',helden:1,laden:1,tempo:0.45,takt:36,trupp:3,spawnDauer:30,hpF:0.5,xpF:1.5,pause:600,
   lehre:'Sammle Erfahrung. Lerne neue Fähigkeiten.',
   tore:KP_TORE_LK,
   wellen:[{n:18,mix:{s1:.6,s2:.4}},{n:22,mix:{s1:.4,s2:.5,s3:.1}},{n:24,mix:{s1:.3,s2:.5,s3:.2}},{n:26,mix:{s1:.2,s2:.5,s3:.2,f:.1}},
           {n:28,mix:{s2:.5,s3:.3,f:.2}}],
   ziel:{allein:[0.7,1],solo:[0.7,1],still:[0,0.10],dauer:[150,300]}},
  {id:'II-2',name:'Der Laden',kapitel:'Ⅱ: Kristallhöhle',farbe:'#24476b',helden:1,laden:1,tempo:0.48,takt:34,trupp:3,spawnDauer:30,hpF:0.8,xpF:1.5,pause:900,
   lehre:'Kauf für deinen Helden ein. Im Laden stärkst du auch den Kristall.',aufw:1,   // Phase 3 in der Kampagne: Kristall-Kasse ab II-2
   tore:KP_TORE_LK,
   wellen:[{n:20,mix:{s1:.5,s2:.5}},{n:24,mix:{s1:.3,s2:.5,s3:.2}},{n:26,mix:{s2:.5,s3:.3,f:.2}},{n:28,mix:{s2:.4,s3:.4,f:.2}},
           {n:30,mix:{s2:.3,s3:.5,f:.2}}],
   ziel:{allein:[0.6,1],solo:[0.6,0.95],still:[0,0.10],dauer:[150,300]}},
  {id:'II-3',name:'Panzerschale',kapitel:'Ⅱ: Kristallhöhle',farbe:'#24476b',helden:1,laden:1,tempo:0.45,takt:38,trupp:3,spawnDauer:30,hpF:0.33,xpF:2,pause:900,
   lehre:'Panzerschalen halten viel aus. Jäger greifen dich an.',aufw:1,   // Phase 3 in der Kampagne: Jäger ab II-3
   tore:KP_TORE_LK,
   wellen:[{n:20,mix:{s1:.3,s2:.4,p:.3}},{n:22,mix:{s2:.4,s3:.2,p:.3,f:.1}},{n:24,mix:{s2:.3,s3:.3,p:.3,f:.1,j:.1}},
           {n:26,mix:{s2:.2,s3:.3,p:.3,t:.2,j:.1}},{n:28,mix:{s2:.2,s3:.3,p:.3,t:.2,j:.12}}],
   ziel:{allein:[0.55,1],solo:[0.55,0.95],still:[0,0.10],dauer:[150,300]}},
  {id:'II-4',name:'Eiswurm',kapitel:'Ⅱ: Kristallhöhle',farbe:'#24476b',helden:1,laden:1,tempo:0.45,takt:36,trupp:3,spawnDauer:30,hpF:0.6,xpF:3,pause:900,
   lehre:'Der Eiswurm kommt in Gliedern. Spar dir die große Fähigkeit. Mehr Tore bringen mehr Beute.',aufw:1,torWahl:1,   // Zero 16.12.: „Ein Tor mehr“ schon hier
   tore:KP_TORE_LK,
   wellen:[{n:22,mix:{s1:.3,s2:.4,s3:.2,f:.1}},{n:24,mix:{s2:.3,s3:.3,p:.2,f:.1,j:.1,a:.1}},{n:26,mix:{s2:.2,s3:.3,p:.2,t:.2,j:.1,a:.1}},
           {n:28,mix:{s2:.2,s3:.3,p:.2,t:.2,j:.12,a:.1}},{n:12,mix:{s2:.5,s3:.5},boss:{name:'Eiswurm',glieder:6,hp:60,v:0.28,tor:1}}],
   ziel:{allein:[0.5,0.9],solo:[0.5,0.9],stark:[0.9,1],still:[0,0.10],dauer:[150,300]}},
  // allein (Zero 16.12.): Normal für ein Kind allein schaffbar; Hart allein nur sehr gut gespielt (Omega allein etwa jede dritte Partie)
  kpBelagerung('normal', {allein:[0.4,0.85],solo:[0.4,0.85],mittel2:[0.7,1],dauer:[900,1500]}),
  kpBelagerung('hart',   {allein:[0,0.3],omega1:[0.2,0.6],solo:[0,0.3],stark:[0.3,0.5],mittel4:[0.35,0.75],dauer:[900,1500]}),     // stark = zu zweit gut gespielt (Z37: etwa 40 %)
  // Unmöglich (Z37): Meister + Pieps (App-Solo: Du + Bot) 5–20 % mit Toren; derselbe auf Mindestzahl und ohne Punkte/Käufe/Aufwertungen 0 %
  // O3 (Orchestrator 17.12., ohne Zero): Meister + Pieps 3–20 % statt 5–20 %; 5 % und „Mindestzahl 0 %“ sind bei 200 Läufen nicht
  //   zugleich haltbar (Kalibrierung CP 1). Rückweg: meisterPieps:[0.05,0.2]
  kpBelagerung('unmoeglich',{allein:[0,0.05],meisterPieps:[0.03,0.2],meisterMinPieps:[0,0],meisterFalschPieps:[0,0],mittel4:[0,0.3],dauer:[900,1500]}),
  {id:'W',name:'Wilde Wache',kapitel:'Freies Spiel',farbe:'#1a1440',wild:1,helden:1,laden:1,hpF:0.2,pause:600,ohneSterne:1,
   ziel:{allein:[0.6,1],solo:[0.6,1],still:[0,0.10],dauer:[45,300]}},
  // Heldenprobe (CP 1): Schildschleimis nur hier, nicht in Belagerung und Kampagne (Härte unverändert). Alle Helden wählbar.
  // Letzter Eintrag (Orchestrator 17.12. 03:50): alle älteren Level behalten ihren Index, alte Fassungen laden kein falsches Level.
  {id:'P',name:'Heldenprobe',kapitel:'Heldenprobe',farbe:'#2b3a4f',probe:1,alleHelden:1,helden:1,laden:1,ohneSterne:1,tempo:0.4,takt:60,trupp:2,spawnDauer:20,hpF:1.3,kristall:15,pause:600,
   lehre:'Schildschleimis tragen vorn ein Schild. Triff sie von der Seite oder gleich nach ihrem Hieb.',
   tore:[[0],[4]],
   // feste Gruppe: Welle 1 und 2 nur Schildschleimis, Welle 3 mit Schleimis und Jägern (Spott ausprobieren)
   wellen:[{n:4,mix:{r:1}},{n:6,mix:{r:1}},{n:8,mix:{s1:.3,r:.5,j:.2}}],
   ziel:{allein:[0.6,1],solo:[0.6,1],still:[0,0.3],dauer:[60,300]}},
  // Probespiel (Stufe 3, Zero 17.12.: „du kannst die nächste Ausbaustufe starten“): sechs Wellen auf der heutigen Karte, Index 13.
  //   start: Sachen, die jeder Held mitbringt (zwei Teile des Rezepts) · haendler: steht nach Welle ab bis zum Ende von Welle bis bei (x,y),
  //   verkauft ware für preis; wer rezept.aus hat, bekommt rezept.wird · Wellen: zange = zwei gegenüberliegende Tore, die zugleich schicken,
  //   rueck = wer draußen steht, muss zurück · toreN = Torzahl ab dieser Welle · lehre = ein Satz je Welle für die Bühne.
  {id:'PS',name:'Probespiel',kapitel:'Probespiel',farbe:'#3d2b14',probe:1,probespiel:1,alleHelden:1,helden:1,ohneSterne:1,tempo:0.45,takt:50,trupp:2,spawnDauer:22,hpF:1.0,skala:[0.4,0.85,1.5,2.6],kristall:15,pause:420,
   lehre:'Sechs Wellen. Nach der dritten wartet ein Händler am Rand.',
   tore:[[0],[4]],start:['ring','klinge'],
   haendler:{x:452,y:160,ab:3,bis:5,ware:'kern',preis:40,rezept:{aus:['ring','klinge'],wird:'donner'},
     lehre:'Ein Händler ist da. Lauf hin. Dann tippe auf Kaufen.'},
   wellen:[{n:10,mix:{s1:1},lehre:'Lauf zu den Schleimis. Dein Held greift von selbst an.'},
           {n:8,mix:{s2:.6,j:.4},lehre:'Ein Ring zeigt den Hieb. Tritt aus dem Ring.'},
           {n:6,mix:{r:1},lehre:'Schildschleimis tragen vorn ein Schild. Triff sie von der Seite.'},
           {n:22,mix:{s2:.4,s3:.2,f:.4},zange:1,pause:300,lehre:'Gegner kommen von zwei Seiten. Teilt euch auf.'},
           {n:16,mix:{f:.7,s1:.3},rueck:1,toreN:4,lehre:'Ein Sturm kommt. Lauf zurück zum Kristall.'},
           {n:8,mix:{s1:.5,s2:.5},toreN:2,boss:{name:'Sturmglibber',hp:150,v:0.22,wurf:420,tor:0},lehre:'Der Boss kommt. Zünde deine Fähigkeiten.'}],
   // gemessen 17.12. (200 Läufe): Kind-Modell + Pieps 46 %, allein 72 %, still 0 %, 2 × Robo 100 %, 4 × Robo 94 %, Dauer 171 s
   ziel:{allein:[0.55,0.9],solo:[0.25,0.6],still:[0,0.05],dauer:[140,240]}},
];
const KP_WILD=KP_LEVEL.find(L=>L.wild);   // CP 1: nicht mehr der letzte Eintrag (dort steht die Heldenprobe)
const KP_ALT={id:'alt',name:'Wilde Wache',wild:1};   // ohne Level (Prüfstand): Wächter-Regeln von v16.18
// Helden-Freischaltung (Z29/Z32): Funkenschmied frei, die anderen über die Sterne eines Kapitels (solo, gerätelokal)
function kpKapitelSterne(kap,sterneVon){let s=0;KP_LEVEL.forEach((L,i)=>{if(L.id.split('-')[0]===kap)s+=sterneVon(i)|0;});return s;}
function kpHeldFrei(h,sterneVon){const F=KP_HELDEN[h]&&KP_HELDEN[h].frei;return !F||kpKapitelSterne(F.kap,sterneVon)>=F.sterne;}
function kpWellenGroesse(w,n){return Math.round((4+3*w)*(0.35+0.37*n)*(n<=1?KP_WILD_SOLO:1));}
function kpWellenZahl(L){return L.wild?KP_WELLEN:L.wellen.length;}
// ── Gitter und Flussfeld (Z41 freies Feld). Zelle 16 px, Felsen sperren Zellen. Ein Flussfeld ist der Schrittabstand jeder
//    Zelle zum Ziel (Breitensuche, 8 Nachbarn, keine Ecken schneiden): einmal je Partie zum Kristall, für Jäger je Held neu,
//    sobald der Held die Zelle wechselt (st.flussN zählt die Rechnungen). Ohne Felsen gilt Luftlinie (st.offen).
const KP_DX=[1,-1,0,0,1,1,-1,-1],KP_DY=[0,0,1,-1,1,-1,1,-1];
const kpGeo=st=>st&&st.gw?st:{gx0:0,gy0:0,gw:KP_GW,gh:KP_GH};
const kpZelle=(x,y,st)=>{const G=kpGeo(st);return Math.max(0,Math.min(G.gh-1,Math.floor((y-G.gy0)/KP_ZELLE)))*G.gw+Math.max(0,Math.min(G.gw-1,Math.floor((x-G.gx0)/KP_ZELLE)));};
function kpGitter(fels,st){const G=kpGeo(st),g=new Uint8Array(G.gw*G.gh);
  (fels||[]).forEach(([x,y,b,h])=>{x-=G.gx0;y-=G.gy0;for(let cy=Math.floor(y/KP_ZELLE);cy<Math.ceil((y+h)/KP_ZELLE);cy++)for(let cx=Math.floor(x/KP_ZELLE);cx<Math.ceil((x+b)/KP_ZELLE);cx++)
    if(cx>=0&&cy>=0&&cx<G.gw&&cy<G.gh)g[cy*G.gw+cx]=1;});
  return g;}
const kpFrei=(st,x,y)=>{const R=kpR(st);return x>=R[0]&&y>=R[1]&&x<R[2]&&y<R[3]&&!st.gitter[kpZelle(x,y,st)];};
const kpDraussen=(s,st)=>{const R=kpR(st);return s.x<R[0]||s.y<R[1]||s.x>=R[2]||s.y>=R[3];};
function kpFluss(st,tx,ty){
  const G=st.gitter,W=kpGeo(st).gw,H=kpGeo(st).gh,N=W*H,d=new Int16Array(N).fill(-1),q=new Int16Array(N);let a=0,b=0;
  const t=kpZelle(tx,ty,st);d[t]=0;q[b++]=t;st.flussN=(st.flussN||0)+1;
  while(a<b){const c=q[a++],cx=c%W,cy=(c-cx)/W;
    for(let k=0;k<8;k++){const nx=cx+KP_DX[k],ny=cy+KP_DY[k];if(nx<0||ny<0||nx>=W||ny>=H)continue;
      const n=ny*W+nx;if(d[n]>=0||G[n])continue;if(k>=4&&(G[cy*W+nx]||G[ny*W+cx]))continue;d[n]=d[c]+1;q[b++]=n;}}
  return d;}
// Phase setzen: Feld, Gitter (mit den Felsen der äußeren Ringe), Wege und Sicht neu. Rein aus Level und Welle, darum rechnen
// Gastgeber und Gäste dasselbe (0 Byte im Paket).
function kpRandSetzen(st,ph){const R=KP_RAND[ph]||KP_RAND[1],L=st.L||{};st.ph=ph;st.rand=R;
  st.gx0=R[0];st.gy0=R[1];st.gw=(R[2]-R[0])/KP_ZELLE;st.gh=(R[3]-R[1])/KP_ZELLE;
  const fels=(L.fels||[]).concat(L.wachsen&&ph>=2?KP_FELS_AUSSEN[2]:[],L.wachsen&&ph>=3?KP_FELS_AUSSEN[3]:[]);
  st.felsAlle=fels;st.gitter=kpGitter(fels,st);st.offen=!fels.length;st.hf={};st.marktP=null;
  if(!st.offen){st.fluss=kpFluss(st,KP_W/2,KP_H/2);st.sicht=kpSichtTafel(st);}else{st.fluss=null;st.sicht=null;}}
function kpRandPruefen(st){const ph=kpPhase(st.L,st.welle);if(!st.gitter)return kpRandSetzen(st,ph);if(ph!==st.ph)kpRandSetzen(st,ph);}
// Torplatz in der aktuellen Phase: die Lage am Rand bleibt, der Rand wandert nach außen
function kpTorP(st,t){const P=KP_TORE[t];if(!P||!st||!(st.ph>1))return P;const R=st.rand;
  return [R[0]+P[0]/KP_W*(R[2]-R[0]),R[1]+P[1]/KP_H*(R[3]-R[1])];}
// Freie Sicht von (x0,y0) nach (x1,y1): Prüfpunkte alle 6 px, kein Felsen dazwischen
function kpSicht(st,x0,y0,x1,y1){const d=Math.hypot(x1-x0,y1-y0),n=Math.ceil(d/6);
  const R=kpR(st);for(let i=1;i<n;i++){const t=i/n,x=x0+(x1-x0)*t,y=y0+(y1-y0)*t;if(x>=R[0]&&y>=R[1]&&x<R[2]&&y<R[3]&&st.gitter[kpZelle(x,y,st)])return false;}return true;}
// Sicht-Tafel zum Kristall (einmal je Partie): von hier aus geradeaus, ohne Umweg über Zellmitten
function kpSichtTafel(st){const G=kpGeo(st),t=new Uint8Array(G.gw*G.gh);
  for(let c=0;c<t.length;c++){const cx=c%G.gw,cy=(c-cx)/G.gw;
    t[c]=[[0.2,0.2],[0.8,0.2],[0.2,0.8],[0.8,0.8]].every(([a,b])=>kpSicht(st,G.gx0+(cx+a)*KP_ZELLE,G.gy0+(cy+b)*KP_ZELLE,KP_W/2,KP_H/2))?1:0;}
  return t;}
// Bewegung mit Felsen: erst ganz, sonst entlang einer Achse (gleiten). lo = Abstand zum Rand.
function kpBeweg(st,o,dx,dy,lo){
  lo=lo||0;const R=kpR(st),nx=Math.max(R[0]+lo,Math.min(R[2]-lo,o.x+dx)),ny=Math.max(R[1]+lo,Math.min(R[3]-lo,o.y+dy));
  if(kpFrei(st,nx,ny)){o.x=nx;o.y=ny;return;}
  if(kpFrei(st,nx,o.y)){o.x=nx;return;}
  if(kpFrei(st,o.x,ny))o.y=ny;}
// Helden an Felsen (17.12., nach dem Kristall als Hindernis). Ohne Ausnahme gilt sonst kpBeweg wie bis v16.82 (Gegner immer).
// Fingerziel: Sperrt ein Fels genau eine Achse, gleitet der Held mit voller Schrittlänge entlang der freien Achse zu der Felskante,
//   über die der Weg zum Ziel kürzer ist. Ist nur die Schräge gesperrt (Ecke), nimmt er die Achse mit dem kleineren Umweg.
//   Liegt das Ziel selbst im Fels, bleibt er davor stehen.
// Stick: Zeigt er entlang des Felsens (Querteil ab 20 %) oder reicht der Fels bis an den Feldrand (Mauer in I-3), gilt kpBeweg
//   wie bis v16.82: der Held gleitet in Stickrichtung. Nur an Felsen mit zwei Kanten (Säulen) und fast senkrechtem Stick gleitet
//   er mit voller Schrittlänge zur Kante auf der Seite des Querteils (Querteil unter 5 %: zur näheren). Nie gegen den Stick.
function kpFelsKanten(st,x,y,ax){const Z=KP_ZELLE,G=kpGeo(st),cx=Math.floor((x-G.gx0)/Z),cy=Math.floor((y-G.gy0)/Z),c=ax?cy:cx,n=ax?G.gh:G.gw,o=ax?G.gy0:G.gx0;
  const g=i=>ax?st.gitter[i*G.gw+cx]:st.gitter[cy*G.gw+i];let a=c,b=c;
  while(a>=0&&g(a))a--;while(b<n&&g(b))b++;
  return [a<0?-Infinity:o+(a+1)*Z,b>=n?Infinity:o+b*Z];}
// Umweg auf Achse ax um den Fels bei (x,y) herum zum Zielwert t (0 = keiner)
function kpFelsUmweg(st,x,y,ax,t){const [a,b]=kpFelsKanten(st,x,y,ax),v=ax?y:x;return Math.min((v-a)+Math.abs(t-a),(b-v)+Math.abs(b-t))-Math.abs(v-t);}
function kpFelsLauf(st,o,dx,dy,ziel){const l=Math.hypot(dx,dy);if(l<1e-9)return;
  const R=kpR(st),nx=Math.max(R[0]+KP_WR,Math.min(R[2]-KP_WR,o.x+dx)),ny=Math.max(R[1]+KP_WR,Math.min(R[3]-KP_WR,o.y+dy));
  if(kpFrei(st,nx,ny)){o.x=nx;o.y=ny;return;}
  if(ziel&&!kpFrei(st,ziel[0],ziel[1])){kpBeweg(st,o,dx,dy,KP_WR);return;}
  const xFrei=kpFrei(st,nx,o.y),yFrei=kpFrei(st,o.x,ny);
  if(xFrei&&yFrei&&ziel){if(kpFelsUmweg(st,nx,ny,1,ziel[1])<kpFelsUmweg(st,nx,ny,0,ziel[0]))o.y=ny;else o.x=nx;return;}
  if(xFrei===yFrei){kpBeweg(st,o,dx,dy,KP_WR);return;}
  const ax=xFrei?0:1,c=ax?dy:dx,v=ax?o.y:o.x,[eA,eB]=ax?kpFelsKanten(st,nx,o.y,1):kpFelsKanten(st,o.x,ny,0);
  let sg;
  if(ziel){const t=ziel[ax];sg=(v-eA)+Math.abs(t-eA)<(eB-v)+Math.abs(eB-t)?-1:1;}
  else{if(Math.abs(c)>=0.2*l){kpBeweg(st,o,dx,dy,KP_WR);return;}
    if(!isFinite(eA)||!isFinite(eB)){kpBeweg(st,o,dx,dy,KP_WR);return;}
    sg=Math.abs(c)<0.05*l?(v-eA<eB-v?-1:1):Math.sign(c);}
  kpBeweg(st,o,ax?0:sg*l,ax?sg*l:0,KP_WR);}
// Kristall als Hindernis (Zero 17.12.): keine Heldenmitte näher als KP_KR_FEST an der Kristallmitte. Gegner, Flussfeld und
// Gitter bleiben, wie sie sind (Gegner kommen weiter bis KP_TREFF). kpAusKristall setzt einen Helden radial an den Rand
// (genau in der Mitte: nach unten). Rückgabe true = er stand im Kristall.
function kpAusKristall(p){const dx=p.x-KP_W/2,dy=p.y-KP_H/2,d=Math.hypot(dx,dy);if(d>=KP_KR_FEST)return false;
  const ux=d>1e-6?dx/d:0,uy=d>1e-6?dy/d:1;p.x=KP_W/2+ux*KP_KR_FEST;p.y=KP_H/2+uy*KP_KR_FEST;return true;}
// Laufziel im Kristall: an den Rand auf der Seite des Ziels (Ziel genau in der Mitte: auf der Seite des Helden)
function kpZielAussen(p,x,y){let dx=x-KP_W/2,dy=y-KP_H/2,d=Math.hypot(dx,dy);if(d>=KP_KR_FEST)return [x,y];
  if(d<1e-6){dx=p.x-KP_W/2;dy=p.y-KP_H/2;d=Math.hypot(dx,dy);if(d<1e-6){dx=0;dy=1;d=1;}}
  return [KP_W/2+dx/d*(KP_KR_FEST+0.5),KP_H/2+dy/d*(KP_KR_FEST+0.5)];}
// Heldenschritt: wie kpBeweg; führt er in den Kristall, gleitet der Held mit voller Schrittlänge am Rand entlang, in die Richtung
// des Querteils seines Schritts (genau auf die Mitte zu: im Uhrzeigersinn auf dem Bild, ohne Zufall), und bleibt am Rand.
function kpBewegH(st,p,dx,dy,ziel){kpAusKristall(p);const ax=p.x,ay=p.y;kpFelsLauf(st,p,dx,dy,ziel);
  if(Math.hypot(p.x-KP_W/2,p.y-KP_H/2)>=KP_KR_FEST)return;
  const l=Math.hypot(dx,dy),d=Math.hypot(ax-KP_W/2,ay-KP_H/2)||1,ux=(ax-KP_W/2)/d,uy=(ay-KP_H/2)/d,sg=dx*-uy+dy*ux<0?-1:1;
  let nx=ax-uy*sg*l,ny=ay+ux*sg*l;const r=Math.hypot(nx-KP_W/2,ny-KP_H/2)||1;
  nx=KP_W/2+(nx-KP_W/2)/r*KP_KR_FEST;ny=KP_H/2+(ny-KP_H/2)/r*KP_KR_FEST;
  if(kpFrei(st,nx,ny)){p.x=nx;p.y=ny;}else{p.x=ax;p.y=ay;}}
// Ein Schritt der Länge v Richtung (tx,ty) über das Flussfeld d (ohne Felsen oder außerhalb des Feldes: Luftlinie).
// Rückgabe: Abstand zum Ziel nach dem Schritt.
// sicht: Tafel (Kristall) oder true/false (Jäger, vom Aufrufer geprüft); bei freier Sicht geradeaus.
function kpZiehen(st,s,tx,ty,d,v,sicht){
  let zx=tx,zy=ty;const frei=st.offen||kpDraussen(s,st),G=kpGeo(st);
  const gerade=sicht===true||(sicht&&sicht.length&&sicht[kpZelle(s.x,s.y,st)]);
  if(!frei&&d&&!gerade){const c=kpZelle(s.x,s.y,st);
    if(d[c]>1){const cx=c%G.gw,cy=(c-cx)/G.gw;let best=-1,bd=d[c];
      for(let k=0;k<8;k++){const nx=cx+KP_DX[k],ny=cy+KP_DY[k];if(nx<0||ny<0||nx>=G.gw||ny>=G.gh)continue;const n=ny*G.gw+nx;
        if(d[n]<0||d[n]>=bd)continue;if(k>=4&&(st.gitter[cy*G.gw+nx]||st.gitter[ny*G.gw+cx]))continue;bd=d[n];best=n;}
      if(best>=0){zx=G.gx0+(best%G.gw+0.5)*KP_ZELLE;zy=G.gy0+(Math.floor(best/G.gw)+0.5)*KP_ZELLE;}}}
  const dx=zx-s.x,dy=zy-s.y,l=Math.hypot(dx,dy);
  if(l>1e-6&&v>0){const m=Math.min(v,l);if(frei){s.x+=dx/l*m;s.y+=dy/l*m;}else kpBeweg(st,s,dx/l*m,dy/l*m,0);}
  return Math.hypot(tx-s.x,ty-s.y);}
function kpHeldFluss(st,j){const p=st.w[j],c=kpZelle(p.x,p.y,st);let f=st.hf[j];
  if(!f||f.c!==c)f=st.hf[j]={c,d:kpFluss(st,p.x,p.y)};return f.d;}
// Nächster freier Punkt (Felsen ausweichen), sucht in Ringen um (x,y)
function kpFreiPunkt(st,x,y){if(kpFrei(st,x,y))return [x,y];
  for(let r=8;r<120;r+=8)for(let k=0;k<16;k++){const a=k/16*Math.PI*2,px=x+Math.cos(a)*r,py=y+Math.sin(a)*r;
    const R=kpR(st);if(px>=R[0]+KP_WR&&py>=R[1]+KP_WR&&px<=R[2]-KP_WR&&py<=R[3]-KP_WR&&kpFrei(st,px,py))return [px,py];}
  return [x,y];}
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
  if(!st.w[j]||!kpTorOffen(st,j)||!frei.length||st.tore.length>=KP_TOR_MAX)return false;
  const t=frei[Math.floor(kpZufall(st)*frei.length)];
  st.tore.push(t);st.torWelle=st.welle;if(!(st.pause>0))st.torNeu=(st.torNeu|0)+1;(ev||[]).push(['tor',t,j]);return true;}
// Gegner je Tor (Z37: jedes offene Tor bringt gleich viele). Belagerung: d.n gilt für 2 Tore, also d.n/2 je Tor;
// Lernkarten: die Welle (× Spielerzahl wie bisher) verteilt sich gleich auf die festen Tore.
function kpProTor(st,d){const L=st.L,n=Math.max(1,st.tore.length);
  // Lernkarte mit Torwahl: die Welle gilt für die Mindestzahl, jedes Tor darüber bringt gleich viele mehr (wie Belagerung)
  if(L.torWahl&&!L.jeTor)return Math.max(1,Math.round(d.n*kpSkala(st.nSp)*(L.nF||1)/Math.max(1,st.torMin)));
  const sk=L.skala?L.skala[Math.max(1,Math.min(4,st.nSp))-1]:kpSkala(st.nSp);   // L.skala (Probespiel): eigene Gegnerzahl je Spielerzahl
  return L.jeTor?Math.max(1,Math.round(d.n/2*(L.nF||1))):Math.max(1,Math.round(d.n*sk*(L.nF||1)/n));}
function kpWelleRest(st,w){
  if(st.L.wild)return kpWellenGroesse(w,st.nSp)+(st.held?Math.round(w*1.5):0);
  const d=st.L.wellen[w-1];return d?kpProTor(st,d)*Math.max(1,st.tore.length):0;}
// Probespiel: Torzahl je Welle (toreN, sonst wie bisher) und Zange: zwei gegenüberliegende Tore (Platz i und i+4)
const kpTorZahl=(st,w)=>{const d=!st.L.wild&&st.L.wellen&&st.L.wellen[w-1];return d&&d.toreN||st.tore.length;};
function kpZangeLage(st,w){const d=!st.L.wild&&st.L.wellen&&st.L.wellen[w-1];if(!d||!st.tore.length)return;
  if(d.muster==='ueberfall'){st.tore=KP_UEBERFALL_TORE.slice(0,Math.min(st.tore.length,KP_UEBERFALL_TORE.length)).concat(st.tore.filter(t=>!KP_UEBERFALL_TORE.includes(t))).slice(0,st.tore.length);return;}
  if(d.zange&&!st.L.belagerung)st.tore=[st.tore[0],(st.tore[0]+4)%8];}   // Probespiel: zwei gegenüberliegende Tore; Belagerung: alle Tore zugleich
function kpZangeTrupps(st,rnd){let n=0;
  for(const t of st.tore){if((st.torRest[t]|0)<=0)continue;const m=Math.min(st.torRest[t],1+Math.floor(rnd()*(st.L.trupp||1)));st.torRest[t]-=m;
    for(let i=0;i<m;i++)st.s.push(kpGegner(st,rnd,t,i));n+=m;}
  return n;}
function kpWelleStart(st,w){st.rest=st.restStart=kpWelleRest(st,w);st.torRest={};st.torNeu=0;
  const d=!st.L.wild&&st.L.wellen[w-1];if(d){const m=kpProTor(st,d);st.tore.forEach(t=>st.torRest[t]=m);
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
  const nSp=ids.length,held=!!L.helden,frei=(L.alleHelden?KP_HELDEN_LISTE:(opt.frei||KP_HELDEN_LISTE)).filter(h=>KP_HELDEN[h]);
  const kMax=L.kristall||KP_KRISTALL;
  const st={L,w:{},s:[],k:kMax,kMax,welle:1,rest:0,spawn:0,pause:held?(L.torWahl?L.pause:Math.min(300,L.pause||KP_PAUSE)):KP_PAUSE,n:0,
    nSp,tore:[],torMin:0,torRest:{},torNr:0,torLage:0,saat:(opt.saat!=null?opt.saat:Math.floor(Math.random()*4294967296))|0,phase:'spiel',boss:0,held,
    gitter:null,offen:true,hf:{},fluss:null,flussN:0,ph:0,
    frei:frei.length?frei:['schmied'],wahlBis:KP_WAHLZEIT,bereit:{},zonen:[],buff:{},neu:[],aufw:{},kasse:{},goldT:0,kbT:0,auszeiten:0,
    ohneAufstieg:!!opt.ohneAufstieg,ohneJagd:!!opt.ohneJagd};
  kpToreWuerfeln(st,kpToreStart(L,nSp).length);       // Lage für Welle 1 (Wilde Wache: keine Tore, Gegner von allen Rändern)
  st.torMin=L.torWahl&&!L.tore?kpTorMin(nSp):st.tore.length;   // Lernkarte mit Torwahl (II-4): Mindestzahl = Torzahl des Levels
  kpRandPruefen(st);                                  // Feld, Gitter, Wege und Sicht der Phase (Lernkarten: 480 × 320 wie bisher)
  const winkel=held?kpStartWinkel(st,nSp):[...Array(nSp)].map((_,i)=>i/Math.max(1,nSp)*Math.PI*2);
  ids.forEach((j,i)=>{const [x,y]=kpStartPlatz(st,winkel[i]);st.w[j]=held?kpHeldNeu(st,x,y):{x,y,cool:0,pkt:0,zaps:0};});
  if(held){if(st.frei.length===1)ids.forEach(j=>kpHeldSetzen(st,j,st.frei[0]));else st.phase='held';}
  if(st.phase==='spiel')kpAufgabeStart(st);
  kpWelleStart(st,1);
  return st;
}
function kpHeldNeu(st,x,y){
  return {x,y,held:null,lp:100,stufe:1,xp:0,fp:1,rang:[0,0,0],cd:[0,0,0],acool:0,gold:0,items:((st&&st.L&&st.L.start)||[]).slice(),trank:0,
    kraft:0,sk:KP_STAERKEN_LISTE.map(()=>0),tot:0,pkt:0,angr:0,glueh:0,gew:0,gewT:0,schutzW:0,unv:0,lpPlus:st&&st.aufw?kpAufwWert(st,'leben'):0};
}
function kpHeldSetzen(st,j,h){const p=st.w[j];p.held=h;p.lp=kpLpMax(p);}
function kpWaechterNeu(st,j){   // Nachzügler: Held mit dem ersten freien Helden (Wahl ist dann vorbei), steht am Kristall
  const [x,y]=kpFreiPunkt(st,KP_W/2,KP_H/2+KP_TREFF+KP_WR+6);
  if(!st.held)return st.w[j]={x,y,cool:0,pkt:0,zaps:0};
  // Wiederbeitritt (Probespiel): ein abgemeldeter Held kommt mit allem zurück (kpAbmelden), sonst gilt das Händlerbuch
  // Abgang vor der eigenen Wahl: nach der Heldenwahl bekommt der Rückkehrer den ersten freien Helden wie jeder Nachzügler
  const alt=st.weg&&st.weg[j];if(alt){delete st.weg[j];alt.x=x;alt.y=y;st.w[j]=alt;if(!alt.held&&st.phase!=='held')kpHeldSetzen(st,j,st.frei[0]);return alt;}
  const p=st.w[j]=kpHeldNeu(st,x,y);if(st.phase!=='held')kpHeldSetzen(st,j,st.frei[0]);
  if(st.buch&&st.buch[j])kpBuchAnwenden(st,p,st.buch[j]);return p;}
// Abgang eines Spielers (für gKoop.onLeave): in Leveln mit Händler wird der Held geparkt, Käufe und Rezept bleiben;
// in allen anderen Leveln wird er gelöscht wie bis v16.76, ein Rückkehrer beginnt dort neu
function kpAbmelden(st,j){if(st.w[j]){if(st.L&&st.L.haendler)(st.weg=st.weg||{})[j]=st.w[j];delete st.w[j];}if(st.bereit)delete st.bereit[j];}
// Rückkehr nach der Auszeit (Z41: kein Schutzring): direkt neben dem Kristall, auf der Seite, wo der Held fiel
function kpRueckkehr(st,p){const a=Math.atan2(p.y-KP_H/2,p.x-KP_W/2)||0,r=KP_TREFF+KP_WR+4;
  const [x,y]=kpFreiPunkt(st,KP_W/2+Math.cos(a)*r,KP_H/2+Math.sin(a)*r);p.x=x;p.y=y;}
// ── Heldenwerte aus Stufe, Gegenständen, Wirkungen und Kristall-Aufwertungen
const kpHat=(p,id)=>p.items.includes(id);
const kpNahK=(p,r)=>Math.hypot(p.x-KP_W/2,p.y-KP_H/2)<r;
const kpStaerkeF=(p,id)=>1+KP_STAERKEN[id].wert*kpStaerke(p,id);                 // Faktor einer Stärke in Prozent (kraft, tempo, weite)
const kpLpMax=p=>100+8*(p.stufe-1)+(kpHat(p,'mantel')?80:0)+(p.lpPlus||0)+KP_STAERKEN.leben.wert*kpStaerke(p,'leben');   // lpPlus: Aufwertung Heldenleben (Z67)
const kpTempo=(st,p)=>KP_V*(kpHat(p,'stiefel')?1.25:1)*kpStaerkeF(p,'tempo');
const kpReichH=p=>KP_HELDEN[p.held].a.r*(kpHat(p,'fernrohr')?1.2:1)*kpStaerkeF(p,'weite');
const kpSchadenH=(st,p)=>KP_HELDEN[p.held].a.sch*(kpHat(p,'glut')?1+KP_GLUT:1)*(kpHat(p,'donner')?1+(st.L.markt?KP_DONNER_MARKT:KP_DONNER):1)*(1+0.08*(p.stufe-1))*(1+0.1*p.kraft)*(st.buff.leucht>0?1+st.buff.leuchtMehr:1)*kpStaerkeF(p,'kraft');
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
function kpKauf(st,j,id,ev){const H=st.L&&st.L.haendler;if(H&&id===H.ware)return kpHaendlerKauf(st,j,ev);
  const p=st.w[j],I=KP_ITEM_LISTE.includes(id)&&KP_ITEMS[id];
  if(!p||!p.held||!I||!kpSachenOffen(st,j)||p.gold<I.preis)return false;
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
  const preis=kpAufwPreis(id,n,st.nSp),m=Math.min(Math.floor(p.gold),preis-(st.kasse[id]|0));if(m<=0)return false;
  p.gold-=m;st.kasse[id]=(st.kasse[id]|0)+m;
  const au=st.auf&&st.auf.art==='kasse'?st.auf:null;
  if(au){au.von[j]=1;au.wohin=id;if(Object.keys(st.w).filter(i=>st.w[i].held).every(i=>au.von[i]))kpAufgabeGeschafft(st,ev||[]);}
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
const kpTorZaehlt=st=>st.tore.length-(st.torNeu|0);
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
// ── Gegner entstehen (tor: Tor-Nummer, i: Platz im Trupp)
function kpGegner(st,rnd,tor,i){
  const L=st.L,w=st.welle;
  if(L.wild){                                        // von allen Rändern, Luftlinie
    const seite=Math.floor(rnd()*4),t=rnd();
    const x=seite===0?t*KP_W:seite===1?KP_W+8:seite===2?t*KP_W:-8,y=seite===0?-8:seite===1?t*KP_H:seite===2?KP_H+8:t*KP_H;
    const gr=w>=4&&rnd()<0.3?3:(w>=2&&rnd()<0.4?2:1);
    if(!st.held)return {x,y,hp:gr,max:gr,v:0.35+0.1*w+rnd()*0.15,typ:'s',tor:-1,frost:0};
    if(w>=3&&rnd()<KP_WILD_JAGD)return kpGegnerTyp(st,'j',x,y,-1,KP_HTYPEN.j.v*(0.3+0.06*w),Math.pow(1.12,w-1));   // Phase 3: Jäger ab Welle 3
    return kpGegnerTyp(st,'s'+gr,x,y,-1,(0.3+0.06*w+rnd()*0.12),Math.pow(1.12,w-1));
  }
  const d=L.wellen[w-1],r=rnd();let k='s1',acc=0,sum=0,mix=d.mix;
  if(d.muster==='phalanx')mix=(i|0)<2?{r:1}:{x:1};
  if(L.belagerung&&w>=KP_DRUCK_AB&&!d.boss&&d.muster!=='phalanx'&&d.muster!=='sprint'){const n=Math.max(0,(st.nSp||1)-1);mix=Object.assign({},mix,{x:KP_SPUCK_GRUND+KP_SPUCK_JE*n,a:(mix.a||0)+KP_WEICH_JE*n});
    if(L.stufe==='hart'||L.stufe==='unmoeglich')mix.y=KP_HEIL_GRUND+KP_HEIL_JE*n;}   // Heiler erst ab Hart (Plan Stufe 5)
  for(const m of KP_MIX_LISTE)sum+=mix[m]||0;
  for(const m of KP_MIX_LISTE){acc+=(mix[m]||0)/(sum||1);if(r<acc){k=m;break;}}
  const T=KP_HTYPEN[k],[tx,ty]=kpTorP(st,tor),ux=KP_W/2-tx,uy=KP_H/2-ty,ul=Math.hypot(ux,uy)||1;
  // Trupp: hintereinander vor dem Tor (außerhalb des Feldes), quer leicht gestreut
  const x=tx-ux/ul*16*(i|0)+(rnd()-0.5)*14,y=ty-uy/ul*16*(i|0)+(rnd()-0.5)*14;
  const v=(KP_WACHS_TEMPO[st.ph||1]||1)*L.tempo*(d.tempo||1)*(T.v||1)*(1+(L.belagerung?0.01:0.05)*(w-1))*(k==='s3'?0.9:1)+rnd()*0.08;
  return kpGegnerTyp(st,k,x,y,tor,v,d.hpW||1);
}
function kpGegnerTyp(st,k,x,y,tor,v,hpW){
  const T=KP_HTYPEN[k],typ=k[0]==='s'?'s':k,hp=Math.max(1,Math.round(T.hp*(st.L.hpF||1)*(hpW||1)*kpLebenSkala(st.nSp,st.L)));
  const o={x,y,hp,max:hp,v,typ,k,tor,frost:0,eis:0,dps:T.dps*(T.jagd?Math.pow(hpW||1,KP_JAGD_WACHS):1),hw:hpW||1,sw:0,wcd:0};
  if(T.front){o.blick=Math.atan2(KP_H/2-y,KP_W/2-x);o.offen=0;}
  return o;
}
function kpBossNeu(st,d,hpW){
  const SD=st.L.stufeDaten,sf=(d.stufeF&&SD&&SD[d.stufeF])||1;   // Phase 3: Spaltermutter auf Hart × KP_W18_HP (Wand Welle 18 zu viert)
  // allein: Lernkarten eigene Stellschraube; Belagerung KP_BOSS_SOLO × Stufe.solo (Unmöglich ohne solo: Z47 Meister allein unverändert)
  const bs=st.nSp<=1?(st.L.belagerung?KP_BOSS_SOLO*((SD&&SD.solo)||1):KP_BOSS_LK_SOLO):kpBossSkala(st.nSp);
  const tor=st.tore.length?st.tore[(d.tor||0)%st.tore.length]:0,[tx,ty]=kpTorP(st,tor),f=bs*(st.L.hpF||1)*(hpW||1)*sf;
  const ux=KP_W/2-tx,uy=KP_H/2-ty,ul=Math.hypot(ux,uy)||1;
  if(d.glieder){const out=[];
    for(let i=0;i<d.glieder;i++){const hp=Math.round(d.hp*f);
      out.push({x:tx-ux/ul*15*i,y:ty-uy/ul*15*i,hp,max:hp,v:d.v,typ:'g',k:'g',tor,frost:0,eis:0,boss:1,kopf:i===0});}
    return out;}
  const hp=Math.round(d.hp*f);
  return [{x:tx,y:ty,hp,max:hp,v:d.v,typ:'b',k:'b',tor,frost:0,eis:0,boss:1,name:d.name,end:d.end,
    wurf:d.wurf,wurfT:d.wurf,wurfTyp:d.wurfTyp||'s1',teil:d.teil,teilHp:d.teilHp?Math.round(d.teilHp*f):0}];
}
// Sterne aus dem Kristallrest (ENTWURF §2): 1★ hält · 2★ ≥ 50 % · 3★ ≥ 80 %
function kpSterne(st,gewonnen){if(!gewonnen)return 0;const q=st.k/st.kMax;return q>=0.8?3:q>=0.5?2:1;}
// ── Teamaufgaben (Zero Z64): je Kampagnen-Level eine feste Aufgabe. Lohn: ein Stern mehr, nur in einer gewonnenen
//    Partie; nie Strafe. Braucht sie einen bestimmten Helden (held) oder mehrere Helden (min) und fehlen die, entfällt sie.
//    Zählt nur der Host (Zustand st.auf); Gäste bekommen „an/geschafft“ im Zustand (af).
const KP_AUFGABE={
  'I-1': {art:'ganz',sym:'kristall',kurz:'Kristall ohne Kratzer',text:'Kein Schleimi erreicht den Kristall.'},
  'I-2': {art:'heil',sym:'kristall',kurz:'Letzte Welle ohne Kratzer',text:'In der letzten Welle bleibt der Kristall heil.'},
  'I-3': {art:'flitzer',sym:'schild',kurz:'Kein Flitzer durch',text:'Kein Flitzer erreicht den Kristall.'},
  'I-4': {art:'bossAlle',sym:'krone',min:2,kurz:'Jeder zaubert auf den König',text:'Jeder Held trifft König Glibber mit einer Fähigkeit.'},
  'II-1':{art:'stufe',sym:'stufe',min:2,ziel:5,kurz:'Alle auf Stufe fünf',text:'Jeder Held erreicht Stufe fünf. Bleibt zusammen, dann teilt ihr die Erfahrung.'},
  'II-2':{art:'kasse',sym:'gold',min:2,kurz:'Jeder zahlt ein',text:'Jeder Held zahlt Gold in die Kristall-Kasse.'},
  'II-3':{art:'kette',sym:'blitz',held:'kette',ziel:4,kurz:'Kette über vier',text:'Ein Kettenblitz trifft vier Schleimis.'},
  'II-4':{art:'keinFall',sym:'team',kurz:'Keiner erschöpft',text:'Kein Held wird erschöpft.'},
};
KP_LEVEL.forEach(L=>{if(KP_AUFGABE[L.id])L.teamStern=1;});   // Kampagnen-Vertrag: L.teamStern → bis zu 4 Sterne (kampagne.js)
function kpAufgabeStart(st){const A=st.L&&KP_AUFGABE[st.L.id];st.auf=null;if(!A)return;
  const helden=Object.values(st.w).filter(p=>p.held);
  if(A.min&&helden.length<A.min)return;
  if(A.held&&!helden.some(p=>p.held===A.held))return;
  st.auf={id:st.L.id,art:A.art,ok:0,weg:0,n:0,von:{}};}
function kpAufgabeGeschafft(st,ev){const a=st.auf;if(!a||a.ok||a.weg)return;a.ok=1;ev.push(['aufgabe']);}
function kpAufgabeEnde(st,ev){const a=st.auf;if(!a||a.ok||a.weg)return;
  if(a.art==='keinFall'||a.art==='flitzer'||a.art==='ganz')kpAufgabeGeschafft(st,ev);
  else if(a.art==='heil'&&st.k>=(st.kVor==null?st.kMax:st.kVor))kpAufgabeGeschafft(st,ev);
  else if(a.art==='bossAlle'&&Object.keys(st.w).filter(j=>st.w[j].held).every(j=>a.von[j]))kpAufgabeGeschafft(st,ev);}
function kpAufgabeSterne(st,gewonnen){return gewonnen&&st.auf&&st.auf.ok?1:0;}
// Ein Gegner kriecht v weiter zum Kristall. Rückgabe true = im Kristall angekommen (Wächter-Regeln und Läufer).
function kpKriechen(st,s,v){
  if(Math.hypot(KP_W/2-s.x,KP_H/2-s.y)<KP_TREFF)return true;
  kpZiehen(st,s,KP_W/2,KP_H/2,st.fluss,v,st.sicht);return false;}
// Schildstoß: weg vom Helden (in vier Teilschritten, damit niemand durch einen Felsen springt)
function kpZurueck(st,s,weit,von){
  const dx=s.x-von.x,dy=s.y-von.y,d=Math.hypot(dx,dy)||1;
  for(let i=0;i<4;i++)if(st.offen||kpDraussen(s,st)){s.x+=dx/d*weit/4;s.y+=dy/d*weit/4;}else kpBeweg(st,s,dx/d*weit/4,dy/d*weit/4,0);}
// ── Schaden an Gegnern: Beute und Erfahrung (ENTWURF_HELDEN (c)(d), Phase 3: Beute geteilt, Tor-Bonus)
//    Gold: gleichmäßig auf alle (× Goldmagnet des Treffenden, × Goldglanz, × Tor-Bonus) · Erfahrung: Helden im Umkreis 150 px, geteilt.
//    j darf null sein (Kristallblitz).
// Richtungsschild (CP 1): steht der Held im Schildbogen (±KP_SCHILD_WINKEL um s.blick), trifft er vorn
const kpVorn=(s,p)=>{let a=Math.atan2(p.y-s.y,p.x-s.x)-s.blick;a=Math.atan2(Math.sin(a),Math.cos(a));return Math.abs(a)<KP_SCHILD_WINKEL;};
const kpSchildZu=s=>s.blick!=null&&!(s.offen>0);
const kpSchildVorn=st=>(st.L.stufeDaten&&st.L.stufeDaten.schildVorn)||0.5;
function kpTreffer(st,j,s,d,ev,grund){
  if(s.hp<=0)return;
  const au=st.auf;
  if(au&&j!=null&&au.art==='bossAlle'&&s.typ==='b'&&!grund)au.von[j]=1;   // grund = Grundangriff; zählt nur die Fähigkeit
  // CP 1: Rüstung hebt kleine Treffer (Sprünge, Nebentreffer unter 1) nicht mehr auf 1 an; ab 1 wie bisher
  if(grund&&s.k&&KP_HTYPEN[s.k]&&KP_HTYPEN[s.k].ruest)d=Math.max(Math.min(d,1),d-KP_HTYPEN[s.k].ruest);
  if(j!=null&&kpSchildZu(s)&&st.w[j]&&kpVorn(s,st.w[j]))d*=kpSchildVorn(st);
  if(s.typ!=='h')for(const o of st.s)if(o!==s&&o.typ==='h'&&o.hp>0&&Math.hypot(o.x-s.x,o.y-s.y)<KP_HTYPEN.h.schutz){d*=0.5;break;}
  s.hp-=d;
  if(s.hp>0)return;
  const T=KP_HTYPEN[s.k]||KP_HTYPEN.s1,p=j!=null?st.w[j]:null,bon=kpTorBonus(st),glanz=st.buff.gold>0?1+st.buff.goldMehr:1;
  if(p)p.pkt++;
  if(s.typ==='b'){for(const i in st.w){const q=st.w[i];if(q.held)q.gold+=T.gold*glanz*bon;}}
  else kpBeute(st,T.gold*(p&&p.held&&kpHat(p,'magnet')?1.3:1)*glanz*bon);
  if(!st.ohneAufstieg){const nah=Object.keys(st.w).filter(i=>{const q=st.w[i];return q.held&&q.tot<=0&&(i===j||Math.hypot(q.x-s.x,q.y-s.y)<150);});
    const xp=(s.typ==='b'&&s.end)?0:T.xp*(s.typ==='b'?Math.max(1,s.max/400):1)*(st.L.xpF||1)*bon;
    nah.forEach(i=>kpErfahrung(st,i,xp/Math.max(1,nah.length),ev));}
  ev.push(['weg',j,s.x,s.y,s.typ]);
  // Teilen: Teiler in zwei Schleimis, Spaltermutter/Schattenschleim in zwei kleinere Bosse
  if(s.typ==='t'){for(let i=0;i<2;i++){const c=kpGegnerTyp(st,'s1',s.x+(i?5:-5),s.y,s.tor,s.v*1.1,1);st.neu.push(c);}}
  if(s.typ==='b'&&s.teil){for(let i=0;i<s.teil;i++)st.neu.push({x:s.x+(i?9:-9),y:s.y,hp:s.teilHp,max:s.teilHp,v:s.v*KP_TEIL_TEMPO,typ:'b',k:'b',
    tor:s.tor,frost:0,eis:0,boss:1,klein:1,name:s.name,end:s.end,wurf:s.wurf?s.wurf*1.5:0,wurfT:s.wurf||0,wurfTyp:s.wurfTyp});
    ev.push(['teilt',s.x,s.y]);}
}
// Überstufe (Phase 3): Erfahrung nach Stufe 15 wird je KP_UEBER Punkte zu +1 Kraft (+10 % Grundschaden), ohne Deckel
function kpErfahrung(st,j,xp,ev){const p=st.w[j];if(!p||!p.held)return;
  if(p.stufe>=KP_STUFE_MAX){p.ueber=(p.ueber||0)+xp;while(p.ueber>=KP_UEBER){p.ueber-=KP_UEBER;p.kraft++;ev.push(['kraft',j,p.kraft]);}return;}
  p.xp+=xp;
  while(p.stufe<KP_STUFE_MAX&&p.xp>=kpXpFuer(p.stufe+1)){const alt=kpLpMax(p);p.stufe++;p.fp++;p.lp+=kpLpMax(p)-alt;kpKraftPruefen(p);ev.push(['stufe',j,p.stufe]);}
  const au=st.auf;if(au&&au.art==='stufe'&&Object.values(st.w).every(q=>!q.held||q.stufe>=KP_AUFGABE[au.id].ziel))kpAufgabeGeschafft(st,ev);}
// ── Fähigkeiten (Z27: Knopf am Daumen). Ziel: nächster Gegner in KP_ZIEL px (gerichtete Fähigkeiten);
//    ohne Gegner die Fingerrichtung `z`. Gleiche Regel für Host, Gast, Bot und Simulation.
function kpNaechster(st,x,y,max){let b=null,bd=max;for(const s of st.s){if(s.hp<=0)continue;const d=Math.hypot(s.x-x,s.y-y);if(d<bd){bd=d;b=s;}}return b;}
// Zielwahl des Grundangriffs (CP 1, P9): ein geschlossenes Schild, das zum Helden zeigt, zählt doppelt so weit.
//   So zieht ein naher Schildschleimi den Angriff nicht vom freien Gegner ab; steht nur er in Reichweite, trifft der Held ihn.
function kpZielH(st,p,max){let b=null,bw=Infinity;for(const s of st.s){if(s.hp<=0)continue;const d=Math.hypot(s.x-p.x,s.y-p.y);if(d>=max)continue;
  const w=kpSchildZu(s)&&kpVorn(s,p)?d*2:d;if(w<bw){bw=w;b=s;}}return b;}
// Spott (CP 1): der Grundtreffer der Schildträgerin bindet einen Gegner höchstens KP_SPOTT Frames. Folgetreffer verlängern nicht.
//   Danach ist der Gegner KP_SPOTT_FREI Frames frei, für alle Helden zusammen. Bosse und Glieder wenden sich nicht zu.
function kpSpott(st,j,s,ev){if(s.hp<=0||s.boss||s.typ==='b'||s.typ==='g'||s.spT>0||s.spFrei>0)return;
  s.spJ=j;s.spT=KP_SPOTT;ev.push(['spott',j,Math.round(s.x),Math.round(s.y)]);}
function kpSpottEnde(s){s.spJ=undefined;s.spT=0;s.spFrei=KP_SPOTT_FREI;}
// Laternenkind (CP 1): jeder dritte Grundtreffer heilt den verletzten Verbündeten mit dem geringsten Lebensanteil im Umkreis,
//   sonst sich selbst ein wenig. Heilung bringt kein Gold.
function kpHeilGrund(st,j,p,Hl,ev){let b=null,bq=1;
  for(const i in st.w){if(i===j)continue;const q=st.w[i];if(!q.held||q.tot>0||Math.hypot(q.x-p.x,q.y-p.y)>=Hl.r)continue;const a=q.lp/kpLpMax(q);if(a<bq){bq=a;b=i;}}
  const an=b!=null?b:p.lp<kpLpMax(p)?j:null;if(an==null)return;const q=st.w[an],w=an===j?Hl.selbst:Hl.wert;
  q.lp=Math.min(kpLpMax(q),q.lp+w);ev.push(['heil',j,an,w]);}
// Richtungsschild (CP 1): dreht sich langsam zum nächsten Helden in KP_SCHILD_SICHT, sonst zum Kristall.
//   In der zweiten Hälfte des Ausholens, im offenen Fenster und eingefroren steht die Richtung fest.
function kpSchildDrehen(st,s,f,dt,lebt){if(s.offen>0){s.offen-=dt;return;}if(kpSwingQ(s)>=0.5||f<=0)return;
  let tx=KP_W/2,ty=KP_H/2,bd=KP_SCHILD_SICHT;for(const j in st.w){const p=st.w[j];if(!lebt(p))continue;const d=Math.hypot(p.x-s.x,p.y-s.y);if(d<bd){bd=d;tx=p.x;ty=p.y;}}
  let a=Math.atan2(ty-s.y,tx-s.x)-s.blick;a=Math.atan2(Math.sin(a),Math.cos(a));const m=KP_SCHILD_DREH*dt;
  s.blick+=Math.max(-m,Math.min(m,a));s.blick=Math.atan2(Math.sin(s.blick),Math.cos(s.blick));}
function kpBereitF(st,j,f){const p=st.w[j];return !!(st.held&&p&&p.held&&st.phase==='spiel'&&p.tot<=0&&p.rang[f]>0&&p.cd[f]<=0&&st.k>0);}
function kpFaehigkeit(st,j,f,ev,z){
  if(!kpBereitF(st,j,f))return false;
  const p=st.w[j],H=KP_HELDEN[p.held],F=H.f[f],r=p.rang[f];ev=ev||[];
  const ziel=kpNaechster(st,p.x,p.y,KP_ZIEL);
  const rich=ziel?[ziel.x-p.x,ziel.y-p.y]:z?[z[0]-p.x,z[1]-p.y]:[KP_W/2-p.x,KP_H/2-p.y];
  const rl=Math.hypot(rich[0],rich[1])||1,ux=rich[0]/rl,uy=rich[1]/rl;
  const imKreis=(x,y,rad)=>st.s.filter(s=>s.hp>0&&Math.hypot(s.x-x,s.y-y)<rad);
  switch(F.id){
    case 'funkenwurf':{const c=ziel||p;imKreis(c.x,c.y,F.r).forEach(s=>kpTreffer(st,j,s,kpFaehSchaden(st,p,kpWert(F.sch,r)),ev));
      ev.push(['fx',j,F.id,c.x,c.y,F.r]);break;}
    case 'gluehen':p.glueh=kpWert(F.dauer,r);ev.push(['fx',j,F.id,p.x,p.y,20]);break;
    case 'funkenregen':imKreis(p.x,p.y,F.r).forEach(s=>kpTreffer(st,j,s,kpFaehSchaden(st,p,kpWert(F.sch,r)),ev));ev.push(['fx',j,F.id,p.x,p.y,F.r]);break;
    case 'frostlanze':{const ex=p.x+ux*F.lang,ey=p.y+uy*F.lang;
      st.s.forEach(s=>{if(s.hp<=0)return;const t=Math.max(0,Math.min(F.lang,(s.x-p.x)*ux+(s.y-p.y)*uy));
        if(Math.hypot(s.x-p.x-ux*t,s.y-p.y-uy*t)<F.breit){s.eis=Math.max(s.eis||0,s.typ==='b'?F.eis/3:F.eis);kpTreffer(st,j,s,kpFaehSchaden(st,p,kpWert(F.sch,r)),ev);}});
      ev.push(['fx',j,F.id,ex,ey,p.x,p.y]);break;}
    case 'eisfeld':{const c=ziel||p;st.zonen.push(['eis',c.x,c.y,F.r,kpWert(F.dauer,r)]);ev.push(['fx',j,F.id,c.x,c.y,F.r]);break;}
    case 'grossfrost':st.s.forEach(s=>{s.eis=Math.max(s.eis||0,s.typ==='b'?kpWert(F.eis,r)/3:kpWert(F.eis,r));});ev.push(['fx',j,F.id,p.x,p.y,0]);break;
    case 'kettenblitz':{let c=ziel&&Math.hypot(ziel.x-p.x,ziel.y-p.y)<F.r*2?ziel:null;const pfad=[[Math.round(p.x),Math.round(p.y)]],getroffen=new Set();
      for(let i=0;c&&i<kpWert(F.spr,r);i++){getroffen.add(c);pfad.push([Math.round(c.x),Math.round(c.y)]);kpTreffer(st,j,c,kpFaehSchaden(st,p,kpWert(F.sch,r)),ev);
        let nb=null,nd=F.r;for(const s of st.s){if(s.hp<=0||getroffen.has(s))continue;const d=Math.hypot(s.x-c.x,s.y-c.y);if(d<nd){nd=d;nb=s;}}c=nb;}
      if(pfad.length<2)return false;ev.push(['fx',j,F.id,pfad]);
      if(st.auf&&st.auf.art==='kette'&&getroffen.size>=KP_AUFGABE[st.auf.id].ziel)kpAufgabeGeschafft(st,ev);break;}
    case 'sprung':{const zl=z?Math.hypot(z[0]-p.x,z[1]-p.y):0,d=z?Math.min(F.weit,zl):F.weit,sx=z?(z[0]-p.x)/(zl||1):ux,sy=z?(z[1]-p.y)/(zl||1):uy;
      const ax=p.x,ay=p.y;   // landet auf dem weitesten freien Punkt der Linie (nicht im Felsen, nicht im Kristall: über ihn hinweg geht)
      for(let t=d;t>=0;t-=4){const nx=Math.max(KP_WR,Math.min(KP_W-KP_WR,ax+sx*t)),ny=Math.max(KP_WR,Math.min(KP_H-KP_WR,ay+sy*t));if(kpFrei(st,nx,ny)&&Math.hypot(nx-KP_W/2,ny-KP_H/2)>=KP_KR_FEST){p.x=nx;p.y=ny;break;}}
      kpAusKristall(p);
      ev.push(['fx',j,F.id,p.x,p.y,ax,ay]);break;}
    case 'gewitter':p.gew=F.dauer;p.gewT=0;ev.push(['fx',j,F.id,p.x,p.y,0]);break;
    case 'schildstoss':imKreis(p.x,p.y,F.r).forEach(s=>{kpTreffer(st,j,s,kpFaehSchaden(st,p,kpWert(F.sch,r)),ev);if(s.hp>0&&s.typ!=='b')kpZurueck(st,s,F.weit,p);});
      ev.push(['fx',j,F.id,p.x,p.y,F.r]);break;
    case 'kristallschild':st.buff.kschild=Math.max(st.buff.kschild||0,kpWert(F.dauer,r));ev.push(['fx',j,F.id,KP_W/2,KP_H/2,40]);break;
    case 'bollwerk':st.zonen.push(['halt',p.x,p.y,F.r,kpWert(F.dauer,r)]);ev.push(['fx',j,F.id,p.x,p.y,F.r]);break;
    case 'licht':for(const i in st.w){const q=st.w[i];if(q.held&&q.tot<=0&&Math.hypot(q.x-p.x,q.y-p.y)<F.r)q.lp=Math.min(kpLpMax(q),q.lp+kpWert(F.heil,r));}
      ev.push(['fx',j,F.id,p.x,p.y,F.r]);break;
    case 'goldglanz':st.buff.gold=F.dauer;st.buff.goldMehr=kpWert(F.mehr,r);ev.push(['fx',j,F.id,p.x,p.y,30]);break;
    case 'leuchtturm':st.buff.leucht=F.dauer;st.buff.leuchtMehr=kpWert(F.mehr,r);ev.push(['fx',j,F.id,p.x,p.y,60]);break;
  }
  p.cd[f]=kpAbkl(p,f);ev.push(['faeh',j,f]);
  return true;
}
// ── Ein Schritt. ein[j] = {z:[x,y]} (Laufziel von Finger/Maus) oder {r:[dx,dy]} (Richtung der Tastatur). dt in Schritten (1 = 1/60 s).
function kpSchritt(st,ein,dt,rnd){
  rnd=rnd||Math.random;if(st.L)kpRandPruefen(st);
  return st.held?kpSchrittHeld(st,ein,dt,rnd):kpSchrittAlt(st,ein,dt,rnd);
}
// Wächter-Regeln von v16.18 (nur ohne Level, Prüfstand `_tests/koop_test.js`)
function kpSchrittAlt(st,ein,dt,rnd){
  const ev=[];st.n++;
  for(const j in st.w){const p=st.w[j],e=ein[j];
    if(e&&e.z){const dx=e.z[0]-p.x,dy=e.z[1]-p.y,d=Math.hypot(dx,dy),s=Math.min(d,KP_V*dt);
      if(d>1){p.x+=dx/d*s;p.y+=dy/d*s;}
      const R=kpR(st);p.x=Math.max(R[0]+KP_WR,Math.min(R[2]-KP_WR,p.x));p.y=Math.max(R[1]+KP_WR,Math.min(R[3]-KP_WR,p.y));}}
  const N=kpWellenZahl(st.L);
  if(st.k<=0||st.welle>N)return ev;
  if(st.pause>0){st.pause-=dt;if(st.pause<=0)ev.push(['welle',st.welle]);return ev;}
  st.spawn-=dt;
  if(st.rest>0&&st.spawn<=0&&st.s.length<KP_MAXGEGNER){st.s.push(kpGegner(st,rnd));st.rest--;
    st.spawn=Math.max(10,(62-9*Math.min(st.welle,5))/(0.5+0.25*st.nSp));}
  const bleiben=[];
  for(const s of st.s){
    if(s.typ==null){s.typ='s';s.frost=s.frost||0;}   // von außen gesetzte Gegner (Prüfstand)
    const v=s.v*dt;
    if(kpKriechen(st,s,v)){st.k-=KP_TYPEN[s.typ].schaden;ev.push(['kristall',s.x,s.y,KP_TYPEN[s.typ].schaden]);continue;}
    bleiben.push(s);}
  st.s=bleiben;
  for(const j in st.w){const p=st.w[j];if(p.cool>0){p.cool-=dt;continue;}
    let best=null,bd=KP_REICH;
    for(const s of st.s){const d=Math.hypot(s.x-p.x,s.y-p.y);if(d<bd){bd=d;best=s;}}
    if(best){p.zaps++;best.hp-=1;p.cool=KP_COOL;ev.push(['zap',j,best.x,best.y]);
      if(best.hp<=0){p.pkt++;st.s.splice(st.s.indexOf(best),1);ev.push(['weg',j,best.x,best.y,best.typ]);}}}
  if(st.k<=0){st.k=0;ev.push(['verloren']);return ev;}
  if(st.rest<=0&&!st.s.length){
    if(st.welle>=N){st.welle++;ev.push(['gewonnen']);}
    else{st.welle++;st.rest=kpWelleRest(st,st.welle);st.pause=KP_PAUSE;ev.push(['geschafft',st.welle-1]);}}
  return ev;
}
// ── Hiebe (Z67, Swingtimer): Ist ein Held nah, füllt sich der Ring des Gegners (s.sw von 0 bis Takt). Am Ende trifft
//    der Hieb jeden Helden in Reichweite, der nicht gerade geschont ist, und stößt ihn zurück. Eis und Halt stoppen den Ring,
//    Frost bremst ihn. Berührung kostet nur noch wenig (KP_KONTAKT), damit das Ausholen die Gefahr ist, die man liest.
const kpHiebDaten=s=>KP_HIEB[s.typ==='b'?'b':s.typ==='g'?'g':s.k]||KP_HIEB.s1;
const kpHiebTyp=s=>KP_HTYPEN[s.typ==='b'?'b':s.typ==='g'?'g':s.k]||KP_HTYPEN.s1;
const kpHiebWeite=s=>KP_WR+kpHiebTyp(s).r+kpHiebDaten(s).r;
// Füllstand 0…1 (Host aus s.sw, Gast aus der Netzstufe s.swq)
const kpSwingQ=s=>s.swq!=null?s.swq:s.sw>0?Math.min(1,s.sw/(kpHiebDaten(s).t*KP_HIEB_T)):0;
function kpHieb(st,s,T,f,dt,ev,lebt){
  const H=kpHiebDaten(s),weite=KP_WR+T.r+H.r,takt=H.t*KP_HIEB_T;let nah=false;
  for(const j in st.w){const p=st.w[j];if(!lebt(p))continue;const d=Math.hypot(p.x-s.x,p.y-s.y);
    if(d<KP_WR+T.r&&!(p.unv>0))p.lp-=(s.dps||T.dps)*KP_KONTAKT/60*dt*(f>0?1:0.5);
    if(d<weite+24)nah=true;}
  if(!nah){s.sw=Math.max(0,(s.sw||0)-2*dt);return;}
  if(s.offen>0)return;
  s.sw=(s.sw||0)+dt*f;if(s.sw<takt)return;
  s.sw=0;if(T.front)s.offen=KP_SCHILD_OFFEN;const k=H.k*KP_HIEB_K*Math.pow(s.hw||1,KP_HIEB_WACHS)*(st.L.hiebF||1);   // hiebF: Level-Faktor (I-4: Lernkarte, Boss milder)
  for(const j in st.w){const p=st.w[j];if(!lebt(p)||p.unv>0)continue;const dx=p.x-s.x,dy=p.y-s.y,d=Math.hypot(dx,dy);if(d>=weite)continue;
    p.lp-=k;p.unv=KP_UNV;const l=d||1;kpBeweg(st,p,dx/l*KP_RUECK,dy/l*KP_RUECK,KP_WR);kpAusKristall(p);ev.push(['hieb',j,Math.round(s.x),Math.round(s.y),Math.round(k)]);}
}
// Ausweicher (Z67): kommt ein Held in seine Angriffsweite, springt er zurück (nicht durch Felsen, nicht aus dem Feld),
//   danach Abklingzeit, in der man ihn fängt. Flächen (Frost, Kettenblitz, Funkenwurf) treffen ihn wie jeden.
function kpWeichen(st,s,ev,lebt){
  if(s.wcd>0)return;
  for(const j in st.w){const p=st.w[j];if(!lebt(p))continue;const dx=s.x-p.x,dy=s.y-p.y,d=Math.hypot(dx,dy);if(d>=kpReichH(p)+4)continue;
    const l=d||1,kx=KP_W/2,ky=KP_H/2;let ux=dx/l,uy=dy/l;
    if(Math.hypot(s.x+ux*KP_WEICH_WEIT-kx,s.y+uy*KP_WEICH_WEIT-ky)<Math.hypot(s.x-kx,s.y-ky)){   // nicht zum Kristall hin: quer, weg vom Kristall
      const qx=-uy,qy=ux,seite=(qx*(s.x-kx)+qy*(s.y-ky))>=0?1:-1;ux=qx*seite;uy=qy*seite;}
    const R=kpR(st),[nx,ny]=kpFreiPunkt(st,Math.max(R[0]+12,Math.min(R[2]-12,s.x+ux*KP_WEICH_WEIT)),Math.max(R[1]+12,Math.min(R[3]-12,s.y+uy*KP_WEICH_WEIT)));
    ev.push(['weicht',Math.round(s.x),Math.round(s.y),Math.round(nx),Math.round(ny)]);s.x=nx;s.y=ny;s.wcd=KP_WEICH_CD;s.sw=0;return;}
}
function kpSchrittHeld(st,ein,dt,rnd){
  const ev=[],L=st.L;st.n++;
  const lebt=p=>p.held&&p.tot<=0;
  // Helden laufen (auch in Pausen): Richtung (Tastatur) oder Laufziel (Finger/Maus), Felsen bremsen
  for(const j in st.w){const p=st.w[j],e=ein[j];
    if(p.x!=null)kpAusKristall(p);   // Kristall als Hindernis: wer (aus welchem Grund auch immer) im Kristall steht, kommt an den Rand
    if(p.tot>0){p.tot-=dt;if(p.tot<=0){p.tot=0;p.lp=kpLpMax(p);kpRueckkehr(st,p);ev.push(['zurueck',j]);}continue;}
    if(!p.held||!e)continue;
    const tm=kpTempo(st,p)*dt;
    if(e.r){const l=Math.hypot(e.r[0],e.r[1]);if(l>0.01)kpBewegH(st,p,e.r[0]/l*tm,e.r[1]/l*tm);}
    else if(e.z){const [zx,zy]=kpZielAussen(p,e.z[0],e.z[1]),dx=zx-p.x,dy=zy-p.y,d=Math.hypot(dx,dy),s=Math.min(d,tm);if(d>1)kpBewegH(st,p,dx/d*s,dy/d*s,[zx,zy]);}}
  const N=kpWellenZahl(L);
  if(st.k<=0||st.welle>N)return ev;
  // Heldenwahl vor der ersten Welle: wartet, bis alle gewählt haben (höchstens 20 s, dann der erste freie)
  if(st.phase==='held'){
    st.wahlBis-=dt;
    const offen=Object.keys(st.w).filter(j=>!st.w[j].held);
    if(!offen.length||st.wahlBis<=0){offen.forEach(j=>kpHeldSetzen(st,j,st.frei[0]));st.phase='spiel';kpAufgabeStart(st);ev.push(['helden']);}
    return ev;
  }
  // Abklingzeiten laufen immer (auch in der Pause)
  for(const j in st.w){const p=st.w[j];for(let f=0;f<3;f++)if(p.cd[f]>0)p.cd[f]=Math.max(0,p.cd[f]-dt);if(p.acool>0)p.acool-=dt;if(p.unv>0)p.unv-=dt;if(p.glueh>0)p.glueh-=dt;}
  for(const k in st.buff)if(typeof st.buff[k]==='number'&&!/Mehr$/.test(k)&&st.buff[k]>0)st.buff[k]=Math.max(0,st.buff[k]-dt);
  // Heilquelle wirkt immer (auch in der Pause)
  const qw=kpAufwWert(st,'quelle');
  if(qw)for(const j in st.w){const p=st.w[j];if(lebt(p)&&kpNahK(p,KP_AUFW.quelle.r))p.lp=Math.min(kpLpMax(p),p.lp+qw/60*dt);}
  if(st.pause>0){
    // Bereit-Gate: haben alle Kinder „bereit“ getippt, geht es nach 2 s weiter
    const ids=Object.keys(st.w);if(ids.length&&ids.every(j=>st.bereit[j]))st.pause=Math.min(st.pause,120);
    st.pause-=dt;if(st.pause<=0){st.bereit={};ev.push(['welle',st.welle]);
      kpWelleStart(st,st.welle);st.kVor=st.k;         // Tore, die in der Pause aufgingen, zählen schon · kVor: Kristall zu Wellenbeginn
      const d=!L.wild&&L.wellen[st.welle-1];
      if(d&&d.boss){kpBossNeu(st,d.boss,d.hpW).forEach(b=>st.s.push(b));st.boss=1;ev.push(['boss',d.boss.name||'Boss']);}}
    return ev;}
  // Nachschub in Trupps, Tor für Tor reihum (jedes Tor gleich viele)
  st.spawn-=dt;const cap=L.maxGegner||KP_MAXGEGNER;
  if(st.rest>0&&st.spawn<=0&&st.s.length<cap){
    let n=1,tor=-1;const dz=!L.wild&&L.wellen[st.welle-1];
    if(dz&&dz.zange){n=kpZangeTrupps(st,rnd);if(!n)st.rest=0;}   // Zange (Probespiel): jedes Tor schickt seinen Trupp im selben Schritt
    else{if(!L.wild){tor=kpTorNaechstes(st);if(tor<0){st.rest=0;n=0;}else{n=Math.min(st.torRest[tor],1+Math.floor(rnd()*(L.trupp||1)));st.torRest[tor]-=n;}}
      for(let i=0;i<n;i++)st.s.push(kpGegner(st,rnd,tor,i));}
    st.rest-=n;
    // Belagerung: die Welle verteilt sich über L.spawnDauer Sekunden, unabhängig von der Spielerzahl
    st.spawn=L.spawnDauer?L.spawnDauer*60/Math.max(1,st.restStart||1)*Math.max(1,n):
      L.wild||!L.takt?Math.max(10,(62-9*Math.min(st.welle,5))/(0.5+0.25*st.nSp)):L.takt*1.5/(1+0.25*st.nSp)*Math.max(1,n);
  }
  // Zonen (Eisfeld, Bollwerk) altern
  // Spucker-Kleckse landen: wer noch im Kreis steht, verliert Leben (nicht in der Schonzeit)
  for(const z of st.zonen)if(z[0]==='spuck'&&z[4]-dt<=0)for(const j in st.w){const p=st.w[j];
    if(lebt(p)&&!(p.unv>0)&&Math.hypot(p.x-z[1],p.y-z[2])<z[3]+KP_WR){const k=z[5]||10;p.lp-=k;p.unv=KP_UNV;ev.push(['hieb',j,z[1],z[2],k]);}}
  st.zonen=st.zonen.filter(z=>(z[4]-=dt)>0);
  st.neu=st.neu||[];             // Kinder von Teilern/Bossen (auch aus Fähigkeiten zwischen zwei Schritten)
  const kaR=kpAufwWert(st,'kaelte','r'),kaW=kpAufwWert(st,'kaelte');
  // Gegner: Läufer ziehen zum Kristall, Jäger zum nächsten Helden in Reichweite (Z43). Berührung kostet Helden Leben;
  // im Kristall kosten sie Kristall-Leben (nicht im Kristallschild).
  const bleiben=[];
  for(const s of st.s){
    if(s.hp<=0)continue;
    let f=1;if(s.eis>0){s.eis-=dt;f=0;}else if(s.frost>0){s.frost-=dt;f=0.6;}
    for(const z of st.zonen)if(Math.hypot(s.x-z[1],s.y-z[2])<z[3]){if(z[0]==='halt'&&s.typ!=='b')f=0;else if(z[0]==='eis')f=Math.min(f,0.4);}
    if(kaW&&Math.hypot(s.x-KP_W/2,s.y-KP_H/2)<kaR)f*=1-kaW;
    const T=KP_HTYPEN[s.k]||KP_HTYPEN.s1;
    if(s.wcd>0)s.wcd-=dt;
    if(T.weich&&f>0)kpWeichen(st,s,ev,lebt);
    if(T.heilR&&f>0&&(s.hcd=(s.hcd==null?T.heilTakt*0.5:s.hcd)-dt*f)<=0){s.hcd=T.heilTakt;let n=0;   // Heiler: Nachbarn (und sich selbst) heilen, nicht Bosse
      for(const o of st.s)if(o.hp>0&&o.hp<o.max&&o.typ!=='b'&&o.typ!=='g'&&(o===s||o.typ!=='y')&&Math.hypot(o.x-s.x,o.y-s.y)<T.heilR){o.hp=Math.min(o.max,o.hp+o.max*T.heilQ);n++;}
      if(n)ev.push(['gheil',Math.round(s.x),Math.round(s.y),T.heilR]);}
    if(s.spFrei>0)s.spFrei-=dt;
    if(s.spT>0){const q=st.w[s.spJ];s.spT-=dt;if(s.spT<=0||!q||!lebt(q)||Math.hypot(q.x-s.x,q.y-s.y)>KP_SPOTT_WEIT)kpSpottEnde(s);}
    let jz=null;
    if(T.jagd&&!st.ohneJagd){let bd=KP_JAGD;for(const j in st.w){const p=st.w[j];if(!lebt(p))continue;const d=Math.hypot(p.x-s.x,p.y-s.y);if(d<bd){bd=d;jz=j;}}}
    if(s.spT>0)jz=s.spJ;
    s.ziel=jz;
    // Spucker (Zero 21.12.: „sollen auch die Spieler abschießen und sich schlau bewegen“): Steht ein Held in T.ziel, nimmt er
    // ihn, sonst den Kristall, sobald er fern vor ihm steht. Kommt ein Held näher als T.kite, weicht er aus (weg vom Helden, nicht
    // in den Kristall hinein). Alle T.schuss Schritte spuckt er: in den Kristall sofort 1 Leben; auf einen Helden als Klecks, der
    // nach KP_SPUCK_FLUG Schritten dort landet, wo der Held beim Spucken stand (Warnkreis als Zone; wer weiterläuft, weicht aus).
    const dK=Math.hypot(s.x-KP_W/2,s.y-KP_H/2);let hz=null;
    if(T.fern&&!jz){let bd=T.ziel;for(const j in st.w){const p=st.w[j];if(!lebt(p))continue;const d=Math.hypot(p.x-s.x,p.y-s.y);if(d<bd){bd=d;hz=p;}}}
    const steht=!!(T.fern&&!jz&&(dK<=T.fern||hz));
    if(steht){
      if(hz&&f>0&&Math.hypot(hz.x-s.x,hz.y-s.y)<T.kite){const l=Math.hypot(s.x-hz.x,s.y-hz.y)||1;let mx=(s.x-hz.x)/l,my=(s.y-hz.y)/l;
        const rx=(s.x-KP_W/2)/(dK||1),ry=(s.y-KP_H/2)/(dK||1),q=mx*rx+my*ry;if(dK<T.fern&&q<0){mx-=q*rx;my-=q*ry;}   // nicht zum Kristall hin
        kpBeweg(st,s,mx*s.v*f*dt,my*s.v*f*dt,0);}
      if(f>0&&(s.fcd=(s.fcd==null?T.schuss*0.5:s.fcd)-dt*f)<=0){s.fcd=T.schuss;
        if(hz){st.zonen.push(['spuck',Math.round(hz.x),Math.round(hz.y),KP_SPUCK_R,KP_SPUCK_FLUG,Math.round(T.spuck*Math.pow(s.hw||1,KP_HIEB_WACHS))]);
          ev.push(['spuck',Math.round(s.x),Math.round(s.y),Math.round(hz.x),Math.round(hz.y)]);}
        else{const ex=KP_W/2+(s.x-KP_W/2)/(dK||1)*KP_KR,ey=KP_H/2+(s.y-KP_H/2)/(dK||1)*KP_KR;
          ev.push(['spuck',Math.round(s.x),Math.round(s.y),Math.round(ex),Math.round(ey)]);
          if(!(st.buff.kschild>0)){st.k-=1;if(st.auf&&st.auf.art==='ganz')st.auf.weg=1;ev.push(['kristall',ex,ey,1]);}else ev.push(['schild',ex,ey]);}}}
    else if(jz){const p=st.w[jz];if(Math.hypot(p.x-s.x,p.y-s.y)>KP_WR+T.r-1){const offen=st.offen||kpSicht(st,s.x,s.y,p.x,p.y);kpZiehen(st,s,p.x,p.y,offen?null:kpHeldFluss(st,jz),s.v*f*dt,offen);}}
    else if(kpKriechen(st,s,s.v*f*dt)){
      if(s.typ==='f'&&st.auf&&st.auf.art==='flitzer')st.auf.weg=1;
      const sch=s.klein?KP_TEILBOSS_K:T.k;     // Teilbosse (Spaltermutter, Schattenschleim) kosten weniger als der ganze Boss
      if(!(st.buff.kschild>0)){st.k-=sch;if(st.auf&&st.auf.art==='ganz')st.auf.weg=1;ev.push(['kristall',s.x,s.y,sch]);}else ev.push(['schild',s.x,s.y]);
      continue;}
    if(T.front)kpSchildDrehen(st,s,f,dt,lebt);
    kpHieb(st,s,s.typ==='b'||s.typ==='g'?kpHiebTyp(s):T,f,dt,ev,lebt);
    if(s.wurf){s.wurfT-=dt;if(s.wurfT<=0){s.wurfT=s.wurf;
      for(let i=0;i<2;i++){const c=kpGegnerTyp(st,s.wurfTyp||'s1',s.x+(i?6:-6),s.y,s.tor,L.tempo+0.1,(L.wellen&&L.wellen[st.welle-1]&&L.wellen[st.welle-1].hpW)||1);st.neu.push(c);}ev.push(['wurf',s.x,s.y]);}}
    bleiben.push(s);}
  st.s=bleiben;
  // Gold für Anwesenheit: alle 3 s für jeden Helden 1 (auch gefallene, Z43 gleich verteilt)
  if((st.goldT+=dt)>=180){st.goldT-=180;for(const j in st.w)if(st.w[j].held)st.w[j].gold+=1;}
  // Helden: Trank, Fallen (Auszeit fest 20 s, Z43), Grundangriff, Gewitter
  for(const j in st.w){const p=st.w[j];if(!lebt(p))continue;
    if(p.lp<kpLpMax(p)*0.3&&p.trank>0){p.trank--;p.lp=Math.min(kpLpMax(p),p.lp+KP_TRANK_HEIL);ev.push(['trank',j]);
      if(!p.trank){const i=p.items.indexOf('trank');if(i>=0)p.items.splice(i,1);}}
    if(p.lp<=0){
      if((kpHat(p,'laterne2')||kpHat(p,'phoenix')||(st.L.markt&&kpHat(p,'donner')))&&p.schutzW!==st.welle){p.schutzW=st.welle;p.lp=kpLpMax(p)*0.5;ev.push(['schutz',j,p.x,p.y]);}
      else{p.lp=0;p.tot=KP_AUSZEIT;st.auszeiten++;if(st.auf&&st.auf.art==='keinFall')st.auf.weg=1;ev.push(['faellt',j,p.x,p.y]);continue;}}
    // Phönixschutz (Stufe 4.3): einmal je Welle, schon unter 35 % Leben: 70 % Leben, kurz unverwundbar, Gegner ringsum weg
    if(kpHat(p,'phoenix')&&p.lp<kpLpMax(p)*KP_PHOENIX_Q&&p.schutzW!==st.welle){p.schutzW=st.welle;p.lp=kpLpMax(p)*KP_PHOENIX_LP;p.unv=Math.max(p.unv||0,60);
      for(const s of st.s)if(s.hp>0&&s.typ!=='b'&&!s.boss&&Math.hypot(s.x-p.x,s.y-p.y)<KP_PHOENIX_R)kpZurueck(st,s,40,p);ev.push(['schutz',j,p.x,p.y]);}
    if(p.gew>0){p.gew-=dt;if((p.gewT-=dt)<=0){const F=KP_HELDEN.kette.f[2];p.gewT=F.takt;
      const leb=st.s.filter(s=>s.hp>0);if(leb.length){const s=leb[Math.floor(rnd()*leb.length)];kpTreffer(st,j,s,kpFaehSchaden(st,p,kpWert(F.sch,p.rang[2])),ev);ev.push(['blitz',j,s.x,s.y]);}}}
    if(p.acool>0)continue;
    const H=KP_HELDEN[p.held],Ga=H.a,ziel=kpZielH(st,p,kpReichH(p));
    if(!ziel)continue;
    p.angr++;let d=kpSchadenH(st,p);if((kpHat(p,'ring')||kpHat(p,'donner')||kpHat(p,'phoenix'))&&p.angr%4===0)d*=2;   // Donnerklinge trägt Ring und Klinge in sich
    kpTreffer(st,j,ziel,d,ev,1);
    if(Ga.lang||kpHat(p,'amulett')||kpHat(p,'phoenix'))ziel.frost=Math.max(ziel.frost||0,Ga.lang||60);
    // zap mit Nummer n (CP 1): 0 = Hauptziel, 1, 2 … = Neben- und Sprungziele in Trefferfolge
    ev.push(['zap',j,Math.round(ziel.x),Math.round(ziel.y),0]);
    if(Ga.spott)kpSpott(st,j,ziel,ev);
    const hit=new Set([ziel]);
    // Funkenschmied: Nebentreffer an den nächsten Gegnern um das Hauptziel
    if(Ga.flaeche){const F=Ga.flaeche,dz=s=>Math.hypot(s.x-ziel.x,s.y-ziel.y),fr=F.r*kpStaerkeF(p,'weite');   // Reichweite weitet auch die Fläche
      st.s.filter(s=>s.hp>0&&!hit.has(s)&&dz(s)<fr).sort((a,b)=>dz(a)-dz(b)).slice(0,F.n).forEach(s=>{hit.add(s);kpTreffer(st,j,s,d*F.f,ev,1);ev.push(['zap',j,Math.round(s.x),Math.round(s.y),hit.size-1]);});}
    // Sprünge: Kettenkapitän eigene Folge (Sturmklinge macht sie stärker), andere Helden mit Sturmklinge ein Sprung mit halber Kraft
    const kl=kpHat(p,'klinge')||kpHat(p,'donner'),spr=Ga.sprung?Ga.sprung.map(f=>kl?f+0.2:f):kl?[0.5]:[];let von=ziel;
    for(const f of spr){let nb=null,nd=60;for(const s of st.s){if(s.hp<=0||hit.has(s))continue;const dd=Math.hypot(s.x-von.x,s.y-von.y);if(dd<nd){nd=dd;nb=s;}}
      if(!nb)break;hit.add(nb);kpTreffer(st,j,nb,d*f,ev,1);ev.push(['zap',j,Math.round(nb.x),Math.round(nb.y),hit.size-1]);von=nb;}
    if(Ga.heil&&(p.heilN=(p.heilN|0)+1)%Ga.heil.jede===0)kpHeilGrund(st,j,p,Ga.heil,ev);
    p.acool=Ga.cd/(p.glueh>0?2:1);
  }
  // Kristallblitz (Aufwertung): trifft im Takt den nächsten Gegner im Wirkkreis; Schaden wächst mit den Wellen
  const bw=kpAufwWert(st,'blitz');
  if(bw&&(st.kbT-=dt)<=0){st.kbT=KP_AUFW.blitz.takt;const s=kpNaechster(st,KP_W/2,KP_H/2,KP_AUFW.blitz.r);
    if(s){const d=!L.wild&&L.wellen[st.welle-1];kpTreffer(st,null,s,bw*((d&&d.hpW)||1),ev);ev.push(['kblitz',s.x,s.y]);}}
  st.s=st.s.filter(s=>s.hp>0).concat(st.neu);st.neu=[];
  st.boss=st.s.some(s=>s.boss)?1:0;
  if(st.k<=0){st.k=0;ev.push(['verloren']);return ev;}
  if(st.rest<=0&&!st.s.length){
    if(st.welle>=N){st.welle++;kpAufgabeEnde(st,ev);ev.push(['gewonnen']);}
    else{const d=!L.wild&&L.wellen[st.welle-1];
      st.kVerlust=Math.max(0,(st.kVor==null?st.k:st.kVor)-st.k);
      if(L.torWahl&&KP_TOR_ZOLL)for(const j in st.w)if(st.w[j].held)st.w[j].gold+=KP_TOR_ZOLL*Math.max(0,kpTorZaehlt(st)-st.torMin)*st.welle;   // Torzoll (Versuch)
      kpToreWuerfeln(st,kpTorZahl(st,st.welle+1));kpZangeLage(st,st.welle+1);   // neue Lage: steht die ganze Pause über fest (Ankündigung)
      st.welle++;kpWelleStart(st,st.welle);st.pause=L.lauf?(d&&d.boss?KP_UEBERGANG_BOSS:KP_UEBERGANG):(d&&d.pause)||L.pause||KP_PAUSE;st.bereit={};
      ev.push(['geschafft',st.welle-1]);
      if(L.haendler&&(st.welle===L.haendler.ab+1||st.welle===L.haendler.bis+1))ev.push(['haendler',st.welle===L.haendler.ab+1?1:0]);}   // Probespiel: Händler kommt oder geht
  }
  return ev;
}
// ── Bot-Verstand (rein, auch für die Simulation)
// Laufziel: die offenen Tore verteilen sich reihum auf die Helden; der Bot steht in Reichweite vor seinem Gegner,
// kristallseitig. Wer gejagt wird, kämpft zuerst gegen seine Jäger. Ohne Tore (Wilde Wache): Sektoren um den Kristall.
// Probespiel: Händler und Rückkehr. plan (nur Prüfstand, ohne Angabe die Regel des Spiels):
//   ohneHaendler = nie hingehen · ausflug = in der Pause vor der Rückkehr-Welle zum Händler · draussen = in der Rückkehr-Welle beim Händler bleiben
//   zange: 'teilen' | 'zusammen' (ohne Angabe teilen). Regel: hin, wenn der Kauf geht und es ruhig ist (Pause oder kein Gegner nah am Kristall),
//   in der Rückkehr-Welle nicht hin; wer dort steht, kämpft wieder um den Kristall.
function kpBotHaendler(st,j,plan){const H=kpHaendler(st),p=st.w[j];if(!H||!p||!p.held||p.tot>0)return null;plan=plan||{};
  const d=st.L.wellen[st.welle-1]||{},kampf=st.pause<=0;
  if(d.rueck){if(kampf)return plan.draussen?[H.x,H.y]:null;if(plan.ausflug)return [H.x,H.y];}
  if(plan.ohneHaendler||kpHat(p,H.ware)||kpHat(p,H.rezept.wird)||p.gold<H.preis||d.rueck)return null;
  if(kampf&&st.s.some(s=>s.hp>0&&Math.hypot(s.x-KP_W/2,s.y-KP_H/2)<100))return null;
  return [H.x,H.y];}
// Stufe 4.3: Ein Bot geht zum Markt, wenn ein Rezept nur noch ein Teil braucht und das Gold reicht; nicht, wenn Gegner am Kristall sind
function kpBotMarktWahl(st,j){const p=st.w[j];return KP_REZEPT_LISTE.find(id=>{const A=kpRezeptAngebot(st,j,id);return A&&p.gold>=A.preis;})||null;}
// die nächste Sache der Kaufliste, wenn ein Platz frei ist und das Gold reicht (mit Markt kauft der Bot sie beim Händler)
function kpBotSache(st,j){const p=st.w[j],id=KP_BOT_KAUF_MARKT.find(id=>!kpHatW(p,id)&&p.items.length<KP_PLAETZE);return id&&p.gold>=KP_ITEMS[id].preis?id:null;}
function kpBotMarkt(st,j,plan){const M=kpMarkt(st),p=st.w[j];if(!M||!p||!p.held||p.tot>0||(plan&&plan.ohneHaendler)||!(kpBotMarktWahl(st,j)||kpBotSache(st,j)))return null;
  if(st.pause<=0&&st.s.some(s=>s.hp>0&&Math.hypot(s.x-KP_W/2,s.y-KP_H/2)<100))return null;
  return [M.x,M.y];}
function kpBotZiel(st,j,klug,plan){
  const ids=Object.keys(st.w),n=Math.max(1,ids.length),k=Math.max(0,ids.indexOf(j)),mx=KP_W/2,my=KP_H/2,p=st.w[j];
  if(st.L&&st.L.haendler){const hz=kpBotHaendler(st,j,plan);if(hz)return hz;}
  if(st.L&&st.L.markt){const mz=kpBotMarkt(st,j,plan);if(mz)return mz;}
  // Zero 16.12.: die Torlage ist verborgen, auch für Bots. Sie teilen sich das Feld in Sektoren um den Kristall und
  // sehen nur Gegner, die schon da sind (s.tor wird nicht gelesen).
  const dk=s=>Math.hypot(s.x-mx,s.y-my);
  const leb=st.s.filter(s=>s.hp>0);
  if(!leb.length){                                   // Wartepunkt: im eigenen Sektor nah am Kristall
    const a=(k+0.5)/n*Math.PI*2;return kpFreiPunkt(st,mx+Math.cos(a)*60,my+Math.sin(a)*60);}
  if(klug&&st.held&&p&&p.held&&p.tot<=0){let bed=null,bq=KP_BOT_WEICH;
    for(const s of leb){const q=kpSwingQ(s);if(q<=bq)continue;if(Math.hypot(p.x-s.x,p.y-s.y)<kpHiebWeite(s)+6){bed=s;bq=q;}}
    if(bed){const w=kpHiebWeite(bed)+12,dx=p.x-bed.x,dy=p.y-bed.y,d=Math.hypot(dx,dy)||1;
      const R=kpR(st);return kpFreiPunkt(st,Math.max(R[0]+KP_WR,Math.min(R[2]-KP_WR,bed.x+dx/d*w)),Math.max(R[1]+KP_WR,Math.min(R[3]-KP_WR,bed.y+dy/d*w)));}}
  let pool=leb;
  if(klug){
    const jagt=leb.filter(s=>s.ziel===j);
    const mein=leb.filter(s=>{if(dk(s)<70)return true;const a=(Math.atan2(s.y-my,s.x-mx)+Math.PI*2)%(Math.PI*2);return Math.floor(a/(Math.PI*2)*n)===k;});
    if(jagt.length)pool=jagt;else if(mein.length)pool=mein;
    // Spott nutzen (CP 1): die Schildträgerin holt Gegner, die einen anderen Helden jagen
    if(!jagt.length&&p&&p.held==='schild'){const hilf=leb.filter(s=>s.ziel&&s.ziel!==j&&!s.boss&&!(s.spFrei>0)&&!(s.spT>0));if(hilf.length)pool=hilf;}
  }
  // Zange (Probespiel): teilen = jeder nimmt die Gegner, denen er näher ist als jeder andere Held;
  //   zusammen (nur Prüfstand) = alle folgen dem ersten Helden und nehmen die Gegner, die ihm am nächsten sind
  const dz=!st.L.wild&&st.L.wellen&&st.L.wellen[st.welle-1],zg=!!(dz&&dz.zange&&st.pause<=0&&p&&p.held&&p.tot<=0);
  if(zg){if(plan&&plan.zange==='zusammen'){const f=st.w[ids[0]],df=s=>Math.hypot(s.x-f.x,s.y-f.y);pool=[leb.slice().sort((a,b)=>df(a)-df(b))[0]];}   // nur die Zielwahl, Stellweg wie sonst
    else{const and=ids.filter(i=>i!==j&&st.w[i].held&&st.w[i].tot<=0).map(i=>st.w[i]);
      const mein=leb.filter(s=>and.every(q=>Math.hypot(q.x-s.x,q.y-s.y)>Math.hypot(p.x-s.x,p.y-s.y)));if(mein.length)pool=mein;}}
  const s=pool.slice().sort((a,b)=>dk(a)-dk(b))[klug||zg?0:Math.min(pool.length-1,1)];
  if(!st.held||!p||!p.held)return [s.x,s.y];
  // Held: nicht in den Gegner hinein, sondern auf Angriffsweite zwischen Gegner und Kristall (klug); sonst direkt hin
  if(!klug)return [s.x,s.y];
  if(p.lp<kpLpMax(p)*0.35&&!p.trank){const a=Math.atan2(p.y-my,p.x-mx);return kpFreiPunkt(st,mx+Math.cos(a)*(KP_TREFF+KP_WR+6),my+Math.sin(a)*(KP_TREFF+KP_WR+6));}
  // Schild umlaufen (CP 1): bei geschlossenem Schild an die nähere Seite, quer zur Blickrichtung
  if(kpSchildZu(s)){const r=kpReichH(p)*0.75,c=[1,-1].map(sg=>[s.x+Math.cos(s.blick+sg*Math.PI/2)*r,s.y+Math.sin(s.blick+sg*Math.PI/2)*r])
    .sort((a,b)=>Math.hypot(a[0]-p.x,a[1]-p.y)-Math.hypot(b[0]-p.x,b[1]-p.y))[0];
    const R=kpR(st);return kpFreiPunkt(st,Math.max(R[0]+KP_WR,Math.min(R[2]-KP_WR,c[0])),Math.max(R[1]+KP_WR,Math.min(R[3]-KP_WR,c[1])));}
  const r=kpReichH(p)*0.75,dx=mx-s.x,dy=my-s.y,d=Math.hypot(dx,dy)||1,t=Math.min(r,d),zx=s.x+dx/d*t,zy=s.y+dy/d*t;
  return Math.hypot(zx-mx,zy-my)<KP_KR_FEST?kpRandBeiGegner(p,s,r):[zx,zy];
}
// Kristall als Hindernis (Zero 17.12.): fiele der Stand des Bots in den Kristall, steht er am Rand im selben Abstand r zum Gegner
// (Schnitt der Kreise um Kristall und Gegner, der dem Bot nähere Punkt). Liegt der ganze Rand in r: der dem Bot nächste Randpunkt;
// liegt kein Randpunkt in r: der Randpunkt auf der Seite des Gegners.
function kpRandBeiGegner(p,s,r){const mx=KP_W/2,my=KP_H/2,R=KP_KR_FEST+0.5,ex=s.x-mx,ey=s.y-my,d=Math.hypot(ex,ey)||1e-6,ux=ex/d,uy=ey/d;
  if(r>=d+R){const px=p.x-mx,py=p.y-my,l=Math.hypot(px,py)||1;return [mx+px/l*R,my+py/l*R];}
  if(d<=R-r||d>=R+r)return [mx+ux*R,my+uy*R];
  const a=(R*R-r*r+d*d)/(2*d),h=Math.sqrt(Math.max(0,R*R-a*a)),c=[1,-1].map(sg=>[mx+ux*a-uy*h*sg,my+uy*a+ux*h*sg]);
  return Math.hypot(c[0][0]-p.x,c[0][1]-p.y)<=Math.hypot(c[1][0]-p.x,c[1][1]-p.y)?c[0]:c[1];
}
// Heldenwahl: ergänzt das Team (erst die Helden, die noch keiner hat, in fester Reihenfolge)
function kpBotHeld(st,j){const da=Object.keys(st.w).filter(i=>i!==j).map(i=>st.w[i].held);
  const vor=['schmied','eis','kette','schild','laterne'].filter(h=>st.frei.includes(h));return vor.find(h=>!da.includes(h))||vor[0];}
const KP_BOT_KAUF=['trank','glut','sanduhr','mantel','ring','klinge','fernrohr'];
// Stufe 4.4 (Zero: Bots zum Händler): mit Markt erst Ring und Laterne, damit der Händler das dritte Teil verbinden kann
const KP_BOT_KAUF_MARKT=['trank','glut','ring','laterne2','sanduhr','mantel','fernrohr'];
const kpHatW=(p,id)=>kpHat(p,id)||(typeof KP_REZEPT_LISTE!=='undefined'&&KP_REZEPT_LISTE.some(r=>kpHat(p,r)&&KP_REZEPTE[r].aus.includes(id)));   // trägt die Wirkung (auch im Rezept)
const KP_BOT_AUFW=['quelle','kaelte','blitz','haut','leben'];   // Z67: Heldenleben zuletzt (vorn kostete es die Kristall-Abwehr: B-hart 2 × Omega 35 → 2 %)   // wohin ein Bot einzahlt, wenn seine Plätze voll sind
// Tor-Politik (Z37): 'min' bleibt bei der Mindestzahl; 'meister' öffnet ein Tor mehr, wenn die letzte Welle den Kristall
// nicht traf, der schwächste Held die Stufe KP_MEISTER_STUFE + 2 je Zusatz-Tor hat und der Kristall mindestens 60 % hält.
// Im Team entscheidet nur der Erste, damit nicht alle zugleich öffnen.
const KP_MEISTER_STUFE=4,KP_MEISTER_VERLUST=0;   // Verlust: so viel Kristall darf die letzte Welle gekostet haben (16.12., verdeckte Tore)
// Kaufpolitik des Meisters: die billigste offene Aufwertung (Haut, Kälte, Quelle, Kraft … abwechselnd statt eine nach der anderen)
// Z67: der Meister lässt Heldenleben aus (schützt Helden, nicht den Kristall)
function kpBilligsteAufw(st){let b=null,bp=1e9;KP_AUFW_LISTE.forEach(a=>{if(a==='leben')return;const n=st.aufw[a]|0;if(n>=kpAufwMax(a))return;const pr=kpAufwPreis(a,n,st.nSp)-(st.kasse[a]|0);if(pr<bp){bp=pr;b=a;}});return b;}
// Stärken (Stufe 4.1): die billigste nächste Stufe der eigenen Figur (bei gleichem Preis Kraft, Leben, Tempo, Reichweite)
const KP_BOT_STAERKE=['kraft','leben','tempo','weite'];
function kpBilligsteStaerke(p){let b=null,bp=1e9;KP_BOT_STAERKE.forEach(id=>{const pr=kpStaerkePreis(p,id);if(pr!=null&&pr<bp){bp=pr;b=id;}});return b;}
function kpBotTor(st,j,stil,cap){   // cap: höchstens so viele Tore (Z47: Meister bis 4)
  if(stil!=='meister'||!(st.pause>0)||!kpTorOffen(st,j)||st.tore.length>=Math.min(KP_TOR_MAX,cap||KP_TOR_MAX)||Object.keys(st.w)[0]!==j||st.welle<2||st.torWelle===st.welle)return -1;   // höchstens ein Tor je Pause
  const extra=st.tore.length-st.torMin,stufe=Math.min(...Object.values(st.w).filter(p=>p.held).map(p=>p.stufe));
  if(st.kVerlust>KP_MEISTER_VERLUST||stufe<KP_MEISTER_STUFE+2*extra||st.k<st.kMax*0.6)return -1;
  // Zero 16.12.: die Lage würfelt sich, der Bot wählt nur „ein Tor mehr“ (Rückgabe: irgendein freier Platz, kpTorOeffnen würfelt)
  const frei=kpTorPool(st).find(t=>!st.tore.includes(t));return frei==null?-1:frei;}
// Aktionen eines Bots in einem Entscheidungsschritt: Punkt lernen, kaufen, einzahlen, Tor, bereit, Fähigkeiten.
// Rückgabe Liste [art,wert]. stil: 'min' (Standard) oder 'meister'.
function kpBotAktionen(st,j,klug,stil,cap,plan){
  const p=st.w[j],out=[];if(!st.held||!p||!p.held)return out;
  // Lernen: Fähigkeit 1 → groß → 2
  if(p.fp>0)for(const f of [0,2,1])if(kpLernbar(st,j,f)){out.push(['l',f]);break;}
  // Händler (Probespiel): kaufen, sobald der Bot dort steht und es geht (derselbe Kauf-Wunsch wie ein Kind: {t:'kk',g:ware})
  if(st.L.haendler&&!(plan&&plan.ohneHaendler)&&kpHaendlerKann(st,j))out.push(['k',st.L.haendler.ware]);
  if(st.L.markt&&!(plan&&plan.ohneHaendler)&&kpMarktNah(st,p)){const r=kpBotMarktWahl(st,j);if(r)out.push(['m',r]);else{const id=kpBotSache(st,j);if(id)out.push(['k',id]);}}
  const tor=kpBotTor(st,j,stil,cap);if(tor>=0)out.push(['t',tor]);
  // Kaufen: im Laden der Pause; in Leveln mit Kauf im Lauf (Stufe 4.2) am Kristall, auch mitten in der Welle
  if(st.L.lauf?kpAmKristall(st,p):kpLadenOffen(st)){
    const id=(st.L.markt?KP_BOT_KAUF_MARKT:KP_BOT_KAUF).find(id=>!kpHatW(p,id)&&p.items.length<KP_PLAETZE);
    const au=st.auf&&st.auf.art==='kasse'&&!st.auf.ok?st.auf:null;
    if(au&&!au.von[j]&&au.wohin&&kpAufwOffen(st)&&(st.aufw[au.wohin]|0)<kpAufwMax(au.wohin)&&p.gold>=1)out.push(['a',au.wohin]);   // Teamaufgabe II-2: der Bot zahlt mit ein, wenn ein Mitspieler angefangen hat
    else if(id&&!st.L.markt&&p.gold>=KP_ITEMS[id].preis)out.push(['k',id]);   // mit Markt spart der Bot für die Sache und geht zum Händler
    else if(!id&&(st.L.lauf||kpAufwOffen(st))){const a=stil==='meister'?kpBilligsteAufw(st):KP_BOT_AUFW.find(a=>(st.aufw[a]|0)<kpAufwMax(a));
      // Sind die Plätze voll: zwei eigene Stärken je Stufe am Kristall, dann wieder die Kasse. Für eine Stärke spart der Bot, bis es reicht.
      const sid=kpBilligsteStaerke(p),eigen=(p.sk||[]).reduce((x,y)=>x+y,0),kristall=Object.values(st.aufw).reduce((x,y)=>x+y,0);
      if(sid&&(!a||eigen<=2*kristall)){if(p.gold>=kpStaerkePreis(p,sid))out.push(['s',sid]);}
      else if(a&&p.gold>=1)out.push(['a',a]);}}
  if(kpLadenOffen(st)){
    if(!st.bereit[j]&&!out.some(o=>o[0]==='k'||o[0]==='a'||o[0]==='s'))out.push(['b',1]);
    return out;}
  if(p.tot>0||st.pause>0)return out;
  const nah=rad=>st.s.filter(s=>s.hp>0&&Math.hypot(s.x-p.x,s.y-p.y)<rad).length;
  const boss=st.s.some(s=>s.boss&&s.hp>0&&Math.hypot(s.x-p.x,s.y-p.y)<KP_ZIEL);
  const nahK=st.s.some(s=>s.hp>0&&Math.hypot(s.x-KP_W/2,s.y-KP_H/2)<70);
  const H=p.held,soll=[
    // Fähigkeit 1
    {schmied:nah(90)>=(klug?3:1),eis:nah(KP_ZIEL)>=(klug?2:1),kette:nah(120)>=(klug?3:1),schild:nah(50)>=(klug?2:1),
     laterne:Object.values(st.w).some(q=>q.held&&q.tot<=0&&q.lp<kpLpMax(q)*0.7&&Math.hypot(q.x-p.x,q.y-p.y)<80)}[H],
    // Fähigkeit 2
    {schmied:nah(60)>=2,eis:nah(KP_ZIEL)>=(klug?4:1),kette:nah(KP_ZIEL)===0&&st.s.length>0&&p.lp>kpLpMax(p)*0.5,schild:nahK||boss,laterne:st.s.length>=(klug?6:1)}[H],
    // groß
    {schmied:boss||nah(90)>=(klug?7:3),eis:boss||st.s.length>=(klug?14:5),kette:boss||st.s.length>=(klug?10:4),schild:boss||nah(70)>=(klug?6:2),laterne:boss||st.s.length>=(klug?12:4)}[H]];
  [2,0,1].forEach(f=>{if(soll[f]&&kpBereitF(st,j,f))out.push(['f',f]);});
  return out;
}
function kpBotAnwenden(st,j,akt,ev,z){
  akt.forEach(([a,w])=>{if(a==='l')kpLernen(st,j,w);else if(a==='k')kpKauf(st,j,w,ev);else if(a==='b')kpBereit(st,j);
    else if(a==='a')kpEinzahlen(st,j,w,ev);else if(a==='s')kpStaerkeKauf(st,j,w,ev);else if(a==='m')kpRezeptKauf(st,j,w,ev);else if(a==='t')kpTorOeffnen(st,j,w,ev);else if(a==='f')kpFaehigkeit(st,j,w,ev,z);});
}

// Netz-Kürzel: Gegnerart als Zahl
const KP_ART=['s1','s2','s3','f','p','t','h','g','b','j','a'];
// CP 1 (Fassungsschnitt v16.69): normale Gegner packen über eine eigene Artliste ohne Boss und Glied (die reisen genau in sb,
//   über KP_ART). Mit 10 Arten: Höchstwert 64,9 Mio < 93^4 = 74,8 Mio (Test: _tests/koop_cp1_test.js P11).
// Stufe 4.4: Spucker x als elfte Art. Höchstwert ((351·512+511)·33+32)·6+5)·2+1 = 71.368.703 < 93^4 = 74.805.201 (Codex, Zweitprüfung)
// Stufe 5 (Zero 21.12.: Heiler und wachsende Karte): zwölfte Art y und Lage auf 2 px (Vorschlag Codex). Der Kristall bleibt bei
// (240,160), die Welt wächst bis [-180,660] × [-120,440] (KP_RAND); mit 16 px Rand: x -196…676, y -136…456.
// (295·436+435)·36+35 = 4.646.015 → ·6+5 → ·2+1 = 55.752.191 < 93^4 = 74.805.201
const KP_ART_N=['s1','s2','s3','f','p','t','h','j','a','r','x','y'],KP_ART_PACK=KP_ART_N,KP_PACK_X=436,KP_PACK_Y=296,KP_PACK_DX=196,KP_PACK_DY=136;
const kpArt=s=>s.typ==='b'?'b':s.typ==='g'?'g':s.k||('s'+Math.min(3,s.max||1));
// Gegner verdichtet (Antigravity T2, 16.12.): Der Zustand reist ungesichert über den schnellen Kanal; über ~1200 B zerlegt
// SCTP ihn, und ein verlorenes Stück kostet den ganzen Schnappschuss. Je normalem Gegner 4 Zeichen aus einem JSON-sicheren
// Alphabet (93 Zeichen, ohne " und \): Lage auf 1 px (−16 … 495 × −16 … 335), Art × Eis/Frost, Leben in 6 Stufen, Bit „Balken“
// (Leben über 4 wie bisher). Bosse und Glieder reisen genau (wenige, großer Balken).
const KP_Z93=(()=>{let s='';for(let c=32;c<127;c++)if(c!==34&&c!==92)s+=String.fromCharCode(c);return s;})();
const kpGegnerBoss=s=>s.typ==='b'||s.typ==='g';
function kpGegnerPacken(liste){let out='';
  for(const s of liste){if(kpGegnerBoss(s))continue;
    const x=Math.max(0,Math.min(KP_PACK_X-1,Math.round((s.x+KP_PACK_DX)/2))),y=Math.max(0,Math.min(KP_PACK_Y-1,Math.round((s.y+KP_PACK_DY)/2)));
    const a=Math.max(0,KP_ART_PACK.indexOf(kpArt(s))),z=s.eis>0?2:s.frost>0?1:0,na=KP_ART_PACK.length*3;
    const hq=s.hp<=0?0:Math.max(1,Math.min(5,Math.round(s.hp/(s.max||1)*5))),gross=s.max>4?1:0;
    let v=((((y*KP_PACK_X+x)*na+a*3+z)*6+hq)*2+gross);
    for(let i=0;i<4;i++){out+=KP_Z93[v%93];v=Math.floor(v/93);}}
  return out;}
// Ringe (Z67): nur ausholende normale Gegner, je 2 Zeichen: Platz in der Packfolge (Rest 93) und Hunderter × 10 + Stufe 1…9
function kpSwingPacken(liste){let out='',i=0;for(const s of liste){if(kpGegnerBoss(s))continue;const q=kpSwingQ(s);
  if(q>0&&i<279)out+=KP_Z93[i%93]+KP_Z93[Math.floor(i/93)*10+Math.max(1,Math.min(9,Math.round(q*9)))];i++;}return out;}
function kpSwingEntpacken(liste,t){for(let i=0;i+1<(t||'').length;i+=2){const c=KP_Z93.indexOf(t[i+1]),n=Math.floor(c/10)*93+KP_Z93.indexOf(t[i]);
  if(liste[n])liste[n].swq=(c%10)/9;}}
// Richtungsschild im Netz (CP 1): jeder Schildschleimi in jedem Schnappschuss (der schnelle Kanal verliert Pakete), 2 Zeichen:
//   Platz in der Packfolge (Rest 93) und Hunderter × 17 + Richtung in 16 Stufen (16 = offen)
function kpSchildPacken(liste){let out='',i=0;for(const s of liste){if(kpGegnerBoss(s))continue;
  if(s.blick!=null&&i<465){const r=s.offen>0?16:((Math.round(s.blick/(Math.PI/8))%16)+16)%16;out+=KP_Z93[i%93]+KP_Z93[Math.floor(i/93)*17+r];}i++;}return out;}
function kpSchildEntpacken(liste,t){for(let i=0;i+1<(t||'').length;i+=2){const c=KP_Z93.indexOf(t[i+1]),n=Math.floor(c/17)*93+KP_Z93.indexOf(t[i]),r=c%17,s=liste[n];
  if(s){s.offen=r===16?1:0;s.blick=r===16?0:r*Math.PI/8;}}}
// Spott im Netz (CP 1): gebundene Gegner, 2 Zeichen: Platz (Rest 93) und Hunderter × 9 + Heldenplatz (Reihenfolge der Helden im Paket)
function kpSpottPacken(ids,liste){let out='',i=0;for(const s of liste){if(kpGegnerBoss(s))continue;
  const h=s.spT>0?ids.indexOf(s.spJ):-1;if(h>=0&&h<9&&i<930)out+=KP_Z93[i%93]+KP_Z93[Math.floor(i/93)*9+h];i++;}return out;}
function kpSpottEntpacken(ids,liste,t){for(let i=0;i+1<(t||'').length;i+=2){const c=KP_Z93.indexOf(t[i+1]),n=Math.floor(c/9)*93+KP_Z93.indexOf(t[i]);
  if(liste[n])liste[n].spJ=ids[c%9];}}
function kpGegnerEntpacken(t){const out=[];
  for(let i=0;i+3<t.length;i+=4){let v=0;for(let k=3;k>=0;k--)v=v*93+KP_Z93.indexOf(t[i+k]);
    const na=KP_ART_PACK.length*3,gross=v%2;v=Math.floor(v/2);const hq=v%6;v=Math.floor(v/6);const az=v%na;v=Math.floor(v/na);
    const x=(v%KP_PACK_X)*2-KP_PACK_DX,y=Math.floor(v/KP_PACK_X)*2-KP_PACK_DY,k=KP_ART_PACK[Math.floor(az/3)]||'s1',z=az%3;
    out.push({x,y,hp:gross?hq:1,max:gross?5:1,k,typ:k[0]==='s'?'s':k,eis:z===2?1:0,frost:z===1?1:0,boss:false});}
  return out;}
// flüchtige Ereignisse: reisen mit dem schnellen Zustand (Kommentar vor der Zeile: die Sim schneidet vor gKoop ab)
const kpFlink=e=>e[0]==='zap'||e[0]==='hieb'||e[0]==='weicht'||e[0]==='heil'||e[0]==='spott'||e[0]==='spuck'||e[0]==='gheil';
const gKoop={
  title:'💎 Kristallwacht',
  level:KP_LEVEL,
  levelFrei(i,sterneVon){const L=KP_LEVEL[i];if(!L)return false;   // kampagneErgebnis fragt auch nach dem Level hinter dem letzten
    return !!(L.wild||L.belagerung||L.probe)||i===0||sterneVon(i-1)>=1;},   // Heldenprobe (CP 1, L.probe): immer offen     // Belagerung und Wilde Wache immer offen
  // Zero 16.12. („das man da auch allein sich durchschlagen kann und keine bots dabei hat“): Allein-Modus des Kerns
  // (soloAllein, solo.js v16.55: kein Bot im Roster). Jedes Level trägt allein (Vertrag alleinLevel); gestimmt für ein Kind
  // allein (KP_*_SOLO, Simulation Team „allein“). Wählt das Kind „mit Bot“, spielt der Kader-Bot wie bisher mit.
  alleinLevel(){return true;},
  kinder(){return orderIds();},
  allein(){return this.kinder().length===1;},
  st:null,lv:0,ein:{},mein:{z:null,r:null},tasten:new Set(),tastatur:false,ladenReiter:'held',raf:0,takt:0,lauf:false,over:false,lastPub:0,zaps:[],fx:[],wahlKey:'',knopfKey:'',standKey:'',
  ladenZu:false,nebel:null,
  init(){
    this.lv=Math.max(0,Math.min(KP_LEVEL.length-1,levelWahl()|0));
    const L=KP_LEVEL[this.lv];
    // Z29/Z32: im Solo nur freigeschaltete Helden (Sterne gerätelokal), im Mehrspieler alle (Z2)
    const frei=soloMode?KP_HELDEN_LISTE.filter(h=>kpHeldFrei(h,i=>kampagneSterne('koop',i))):KP_HELDEN_LISTE;
    this.st=kpNeu(this.kinder(),L,{frei});this.ein={};
    if(!isHost&&!L.wild)this.st.tore=[];                // Gast: die Torlage kommt vom Host (erster Zustand), vorher keine eigene zeigen
    this.mein={z:null,r:null};this.letzteR=null;if(this.stick)this.stick.reset();kpJp.ein('links');this.tasten.clear();this.ladenReiter='held';this.over=false;this.lauf=false;this.zaps=[];this.fx=[];
    this.wahlKey='';this.knopfKey='';this.standKey='';this.ladenZu=!L.torWahl;Saft.reset();
    // Stufe 4.2: Karten am Kristall, vor der ersten Welle offen (dort wählt das Team die Tore)
    this.leisteAuf=!!L.lauf;this.marktReiter='sachen';this.leisteReiter=L.torWahl?'tore':'staerken';this.leisteBau='';this.leisteKey='';this._kaufNah=false;this.bereitW=0;this.leisteT=0;this.leisteArm=null;this.leisteZeiger=null;
    this.tastatur=this.tastatur||!!(typeof matchMedia==='function'&&matchMedia('(pointer:fine)').matches);
    this.hinweis();
    if(this.raf)cancelAnimationFrame(this.raf);
    const loop=()=>{try{this.zeichne();}catch(e){if(!this.zFehler){this.zFehler=1;clog('koop zeichne:',e.message);}}this.raf=requestAnimationFrame(loop);};this.raf=requestAnimationFrame(loop);
    clearInterval(this.takt);this.stand();this.wahlZeigen();this.knoepfe();
    runCountdown(()=>{if(game!==gKoop||this.over)return;this.lauf=true;this.wahlZeigen();
      if(isHost){let t0=performance.now();this.takt=setInterval(()=>{const t=performance.now(),dt=Math.min(3,(t-t0)/16.67);t0=t;this.schritt(dt);},16);}});
  },
  // Hinweiszeile; Tasten nur, wenn eine Tastatur da ist (Z42: feiner Zeiger oder schon eine Taste gedrückt)
  hinweis(){const L=KP_LEVEL[this.lv],el=$('kp-hint');if(!el||!L)return;
    const rek=L.belagerung&&kampagneRekordLesen('welle_'+L.stufe,'koop');
    const lauf=this.tastatur?'WASD oder Pfeile: laufen. 1 2 3 oder Q E R: Fähigkeiten. Leertaste: bereit. B: Laden.':kpJp.an()?'Links lenkst du deinen Helden, rechts zündest du die Fähigkeiten.':'Tippe und halte, wohin dein Held läuft.';
    el.textContent=L.belagerung?(L.stufeDaten.name+', 24 Wellen.'+(rek?' Deine Bestmarke auf diesem Gerät: '+(rek>24?'alle 24 Wellen.':'Welle '+rek+' von 24.'):'')+' '+lauf):
      ((L.lehre||'Gegner kommen von überall.')+' '+lauf);},
  schritt(dt){
    if(!this.lauf||this.over)return;
    this.ein[myJid]=this.mein;
    this.kinder().forEach(j=>{if(!this.st.w[j])kpWaechterNeu(this.st,j);});
    const ev=kpSchritt(this.st,this.ein,dt);this.ereignisse(ev);
    const t=performance.now();
    // Z67: flinke Ereignisse aus Schritten ohne Versand puffern, sonst sieht der Gast die meisten Treffer nicht (höchstens 40)
    this.flink=(this.flink||[]).concat(ev.filter(kpFlink)).slice(-40);
    if(t-this.lastPub>45||ev.some(e=>!kpFlink(e))){this.senden(ev.filter(e=>!kpFlink(e)).concat(this.flink));this.flink=[];}
    if(ev.some(e=>e[0]==='gewonnen'||e[0]==='verloren'))this.ende(ev.some(e=>e[0]==='gewonnen'));
  },
  // Zustand an alle: Helden mit allem, was Knöpfe und Laden des Gastes brauchen (Gold, Punkte, Ränge, Abklingzeiten, Sachen)
  senden(ev){
    this.lastPub=performance.now();const st=this.st,w={};
    for(const j in st.w){const p=st.w[j];
      w[j]=[Math.round(p.x),Math.round(p.y),p.held?KP_HELDEN_LISTE.indexOf(p.held):-1,Math.ceil(p.lp),kpLpMax(p),p.stufe,Math.ceil(p.tot/60),p.pkt,
        Math.floor(p.xp),p.fp,Math.floor(p.gold),p.rang.join(''),p.cd.map(c=>Math.ceil(c/6)).join(','),p.items.map(id=>String.fromCharCode(97+KP_ITEM_PACK.indexOf(id))).join(''),p.trank,p.kraft,p.glueh>0?1:0,p.schutzW===st.welle?1:0,(p.sk||[]).join('')];}
    const b=st.buff;
    const fest=ev?ev.filter(e=>!kpFlink(e)):[],zaps=ev?ev.filter(kpFlink):[];
    // v16.44: Ereignisse zuverlässig (Treffer, Welle, gewonnen/verloren …), Zustand schnell. Beim Schluss
    // reist der Zustand zuverlässig VOR dem Ereignis: der Gast rechnet ende() mit dem letzten Stand.
    const schluss=fest.some(e=>e[0]==='gewonnen'||e[0]==='verloren');
    if(fest.length&&!schluss)rtSend({t:'ke',ev:fest});
    (schluss?rtSend:rtSendSchnell)({t:'ks',lv:this.lv,w,s:'',sn:kpGegnerPacken(st.s),rs:kpSchildPacken(st.s)||undefined,sp:kpSpottPacken(Object.keys(w),st.s)||undefined,sb:st.s.filter(kpGegnerBoss).map(s=>[Math.round(s.x),Math.round(s.y),Math.ceil(s.hp),s.max,KP_ART.indexOf(kpArt(s)),s.eis>0?2:s.frost>0?1:0,Math.round(kpSwingQ(s)*9)]),sw:kpSwingPacken(st.s)||undefined,
      k:st.k,km:st.kMax,welle:st.welle,p:Math.ceil(st.pause/60),ph:st.phase==='held'?1:0,ber:Object.keys(st.bereit),
      z:st.zonen.map(z=>[z[0],Math.round(z[1]),Math.round(z[2]),z[3]]),bf:[b.kschild>0?1:0,b.gold>0?1:0,b.leucht>0?1:0],
      to:st.tore,au:st.aufw,ka:st.kasse,af:st.auf?(st.auf.ok?2:1):0,ev:zaps.length?zaps:undefined,
      n:st.nSp,tn:st.torNeu||undefined});   // Stufe 4.2: Spielerzahl (Kassenpreis) und Tore aus dieser Welle; ältere Gäste lesen beides nicht
    if(schluss)rtSend({t:'ke',ev:fest});
  },
  // Ziel gerichteter Fähigkeiten (Sprung): hat der Daumen den Stick kurz vor dem Tippen losgelassen, gilt die
  // zuletzt gelaufene Richtung (v16.61, Entwurf Antigravity 5.2). Nur clientseitig, das Paket bleibt {t:'kf',f,z}.
  zielEin(){const m=this.mein;return m.z||m.r||!this.letzteR?m:{z:null,r:this.letzteR};},
  // Eigene Wünsche: Host rechnet sofort, Gäste schicken sie (Z13: jede Wahl gilt nur für die eigene Figur)
  tu(art,wert){
    const st=this.st;if(!st)return;
    if(isHost){const ev=[];let ok=false;
      if(art==='h')ok=kpHeld(st,myJid,wert);else if(art==='f')ok=kpFaehigkeit(st,myJid,wert,ev,kpZielAus(st.w[myJid],this.zielEin()));
      else if(art==='l')ok=kpLernen(st,myJid,wert);else if(art==='k')ok=kpKauf(st,myJid,wert,ev);
      else if(art==='x')ok=kpVerkauf(st,myJid,wert);else if(art==='b')ok=kpBereit(st,myJid);
      else if(art==='t')ok=kpTorOeffnen(st,myJid,wert,ev);else if(art==='a')ok=kpEinzahlen(st,myJid,wert,ev);
      else if(art==='s')ok=kpStaerkeKauf(st,myJid,wert,ev);
      else if(art==='m')ok=kpRezeptKauf(st,myJid,wert,ev);
      else if(art==='g')ok=kpGeben(st,myJid,wert[0],wert[1],ev);
      if(ok){this.ereignisse(ev);this.senden(ev);this.stand();this.wahlZeigen();this.knoepfe();}
      else if(art==='k'||art==='a'||art==='s'||art==='g'||art==='t'||art==='m')toast('Das geht gerade nicht.');
      return;}
    rtSend(art==='h'?{t:'kh',h:wert}:art==='f'?{t:'kf',f:wert,z:kpZielAus(st.w[myJid],this.zielEin())}:art==='l'?{t:'kl',f:wert}:
      art==='k'?{t:'kk',g:wert}:art==='x'?{t:'kx',i:wert}:art==='t'?{t:'kt',i:wert}:art==='a'?{t:'ka',a:wert}:art==='s'?{t:'kv',a:wert}:art==='m'?{t:'km',r:wert}:
      art==='g'?{t:'kg',an:wert[0],m:wert[1]}:{t:'kb'});
  },
  onRt(from,d){
    if(isHost){const st=this.st;if(!st)return;
      if(d.t==='ki'){const ok=v=>Array.isArray(v)&&v.length===2&&v.every(Number.isFinite);this.ein[from]={z:ok(d.z)?d.z:null,r:ok(d.r)?d.r:null};return;}
      const ev=[];let ok=false;
      if(d.t==='kh')ok=kpHeld(st,from,d.h);
      else if(d.t==='kf')ok=kpFaehigkeit(st,from,d.f|0,ev,d.z||kpZielAus(st.w[from],this.ein[from]));
      else if(d.t==='kl')ok=kpLernen(st,from,d.f|0);
      else if(d.t==='kk')ok=kpKauf(st,from,d.g,ev);
      else if(d.t==='kx')ok=kpVerkauf(st,from,d.i|0);
      else if(d.t==='kb')ok=kpBereit(st,from);
      else if(d.t==='kt')ok=kpTorOeffnen(st,from,d.i|0,ev);
      else if(d.t==='ka')ok=kpEinzahlen(st,from,String(d.a),ev);
      else if(d.t==='kv')ok=kpStaerkeKauf(st,from,String(d.a),ev);
      else if(d.t==='km')ok=kpRezeptKauf(st,from,String(d.r),ev);
      else if(d.t==='kg')ok=kpGeben(st,from,String(d.an),d.m,ev);     // Geber ist immer der Absender (from)
      if(ok){this.ereignisse(ev);this.senden(ev);this.stand();this.wahlZeigen();}
      return;}
    if(d.t==='ks'&&this.st){
      // Gast: das Level kommt vom Host (G2: weicht die eigene Levelnummer ab, gilt die des Hosts)
      if(d.lv!=null&&d.lv!==this.lv&&KP_LEVEL[d.lv]){clog('koop: Level vom Host übernommen',this.lv,'→',d.lv);
        this.lv=d.lv;levelNr=d.lv;const alt=this.st;this.st=kpNeu(Object.keys(alt.w),KP_LEVEL[d.lv]);}
      const st=this.st;
      for(const j in d.w){const q=st.w[j]||(st.w[j]=kpHeldNeu(st,0,0));const a=d.w[j];let h,r,cd,it,sk;
        [q.zx,q.zy,h,q.lp,q.lpm,q.stufe,q.totS,q.pkt,q.xp,q.fp,q.gold,r,cd,it,q.trank,q.kraft,q.glueh,q.schutz,sk]=a;q.sk=String(sk||'').split('').map(Number);
        q.held=h>=0?KP_HELDEN_LISTE[h]:null;q.rang=String(r).split('').map(Number);q.cd=String(cd).split(',').map(c=>(+c||0)*6);
        q.items=it?(String(it).includes(',')||String(it).length>KP_PLAETZE?String(it).split(','):String(it).split('').map(c=>KP_ITEM_PACK[c.charCodeAt(0)-97]).filter(Boolean)):[];q.tot=q.totS*60;if(q.x==null||!q.x){q.x=q.zx;q.y=q.zy;}}
      for(const j in st.w)if(!d.w[j])delete st.w[j];
      const genau=([x,y,hp,max,a,z,q])=>{const k=KP_ART[a]||'s1';return {x,y,hp,max,k,typ:k[0]==='s'?'s':k,eis:z===2?1:0,frost:z===1?1:0,boss:k==='b'||k==='g',swq:(q|0)/9};};   // Bosse, Glieder (und Hosts vor 16.12.: alles)
      // CP 1 (Fassungsschnitt v16.69): neue Packung in sn. Ein Host vor v16.69 schickt die alte Packung in s: nicht lesbar, dann nur Bosse.
      if(typeof d.sn==='string'){const nor=kpGegnerEntpacken(d.sn);kpSwingEntpacken(nor,d.sw);kpSchildEntpacken(nor,d.rs);kpSpottEntpacken(Object.keys(d.w||{}),nor,d.sp);st.s=nor.concat((d.sb||[]).map(genau));}
      else if(typeof d.s==='string')st.s=(d.sb||[]).map(genau);else st.s=(d.s||[]).map(genau);
      st.k=d.k;st.kMax=d.km;st.welle=d.welle;kpRandPruefen(st);if(d.to)st.tore=d.to;st.aufw=d.au||{};st.kasse=d.ka||{};st.pause=d.p*60;st.phase=d.ph?'held':'spiel';
      if(d.n>0)st.nSp=d.n|0;st.torNeu=d.tn|0;            // Stufe 4.2: der Gast rechnet Kassenpreis und Beute wie der Gastgeber
      st.bereit={};(d.ber||[]).forEach(j=>st.bereit[j]=1);
      const A=KP_AUFGABE[st.L.id];st.auf=d.af&&A?{id:st.L.id,art:A.art,ok:d.af===2?1:0,weg:0,n:0,von:{}}:null;   // Teamaufgabe: an (1) oder geschafft (2)
      st.zonen=(d.z||[]).map(z=>[z[0],z[1],z[2],z[3],1]);st.buff={kschild:d.bf[0],gold:d.bf[1],leucht:d.bf[2]};
      this.wahlZeigen();
      if(d.ev)this.keEreignisse(d.ev);                   // heute nur Zaps; ältere Hosts schickten alles hier
      if(!this.lauf)this.lauf=true;
      return;
    }
    if(d.t==='ke'&&this.st)this.keEreignisse(d.ev||[]);
  },
  keEreignisse(ev){                                      // Gast: Ereignisse anwenden, Ende erkennen
    this.ereignisse(ev);
    if(ev.some(e=>e[0]==='gewonnen'||e[0]==='verloren'))this.ende(ev.some(e=>e[0]==='gewonnen'));
  },
  eingabe(){if(!isHost&&this.lauf)rtSend({t:'ki',z:this.mein.z,r:this.mein.r});},
  // Daumen-Knopf: liegt ein Punkt bereit und ist die Fähigkeit lernbar, lernt der Knopf (＋); sonst zündet er sie
  taste(f){const st=this.st;if(!st||!this.lauf||this.over)return;
    if(kpLernbar(st,myJid,f)){Klang.punkt();this.tu('l',f);return;}
    if(kpBereitF(st,myJid,f)){Klang.tipp();this.tu('f',f);}
    else{const p=st.w[myJid];if(p&&p.rang[f]===0)toast(f===2?'Die große Fähigkeit lernst du ab Stufe 6.':'Noch nicht gelernt: Du brauchst einen Punkt. Deine Stufe steigt durch Erfahrung.');}
  },
  knoepfe(){
    const box=$('kp-faeh'),st=this.st;if(!box||!st)return;
    const p=st.w[myJid],an=!!(st.held&&this.lauf&&!this.over&&st.phase==='spiel'&&p&&p.held);
    if(!an){if(!box.hidden){box.hidden=true;this.knopfKey='';}return;}
    const H=KP_HELDEN[p.held];
    const key=(this.tastatur?'T':'')+p.held+'|'+p.rang.join('')+'|'+p.fp+'|'+p.stufe+'|'+p.cd.map(c=>Math.ceil(c/15)).join(',')+'|'+(p.tot>0);
    if(key===this.knopfKey)return;this.knopfKey=key;box.hidden=false;
    [0,1,2].forEach(f=>{const b=$('kp-f'+(f+1)),F=H.f[f],r=p.rang[f],lern=kpLernbar(st,myJid,f);
      const voll=Math.max(1,kpAbkl(p,f)),rest=p.cd[f]>0&&r>0?Math.min(1,p.cd[f]/voll):0;
      b.className='kpf'+(lern?' lern':'')+(r===0?' leer':'')+(rest>0||p.tot>0?' kuehl':'');
      b.style.setProperty('--cd',(p.tot>0?1:rest).toFixed(3));
      b.setAttribute('aria-label',F.name+(lern?' lernen':'')+', Rang '+r+' von 3');b.title=F.name+': '+F.txt;   // C2: Name am PC
      b.innerHTML='<span class="kpf-em">'+kpKw('faehigkeit',F.id,F.em)+'</span><span class="kpf-rang">'+'●'.repeat(r)+'○'.repeat(3-r)+'</span>'+
        (lern?'<span class="kpf-plus">＋</span>':rest>0?'<span class="kpf-zeit">'+Math.ceil(p.cd[f]/60)+'</span>':'')+
        (this.tastatur?'<span class="kpf-taste">'+(f+1)+'</span>':'')+
        (lern?'<span class="kpf-name">'+F.name+'</span>':'');});   // C2: beim Lernen steht der Name daneben
  },
  // Wahl-Ebene über dem Spielfeld (#kp-wahl): Heldenwahl vor der ersten Welle, Laden in der Pause
  wahlZeigen(){
    const el=$('kp-wahl'),st=this.st;if(!el||!st)return;
    const ich=st.w[myJid];let key='',html='',klasse='kpwahl';
    if(this.lauf&&!this.over&&st.phase==='held'&&ich&&!ich.held){
      const da=Object.values(st.w).map(p=>p.held).filter(Boolean),fehlt=st.frei.find(h=>!da.includes(h));
      key='h'+da.join()+st.frei.join();
      html='<div class="kpw-kopf">Wähle deinen Helden</div><div class="kpw-reihe">'+
        KP_HELDEN_LISTE.map(h=>{const H=KP_HELDEN[h],frei=st.frei.includes(h);
          return '<button type="button" class="kpw-karte kph'+(frei?'':' zu')+'" data-h="'+h+'"'+(frei?'':' aria-disabled="true"')+'><span class="kpw-em">'+(frei?kpKw('held',h,H.em):'🔒')+'</span><b>'+H.name+'</b><small>'+
            (frei?H.rolle+'<br>'+H.f.map(F=>kpKw('faehigkeit',F.id,F.em)).join(' '):H.frei.sterne+' ★ in Kapitel '+(H.frei.kap==='I'?'Ⅰ':'Ⅱ'))+'</small></button>';}).join('')+'</div>'+
        (da.length&&fehlt?'<div class="kpw-hinweis">Noch keiner nimmt '+kpKw('held',fehlt,KP_HELDEN[fehlt].em)+' '+KP_HELDEN[fehlt].name+'</div>':'');
    }else if(this.lauf&&!this.over&&st.phase==='held'){key='w';html='<div class="kpw-warte">Die anderen wählen noch …</div>';}
    else if(this.lauf&&!this.over&&ich&&ich.held&&!st.L.lauf&&kpLadenOffen(st)&&!this.ladenZu){
      const N=kpWellenZahl(st.L),voll=ich.items.length>=KP_PLAETZE,gold=Math.floor(ich.gold);
      const andere=Object.keys(st.w).filter(j=>j!==myJid&&st.w[j].held);
      // Reiter (Phase 3): Held (Gegenstände) · Kristall (Aufwertungen, gemeinsame Kasse) · Tore (Belagerung) · Geben (Mehrspieler)
      const reiter=[['held','🛒 Held']].concat(kpStaerkenOffen(st)?[['staerken','💪 Stärken']]:[],kpAufwOffen(st)?[['kristall','💎 Kristall']]:[],st.L.torWahl?[['tore','🚪 Tore']]:[],andere.length?[['geben','🤝 Geben']]:[]);
      if(!reiter.some(r=>r[0]===this.ladenReiter))this.ladenReiter='held';
      const R=this.ladenReiter;
      key='l'+R+'|'+gold+'|'+ich.items.join()+'|'+(ich.sk||[]).join('')+'|'+ich.fp+'|'+JSON.stringify(st.aufw)+JSON.stringify(st.kasse)+'|'+st.tore.join()+'|'+andere.map(j=>Math.floor(st.w[j].gold)).join();
      klasse='kpwahl laden';
      let inhalt='';
      if(R==='held')inhalt='<div class="kpl-gitter">'+KP_ITEM_LISTE.map(id=>{const I=KP_ITEMS[id],hat=ich.items.includes(id);
          const geht=!hat&&gold>=I.preis&&!voll;
          return '<button type="button" class="kpl-ware'+(geht?'':' aus')+'" data-k="'+id+'"'+(geht?'':' aria-disabled="true"')+'><span class="kpl-em">'+kpKw('laden',id,I.em)+'</span><span class="kpl-txt"><b>'+I.name+'</b><small>'+I.txt+'</small></span><span class="kpl-preis">'+(hat?'✓':I.preis)+'</span></button>';}).join('')+'</div>'+
        '<div class="kpl-meine"><span>Deine Sachen ('+ich.items.length+'/'+KP_PLAETZE+'):</span>'+(ich.items.length?ich.items.map((id,i)=>'<button type="button" class="kpl-mein" data-x="'+i+'" title="verkaufen für '+Math.floor(KP_ITEMS[id].preis/2)+'">'+kpKw('laden',id,KP_ITEMS[id].em)+'</button>').join(''):'<i>noch nichts</i>')+
        (ich.items.length?'<small>tippen = verkaufen (halber Preis)</small>':'')+'</div>';
      else if(R==='staerken')inhalt='<div class="kpw-unter">Nur für deine Figur. Jede Stufe kostet mehr.</div><div class="kpl-gitter kpl-vier">'+
        KP_STAERKEN_LISTE.map(id=>{const S=KP_STAERKEN[id],n=kpStaerke(ich,id),max=S.preis.length,preis=kpStaerkePreis(ich,id),fertig=preis==null,geht=!fertig&&gold>=preis;
          return '<button type="button" class="kpl-ware'+(geht?'':' aus')+'" data-s="'+id+'"'+(geht?'':' aria-disabled="true"')+'><span class="kpl-em">'+kpKw('staerke',id,S.em)+'</span><span class="kpl-txt"><b>'+S.name+': '+'●'.repeat(n)+'○'.repeat(max-n)+'</b><small>'+S.txt+'</small></span><span class="kpl-preis">'+(fertig?'✓':preis)+'</span></button>';}).join('')+'</div>';
      else if(R==='kristall')inhalt='<div class="kpw-unter">Alle zahlen in eine Kasse. Ein Tipp zahlt dein Gold ein, bis die Stufe bezahlt ist.</div><div class="kpl-gitter">'+
        KP_AUFW_LISTE.map(id=>{const A=KP_AUFW[id],n=st.aufw[id]|0,max=kpAufwMax(id),fertig=n>=max,preis=fertig?0:kpAufwPreis(id,n,st.nSp),drin=st.kasse[id]|0;
          const geht=!fertig&&gold>0;
          return '<button type="button" class="kpl-ware'+(geht?'':' aus')+'" data-a="'+id+'"'+(geht?'':' aria-disabled="true"')+'><span class="kpl-em">'+kpKw('aufw',id,A.em)+'</span><span class="kpl-txt"><b>'+A.name+': '+(A.wieder?'Stufe '+n:'●'.repeat(n)+'○'.repeat(max-n))+'</b><small>'+A.txt+'</small></span><span class="kpl-preis">'+(fertig?'✓':drin+' / '+preis)+'</span></button>';}).join('')+'</div>';
      else if(R==='tore'){const extra=Math.max(0,st.tore.length-st.torMin),geht=st.tore.length<KP_TOR_MAX;
        // Zero 16.12.: die Spieler wählen die Anzahl, die Lage würfelt sich jede Welle neu (Karte zeigt die Lage dieser Welle)
        // Zero 16.12.: wo die Tore liegen, sieht niemand; gewählt wird nur die Anzahl
        inhalt='<div class="kpw-unter">Jedes Tor bringt gleich viele Gegner. Jedes Tor über '+st.torMin+' gibt allen +'+Math.round(KP_TOR_BONUS*100)+' % Gold und Erfahrung. Woher sie kommen, weiß niemand.</div>'+
          '<div class="kpt-zahl" aria-label="offene Tore">'+'🚪'.repeat(st.tore.length)+'</div>'+
          '<button type="button" class="kpt-mehr'+(geht?'':' aus')+'" data-t="1"'+(geht?'':' aria-disabled="true"')+'>🚪 Ein Tor mehr</button>'+
          '<div class="kpw-unter">Offen: <b>'+st.tore.length+'</b> von '+KP_TOR_MAX+'. Beute +'+Math.round(KP_TOR_BONUS*100*extra)+' %</div>';}
      else if(R==='geben')inhalt='<div class="kpw-unter">Gold geben geht nur jetzt in der Pause</div><div class="kpg-liste">'+andere.map(j=>{const q=st.w[j],H=KP_HELDEN[q.held];
          return '<div class="kpg-zeile"><span class="cd" style="background:'+colorOf(j)+'"></span><b>'+kpKw('held',q.held,H.em)+' '+esc(nameOf(j))+'</b><span class="kpl-gold">🪙 '+Math.floor(q.gold)+'</span>'+
            [25,100].map(m=>'<button type="button" class="kpg-gib'+(gold>=m?'':' aus')+'" data-g="'+j+'" data-m="'+m+'"'+(gold>=m?'':' aria-disabled="true"')+'>+'+m+'</button>').join('')+'</div>';}).join('')+'</div>';
      html='<div class="kpw-kopf">🛒 Laden: <span class="kpl-gold">🪙 '+gold+'</span></div>'+
        '<div class="kpl-reiter">'+reiter.map(([id,t])=>'<button type="button" class="kpl-tab'+(id===R?' an':'')+'" data-r="'+id+'">'+t+'</button>').join('')+'</div>'+
        '<div class="kpw-unter">Welle '+Math.min(st.welle,N)+' kommt in <span class="kpl-zeit">'+Math.ceil(st.pause/60)+'</span> s</div>'+inhalt+
        '<button type="button" class="kpl-bereit">▶ Bereit'+(this.tastatur?' <small>(Leertaste)</small>':'')+'</button>';
    }
    if(key===this.wahlKey)return;this.wahlKey=key;
    if(key&&el.hidden&&this.stick)this.stick.reset();   // CP 0: geht die Wahl auf, ruht der Stick (Finger darunter lenkt nicht weiter)
    el.className=klasse;el.hidden=!key;el.innerHTML=html;
    el.querySelectorAll('button').forEach(b=>b.onclick=()=>{
      if(b.dataset.r){this.ladenReiter=b.dataset.r;Klang.tipp();this.wahlZeigen();return;}
      if(b.getAttribute('aria-disabled')==='true'){if(b.dataset.h)toast('🔒 Sammle Sterne in den Lernkarten, um diesen Helden freizuschalten.');return;}
      Klang.tipp();
      if(b.dataset.h)this.tu('h',b.dataset.h);
      else if(b.dataset.k)this.tu('k',b.dataset.k);
      else if(b.dataset.a)this.tu('a',b.dataset.a);
      else if(b.dataset.s)this.tu('s',b.dataset.s);
      else if(b.dataset.t!=null)this.tu('t',+b.dataset.t);
      else if(b.dataset.g)this.tu('g',[b.dataset.g,+b.dataset.m]);
      else if(b.dataset.x!=null)this.tu('x',+b.dataset.x);
      else if(b.classList.contains('kpl-bereit'))this.bereitTippen();});
  },
  bereitTippen(){this.ladenZu=true;this.tu('b');this.wahlZeigen();this.stand();},
  ereignisse(ev){
    let neu=false;const st=this.st,evT=performance.now();   // evT: ein Zeitstempel je Bündel (Sprungkette, Nebentreffer)
    ev.forEach(e=>{
      if(e[0]==='hieb'){(this.hiebe=this.hiebe||[]).push({j:e[1],t:performance.now()});const p=st&&st.w[e[1]];
        if(p&&p.x!=null)Saft.funken(p.x,p.y,'#fff2c0',8,1.6,14);if(e[1]===myJid)Klang.probe('hieb')||Klang.tipp();}
      if(e[0]==='weicht'||e[0]==='spuck'||e[0]==='gheil')this.fx.push({e,t:performance.now()});
      if(e[0]==='zap'){const n=Number.isFinite(e[4])?e[4]:this.zaps.filter(z=>z.j===e[1]&&z.t===evT).length,rueck=[...this.zaps].reverse(),v=n>0&&rueck.find(z=>z.j===e[1]&&z.n===n-1),h=n>0&&rueck.find(z=>z.j===e[1]&&z.n===0);this.zaps.push({j:e[1],x:e[2],y:e[3],t:evT,n,v:v||null,h:h||null});/* n vom Kampfteil (B2-Nachtrag 03:10), sonst Reihenfolge im Bündel */if(e[1]===myJid&&Math.random()<0.4)Klang.tipp();}
      if(e[0]==='weg'){const b=e[4]==='b';Saft.funken(e[2],e[3],b?'#ffd84a':'#3ddc97',b?30:8,b?3:1.6,16);neu=true;
        if(b){Klang.punkt();Saft.schuettel(6);}}
      if(e[0]==='kristall'){Klang.crash();if(soloMitBot())BotFig.reagiere('staunt',1200);Saft.schuettel(e[3]>1?8:4);Saft.funken(KP_W/2,KP_H/2,'#b493ff',14,2.2,22);neu=true;}
      if(e[0]==='geschafft'){
        // v16.67: Bestmarke schon bei jeder geschafften Welle buchen (vorher nur in ende(): ein verlassener oder
        // abgebrochener Lauf verlor seine Wellen). rekVor = Marke vor diesem Lauf, für „Neue Bestmarke!“ im Schlussbild.
        if(st&&st.L.belagerung){if(this.rekVor==null)this.rekVor=kampagneRekordLesen('welle_'+st.L.stufe,'koop');kampagneRekord('welle_'+st.L.stufe,e[1]+1);}
        clog('koop welle',e[1]+1,'von',st?kpWellenZahl(st.L):'?');
        Klang.punkt();if(soloMitBot())BotFig.reagiere('jubel',2000);toast('🌊 Welle '+e[1]+' geschafft!'+(st&&st.L.laden&&!st.L.lauf?' Der Laden ist offen.':''));this.ladenZu=false;neu=true;}
      if(e[0]==='boss'){Klang.countdown(true);Saft.schuettel(5);toast('👑 '+e[1]+' kommt!');}
      if(e[0]==='teilt')toast('💥 Er teilt sich!');
      if(e[0]==='tor'){neu=true;Klang.probe('tor_auf')||Klang.countdown(true);   // Ton Phase 4 (Medienwerkstatt)
        toast('🚪 '+(e[2]===myJid?'Du hast':esc(nameOf(e[2]))+' hat')+' ein Tor geöffnet. Mehr Gegner, mehr Beute!');}
      if(e[0]==='aufw'){neu=true;Klang.probe('aufwertung')||Klang.punkt();const A=KP_AUFW[e[1]];if(A)toast('💎 '+A.em+' '+A.name+(A.wieder?'':' Stufe '+e[2])+' für alle!');}
      if(e[0]==='staerke'){neu=true;if(e[1]===myJid)Klang.probe('aufwertung')||Klang.punkt();}
      if(e[0]==='gibt'){neu=true;if(e[2]===myJid){Klang.punkt();toast('🤝 '+esc(nameOf(e[1]))+' schenkt dir '+e[3]+' Gold');}else if(e[1]===myJid)toast('🤝 '+e[3]+' Gold verschenkt');}
      if(e[0]==='schutz'){Saft.funken(e[2],e[3],'#ffe7a0',12,2,18);if(e[1]===myJid)toast('🕯️ Die Schutzlaterne hat dich gerettet');}
      if(e[0]==='kblitz')this.fx.push({e,t:performance.now()});
      if(e[0]==='welle'){Klang.countdown(true);this.welleT=performance.now();
        {const d=st&&!st.L.wild&&st.L.wellen&&st.L.wellen[e[1]-1];if(d&&d.muster&&KP_MUSTER_NAME[d.muster])toast(KP_MUSTER_NAME[d.muster]);}   // Wellen-Muster ansagen
        if(st&&st.L.lauf){if(performance.now()-(this.leisteT||0)>3000)this.leisteAuf=false;if(this.leisteReiter==='tore')this.leisteReiter='staerken';}}   // Stufe 4.2: die Welle beginnt, die Karten gehen zu (außer das Kind tippt gerade)   // welleT: Zange leuchtet 2 s ab Wellenbeginn
      if(e[0]==='haendler'){neu=true;const H=st&&st.L.haendler;if(H)Saft.funken(H.x,H.y,'#ffd84a',e[1]?16:8,2,18);if(e[1])Klang.punkt();
        toast(e[1]?'Ein Händler ist da.':'Der Händler zieht weiter.');}
      if(e[0]==='kauf'){neu=true;const p=st&&st.w[e[1]];if(p&&p.x!=null)Saft.funken(p.x,p.y,'#ffd84a',18,2.4,22);(this.kaeufe=this.kaeufe||[]).push({j:e[1],t:performance.now()});
        const was=e[2]==='donner'?'die Donnerklinge':e[2]==='phoenix'?'den Phönixschutz':'den Donnerkern';
        if(e[1]===myJid){Klang.punkt();toast('Du hast '+was+'!');}else toast(esc(nameOf(e[1]))+' hat '+was+'.');}
      if(e[0]==='aufgabe'){neu=true;Klang.punkt();toast('✨ Teamaufgabe geschafft! Gewinnt ihr, gibt es einen Stern mehr.');}
      if(e[0]==='stufe'){neu=true;this.stufeAuf(e[1],e[2]);}   // CP 0: Lichtimpuls am Helden, eine Meldung je Bündel (stufeAuf)
      if(e[0]==='faellt'){neu=true;Saft.funken(e[2],e[3],'#ff8a8a',12,2,20);if(e[1]===myJid)toast('💫 Dein Held ist erschöpft. In 20 s ist er zurück am Kristall.');}
      if(e[0]==='trank'&&e[1]===myJid)toast('🧪 Heiltrank getrunken');
      if(e[0]==='spott')(this.spottFx=this.spottFx||[]).push({j:e[1],x:e[2],y:e[3],t:performance.now()});   // CP 1: Bindung beginnt
      if(e[0]==='heil')(this.heile=this.heile||[]).push({an:e[2],t:performance.now()});                       // CP 1: Laternenkind heilt
      if(e[0]==='schild')Saft.funken(e[1],e[2],'#bfeaff',6,1.4,12);
      if(e[0]==='fx'||e[0]==='blitz'||e[0]==='wurf')this.fx.push({e,t:performance.now()});
      if(e[0]==='helden'||e[0]==='zurueck'||e[0]==='faeh')neu=true;
    });
    if(neu){this.stand();this.wahlZeigen();this.knoepfe();}
  },
  // CP 0 (17.12.), Vollbild (buehne2, 17.12.): Anzeigen IM Feld an festen Plätzen (g_koop.css). Das Gerüst wird einmal gebaut,
  // danach wechseln nur Werte und Sichtbarkeit (visibility, nie display): nichts verschiebt das Feld. Welle oben links als Pille
  // mit dem Wort, Teamaufgabe darunter; Gold, Laden und dein Leben oben rechts; die Kristallzahl zeichnet zeichneBuehne() am
  // Kristall, hier steht sie nur als Text für Vorleseprogramme (.kpk-sr).
  stand(){
    const st=this.st,kopf=$('kp-stand');if(!st||!kopf||typeof kopf.querySelector!=='function')return;
    const N=kpWellenZahl(st.L),ich=st.w[myJid],held=!!(ich&&ich.held&&st.held);
    if(!kopf.querySelector('.kpk-krist')){
      kopf.className='kpkopf';kopf.setAttribute('role','status');
      kopf.innerHTML='<span class="kpk-welle">'+kpSym('welle')+'<span class="kpk-wt">Welle <b></b> <small></small></span></span>'+
        '<button type="button" class="kpk-knopf kpk-aufgabe"></button>'+
        '<span class="kpk-wert kpk-gold">'+kpSym('gold')+'<span class="kpk-sr">Gold </span><b></b></span>'+
        '<button type="button" class="kpk-knopf kpk-laden" aria-label="Laden öffnen">'+kpSym('laden')+'</button>'+
        '<span class="kpk-lp" role="img"><i></i></span><span class="kpk-krist kpk-sr"></span>';
      kopf.querySelector('.kpk-laden').onclick=()=>this.ladenKnopf();
      kopf.querySelector('.kpk-aufgabe').onclick=()=>{const s2=this.st,A2=s2&&s2.auf&&KP_AUFGABE[s2.auf.id];
        if(A2){Klang.tipp();toast(A2.text+(s2.auf.ok?' Geschafft!':''));}};}
    const setz=(sel,t)=>{const el=kopf.querySelector(sel);if(el&&el.textContent!==t)el.textContent=t;};
    // nur echte Elemente (Node-Suiten liefern Attrappen ohne Kinder, Datensatz und Klassenliste)
    const zeig=(sel,an)=>{const el=kopf.querySelector(sel);if(!(el&&el.classList&&typeof el.classList.toggle==='function'&&el.dataset&&typeof el.setAttribute==='function'))return null;
      el.classList.toggle('kpk-weg',!an);return el;};
    setz('.kpk-krist','Kristall: '+Math.max(0,Math.ceil(st.k))+' von '+st.kMax+' Leben');
    setz('.kpk-welle b',String(Math.min(st.welle,N)));setz('.kpk-welle small','von '+N);
    setz('.kpk-gold b',held?String(Math.floor(ich.gold)):'');zeig('.kpk-gold',held);
    const lp=zeig('.kpk-lp',held);
    if(lp&&held){const lm=ich.lpm||kpLpMax(ich),q=Math.max(0,Math.min(1,ich.lp/lm)),i=lp.firstChild;
      if(i&&i.style)i.style.width=Math.round(q*100)+'%';lp.dataset.q=q>0.5?'gut':q>0.25?'mittel':'knapp';
      lp.setAttribute('aria-label','Dein Leben: '+Math.ceil(Math.max(0,ich.lp))+' von '+lm);}
    const A=st.auf&&KP_AUFGABE[st.auf.id],ab=zeig('.kpk-aufgabe',!!A);
    if(ab&&A){const k=A.sym+(st.auf.ok?'|ok':'');if(ab.dataset.k!==k){ab.dataset.k=k;ab.innerHTML=kpSym(A.sym)+(st.auf.ok?kpSym('stern'):'');}
      ab.classList.toggle('ok',!!st.auf.ok);ab.setAttribute('aria-label','Teamaufgabe: '+A.text+(st.auf.ok?' Geschafft.':''));}
    {const lb=zeig('.kpk-laden',st.L.lauf?!!this._kaufNah:!!(st.held&&st.L.laden&&kpLadenOffen(st)&&this.ladenZu&&(st.welle>1||st.L.torWahl)));
      if(lb&&st.L.lauf){lb.setAttribute('aria-pressed',String(!!this.leisteAuf));lb.setAttribute('aria-label',this.leisteAuf?'Laden schließen':'Laden öffnen');}}
    // Hinweis nur vor dem Gefecht (Heldenwahl, Countdown); er liegt unter der Bühne außerhalb des Flusses
    const h=$('kp-hint');if(h&&h.classList)h.classList.toggle('kp-aus',!!(this.lauf&&st.phase!=='held'));
  },
  ende(gewonnen){
    if(this.over)return;this.over=true;this.lauf=false;clearInterval(this.takt);this.stand();this.wahlZeigen();this.knoepfe();
    const st=this.st,L=st.L,N=kpWellenZahl(L),auf=kpAufgabeSterne(st,gewonnen),sterne=kpSterne(st,gewonnen)+auf,welle=gewonnen?N:Math.min(st.welle,N);
    // Eichung des Kind-Modells (ENTWURF §5): eine Zeile je Partie im Verbindungsprotokoll
    clog('koop ende',L.id,gewonnen?'geschafft':'fast','Kristall '+st.k+'/'+st.kMax,'Welle '+welle+'/'+N,
      (st.n/60).toFixed(0)+' s (Host-Schritte)',soloMode?'solo':'mp '+Object.keys(st.w).length,
      Object.values(st.w).map(p=>(p.held||'?')+' St.'+p.stufe+' '+p.items.join('+')).join(' · '));
    const ids=this.kinder(),allein=ids.length===1,summe=ids.reduce((a,j)=>a+((st.w[j]&&st.w[j].pkt)||0),0);
    const beitr=allein?'Du hast '+summe+' Schleimis gestoppt!':   // Zero 16.12.: allein gespielt, kein „zusammen“
      'Zusammen '+summe+' Schleimis gestoppt! ('+ids.map(j=>{const p=st.w[j],H=p&&p.held&&KP_HELDEN[p.held];
      return (j===myJid?'Du':nameOf(j))+(H?' '+H.em+' St. '+p.stufe:'')+': '+((p&&p.pkt)||0);}).join(', ')+')';
    // Z30: Bestmarke der Belagerung je Stufe, gerätelokal (nur Solo gespeichert)
    let rek='';
    if(L.belagerung){const vor=this.rekVor!=null?this.rekVor:kampagneRekordLesen('welle_'+L.stufe,'koop'),wert=gewonnen?N+1:welle;
      const r=kampagneRekord('welle_'+L.stufe,wert),neu=r.neu||(soloMode&&!soloGeist&&wert>vor);this.rekVor=null;
      rek=neu?' Neue Bestmarke!':vor?' Bestmarke: Welle '+Math.min(N,vor)+(vor>N?' (geschafft)':'')+'.':'';}
    setTimeout(()=>{if(game!==gKoop)return;
      kampagneErgebnis(sterne);                         // Vertrag v16.36: vor showOverlay
      showOverlay(gewonnen?(allein?'🏆 Geschafft!':'🏆 Gemeinsam geschafft!'):'✨ Fast! Welle '+welle+' von '+N,
        (gewonnen?'Der Kristall leuchtet weiter ('+st.k+' von '+st.kMax+'). ':'Die Schleimis waren diesmal zu viele. ')+beitr+rek+(auf?' Teamaufgabe geschafft: ein Stern mehr!':''),allein?'🔁 Nochmal!':'🔁 Nochmal zusammen!');},700);
  },
  // Phase 3: freies Feld. Felsen, Tore (offen leuchtend, zu als dunkler Bogen) und die Wirkkreise der Kristall-Aufwertungen
  zeichneFeld(x){
    const st=this.st,L=st.L;
    x.save();
    (st.felsAlle||L.fels||[]).forEach(([fx,fy,fb,fh])=>{x.fillStyle='#2a2540';x.strokeStyle='rgba(170,160,210,.45)';x.lineWidth=2;
      x.beginPath();if(x.roundRect)x.roundRect(fx+1,fy+1,fb-2,fh-2,6);else x.rect(fx+1,fy+1,fb-2,fh-2);x.fill();x.stroke();
      // B2: Facetten, damit Felsen nicht wie Tasten wirken (Licht oben links, Schatten unten rechts, ein Riss)
      x.fillStyle='rgba(255,255,255,.10)';x.beginPath();x.moveTo(fx+3,fy+3);x.lineTo(fx+fb*0.7,fy+3);x.lineTo(fx+fb*0.35,fy+fh*0.55);x.lineTo(fx+3,fy+fh*0.6);x.fill();
      x.fillStyle='rgba(0,0,0,.28)';x.beginPath();x.moveTo(fx+fb-3,fy+fh*0.3);x.lineTo(fx+fb-3,fy+fh-3);x.lineTo(fx+fb*0.3,fy+fh-3);x.lineTo(fx+fb*0.6,fy+fh*0.6);x.fill();
      x.strokeStyle='rgba(20,16,36,.7)';x.lineWidth=1.2;x.beginPath();x.moveTo(fx+fb*0.35,fy+fh*0.55);x.lineTo(fx+fb*0.6,fy+fh*0.6);x.lineTo(fx+fb*0.72,fy+fh*0.85);x.stroke();});
    // Tore werden nicht gezeichnet (Zero 16.12.: „die position der tore wird nicht angezeigt, man weiß als spieler nie
    // von welcher richtung die gegner kommen“). Die Gegner erscheinen einfach am Rand.
    const aura=[['kaelte','rgba(150,220,255,'],['quelle','rgba(61,220,151,'],['blitz','rgba(180,147,255,']];
    aura.forEach(([id,f])=>{if(!(st.aufw&&st.aufw[id]))return;const A=KP_AUFW[id],r=Array.isArray(A.r)?A.r[Math.min(A.r.length,st.aufw[id])-1]:A.r;
      x.fillStyle=f+'.05)';x.strokeStyle=f+'.4)';x.lineWidth=1.5;x.setLineDash([2,6]);x.beginPath();x.arc(KP_W/2,KP_H/2,r,0,7);x.fill();x.stroke();x.setLineDash([]);});
    x.restore();
  },
  zeichne(){
    const cv=$('kp-cv'),x=cv.getContext('2d'),st=this.st;if(!st)return;
    this.schaerfe(cv,x);
    if(!isHost)for(const j in st.w){const q=st.w[j];if(q.zx!=null){q.x+=(q.zx-q.x)*0.4;q.y+=(q.zy-q.y)*0.4;}}
    x.save();Saft.ruckAnwenden(x);
    const g=x.createRadialGradient(KP_W/2,KP_H/2,10,KP_W/2,KP_H/2,300*Math.max(1,(kpR(st)[2]-kpR(st)[0])/KP_W));   // Schein wächst mit dem Feldg.addColorStop(0,'#1a1440');g.addColorStop(1,'#070b18');
    const R=kpR(st),RW=R[2]-R[0],RH=R[3]-R[1];
    if(st.ph>1){x.fillStyle='#05070f';x.fillRect(R[0]-400,R[1]-400,RW+800,RH+800);}   // außerhalb des Feldes (Rand der Sicht)
    x.fillStyle=g;x.fillRect(R[0]-(st.ph>1?0:20),R[1]-(st.ph>1?0:20),RW+(st.ph>1?0:40),RH+(st.ph>1?0:40));
    x.save();x.translate(R[0],R[1]);Bild.flaeche(x,'kp_boden',RW,RH);x.restore();
    if(st.ph>1){x.strokeStyle='rgba(170,160,210,.35)';x.lineWidth=3;x.strokeRect(R[0]+1.5,R[1]+1.5,RW-3,RH-3);}   // Feldrand
    if(!st.L.wild&&st.L.farbe){x.globalAlpha=0.18;x.fillStyle=st.L.farbe;x.fillRect(R[0],R[1],RW,RH);x.globalAlpha=1;}   // Kapitel-Tönung (Platzhalter, Phase 4)
    this.zeichneFeld(x);
    this.zeichneKaufKreis(x);this.zeichneHaendler(x,performance.now());
    const jetzt=performance.now();
    // Zonen: Eisfeld, Bollwerk
    st.zonen.forEach(z=>{if(z[0]==='spuck'){x.fillStyle='rgba(181,232,106,.22)';x.strokeStyle='#c8f060';x.lineWidth=2;x.setLineDash([3,3]);   // Warnkreis des Spuckers
        x.beginPath();x.arc(z[1],z[2],z[3],0,7);x.fill();x.stroke();x.setLineDash([]);return;}
      x.fillStyle=z[0]==='eis'?'rgba(150,220,255,.18)':'rgba(184,196,255,.2)';x.strokeStyle=z[0]==='eis'?'rgba(190,235,255,.7)':'rgba(220,225,255,.8)';
      x.lineWidth=2;x.setLineDash(z[0]==='halt'?[6,4]:[]);x.beginPath();x.arc(z[1],z[2],z[3],0,7);x.fill();x.stroke();x.setLineDash([]);});
    const kq=st.k/st.kMax,puls=1+Math.sin(jetzt/300)*0.06,kr=KP_KR*puls*(0.6+0.4*kq);
    const kb=kr*2.3,bildNr=Math.floor(jetzt/90);   // Blender-Bildfolge: 24 Bilder, ~11 je Sekunde
    if(!Bild.bogen(x,kq<=0.5&&Bild.da('kp_kristall_riss_bogen')?'kp_kristall_riss_bogen':'kp_kristall_bogen',KP_W/2,KP_H/2-kr*0.15,kb,kb,bildNr,6,24))
    Saft.leucht(x,'#b493ff',24,()=>{x.fillStyle='#b493ff';x.beginPath();
      x.moveTo(KP_W/2,KP_H/2-kr);x.lineTo(KP_W/2+kr*0.7,KP_H/2);x.lineTo(KP_W/2,KP_H/2+kr);x.lineTo(KP_W/2-kr*0.7,KP_H/2);x.closePath();x.fill();});
    if(st.buff&&st.buff.kschild>0){x.strokeStyle='rgba(150,230,255,.85)';x.lineWidth=3;x.beginPath();x.arc(KP_W/2,KP_H/2,KP_TREFF+4+Math.sin(jetzt/120)*2,0,7);x.stroke();}
    this.zeichneSpott(x,jetzt);
    st.s.forEach(s=>{this.zeichneGegner(x,s);this.zeichneRing(x,s);});
    this.zaps=this.zaps.filter(z=>jetzt-z.t<220);
    this.zaps.forEach(z=>this.zeichneZap(x,z,jetzt));
    this.zeichneFx(x,jetzt);
    for(const j in st.w){x.globalAlpha=1;const p=st.w[j];if(p.x==null)continue;const f=colorOf(j),H=p.held&&KP_HELDEN[p.held];
      if(st.held&&p.tot>0){x.globalAlpha=0.35;x.fillStyle=f;x.beginPath();x.arc(p.x,p.y,KP_WR,0,7);x.fill();x.globalAlpha=1;
        x.fillStyle='#fff';x.font='800 11px system-ui';x.textAlign='center';
        if(typeof Sym!=='undefined'&&Sym.zeichne(x,'pause',p.x-6,p.y,11,'#fff'))x.fillText(String(Math.ceil(p.tot/60)),p.x+5,p.y+4);else x.fillText('💫 '+Math.ceil(p.tot/60),p.x,p.y+4);continue;}
      if(j===myJid){x.strokeStyle='rgba(255,255,255,.16)';x.lineWidth=1;x.beginPath();x.arc(p.x,p.y,H?kpReichH(p):KP_REICH,0,7);x.stroke();}
      {const hb=(this.hiebe||[]).filter(h=>h.j===j&&jetzt-h.t<600).pop();if(hb){const a=jetzt-hb.t;
        if(a<350){x.fillStyle='rgba(255,255,255,'+(0.75*(1-a/350)).toFixed(2)+')';x.beginPath();x.arc(p.x,p.y,KP_WR+6,0,7);x.fill();}
        else if(Math.floor(a/90)%2)x.globalAlpha=0.55;}}
      if(p.glueh>0){x.fillStyle='rgba(255,140,40,.25)';x.beginPath();x.arc(p.x,p.y,KP_WR+7,0,7);x.fill();}
      if(j===myJid){x.save();x.shadowColor='#ffffff';x.shadowBlur=16;x.fillStyle='rgba(255,255,255,.22)';x.beginPath();x.arc(p.x,p.y,KP_WR+8,0,7);x.fill();x.restore();}   // B2: eigener Held mit Schein
      if(!Bild.zeichne(x,'kp_waechter',p.x,p.y,KP_WR*2.4,KP_WR*2.4,0,f))Saft.leucht(x,f,14,()=>{x.fillStyle=f;x.beginPath();x.arc(p.x,p.y,KP_WR,0,7);x.fill();});
      if(H){x.strokeStyle=H.farbe;x.lineWidth=2;x.beginPath();x.arc(p.x,p.y,KP_WR+3,0,7);x.stroke();
        x.font='13px system-ui';x.textAlign='center';{const n=kpKwName('held',p.held);if(!(n&&typeof Sym!=='undefined'&&Sym.zeichne(x,n,p.x,p.y,13,'#fff',2.2)))x.fillText(H.em,p.x,p.y+5);}
        const lm=p.lpm||kpLpMax(p),q=Math.max(0,Math.min(1,p.lp/lm));x.fillStyle='rgba(0,0,0,.55)';x.fillRect(p.x-12,p.y-KP_WR-8,24,4);
        x.fillStyle=q>0.5?'#3ddc97':q>0.25?'#ffd84a':'#ff8a6a';x.fillRect(p.x-12,p.y-KP_WR-8,24*q,4);
        x.fillStyle='#fff';x.font='700 8px system-ui';x.fillText(p.stufe,p.x+KP_WR+4,p.y-KP_WR+2);}
      if(j===myJid){const ay=p.y-KP_WR-11;x.fillStyle='#fff';x.beginPath();x.moveTo(p.x,ay+3);x.lineTo(p.x-5,ay-3);x.lineTo(p.x+5,ay-3);x.fill();   // B2: „Du“-Pfeil
        x.font='800 9px system-ui';x.textAlign='center';x.fillText('Du',p.x,ay-5);}}
    x.globalAlpha=1;
    // Nacht (Belagerung Welle 13–17): Sicht nur um die Helden
    const d=!st.L.wild&&st.L.wellen&&st.L.wellen[Math.min(st.welle,kpWellenZahl(st.L))-1];
    if(d&&d.nacht&&st.pause<=0)this.zeichneNacht(x);
    const N=kpWellenZahl(st.L);
    if(st.pause>0&&st.phase!=='held'&&this.lauf&&!this.over&&!(st.held&&!st.L.lauf&&kpLadenOffen(st)&&!this.ladenZu)){
      x.fillStyle='rgba(255,255,255,.8)';x.font='800 18px system-ui';x.textAlign='center';
      {const t=d&&d.boss?(d.boss.name||'Boss')+' kommt …':'Welle '+Math.min(st.welle,N)+' kommt in '+Math.ceil(st.pause/60)+' s',b=x.measureText(t).width;
        if(typeof Sym!=='undefined'&&Sym.zeichne(x,d&&d.boss?'krone':'welle',KP_W/2-b/2-4,34,18,x.fillStyle))x.fillText(t,KP_W/2+8,40);
        else x.fillText((d&&d.boss?'👑 ':'🌊 ')+t,KP_W/2,40);}
      // Stufe 3: Wellen-Lehre aus den Leveldaten, nur in der Pause, klein unter der Ansage (mindestens 11 CSS-px)
      if(d&&d.lehre){const fs=Math.max(10,11.5/(this.massstab||1));x.font='700 '+fs.toFixed(1)+'px system-ui';x.fillStyle='rgba(255,236,190,.92)';x.fillText(d.lehre,KP_W/2,44+fs*1.05);
        // Prüfer v16.78 Befund 10: in der Pause, in der der Händler kommt, sein Satz darunter (nicht, wenn die Kaufkarte schon offen ist)
        const H=kpHaendler(st);if(H&&H.lehre&&st.welle===H.ab+1&&!kpHaendlerNah(st,st.w[myJid]))x.fillText(H.lehre,KP_W/2,44+fs*2.3);}}
    const boss=st.s.find(s=>s.typ==='b'&&!s.klein);
    this.zeichneWege(x,jetzt,d);
    this.zeichneBuehne(x,jetzt);
    if(this.vk){const kk=this.vk;x.kpK=kk;x.setTransform(kk,0,0,kk,0,0);}   // ab hier Bildschirmlage 480 × 320
    if(boss){const bw=200;x.fillStyle='rgba(0,0,0,.55)';x.fillRect(KP_W/2-bw/2,8,bw,7);x.fillStyle='#ffd84a';x.fillRect(KP_W/2-bw/2,8,bw*Math.max(0,boss.hp)/boss.max,7);}
    this.zeichneKristallPfeil(x);
    Saft.zeichne(x,1,KP_W,KP_H);
    x.restore();
    this.knoepfe();
    if(st.pause>0){this.wahlZeigen();const uz=document.querySelector('#kp-wahl .kpl-zeit');if(uz)uz.textContent=Math.ceil(st.pause/60);}
    if((this._stT=(this._stT||0)+1)%15===0)this.stand();
    this.haendlerZeigen();this.leisteZeigen();
  },
  // Vollbild (buehne2, 17.12.): Rückspeicher bis höchstens 4-fach, also 1920 × 1280 (Faktor in Viertelschritten, DPR höchstens 2;
  // Prüfer v16.76 Befund 8: iPad 1080 × 810 erreicht damit 92 % der Gerätepixel, 12,9-Zoll-iPad 72 %, bei DPR 1 rundet der Viertelschritt
  // leicht nach oben). Der Deckel schützt Speicher und Zeichenzeit am iPad 8. Gezeichnet wird weiter in Weltkoordinaten 480 × 320. shadowBlur folgt der Matrix nicht; diese Zeichenfläche skaliert ihn darum selbst,
  // sonst würde jeder Schein k-mal schmaler. massstab = CSS-Pixel je Welteinheit (Kristallzahl, Probe).
  schaerfe(cv,x){const cw=cv.clientWidth;if(!(cw>0)||typeof x.setTransform!=='function')return;
    const dpr=Math.min(2,(typeof devicePixelRatio==='number'&&devicePixelRatio)||1),k=Math.max(1,Math.min(4,Math.round(cw*dpr/KP_W*4)/4));
    if(cv.width!==Math.round(KP_W*k)){cv.width=Math.round(KP_W*k);cv.height=Math.round(KP_H*k);}
    const V=this.kamera(cw),sk=k*KP_W/V.w;this.vk=k;
    this.massstab=cw/V.w;
    if(!x.kpK){const d=Object.getOwnPropertyDescriptor(Object.getPrototypeOf(x),'shadowBlur');
      if(d&&d.set&&d.get)Object.defineProperty(x,'shadowBlur',{configurable:true,get(){return d.get.call(this)/(this.kpK||1);},set(v){d.set.call(this,v*(this.kpK||1));}});}
    x.kpK=sk;x.setTransform(sk,0,0,sk,-V.x*sk,-V.y*sk);},
  // Kamera (Stufe 5, wachsende Karte): Die ganze Welt passt hinein, solange der Held mindestens 15 CSS-px misst (Plan CP 3);
  // sonst folgt sie dem eigenen Helden in dem Ausschnitt, der ihn 15 px groß zeigt. Wechsel gleiten (etwa 1,5 s). Lernkarten: 480 × 320 fest.
  kamera(cw){const st=this.st,R=kpR(st),w0=Math.max(R[2]-R[0],(R[3]-R[1])*KP_W/KP_H),V0={x:(R[0]+R[2]-w0)/2,y:(R[1]+R[3]-w0*KP_H/KP_W)/2,w:w0};
    let T=V0;if(cw>0&&2*KP_WR*cw/w0<15){const w=Math.max(KP_W,cw*2*KP_WR/15),h=w*KP_H/KP_W,p=st&&st.w[myJid],cx=p&&p.x!=null?p.x:KP_W/2,cy=p&&p.x!=null?p.y:KP_H/2;
      T={x:Math.max(V0.x,Math.min(V0.x+w0-w,cx-w/2)),y:Math.max(V0.y,Math.min(V0.y+w0*KP_H/KP_W-h,cy-h/2)),w};}
    const v=this.sicht;if(!v||!(st.ph>1)||Math.abs(v.w-T.w)>600){this.sicht={x:T.x,y:T.y,w:T.w};return this.sicht;}
    const a=0.045;v.x+=(T.x-v.x)*a;v.y+=(T.y-v.y)*a;v.w+=(T.w-v.w)*a;return v;},
  // Weltpunkt → Anteil der Zeichenfläche (0…1), für Zeiger und Karten über dem Feld
  zuSicht(wx,wy){const V=this.sicht||{x:0,y:0,w:KP_W};return [(wx-V.x)/V.w,(wy-V.y)/(V.w*KP_H/KP_W)];},
  ausSicht(fx,fy){const V=this.sicht||{x:0,y:0,w:KP_W};return [V.x+fx*V.w,V.y+fy*V.w*KP_H/KP_W];},
  // ── Stufe 3 · Probespiel (Gewerk buehne2, 17.12.): Händler, Kaufkarte, Zange, Rückkehr, Donnerklinge am Helden ──
  // Gestaltung: _arbeit/buehne2/stufe3_gestaltung.md. Händler als Stand im Feld, solange kpHaendler(st); gestrichelter Kreis = Nähe.
  zeichneHaendler(x,jetzt){const st=this.st,M=kpMarkt(st),H=kpHaendler(st)||(M&&Object.assign({ware:KP_REZEPT_LISTE[Math.floor(jetzt/1600)%KP_REZEPT_LISTE.length]},M));if(!H)return;
    const nah=M?kpMarktNah(st,st.w[myJid]):kpHaendlerNah(st,st.w[myJid]);x.save();
    x.setLineDash([3,5]);x.lineWidth=1.5;x.strokeStyle=nah?'rgba(255,216,74,.8)':'rgba(255,216,74,.35)';x.beginPath();x.arc(H.x,H.y,KP_HAENDLER_R,0,7);x.stroke();x.setLineDash([]);
    x.fillStyle='rgba(0,0,0,.35)';x.beginPath();x.ellipse(H.x,H.y+10,15,4,0,0,7);x.fill();
    x.fillStyle='#5c3a1b';[-1,1].forEach(k=>x.fillRect(H.x+k*10-1,H.y-11,2,11));
    x.fillStyle='#7a4f26';x.strokeStyle='#e0b070';x.lineWidth=1.2;x.beginPath();if(x.roundRect)x.roundRect(H.x-12,H.y-1,24,10,2);else x.rect(H.x-12,H.y-1,24,10);x.fill();x.stroke();
    for(let i=0;i<4;i++){x.fillStyle=i%2?'#f2e3c2':'#d9a441';x.beginPath();x.moveTo(H.x-14+i*7,H.y-11);x.lineTo(H.x-7+i*7,H.y-11);x.lineTo(H.x-8+i*7,H.y-5);x.lineTo(H.x-13+i*7,H.y-5);x.closePath();x.fill();}
    const by=H.y-20+(this.ruhig()?0:Math.sin(jetzt/400)*1.5),n=kpKwName('laden',H.ware);
    if(!(n&&typeof Sym!=='undefined'&&Sym.zeichne(x,n,H.x,by,12,'#bfe3ff'))){x.font='12px system-ui';x.textAlign='center';x.fillText((KP_ITEMS[H.ware]||{}).em||'',H.x,by+4);}
    x.restore();},
  // Wege: Donnerklinge am Helden, Kaufleuchten, Zange (beide Tore 2 s ab Wellenbeginn; vorher bleibt die Lage verborgen, Zero 16.12.),
  // Rückkehr (Pfeil vom eigenen Helden zum Kristall, solange er weiter als 120 weg ist; in der Welle kräftiger)
  zeichneWege(x,jetzt,d){const st=this.st;x.save();
    for(const j in st.w){const q=st.w[j];if(q.x==null||q.tot>0||!(q.items||[]).includes('donner'))continue;
      if(!(typeof Sym!=='undefined'&&Sym.zeichne(x,'kw-donner',q.x-KP_WR-3,q.y+KP_WR-1,9,'#ffe066'))){x.font='9px system-ui';x.textAlign='center';x.fillText('🌩️',q.x-KP_WR-3,q.y+KP_WR+2);}}
    this.kaeufe=(this.kaeufe||[]).filter(k=>jetzt-k.t<700);
    this.kaeufe.forEach(k=>{const q=st.w[k.j];if(!q||q.x==null)return;const a=(jetzt-k.t)/700;x.globalAlpha=1-a;x.strokeStyle='#ffd84a';x.lineWidth=3;x.beginPath();x.arc(q.x,q.y,KP_WR+6+a*20,0,7);x.stroke();});
    x.globalAlpha=1;
    if(d){const a=(jetzt-(this.welleT||-1e9))/2000;
      if((d.zange||d.muster)&&st.pause<=0&&a<1)(d.muster==='sprint'?st.tore.slice(0,1):st.tore).forEach(t=>{const P=kpTorP(st,t);if(!P)return;const w=Math.atan2(KP_H/2-P[1],KP_W/2-P[0]),q=this.ruhig()?0.95:0.8+0.2*Math.sin(jetzt/120);
        x.save();x.translate(P[0]+Math.cos(w)*24,P[1]+Math.sin(w)*24);x.rotate(w);x.globalAlpha=(1-a*a)*q;x.fillStyle='#ffe7a0';x.strokeStyle='rgba(7,11,24,.85)';x.lineWidth=1.8;
        x.beginPath();x.moveTo(15,0);x.lineTo(-8,-11);x.lineTo(-3,0);x.lineTo(-8,11);x.closePath();x.fill();x.stroke();x.restore();});
      const p=st.w[myJid];
      if(d.rueck&&p&&p.x!=null&&!(p.tot>0)){const dx=KP_W/2-p.x,dy=KP_H/2-p.y,l=Math.hypot(dx,dy);
        if(l>120){const w=Math.atan2(dy,dx),inW=st.pause<=0,r0=KP_WR+8,r1=r0+(inW?26:18);
          x.globalAlpha=inW?(this.ruhig()?0.95:0.7+0.3*Math.sin(jetzt/150)):0.55;x.strokeStyle='#d4c4ff';x.fillStyle='#d4c4ff';x.lineWidth=inW?3.5:2.5;x.lineCap='round';
          x.beginPath();x.moveTo(p.x+Math.cos(w)*r0,p.y+Math.sin(w)*r0);x.lineTo(p.x+Math.cos(w)*r1,p.y+Math.sin(w)*r1);x.stroke();
          x.save();x.translate(p.x+Math.cos(w)*r1,p.y+Math.sin(w)*r1);x.rotate(w);x.beginPath();x.moveTo(7,0);x.lineTo(-3,-6);x.lineTo(-3,6);x.closePath();x.fill();x.restore();}}}
    x.restore();},
  // Kaufkarte (DOM #kp-haendler, liegt in .kpbuehne vor der Wahl-Ebene): nur bei Nähe des eigenen Helden. Gerüst einmal, danach Texte
  // und Klassen. Gekauft wird nur, wenn eine Berührung AUF dem Knopf beginnt und dort endet (pointerdown merkt die Zeiger-Id,
  // pointerup derselben Id im Knopf kauft); ein Finger, der schon lag (Stick, Fähigkeit), erzeugt hier kein pointerdown.
  // Tastatur: K (nur bei Nähe), Enter und Leertaste am Knopf. Ort je Lage im CSS (g_koop.css „Stufe 3“).
  haendlerZeigen(){const el=$('kp-haendler'),st=this.st;if(!el||!st||typeof el.querySelector!=='function'||!el.style||typeof el.style.setProperty!=='function')return;
    const H=kpHaendler(st),ich=st.w[myJid],an=!!(H&&this.lauf&&!this.over&&ich&&ich.held&&!(ich.tot>0)&&kpHaendlerNah(st,ich));
    if(!an){if(!el.hidden){el.hidden=true;this.kaufZeiger=null;}this.haendlerKey='';this.kaufFenster(false);return;}
    this.kaufFenster(true);
    if(!el.querySelector('.kphd-kauf')){
      el.innerHTML='<div class="kphd-kopf"><span class="kphd-em"></span><b class="kphd-name"></b></div><div class="kphd-rezept" role="img"></div>'+
        '<div class="kphd-zeile"><span class="kphd-info"></span><button type="button" class="kphd-kauf"></button></div>';
      const b=el.querySelector('.kphd-kauf');
      b.addEventListener('pointerdown',e=>{this.kaufZeiger=e.pointerId;e.stopPropagation();});
      b.addEventListener('pointerup',e=>{const z=this.kaufZeiger;this.kaufZeiger=null;if(z!==e.pointerId)return;const r=b.getBoundingClientRect();
        if(e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom)this.kaufen();
        if(typeof b.blur==='function')b.blur();});   // Fokus nicht im Knopf lassen: sonst kauft später die Leertaste
      b.addEventListener('pointercancel',()=>{this.kaufZeiger=null;});
      b.addEventListener('pointerleave',()=>{this.kaufZeiger=null;});   // Maus, Trackpad, Stift: Druck im Knopf, Lösen außerhalb darf später nicht kaufen
      b.addEventListener('click',e=>{if(e.detail===0)this.kaufen();});}   // nur Tastatur; Berührung und Maus kaufen über pointerup
    const I=KP_ITEMS[H.ware]||{},R=H.rezept,its=ich.items||[],hat=its.includes(H.ware)||!!(R&&its.includes(R.wird)),gold=Math.floor(ich.gold||0),kann=kpHaendlerKann(st,myJid);
    {const [hx]=this.zuSicht(Math.min(H.x-12,KP_W-40),0),[,hy]=this.zuSicht(0,H.y-34);
      el.style.setProperty('--hr',((1-hx)*100).toFixed(2)+'%');el.style.setProperty('--hb',((1-hy)*100).toFixed(2)+'%');}   // Unterkante 34 über dem Händler: das „Du“ des Helden bleibt frei
    const key=H.ware+'|'+gold+'|'+hat+'|'+kann;if(key===this.haendlerKey){if(el.hidden)el.hidden=false;return;}this.haendlerKey=key;
    const W=KP_ITEMS[R&&R.wird]||{},zeichen=id=>kpKw('laden',id,(KP_ITEMS[id]||{}).em||'');
    el.className='kphd'+(kann||hat?'':' matt')+(hat?' hat':'');
    el.querySelector('.kphd-em').innerHTML=zeichen(H.ware);el.querySelector('.kphd-name').textContent=I.name||'';
    const rz=el.querySelector('.kphd-rezept');
    if(R){rz.innerHTML=R.aus.map(zeichen).join('<span>+</span>')+'<span>+</span>'+zeichen(H.ware)+'<span>→</span>'+zeichen(R.wird)+'<small>'+(W.name||'')+'</small>';
      rz.setAttribute('aria-label',R.aus.map(id=>(KP_ITEMS[id]||{}).name).join(', ')+' und '+I.name+' werden zur '+(W.name||'')+'.');}
    el.querySelector('.kphd-info').textContent=hat?'Gekauft.':kann?'Dein Gold: '+gold+'.':gold<H.preis?'Dir fehlt Gold. Du hast '+gold+'.':'Das geht gerade nicht.';
    const b=el.querySelector('.kphd-kauf');b.innerHTML='Kaufen '+kpSym('gold')+' '+H.preis;b.setAttribute('aria-label',(I.name||'')+' kaufen für '+H.preis+' Gold');
    b.classList.toggle('aus',!kann);b.classList.toggle('kphd-weg',hat);if(kann)b.removeAttribute('aria-disabled');else b.setAttribute('aria-disabled','true');
    el.hidden=false;},
  // Solange die Karte offen ist: Lösen oder Abbrechen des gemerkten Zeigers irgendwo im Fenster räumt den Druck (die Maus hat immer
  // dieselbe Zeiger-Id); andere Finger (Stick-Daumen) räumen ihn nicht. Jedes Lösen nimmt dem Kaufknopf den Fokus. Der Knopf sieht sein pointerup vor dem Fenster.
  // Abgebaut beim Schließen der Karte und in destroy. Tastatur (Tab, Enter, Leertaste) erzeugt kein pointerup und bleibt unberührt.
  kaufFenster(an){if(typeof addEventListener!=='function')return;
    if(an&&!this.kaufAb){const f=e=>{if(e&&e.pointerId===this.kaufZeiger)this.kaufZeiger=null;const b=document.querySelector('#kp-haendler .kphd-kauf');
        if(b&&document.activeElement===b&&typeof b.blur==='function')b.blur();};
      addEventListener('pointerup',f);addEventListener('pointercancel',f);
      this.kaufAb=()=>{removeEventListener('pointerup',f);removeEventListener('pointercancel',f);};}
    else if(!an&&this.kaufAb){this.kaufAb();this.kaufAb=null;}},
  // ── Stufe 4.2 · Kaufen am Kristall (Level mit L.lauf, heute die Belagerung). Steht der eigene Held am Kristall, zeigt die
  //    Kopfzeile den Laden-Knopf (.kpk-laden). Erst ein Tipp darauf öffnet die Karten (#kp-leiste, in .kpbuehne vor der
  //    Wahl-Ebene); wer weggeht, schließt sie. Vor der ersten Welle sind sie überall offen. Reiter: Stärken (eigene Figur),
  //    Kristall (Kasse), Sachen, Tore, Geben. Der Laden der Pause entfällt in diesen Leveln.
  //    Gekauft wird nur, wenn eine Berührung AUF einer Karte beginnt und auf derselben endet; ein Finger, der schon lag (Stick,
  //    Fähigkeit), erzeugt hier kein pointerdown. Solange der Finger auf einer Karte liegt, nennt die Infozeile, was sie tut.
  //    Das Gerüst steht je Reiter einmal, danach ändern sich nur Texte und Klassen: Gold ändert sich mit jedem Treffer, ein neu
  //    gesetzter Knopf verlöre die Berührung, die auf ihm liegt.
  //    Nähe mit Spielraum: Knopf ab KP_KAUF_R, weg erst 10 weiter (Rückstoß flackert nicht); der Host lässt KP_KAUF_TOL zu.
  kaufNah(){const st=this.st,ich=st&&st.w[myJid];
    return this._kaufNah=!!(st&&st.L.lauf&&this.lauf&&!this.over&&ich&&kpAmKristall(st,ich,KP_KAUF_R+(this._kaufNah?10:0)));},
  // Stufe 4.3: Am Markt gehen die Karten von selbst auf (der Weg dorthin ist die Entscheidung); ✕ schließt sie bis zum Weggehen.
  marktNah(){const st=this.st,ich=st&&st.w[myJid];
    return this._marktNah=!!(st&&st.L.markt&&this.lauf&&!this.over&&kpMarktNah(st,ich,KP_HAENDLER_R+(this._marktNah?10:0)));},
  leisteZeigen(){const el=$('kp-leiste'),st=this.st;if(!el||!st||typeof el.querySelectorAll!=='function')return;
    const war=this._kaufNah,nah=this.kaufNah();if(war&&!nah)this.leisteAuf=false;   // wer weggeht, schließt die Karten
    if(nah!==war)this.stand();
    const amM=this.marktNah();if(!amM)this.marktZu=false;const markt=amM&&!this.marktZu;
    if(!markt&&(!nah||!this.leisteAuf)){if(!el.hidden){el.hidden=true;this.leisteZeiger=null;this.leisteArm=null;}return;}
    if(!el._bereit){el._bereit=1;
      const knopf=e=>{const z=typeof document.elementFromPoint==='function'?document.elementFromPoint(e.clientX,e.clientY):e.target;return z&&z.closest?z.closest('#kp-leiste button'):null;};
      el.addEventListener('pointerdown',e=>{const b=knopf(e);this.leisteZeiger=b?{id:e.pointerId,b}:null;this.leisteT=performance.now();e.stopPropagation();this.leisteZeigen();});   // Infozeile nennt sofort, was die Karte tut
      el.addEventListener('pointerup',e=>{const z=this.leisteZeiger;this.leisteZeiger=null;e.stopPropagation();if(!z||z.id!==e.pointerId||knopf(e)!==z.b)return;
        this.leisteTipp(z.b.dataset.q,z.b);if(typeof z.b.blur==='function')z.b.blur();});   // Fokus nicht im Knopf lassen: sonst kauft später die Leertaste
      el.addEventListener('pointercancel',()=>{this.leisteZeiger=null;});
      el.addEventListener('pointerleave',()=>{this.leisteZeiger=null;});
      el.addEventListener('click',e=>{if(e.detail!==0)return;const b=e.target&&e.target.closest?e.target.closest('button'):null;if(b&&b.dataset.q)this.leisteTipp(b.dataset.q,b);});   // nur Tastatur
      // Jedes Lösen und Abbrechen irgendwo im Fenster nimmt den Knöpfen der Leiste den Fokus (wie kaufFenster beim Händler):
      // sonst behielte ein Knopf ihn nach einem Druck, der außerhalb endete, und die Leertaste kaufte später
      if(typeof addEventListener==='function'){const weg=()=>{const a=document.activeElement;if(a&&a!==el&&el.contains(a)&&typeof a.blur==='function')a.blur();};
        addEventListener('pointerup',weg);addEventListener('pointercancel',weg);}}
    const ich=st.w[myJid],gold=Math.floor(ich.gold||0),andere=Object.keys(st.w).filter(j=>j!==myJid&&st.w[j].held);
    const sachenHier=!st.L.markt||kpVorStart(st);   // Shop getrennt: Sachen gibt es beim Händler (vor Welle 1 überall)
    const reiter=markt?[['sachen',kpSym('laden')||'🛒','Sachen'],['markt',kpKw('laden','donner','🌩️'),'Rezepte']]
      :[['staerken',kpKw('staerke','kraft','💪'),'Stärken'],['kristall',kpKw('aufw','haut','💎'),'Kristall']].concat(sachenHier?[['sachen',kpSym('laden')||'🛒','Sachen']]:[],
        st.L.torWahl?[['tore','🚪','Tore']]:[],andere.length?[['geben','🤝','Geben']]:[]);
    if(markt){if(this.marktReiter!=='markt')this.marktReiter='sachen';}else if(!reiter.some(r=>r[0]===this.leisteReiter))this.leisteReiter='staerken';
    const R=markt?this.marktReiter:this.leisteReiter,arm=this.leisteArm&&performance.now()<this.leisteArm.bis?this.leisteArm.id:'';
    // Karte: [Schlüssel, Zeichen, Name, Zeile, Preis, geht, Grund wenn nicht, Klasse, Beschreibung]
    let K=[],info='';const ganz='Das ist schon ganz ausgebaut.',arm0='Dafür fehlt dir Gold.';
    if(R==='markt'){info='Bring zwei Teile mit. Der Händler hat das dritte und verbindet sie.';
      K=KP_REZEPT_LISTE.map(id=>{const I=KP_ITEMS[id],A=kpRezeptAngebot(st,myJid,id),hat=kpHat(ich,id),teile=KP_REZEPTE[id].aus;
        const zeile=teile.map(t=>kpHat(ich,t)?'●':'○').join(''),fehlt=A&&A.fehlt?KP_ITEMS[A.fehlt].name:'';
        return ['m:'+id,kpKw('laden',id,I.em),I.name,zeile,hat?'✓':A?String(A.preis):'–',!!A&&gold>=A.preis,
          hat?'Das hast du schon.':A?'Dafür fehlt dir Gold.':'Dafür brauchst du zwei der drei Teile: '+teile.map(t=>KP_ITEMS[t].name).join(', ')+'.',hat?' hat':'',
          (A?(fehlt?'Der Händler gibt dir '+fehlt+' dazu und verbindet: ':'Der Händler verbindet: '):'Aus ')+teile.map(t=>KP_ITEMS[t].name).join(', ')+'. Ein Platz statt drei. '+I.txt];});}
    else if(R==='staerken'){info='Nur für deine Figur. Jede Stufe kostet mehr.';
      K=KP_STAERKEN_LISTE.map(id=>{const S=KP_STAERKEN[id],n=kpStaerke(ich,id),max=S.preis.length,preis=kpStaerkePreis(ich,id),fertig=preis==null;
        return ['s:'+id,kpKw('staerke',id,S.em),S.name,'●'.repeat(n)+'○'.repeat(max-n),fertig?'✓':String(preis),!fertig&&gold>=preis,fertig?ganz:arm0,'',S.txt];});}
    else if(R==='kristall'){info='Alle zahlen in eine Kasse. Ein Tipp zahlt dein Gold ein.';
      K=KP_AUFW_LISTE.map(id=>{const A=KP_AUFW[id],n=st.aufw[id]|0,max=kpAufwMax(id),fertig=n>=max,preis=fertig?0:kpAufwPreis(id,n,st.nSp),drin=st.kasse[id]|0;
        return ['a:'+id,kpKw('aufw',id,A.em),A.name,A.wieder?'Stufe '+n:'●'.repeat(n)+'○'.repeat(max-n),fertig?'✓':drin+' / '+preis,!fertig&&gold>0,fertig?ganz:arm0,'',A.txt];});}
    else if(R==='sachen'){const voll=ich.items.length>=KP_PLAETZE;
      info=arm?KP_ITEMS[arm].name+': Noch einmal tippen verkauft für '+Math.floor(KP_ITEMS[arm].preis/2)+' Gold.':'Deine Plätze: '+ich.items.length+' von '+KP_PLAETZE+'.';
      K=KP_ITEM_LISTE.map(id=>{const I=KP_ITEMS[id],hat=ich.items.includes(id),halb=Math.floor(I.preis/2);
        return ['k:'+id,kpKw('laden',id,I.em),I.name,'',hat?(arm===id?'+'+halb+' ?':'✓'):String(I.preis),hat||(gold>=I.preis&&!voll),gold<I.preis?arm0:'Deine Plätze sind voll.',hat?(arm===id?' hat arm':' hat'):'',
          I.txt+(hat?'. Zweimal tippen verkauft für '+halb+' Gold.':'')];});}
    else if(R==='tore'){const extra=Math.max(0,kpTorZaehlt(st)-st.torMin),neu=st.torNeu|0;
      info='Offen: '+st.tore.length+' von '+KP_TOR_MAX+'. Beute +'+Math.round(KP_TOR_BONUS*100*extra)+' %'+(neu?', ab der nächsten Welle +'+Math.round(KP_TOR_BONUS*100*(extra+neu))+' %.':'.');
      K=[['t:1','🚪','Ein Tor mehr','','+'+Math.round(KP_TOR_BONUS*100)+' %',st.tore.length<KP_TOR_MAX,'Mehr Tore gibt es nicht.','',
        'Jedes Tor bringt gleich viele Gegner und allen +'+Math.round(KP_TOR_BONUS*100)+' % Gold und Erfahrung. Es zählt ab der nächsten Welle.']];}
    else if(R==='geben'){info='Gold an ein anderes Kind geben.';
      andere.forEach(j=>{const q=st.w[j],H=KP_HELDEN[q.held]||{};[25,100].forEach(m=>K.push(['g:'+m+':'+j,kpKw('held',q.held,H.em||''),nameOf(j),String(Math.floor(q.gold||0)),'+'+m,gold>=m,arm0,'',m+' Gold an '+nameOf(j)]));});}
    const bau=R+'|'+reiter.map(r=>r[0]).join()+'|'+K.map(k=>k[0]).join();
    if(bau!==this.leisteBau){this.leisteBau=bau;this.leisteKey='';this.leisteZeiger=null;
      el.innerHTML='<div class="kplst-kopf">'+reiter.map(([id,em,name])=>'<button type="button" class="kplst-tab'+(R===id?' an':'')+'" data-q="r:'+id+'" aria-pressed="'+(R===id)+'" aria-label="'+name+'" title="'+name+'">'+em+'<span>'+name+'</span></button>').join('')+
        '<span class="kplst-gold">'+kpSym('gold')+'<b></b></span><button type="button" class="kplst-bereit" data-q="b" hidden></button><button type="button" class="kplst-zu" data-q="z" aria-label="Schließen" title="Schließen">'+(kpSym('kreuz')||'✕')+'</button></div>'+
        '<div class="kplst-info"></div><div class="kplst-karten kplst-'+R+'">'+K.map(k=>'<button type="button" class="kplst-k" data-q="'+esc(k[0])+'"><span class="kplst-em">'+k[1]+'</span><b>'+esc(k[2])+'</b><i></i><small></small></button>').join('')+'</div>';}
    const zb=this.leisteZeiger&&this.leisteZeiger.b,druck=zb&&zb.dataset?zb.dataset.q||'':'';
    const pauseS=st.pause>0?Math.ceil(st.pause/60):0,bereit=pauseS>0&&this.bereitW!==st.welle;
    const key=gold+'|'+arm+'|'+druck+'|'+pauseS+'|'+bereit+'|'+info+'|'+K.map(k=>k[3]+'~'+k[4]+'~'+k[5]+'~'+k[7]).join('|');
    if(key===this.leisteKey){if(el.hidden)el.hidden=false;return;}this.leisteKey=key;
    const bs=el.querySelectorAll('.kplst-k');
    K.forEach((k,n)=>{const b=bs[n];if(!b)return;const kl='kplst-k'+(k[5]?'':' aus')+k[7];
      if(b.className!==kl)b.className=kl;
      if(k[5])b.removeAttribute('aria-disabled');else b.setAttribute('aria-disabled','true');
      b.dataset.grund=k[5]?'':k[6];
      const i=b.querySelector('i'),s=b.querySelector('small');if(i.textContent!==k[3])i.textContent=k[3];if(s.textContent!==k[4])s.textContent=k[4];
      b.setAttribute('aria-label',k[2]+(k[3]?', '+k[3]:'')+', '+(k[4]==='✓'?'fertig':k[4])+'. '+k[8]);b.title=k[2]+': '+k[8];});
    const dk=druck&&K.find(k=>k[0]===druck),inf=el.querySelector('.kplst-info'),txt=dk?dk[2]+': '+dk[8]:info;
    if(inf&&inf.textContent!==txt)inf.textContent=txt;
    {const gb=el.querySelector('.kplst-gold b');if(gb&&gb.textContent!==String(gold))gb.textContent=String(gold);}   // Gold (Handy hoch: die Kopfzeile ruht)
    const bb=el.querySelector('.kplst-bereit');
    if(bb){bb.hidden=!bereit;const t=bereit?'▶ <span>Bereit</span> ('+pauseS+')':'';if(bb.innerHTML!==t){bb.innerHTML=t;bb.setAttribute('aria-label',bereit?'Bereit, die Welle kommt in '+pauseS+' s':'');}}   // Handy hoch: nur ▶ und Sekunden
    el.hidden=false;},
  leisteTipp(q,b){const st=this.st;if(!st||!this.lauf||this.over)return;const t=String(q).split(':'),art=t[0],id=t[1];
    this.leisteT=performance.now();
    if(art==='r'){if(this._marktNah&&!this.marktZu)this.marktReiter=id;else this.leisteReiter=id;this.leisteArm=null;Klang.tipp();this.leisteZeigen();return;}
    if(art==='z'){if(this._marktNah)this.marktZu=true;else this.leisteAuf=false;Klang.tipp();this.leisteZeigen();this.stand();return;}
    if(art==='b'){Klang.tipp();this.bereitW=st.welle;this.tu('b');this.leisteKey='';return;}
    const ich=st.w[myJid];if(!ich||!(art==='m'?kpMarktNah(st,ich):art==='k'?kpSachenOffen(st,myJid):kpAmKristall(st,ich)))return;
    if(art==='k'&&ich.items.includes(id)){const jetzt=performance.now();   // eigene Sache: erst der zweite Tipp verkauft
      if(jetzt-((this.leisteGekauft||{})[id]||-1e9)<1500)return;   // gerade gekauft: ein schneller Doppel- oder Dreifachtipp verkauft nicht
      if(this.leisteArm&&this.leisteArm.id===id&&jetzt<this.leisteArm.bis){this.leisteArm=null;Klang.tipp();this.tu('x',ich.items.indexOf(id));}
      else{this.leisteArm={id,bis:jetzt+3000};Klang.tipp();}
      this.leisteKey='';return;}
    if(b&&typeof b.getAttribute==='function'&&b.getAttribute('aria-disabled')==='true'){toast(b.dataset.grund||'Das geht gerade nicht.');return;}
    Klang.tipp();
    if(art==='k')(this.leisteGekauft=this.leisteGekauft||{})[id]=performance.now();
    if(art==='g')this.tu('g',[t.slice(2).join(':'),+id]);else if(art==='t')this.tu('t',0);else this.tu(art,id);
    this.leisteKey='';},
  ladenKnopf(){const st=this.st;if(!st)return;
    if(st.L.lauf){if(!this._kaufNah)return;this.leisteAuf=!this.leisteAuf;this.leisteT=performance.now();Klang.tipp();this.leisteZeigen();this.stand();return;}
    this.ladenZu=false;this.wahlZeigen();this.stand();},
  // Kaufkreis um den Kristall (gestrichelt wie beim Händler); heller, solange der eigene Held darin steht
  zeichneKaufKreis(x){const st=this.st;if(!st||!st.L.lauf||st.phase!=='spiel'||this.over||!(st.k>0))return;const nah=this._kaufNah,f=nah?'rgba(255,216,74,.8)':'rgba(255,216,74,.3)';
    x.save();x.setLineDash([3,5]);x.lineWidth=1.2;x.strokeStyle=f;x.beginPath();x.arc(KP_W/2,KP_H/2,KP_KAUF_R,0,7);x.stroke();x.setLineDash([]);
    if(typeof Sym!=='undefined'){x.fillStyle='rgba(7,11,24,.8)';x.beginPath();x.arc(KP_W/2,KP_H/2-KP_KAUF_R,7,0,7);x.fill();Sym.zeichne(x,'laden',KP_W/2,KP_H/2-KP_KAUF_R,9,f);}
    x.restore();},
  kaufen(){const st=this.st,t=performance.now();if(!st||!this.lauf||this.over||!kpHaendlerKann(st,myJid))return false;
    if(t-(this.kaufT||-1e9)<1500)return false;this.kaufT=t;Klang.tipp();this.tu('k',kpHaendler(st).ware);return true;},   // Doppeltipp: eine Anfrage
  // ── CP 0 · Bühne (Gewerk buehne, 17.12.) ──
  // Ruhig nach Systemwunsch (prefers-reduced-motion): kein Wachsen, kein Pulsieren, nur ein stehendes Leuchten
  ruhig(){return typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;},
  // Stufenaufstieg: jeder Held bekommt den Lichtimpuls, die eigene Meldung sammelt alle Stufen eines Zugs (300 ms)
  stufeAuf(j,stufe){const t=performance.now();(this.stufen=this.stufen||{})[j]={t,s:stufe,m:stufe===6||stufe===KP_STUFE_MAX};
    if(j!==myJid)return;(this.stufeBund=this.stufeBund||[]).push(stufe);
    if(!this.stufeUhr)this.stufeUhr=setTimeout(()=>{this.stufeUhr=0;const b=this.stufeBund||[];this.stufeBund=[];if(!b.length||game!==gKoop)return;
      const M=kpStufenText(b),st=this.st,lern=!!(st&&[0,1,2].some(f=>kpLernbar(st,myJid,f)));
      if(this.stufen[myJid])this.stufen[myJid].m=M.markant;
      if(M.markant&&Klang.stufeGross)Klang.stufeGross();else if(Klang.stufe)Klang.stufe();else Klang.punkt();   // Toene Tafel 66 (klang.js v16.68)
      toast(M.text+(lern?' Tippe ＋ zum Lernen.':''));},300);},
  zeichneBuehne(x,jetzt){
    const st=this.st,ruhig=this.ruhig();x.save();
    // Kristallzustand an der Mitte: feiner Ring, so weit gefüllt, wie der Kristall noch Leben hat
    const kq=Math.max(0,Math.min(1,st.k/st.kMax));
    x.lineWidth=2.5;x.lineCap='round';x.strokeStyle='rgba(180,147,255,.16)';x.beginPath();x.arc(KP_W/2,KP_H/2,KP_KR+14,0,7);x.stroke();
    if(kq>0){x.strokeStyle=kq>=1?'rgba(196,170,255,.4)':kq>0.5?'rgba(196,170,255,.85)':kq>0.25?'rgba(255,216,74,.85)':'rgba(255,138,106,.9)';   // heil: leise
      x.beginPath();x.arc(KP_W/2,KP_H/2,KP_KR+14,-Math.PI/2,-Math.PI/2+kq*Math.PI*2);x.stroke();}
    // Kristallzahl am Kristall (buehne2): nur die Zahl der Leben, den Anteil zeigt der Ring. Nie „von“: so sieht sie nie aus
    // wie die Welle (Pille oben links mit dem Wort „Welle“). Schrift mindestens 12,5 CSS-px, auch hochkant (Feld 346 px).
    // In der Heldenwahl nicht: sie schiene durch die Wahl-Ebene mitten in deren Text.
    if(st.phase!=='held'){const m=this.massstab||1,fs=Math.max(10,12.5/m),t=String(Math.max(0,Math.ceil(st.k))),ky=KP_H/2+KP_KR+14+fs*0.95+3;
      x.font='800 '+fs.toFixed(1)+'px system-ui';x.textAlign='center';x.lineJoin='round';x.lineWidth=fs*0.3;x.strokeStyle='rgba(7,11,24,.85)';
      x.strokeText(t,KP_W/2,ky);x.fillStyle=kq>0.5?'#e6dcff':kq>0.25?'#ffd84a':'#ff8a6a';x.fillText(t,KP_W/2,ky);
      this.kzEtikett={t,x:KP_W/2,y:ky,fs,b:x.measureText(t).width};}
    for(const j in st.w){const p=st.w[j];if(p.x==null)continue;
      // erschöpft: Rückkehr als sich schließender Ring um die Stelle, an der er fiel (Zahl steht schon in der Mitte)
      if(st.held&&p.tot>0){const ganz=20*60,q=Math.max(0,Math.min(1,1-p.tot/ganz));
        x.strokeStyle='rgba(255,255,255,.55)';x.lineWidth=2;x.beginPath();x.arc(p.x,p.y,KP_WR+5,-Math.PI/2,-Math.PI/2+q*Math.PI*2);x.stroke();continue;}
      // Stufenimpuls: goldener Lichtkreis, markant bei Stufe 6 und 15 (größer, länger, zweiter Ring)
      const S=this.stufen&&this.stufen[j];
      if(S){const dauer=S.m?1400:800,a=(jetzt-S.t)/dauer;
        if(a>=1)delete this.stufen[j];
        else{const r=ruhig?KP_WR+9:KP_WR+6+a*(S.m?34:22),al=ruhig?0.8*(a<0.85?1:(1-a)/0.15):1-a;
          x.globalAlpha=Math.max(0,al);x.strokeStyle='#ffd84a';x.lineWidth=S.m?4:3;x.shadowColor='#ffd84a';x.shadowBlur=ruhig?8:14;
          x.beginPath();x.arc(p.x,p.y,r,0,7);x.stroke();
          if(S.m&&!ruhig&&a>0.2){x.lineWidth=2;x.beginPath();x.arc(p.x,p.y,KP_WR+6+(a-0.2)*30,0,7);x.stroke();}
          x.shadowBlur=0;x.globalAlpha=1;}}}
    this.zeichneHeil(x,jetzt);
    // Erfahrung: nur am eigenen Helden und nur kurz nach einem Gewinn ein dünner Bogen bis zur nächsten Stufe
    const ich=st.w[myJid];
    if(ich&&ich.held&&ich.x!=null&&!(ich.tot>0)&&ich.stufe<KP_STUFE_MAX){const xp=ich.xp||0;
      if(this.xpAlt==null||xp<this.xpAlt)this.xpAlt=xp;
      if(xp>this.xpAlt){this.xpAlt=xp;this.xpT=jetzt;}
      const a=(jetzt-(this.xpT||-1e9))/700;
      if(a<1){const von=kpXpFuer(ich.stufe),bis=kpXpFuer(ich.stufe+1),q=Math.max(0,Math.min(1,(xp-von)/Math.max(1,bis-von)));
        x.globalAlpha=0.7*(1-a);x.strokeStyle='#ffe7a0';x.lineWidth=2;x.beginPath();x.arc(ich.x,ich.y,KP_WR+11,-Math.PI/2,-Math.PI/2+q*Math.PI*2);x.stroke();x.globalAlpha=1;}}
    // Erschöpfter Partner: kleiner Pfeil am eigenen Helden zeigt, wo er liegt (Rückkehrring und Sekunden stehen an seiner Stelle)
    if(ich&&ich.x!=null&&!(ich.tot>0))for(const j in st.w){const q=st.w[j];if(j===myJid||!st.held||!(q.tot>0)||q.x==null)continue;
      const w=Math.atan2(q.y-ich.y,q.x-ich.x),r=KP_WR+16,px=ich.x+Math.cos(w)*r,py=ich.y+Math.sin(w)*r;
      x.save();x.translate(px,py);x.rotate(w);x.globalAlpha=0.75;x.fillStyle=colorOf(j);x.strokeStyle='rgba(7,11,24,.8)';x.lineWidth=1;
      x.beginPath();x.moveTo(5,0);x.lineTo(-3,-4);x.lineTo(-1,0);x.lineTo(-3,4);x.closePath();x.fill();x.stroke();x.restore();}
    x.restore();},
  // ── CP 1 · Bühne (Gewerk buehne, 17.12., Bestellung B2 von kampf) ──
  // Schildschleimi: geschlossen ein kräftiger heller Bogen (±KP_SCHILD_WINKEL um s.blick) mit dunklem Rand, auch in Graustufen klar;
  // offen (nach dem Hieb, s.offen) kein Bogen mehr, dafür ein goldener Schein am Körper und ein gestrichelter Kreis: jetzt trifft alles voll.
  zeichneSchild(x,s){const W=typeof KP_SCHILD_WINKEL==='number'?KP_SCHILD_WINKEL:1.05,R=16;x.save();x.lineCap='round';
    if(s.offen>0){x.fillStyle='rgba(255,216,74,.24)';x.beginPath();x.arc(s.x,s.y,R-2,0,7);x.fill();
      x.strokeStyle='rgba(255,236,170,.8)';x.lineWidth=1.5;x.setLineDash([3,4]);x.beginPath();x.arc(s.x,s.y,R,0,7);x.stroke();x.setLineDash([]);}
    else{const b=s.blick;x.strokeStyle='rgba(10,14,28,.85)';x.lineWidth=8;x.beginPath();x.arc(s.x,s.y,R,b-W,b+W);x.stroke();
      x.strokeStyle='#e3ecff';x.lineWidth=4.5;x.beginPath();x.arc(s.x,s.y,R,b-W,b+W);x.stroke();
      x.fillStyle='#e3ecff';x.beginPath();x.arc(s.x+Math.cos(b)*(R+3),s.y+Math.sin(b)*(R+3),2.2,0,7);x.fill();}   // Buckel vorn
    x.restore();},
  // Spott: gestrichelte Linie vom gebundenen Gegner zum Helden, kleines Ausrufezeichen über dem Gegner; beim Ereignis ein Ring
  spottFarbe(){return (KP_HELDEN.schild&&KP_HELDEN.schild.farbe)||'#b8c4ff';},
  zeichneSpott(x,jetzt){const st=this.st,f=this.spottFarbe();x.save();
    st.s.forEach(s=>{const p=s.spJ!=null&&st.w[s.spJ];if(!p||p.x==null)return;
      x.strokeStyle=f;x.globalAlpha=0.75;x.lineWidth=2;x.setLineDash([4,4]);x.beginPath();x.moveTo(s.x,s.y);x.lineTo(p.x,p.y);x.stroke();x.setLineDash([]);
      x.globalAlpha=1;x.lineWidth=2.5;x.lineCap='round';x.beginPath();x.moveTo(s.x,s.y-27);x.lineTo(s.x,s.y-21);x.stroke();
      x.fillStyle=f;x.beginPath();x.arc(s.x,s.y-17.5,1.6,0,7);x.fill();});
    this.spottFx=(this.spottFx||[]).filter(o=>jetzt-o.t<380);
    this.spottFx.forEach(o=>{const a=(jetzt-o.t)/380;x.globalAlpha=1-a;x.strokeStyle=f;x.lineWidth=3;x.beginPath();x.arc(o.x,o.y,10+a*18,0,7);x.stroke();});
    x.restore();},
  // Grundtreffer je Held (Merkmale aus KP_HELDEN[h].a): Fläche, Sprungkette, kurzer Schlag, weiter Frostschuss, Heilimpuls
  zeichneZap(x,z,jetzt){const st=this.st,p=st.w[z.j];if(!p||p.x==null)return;const H=p.held&&KP_HELDEN[p.held],G=(H&&H.a)||{},a=1-(jetzt-z.t)/220;if(a<=0)return;
    x.save();x.globalAlpha=Math.max(0,a);x.lineCap='round';
    const linie=(ax,ay,bx,by,w,c)=>{x.strokeStyle=c;x.lineWidth=w;x.beginPath();x.moveTo(ax,ay);x.lineTo(bx,by);x.stroke();};
    if(G.flaeche){const h=z.n>0&&z.h;
      if(h){linie(h.x,h.y,z.x,z.y,1.5,'rgba(255,170,90,.8)');x.fillStyle='rgba(255,154,60,.45)';x.beginPath();x.arc(z.x,z.y,6+(1-a)*4,0,7);x.fill();}
      else{linie(p.x,p.y,z.x,z.y,4,'#ff9a3c');x.fillStyle='rgba(255,154,60,.35)';x.strokeStyle='#ffc078';x.lineWidth=2;
        x.beginPath();x.arc(z.x,z.y,10+(1-a)*(G.flaeche.r||30)*0.6,0,7);x.fill();x.stroke();}}
    else if(G.sprung){const v=z.n>0&&z.v,ax=v?v.x:p.x,ay=v?v.y:p.y,dx=z.x-ax,dy=z.y-ay,d=Math.hypot(dx,dy)||1,nx=-dy/d,ny=dx/d;
      x.strokeStyle='#ffe066';x.lineWidth=z.n?1.8:2.6;x.beginPath();x.moveTo(ax,ay);
      [0.25,0.5,0.75].forEach((t,i)=>x.lineTo(ax+dx*t+nx*(i%2?-4:4),ay+dy*t+ny*(i%2?-4:4)));x.lineTo(z.x,z.y);x.stroke();
      x.fillStyle='#fff6c0';x.beginPath();x.arc(z.x,z.y,2.5,0,7);x.fill();}
    else if(G.spott){const w=Math.atan2(z.y-p.y,z.x-p.x);linie(p.x,p.y,z.x,z.y,2,'rgba(220,228,255,.7)');
      x.strokeStyle='#e3ecff';x.lineWidth=3.5;x.beginPath();x.arc(z.x,z.y,11,w+Math.PI-0.9,w+Math.PI+0.9);x.stroke();}   // kurzer Schlag: Sichel vor dem Ziel
    else if(G.lang){linie(p.x,p.y,z.x,z.y,1.6,'#cfefff');x.strokeStyle='#e8f8ff';x.lineWidth=1.6;
      for(let i=0;i<3;i++){const w=i*Math.PI/3;x.beginPath();x.moveTo(z.x-Math.cos(w)*6,z.y-Math.sin(w)*6);x.lineTo(z.x+Math.cos(w)*6,z.y+Math.sin(w)*6);x.stroke();}}
    else if(G.heil){linie(p.x,p.y,z.x,z.y,2,'rgba(255,210,240,.75)');x.strokeStyle='#ffd2f0';x.lineWidth=2;x.beginPath();x.arc(z.x,z.y,5+(1-a)*9,0,7);x.stroke();}
    else{linie(p.x,p.y,z.x,z.y,2.5,H?H.farbe:colorOf(z.j));Bild.zeichne(x,'kp_zap',z.x,z.y,20,20);}
    x.restore();},
  // Heilung: grünes Plus steigt über dem geheilten Helden auf (auch Selbstheilung)
  zeichneHeil(x,jetzt){const st=this.st;this.heile=(this.heile||[]).filter(h=>jetzt-h.t<700);
    this.heile.forEach(h=>{const q=st.w[h.an];if(!q||q.x==null)return;const a=(jetzt-h.t)/700,y=q.y-KP_WR-16-a*10,c=4;
      x.save();x.globalAlpha=1-a*a;x.strokeStyle='rgba(7,11,24,.8)';x.lineWidth=5;x.lineCap='round';
      x.beginPath();x.moveTo(q.x-c,y);x.lineTo(q.x+c,y);x.moveTo(q.x,y-c);x.lineTo(q.x,y+c);x.stroke();
      x.strokeStyle='#3ddc97';x.lineWidth=2.6;x.beginPath();x.moveTo(q.x-c,y);x.lineTo(q.x+c,y);x.moveTo(q.x,y-c);x.lineTo(q.x,y+c);x.stroke();x.restore();});},
  // Ring des Ausholens (Z67): füllt sich ruhig im Uhrzeigersinn; ab zwei Dritteln zeigt ein dünner Kreis die Reichweite des Hiebs
  zeichneRing(x,s){const q=kpSwingQ(s);if(!(q>0.05))return;const boss=s.typ==='b',T=kpHiebTyp(s),rr=boss?(s.klein?24:32):T.r+5;
    x.save();x.strokeStyle='rgba(255,236,190,'+(0.3+0.6*q).toFixed(2)+')';x.lineWidth=boss?4:2.5;x.lineCap='round';
    x.beginPath();x.arc(s.x,s.y,rr,-Math.PI/2,-Math.PI/2+q*Math.PI*2);x.stroke();
    if(q>0.66){x.globalAlpha=Math.min(1,(q-0.66)*3)*0.85;x.lineWidth=boss?2:1.5;x.setLineDash(boss?[6,5]:[3,4]);x.beginPath();x.arc(s.x,s.y,kpHiebWeite(s)-KP_WR,0,7);x.stroke();}
    x.restore();},
  // Liegt der Kristall außerhalb der Sicht (Folgekamera), zeigt ein goldener Pfeil am Rand zu ihm (Plan CP 3)
  zeichneKristallPfeil(x){const [fx,fy]=this.zuSicht(KP_W/2,KP_H/2);if(fx>0.04&&fx<0.96&&fy>0.06&&fy<0.94)return;
    const sx=Math.max(0.05,Math.min(0.95,fx))*KP_W,sy=Math.max(0.08,Math.min(0.92,fy))*KP_H,w=Math.atan2(fy*KP_H-sy,fx*KP_W-sx);
    x.save();x.translate(sx,sy);x.rotate(w);x.fillStyle='#ffd84a';x.strokeStyle='rgba(7,11,24,.85)';x.lineWidth=1.8;
    x.beginPath();x.moveTo(12,0);x.lineTo(-7,-9);x.lineTo(-3,0);x.lineTo(-7,9);x.closePath();x.fill();x.stroke();x.restore();},
  zeichneNacht(x){
    const st=this.st,R=kpR(st),NW=R[2]-R[0],NH=R[3]-R[1];if(!this.nebel)this.nebel=document.createElement('canvas');
    if(this.nebel.width!==NW||this.nebel.height!==NH){this.nebel.width=NW;this.nebel.height=NH;}
    const n=this.nebel.getContext('2d');n.setTransform(1,0,0,1,0,0);n.globalCompositeOperation='source-over';n.clearRect(0,0,NW,NH);n.fillStyle='rgba(4,6,16,.78)';n.fillRect(0,0,NW,NH);
    n.setTransform(1,0,0,1,-R[0],-R[1]);   // Löcher in Weltkoordinaten
    n.globalCompositeOperation='destination-out';
    const loch=(px,py,r)=>{const g=n.createRadialGradient(px,py,r*0.55,px,py,r);g.addColorStop(0,'rgba(0,0,0,1)');g.addColorStop(1,'rgba(0,0,0,0)');n.fillStyle=g;n.beginPath();n.arc(px,py,r,0,7);n.fill();};
    for(const j in st.w){const p=st.w[j];if(p.x!=null&&!(p.tot>0))loch(p.x,p.y,150);}
    loch(KP_W/2,KP_H/2,60);
    x.drawImage(this.nebel,R[0],R[1]);
  },
  zeichneFx(x,jetzt){
    const st=this.st;this.fx=this.fx.filter(f=>jetzt-f.t<450);
    this.fx.forEach(({e,t})=>{const a=1-(jetzt-t)/450,p=st.w[e[1]],H=p&&p.held&&KP_HELDEN[p.held],farbe=H?H.farbe:'#fff';
      x.save();x.globalAlpha=Math.max(0,a);x.strokeStyle=farbe;x.fillStyle=farbe;x.lineWidth=3;
      if(e[0]==='blitz'&&p){x.strokeStyle='#fff6a0';x.beginPath();x.moveTo(e[2],e[3]-40);x.lineTo(e[2]+5,e[3]-20);x.lineTo(e[2]-4,e[3]-12);x.lineTo(e[2],e[3]);x.stroke();}
      else if(e[0]==='kblitz'){x.strokeStyle='#d9c2ff';x.lineWidth=2.5;x.beginPath();x.moveTo(KP_W/2,KP_H/2);x.lineTo((KP_W/2+e[1])/2+6,(KP_H/2+e[2])/2-6);x.lineTo(e[1],e[2]);x.stroke();}
      else if(e[0]==='gheil'){x.strokeStyle='#7dffb0';x.lineWidth=2.5;x.beginPath();x.arc(e[1],e[2],e[3],0,7);x.stroke();}   // Heiler: grüner Ring
      else if(e[0]==='spuck'){x.fillStyle='#b5e86a';x.strokeStyle='#b5e86a';x.lineWidth=3;x.beginPath();x.moveTo(e[1],e[2]);x.lineTo(e[3],e[4]);x.stroke();x.beginPath();x.arc(e[3],e[4],5,0,7);x.fill();}
      else if(e[0]==='weicht'){x.strokeStyle='#9ff3ea';x.lineWidth=2;x.setLineDash([3,4]);x.beginPath();x.moveTo(e[1],e[2]);x.lineTo(e[3],e[4]);x.stroke();x.setLineDash([]);}
      else if(e[0]==='wurf'){x.strokeStyle='#3ddc97';x.beginPath();x.arc(e[1],e[2],12*(2-a),0,7);x.stroke();}
      else if(e[0]==='fx'){const id=e[2];
        if(id==='frostlanze'){x.strokeStyle='#bfeaff';x.lineWidth=8*a+2;x.beginPath();x.moveTo(e[5],e[6]);x.lineTo(e[3],e[4]);x.stroke();}
        else if(id==='kettenblitz'){x.strokeStyle='#fff6a0';x.beginPath();e[3].forEach(([px,py],i)=>i?x.lineTo(px,py):x.moveTo(px,py));x.stroke();}
        else if(id==='sprung'){x.setLineDash([4,6]);x.beginPath();x.moveTo(e[5],e[6]);x.lineTo(e[3],e[4]);x.stroke();x.setLineDash([]);}
        else if(id==='grossfrost'){const R=kpR(st);x.fillStyle='rgba(190,235,255,.35)';x.fillRect(R[0],R[1],R[2]-R[0],R[3]-R[1]);}
        else if(id==='licht'){x.fillStyle='rgba(255,240,170,.25)';x.beginPath();x.arc(e[3],e[4],e[5],0,7);x.fill();}
        else{const r=(e[5]||30)*(1.15-a*0.15);x.beginPath();x.arc(e[3],e[4],r,0,7);x.stroke();
          if(id==='funkenwurf'||id==='funkenregen'){x.globalAlpha*=0.35;x.fill();}}}
      x.restore();});
  },
  zeichneGegner(x,s){
    const jetzt=performance.now(),a=kpArt(s);
    if(s.typ==='b'){                                  // Boss: großer Schleimi + Krone (Platzhalter bis zur Blender-Folge, Phase 4)
      const sg=s.klein?54:78;if(!Bild.bogen(x,'kp_schleimi3_bogen',s.x,s.y-sg*0.2,sg,sg,Math.floor(jetzt/110),6,12)){
        x.fillStyle='#2f8f5a';x.beginPath();x.ellipse(s.x,s.y,sg/3,sg/3.7,0,0,7);x.fill();}
      Saft.leucht(x,'#ffd84a',10,()=>{x.font=(s.klein?'14px':'18px')+' system-ui';x.textAlign='center';x.fillText('👑',s.x,s.y-sg*0.52);});
      const bw=s.klein?44:70;x.fillStyle='rgba(0,0,0,.5)';x.fillRect(s.x-bw/2,s.y+sg/3.5,bw,5);x.fillStyle='#ffd84a';x.fillRect(s.x-bw/2,s.y+sg/3.5,bw*Math.max(0,s.hp)/s.max,5);
    }else if(a==='g'){                                // Glied des Eiswurms
      x.fillStyle='#9fd6ff';x.beginPath();x.arc(s.x,s.y,10,0,7);x.fill();x.strokeStyle='#2a5f8a';x.lineWidth=2;x.stroke();
      x.fillStyle='rgba(0,0,0,.5)';x.fillRect(s.x-10,s.y+12,20,3);x.fillStyle='#ffd84a';x.fillRect(s.x-10,s.y+12,20*Math.max(0,s.hp)/s.max,3);
    }else{
      const gr={s1:1,s2:2,s3:3,f:1,p:3,t:2,h:2,j:2,a:2,x:2,y:2}[a]||1,kl=a==='f'?0.75:1,sb='kp_schleimi'+gr+'_bogen',sg=(9+gr*2)*3.2*kl;
      if(a==='f'){x.strokeStyle='rgba(255,240,140,.5)';x.lineWidth=2;for(let i=-1;i<=1;i++){x.beginPath();x.moveTo(s.x-12,s.y+i*4);x.lineTo(s.x-20,s.y+i*4);x.stroke();}}
      let ok=false;if(Bild.da(sb)){x.globalAlpha=s.hp<s.max?0.8:1;ok=Bild.bogen(x,sb,s.x,s.y-sg*0.18,sg,sg,Math.floor(jetzt/(a==='f'?50:85)+s.x*0.1),6,12);x.globalAlpha=1;}
      if(!ok){x.fillStyle=a==='a'?'#5fd0c8':a==='j'?'#ff7a59':a==='f'?'#e8d44a':a==='p'?'#7d8a7a':a==='t'?'#c06bd6':a==='h'?'#5b8ad6':a==='x'?'#9bd24a':a==='y'?'#7de0a8':gr>1?'#3aa86b':'#3ddc97';x.beginPath();x.ellipse(s.x,s.y,(9+gr*2)*kl,(7+gr*2)*kl,0,0,7);x.fill();
        x.fillStyle='#0b101c';x.beginPath();x.arc(s.x-3,s.y-1,1.6,0,7);x.arc(s.x+3,s.y-1,1.6,0,7);x.fill();}
      if(a==='p'){x.strokeStyle='#c9d1c4';x.lineWidth=3;x.beginPath();x.arc(s.x,s.y,14,Math.PI*1.1,Math.PI*1.9);x.stroke();}   // Panzerschale
      if(a==='t'){x.strokeStyle='#e9b6ff';x.lineWidth=1.5;x.beginPath();x.moveTo(s.x,s.y-10);x.lineTo(s.x,s.y+10);x.stroke();}  // Teiler: Naht
      if(a==='h'){x.strokeStyle='rgba(140,180,255,.45)';x.lineWidth=1;x.beginPath();x.arc(s.x,s.y,KP_HTYPEN.h.schutz,0,7);x.stroke();
        x.font='10px system-ui';x.textAlign='center';if(!(typeof Sym!=='undefined'&&Sym.zeichne(x,'schild',s.x,s.y-16,10,'#bfeaff')))x.fillText('🛡️',s.x,s.y-12);}
      if(a==='f'){x.strokeStyle='#ffe066';x.lineWidth=1.5;x.beginPath();x.arc(s.x,s.y,sg*0.32,0,7);x.stroke();}
      if(a==='a'){x.strokeStyle='#9ff3ea';x.lineWidth=2;x.beginPath();x.arc(s.x,s.y,12,Math.PI*0.15,Math.PI*0.85);x.stroke();   // Ausweicher: türkiser Bogen, zwei Winkel
        [-4,4].forEach(k=>{x.beginPath();x.moveTo(s.x+k-3,s.y-16);x.lineTo(s.x+k,s.y-13);x.lineTo(s.x+k+3,s.y-16);x.stroke();});}
      if(a==='y'){x.fillStyle='#ffffff';x.strokeStyle='#1f7a4a';x.lineWidth=1.5;x.beginPath();   // Heiler: weißes Kreuz über dem Kopf
        x.rect(s.x-2,s.y-21,4,11);x.rect(s.x-5.5,s.y-17.5,11,4);x.fill();x.stroke();x.strokeStyle='rgba(125,255,176,.45)';x.beginPath();x.arc(s.x,s.y,KP_HTYPEN.y.heilR,0,7);x.stroke();}
      if(a==='x'){const dK=Math.hypot(s.x-KP_W/2,s.y-KP_H/2),w=Math.atan2(KP_H/2-s.y,KP_W/2-s.x);   // Spucker: Maul zum Kristall; steht er, zeigt ein Strich die Bahn
        x.strokeStyle='#c8f060';x.lineWidth=2.5;x.beginPath();x.arc(s.x,s.y,14,0,7);x.stroke();x.fillStyle='#e6ffb0';x.beginPath();x.arc(s.x+Math.cos(w)*10,s.y+Math.sin(w)*10,4,0,7);x.fill();
        let hz=null,bd=KP_HTYPEN.x.ziel;for(const j in this.st.w){const p=this.st.w[j];if(p.x==null||p.tot>0||!p.held)continue;const d=Math.hypot(p.x-s.x,p.y-s.y);if(d<bd){bd=d;hz=p;}}
        if(hz){x.save();x.globalAlpha=0.55;x.strokeStyle='#c8f060';x.lineWidth=1.5;x.setLineDash([3,6]);x.beginPath();x.moveTo(s.x,s.y);x.lineTo(hz.x,hz.y);x.stroke();x.restore();}   // zielt auf einen Helden
        else if(dK<=KP_HTYPEN.x.fern+3){x.save();x.globalAlpha=this.ruhig()?0.8:0.55+0.25*Math.sin(jetzt/180);x.strokeStyle='#c8f060';x.lineWidth=2;x.setLineDash([5,5]);
          x.beginPath();x.moveTo(s.x+Math.cos(w)*12,s.y+Math.sin(w)*12);x.lineTo(KP_W/2-Math.cos(w)*KP_KR,KP_H/2-Math.sin(w)*KP_KR);x.stroke();x.restore();}}
      if(a==='j'){x.strokeStyle='#ff7a59';x.lineWidth=2;x.beginPath();x.arc(s.x,s.y,13,0,7);x.stroke();   // Jäger: orange Ring mit zwei Zacken
        x.fillStyle='#ff7a59';[-1,1].forEach(k=>{x.beginPath();x.moveTo(s.x+k*5,s.y-12);x.lineTo(s.x+k*9,s.y-19);x.lineTo(s.x+k*10,s.y-10);x.fill();});}
      if(s.max>4&&s.hp<s.max){x.fillStyle='rgba(0,0,0,.5)';x.fillRect(s.x-9,s.y+11,18,3);x.fillStyle='#3ddc97';x.fillRect(s.x-9,s.y+11,18*Math.max(0,s.hp)/s.max,3);}
    }
    if(s.eis>0){x.fillStyle='rgba(190,235,255,.45)';x.beginPath();x.arc(s.x,s.y,s.typ==='b'?30:12,0,7);x.fill();}
    else if(s.frost>0){x.strokeStyle='rgba(170,225,255,.9)';x.lineWidth=2;x.beginPath();x.arc(s.x,s.y,s.typ==='b'?30:13,0,7);x.stroke();}
    if(s.blick!=null)this.zeichneSchild(x,s);
  },
  onLeave(j){if(this.st)kpAbmelden(this.st,j);this.stand();},   // kpAbmelden parkt den Helden nur in Leveln mit Händler, kpWaechterNeu holt ihn mit Sachen und Gold zurück
  destroy(){if(this.raf)cancelAnimationFrame(this.raf);this.raf=0;clearInterval(this.takt);this.takt=0;
    const el=$('kp-wahl');if(el){el.hidden=true;el.innerHTML='';el.className='kpwahl';}
    const fb=$('kp-faeh');if(fb)fb.hidden=true;this.wahlKey='';this.knopfKey='';
    const hd=$('kp-haendler');if(hd)hd.hidden=true;this.haendlerKey='';this.kaufZeiger=null;this.kaufFenster(false);
    const ls=$('kp-leiste');if(ls)ls.hidden=true;this.leisteKey='';this.leisteBau='';this.leisteZeiger=null;this.leisteArm=null;this.leisteAuf=false;this._kaufNah=false;
    if(this.stick)this.stick.reset();kpJp.aus();this.rekVor=null;}
};
(function(){
  const cv=$('kp-cv');
  // v16.61 Joypad: Stick links lenkt (derselbe Vektor r wie WASD), die Daumen-Knöpfe 1 2 3 bleiben rechts.
  // Mit Stick läuft kein Finger mehr auf dem Feld: Er läge sonst auf dem eigenen Helden (Zero 16.12.).
  const g=$('g-koop');
  if(g&&typeof g.appendChild==='function'&&typeof document.createElement==='function'){
    const z=document.createElement('div');z.id='kp-stick';g.appendChild(z);
    gKoop.stick=kpJp.stick(z,{onVec:v=>{if(gameId!=='koop')return;const m=gKoop.mein,alt=m.r;
      if(v){m.r=v;m.z=null;gKoop.letzteR=v;}else m.r=kpTastenRichtung(gKoop.tasten);
      if(String(alt)!==String(m.r))gKoop.eingabe();}});
    kpJp.beiWechsel(()=>{if(game===gKoop)gKoop.hinweis();});}
  // CP 0: Kopfzeile (#kp-stand) und Hinweis (#kp-hint) wandern in die Bühne; dort liegen sie absolut über bzw. unter dem
  // Feld (g_koop.css). So kann keine Anzeige das Feld verschieben. Nur mit echtem DOM (Node-Suiten laden mit Attrappen).
  {const bu=cv&&cv.parentNode,kopf=$('kp-stand'),hint=$('kp-hint');
    if(bu&&typeof bu.insertBefore==='function'&&kopf&&hint&&kopf.parentNode){bu.insertBefore(kopf,cv);bu.appendChild(hint);}}
  // Stufe 3: Kaufkarte des Händlers, vor der Wahl-Ebene (die Wahl deckt sie zu)
  {const bu=cv&&cv.parentNode,w=$('kp-wahl');if(bu&&w&&typeof bu.insertBefore==='function'&&typeof document.createElement==='function'){
    const h=document.createElement('div');h.id='kp-haendler';h.className='kphd';h.hidden=true;h.setAttribute('role','group');h.setAttribute('aria-label','Händler');bu.insertBefore(h,w);
    // Stufe 4.2: Leiste am Kristall, ebenfalls vor der Wahl-Ebene
    const l=document.createElement('div');l.id='kp-leiste';l.className='kplst';l.hidden=true;l.setAttribute('role','group');l.setAttribute('aria-label','Am Kristall kaufen');bu.insertBefore(l,w);}}
  const setz=e=>{if(gameId!=='koop')return;if(e.pointerType!=='mouse'&&kpJp.an())return;const b=cv.getBoundingClientRect();
    gKoop.mein.z=gKoop.ausSicht((e.clientX-b.left)/b.width,(e.clientY-b.top)/b.height);gKoop.mein.r=null;gKoop.eingabe();e.preventDefault();};
  cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);setz(e);});
  // Z42: Die Maus lenkt nur mit gedrückter Taste. Vorher folgte der Held jeder Mausbewegung, auch auf dem Weg zu einem Knopf.
  cv.addEventListener('pointermove',e=>{if(e.buttons||(e.pointerType!=='mouse'&&e.pressure>0))setz(e);});
  [1,2,3].forEach(i=>{const b=$('kp-f'+i);if(b)b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();gKoop.taste(i-1);});});
  // Tastatur (Z42): WASD/Pfeile laufen (mehrere zugleich = schräg), 1/2/3 und Q/E/R Fähigkeiten, Leertaste/Enter bereit, B Laden
  const aktiv=()=>gameId==='koop'&&game===gKoop&&!!gKoop.st&&!gKoop.over;
  const fremd=e=>{const t=e.target,n=t&&t.tagName;return e.ctrlKey||e.metaKey||e.altKey||n==='INPUT'||n==='TEXTAREA'||n==='SELECT'||!!(t&&t.isContentEditable);};
  const richtung=()=>{const alt=gKoop.mein.r,r=kpTastenRichtung(gKoop.tasten);
    if(r){gKoop.mein.r=r;gKoop.mein.z=null;}else gKoop.mein.r=null;   // losgelassen: Held bleibt stehen
    if(String(alt)!==String(gKoop.mein.r))gKoop.eingabe();};
  addEventListener('keydown',e=>{if(!aktiv()||fremd(e))return;const k=String(e.key||'').toLowerCase();
    if(!gKoop.tastatur){gKoop.tastatur=true;gKoop.hinweis();gKoop.knopfKey='';gKoop.wahlKey='';gKoop.knoepfe();gKoop.wahlZeigen();}
    if(KP_TASTEN_LAUF[k]){e.preventDefault();if(!gKoop.tasten.has(k)){gKoop.tasten.add(k);richtung();}return;}
    if(e.repeat)return;
    if(k==='k'&&kpHaendlerNah(gKoop.st,gKoop.st.w[myJid])){e.preventDefault();gKoop.kaufen();return;}   // Stufe 3: Kauf per Taste K, nur am Händler
    if(k in KP_TASTEN_FAEH){e.preventDefault();gKoop.taste(KP_TASTEN_FAEH[k]);return;}
    const st=gKoop.st,knopf=e.target&&e.target.tagName==='BUTTON';
    if((k===' '||k==='enter')&&!knopf&&gKoop.lauf&&kpLadenOffen(st)){e.preventDefault();gKoop.bereitW=st.welle;gKoop.leisteKey='';gKoop.bereitTippen();return;}
    if(k==='b'&&gKoop.lauf&&st.L.lauf){e.preventDefault();gKoop.ladenKnopf();return;}   // Stufe 4.2: B öffnet und schließt die Karten am Kristall
    if(k==='b'&&gKoop.lauf&&kpLadenOffen(st)){e.preventDefault();gKoop.ladenZu=!gKoop.ladenZu;gKoop.wahlZeigen();gKoop.stand();}});
  addEventListener('keyup',e=>{const k=String(e.key||'').toLowerCase();if(gKoop.tasten.delete(k))richtung();});
  addEventListener('blur',()=>{if(gKoop.tasten.size){gKoop.tasten.clear();richtung();}});
})();

// CP 0: Meldung zum Stufenaufstieg. Mehrere Stufen in einem Zug ergeben eine Meldung; Stufe 6 und 15 sind markant.
function kpStufenText(stufen){const s=stufen.filter(Number.isFinite);if(!s.length)return {text:'',markant:false};
  const hoch=Math.max(...s),tief=Math.min(...s),markant=s.some(n=>n===6||n===15);
  const kopf=hoch===tief?'Stufe '+hoch+'!':'Stufe '+tief+' bis '+hoch+'!';
  const extra=s.includes(15)?' Höchste Stufe!':s.includes(6)?' Die große Fähigkeit ist frei.':'';
  return {text:'⬆ '+kopf+extra,markant};}
registerGame('koop',gKoop);
// ── Bot (v16.36 aus solo.js hierher verlegt; gehört dem Gewerk `kristall`) ──
// Phase 2b: spielt einen Helden wie ein Mitspieler über die echten Pfade (botRt): wählt einen ergänzenden Helden,
// lernt Punkte (1 → groß → 2), kauft nach fester Liste, zahlt in die Kristall-Kasse ein, tippt „bereit“, zündet
// Fähigkeiten (kpBotAktionen) und verteilt sich auf die Tore (kpBotZiel). Tore öffnet der Bot in der App nicht: das
// entscheidet das Kind (Z37). Stufe des Kaders: Reaktionszeit und Klugheit (botP, botKlug).
function botKoop(t){
  const m=botMerk,st=gKoop.st;
  if(!gKoop.lauf||gKoop.over||!st||!st.w.bot)return;
  if(m.kpT&&t-m.kpT<Math.max(80,botP().sternMs/2))return;m.kpT=t;
  if(st.phase==='held'){if(!st.w.bot.held)botRt({t:'kh',h:kpBotHeld(st,'bot')});return;}
  const klug=botKlug(),z=kpBotZiel(st,'bot',klug);
  kpBotAktionen(st,'bot',klug,'min').forEach(([a,w])=>botRt(a==='l'?{t:'kl',f:w}:a==='k'?{t:'kk',g:w}:a==='a'?{t:'ka',a:w}:
    a==='t'?{t:'kt',i:w}:a==='b'?{t:'kb'}:{t:'kf',f:w,z}));
  botRt({t:'ki',z});
}
