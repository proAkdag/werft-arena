/* ═ stern.js · Teil 1 von 4 aus stern.js (Z109): Kennwerte und Leveldaten
   Nur verschoben, nicht geändert; Reihenfolge in build.py JS_ORDER. */
/* ════════════════ SPIEL 6 · STERNENFLUG (2–4 · Koop) ════════
   RICHTUNGS-ROLLEN (User-Spec): 2 Sp. → einer ↔, einer ↕ · 3 Sp. → Kapitän ↔ + je ▲/▼ ·
   4 Sp. → jeder GENAU EINE Richtung. Steuerung = Druck (−1/0/+1), Host summiert Kräfte.
   Bereit-Schritt vor jedem Flug — Countdown erst, wenn ALLE bestätigt haben.
   v16.38 KAMPAGNE (Gewerk `stern`, Entwurf `_arbeit/stern/ENTWURF.md`, Zero Z6/Z9–Z12):
   Level stehen in SF_LEVEL (Daten), die Logik ist rein (sfNeu/sfSchritt, Host rechnet damit,
   die Balancing-Suite `_tests/stern_kampagne_test.js` auch). Drei Arten:
   P = Parcours in der Röhre (gebaute Strecke, Ziel, Goldringe) · M = Mission im offenen Raum,
   von oben gesehen (Z9), ohne Gleiten (Z10) · E = der frühere Endlosflug, Tempo gedeckelt (Z11).
   Richtungen bleiben bildschirmfest: ▲ heißt immer „nach oben auf dem Bildschirm“.
   Phase 3 (16 Level + Endlosflug): Röhre mit bewegten Toren, Asteroiden, Schild-Kapseln und
   Schwarzen Löchern; offener Raum mit Seil (2 Kisten), Asteroiden, Astronauten, Sog und Kometen.
   Z12: ab L7 (L.halbzeit) startet ein Flug mit 0 Schilden am Halbzeit-Tor neu, statt zu enden.
   Alles Bewegte ist eine Funktion der Strecke s (Röhre) bzw. der Levelzeit f (Raum):
   Host und Gäste rechnen dieselben Bahnen, über die Leitung geht nur der Zustand. */

// ── Kennwerte ──
const SF_TOR_Z=26, SF_TOL=6;                 // Tor zählt bei z ≤ 26, Rand ±6 (wie seit v1.4)
const SF_E_TAKT=[0.95,0.42,0.025],SF_E_WEIT=0.72,SF_E_ERSTES=520;   // Endlosflug: Abstand zweier Tore in s [am Anfang, mindestens, je Tor weniger] · Weg zum nächsten Tor als Anteil des Möglichen · erstes Tor
const SF_V_ROEHRE=4.4, SF_V_RAUM=2.6;        // Schiff je Frame und Achse (Röhre wie bisher, Raum ruhiger, Entwurf §2)
const SF_SICHT=480;                          // Missionen: sichtbare Welt 480 × 480 auf der 320er-Leinwand (Entwurf §3)
const SF_HALTEN=48, SF_HALTEN_ASTRO=36;      // 0,8 s über der Kiste bzw. 0,6 s über dem Astronauten = an Bord
const SF_KISTE_R=30, SF_ASTRO_R=26, SF_STATION_R=50, SF_SCHIFF_R=10;
const SF_UNV=90;                             // Raum: 1,5 s nach einem Treffer kein zweiter
const SF_SCHILD_MAX=6;
const SF_ASTRO_MAX=3;                        // höchstens 3 Astronauten an Bord (Entwurf §3)

/* LEVEL · Reihenfolge = Kampagne. Sterne (Entwurf §2): P 1 Ziel · 2 ≥ R2 Ringe · 3 ≤ 1 Treffer ·
   M 1 erfüllt · 2 Zeit ≤ T2 · 3 Zeit ≤ T3 und ≤ 1 Treffer · E 1/2/3 ab L.schwellen Toren (L17: 8/15/25, Zero Z45).
   id = Kennung für den Sternspeicher (Kampagnen-Vertrag): Die Level aus v16.41 lagen auf den
   Positionen 0–3 (L1, L2, L4, L17) und tragen diese als altIndex, alle neuen altIndex −1.
   ziel = Balancing-Zielwerte (Entwurf §5), geprüft von der Suite: Erfolg je Bot-Stufe in %,
   Dauer-Median des starken Bots in s, 3-★-Quote stark (min) und schwach (max);
   solo = Erfolg Kind-Modell + Kuno (Suite, Kind-Modell ungeeicht).
   Felder der Röhre: tempo · tore · abstand (s) · tor · sprung|kurve · ringe · schilde · R2 ·
   bewegt (Zahl bewegter Tore) · hub · per · ast (Asteroiden) · ar [r min, r max] · quer [E/s] ·
   kapseln · loecher · halbzeit. Felder des Raums: welt · weg · kisten · seil · astros · astroKreis ·
   ast · loecher · kometen · beruehr · schilde · T2 · T3 · halbzeit. */
