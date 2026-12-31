/* ═ Kristallwacht · Daten (Datei 1 von 8, Reihenfolge in build.py JS_ORDER). Konstanten, Sachen, Stärken, Gegnerarten, Stufen, Wellen-Muster, Level, kleine Helfer.
   Rein: kein DOM, kein Netz, kein Spielzustand außerhalb von st. Node-Proben lesen alle Teile über _tests/_koop_quelle.js. */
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
  KP_AUSZEIT=1200,KP_JAGD=170,KP_TOR_MAX=8,KP_TOR_BONUS=0.1,KP_ZELLE=16,KP_START_R=110,KP_MAXGEGNER_B=240,KP_JAGD_WACHS=0.8,KP_UEBER=400,KP_TOR_ZOLL=10,KP_UNM_HP=0.85,KP_HART_HP=0.98,KP_NORM_HP=1.05,KP_HART_K=23,KP_LEBEN_VIER=1.27,KP_BOSS_VIER=1.8,KP_TEILBOSS_K=3,KP_TEIL_TEMPO=1.3,KP_W18_N=24,KP_W18_HP=0.5,KP_LEBEN_SOLO=0.95,KP_BOSS_SOLO=0.5;   // allein (nur Simulation, Meister-Bot Z47)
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
  eis:{em:'❄️',name:'Eiswächterin',farbe:'#8fd8ff',rolle:'Kontrolle',wesen:'ruhig, plant voraus',
    a:{sch:1.1,r:80,cd:42,lang:60},                       // CP 1: große Reichweite, Frost erneuert seine Dauer (stapelt nicht)
    f:[{id:'frostlanze',em:'🧊',name:'Frostlanze',txt:'Linie, friert ein',cd:600,sch:[8,12,16],eis:90,lang:150,breit:16},
       {id:'eisfeld',em:'❄️',name:'Eisfeld',txt:'Feld macht langsam',cd:960,r:60,dauer:[180,240,300]},
       {id:'grossfrost',em:'🌨️',name:'Großer Frost',txt:'friert alle ein',cd:4500,eis:[180,240,300]}]},
  kette:{em:'🔗',name:'Kettenkapitän',farbe:'#ffe066',rolle:'Schwärme',wesen:'witzig, schnell',
    a:{sch:0.9,r:65,cd:24,sprung:[0.7,0.4]},              // CP 1: schnell, zwei Sprünge über verschiedene Ziele, der zweite schwächer
    f:[{id:'kettenblitz',em:'⚡',name:'Kettenblitz',txt:'springt von Gegner zu Gegner',cd:540,sch:[5,7,9],spr:[4,5,6],r:60},
       {id:'sprung',em:'💨',name:'Sprung',txt:'springt weit',cd:[720,600,480],weit:120},
       {id:'gewitter',em:'⛈️',name:'Gewitter',txt:'Blitze auf alle',cd:4200,dauer:480,takt:30,sch:[8,10,12]}]},
  schild:{em:'🛡️',name:'Schildträgerin',farbe:'#b8c4ff',rolle:'Schutz',wesen:'ruhig, beschützt',
    a:{sch:1.25,r:40,cd:30,spott:1},                       // CP 1: kurz und schnell, der Grundtreffer bindet einen Gegner (Spott)
    f:[{id:'schildstoss',em:'🛡️',name:'Schildstoß',txt:'schiebt zurück',cd:540,sch:[6,10,14],r:50,weit:40},
       {id:'kristallschild',em:'💠',name:'Kristallschild',txt:'Kristall unverwundbar',cd:1800,dauer:[240,300,360]},
       {id:'bollwerk',em:'🧱',name:'Bollwerk',txt:'hält Gegner fest',cd:3600,r:70,dauer:[360,420,480]}]},
  laterne:{em:'🏮',name:'Laternenkind',farbe:'#ffd2f0',rolle:'Hilfe und Gold',wesen:'neugierig, hilft',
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
  eiswind: {em:'🏹',name:'Eiswind-Bogen', txt:'Aus Fernrohr, Klinge und Amulett. Jeder 5. Angriff löst eine Frostwelle aus.',preis:0,rezept:1},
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
const KP_REZEPTE={donner:{aus:['ring','klinge','laterne2']},phoenix:{aus:['ring','amulett','laterne2']},eiswind:{aus:['fernrohr','klinge','amulett']}};
const KP_EISWIND={jede:5,r:48,sch:0.5,frost:90};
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
  kaelte: {em:'🧊',name:'Kälte-Aura', txt:'Gegner nah am Kristall langsamer, ab Stufe 3 mit Eiswelle',preis:[150,300,500],r:[90,110,130],wert:[0.25,0.35,0.45]},
  quelle: {em:'💧',name:'Heilquelle', txt:'Helden nah am Kristall heilen',preis:[150,300,500],r:110,wert:[4,7,11]},
  blitz:  {em:'🔮',name:'Kristallblitz',txt:'Kristall trifft Gegner in der Nähe',preis:[200,450,800],r:110,wert:[5,10,16],takt:60},
  leben:  {em:'💗',name:'Heldenleben',txt:'alle Helden mehr Leben',preis:[60,150,280],wert:[60,120,180]},   // Z67: Leben-Kauf lohnt
  haut:   {em:'💎',name:'Kristallhaut',txt:'Kristall +3 Leben (immer wieder)',preis:n=>120+60*n,wieder:12},
};
// Eiswelle (Kälte-Aura Stufe 3): alle takt Schritte einer Welle friert ein, was in der Aura + weit px steht; Bosse werden nur langsam
const KP_EISWELLE={ab:3,takt:600,weit:25,eis:55};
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
  d: {hp:14,xp:13,gold:7,dps:3, k:1,r:10,v:0.8,trommel:65,takt:1.35},   // Trommler (Z123, ab Hart): Gegner in trommel px laufen und schlagen × takt (nicht er selbst, keine Bosse)
  w: {hp:12,xp:13,gold:7,dps:3, k:1,r:9, v:0.85,fluch:75,lahm:1.6},     // Hexer (Z123, ab Hart): Helden in fluch px warten × lahm bis zum nächsten Angriff
  c: {hp:1,xp:0,gold:0,dps:0,k:0,r:13},                          // Abbild am Altar (koop_altar.js)
  u: {hp:1,xp:0,gold:0,dps:0,k:0,r:30},                          // Riese der Überlebensprobe, unbesiegbar
  n: {hp:70,xp:0,gold:0,dps:0,k:0,r:15},                          // Nest vor einem Tor (koop_altar.js)
  g: {hp:120,xp:15,gold:8,dps:10,k:1,r:10,glied:1},             // Glied des Eiswurms (Phase 3: k 2 → 1, 8 Glieder × 2 = 16 ≥ Kristall 15 war eine Wand)
  b: {hp:400,xp:120,gold:60,dps:12,k:5,r:26},                   // Boss (Leben aus der Welle)
};
// Absicht je Art (Z43): jagd = Jäger, sonst Kristall-Läufer. Jäger schalten um: nächster lebender Held in KP_JAGD px,
// sonst zum Kristall. Läufer schaden Helden nur im Vorbeigehen (Berührung), Jäger bleiben am Helden und greifen an.
const KP_MIX_LISTE=['s1','s2','s3','f','p','t','h','j','a','r','x','y','d','w'];
// Schlaue Gegner (Zero 22.12., Z123: „die Schwierigkeit kommt hauptsächlich davon, dass die Gegner schlauer sind“).
// Alle Stufen haben etwa gleich starke Gegner (hp in KP_STUFEN), sie unterscheiden sich in der Schläue. Gemessen und verworfen: durch die Lücke
// kommen und Helden umgehen (beides macht es leichter, _arbeit/haerte/HAERTE.md). Je Stufe in KP_STUFEN.klug:
//   rudel   Reichweite-Faktor der Jäger; sie gehen gemeinsam auf den angeschlagensten Helden (unter KP_RUDEL_AB Leben), sonst jeder auf den nächsten
//   rueck   angeschlagene Gegner (Lebensanteil unter rueck) laufen zum nächsten Heiler, bis sie wieder über KP_RUECK_SATT sind
//   ruecken Schildschleimis: Schaden von hinten × ruecken · deckung: Schaden an Gegnern, die ein zugewandtes Schild deckt, × deckung
//   boss    Schritte zwischen zwei Brocken eines Bosses auf den nächsten Helden; unter halbem Leben Wut: KP_BOSS_WUT mal so schnell, doppelt so oft
//   mix     zusätzliche Arten in gewöhnlichen Wellen ab KP_DRUCK_AB (r Schildschleimi, d Trommler, w Hexer)
const KP_BOSS_WUT=1.3,KP_BOSS_BROCKEN=0.3,KP_BOSS_BROCKEN_R=30,KP_BOSS_BROCKEN_WEIT=230,KP_RUDEL_AB=0.6,KP_RUECK_SATT=0.75,KP_RUECK_WEIT=170,KP_DECK_WEIT=34;
const kpKlug=st=>(st.L.stufeDaten&&st.L.stufeDaten.klug)||null;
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
  h:{r:9,k:12,t:120},j:{r:14,k:14,t:90},g:{r:10,k:12,t:120},b:{r:34,k:28,t:190},a:{r:6,k:9,t:100},r:{r:7,k:12,t:110},d:{r:5,k:7,t:120},w:{r:5,k:7,t:120},c:{r:20,k:0,t:75},u:{r:26,k:0,t:70},n:{r:0,k:0,t:80}};
