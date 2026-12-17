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
   Einzahlen {t:'ka',a} · Geben {t:'kg',an,m} · Zustand {t:'ks'}.
   Alles vor dem Spielobjekt gKoop ist rein (keine DOM-, Netz- oder Spielzustände) und wird
   von `_tests/koop_sim.js` und den Suiten `_tests/koop_*` direkt geladen. */
const KP_W=480,KP_H=320,KP_KR=22,KP_WR=11,KP_REICH=60,KP_COOL=22,KP_V=2.2,KP_WELLEN=5,KP_KRISTALL=10,KP_PAUSE=150,
  KP_WAHLZEIT=1200,KP_MAXGEGNER=40,KP_TREFF=KP_KR+6,KP_STUFE_MAX=15,KP_PLAETZE=4,KP_ZIEL=150,
  KP_AUSZEIT=1200,KP_JAGD=170,KP_TOR_MAX=8,KP_TOR_BONUS=0.1,KP_ZELLE=16,KP_START_R=110,KP_MAXGEGNER_B=240,KP_JAGD_WACHS=0.8,KP_UEBER=400,KP_KRAFT_PREIS=150,KP_KRAFT_PLUS=0.15,KP_TOR_ZOLL=10,KP_UNM_HP=0.85,KP_HART_HP=0.89,KP_NORM_HP=0.35,KP_HART_K=23,KP_LEBEN_VIER=1.36,KP_BOSS_VIER=1.8,KP_TEILBOSS_K=3,KP_TEIL_TEMPO=1.3,KP_W18_N=24,KP_W18_HP=0.5,KP_LEBEN_SOLO=0.95,KP_BOSS_SOLO=0.5;   // allein (nur Simulation, Meister-Bot Z47)
// Z67 (Zero 16.12. abends, „Helden sollen Schaden erleiden … Spacing … hart, damit sich Leben-Upgrades lohnen“):
//   KP_HIEB_K Kraft-Faktor der Hiebe · KP_HIEB_T Takt-Faktor · KP_HIEB_WACHS Hiebkraft wächst mit dem Wellenleben hoch diesem Wert
//   KP_UNV Schonzeit nach einem Hieb (Frames) · KP_RUECK Rückstoß (px) · KP_KONTAKT Rest des Berührungsschadens
//   KP_WEICH_CD Abklingzeit des Ausweichers (Frames) · KP_WEICH_WEIT Sprungweite (px)
const KP_HIEB_K=2.5,KP_HIEB_T=1,KP_HIEB_WACHS=0.5,KP_UNV=36,KP_RUECK=14,KP_KONTAKT=0.35,KP_WEICH_CD=150,KP_WEICH_WEIT=40,KP_BOT_WEICH=0.85;
// Heiltrank (Zero zum Zielband Z67: „Trank schwächer“): Preis, Ladungen, Leben je Schluck
const KP_TRANK_PREIS=40,KP_TRANK_LADUNG=3,KP_TRANK_HEIL=50;
const KP_GW=KP_W/KP_ZELLE,KP_GH=KP_H/KP_ZELLE;          // Gitter 30 × 20 Zellen
// ── Helden (ENTWURF_HELDEN (b)). Zeiten in Schritten (60 je Sekunde). a = Grundangriff, f = drei Fähigkeiten.
//    Fähigkeit 3 („groß“) erst ab Stufe 6. Werte je Rang als Liste [Rang 1, Rang 2, Rang 3].
const KP_HELDEN={
  schmied:{em:'⚒️',name:'Funkenschmied',farbe:'#ff9a3c',rolle:'Flächenschaden',wesen:'laut, mutig, steht vorne',
    a:{sch:2,r:50,cd:36},
    f:[{id:'funkenwurf',em:'💥',name:'Funkenwurf',txt:'Schaden im Kreis',cd:480,sch:[6,10,14],r:40},
       {id:'gluehen',em:'🔥',name:'Glühen',txt:'greift doppelt so schnell an',cd:840,dauer:[240,300,360]},
       {id:'funkenregen',em:'🌋',name:'Funkenregen',txt:'großer Schaden rundherum',cd:3600,sch:[30,45,60],r:90}]},
  eis:{em:'❄️',name:'Eiswächterin',farbe:'#8fd8ff',rolle:'Kontrolle',wesen:'ruhig, plant voraus',frei:{kap:'I',sterne:4},
    a:{sch:1,r:70,cd:42,lang:60},
    f:[{id:'frostlanze',em:'🧊',name:'Frostlanze',txt:'Linie, friert ein',cd:600,sch:[8,12,16],eis:90,lang:150,breit:16},
       {id:'eisfeld',em:'❄️',name:'Eisfeld',txt:'Feld macht langsam',cd:960,r:60,dauer:[180,240,300]},
       {id:'grossfrost',em:'🌨️',name:'Großer Frost',txt:'friert alle ein',cd:4500,eis:[180,240,300]}]},
  kette:{em:'🔗',name:'Kettenkapitän',farbe:'#ffe066',rolle:'Schwärme',wesen:'witzig, schnell',frei:{kap:'I',sterne:8},
    a:{sch:1,r:65,cd:30,sprung:1},
    f:[{id:'kettenblitz',em:'⚡',name:'Kettenblitz',txt:'springt von Gegner zu Gegner',cd:540,sch:[5,7,9],spr:[4,5,6],r:60},
       {id:'sprung',em:'💨',name:'Sprung',txt:'springt weit',cd:[720,600,480],weit:120},
       {id:'gewitter',em:'⛈️',name:'Gewitter',txt:'Blitze auf alle',cd:4200,dauer:480,takt:30,sch:[8,10,12]}]},
  schild:{em:'🛡️',name:'Schildträgerin',farbe:'#b8c4ff',rolle:'Schutz',wesen:'ruhig, beschützt',frei:{kap:'II',sterne:4},
    a:{sch:2,r:40,cd:48},
    f:[{id:'schildstoss',em:'🛡️',name:'Schildstoß',txt:'schiebt zurück',cd:540,sch:[6,10,14],r:50,weit:40},
       {id:'kristallschild',em:'💠',name:'Kristallschild',txt:'Kristall unverwundbar',cd:1800,dauer:[240,300,360]},
       {id:'bollwerk',em:'🧱',name:'Bollwerk',txt:'hält Gegner fest',cd:3600,r:70,dauer:[360,420,480]}]},
  laterne:{em:'🏮',name:'Laternenkind',farbe:'#ffd2f0',rolle:'Hilfe und Gold',wesen:'neugierig, hilft',frei:{kap:'II',sterne:8},
    a:{sch:1,r:60,cd:36},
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
  glut:    {em:'🔥',name:'Glutstein',     txt:'Grundschaden +2',preis:110},
  sanduhr: {em:'⏳',name:'Sanduhr',       txt:'Abklingzeiten −20 %',preis:140},
  magnet:  {em:'🧲',name:'Goldmagnet',    txt:'+30 % Beute für alle aus deinen Treffern',preis:120},
  mantel:  {em:'🧥',name:'Eisenmantel',   txt:'Leben +80',preis:100},
  ring:    {em:'💍',name:'Funkenring',    txt:'jeder 4. Angriff doppelt',preis:160},
  klinge:  {em:'🗡️',name:'Sturmklinge',   txt:'Angriff springt weiter',preis:220},
  amulett: {em:'📿',name:'Frostamulett',  txt:'Angriff macht langsam',preis:200},
  // Phase 3 (Z43, Auszeit fest 20 s): die frühere Rückkehrlaterne (halbe Auszeit) ist umgewidmet
  laterne2:{em:'🕯️',name:'Schutzlaterne', txt:'fängt einmal je Welle das Fallen ab',preis:90},
};
const KP_ITEM_LISTE=Object.keys(KP_ITEMS);
// ── Kristall-Aufwertungen (Z41): gemeinsame Kasse im Laden; jedes Kind zahlt nur, was es selbst einzahlt (Z13).
//    Stufen 1–3 (Kristallhaut wiederholbar). r: Wirkkreis um den Kristall in px, wert je Stufe.
const KP_AUFW={
  kaelte: {em:'🧊',name:'Kälte-Aura', txt:'Gegner nah am Kristall langsamer',preis:[150,300,500],r:[90,110,130],wert:[0.25,0.35,0.45]},
  quelle: {em:'💧',name:'Heilquelle', txt:'Helden nah am Kristall heilen',preis:[150,300,500],r:110,wert:[4,7,11]},
  blitz:  {em:'🔮',name:'Kristallblitz',txt:'Kristall trifft Gegner in der Nähe',preis:[200,450,800],r:110,wert:[5,10,16],takt:60},
  antrieb:{em:'⚡',name:'Antrieb',    txt:'Helden nah am Kristall schneller und stärker',preis:[200,400,700],r:120,wert:[0.2,0.35,0.5]},
  leben:  {em:'💗',name:'Heldenleben',txt:'alle Helden mehr Leben',preis:[60,150,280],wert:[60,120,180]},   // Z67: Leben-Kauf lohnt
  haut:   {em:'💎',name:'Kristallhaut',txt:'Kristall +3 Leben (immer wieder)',preis:n=>120+60*n,wieder:12},
  // Gold ohne Deckel (Z37 „alle Mechaniken an die Spitze treiben“): jedes Tor mehr bringt Gold, das hier zu Schaden wird
  kraft:  {em:'🔥',name:'Kraftquelle',txt:'alle Helden mehr Schaden (immer wieder)',preis:()=>KP_KRAFT_PREIS,wieder:40},
};
const KP_AUFW_LISTE=Object.keys(KP_AUFW);
const kpAufwMax=id=>KP_AUFW[id].wieder||3;
const kpAufwPreis=(id,n)=>{const P=KP_AUFW[id].preis;return typeof P==='function'?P(n):P[n];};   // n = Stufe, die schon steht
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
  g: {hp:120,xp:15,gold:8,dps:10,k:1,r:10,glied:1},             // Glied des Eiswurms (Phase 3: k 2 → 1, 8 Glieder × 2 = 16 ≥ Kristall 15 war eine Wand)
  b: {hp:400,xp:120,gold:60,dps:12,k:5,r:26},                   // Boss (Leben aus der Welle)
};
// Absicht je Art (Z43): jagd = Jäger, sonst Kristall-Läufer. Jäger schalten um: nächster lebender Held in KP_JAGD px,
// sonst zum Kristall. Läufer schaden Helden nur im Vorbeigehen (Berührung), Jäger bleiben am Helden und greifen an.
const KP_TYP_LISTE=['s','f','b','p','t','h','g','j','a'];
const KP_MIX_LISTE=['s1','s2','s3','f','p','t','h','j','a'];
// Hiebe (Z67, Swingtimer): r = Reichweite über die Berührung hinaus (px), k = Kraft, t = Takt bis zum Hieb (Frames).
//   Klein kurz, schwach, schnell · Panzerschale kurz, stark, langsam · Jäger mittel · Boss weit, stark, deutliches Ausholen.
//   Die Reichweite kleiner Gegner bleibt unter dem Grundangriff der Helden (Schildträgerin 40 px): wer klug steht, trifft und wird nicht getroffen.
const KP_HIEB={s1:{r:5,k:7,t:100},s2:{r:6,k:9,t:100},s3:{r:7,k:12,t:110},f:{r:4,k:5,t:70},p:{r:8,k:22,t:160},t:{r:6,k:10,t:110},
  h:{r:9,k:12,t:120},j:{r:14,k:14,t:90},g:{r:10,k:12,t:120},b:{r:34,k:28,t:190},a:{r:6,k:9,t:100}};