const SF_LEVEL=[
  // Nachgestimmt 15.12. per Suite (Entwurf L1: Tor 120/Sprung 100/Abstand 2,2/24 Tore/5 Schilde → schwach 72 %)
  {id:'L1',altIndex:0,name:'Erster Flug',kapitel:'Startbahn',typ:'P',seed:101,tempo:2.0,tore:22,abstand:2.4,tor:130,sprung:80,ringe:10,schilde:6,R2:6,
   ziel:{schwach:[90,100],mittel:[97,100],stark:[99,100],dauer:[50,90],dreiStark:60,dreiSchwach:40,solo:[90,100]}},
  // Entwurf L2: Tor 110/Abstand 2,0/30 Tore/Kurve 1,1 rad → schwach 30 %
  {id:'L2',altIndex:1,name:'Kurvenflug',kapitel:'Startbahn',typ:'P',seed:202,tempo:2.2,tore:24,abstand:2.6,tor:130,kurve:[0.5,0.4],ringe:14,schilde:6,R2:9,
   ziel:{schwach:[85,100],mittel:[95,100],stark:[99,100],dauer:[55,95],dreiStark:50,dreiSchwach:35,solo:[90,100]}},
  {id:'L3',altIndex:-1,name:'Tanzende Tore',kapitel:'Startbahn',typ:'P',seed:303,tempo:2.4,tore:28,abstand:2.2,tor:125,sprung:70,ringe:14,schilde:6,R2:10,
   bewegt:8,hub:[40,60],per:4,
   ziel:{schwach:[70,90],mittel:[90,100],stark:[98,100],dauer:[55,95],dreiStark:45,dreiSchwach:30,solo:[90,100]}},
  // Entwurf L4: 4 Kisten, Welt 1600 × 1200 → starker Bot 26 s (Ziel 45–90 s). T2/T3 = Median mittel/stark × 1,1
  {id:'L4',altIndex:2,name:'Erste Lieferung',kapitel:'Frachtroute',typ:'M',seed:404,welt:[1800,1400],weg:[520,720],kisten:6,schilde:3,T2:70,T3:50,
   ziel:{schwach:[85,100],mittel:[95,100],stark:[99,100],dauer:[45,90],dreiStark:50,dreiSchwach:30,solo:[90,100]}},
  {id:'L5',altIndex:-1,name:'Doppelfuhre',kapitel:'Frachtroute',typ:'M',seed:505,welt:[2000,1500],weg:[560,820],kisten:8,seil:2,schilde:3,T2:85,T3:60,
   ziel:{schwach:[90,100],mittel:[90,100],stark:[98,100],dauer:[40,70],dreiStark:45,dreiSchwach:25,solo:[90,100]}},
  {id:'L6',altIndex:-1,name:'Steinige Lieferung',kapitel:'Frachtroute',typ:'M',seed:606,welt:[2000,1500],weg:[560,820],kisten:8,seil:2,ast:7,ar:[18,34],av:[0.5,0.9],schilde:6,T2:90,T3:60,
   ziel:{schwach:[55,80],mittel:[85,100],stark:[95,100],dauer:[40,70],dreiStark:40,dreiSchwach:25,solo:[85,100]}},
  {id:'L7',altIndex:-1,name:'Felsbrocken',kapitel:'Asteroidengürtel',kapitelSterne:6,typ:'P',seed:707,tempo:2.4,tore:26,abstand:2.3,tor:125,sprung:70,ringe:14,schilde:6,R2:10,
   ast:10,ar:[20,32],halbzeit:true,
   ziel:{schwach:[45,70],mittel:[90,100],stark:[97,100],dauer:[60,100],dreiStark:40,dreiSchwach:25,solo:[85,100]}},
  {id:'L8',altIndex:-1,name:'Steinschlag',kapitel:'Asteroidengürtel',typ:'P',seed:808,tempo:2.6,tore:30,abstand:2.2,tor:135,sprung:70,ringe:16,schilde:6,R2:12,
   ast:12,ar:[20,32],quer:[40,90],kapseln:2,halbzeit:true,
   ziel:{schwach:[30,55],mittel:[90,100],stark:[95,100],dauer:[60,100],dreiStark:35,dreiSchwach:20,solo:[90,100]}},
  {id:'L9',altIndex:-1,name:'Schwerer Sog',kapitel:'Asteroidengürtel',typ:'P',seed:909,tempo:2.4,tore:28,abstand:2.2,tor:115,sprung:70,ringe:14,schilde:6,R2:11,
   loecher:4,halbzeit:true,
   ziel:{schwach:[20,45],mittel:[85,100],stark:[93,100],dauer:[55,95],dreiStark:35,dreiSchwach:20,solo:[85,100]}},
  {id:'L10',altIndex:-1,name:'Treibgut',kapitel:'Rettung',kapitelSterne:14,typ:'M',seed:1010,welt:[2000,1500],astros:7,ast:8,ar:[18,34],av:[0.8,1.4],schilde:4,T2:70,T3:40,halbzeit:true,
   ziel:{schwach:[25,50],mittel:[85,97],stark:[97,100],dauer:[25,45],dreiStark:40,dreiSchwach:25,solo:[75,100]}},
  {id:'L11',altIndex:-1,name:'Am Rand des Lochs',kapitel:'Rettung',typ:'M',seed:1111,welt:[2000,1500],astros:7,astroKreis:true,loecher:2,sog:1.0,schilde:4,T2:55,T3:30,halbzeit:true,
   ziel:{schwach:[40,65],mittel:[65,88],stark:[92,100],dauer:[20,40],dreiStark:35,dreiSchwach:20,solo:[85,100]}},
  {id:'L12',altIndex:-1,name:'Große Rettung',kapitel:'Rettung',typ:'M',seed:1212,welt:[2000,1500],astros:7,loecher:2,ast:8,ar:[18,34],av:[0.5,0.9],schilde:5,schildeJe:{4:6},T2:75,T3:45,halbzeit:true,
   ziel:{schwach:[30,55],mittel:[55,80],stark:[90,100],dauer:[30,50],dreiStark:30,dreiSchwach:15,solo:[60,85]}},
  {id:'L13',altIndex:-1,name:'Kometenschweif',kapitel:'Kometenjagd',kapitelSterne:22,typ:'M',seed:1313,welt:[2000,1500],kometen:1,beruehr:5,schilde:5,schildeJe:{3:6,4:6},T2:30,T3:20,halbzeit:true,
   ziel:{schwach:[45,70],mittel:[70,90],stark:[93,100],dauer:[15,25],dreiStark:35,dreiSchwach:20,solo:[70,95]}},
  {id:'L14',altIndex:-1,name:'Kometenschwarm',kapitel:'Kometenjagd',typ:'M',seed:1414,welt:[2000,1500],kometen:3,beruehr:3,ast:8,ar:[18,34],av:[0.5,0.9],schilde:6,T2:50,T3:35,halbzeit:true,
   ziel:{schwach:[5,30],mittel:[55,80],stark:[90,100],dauer:[25,45],dreiStark:30,dreiSchwach:15,solo:[65,90]}},
  {id:'L15',altIndex:-1,name:'Ereignishorizont',kapitel:'Kometenjagd',typ:'P',seed:1515,tempo:2.8,tore:34,abstand:2.2,tor:135,sprung:70,ringe:20,schilde:6,R2:15,
   bewegt:10,hub:[40,70],per:3,ast:13,ar:[20,32],quer:[40,80],loecher:3,sog:1.4,kapseln:2,halbzeit:true,
   ziel:{schwach:[15,35],mittel:[85,100],stark:[90,100],dauer:[70,110],dreiStark:30,dreiSchwach:10,solo:[85,100]}},
  {id:'L16',altIndex:-1,name:'Sternenwerft',kapitel:'Kometenjagd',typ:'M',seed:1616,welt:[2000,1500],weg:[560,820],kisten:3,seil:2,astros:3,kometen:1,beruehr:2,loecher:2,sog:1.6,ast:9,ar:[18,34],av:[0.5,0.9],schilde:6,T2:75,T3:40,halbzeit:true,
   ziel:{schwach:[0,15],mittel:[60,85],stark:[90,100],dauer:[25,50],dreiStark:25,dreiSchwach:5,solo:[55,80]}},
  // Der Endlosflug bleibt das Spiel bis v16.37 (Z11): Zielwerte aus der Messung, nicht die Daten verbogen.
  // Bestmarke über den Kampagnen-Vertrag (rekord), kampagneRekordLesen fällt auf best.sternTore aus solo.js zurück (Orchestrator).
  {id:'L17',altIndex:3,name:'Endlosflug',kapitel:'Bonus',typ:'E',endlos:true,schilde:3,tempoMax:4.0,
   rekord:'tore',rekordText:n=>n+(n===1?' Tor':' Tore'),
   schwellen:[8,15,25],   // Zero 15.12. (Z45): ★ ab 8, ★★ ab 15, ★★★ ab 25 Toren; Erfolg = ★
   ziel:{schwach:[0,18],mittel:[78,95],stark:[95,100],dauer:[25,60],dreiStark:5,dreiSchwach:2,solo:[85,98]}},
];
// Z66: Levelart als Werft-Symbol vor dem Namen (Parcours rakete, Mission kompass, Endlos endlos; SYM_GRUPPEN.stern aus symbole.js).
// Der Kampagnen-Kern zeigt L.sym vor dem Namen, sobald er es kennt; die Namen tragen kein Emoji mehr.
SF_LEVEL.forEach(L=>{L.sym=(typeof SYM_GRUPPEN!=='undefined'&&SYM_GRUPPEN.stern&&SYM_GRUPPEN.stern[L.typ])||{P:'rakete',M:'kompass',E:'endlos'}[L.typ];});
const SF_ENDLOS=SF_LEVEL.find(L=>L.endlos);