// Allein (Zero 16.12., Solo ohne Bot): eigene Stellschrauben für ein Kind allein, gemessen mit `_tests/koop_sim.js` (Team allein).
//   KP_SKALA_SOLO Gegnerzahl der Lernkarten · KP_LEBEN_LK_SOLO Gegnerleben in Lernkarten und Wilder Wache · KP_WILD_SOLO Gegnerzahl
//   der Wilden Wache · Belagerung: KP_LEBEN_SOLO × Stufe.solo (Unmöglich bleibt bei KP_LEBEN_SOLO, Z47 Meister allein).
const KP_SKALA_SOLO=0.4,KP_LEBEN_LK_SOLO=0.58,KP_BOSS_LK_SOLO=0.25,KP_WILD_SOLO=0.45,KP_WILD_JAGD=0.15,KP_NORM_SOLO=0.225,KP_HART_SOLO=0.92,KP_LK_ZWEI=1.1;   // KP_LK_ZWEI (CP 1): Gegnerleben der Lernkarten zu zweit
const kpSkala=n=>[KP_SKALA_SOLO,1,1.25,1.5][Math.max(1,Math.min(4,n))-1];   // Gegner je Welle nach Spielerzahl (ENTWURF §4)
const KP_UNM_VIER=1.05;
// Feste Karte (Zero 22.12., Z122): Die Belagerung ist für KP_WELT Spieler gebaut und für jede Spielerzahl gleich. st.nW trägt diese Zahl
// (Tore, Gegnerleben, Bosse, Gegnermischung, Kassenpreis); st.nSp zählt die Spieler. Andere Level: st.nW = Spielerzahl wie bisher.
const KP_WELT=4;
const kpLebenSkala=(n,L)=>n>=4&&L&&L.stufeDaten&&L.stufeDaten.vier?KP_LEBEN_VIER*L.stufeDaten.vier:n<=1?(L&&L.belagerung?KP_LEBEN_SOLO*((L.stufeDaten&&L.stufeDaten.solo)||1):KP_LEBEN_LK_SOLO):
  [KP_LEBEN_SOLO,L&&!L.belagerung&&!L.wild?KP_LK_ZWEI:1,1.1,KP_LEBEN_VIER][Math.max(1,Math.min(4,n))-1];   // Phase 3: zu viert 1,2 → KP_LEBEN_VIER