// Allein (Zero 16.12., Solo ohne Bot): eigene Stellschrauben für ein Kind allein, gemessen mit `_tests/koop_sim.js` (Team allein).
//   KP_SKALA_SOLO Gegnerzahl der Lernkarten · KP_LEBEN_LK_SOLO Gegnerleben in Lernkarten und Wilder Wache · KP_WILD_SOLO Gegnerzahl
//   der Wilden Wache · Belagerung: KP_LEBEN_SOLO × Stufe.solo (Unmöglich bleibt bei KP_LEBEN_SOLO, Z47 Meister allein).
const KP_SKALA_SOLO=0.4,KP_LEBEN_LK_SOLO=0.55,KP_BOSS_LK_SOLO=0.25,KP_WILD_SOLO=0.45,KP_WILD_JAGD=0.15,KP_NORM_SOLO=0.22,KP_HART_SOLO=0.88;
const kpSkala=n=>[KP_SKALA_SOLO,1,1.25,1.5][Math.max(1,Math.min(4,n))-1];   // Gegner je Welle nach Spielerzahl (ENTWURF §4)
const kpLebenSkala=(n,L)=>n<=1?(L&&L.belagerung?KP_LEBEN_SOLO*((L.stufeDaten&&L.stufeDaten.solo)||1):KP_LEBEN_LK_SOLO):
  [KP_LEBEN_SOLO,1,1.1,KP_LEBEN_VIER][Math.max(1,Math.min(4,n))-1];   // Phase 3: zu viert 1,2 → KP_LEBEN_VIER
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
  normal:    {name:'Normal',    hp:KP_NORM_HP,n:0.9, k:25,tempo:0.95,solo:KP_NORM_SOLO},
  hart:      {name:'Hart',      w18:KP_W18_HP,hp:KP_HART_HP,n:1.0, k:KP_HART_K,tempo:1,solo:KP_HART_SOLO},
  unmoeglich:{name:'Unmöglich', hp:KP_UNM_HP, n:1.05,k:15,tempo:1.08},
};
function kpBelagerungWellen(){
  const B=KP_BELAGERUNG,wellen=[];
  for(let w=1;w<=24;w++){
    const bo=B.bosse[w];
    if(bo){const vor=B.abschnitte.filter(a=>a.bis<w).pop()||B.abschnitte[0];
      wellen.push({n:bo.n,mix:vor.mix(vor.bis),tempo:vor.tempo,boss:Object.assign({name:bo.name},bo.boss),pause:1800,hpW:Math.pow(B.wachstum,w-1)});continue;}
    const a=B.abschnitte.find(a=>w>=a.von&&w<=a.bis),t=(w-a.von)/Math.max(1,a.bis-a.von);
    wellen.push({n:Math.round(a.n[0]+(a.n[1]-a.n[0])*t),mix:a.mix(w),tempo:a.tempo,nacht:a.nacht,hpW:Math.pow(B.wachstum,w-1)});
  }
  return wellen;
}
function kpBelagerung(stufe,ziel){
  const S=KP_STUFEN[stufe];
  return {id:'B-'+stufe,rekord:'welle_'+stufe,rekordText:n=>n>24?'geschafft':'Welle '+n+' von 24',name:'Belagerung: '+S.name,kapitel:'Die große Belagerung',farbe:'#3a1f5c',helden:1,laden:1,
    belagerung:1,stufe,stufeDaten:S,kristall:S.k,tempo:0.42*S.tempo,hpF:S.hp,nF:S.n,takt:30,trupp:3,spawnDauer:36,pause:1200,maxGegner:KP_MAXGEGNER_B,
    torWahl:1,jeTor:1,fels:KP_FELS_BELAGERUNG,wellen:kpBelagerungWellen(),ohneSterne:1,ziel};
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
  kpBelagerung('unmoeglich',{allein:[0,0.05],meisterPieps:[0.05,0.2],meisterMinPieps:[0,0],meisterFalschPieps:[0,0],mittel4:[0,0.3],dauer:[900,1500]}),
  {id:'W',name:'Wilde Wache',kapitel:'Freies Spiel',farbe:'#1a1440',wild:1,helden:1,laden:1,hpF:0.2,pause:600,ohneSterne:1,
   ziel:{allein:[0.6,1],solo:[0.6,1],still:[0,0.10],dauer:[45,300]}},
];
const KP_WILD=KP_LEVEL[KP_LEVEL.length-1];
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
const kpZelle=(x,y)=>Math.max(0,Math.min(KP_GH-1,Math.floor(y/KP_ZELLE)))*KP_GW+Math.max(0,Math.min(KP_GW-1,Math.floor(x/KP_ZELLE)));
function kpGitter(fels){const g=new Uint8Array(KP_GW*KP_GH);
  (fels||[]).forEach(([x,y,b,h])=>{for(let cy=Math.floor(y/KP_ZELLE);cy<Math.ceil((y+h)/KP_ZELLE);cy++)for(let cx=Math.floor(x/KP_ZELLE);cx<Math.ceil((x+b)/KP_ZELLE);cx++)
    if(cx>=0&&cy>=0&&cx<KP_GW&&cy<KP_GH)g[cy*KP_GW+cx]=1;});
  return g;}
const kpFrei=(st,x,y)=>x>=0&&y>=0&&x<KP_W&&y<KP_H&&!st.gitter[kpZelle(x,y)];
const kpDraussen=s=>s.x<0||s.y<0||s.x>=KP_W||s.y>=KP_H;
function kpFluss(st,tx,ty){
  const G=st.gitter,N=KP_GW*KP_GH,d=new Int16Array(N).fill(-1),q=new Int16Array(N);let a=0,b=0;
  const t=kpZelle(tx,ty);d[t]=0;q[b++]=t;st.flussN=(st.flussN||0)+1;
  while(a<b){const c=q[a++],cx=c%KP_GW,cy=(c-cx)/KP_GW;
    for(let k=0;k<8;k++){const nx=cx+KP_DX[k],ny=cy+KP_DY[k];if(nx<0||ny<0||nx>=KP_GW||ny>=KP_GH)continue;
      const n=ny*KP_GW+nx;if(d[n]>=0||G[n])continue;if(k>=4&&(G[cy*KP_GW+nx]||G[ny*KP_GW+cx]))continue;d[n]=d[c]+1;q[b++]=n;}}
  return d;}
// Freie Sicht von (x0,y0) nach (x1,y1): Prüfpunkte alle 6 px, kein Felsen dazwischen
function kpSicht(st,x0,y0,x1,y1){const d=Math.hypot(x1-x0,y1-y0),n=Math.ceil(d/6);
  for(let i=1;i<n;i++){const t=i/n,x=x0+(x1-x0)*t,y=y0+(y1-y0)*t;if(x>=0&&y>=0&&x<KP_W&&y<KP_H&&st.gitter[kpZelle(x,y)])return false;}return true;}
// Sicht-Tafel zum Kristall (einmal je Partie): von hier aus geradeaus, ohne Umweg über Zellmitten
function kpSichtTafel(st){const t=new Uint8Array(KP_GW*KP_GH);
  for(let c=0;c<t.length;c++){const cx=c%KP_GW,cy=(c-cx)/KP_GW;
    t[c]=[[0.2,0.2],[0.8,0.2],[0.2,0.8],[0.8,0.8]].every(([a,b])=>kpSicht(st,(cx+a)*KP_ZELLE,(cy+b)*KP_ZELLE,KP_W/2,KP_H/2))?1:0;}
  return t;}
// Bewegung mit Felsen: erst ganz, sonst entlang einer Achse (gleiten). lo = Abstand zum Rand.
function kpBeweg(st,o,dx,dy,lo){
  lo=lo||0;const nx=Math.max(lo,Math.min(KP_W-lo,o.x+dx)),ny=Math.max(lo,Math.min(KP_H-lo,o.y+dy));
  if(kpFrei(st,nx,ny)){o.x=nx;o.y=ny;return;}
  if(kpFrei(st,nx,o.y)){o.x=nx;return;}
  if(kpFrei(st,o.x,ny))o.y=ny;}
// Ein Schritt der Länge v Richtung (tx,ty) über das Flussfeld d (ohne Felsen oder außerhalb des Feldes: Luftlinie).
// Rückgabe: Abstand zum Ziel nach dem Schritt.
// sicht: Tafel (Kristall) oder true/false (Jäger, vom Aufrufer geprüft); bei freier Sicht geradeaus.
function kpZiehen(st,s,tx,ty,d,v,sicht){
  let zx=tx,zy=ty;const frei=st.offen||kpDraussen(s);
  const gerade=sicht===true||(sicht&&sicht.length&&sicht[kpZelle(s.x,s.y)]);
  if(!frei&&d&&!gerade){const c=kpZelle(s.x,s.y);
    if(d[c]>1){const cx=c%KP_GW,cy=(c-cx)/KP_GW;let best=-1,bd=d[c];
      for(let k=0;k<8;k++){const nx=cx+KP_DX[k],ny=cy+KP_DY[k];if(nx<0||ny<0||nx>=KP_GW||ny>=KP_GH)continue;const n=ny*KP_GW+nx;
        if(d[n]<0||d[n]>=bd)continue;if(k>=4&&(st.gitter[cy*KP_GW+nx]||st.gitter[ny*KP_GW+cx]))continue;bd=d[n];best=n;}
      if(best>=0){zx=(best%KP_GW+0.5)*KP_ZELLE;zy=(Math.floor(best/KP_GW)+0.5)*KP_ZELLE;}}}
  const dx=zx-s.x,dy=zy-s.y,l=Math.hypot(dx,dy);
  if(l>1e-6&&v>0){const m=Math.min(v,l);if(frei){s.x+=dx/l*m;s.y+=dy/l*m;}else kpBeweg(st,s,dx/l*m,dy/l*m,0);}
  return Math.hypot(tx-s.x,ty-s.y);}
function kpHeldFluss(st,j){const p=st.w[j],c=kpZelle(p.x,p.y);let f=st.hf[j];
  if(!f||f.c!==c)f=st.hf[j]={c,d:kpFluss(st,p.x,p.y)};return f.d;}
// Nächster freier Punkt (Felsen ausweichen), sucht in Ringen um (x,y)
function kpFreiPunkt(st,x,y){if(kpFrei(st,x,y))return [x,y];
  for(let r=8;r<120;r+=8)for(let k=0;k<16;k++){const a=k/16*Math.PI*2,px=x+Math.cos(a)*r,py=y+Math.sin(a)*r;
    if(px>=KP_WR&&py>=KP_WR&&px<=KP_W-KP_WR&&py<=KP_H-KP_WR&&kpFrei(st,px,py))return [px,py];}
  return [x,y];}
// ── Tore
function kpToreStart(L,nSp){
  if(L.wild)return [];
  if(L.torWahl)return KP_TOR_FOLGE.slice(0,kpTorMin(nSp));
  return (L.tore||[]).filter(t=>!t[1]||nSp>=t[1]).map(t=>t[0]);}
const kpTorWahlOffen=st=>!!(st.held&&st.L.torWahl)&&st.pause>0&&st.k>0&&st.welle<=kpWellenZahl(st.L);
// Mehr Ertrag je Tor (Z37): jedes Tor über der Mindestzahl gibt +KP_TOR_BONUS auf Gold und Erfahrung
const kpTorBonus=st=>st.L.torWahl?1+KP_TOR_BONUS*Math.max(0,st.tore.length-st.torMin):1;
// „Ein Tor mehr“ (Zero 16.12.: die Spieler wählen die Anzahl, nicht die Lage): i wird nicht mehr beachtet, der Platz
// wird aus den freien Plätzen gewürfelt und steht sofort auf der Karte. Rückgabe true = geöffnet.
function kpTorOeffnen(st,j,i,ev){
  const frei=kpTorPool(st).filter(t=>!st.tore.includes(t));
  if(!st.w[j]||!kpTorWahlOffen(st)||!frei.length||st.tore.length>=KP_TOR_MAX)return false;
  const t=frei[Math.floor(kpZufall(st)*frei.length)];
  st.tore.push(t);st.torWelle=st.welle;(ev||[]).push(['tor',t,j]);return true;}
// Gegner je Tor (Z37: jedes offene Tor bringt gleich viele). Belagerung: d.n gilt für 2 Tore, also d.n/2 je Tor;
// Lernkarten: die Welle (× Spielerzahl wie bisher) verteilt sich gleich auf die festen Tore.
function kpProTor(st,d){const L=st.L,n=Math.max(1,st.tore.length);
  // Lernkarte mit Torwahl: die Welle gilt für die Mindestzahl, jedes Tor darüber bringt gleich viele mehr (wie Belagerung)
  if(L.torWahl&&!L.jeTor)return Math.max(1,Math.round(d.n*kpSkala(st.nSp)*(L.nF||1)/Math.max(1,st.torMin)));
  return L.jeTor?Math.max(1,Math.round(d.n/2*(L.nF||1))):Math.max(1,Math.round(d.n*kpSkala(st.nSp)*(L.nF||1)/n));}
function kpWelleRest(st,w){
  if(st.L.wild)return kpWellenGroesse(w,st.nSp)+(st.held?Math.round(w*1.5):0);
  const d=st.L.wellen[w-1];return d?kpProTor(st,d)*Math.max(1,st.tore.length):0;}
function kpWelleStart(st,w){st.rest=st.restStart=kpWelleRest(st,w);st.torRest={};
  const d=!st.L.wild&&st.L.wellen[w-1];if(d){const m=kpProTor(st,d);st.tore.forEach(t=>st.torRest[t]=m);}}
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
  const nSp=ids.length,held=!!L.helden,frei=(opt.frei||KP_HELDEN_LISTE).filter(h=>KP_HELDEN[h]);
  const kMax=L.kristall||KP_KRISTALL;
  const st={L,w:{},s:[],k:kMax,kMax,welle:1,rest:0,spawn:0,pause:held?(L.torWahl?L.pause:Math.min(300,L.pause||KP_PAUSE)):KP_PAUSE,n:0,
    nSp,tore:[],torMin:0,torRest:{},torNr:0,torLage:0,saat:(opt.saat!=null?opt.saat:Math.floor(Math.random()*4294967296))|0,phase:'spiel',boss:0,held,
    gitter:kpGitter(L.fels),offen:!(L.fels&&L.fels.length),hf:{},fluss:null,flussN:0,
    frei:frei.length?frei:['schmied'],wahlBis:KP_WAHLZEIT,bereit:{},zonen:[],buff:{},neu:[],aufw:{},kasse:{},goldT:0,kbT:0,auszeiten:0,
    ohneAufstieg:!!opt.ohneAufstieg,ohneJagd:!!opt.ohneJagd};
  kpToreWuerfeln(st,kpToreStart(L,nSp).length);       // Lage für Welle 1 (Wilde Wache: keine Tore, Gegner von allen Rändern)
  st.torMin=L.torWahl&&!L.tore?kpTorMin(nSp):st.tore.length;   // Lernkarte mit Torwahl (II-4): Mindestzahl = Torzahl des Levels
  if(!st.offen){st.fluss=kpFluss(st,KP_W/2,KP_H/2);st.sicht=kpSichtTafel(st);}
  const winkel=held?kpStartWinkel(st,nSp):[...Array(nSp)].map((_,i)=>i/Math.max(1,nSp)*Math.PI*2);
  ids.forEach((j,i)=>{const [x,y]=kpStartPlatz(st,winkel[i]);st.w[j]=held?kpHeldNeu(st,x,y):{x,y,cool:0,pkt:0,zaps:0};});
  if(held){if(st.frei.length===1)ids.forEach(j=>kpHeldSetzen(st,j,st.frei[0]));else st.phase='held';}
  if(st.phase==='spiel')kpAufgabeStart(st);
  kpWelleStart(st,1);
  return st;
}
function kpHeldNeu(st,x,y){
  return {x,y,held:null,lp:100,stufe:1,xp:0,fp:1,rang:[0,0,0],cd:[0,0,0],acool:0,gold:0,items:[],trank:0,
    kraft:0,tot:0,pkt:0,angr:0,glueh:0,gew:0,gewT:0,schutzW:0,unv:0,lpPlus:st&&st.aufw?kpAufwWert(st,'leben'):0};
}
function kpHeldSetzen(st,j,h){const p=st.w[j];p.held=h;p.lp=kpLpMax(p);}
function kpWaechterNeu(st,j){   // Nachzügler: Held mit dem ersten freien Helden (Wahl ist dann vorbei), steht am Kristall
  const [x,y]=kpFreiPunkt(st,KP_W/2,KP_H/2+KP_TREFF+KP_WR+6);
  if(!st.held)return st.w[j]={x,y,cool:0,pkt:0,zaps:0};
  const p=st.w[j]=kpHeldNeu(st,x,y);if(st.phase!=='held')kpHeldSetzen(st,j,st.frei[0]);return p;}
// Rückkehr nach der Auszeit (Z41: kein Schutzring): direkt neben dem Kristall, auf der Seite, wo der Held fiel
function kpRueckkehr(st,p){const a=Math.atan2(p.y-KP_H/2,p.x-KP_W/2)||0,r=KP_TREFF+KP_WR+4;
  const [x,y]=kpFreiPunkt(st,KP_W/2+Math.cos(a)*r,KP_H/2+Math.sin(a)*r);p.x=x;p.y=y;}
// ── Heldenwerte aus Stufe, Gegenständen, Wirkungen und Kristall-Aufwertungen
const kpHat=(p,id)=>p.items.includes(id);
const kpNahK=(p,r)=>Math.hypot(p.x-KP_W/2,p.y-KP_H/2)<r;
const kpAntrieb=(st,p)=>{const w=kpAufwWert(st,'antrieb');return w&&kpNahK(p,KP_AUFW.antrieb.r)?1+w:1;};
const kpLpMax=p=>100+8*(p.stufe-1)+(kpHat(p,'mantel')?80:0)+(p.lpPlus||0);   // lpPlus: Aufwertung Heldenleben (Z67)
const kpTempo=(st,p)=>KP_V*(kpHat(p,'stiefel')?1.25:1)*kpAntrieb(st,p);
const kpReichH=p=>KP_HELDEN[p.held].a.r*(kpHat(p,'fernrohr')?1.2:1);
const kpKraftQ=st=>1+KP_KRAFT_PLUS*((st.aufw&&st.aufw.kraft)|0);
const kpSchadenH=(st,p)=>(KP_HELDEN[p.held].a.sch+(kpHat(p,'glut')?2:0))*(1+0.08*(p.stufe-1))*(1+0.1*p.kraft)*(st.buff.leucht>0?1+st.buff.leuchtMehr:1)*kpAntrieb(st,p)*kpKraftQ(st);
const kpFaehSchaden=(st,p,v)=>v*(1+0.05*(p.stufe-1))*(st.buff.leucht>0?1+st.buff.leuchtMehr:1)*kpKraftQ(st);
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
function kpKauf(st,j,id){const p=st.w[j],I=KP_ITEM_LISTE.includes(id)&&KP_ITEMS[id];
  if(!p||!p.held||!I||!kpLadenOffen(st)||p.gold<I.preis)return false;
  if(p.items.length>=KP_PLAETZE)return false;
  if(kpHat(p,id))return false;                    // gleiche Wirkung zweimal hilft nicht; Heiltrank: nur einer zugleich (O2, 17.12.)
  const altMax=kpLpMax(p);p.gold-=I.preis;p.items.push(id);if(id==='trank')p.trank=I.ladung;
  p.lp+=kpLpMax(p)-altMax;return true;}
function kpVerkauf(st,j,i){const p=st.w[j];if(!p||!p.held||!kpLadenOffen(st)||!p.items[i])return false;
  const id=p.items[i],altMax=kpLpMax(p);p.items.splice(i,1);p.gold+=Math.floor(KP_ITEMS[id].preis/2);
  if(id==='trank')p.trank=0;p.lp=Math.min(kpLpMax(p),Math.max(1,p.lp-(altMax-kpLpMax(p))));return true;}
function kpBereit(st,j){if(!st.held||!st.w[j]||st.pause<=0)return false;st.bereit[j]=1;return true;}
// Kristall-Aufwertung (Z41): ein Tipp zahlt vom eigenen Gold ein, was noch fehlt (oder alles, was man hat)
function kpEinzahlen(st,j,id,ev){const p=st.w[j],A=KP_AUFW_LISTE.includes(id)&&KP_AUFW[id];
  if(!p||!p.held||!A||!kpAufwOffen(st))return false;const n=st.aufw[id]|0;if(n>=kpAufwMax(id))return false;
  const preis=kpAufwPreis(id,n),m=Math.min(Math.floor(p.gold),preis-(st.kasse[id]|0));if(m<=0)return false;
  p.gold-=m;st.kasse[id]=(st.kasse[id]|0)+m;
  const au=st.auf&&st.auf.art==='kasse'?st.auf:null;
  if(au){au.von[j]=1;au.wohin=id;if(Object.keys(st.w).filter(i=>st.w[i].held).every(i=>au.von[i]))kpAufgabeGeschafft(st,ev||[]);}
  if(st.kasse[id]>=preis){st.kasse[id]=0;st.aufw[id]=n+1;if(id==='haut'){st.k+=3;st.kMax+=3;}
    if(id==='leben')for(const i in st.w){const q=st.w[i],alt=kpLpMax(q);q.lpPlus=KP_AUFW.leben.wert[n];q.lp=Math.max(0,q.lp)+kpLpMax(q)-alt;}(ev||[]).push(['aufw',id,n+1,j]);}
  return true;}
// Gold geben (Z43): nur in der Pause, nur eigenes Gold, nicht an sich selbst
function kpGeben(st,j,an,m,ev){m=Math.floor(+m);const p=st.w[j],q=st.w[an];
  if(!kpLadenOffen(st)||!p||!q||j===an||!p.held||!q.held||!(m>0)||p.gold<m)return false;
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
  const d=L.wellen[w-1],mix=d.mix,r=rnd();let k='s1',acc=0,sum=0;
  for(const m of KP_MIX_LISTE)sum+=mix[m]||0;
  for(const m of KP_MIX_LISTE){acc+=(mix[m]||0)/(sum||1);if(r<acc){k=m;break;}}
  const T=KP_HTYPEN[k],[tx,ty]=KP_TORE[tor],ux=KP_W/2-tx,uy=KP_H/2-ty,ul=Math.hypot(ux,uy)||1;
  // Trupp: hintereinander vor dem Tor (außerhalb des Feldes), quer leicht gestreut
  const x=tx-ux/ul*16*(i|0)+(rnd()-0.5)*14,y=ty-uy/ul*16*(i|0)+(rnd()-0.5)*14;
  const v=L.tempo*(d.tempo||1)*(T.v||1)*(1+(L.belagerung?0.01:0.05)*(w-1))*(k==='s3'?0.9:1)+rnd()*0.08;
  return kpGegnerTyp(st,k,x,y,tor,v,d.hpW||1);
}
function kpGegnerTyp(st,k,x,y,tor,v,hpW){
  const T=KP_HTYPEN[k],typ=k[0]==='s'?'s':k,hp=Math.max(1,Math.round(T.hp*(st.L.hpF||1)*(hpW||1)*kpLebenSkala(st.nSp,st.L)));
  return {x,y,hp,max:hp,v,typ,k,tor,frost:0,eis:0,dps:T.dps*(T.jagd?Math.pow(hpW||1,KP_JAGD_WACHS):1),hw:hpW||1,sw:0,wcd:0};
}
function kpBossNeu(st,d,hpW){
  const SD=st.L.stufeDaten,sf=(d.stufeF&&SD&&SD[d.stufeF])||1;   // Phase 3: Spaltermutter auf Hart × KP_W18_HP (Wand Welle 18 zu viert)
  // allein: Lernkarten eigene Stellschraube; Belagerung KP_BOSS_SOLO × Stufe.solo (Unmöglich ohne solo: Z47 Meister allein unverändert)
  const bs=st.nSp<=1?(st.L.belagerung?KP_BOSS_SOLO*((SD&&SD.solo)||1):KP_BOSS_LK_SOLO):kpBossSkala(st.nSp);
  const tor=st.tore.length?st.tore[(d.tor||0)%st.tore.length]:0,[tx,ty]=KP_TORE[tor],f=bs*(st.L.hpF||1)*(hpW||1)*sf;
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
  for(let i=0;i<4;i++)if(st.offen||kpDraussen(s)){s.x+=dx/d*weit/4;s.y+=dy/d*weit/4;}else kpBeweg(st,s,dx/d*weit/4,dy/d*weit/4,0);}