const kpBossSkala=n=>[KP_BOSS_SOLO,1,1.4,KP_BOSS_VIER][Math.max(1,Math.min(4,n))-1];   // Phase 3: zu viert 1,8 → KP_BOSS_VIER (Wand Welle 18)
// ── Tore (Z37/Z41): acht Eingänge am Rand; die Gegner laufen von dort frei über das Feld.
//    Lernkarten: Zahl der Tore je Level ([Tor, ab so vielen Spielern], es zählt nur die Anzahl). Belagerung: die Spieler öffnen sie selbst.
//    Zero 16.12. („die sollen nicht fest bleiben … sie können zufällig von jeder seite kommen“): Die ZAHL der offenen Tore
//    bestimmt die Gegnermenge, die LAGE würfelt der Host zu Beginn jeder Pause neu aus den acht Plätzen (L.torPool: nur diese; heute nutzt kein Level ihn, Zero 16.12. „überall immer“).
const KP_TORE=[[130,6],[350,6],[474,90],[474,230],[350,314],[130,314],[6,230],[6,90]];
const KP_TOR_FOLGE=[0,4,2,6,1,5,3,7];               // Mindest-Tore: gegenüberliegend verteilt (Prüfstände, die Tore von Hand setzen)
// Zufall im Zustand (gesät): Torlage und „ein Tor mehr“ ohne eigenen Zufallsparameter, in der Simulation wiederholbar
function kpZufall(st){let t=st.saat=(st.saat+0x6D2B79F5)|0;t=Math.imul(t^t>>>15,1|t);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;}
const kpTorPool=st=>st.L.torPool||KP_TORE.map((_,i)=>i);
// Neue Lage für n Tore: n verschiedene Plätze aus dem Pool, zufällige Reihenfolge (Boss-Tor und Bot-Verteilung folgen ihr)
// Reicht der Pool nicht für mehr als n Plätze (I-3 zu dritt: 4 Tore, 4 Plätze), würfelt die Lage aus allen acht, sonst stünde sie fest
function kpToreWuerfeln(st,n){let pool=kpTorPool(st).slice();if(pool.length<=n)pool=KP_TORE.map((_,i)=>i);const aus=[],voll=pool.slice();n=Math.max(0,n);
  while(aus.length<n){if(!pool.length)pool=voll.slice();aus.push(pool.splice(Math.floor(kpZufall(st)*pool.length),1)[0]);}   // mehr Tore als Plätze: ein Platz trägt mehrere (Z122)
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
  normal:    {name:'Normal',    nester:1,hp:KP_NORM_HP,n:0.9, k:25,tempo:0.95,solo:KP_NORM_SOLO,schildVorn:0.5,klug:{rudel:1.3,boss:170}},
  hart:      {name:'Hart',      nester:2,w18:KP_W18_HP,hp:KP_HART_HP,n:1.0, k:KP_HART_K,tempo:1,solo:KP_HART_SOLO,schildVorn:0.25,klug:{rudel:1.6,boss:160,rueck:0.4,ruecken:1.5,deckung:0.6,mix:{r:.05,d:.03,w:.03}}},
  unmoeglich:{name:'Unmöglich', nester:2,hp:KP_UNM_HP, n:1.05,k:15,tempo:1.08,schildVorn:0.25,vier:KP_UNM_VIER,klug:{rudel:2,boss:130,rueck:0.5,ruecken:1.5,deckung:0.5,mix:{r:.08,d:.05,w:.05}}},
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
  return {id:'B-'+stufe,altIndex:-1,rekord:'welle_'+stufe,rekordText:n=>n>24?'geschafft':'Welle '+n+' von 24',name:'Belagerung: '+S.name,text:{normal:'24 Wellen und vier Bosse',hart:'24 Wellen, stärkere Gegner',unmoeglich:'Das schafft fast niemand'}[stufe],kapitel:'Die große Belagerung',farbe:'#3a1f5c',helden:1,laden:1,
    belagerung:1,stufe,stufeDaten:S,kristall:S.k,tempo:0.42*S.tempo,hpF:S.hp,nF:S.n,takt:30,trupp:3,spawnDauer:36,pause:1200,maxGegner:KP_MAXGEGNER_B,
    torWahl:1,jeTor:1,lauf:1,markt:KP_MARKT,fels:KP_FELS_BELAGERUNG,wachsen:1,wellen:kpBelagerungWellen(stufe),ohneSterne:1,ziel};
}
// ── Level: Belagerung (Normal, Hart, Unmöglich) · Wilde Wache · Heldenprobe · Probespiel. Die Lernkarten der Kapitel I
//    und II sind entfernt (Zero 21.12.: „veraltet, tragen nicht mehr“); damit sind alle Helden von Anfang an frei.
//    ziel: Zielwerte der Suiten (Siegquote als Anteil, Dauer-Median in s) · Solo = Kind-Modell + Pieps.
const KP_LEVEL=[
  // Zielwerte (Zero 22.12., Z123): vier sehr starke Spieler (4 × Omega) gewinnen Normal um 50 %, Hart um 20 %, Unmöglich um 5 %.
  //   Die Karte ist für vier gebaut und für jede Spielerzahl gleich (Z122): zu acht leichter, zu zweit oder allein die Kür.
  kpBelagerung('normal',    {stark4:[0.38,0.62],dauer:[900,1500]}),
  kpBelagerung('hart',      {stark4:[0.1,0.3],dauer:[900,1500]}),
  kpBelagerung('unmoeglich',{stark4:[0.01,0.12],dauer:[900,1500]}),
  {id:'W',altIndex:-1,name:'Wilde Wache',text:'Fünf Wellen zum Warmwerden',kapitel:'Freies Spiel',farbe:'#1a1440',wild:1,helden:1,laden:1,hpF:0.2,pause:600,ohneSterne:1,
   ziel:{allein:[0.6,1],solo:[0.6,1],still:[0,0.10],dauer:[45,300]}},
  // Heldenprobe (CP 1): Schildschleimis nur hier, nicht in Belagerung und Kampagne (Härte unverändert). Alle Helden wählbar.
  // Letzter Eintrag (Orchestrator 17.12. 03:50): alle älteren Level behalten ihren Index, alte Fassungen laden kein falsches Level.
  {id:'P',altIndex:-1,name:'Heldenprobe',text:'Drei Wellen mit Schildschleimis',kapitel:'Heldenprobe',farbe:'#2b3a4f',probe:1,alleHelden:1,helden:1,laden:1,ohneSterne:1,tempo:0.4,takt:60,trupp:2,spawnDauer:20,hpF:1.3,kristall:15,pause:600,
   lehre:'Schildschleimis tragen vorn ein Schild. Triff sie von der Seite oder gleich nach ihrem Hieb.',
   tore:[[0],[4]],
   // feste Gruppe: Welle 1 und 2 nur Schildschleimis, Welle 3 mit Schleimis und Jägern (Spott ausprobieren)
   wellen:[{n:4,mix:{r:1}},{n:6,mix:{r:1}},{n:8,mix:{s1:.3,r:.5,j:.2}}],
   ziel:{allein:[0.6,1],solo:[0.6,1],still:[0,0.3],dauer:[60,300]}},
  // Probespiel (Stufe 3, Zero 17.12.: „du kannst die nächste Ausbaustufe starten“): sechs Wellen auf der heutigen Karte, Index 13.
  //   start: Sachen, die jeder Held mitbringt (zwei Teile des Rezepts) · haendler: steht nach Welle ab bis zum Ende von Welle bis bei (x,y),
  //   verkauft ware für preis; wer rezept.aus hat, bekommt rezept.wird · Wellen: zange = zwei gegenüberliegende Tore, die zugleich schicken,
  //   rueck = wer draußen steht, muss zurück · toreN = Torzahl ab dieser Welle · lehre = ein Satz je Welle für die Bühne.
  {id:'PS',altIndex:-1,name:'Probespiel',text:'Sechs Wellen, ein Händler kommt',kapitel:'Probespiel',farbe:'#3d2b14',probe:1,probespiel:1,alleHelden:1,helden:1,ohneSterne:1,tempo:0.45,takt:50,trupp:2,spawnDauer:22,hpF:1.0,skala:[0.4,0.85,1.5,2.6],kristall:15,pause:420,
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
const KP_ALT={id:'alt',name:'Wilde Wache',wild:1};   // ohne Level (Prüfstand): Wächter-Regeln von v16.18
function kpWellenGroesse(w,n){return Math.round((4+3*w)*(0.35+0.37*n)*(n<=1?KP_WILD_SOLO:1));}
function kpWellenZahl(L){return L.wild?KP_WELLEN:L.wellen.length;}