// ── Schaden an Gegnern: Beute und Erfahrung (ENTWURF_HELDEN (c)(d), Phase 3: Beute geteilt, Tor-Bonus)
//    Gold: gleichmäßig auf alle (× Goldmagnet des Treffenden, × Goldglanz, × Tor-Bonus) · Erfahrung: Helden im Umkreis 150 px, geteilt.
//    j darf null sein (Kristallblitz).
function kpTreffer(st,j,s,d,ev,grund){
  if(s.hp<=0)return;
  const au=st.auf;
  if(au&&j!=null&&au.art==='bossAlle'&&s.typ==='b'&&!grund)au.von[j]=1;   // grund = Grundangriff; zählt nur die Fähigkeit
  if(grund&&s.k&&KP_HTYPEN[s.k]&&KP_HTYPEN[s.k].ruest)d=Math.max(1,d-KP_HTYPEN[s.k].ruest);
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
      const ax=p.x,ay=p.y;   // landet auf dem weitesten freien Punkt der Linie (nicht im Felsen)
      for(let t=d;t>=0;t-=4){const nx=Math.max(KP_WR,Math.min(KP_W-KP_WR,ax+sx*t)),ny=Math.max(KP_WR,Math.min(KP_H-KP_WR,ay+sy*t));if(kpFrei(st,nx,ny)){p.x=nx;p.y=ny;break;}}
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
  rnd=rnd||Math.random;
  return st.held?kpSchrittHeld(st,ein,dt,rnd):kpSchrittAlt(st,ein,dt,rnd);
}
// Wächter-Regeln von v16.18 (nur ohne Level, Prüfstand `_tests/koop_test.js`)
function kpSchrittAlt(st,ein,dt,rnd){
  const ev=[];st.n++;
  for(const j in st.w){const p=st.w[j],e=ein[j];
    if(e&&e.z){const dx=e.z[0]-p.x,dy=e.z[1]-p.y,d=Math.hypot(dx,dy),s=Math.min(d,KP_V*dt);
      if(d>1){p.x+=dx/d*s;p.y+=dy/d*s;}
      p.x=Math.max(KP_WR,Math.min(KP_W-KP_WR,p.x));p.y=Math.max(KP_WR,Math.min(KP_H-KP_WR,p.y));}}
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
  s.sw=(s.sw||0)+dt*f;if(s.sw<takt)return;
  s.sw=0;const k=H.k*KP_HIEB_K*Math.pow(s.hw||1,KP_HIEB_WACHS)*(st.L.hiebF||1);   // hiebF: Level-Faktor (I-4: Lernkarte, Boss milder)
  for(const j in st.w){const p=st.w[j];if(!lebt(p)||p.unv>0)continue;const dx=p.x-s.x,dy=p.y-s.y,d=Math.hypot(dx,dy);if(d>=weite)continue;
    p.lp-=k;p.unv=KP_UNV;const l=d||1;kpBeweg(st,p,dx/l*KP_RUECK,dy/l*KP_RUECK,KP_WR);ev.push(['hieb',j,Math.round(s.x),Math.round(s.y),Math.round(k)]);}
}
// Ausweicher (Z67): kommt ein Held in seine Angriffsweite, springt er zurück (nicht durch Felsen, nicht aus dem Feld),
//   danach Abklingzeit, in der man ihn fängt. Flächen (Frost, Kettenblitz, Funkenwurf) treffen ihn wie jeden.
function kpWeichen(st,s,ev,lebt){
  if(s.wcd>0)return;
  for(const j in st.w){const p=st.w[j];if(!lebt(p))continue;const dx=s.x-p.x,dy=s.y-p.y,d=Math.hypot(dx,dy);if(d>=kpReichH(p)+4)continue;
    const l=d||1,kx=KP_W/2,ky=KP_H/2;let ux=dx/l,uy=dy/l;
    if(Math.hypot(s.x+ux*KP_WEICH_WEIT-kx,s.y+uy*KP_WEICH_WEIT-ky)<Math.hypot(s.x-kx,s.y-ky)){   // nicht zum Kristall hin: quer, weg vom Kristall
      const qx=-uy,qy=ux,seite=(qx*(s.x-kx)+qy*(s.y-ky))>=0?1:-1;ux=qx*seite;uy=qy*seite;}
    const [nx,ny]=kpFreiPunkt(st,Math.max(12,Math.min(KP_W-12,s.x+ux*KP_WEICH_WEIT)),Math.max(12,Math.min(KP_H-12,s.y+uy*KP_WEICH_WEIT)));
    ev.push(['weicht',Math.round(s.x),Math.round(s.y),Math.round(nx),Math.round(ny)]);s.x=nx;s.y=ny;s.wcd=KP_WEICH_CD;s.sw=0;return;}
}
function kpSchrittHeld(st,ein,dt,rnd){
  const ev=[],L=st.L;st.n++;
  const lebt=p=>p.held&&p.tot<=0;
  // Helden laufen (auch in Pausen): Richtung (Tastatur) oder Laufziel (Finger/Maus), Felsen bremsen
  for(const j in st.w){const p=st.w[j],e=ein[j];
    if(p.tot>0){p.tot-=dt;if(p.tot<=0){p.tot=0;p.lp=kpLpMax(p);kpRueckkehr(st,p);ev.push(['zurueck',j]);}continue;}
    if(!p.held||!e)continue;
    const tm=kpTempo(st,p)*dt;
    if(e.r){const l=Math.hypot(e.r[0],e.r[1]);if(l>0.01)kpBeweg(st,p,e.r[0]/l*tm,e.r[1]/l*tm,KP_WR);}
    else if(e.z){const dx=e.z[0]-p.x,dy=e.z[1]-p.y,d=Math.hypot(dx,dy),s=Math.min(d,tm);if(d>1)kpBeweg(st,p,dx/d*s,dy/d*s,KP_WR);}}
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
    let n=1,tor=-1;
    if(!L.wild){tor=kpTorNaechstes(st);if(tor<0){st.rest=0;n=0;}else{n=Math.min(st.torRest[tor],1+Math.floor(rnd()*(L.trupp||1)));st.torRest[tor]-=n;}}
    for(let i=0;i<n;i++)st.s.push(kpGegner(st,rnd,tor,i));
    st.rest-=n;
    // Belagerung: die Welle verteilt sich über L.spawnDauer Sekunden, unabhängig von der Spielerzahl
    st.spawn=L.spawnDauer?L.spawnDauer*60/Math.max(1,st.restStart||1)*Math.max(1,n):
      L.wild||!L.takt?Math.max(10,(62-9*Math.min(st.welle,5))/(0.5+0.25*st.nSp)):L.takt*1.5/(1+0.25*st.nSp)*Math.max(1,n);
  }
  // Zonen (Eisfeld, Bollwerk) altern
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
    let jz=null;
    if(T.jagd&&!st.ohneJagd){let bd=KP_JAGD;for(const j in st.w){const p=st.w[j];if(!lebt(p))continue;const d=Math.hypot(p.x-s.x,p.y-s.y);if(d<bd){bd=d;jz=j;}}}
    s.ziel=jz;
    if(jz){const p=st.w[jz];if(Math.hypot(p.x-s.x,p.y-s.y)>KP_WR+T.r-1){const offen=st.offen||kpSicht(st,s.x,s.y,p.x,p.y);kpZiehen(st,s,p.x,p.y,offen?null:kpHeldFluss(st,jz),s.v*f*dt,offen);}}
    else if(kpKriechen(st,s,s.v*f*dt)){
      if(s.typ==='f'&&st.auf&&st.auf.art==='flitzer')st.auf.weg=1;
      const sch=s.klein?KP_TEILBOSS_K:T.k;     // Teilbosse (Spaltermutter, Schattenschleim) kosten weniger als der ganze Boss
      if(!(st.buff.kschild>0)){st.k-=sch;if(st.auf&&st.auf.art==='ganz')st.auf.weg=1;ev.push(['kristall',s.x,s.y,sch]);}else ev.push(['schild',s.x,s.y]);
      continue;}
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
      if(kpHat(p,'laterne2')&&p.schutzW!==st.welle){p.schutzW=st.welle;p.lp=kpLpMax(p)*0.5;ev.push(['schutz',j,p.x,p.y]);}
      else{p.lp=0;p.tot=KP_AUSZEIT;st.auszeiten++;if(st.auf&&st.auf.art==='keinFall')st.auf.weg=1;ev.push(['faellt',j,p.x,p.y]);continue;}}
    if(p.gew>0){p.gew-=dt;if((p.gewT-=dt)<=0){const F=KP_HELDEN.kette.f[2];p.gewT=F.takt;
      const leb=st.s.filter(s=>s.hp>0);if(leb.length){const s=leb[Math.floor(rnd()*leb.length)];kpTreffer(st,j,s,kpFaehSchaden(st,p,kpWert(F.sch,p.rang[2])),ev);ev.push(['blitz',j,s.x,s.y]);}}}
    if(p.acool>0)continue;
    const H=KP_HELDEN[p.held],ziel=kpNaechster(st,p.x,p.y,kpReichH(p));
    if(!ziel)continue;
    p.angr++;let d=kpSchadenH(st,p);if(kpHat(p,'ring')&&p.angr%4===0)d*=2;
    kpTreffer(st,j,ziel,d,ev,1);
    if(H.a.lang||kpHat(p,'amulett'))ziel.frost=Math.max(ziel.frost||0,H.a.lang||60);
    ev.push(['zap',j,ziel.x,ziel.y]);
    const spr=(H.a.sprung||0)+(kpHat(p,'klinge')?1:0);let von=ziel;const hit=new Set([ziel]);
    for(let i=0;i<spr;i++){let nb=null,nd=60;for(const s of st.s){if(s.hp<=0||hit.has(s))continue;const dd=Math.hypot(s.x-von.x,s.y-von.y);if(dd<nd){nd=dd;nb=s;}}
      if(!nb)break;hit.add(nb);kpTreffer(st,j,nb,d*0.7,ev,1);ev.push(['zap',j,nb.x,nb.y]);von=nb;}
    p.acool=H.a.cd/(p.glueh>0?2:1);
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
      if(L.torWahl&&KP_TOR_ZOLL)for(const j in st.w)if(st.w[j].held)st.w[j].gold+=KP_TOR_ZOLL*Math.max(0,st.tore.length-st.torMin)*st.welle;   // Torzoll (Versuch)
      kpToreWuerfeln(st,st.tore.length);                // neue Lage, gleiche Zahl: steht die ganze Pause über fest (Ankündigung)
      st.welle++;kpWelleStart(st,st.welle);st.pause=(d&&d.pause)||L.pause||KP_PAUSE;st.bereit={};
      ev.push(['geschafft',st.welle-1]);}
  }
  return ev;
}
// ── Bot-Verstand (rein, auch für die Simulation)
// Laufziel: die offenen Tore verteilen sich reihum auf die Helden; der Bot steht in Reichweite vor seinem Gegner,
// kristallseitig. Wer gejagt wird, kämpft zuerst gegen seine Jäger. Ohne Tore (Wilde Wache): Sektoren um den Kristall.
function kpBotZiel(st,j,klug){
  const ids=Object.keys(st.w),n=Math.max(1,ids.length),k=Math.max(0,ids.indexOf(j)),mx=KP_W/2,my=KP_H/2,p=st.w[j];
  // Zero 16.12.: die Torlage ist verborgen, auch für Bots. Sie teilen sich das Feld in Sektoren um den Kristall und
  // sehen nur Gegner, die schon da sind (s.tor wird nicht gelesen).
  const dk=s=>Math.hypot(s.x-mx,s.y-my);
  const leb=st.s.filter(s=>s.hp>0);
  if(!leb.length){                                   // Wartepunkt: im eigenen Sektor nah am Kristall
    const a=(k+0.5)/n*Math.PI*2;return kpFreiPunkt(st,mx+Math.cos(a)*60,my+Math.sin(a)*60);}
  if(klug&&st.held&&p&&p.held&&p.tot<=0){let bed=null,bq=KP_BOT_WEICH;
    for(const s of leb){const q=kpSwingQ(s);if(q<=bq)continue;if(Math.hypot(p.x-s.x,p.y-s.y)<kpHiebWeite(s)+6){bed=s;bq=q;}}
    if(bed){const w=kpHiebWeite(bed)+12,dx=p.x-bed.x,dy=p.y-bed.y,d=Math.hypot(dx,dy)||1;
      return kpFreiPunkt(st,Math.max(KP_WR,Math.min(KP_W-KP_WR,bed.x+dx/d*w)),Math.max(KP_WR,Math.min(KP_H-KP_WR,bed.y+dy/d*w)));}}
  let pool=leb;
  if(klug){
    const jagt=leb.filter(s=>s.ziel===j);
    const mein=leb.filter(s=>{if(dk(s)<70)return true;const a=(Math.atan2(s.y-my,s.x-mx)+Math.PI*2)%(Math.PI*2);return Math.floor(a/(Math.PI*2)*n)===k;});
    if(jagt.length)pool=jagt;else if(mein.length)pool=mein;
  }
  const s=pool.slice().sort((a,b)=>dk(a)-dk(b))[klug?0:Math.min(pool.length-1,1)];
  if(!st.held||!p||!p.held)return [s.x,s.y];
  // Held: nicht in den Gegner hinein, sondern auf Angriffsweite zwischen Gegner und Kristall (klug); sonst direkt hin
  if(!klug)return [s.x,s.y];
  if(p.lp<kpLpMax(p)*0.35&&!p.trank){const a=Math.atan2(p.y-my,p.x-mx);return kpFreiPunkt(st,mx+Math.cos(a)*(KP_TREFF+KP_WR+6),my+Math.sin(a)*(KP_TREFF+KP_WR+6));}
  const r=kpReichH(p)*0.75,dx=mx-s.x,dy=my-s.y,d=Math.hypot(dx,dy)||1;
  return [s.x+dx/d*Math.min(r,d),s.y+dy/d*Math.min(r,d)];
}
// Heldenwahl: ergänzt das Team (erst die Helden, die noch keiner hat, in fester Reihenfolge)
function kpBotHeld(st,j){const da=Object.keys(st.w).filter(i=>i!==j).map(i=>st.w[i].held);
  const vor=['schmied','eis','kette','schild','laterne'].filter(h=>st.frei.includes(h));return vor.find(h=>!da.includes(h))||vor[0];}
const KP_BOT_KAUF=['trank','glut','sanduhr','mantel','ring','klinge','fernrohr'];
const KP_BOT_AUFW=['quelle','kaelte','blitz','antrieb','kraft','haut','leben'];   // Z67: Heldenleben zuletzt (vorn kostete es die Kristall-Abwehr: B-hart 2 × Omega 35 → 2 %)   // wohin ein Bot einzahlt, wenn seine Plätze voll sind
// Tor-Politik (Z37): 'min' bleibt bei der Mindestzahl; 'meister' öffnet ein Tor mehr, wenn die letzte Welle den Kristall
// nicht traf, der schwächste Held die Stufe KP_MEISTER_STUFE + 2 je Zusatz-Tor hat und der Kristall mindestens 60 % hält.
// Im Team entscheidet nur der Erste, damit nicht alle zugleich öffnen.
const KP_MEISTER_STUFE=4,KP_MEISTER_VERLUST=0;   // Verlust: so viel Kristall darf die letzte Welle gekostet haben (16.12., verdeckte Tore)
// Kaufpolitik des Meisters: die billigste offene Aufwertung (Haut, Kälte, Quelle, Kraft … abwechselnd statt eine nach der anderen)
// Z67: der Meister lässt Heldenleben aus (schützt Helden, nicht den Kristall)
function kpBilligsteAufw(st){let b=null,bp=1e9;KP_AUFW_LISTE.forEach(a=>{if(a==='leben')return;const n=st.aufw[a]|0;if(n>=kpAufwMax(a))return;const pr=kpAufwPreis(a,n)-(st.kasse[a]|0);if(pr<bp){bp=pr;b=a;}});return b;}
function kpBotTor(st,j,stil,cap){   // cap: höchstens so viele Tore (Z47: Meister bis 4)
  if(stil!=='meister'||!kpTorWahlOffen(st)||st.tore.length>=Math.min(KP_TOR_MAX,cap||KP_TOR_MAX)||Object.keys(st.w)[0]!==j||st.welle<2||st.torWelle===st.welle)return -1;   // höchstens ein Tor je Pause
  const extra=st.tore.length-st.torMin,stufe=Math.min(...Object.values(st.w).filter(p=>p.held).map(p=>p.stufe));
  if(st.kVerlust>KP_MEISTER_VERLUST||stufe<KP_MEISTER_STUFE+2*extra||st.k<st.kMax*0.6)return -1;
  // Zero 16.12.: die Lage würfelt sich, der Bot wählt nur „ein Tor mehr“ (Rückgabe: irgendein freier Platz, kpTorOeffnen würfelt)
  const frei=kpTorPool(st).find(t=>!st.tore.includes(t));return frei==null?-1:frei;}
// Aktionen eines Bots in einem Entscheidungsschritt: Punkt lernen, kaufen, einzahlen, Tor, bereit, Fähigkeiten.
// Rückgabe Liste [art,wert]. stil: 'min' (Standard) oder 'meister'.
function kpBotAktionen(st,j,klug,stil,cap){
  const p=st.w[j],out=[];if(!st.held||!p||!p.held)return out;
  // Lernen: Fähigkeit 1 → groß → 2
  if(p.fp>0)for(const f of [0,2,1])if(kpLernbar(st,j,f)){out.push(['l',f]);break;}
  const tor=kpBotTor(st,j,stil,cap);if(tor>=0)out.push(['t',tor]);
  if(kpLadenOffen(st)){
    const id=KP_BOT_KAUF.find(id=>!kpHat(p,id)&&p.items.length<KP_PLAETZE);
    const au=st.auf&&st.auf.art==='kasse'&&!st.auf.ok?st.auf:null;
    if(au&&!au.von[j]&&au.wohin&&kpAufwOffen(st)&&(st.aufw[au.wohin]|0)<kpAufwMax(au.wohin)&&p.gold>=1)out.push(['a',au.wohin]);   // Teamaufgabe II-2: der Bot zahlt mit ein, wenn ein Mitspieler angefangen hat
    else if(id&&p.gold>=KP_ITEMS[id].preis)out.push(['k',id]);
    else if(!id&&kpAufwOffen(st)){const a=stil==='meister'?kpBilligsteAufw(st):KP_BOT_AUFW.find(a=>(st.aufw[a]|0)<kpAufwMax(a));if(a&&p.gold>=1)out.push(['a',a]);}
    if(!st.bereit[j]&&!out.some(o=>o[0]==='k'||o[0]==='a'))out.push(['b',1]);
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
  akt.forEach(([a,w])=>{if(a==='l')kpLernen(st,j,w);else if(a==='k')kpKauf(st,j,w);else if(a==='b')kpBereit(st,j);
    else if(a==='a')kpEinzahlen(st,j,w,ev);else if(a==='t')kpTorOeffnen(st,j,w,ev);else if(a==='f')kpFaehigkeit(st,j,w,ev,z);});
}

// Netz-Kürzel: Gegnerart als Zahl
const KP_ART=['s1','s2','s3','f','p','t','h','g','b','j','a'];
const kpArt=s=>s.typ==='b'?'b':s.typ==='g'?'g':s.k||('s'+Math.min(3,s.max||1));
// Gegner verdichtet (Antigravity T2, 16.12.): Der Zustand reist ungesichert über den schnellen Kanal; über ~1200 B zerlegt
// SCTP ihn, und ein verlorenes Stück kostet den ganzen Schnappschuss. Je normalem Gegner 4 Zeichen aus einem JSON-sicheren
// Alphabet (93 Zeichen, ohne " und \): Lage auf 1 px (−16 … 495 × −16 … 335), Art × Eis/Frost, Leben in 6 Stufen, Bit „Balken“
// (Leben über 4 wie bisher). Bosse und Glieder reisen genau (wenige, großer Balken).
const KP_Z93=(()=>{let s='';for(let c=32;c<127;c++)if(c!==34&&c!==92)s+=String.fromCharCode(c);return s;})();
const kpGegnerBoss=s=>s.typ==='b'||s.typ==='g';
function kpGegnerPacken(liste){let out='';
  for(const s of liste){if(kpGegnerBoss(s))continue;
    const x=Math.max(0,Math.min(511,Math.round(s.x)+16)),y=Math.max(0,Math.min(351,Math.round(s.y)+16));
    const a=Math.max(0,KP_ART.indexOf(kpArt(s))),z=s.eis>0?2:s.frost>0?1:0;
    const hq=s.hp<=0?0:Math.max(1,Math.min(5,Math.round(s.hp/(s.max||1)*5))),gross=s.max>4?1:0;
    let v=((((y*512+x)*33+a*3+z)*6+hq)*2+gross);   // Z67: 11 Arten (33 = 11 × 3); Höchstwert 71,4 Mio < 93^4
    for(let i=0;i<4;i++){out+=KP_Z93[v%93];v=Math.floor(v/93);}}
  return out;}
// Ringe (Z67): nur ausholende normale Gegner, je 2 Zeichen: Platz in der Packfolge (Rest 93) und Hunderter × 10 + Stufe 1…9
function kpSwingPacken(liste){let out='',i=0;for(const s of liste){if(kpGegnerBoss(s))continue;const q=kpSwingQ(s);
  if(q>0&&i<279)out+=KP_Z93[i%93]+KP_Z93[Math.floor(i/93)*10+Math.max(1,Math.min(9,Math.round(q*9)))];i++;}return out;}
function kpSwingEntpacken(liste,t){for(let i=0;i+1<(t||'').length;i+=2){const c=KP_Z93.indexOf(t[i+1]),n=Math.floor(c/10)*93+KP_Z93.indexOf(t[i]);
  if(liste[n])liste[n].swq=(c%10)/9;}}
function kpGegnerEntpacken(t){const out=[];
  for(let i=0;i+3<t.length;i+=4){let v=0;for(let k=3;k>=0;k--)v=v*93+KP_Z93.indexOf(t[i+k]);
    const gross=v%2;v=Math.floor(v/2);const hq=v%6;v=Math.floor(v/6);const az=v%33;v=Math.floor(v/33);
    const x=v%512-16,y=Math.floor(v/512)-16,k=KP_ART[Math.floor(az/3)]||'s1',z=az%3;
    out.push({x,y,hp:gross?hq:1,max:gross?5:1,k,typ:k[0]==='s'?'s':k,eis:z===2?1:0,frost:z===1?1:0,boss:false});}
  return out;}
// flüchtige Ereignisse: reisen mit dem schnellen Zustand (Kommentar vor der Zeile: die Sim schneidet vor gKoop ab)
const kpFlink=e=>e[0]==='zap'||e[0]==='hieb'||e[0]==='weicht';
const gKoop={
  title:'💎 Kristallwacht',
  level:KP_LEVEL,
  levelFrei(i,sterneVon){const L=KP_LEVEL[i];if(!L)return false;   // kampagneErgebnis fragt auch nach dem Level hinter dem letzten
    return !!(L.wild||L.belagerung)||i===0||sterneVon(i-1)>=1;},     // Belagerung und Wilde Wache immer offen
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
        Math.floor(p.xp),p.fp,Math.floor(p.gold),p.rang.join(''),p.cd.map(c=>Math.ceil(c/6)).join(','),p.items.map(id=>String.fromCharCode(97+KP_ITEM_LISTE.indexOf(id))).join(''),p.trank,p.kraft,p.glueh>0?1:0,p.schutzW===st.welle?1:0];}
    const b=st.buff;
    const fest=ev?ev.filter(e=>!kpFlink(e)):[],zaps=ev?ev.filter(kpFlink):[];
    // v16.44: Ereignisse zuverlässig (Treffer, Welle, gewonnen/verloren …), Zustand schnell. Beim Schluss
    // reist der Zustand zuverlässig VOR dem Ereignis: der Gast rechnet ende() mit dem letzten Stand.
    const schluss=fest.some(e=>e[0]==='gewonnen'||e[0]==='verloren');
    if(fest.length&&!schluss)rtSend({t:'ke',ev:fest});
    (schluss?rtSend:rtSendSchnell)({t:'ks',lv:this.lv,w,s:kpGegnerPacken(st.s),sb:st.s.filter(kpGegnerBoss).map(s=>[Math.round(s.x),Math.round(s.y),Math.ceil(s.hp),s.max,KP_ART.indexOf(kpArt(s)),s.eis>0?2:s.frost>0?1:0,Math.round(kpSwingQ(s)*9)]),sw:kpSwingPacken(st.s)||undefined,
      k:st.k,km:st.kMax,welle:st.welle,p:Math.ceil(st.pause/60),ph:st.phase==='held'?1:0,ber:Object.keys(st.bereit),
      z:st.zonen.map(z=>[z[0],Math.round(z[1]),Math.round(z[2]),z[3]]),bf:[b.kschild>0?1:0,b.gold>0?1:0,b.leucht>0?1:0],
      to:st.tore,au:st.aufw,ka:st.kasse,af:st.auf?(st.auf.ok?2:1):0,ev:zaps.length?zaps:undefined});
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
      else if(art==='l')ok=kpLernen(st,myJid,wert);else if(art==='k')ok=kpKauf(st,myJid,wert);
      else if(art==='x')ok=kpVerkauf(st,myJid,wert);else if(art==='b')ok=kpBereit(st,myJid);
      else if(art==='t')ok=kpTorOeffnen(st,myJid,wert,ev);else if(art==='a')ok=kpEinzahlen(st,myJid,wert,ev);
      else if(art==='g')ok=kpGeben(st,myJid,wert[0],wert[1],ev);
      if(ok){this.ereignisse(ev);this.senden(ev);this.stand();this.wahlZeigen();this.knoepfe();}
      else if(art==='k'||art==='a'||art==='g'||art==='t')toast('Das geht gerade nicht.');
      return;}
    rtSend(art==='h'?{t:'kh',h:wert}:art==='f'?{t:'kf',f:wert,z:kpZielAus(st.w[myJid],this.zielEin())}:art==='l'?{t:'kl',f:wert}:
      art==='k'?{t:'kk',g:wert}:art==='x'?{t:'kx',i:wert}:art==='t'?{t:'kt',i:wert}:art==='a'?{t:'ka',a:wert}:
      art==='g'?{t:'kg',an:wert[0],m:wert[1]}:{t:'kb'});
  },
  onRt(from,d){
    if(isHost){const st=this.st;if(!st)return;
      if(d.t==='ki'){const ok=v=>Array.isArray(v)&&v.length===2&&v.every(Number.isFinite);this.ein[from]={z:ok(d.z)?d.z:null,r:ok(d.r)?d.r:null};return;}
      const ev=[];let ok=false;
      if(d.t==='kh')ok=kpHeld(st,from,d.h);
      else if(d.t==='kf')ok=kpFaehigkeit(st,from,d.f|0,ev,d.z||kpZielAus(st.w[from],this.ein[from]));
      else if(d.t==='kl')ok=kpLernen(st,from,d.f|0);
      else if(d.t==='kk')ok=kpKauf(st,from,d.g);
      else if(d.t==='kx')ok=kpVerkauf(st,from,d.i|0);
      else if(d.t==='kb')ok=kpBereit(st,from);
      else if(d.t==='kt')ok=kpTorOeffnen(st,from,d.i|0,ev);
      else if(d.t==='ka')ok=kpEinzahlen(st,from,String(d.a),ev);
      else if(d.t==='kg')ok=kpGeben(st,from,String(d.an),d.m,ev);     // Geber ist immer der Absender (from)
      if(ok){this.ereignisse(ev);this.senden(ev);this.stand();this.wahlZeigen();}
      return;}
    if(d.t==='ks'&&this.st){
      // Gast: das Level kommt vom Host (G2: weicht die eigene Levelnummer ab, gilt die des Hosts)
      if(d.lv!=null&&d.lv!==this.lv&&KP_LEVEL[d.lv]){clog('koop: Level vom Host übernommen',this.lv,'→',d.lv);
        this.lv=d.lv;levelNr=d.lv;const alt=this.st;this.st=kpNeu(Object.keys(alt.w),KP_LEVEL[d.lv]);}
      const st=this.st;
      for(const j in d.w){const q=st.w[j]||(st.w[j]=kpHeldNeu(st,0,0));const a=d.w[j];let h,r,cd,it;
        [q.zx,q.zy,h,q.lp,q.lpm,q.stufe,q.totS,q.pkt,q.xp,q.fp,q.gold,r,cd,it,q.trank,q.kraft,q.glueh,q.schutz]=a;
        q.held=h>=0?KP_HELDEN_LISTE[h]:null;q.rang=String(r).split('').map(Number);q.cd=String(cd).split(',').map(c=>(+c||0)*6);
        q.items=it?(String(it).includes(',')||String(it).length>KP_PLAETZE?String(it).split(','):String(it).split('').map(c=>KP_ITEM_LISTE[c.charCodeAt(0)-97]).filter(Boolean)):[];q.tot=q.totS*60;if(q.x==null||!q.x){q.x=q.zx;q.y=q.zy;}}
      for(const j in st.w)if(!d.w[j])delete st.w[j];
      const genau=([x,y,hp,max,a,z,q])=>{const k=KP_ART[a]||'s1';return {x,y,hp,max,k,typ:k[0]==='s'?'s':k,eis:z===2?1:0,frost:z===1?1:0,boss:k==='b'||k==='g',swq:(q|0)/9};};   // Bosse, Glieder (und Hosts vor 16.12.: alles)
      if(typeof d.s==='string'){const nor=kpGegnerEntpacken(d.s);kpSwingEntpacken(nor,d.sw);st.s=nor.concat((d.sb||[]).map(genau));}else st.s=(d.s||[]).map(genau);
      st.k=d.k;st.kMax=d.km;st.welle=d.welle;if(d.to)st.tore=d.to;st.aufw=d.au||{};st.kasse=d.ka||{};st.pause=d.p*60;st.phase=d.ph?'held':'spiel';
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
    else if(this.lauf&&!this.over&&ich&&ich.held&&kpLadenOffen(st)&&!this.ladenZu){
      const N=kpWellenZahl(st.L),voll=ich.items.length>=KP_PLAETZE,gold=Math.floor(ich.gold);
      const andere=Object.keys(st.w).filter(j=>j!==myJid&&st.w[j].held);
      // Reiter (Phase 3): Held (Gegenstände) · Kristall (Aufwertungen, gemeinsame Kasse) · Tore (Belagerung) · Geben (Mehrspieler)
      const reiter=[['held','🛒 Held']].concat(kpAufwOffen(st)?[['kristall','💎 Kristall']]:[],st.L.torWahl?[['tore','🚪 Tore']]:[],andere.length?[['geben','🤝 Geben']]:[]);
      if(!reiter.some(r=>r[0]===this.ladenReiter))this.ladenReiter='held';
      const R=this.ladenReiter;
      key='l'+R+'|'+gold+'|'+ich.items.join()+'|'+ich.fp+'|'+JSON.stringify(st.aufw)+JSON.stringify(st.kasse)+'|'+st.tore.join()+'|'+andere.map(j=>Math.floor(st.w[j].gold)).join();
      klasse='kpwahl laden';
      let inhalt='';
      if(R==='held')inhalt='<div class="kpl-gitter">'+KP_ITEM_LISTE.map(id=>{const I=KP_ITEMS[id],hat=ich.items.includes(id);
          const geht=!hat&&gold>=I.preis&&!voll;
          return '<button type="button" class="kpl-ware'+(geht?'':' aus')+'" data-k="'+id+'"'+(geht?'':' aria-disabled="true"')+'><span class="kpl-em">'+kpKw('laden',id,I.em)+'</span><span class="kpl-txt"><b>'+I.name+'</b><small>'+I.txt+'</small></span><span class="kpl-preis">'+(hat?'✓':I.preis)+'</span></button>';}).join('')+'</div>'+
        '<div class="kpl-meine"><span>Deine Sachen ('+ich.items.length+'/'+KP_PLAETZE+'):</span>'+(ich.items.length?ich.items.map((id,i)=>'<button type="button" class="kpl-mein" data-x="'+i+'" title="verkaufen für '+Math.floor(KP_ITEMS[id].preis/2)+'">'+kpKw('laden',id,KP_ITEMS[id].em)+'</button>').join(''):'<i>noch nichts</i>')+
        (ich.items.length?'<small>tippen = verkaufen (halber Preis)</small>':'')+'</div>';
      else if(R==='kristall')inhalt='<div class="kpw-unter">Alle zahlen in eine Kasse. Ein Tipp zahlt dein Gold ein, bis die Stufe bezahlt ist.</div><div class="kpl-gitter">'+
        KP_AUFW_LISTE.map(id=>{const A=KP_AUFW[id],n=st.aufw[id]|0,max=kpAufwMax(id),fertig=n>=max,preis=fertig?0:kpAufwPreis(id,n),drin=st.kasse[id]|0;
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
    el.className=klasse;el.hidden=!key;el.innerHTML=html;
    el.querySelectorAll('button').forEach(b=>b.onclick=()=>{
      if(b.dataset.r){this.ladenReiter=b.dataset.r;Klang.tipp();this.wahlZeigen();return;}
      if(b.getAttribute('aria-disabled')==='true'){if(b.dataset.h)toast('🔒 Sammle Sterne in den Lernkarten, um diesen Helden freizuschalten.');return;}
      Klang.tipp();
      if(b.dataset.h)this.tu('h',b.dataset.h);
      else if(b.dataset.k)this.tu('k',b.dataset.k);
      else if(b.dataset.a)this.tu('a',b.dataset.a);
      else if(b.dataset.t!=null)this.tu('t',+b.dataset.t);
      else if(b.dataset.g)this.tu('g',[b.dataset.g,+b.dataset.m]);
      else if(b.dataset.x!=null)this.tu('x',+b.dataset.x);
      else if(b.classList.contains('kpl-bereit'))this.bereitTippen();});
  },
  bereitTippen(){this.ladenZu=true;this.tu('b');this.wahlZeigen();this.stand();},
  ereignisse(ev){
    let neu=false;const st=this.st;
    ev.forEach(e=>{
      if(e[0]==='hieb'){(this.hiebe=this.hiebe||[]).push({j:e[1],t:performance.now()});const p=st&&st.w[e[1]];
        if(p&&p.x!=null)Saft.funken(p.x,p.y,'#fff2c0',8,1.6,14);if(e[1]===myJid)Klang.probe('hieb')||Klang.tipp();}
      if(e[0]==='weicht')this.fx.push({e,t:performance.now()});
      if(e[0]==='zap'){this.zaps.push({j:e[1],x:e[2],y:e[3],t:performance.now()});if(e[1]===myJid&&Math.random()<0.4)Klang.tipp();}
      if(e[0]==='weg'){const b=e[4]==='b';Saft.funken(e[2],e[3],b?'#ffd84a':'#3ddc97',b?30:8,b?3:1.6,16);neu=true;
        if(b){Klang.punkt();Saft.schuettel(6);}}
      if(e[0]==='kristall'){Klang.crash();if(soloMitBot())BotFig.reagiere('staunt',1200);Saft.schuettel(e[3]>1?8:4);Saft.funken(KP_W/2,KP_H/2,'#b493ff',14,2.2,22);neu=true;}
      if(e[0]==='geschafft'){
        // v16.67: Bestmarke schon bei jeder geschafften Welle buchen (vorher nur in ende(): ein verlassener oder
        // abgebrochener Lauf verlor seine Wellen). rekVor = Marke vor diesem Lauf, für „Neue Bestmarke!“ im Schlussbild.
        if(st&&st.L.belagerung){if(this.rekVor==null)this.rekVor=kampagneRekordLesen('welle_'+st.L.stufe,'koop');kampagneRekord('welle_'+st.L.stufe,e[1]+1);}
        clog('koop welle',e[1]+1,'von',st?kpWellenZahl(st.L):'?');
        Klang.punkt();if(soloMitBot())BotFig.reagiere('jubel',2000);toast('🌊 Welle '+e[1]+' geschafft!'+(st&&st.L.laden?' Der Laden ist offen.':''));this.ladenZu=false;neu=true;}
      if(e[0]==='boss'){Klang.countdown(true);Saft.schuettel(5);toast('👑 '+e[1]+' kommt!');}
      if(e[0]==='teilt')toast('💥 Er teilt sich!');
      if(e[0]==='tor'){neu=true;Klang.probe('tor_auf')||Klang.countdown(true);   // Ton Phase 4 (Medienwerkstatt)
        toast('🚪 '+(e[2]===myJid?'Du hast':esc(nameOf(e[2]))+' hat')+' ein Tor geöffnet. Mehr Gegner, mehr Beute!');}
      if(e[0]==='aufw'){neu=true;Klang.probe('aufwertung')||Klang.punkt();const A=KP_AUFW[e[1]];if(A)toast('💎 '+A.em+' '+A.name+(A.wieder?'':' Stufe '+e[2])+' für alle!');}
      if(e[0]==='gibt'){neu=true;if(e[2]===myJid){Klang.punkt();toast('🤝 '+esc(nameOf(e[1]))+' schenkt dir '+e[3]+' Gold');}else if(e[1]===myJid)toast('🤝 '+e[3]+' Gold verschenkt');}
      if(e[0]==='schutz'){Saft.funken(e[2],e[3],'#ffe7a0',12,2,18);if(e[1]===myJid)toast('🕯️ Die Schutzlaterne hat dich gerettet');}
      if(e[0]==='kblitz')this.fx.push({e,t:performance.now()});
      if(e[0]==='welle')Klang.countdown(true);
      if(e[0]==='aufgabe'){neu=true;Klang.punkt();toast('✨ Teamaufgabe geschafft! Gewinnt ihr, gibt es einen Stern mehr.');}
      if(e[0]==='stufe'){neu=true;if(e[1]===myJid){Klang.punkt();toast('⬆ Stufe '+e[2]+'!'+(st&&kpLernbar(st,myJid,0)||kpLernbar(st,myJid,1)||kpLernbar(st,myJid,2)?' Tippe ＋ zum Lernen':''));}}
      if(e[0]==='faellt'){neu=true;Saft.funken(e[2],e[3],'#ff8a8a',12,2,20);if(e[1]===myJid)toast('💫 Dein Held ist erschöpft. In 20 s ist er zurück am Kristall.');}
      if(e[0]==='trank'&&e[1]===myJid)toast('🧪 Heiltrank getrunken');
      if(e[0]==='schild')Saft.funken(e[1],e[2],'#bfeaff',6,1.4,12);
      if(e[0]==='fx'||e[0]==='blitz'||e[0]==='wurf')this.fx.push({e,t:performance.now()});
      if(e[0]==='helden'||e[0]==='zurueck'||e[0]==='faeh')neu=true;
    });
    if(neu){this.stand();this.wahlZeigen();this.knoepfe();}
  },
  stand(){
    const st=this.st;if(!st)return;const N=kpWellenZahl(st.L),ich=st.w[myJid];
    const krist=st.kMax<=12?'<span class="kp-punkte">'+kpSym('punkt','.7em').repeat(Math.max(0,st.k))+'<span style="opacity:.3">'+kpSym('punkt','.7em').repeat(Math.max(0,st.kMax-st.k))+'</span>'+'</span>':Math.max(0,st.k)+' / '+st.kMax;
    let html='<div class="chip">'+esc(st.L.name)+'</div><div class="chip kp-krist">'+kpSym('kristall')+krist+'</div>'
      +'<div class="chip">'+kpSym('welle')+'Welle '+Math.min(st.welle,N)+' von '+N+'</div>'
      +(ich&&ich.held&&st.held?'<div class="chip">'+kpSym('gold')+Math.floor(ich.gold)+'</div>'+(ich.fp?'<div class="chip kp-punkt">'+kpSym('plus')+ich.fp+' Punkt'+(ich.fp>1?'e':'')+'</div>':''):'')
      +(st.held&&st.L.laden&&kpLadenOffen(st)&&this.ladenZu&&(st.welle>1||st.L.torWahl)?'<button type="button" class="chip kp-laden-auf">'+kpSym('laden')+'Laden</button>':'')
      // Helden-Chips in eigener Hülle: sonst display:contents (wie vorher), Handy quer eine Spalte über dem Stick (joypad.css, v16.65)
      +'<div class="kp-helden">'+this.kinder().map(j=>{const p=st.w[j],H=p&&p.held&&KP_HELDEN[p.held];
        return '<div class="chip"><span class="cd" style="background:'+colorOf(j)+'"></span><span class="kp-txt">'+(H?kpKw('held',p.held,H.em)+' ':'')+'<span class="kp-nm">'+(j===myJid?'Du':esc(nameOf(j)))+'</span>'+
          (H?': St. '+p.stufe+(p.tot>0?' '+kpSym('pause'):''):' '+((p&&p.pkt)||0))+'</span></div>';}).join('')+'</div>';
    const A=st.auf&&KP_AUFGABE[st.auf.id];
    if(A)html+='<div class="chip kp-aufgabe'+(st.auf.ok?' ok':'')+'" title="'+esc(A.text)+'" aria-label="Teamaufgabe: '+esc(A.text)+(st.auf.ok?' Geschafft.':'')+'">'+kpSym(A.sym)+esc(A.kurz)+(st.auf.ok?kpSym('stern'):'')+'</div>';
    if(html===this.standKey)return;this.standKey=html;
    $('kp-stand').innerHTML=html;
    const auf=$('kp-stand').querySelector('.kp-laden-auf');
    if(auf)auf.onclick=()=>{this.ladenZu=false;this.wahlZeigen();this.stand();};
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
    (L.fels||[]).forEach(([fx,fy,fb,fh])=>{x.fillStyle='#2a2540';x.strokeStyle='rgba(170,160,210,.45)';x.lineWidth=2;
      x.beginPath();if(x.roundRect)x.roundRect(fx+1,fy+1,fb-2,fh-2,6);else x.rect(fx+1,fy+1,fb-2,fh-2);x.fill();x.stroke();
      // B2: Facetten, damit Felsen nicht wie Tasten wirken (Licht oben links, Schatten unten rechts, ein Riss)
      x.fillStyle='rgba(255,255,255,.10)';x.beginPath();x.moveTo(fx+3,fy+3);x.lineTo(fx+fb*0.7,fy+3);x.lineTo(fx+fb*0.35,fy+fh*0.55);x.lineTo(fx+3,fy+fh*0.6);x.fill();
      x.fillStyle='rgba(0,0,0,.28)';x.beginPath();x.moveTo(fx+fb-3,fy+fh*0.3);x.lineTo(fx+fb-3,fy+fh-3);x.lineTo(fx+fb*0.3,fy+fh-3);x.lineTo(fx+fb*0.6,fy+fh*0.6);x.fill();
      x.strokeStyle='rgba(20,16,36,.7)';x.lineWidth=1.2;x.beginPath();x.moveTo(fx+fb*0.35,fy+fh*0.55);x.lineTo(fx+fb*0.6,fy+fh*0.6);x.lineTo(fx+fb*0.72,fy+fh*0.85);x.stroke();});
    // Tore werden nicht gezeichnet (Zero 16.12.: „die position der tore wird nicht angezeigt, man weiß als spieler nie
    // von welcher richtung die gegner kommen“). Die Gegner erscheinen einfach am Rand.
    const aura=[['kaelte','rgba(150,220,255,'],['quelle','rgba(61,220,151,'],['antrieb','rgba(255,216,74,'],['blitz','rgba(180,147,255,']];
    aura.forEach(([id,f])=>{if(!(st.aufw&&st.aufw[id]))return;const A=KP_AUFW[id],r=Array.isArray(A.r)?A.r[Math.min(A.r.length,st.aufw[id])-1]:A.r;
      x.fillStyle=f+'.05)';x.strokeStyle=f+'.4)';x.lineWidth=1.5;x.setLineDash([2,6]);x.beginPath();x.arc(KP_W/2,KP_H/2,r,0,7);x.fill();x.stroke();x.setLineDash([]);});
    x.restore();
  },
  zeichne(){
    const cv=$('kp-cv'),x=cv.getContext('2d'),st=this.st;if(!st)return;
    if(!isHost)for(const j in st.w){const q=st.w[j];if(q.zx!=null){q.x+=(q.zx-q.x)*0.4;q.y+=(q.zy-q.y)*0.4;}}
    x.save();Saft.ruckAnwenden(x);
    const g=x.createRadialGradient(KP_W/2,KP_H/2,10,KP_W/2,KP_H/2,300);g.addColorStop(0,'#1a1440');g.addColorStop(1,'#070b18');
    x.fillStyle=g;x.fillRect(-20,-20,KP_W+40,KP_H+40);Bild.flaeche(x,'kp_boden',KP_W,KP_H);
    if(!st.L.wild&&st.L.farbe){x.globalAlpha=0.18;x.fillStyle=st.L.farbe;x.fillRect(0,0,KP_W,KP_H);x.globalAlpha=1;}   // Kapitel-Tönung (Platzhalter, Phase 4)
    this.zeichneFeld(x);
    const jetzt=performance.now();
    // Zonen: Eisfeld, Bollwerk
    st.zonen.forEach(z=>{x.fillStyle=z[0]==='eis'?'rgba(150,220,255,.18)':'rgba(184,196,255,.2)';x.strokeStyle=z[0]==='eis'?'rgba(190,235,255,.7)':'rgba(220,225,255,.8)';
      x.lineWidth=2;x.setLineDash(z[0]==='halt'?[6,4]:[]);x.beginPath();x.arc(z[1],z[2],z[3],0,7);x.fill();x.stroke();x.setLineDash([]);});
    const kq=st.k/st.kMax,puls=1+Math.sin(jetzt/300)*0.06,kr=KP_KR*puls*(0.6+0.4*kq);
    const kb=kr*2.3,bildNr=Math.floor(jetzt/90);   // Blender-Bildfolge: 24 Bilder, ~11 je Sekunde
    if(!Bild.bogen(x,kq<=0.5&&Bild.da('kp_kristall_riss_bogen')?'kp_kristall_riss_bogen':'kp_kristall_bogen',KP_W/2,KP_H/2-kr*0.15,kb,kb,bildNr,6,24))
    Saft.leucht(x,'#b493ff',24,()=>{x.fillStyle='#b493ff';x.beginPath();
      x.moveTo(KP_W/2,KP_H/2-kr);x.lineTo(KP_W/2+kr*0.7,KP_H/2);x.lineTo(KP_W/2,KP_H/2+kr);x.lineTo(KP_W/2-kr*0.7,KP_H/2);x.closePath();x.fill();});
    if(st.buff&&st.buff.kschild>0){x.strokeStyle='rgba(150,230,255,.85)';x.lineWidth=3;x.beginPath();x.arc(KP_W/2,KP_H/2,KP_TREFF+4+Math.sin(jetzt/120)*2,0,7);x.stroke();}
    st.s.forEach(s=>{this.zeichneGegner(x,s);this.zeichneRing(x,s);});
    this.zaps=this.zaps.filter(z=>jetzt-z.t<140);
    this.zaps.forEach(z=>{const p=st.w[z.j];if(!p)return;const H=p.held&&KP_HELDEN[p.held];x.strokeStyle=H?H.farbe:colorOf(z.j);x.lineWidth=2.5;x.globalAlpha=1-(jetzt-z.t)/140;
      x.beginPath();x.moveTo(p.x,p.y);x.lineTo(z.x,z.y);x.stroke();Bild.zeichne(x,'kp_zap',z.x,z.y,20,20);x.globalAlpha=1;});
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
    if(st.pause>0&&st.phase!=='held'&&this.lauf&&!this.over&&!(st.held&&kpLadenOffen(st)&&!this.ladenZu)){
      x.fillStyle='rgba(255,255,255,.8)';x.font='800 18px system-ui';x.textAlign='center';
      {const t=d&&d.boss?(d.boss.name||'Boss')+' kommt …':'Welle '+Math.min(st.welle,N)+' kommt in '+Math.ceil(st.pause/60)+' s',b=x.measureText(t).width;
        if(typeof Sym!=='undefined'&&Sym.zeichne(x,d&&d.boss?'krone':'welle',KP_W/2-b/2-4,34,18,x.fillStyle))x.fillText(t,KP_W/2+8,40);
        else x.fillText((d&&d.boss?'👑 ':'🌊 ')+t,KP_W/2,40);}}
    const boss=st.s.find(s=>s.typ==='b'&&!s.klein);
    if(boss){const bw=200;x.fillStyle='rgba(0,0,0,.55)';x.fillRect(KP_W/2-bw/2,8,bw,7);x.fillStyle='#ffd84a';x.fillRect(KP_W/2-bw/2,8,bw*Math.max(0,boss.hp)/boss.max,7);}
    Saft.zeichne(x,1,KP_W,KP_H);
    x.restore();
    this.knoepfe();
    if(st.pause>0){this.wahlZeigen();const uz=document.querySelector('#kp-wahl .kpl-zeit');if(uz)uz.textContent=Math.ceil(st.pause/60);}
    if((this._stT=(this._stT||0)+1)%15===0)this.stand();
  },
  // Ring des Ausholens (Z67): füllt sich ruhig im Uhrzeigersinn; ab zwei Dritteln zeigt ein dünner Kreis die Reichweite des Hiebs
  zeichneRing(x,s){const q=kpSwingQ(s);if(!(q>0.05))return;const boss=s.typ==='b',T=kpHiebTyp(s),rr=boss?(s.klein?24:32):T.r+5;
    x.save();x.strokeStyle='rgba(255,236,190,'+(0.3+0.6*q).toFixed(2)+')';x.lineWidth=boss?4:2.5;x.lineCap='round';
    x.beginPath();x.arc(s.x,s.y,rr,-Math.PI/2,-Math.PI/2+q*Math.PI*2);x.stroke();
    if(q>0.66){x.globalAlpha=Math.min(1,(q-0.66)*3)*0.85;x.lineWidth=boss?2:1.5;x.setLineDash(boss?[6,5]:[3,4]);x.beginPath();x.arc(s.x,s.y,kpHiebWeite(s)-KP_WR,0,7);x.stroke();}
    x.restore();},
  zeichneNacht(x){
    const st=this.st;if(!this.nebel){this.nebel=document.createElement('canvas');this.nebel.width=KP_W;this.nebel.height=KP_H;}
    const n=this.nebel.getContext('2d');n.globalCompositeOperation='source-over';n.clearRect(0,0,KP_W,KP_H);n.fillStyle='rgba(4,6,16,.78)';n.fillRect(0,0,KP_W,KP_H);
    n.globalCompositeOperation='destination-out';
    const loch=(px,py,r)=>{const g=n.createRadialGradient(px,py,r*0.55,px,py,r);g.addColorStop(0,'rgba(0,0,0,1)');g.addColorStop(1,'rgba(0,0,0,0)');n.fillStyle=g;n.beginPath();n.arc(px,py,r,0,7);n.fill();};
    for(const j in st.w){const p=st.w[j];if(p.x!=null&&!(p.tot>0))loch(p.x,p.y,150);}
    loch(KP_W/2,KP_H/2,60);
    x.drawImage(this.nebel,0,0);
  },
  zeichneFx(x,jetzt){
    const st=this.st;this.fx=this.fx.filter(f=>jetzt-f.t<450);
    this.fx.forEach(({e,t})=>{const a=1-(jetzt-t)/450,p=st.w[e[1]],H=p&&p.held&&KP_HELDEN[p.held],farbe=H?H.farbe:'#fff';
      x.save();x.globalAlpha=Math.max(0,a);x.strokeStyle=farbe;x.fillStyle=farbe;x.lineWidth=3;
      if(e[0]==='blitz'&&p){x.strokeStyle='#fff6a0';x.beginPath();x.moveTo(e[2],e[3]-40);x.lineTo(e[2]+5,e[3]-20);x.lineTo(e[2]-4,e[3]-12);x.lineTo(e[2],e[3]);x.stroke();}
      else if(e[0]==='kblitz'){x.strokeStyle='#d9c2ff';x.lineWidth=2.5;x.beginPath();x.moveTo(KP_W/2,KP_H/2);x.lineTo((KP_W/2+e[1])/2+6,(KP_H/2+e[2])/2-6);x.lineTo(e[1],e[2]);x.stroke();}
      else if(e[0]==='weicht'){x.strokeStyle='#9ff3ea';x.lineWidth=2;x.setLineDash([3,4]);x.beginPath();x.moveTo(e[1],e[2]);x.lineTo(e[3],e[4]);x.stroke();x.setLineDash([]);}
      else if(e[0]==='wurf'){x.strokeStyle='#3ddc97';x.beginPath();x.arc(e[1],e[2],12*(2-a),0,7);x.stroke();}
      else if(e[0]==='fx'){const id=e[2];
        if(id==='frostlanze'){x.strokeStyle='#bfeaff';x.lineWidth=8*a+2;x.beginPath();x.moveTo(e[5],e[6]);x.lineTo(e[3],e[4]);x.stroke();}
        else if(id==='kettenblitz'){x.strokeStyle='#fff6a0';x.beginPath();e[3].forEach(([px,py],i)=>i?x.lineTo(px,py):x.moveTo(px,py));x.stroke();}
        else if(id==='sprung'){x.setLineDash([4,6]);x.beginPath();x.moveTo(e[5],e[6]);x.lineTo(e[3],e[4]);x.stroke();x.setLineDash([]);}
        else if(id==='grossfrost'){x.fillStyle='rgba(190,235,255,.35)';x.fillRect(0,0,KP_W,KP_H);}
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
      const gr={s1:1,s2:2,s3:3,f:1,p:3,t:2,h:2,j:2,a:2}[a]||1,kl=a==='f'?0.75:1,sb='kp_schleimi'+gr+'_bogen',sg=(9+gr*2)*3.2*kl;
      if(a==='f'){x.strokeStyle='rgba(255,240,140,.5)';x.lineWidth=2;for(let i=-1;i<=1;i++){x.beginPath();x.moveTo(s.x-12,s.y+i*4);x.lineTo(s.x-20,s.y+i*4);x.stroke();}}
      let ok=false;if(Bild.da(sb)){x.globalAlpha=s.hp<s.max?0.8:1;ok=Bild.bogen(x,sb,s.x,s.y-sg*0.18,sg,sg,Math.floor(jetzt/(a==='f'?50:85)+s.x*0.1),6,12);x.globalAlpha=1;}
      if(!ok){x.fillStyle=a==='a'?'#5fd0c8':a==='j'?'#ff7a59':a==='f'?'#e8d44a':a==='p'?'#7d8a7a':a==='t'?'#c06bd6':a==='h'?'#5b8ad6':gr>1?'#3aa86b':'#3ddc97';x.beginPath();x.ellipse(s.x,s.y,(9+gr*2)*kl,(7+gr*2)*kl,0,0,7);x.fill();
        x.fillStyle='#0b101c';x.beginPath();x.arc(s.x-3,s.y-1,1.6,0,7);x.arc(s.x+3,s.y-1,1.6,0,7);x.fill();}
      if(a==='p'){x.strokeStyle='#c9d1c4';x.lineWidth=3;x.beginPath();x.arc(s.x,s.y,14,Math.PI*1.1,Math.PI*1.9);x.stroke();}   // Panzerschale
      if(a==='t'){x.strokeStyle='#e9b6ff';x.lineWidth=1.5;x.beginPath();x.moveTo(s.x,s.y-10);x.lineTo(s.x,s.y+10);x.stroke();}  // Teiler: Naht
      if(a==='h'){x.strokeStyle='rgba(140,180,255,.45)';x.lineWidth=1;x.beginPath();x.arc(s.x,s.y,KP_HTYPEN.h.schutz,0,7);x.stroke();
        x.font='10px system-ui';x.textAlign='center';if(!(typeof Sym!=='undefined'&&Sym.zeichne(x,'schild',s.x,s.y-16,10,'#bfeaff')))x.fillText('🛡️',s.x,s.y-12);}
      if(a==='f'){x.strokeStyle='#ffe066';x.lineWidth=1.5;x.beginPath();x.arc(s.x,s.y,sg*0.32,0,7);x.stroke();}
      if(a==='a'){x.strokeStyle='#9ff3ea';x.lineWidth=2;x.beginPath();x.arc(s.x,s.y,12,Math.PI*0.15,Math.PI*0.85);x.stroke();   // Ausweicher: türkiser Bogen, zwei Winkel
        [-4,4].forEach(k=>{x.beginPath();x.moveTo(s.x+k-3,s.y-16);x.lineTo(s.x+k,s.y-13);x.lineTo(s.x+k+3,s.y-16);x.stroke();});}
      if(a==='j'){x.strokeStyle='#ff7a59';x.lineWidth=2;x.beginPath();x.arc(s.x,s.y,13,0,7);x.stroke();   // Jäger: orange Ring mit zwei Zacken
        x.fillStyle='#ff7a59';[-1,1].forEach(k=>{x.beginPath();x.moveTo(s.x+k*5,s.y-12);x.lineTo(s.x+k*9,s.y-19);x.lineTo(s.x+k*10,s.y-10);x.fill();});}
      if(s.max>4&&s.hp<s.max){x.fillStyle='rgba(0,0,0,.5)';x.fillRect(s.x-9,s.y+11,18,3);x.fillStyle='#3ddc97';x.fillRect(s.x-9,s.y+11,18*Math.max(0,s.hp)/s.max,3);}
    }
    if(s.eis>0){x.fillStyle='rgba(190,235,255,.45)';x.beginPath();x.arc(s.x,s.y,s.typ==='b'?30:12,0,7);x.fill();}
    else if(s.frost>0){x.strokeStyle='rgba(170,225,255,.9)';x.lineWidth=2;x.beginPath();x.arc(s.x,s.y,s.typ==='b'?30:13,0,7);x.stroke();}
  },
  onLeave(j){if(this.st){delete this.st.w[j];delete this.st.bereit[j];}this.stand();},
  destroy(){if(this.raf)cancelAnimationFrame(this.raf);this.raf=0;clearInterval(this.takt);this.takt=0;
    const el=$('kp-wahl');if(el){el.hidden=true;el.innerHTML='';el.className='kpwahl';}
    const fb=$('kp-faeh');if(fb)fb.hidden=true;this.wahlKey='';this.knopfKey='';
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
  const setz=e=>{if(gameId!=='koop')return;if(e.pointerType!=='mouse'&&kpJp.an())return;const b=cv.getBoundingClientRect();
    gKoop.mein.z=[(e.clientX-b.left)/b.width*KP_W,(e.clientY-b.top)/b.height*KP_H];gKoop.mein.r=null;gKoop.eingabe();e.preventDefault();};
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
    if(k in KP_TASTEN_FAEH){e.preventDefault();gKoop.taste(KP_TASTEN_FAEH[k]);return;}
    const st=gKoop.st,knopf=e.target&&e.target.tagName==='BUTTON';
    if((k===' '||k==='enter')&&!knopf&&gKoop.lauf&&kpLadenOffen(st)){e.preventDefault();gKoop.bereitTippen();return;}
    if(k==='b'&&gKoop.lauf&&kpLadenOffen(st)){e.preventDefault();gKoop.ladenZu=!gKoop.ladenZu;gKoop.wahlZeigen();gKoop.stand();}});
  addEventListener('keyup',e=>{const k=String(e.key||'').toLowerCase();if(gKoop.tasten.delete(k))richtung();});
  addEventListener('blur',()=>{if(gKoop.tasten.size){gKoop.tasten.clear();richtung();}});
})();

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
