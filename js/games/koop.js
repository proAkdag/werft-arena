/* ════════════ SPIEL · KRISTALLWACHT (Hero-Defense · 1–4 · braucht Blitz) ══
   v16.18 (Zero 13.12.): Alle zusammen schützen den Kristall. Fällt der Kristall: „Fast!“, nie Schuld.
   Phase 2 (15.12.): Kampagne als Daten (KP_LEVEL), Gegner auf festen Wegen (Wegpunktlisten, O(1) je Gegner).
   Phase 2b (15.12., Zero Z25–Z33, Bauplan `_arbeit/kristall/ENTWURF_HELDEN.md`): Hero-Defense.
   Jedes Kind wählt einen Helden (5, freigeschaltet über Sterne, Z29/Z32), läuft per Finger, greift
   automatisch an und zündet 3 Fähigkeiten über Daumen-Knöpfe (Z27). Erfahrung → Stufe 1–15 → Fähigkeitspunkt,
   Gold → Laden zwischen den Wellen; beides wählt jedes Kind nur für die eigene Figur (Z13) und nur in der
   Partie (Z15). Hauptmodus: die große Belagerung, 24 Wellen, Bosse bei 6/12/18/24, Stufen Normal/Hart/Unmöglich (Z31).
   Rollen- und Kartenwahl (Phase 2) sind mit den Helden entfallen (Z33).
   Ohne Level (`kpNeu(ids)`, Prüfstand `_tests/koop_test.js`) gelten die alten Wächter-Regeln von v16.18.
   Host rechnet (kpSchritt, rein und testbar). Netz: Laufziel {t:'ki',z} · Held {t:'kh',h} · Fähigkeit {t:'kf',f} ·
   Punkt {t:'kl',f} · Kauf {t:'kk',g} · Verkauf {t:'kx',i} · bereit {t:'kb'} · Zustand {t:'ks'}.
   Alles vor dem Spielobjekt gKoop ist rein (keine DOM-, Netz- oder Spielzustände) und wird
   von `_tests/koop_sim.js` und den Suiten `_tests/koop_*` direkt geladen. */
const KP_W=480,KP_H=320,KP_KR=22,KP_WR=11,KP_REICH=60,KP_COOL=22,KP_V=2.2,KP_WELLEN=5,KP_KRISTALL=10,KP_PAUSE=150,
  KP_WAHLZEIT=1200,KP_MAXGEGNER=40,KP_TREFF=KP_KR+6,KP_STUFE_MAX=15,KP_PLAETZE=4,KP_ZIEL=150;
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
  trank:   {em:'🧪',name:'Heiltrank',     txt:'+60 Leben, wenn es knapp wird (3×)',preis:40,ladung:3},
  stiefel: {em:'👢',name:'Flinke Stiefel',txt:'Tempo +25 %',preis:80},
  fernrohr:{em:'🔭',name:'Fernrohr',      txt:'Reichweite +20 %',preis:90},
  glut:    {em:'🔥',name:'Glutstein',     txt:'Grundschaden +2',preis:110},
  sanduhr: {em:'⏳',name:'Sanduhr',       txt:'Abklingzeiten −20 %',preis:140},
  magnet:  {em:'🧲',name:'Goldmagnet',    txt:'+30 % Gold',preis:120},
  mantel:  {em:'🧥',name:'Eisenmantel',   txt:'Leben +80',preis:100},
  ring:    {em:'💍',name:'Funkenring',    txt:'jeder 4. Angriff doppelt',preis:160},
  splitter:{em:'💎',name:'Kristallsplitter',txt:'Kristall +2 Leben (einmal)',preis:150,sofort:1},
  klinge:  {em:'🗡️',name:'Sturmklinge',   txt:'Angriff springt weiter',preis:220},
  amulett: {em:'📿',name:'Frostamulett',  txt:'Angriff macht langsam',preis:200},
  laterne2:{em:'🕯️',name:'Rückkehrlaterne',txt:'nach dem Fallen doppelt so schnell zurück',preis:90},
};
const KP_ITEM_LISTE=Object.keys(KP_ITEMS);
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
  g: {hp:120,xp:15,gold:8,dps:10,k:2,r:10,glied:1},             // Glied des Eiswurms
  b: {hp:400,xp:120,gold:60,dps:12,k:5,r:26},                   // Boss (Leben aus der Welle)
};
const KP_TYP_LISTE=['s','f','b','p','t','h','g'];
const KP_MIX_LISTE=['s1','s2','s3','f','p','t','h'];
const kpSkala=n=>[0.75,1,1.25,1.5][Math.max(1,Math.min(4,n))-1];   // Gegner je Welle nach Spielerzahl (ENTWURF §4)
const kpLebenSkala=n=>[1,1,1.1,1.2][Math.max(1,Math.min(4,n))-1];
const kpBossSkala=n=>[0.8,1,1.4,1.8][Math.max(1,Math.min(4,n))-1];
// ── Wege. Alle enden im Kristall (240,160); Wegenden schräg, zwischen den Startplätzen.
//    ab: Weg öffnet erst ab so vielen Spielern · welle: Weg öffnet erst ab dieser Welle (Belagerung).
const KP_WEGE_VIER=[
  {p:[[-12,40],[150,40],[150,70],[176,96],[240,160]]},
  {p:[[492,280],[330,280],[330,250],[304,224],[240,160]]},
  {p:[[300,-12],[300,30],[400,30],[400,70],[330,70],[304,96],[240,160]]},
  {p:[[180,332],[180,295],[80,295],[80,250],[150,250],[176,224],[240,160]]}];
// ── Die große Belagerung (ENTWURF_HELDEN (e)): 24 Wellen als Daten, erzeugt aus vier Abschnitten.
//    Je Abschnitt: Anzahl (2 Spieler) von–bis, Mischung, Tempo; Bosse bei 6/12/18/24.
const KP_BELAGERUNG={
  abschnitte:[
    {von:1, bis:5, n:[14,22],mix:w=>({s1:Math.max(.2,.7-.1*w),s2:.3,s3:w>=4?.1:0,f:w>=3?.2:0}),tempo:1},
    {von:7, bis:11,n:[24,32],mix:()=>({s1:.15,s2:.3,s3:.15,f:.15,p:.12,t:.13}),tempo:1.04},
    {von:13,bis:17,n:[32,40],mix:()=>({s1:.1,s2:.25,s3:.2,f:.12,p:.12,t:.11,h:.1}),tempo:1.08,nacht:1},
    {von:19,bis:23,n:[40,40],mix:()=>({s2:.2,s3:.25,f:.15,p:.15,t:.12,h:.13}),tempo:1.15}],
  // Boss-Leben hier als Grundwert; im Spiel × Wachstum^(Welle−1) × Stufe × Spielerzahl (kpBossSkala)
  bosse:{
    6: {n:16,name:'Großglibber',boss:{hp:180,v:0.22,wurf:300,weg:0}},
    12:{n:20,name:'Eiswurm',boss:{glieder:8,hp:45,v:0.3,weg:1}},
    18:{n:24,name:'Spaltermutter',boss:{hp:380,v:0.2,teil:2,teilHp:160,weg:2}},
    24:{n:12,name:'Schattenschleim',boss:{hp:650,v:0.16,wurf:360,wurfTyp:'h',teil:2,teilHp:220,weg:0,end:1}}},
  wachstum:1.06,                                     // Gegnerleben je Welle (gemessen: mit 1,07 holten Helden ab Welle 18 nicht mehr auf)
};
// Stufen (Z31): Normal · Hart · Unmöglich (möglich, verlangt Können). hp/n: Faktor auf Leben/Anzahl, k: Kristall.
// Gestimmt per Simulation (`_tests/koop_belagerung_test.js`, Zielwerte im Level): Normal für Kind + Pieps,
// Hart für vier gut spielende Kinder (etwa jede zweite Partie), Unmöglich nur mit bester Wahl (selten, > 0 %).
const KP_STUFEN={
  normal:    {name:'Normal',    hp:0.17,n:0.9, k:25,tempo:0.95},
  hart:      {name:'Hart',      hp:0.85,n:1.0, k:20,tempo:1},
  unmoeglich:{name:'Unmöglich', hp:0.9, n:1.05,k:15,tempo:1.08},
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
  return {id:'B-'+stufe,rekord:'welle_'+stufe,rekordText:n=>n>24?'geschafft':'Welle '+n+' von 24',name:'Belagerung · '+S.name,kapitel:'Die große Belagerung',farbe:'#3a1f5c',helden:1,laden:1,
    belagerung:1,stufe,stufeDaten:S,kristall:S.k,tempo:0.42*S.tempo,hpF:S.hp,nF:S.n,ring:95,takt:30,trupp:3,spawnDauer:36,pause:1200,maxGegner:60,
    wege:KP_WEGE_VIER.map((g,i)=>Object.assign({welle:[1,1,7,19][i]},g)),wellen:kpBelagerungWellen(),ohneSterne:1,ziel};
}
// ── Kampagne: Kapitel I (Grundlagen) · Kapitel II (Aufstieg und Laden) · Belagerung · Wilde Wache.
//    ziel: Zielwerte der Suiten (Siegquote als Anteil, Dauer-Median in s) · Solo = Kind-Modell + Pieps.
const KP_LEVEL=[
  {id:'I-1',name:'Erste Wache',kapitel:'Ⅰ · Kristallgarten',farbe:'#2e6b3a',helden:1,tempo:0.4,ring:90,takt:70,trupp:2,spawnDauer:26,hpF:1,pause:300,
   lehre:'Lauf zu den Schleimis · dein Held greift von selbst an',
   wege:[{p:[[60,-12],[60,45],[420,45],[420,95],[240,95],[240,160]]},
         {ab:3,p:[[-12,290],[120,290],[120,240],[240,240],[240,160]]},
         {ab:4,p:[[492,290],[360,290],[360,250],[240,250],[240,160]]}],
   wellen:[{n:14,mix:{s1:.8,s2:.2}},{n:18,mix:{s1:.7,s2:.3}},{n:22,mix:{s1:.6,s2:.4}},{n:26,mix:{s1:.5,s2:.5}}],
   ziel:{solo:[0.9,1],still:[0,0.30],dauer:[120,300]}},
  {id:'I-2',name:'Kreuzweg',kapitel:'Ⅰ · Kristallgarten',farbe:'#2e6b3a',helden:1,laden:1,tempo:0.45,ring:95,takt:50,trupp:3,spawnDauer:26,hpF:0.7,pause:600,
   lehre:'Zwei Wege · nach jeder Welle kannst du einkaufen',
   wege:[{p:[[100,-12],[100,70],[240,70],[240,160]]},
         {p:[[380,332],[380,250],[240,250],[240,160]]},
         {ab:3,p:[[-12,30],[30,30],[30,100],[180,100],[180,20],[300,20],[300,90],[240,160]]},
         {ab:4,p:[[492,300],[450,300],[450,230],[300,230],[240,160]]}],
   wellen:[{n:12,mix:{s1:.6,s2:.4}},{n:16,mix:{s1:.5,s2:.5}},{n:20,mix:{s1:.4,s2:.5,s3:.1}},{n:24,mix:{s1:.3,s2:.5,s3:.2}}],
   ziel:{solo:[0.85,1],still:[0,0.10],dauer:[120,300]}},
  {id:'I-3',name:'Engstelle',kapitel:'Ⅰ · Kristallgarten',farbe:'#2e6b3a',helden:1,laden:1,tempo:0.55,ring:95,takt:30,trupp:4,spawnDauer:28,hpF:0.7,pause:600,
   lehre:'Flitzer sind schnell · stell dich an die Engstelle',
   wege:[{p:[[-12,30],[70,30],[70,85],[240,85],[240,160]]},
         {p:[[240,-12],[240,85],[240,160]]},
         {p:[[492,30],[410,30],[410,85],[240,85],[240,160]]},
         {ab:3,p:[[300,332],[300,265],[170,265],[170,240],[240,240],[240,160]]}],
   wellen:[{n:16,mix:{s1:.3,s2:.4,f:.3}},{n:20,mix:{s1:.2,s2:.4,s3:.1,f:.3}},{n:24,mix:{s1:.1,s2:.4,s3:.2,f:.3}},
           {n:28,mix:{s2:.4,s3:.3,f:.3}},{n:32,mix:{s2:.3,s3:.4,f:.3}}],
   ziel:{solo:[0.8,1],still:[0,0.10],dauer:[120,300],drei:[0,0.6]}},
  {id:'I-4',name:'König Glibber',kapitel:'Ⅰ · Kristallgarten',farbe:'#2e6b3a',helden:1,laden:1,tempo:0.42,ring:95,takt:45,trupp:3,spawnDauer:28,hpF:0.5,pause:600,
   lehre:'Der Boss kommt · zünde deine Fähigkeit',
   wege:KP_WEGE_VIER.map((g,i)=>Object.assign({ab:[0,0,3,4][i]||undefined},g)),
   wellen:[{n:18,mix:{s1:.6,s2:.4}},{n:20,mix:{s1:.5,s2:.5}},{n:22,mix:{s1:.4,s2:.4,s3:.2}},
           {n:12,mix:{s1:.6,s2:.4},boss:{name:'König Glibber',hp:150,v:0.2,wurf:240,weg:0}}],
   ziel:{solo:[0.65,0.9],stark:[0.95,1],still:[0,0.10],dauer:[120,300]}},
  {id:'II-1',altIndex:-1,name:'Erste Stufen',kapitel:'Ⅱ · Kristallhöhle',farbe:'#24476b',helden:1,laden:1,tempo:0.45,ring:95,takt:36,trupp:3,spawnDauer:30,hpF:0.5,xpF:1.5,pause:600,
   lehre:'Sammle Erfahrung · lerne neue Fähigkeiten',
   wege:KP_WEGE_VIER.map((g,i)=>Object.assign({ab:[0,0,3,4][i]||undefined},g)),
   wellen:[{n:18,mix:{s1:.6,s2:.4}},{n:22,mix:{s1:.4,s2:.5,s3:.1}},{n:24,mix:{s1:.3,s2:.5,s3:.2}},{n:26,mix:{s1:.2,s2:.5,s3:.2,f:.1}},
           {n:28,mix:{s2:.5,s3:.3,f:.2}}],
   ziel:{solo:[0.7,1],still:[0,0.10],dauer:[150,300]}},
  {id:'II-2',name:'Der Laden',kapitel:'Ⅱ · Kristallhöhle',farbe:'#24476b',helden:1,laden:1,tempo:0.48,ring:95,takt:34,trupp:3,spawnDauer:30,hpF:0.4,xpF:1.5,pause:900,
   lehre:'Gold sammeln · im Laden für deinen Helden kaufen',
   wege:KP_WEGE_VIER.map((g,i)=>Object.assign({ab:[0,0,3,4][i]||undefined},g)),
   wellen:[{n:20,mix:{s1:.5,s2:.5}},{n:24,mix:{s1:.3,s2:.5,s3:.2}},{n:26,mix:{s2:.5,s3:.3,f:.2}},{n:28,mix:{s2:.4,s3:.4,f:.2}},
           {n:30,mix:{s2:.3,s3:.5,f:.2}}],
   ziel:{solo:[0.6,0.95],still:[0,0.10],dauer:[150,300]}},
  {id:'II-3',name:'Panzerschale',kapitel:'Ⅱ · Kristallhöhle',farbe:'#24476b',helden:1,laden:1,tempo:0.45,ring:95,takt:38,trupp:3,spawnDauer:30,hpF:0.2,xpF:2,pause:900,
   lehre:'Panzerschalen halten viel aus · Fähigkeiten treffen voll',
   wege:KP_WEGE_VIER.map((g,i)=>Object.assign({ab:[0,0,3,4][i]||undefined},g)),
   wellen:[{n:20,mix:{s1:.3,s2:.4,p:.3}},{n:22,mix:{s2:.4,s3:.2,p:.3,f:.1}},{n:24,mix:{s2:.3,s3:.3,p:.3,f:.1}},
           {n:26,mix:{s2:.2,s3:.3,p:.3,t:.2}},{n:28,mix:{s2:.2,s3:.3,p:.3,t:.2}}],
   ziel:{solo:[0.55,0.95],still:[0,0.10],dauer:[150,300]}},
  {id:'II-4',name:'Eiswurm',kapitel:'Ⅱ · Kristallhöhle',farbe:'#24476b',helden:1,laden:1,tempo:0.45,ring:95,takt:36,trupp:3,spawnDauer:30,hpF:0.3,xpF:3,pause:900,
   lehre:'Der Eiswurm kommt in Gliedern · spar dir die große Fähigkeit',
   wege:KP_WEGE_VIER.map((g,i)=>Object.assign({ab:[0,0,3,4][i]||undefined},g)),
   wellen:[{n:22,mix:{s1:.3,s2:.4,s3:.2,f:.1}},{n:24,mix:{s2:.4,s3:.3,p:.2,f:.1}},{n:26,mix:{s2:.3,s3:.3,p:.2,t:.2}},
           {n:28,mix:{s2:.3,s3:.3,p:.2,t:.2}},{n:12,mix:{s2:.5,s3:.5},boss:{name:'Eiswurm',glieder:6,hp:60,v:0.28,weg:1}}],
   ziel:{solo:[0.5,0.9],stark:[0.9,1],still:[0,0.10],dauer:[150,300]}},
  kpBelagerung('normal', {solo:[0.4,0.85],mittel2:[0.7,1],dauer:[900,1500]}),
  kpBelagerung('hart',   {solo:[0,0.3],mittel4:[0.35,0.75],stark4:[0.35,0.95],dauer:[900,1500]}),
  kpBelagerung('unmoeglich',{mittel4:[0,0.25],stark4:[0.05,0.4],falsch4:[0,0],dauer:[900,1500]}),
  {id:'W',name:'Wilde Wache',kapitel:'Freies Spiel',farbe:'#1a1440',wild:1,helden:1,laden:1,hpF:0.2,pause:600,ohneSterne:1,
   ziel:{solo:[0.6,1],still:[0,0.10],dauer:[45,300]}},
];
const KP_WILD=KP_LEVEL[KP_LEVEL.length-1];
const KP_ALT={id:'alt',name:'Wilde Wache',wild:1};   // ohne Level (Prüfstand): Wächter-Regeln von v16.18
// Helden-Freischaltung (Z29/Z32): Funkenschmied frei, die anderen über die Sterne eines Kapitels (solo, gerätelokal)
function kpKapitelSterne(kap,sterneVon){let s=0;KP_LEVEL.forEach((L,i)=>{if(L.id.split('-')[0]===kap)s+=sterneVon(i)|0;});return s;}
function kpHeldFrei(h,sterneVon){const F=KP_HELDEN[h]&&KP_HELDEN[h].frei;return !F||kpKapitelSterne(F.kap,sterneVon)>=F.sterne;}
function kpWellenGroesse(w,n){return Math.round((4+3*w)*(0.35+0.37*n));}
function kpWellenZahl(L){return L.wild?KP_WELLEN:L.wellen.length;}
function kpWege(L,nSp){return L.wild?[]:L.wege.filter(g=>!g.ab||nSp>=g.ab);}
// Startplätze am Ring: ohne Wege gleichmäßig verteilt; mit Wegen dort, wo die Wege am weitesten weg sind
// (einmal je Partie, 72 Winkel × Wegstücke), damit Stillstehen nie von selbst reicht.
function kpStartWinkel(wege,n,r){
  const gleich=[...Array(n)].map((_,i)=>i/Math.max(1,n)*Math.PI*2);if(!wege.length)return gleich;
  const ab=(px,py,a,b)=>{const vx=b[0]-a[0],vy=b[1]-a[1],l=vx*vx+vy*vy||1,t=Math.max(0,Math.min(1,((px-a[0])*vx+(py-a[1])*vy)/l));
    return Math.hypot(px-a[0]-t*vx,py-a[1]-t*vy);};
  const kand=[...Array(72)].map((_,i)=>{const w=i/72*Math.PI*2,x=KP_W/2+Math.cos(w)*r,y=KP_H/2+Math.sin(w)*r;
    let d=1e9;wege.forEach(g=>{for(let k=0;k+1<g.p.length;k++)d=Math.min(d,ab(x,y,g.p[k],g.p[k+1]));});return {w,d};});
  const wahl=[],abst=Math.PI*2/n*0.5,dw=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
  kand.slice().sort((a,b)=>b.d-a.d).forEach(c=>{if(wahl.length<n&&wahl.every(w=>dw(w,c.w)>=abst))wahl.push(c.w);});
  while(wahl.length<n)wahl.push(gleich[wahl.length]);
  return wahl;
}
// opt.frei: wählbare Helden (Solo: freigeschaltete; Mehrspieler: alle) · opt.ohneAufstieg: Gegenfall G1
function kpNeu(ids,L,opt){
  L=L||KP_ALT;opt=opt||{};
  const nSp=ids.length,held=!!L.helden,frei=(opt.frei||KP_HELDEN_LISTE).filter(h=>KP_HELDEN[h]);
  const kMax=L.kristall||KP_KRISTALL,wegeAlle=kpWege(L,nSp);
  const st={L,w:{},s:[],k:kMax,kMax,welle:1,rest:0,spawn:0,pause:held?Math.min(300,L.pause||KP_PAUSE):KP_PAUSE,n:0,
    nSp,wegeAlle,wege:wegeAlle.filter(g=>!g.welle||g.welle<=1),phase:'spiel',boss:0,held,
    frei:frei.length?frei:['schmied'],wahlBis:KP_WAHLZEIT,bereit:{},zonen:[],buff:{},neu:[],ohneAufstieg:!!opt.ohneAufstieg};
  const r0=Math.max(60,L.ring||0),winkel=kpStartWinkel(wegeAlle,nSp,r0);
  ids.forEach((j,i)=>{const a=winkel[i];
    st.w[j]=held?kpHeldNeu(st,KP_W/2+Math.cos(a)*r0,KP_H/2+Math.sin(a)*r0):{x:KP_W/2+Math.cos(a)*r0,y:KP_H/2+Math.sin(a)*r0,cool:0,pkt:0,zaps:0};});
  if(held){if(st.frei.length===1)ids.forEach(j=>kpHeldSetzen(st,j,st.frei[0]));else st.phase='held';}
  st.rest=st.restStart=kpWelleRest(st,1);
  return st;
}
function kpHeldNeu(st,x,y){
  return {x,y,held:null,lp:100,stufe:1,xp:0,fp:1,rang:[0,0,0],cd:[0,0,0],acool:0,gold:0,items:[],trank:0,splitter:0,
    kraft:0,tot:0,pkt:0,angr:0,glueh:0,gew:0,gewT:0,goldT:0};
}
function kpHeldSetzen(st,j,h){const p=st.w[j];p.held=h;p.lp=kpLpMax(p);}
function kpWaechterNeu(st,j){   // Nachzügler: Held mit dem ersten freien Helden (Wahl ist dann vorbei), steht am Kristall
  if(!st.held)return st.w[j]={x:KP_W/2,y:KP_H/2+50,cool:0,pkt:0,zaps:0};
  const p=st.w[j]=kpHeldNeu(st,KP_W/2,KP_H/2+(st.L.ring||60)+4);if(st.phase!=='held')kpHeldSetzen(st,j,st.frei[0]);return p;}
// ── Heldenwerte aus Stufe, Gegenständen und Wirkungen
const kpHat=(p,id)=>p.items.includes(id);
const kpLpMax=p=>100+8*(p.stufe-1)+(kpHat(p,'mantel')?80:0);
const kpTempo=p=>KP_V*(kpHat(p,'stiefel')?1.25:1);
const kpReichH=p=>KP_HELDEN[p.held].a.r*(kpHat(p,'fernrohr')?1.2:1);
const kpSchadenH=(st,p)=>(KP_HELDEN[p.held].a.sch+(kpHat(p,'glut')?2:0))*(1+0.08*(p.stufe-1))*(1+0.1*p.kraft)*(st.buff.leucht>0?1+st.buff.leuchtMehr:1);
const kpFaehSchaden=(st,p,v)=>v*(1+0.05*(p.stufe-1))*(st.buff.leucht>0?1+st.buff.leuchtMehr:1);
const kpAbkl=(p,f)=>Math.round(kpWert(KP_HELDEN[p.held].f[f].cd,p.rang[f])*(kpHat(p,'sanduhr')?0.8:1));
function kpWelleRest(st,w){
  if(st.L.wild)return kpWellenGroesse(w,st.nSp)+(st.held?Math.round(w*1.5):0);
  const d=st.L.wellen[w-1];return d?Math.round(d.n*kpSkala(st.nSp)*(st.L.nF||1)):0;
}
// ── Wahlen und Kauf: jedes Kind nur für die eigene Figur (Z13). Rückgabe true = angenommen.
function kpHeld(st,j,h){const p=st.w[j];
  if(!st.held||!p||st.phase!=='held'||!st.frei.includes(h))return false;kpHeldSetzen(st,j,h);return true;}
function kpLernbar(st,j,f){const p=st.w[j];if(!p||!p.held||p.fp<1||f<0||f>2)return false;
  const r=p.rang[f];return r<3&&p.stufe>=kpSchwelle(f,r+1);}
function kpLernen(st,j,f){if(!kpLernbar(st,j,f))return false;const p=st.w[j];p.rang[f]++;p.fp--;return true;}
// Kraft: Punkte, die keine Fähigkeit mehr nehmen kann (alle Ränge voll), werden ab Stufe 10 zu +10 % Grundschaden
function kpKraftPruefen(p){if(p.fp>0&&p.stufe>=10&&![0,1,2].some(f=>p.rang[f]<3&&p.stufe>=kpSchwelle(f,p.rang[f]+1))){p.kraft+=p.fp;p.fp=0;}}
const kpLadenOffen=st=>st.held&&!!st.L.laden&&st.phase==='spiel'&&st.pause>0&&st.k>0&&st.welle<=kpWellenZahl(st.L);
function kpKauf(st,j,id){const p=st.w[j],I=KP_ITEMS[id];
  if(!p||!p.held||!I||!kpLadenOffen(st)||p.gold<I.preis)return false;
  if(I.sofort){if(p.splitter)return false;p.splitter=1;p.gold-=I.preis;st.k+=2;st.kMax+=2;return true;}
  if(p.items.length>=KP_PLAETZE)return false;
  if(id!=='trank'&&kpHat(p,id))return false;                    // gleiche Wirkung zweimal hilft nicht
  const altMax=kpLpMax(p);p.gold-=I.preis;p.items.push(id);if(id==='trank')p.trank+=I.ladung;
  p.lp+=kpLpMax(p)-altMax;return true;}
function kpVerkauf(st,j,i){const p=st.w[j];if(!p||!p.held||!kpLadenOffen(st)||!p.items[i])return false;
  const id=p.items[i],altMax=kpLpMax(p);p.items.splice(i,1);p.gold+=Math.floor(KP_ITEMS[id].preis/2);
  if(id==='trank'&&!kpHat(p,'trank'))p.trank=0;p.lp=Math.min(kpLpMax(p),Math.max(1,p.lp-(altMax-kpLpMax(p))));return true;}
function kpBereit(st,j){if(!st.held||!st.w[j]||st.pause<=0)return false;st.bereit[j]=1;return true;}
// ── Gegner entstehen
function kpGegner(st,rnd){
  const L=st.L,w=st.welle;
  if(L.wild){                                        // von allen Rändern, Luftlinie
    const seite=Math.floor(rnd()*4),t=rnd();
    const x=seite===0?t*KP_W:seite===1?KP_W+8:seite===2?t*KP_W:-8,y=seite===0?-8:seite===1?t*KP_H:seite===2?KP_H+8:t*KP_H;
    const gr=w>=4&&rnd()<0.3?3:(w>=2&&rnd()<0.4?2:1);
    if(!st.held)return {x,y,hp:gr,max:gr,v:0.35+0.1*w+rnd()*0.15,typ:'s',weg:-1,seg:0,frost:0};
    return kpGegnerTyp(st,'s'+gr,x,y,-1,(0.3+0.06*w+rnd()*0.12),Math.pow(1.12,w-1));
  }
  const d=L.wellen[w-1],mix=d.mix,r=rnd();let k='s1',acc=0,sum=0;
  for(const m of KP_MIX_LISTE)sum+=mix[m]||0;
  for(const m of KP_MIX_LISTE){acc+=(mix[m]||0)/(sum||1);if(r<acc){k=m;break;}}
  if(!st.held){let hp=k[0]==='s'?+k[1]:1;if(k[0]==='s'&&st.nSp>=4&&hp<3&&rnd()<0.15)hp++;
    const typ=k==='f'?'f':'s',weg=Math.floor(rnd()*st.wege.length),g=st.wege[weg].p;
    return {x:g[0][0],y:g[0][1],hp,max:hp,v:L.tempo*(typ==='f'?KP_TYPEN.f.v:1)*(1+0.06*(w-1))*(hp===3?0.9:1)+rnd()*0.1,typ,weg,seg:0,frost:0};}
  const weg=Math.floor(rnd()*st.wege.length),g=st.wege[weg].p,T=KP_HTYPEN[k];
  const v=L.tempo*(d.tempo||1)*(T.v||1)*(1+(L.belagerung?0.01:0.05)*(w-1))*(k==='s3'?0.9:1)+rnd()*0.08;
  return kpGegnerTyp(st,k,g[0][0],g[0][1],weg,v,d.hpW||1);
}
function kpGegnerTyp(st,k,x,y,weg,v,hpW){
  const T=KP_HTYPEN[k],typ=k[0]==='s'?'s':k,hp=Math.max(1,Math.round(T.hp*(st.L.hpF||1)*(hpW||1)*kpLebenSkala(st.nSp)));
  return {x,y,hp,max:hp,v,typ,k,weg,seg:0,frost:0,eis:0};
}
function kpBossNeu(st,d,hpW){
  const g=st.wege[Math.min(d.weg||0,st.wege.length-1)].p,f=kpBossSkala(st.nSp)*(st.L.hpF||1)*(hpW||1)*(st.held?1:1);
  if(!st.held){const hp=Math.round(d.hp*kpBossSkala(st.nSp));
    return [{x:g[0][0],y:g[0][1],hp,max:hp,v:d.v,typ:'b',weg:d.weg||0,seg:0,frost:0,wurf:d.wurf,wurfT:d.wurf}];}
  const weg=Math.min(d.weg||0,st.wege.length-1);
  if(d.glieder){const out=[],a=g[0],b=g[1],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;
    for(let i=0;i<d.glieder;i++){const hp=Math.round(d.hp*f);
      out.push({x:a[0]-(b[0]-a[0])/l*15*i,y:a[1]-(b[1]-a[1])/l*15*i,hp,max:hp,v:d.v,typ:'g',k:'g',weg,seg:0,frost:0,eis:0,boss:1,kopf:i===0});}
    return out;}
  const hp=Math.round(d.hp*f);
  return [{x:g[0][0],y:g[0][1],hp,max:hp,v:d.v,typ:'b',k:'b',weg,seg:0,frost:0,eis:0,boss:1,name:d.name,end:d.end,
    wurf:d.wurf,wurfT:d.wurf,wurfTyp:d.wurfTyp||'s1',teil:d.teil,teilHp:d.teilHp?Math.round(d.teilHp*f):0}];
}
// Sterne aus dem Kristallrest (ENTWURF §2): 1★ hält · 2★ ≥ 50 % · 3★ ≥ 80 %
function kpSterne(st,gewonnen){if(!gewonnen)return 0;const q=st.k/st.kMax;return q>=0.8?3:q>=0.5?2:1;}
// Wegfahrt: nächstes Wegziel nach Fortschritt
function kpWegZiel(st,s){const g=st.wege[s.weg];return g?g.p[Math.min(s.seg+1,g.p.length-1)]:[KP_W/2,KP_H/2];}
// Ein Gegner kriecht dt weiter (Weg oder Luftlinie). Rückgabe true = im Kristall angekommen.
function kpKriechen(st,s,v){
  const mx=KP_W/2,my=KP_H/2;
  if(Math.hypot(mx-s.x,my-s.y)<KP_TREFF)return true;
  let ziel=s.weg<0?[mx,my]:kpWegZiel(st,s),rest=v;
  while(rest>0){const dx=ziel[0]-s.x,dy=ziel[1]-s.y,d=Math.hypot(dx,dy);
    if(d<=rest){s.x=ziel[0];s.y=ziel[1];rest-=d;
      if(s.weg<0||s.seg+1>=st.wege[s.weg].p.length-1)break;s.seg++;ziel=kpWegZiel(st,s);}
    else{s.x+=dx/d*rest;s.y+=dy/d*rest;rest=0;}}
  return false;
}
// Schildstoß: zurück auf dem eigenen Weg (über Wegpunkte rückwärts), Luftlinie: weg vom Kristall
function kpZurueck(st,s,weit){
  if(s.weg<0){const dx=s.x-KP_W/2,dy=s.y-KP_H/2,d=Math.hypot(dx,dy)||1;s.x+=dx/d*weit;s.y+=dy/d*weit;return;}
  const g=st.wege[s.weg].p;let rest=weit;
  while(rest>0){const a=g[s.seg],dx=a[0]-s.x,dy=a[1]-s.y,d=Math.hypot(dx,dy);
    if(d<=rest){s.x=a[0];s.y=a[1];rest-=d;if(s.seg===0)break;s.seg--;}
    else{s.x+=dx/d*rest;s.y+=dy/d*rest;rest=0;}}
}
// ── Schaden an Gegnern: Beute und Erfahrung (ENTWURF_HELDEN (c)(d))
//    Gold: letzter Treffer (× Goldmagnet, × Goldglanz) · Erfahrung: alle lebenden Helden im Umkreis 150 px, geteilt
function kpTreffer(st,j,s,d,ev,grund){
  if(s.hp<=0)return;
  if(grund&&s.k&&KP_HTYPEN[s.k]&&KP_HTYPEN[s.k].ruest)d=Math.max(1,d-KP_HTYPEN[s.k].ruest);
  if(s.typ!=='h')for(const o of st.s)if(o!==s&&o.typ==='h'&&o.hp>0&&Math.hypot(o.x-s.x,o.y-s.y)<KP_HTYPEN.h.schutz){d*=0.5;break;}
  s.hp-=d;
  if(s.hp>0)return;
  const T=KP_HTYPEN[s.k]||KP_HTYPEN.s1,p=st.w[j];
  if(p){p.pkt++;
    const g=(s.typ==='b'?0:T.gold)*(kpHat(p,'magnet')?1.3:1)*(st.buff.gold>0?1+st.buff.goldMehr:1);p.gold+=Math.round(g);}
  if(s.typ==='b')for(const i in st.w){const q=st.w[i];if(q.held)q.gold+=Math.round(T.gold*(st.buff.gold>0?1+st.buff.goldMehr:1));}
  if(!st.ohneAufstieg){const nah=Object.keys(st.w).filter(i=>{const q=st.w[i];return q.held&&q.tot<=0&&(i===j||Math.hypot(q.x-s.x,q.y-s.y)<150);});
    const xp=(s.typ==='b'&&s.end)?0:T.xp*(s.typ==='b'?Math.max(1,s.max/400):1)*(st.L.xpF||1);
    nah.forEach(i=>kpErfahrung(st,i,xp/Math.max(1,nah.length),ev));}
  ev.push(['weg',j,s.x,s.y,s.typ]);
  // Teilen: Teiler in zwei Schleimis, Spaltermutter/Schattenschleim in zwei kleinere Bosse
  if(s.typ==='t'){for(let i=0;i<2;i++){const c=kpGegnerTyp(st,'s1',s.x+(i?5:-5),s.y,s.weg,s.v*1.1,1);c.seg=s.seg;st.neu.push(c);}}
  if(s.typ==='b'&&s.teil){for(let i=0;i<s.teil;i++)st.neu.push({x:s.x+(i?9:-9),y:s.y,hp:s.teilHp,max:s.teilHp,v:s.v*1.3,typ:'b',k:'b',
    weg:s.weg,seg:s.seg,frost:0,eis:0,boss:1,klein:1,name:s.name,end:s.end,wurf:s.wurf?s.wurf*1.5:0,wurfT:s.wurf||0,wurfTyp:s.wurfTyp});
    ev.push(['teilt',s.x,s.y]);}
}
function kpErfahrung(st,j,xp,ev){const p=st.w[j];if(!p||!p.held||p.stufe>=KP_STUFE_MAX)return;
  p.xp+=xp;
  while(p.stufe<KP_STUFE_MAX&&p.xp>=kpXpFuer(p.stufe+1)){const alt=kpLpMax(p);p.stufe++;p.fp++;p.lp+=kpLpMax(p)-alt;kpKraftPruefen(p);ev.push(['stufe',j,p.stufe]);}}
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
      if(pfad.length<2)return false;ev.push(['fx',j,F.id,pfad]);break;}
    case 'sprung':{const d=z?Math.min(F.weit,Math.hypot(z[0]-p.x,z[1]-p.y)):F.weit,sx=z?(z[0]-p.x)/(Math.hypot(z[0]-p.x,z[1]-p.y)||1):ux,sy=z?(z[1]-p.y)/(Math.hypot(z[0]-p.x,z[1]-p.y)||1):uy;
      const ax=p.x,ay=p.y;p.x=Math.max(KP_WR,Math.min(KP_W-KP_WR,p.x+sx*d));p.y=Math.max(KP_WR,Math.min(KP_H-KP_WR,p.y+sy*d));kpRing(st,p);
      ev.push(['fx',j,F.id,p.x,p.y,ax,ay]);break;}
    case 'gewitter':p.gew=F.dauer;p.gewT=0;ev.push(['fx',j,F.id,p.x,p.y,0]);break;
    case 'schildstoss':imKreis(p.x,p.y,F.r).forEach(s=>{kpTreffer(st,j,s,kpFaehSchaden(st,p,kpWert(F.sch,r)),ev);if(s.hp>0&&s.typ!=='b')kpZurueck(st,s,F.weit);});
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
function kpRing(st,p){if(st.L.ring){const dx=p.x-KP_W/2,dy=p.y-KP_H/2,d=Math.hypot(dx,dy)||1;if(d<st.L.ring){p.x=KP_W/2+dx/d*st.L.ring;p.y=KP_H/2+dy/d*st.L.ring;}}}
// ── Ein Schritt. ein[j] = {z:[x,y]} (Laufziel des Fingers). dt in Schritten (1 = 1/60 s).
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
    if(s.typ==null){s.typ='s';s.weg=s.weg==null?-1:s.weg;s.seg=s.seg||0;s.frost=s.frost||0;}   // von außen gesetzte Gegner (Prüfstand)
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
function kpSchrittHeld(st,ein,dt,rnd){
  const ev=[],L=st.L;st.n++;
  const lebt=p=>p.held&&p.tot<=0;
  // Helden laufen (auch in Pausen), Bannkreis hält sie vom Kristall fern
  for(const j in st.w){const p=st.w[j],e=ein[j];
    if(p.tot>0){p.tot-=dt;if(p.tot<=0){p.tot=0;p.lp=kpLpMax(p);const a=Math.atan2(p.y-KP_H/2,p.x-KP_W/2);p.x=KP_W/2+Math.cos(a)*((L.ring||60)+4);p.y=KP_H/2+Math.sin(a)*((L.ring||60)+4);ev.push(['zurueck',j]);}continue;}
    if(e&&e.z&&p.held){const dx=e.z[0]-p.x,dy=e.z[1]-p.y,d=Math.hypot(dx,dy),s=Math.min(d,kpTempo(p)*dt);
      if(d>1){p.x+=dx/d*s;p.y+=dy/d*s;}
      p.x=Math.max(KP_WR,Math.min(KP_W-KP_WR,p.x));p.y=Math.max(KP_WR,Math.min(KP_H-KP_WR,p.y));}
    kpRing(st,p);}
  const N=kpWellenZahl(L);
  if(st.k<=0||st.welle>N)return ev;
  // Heldenwahl vor der ersten Welle: wartet, bis alle gewählt haben (höchstens 20 s, dann der erste freie)
  if(st.phase==='held'){
    st.wahlBis-=dt;
    const offen=Object.keys(st.w).filter(j=>!st.w[j].held);
    if(!offen.length||st.wahlBis<=0){offen.forEach(j=>kpHeldSetzen(st,j,st.frei[0]));st.phase='spiel';ev.push(['helden']);}
    return ev;
  }
  // Abklingzeiten laufen immer (auch in der Pause)
  for(const j in st.w){const p=st.w[j];for(let f=0;f<3;f++)if(p.cd[f]>0)p.cd[f]=Math.max(0,p.cd[f]-dt);if(p.acool>0)p.acool-=dt;if(p.glueh>0)p.glueh-=dt;}
  for(const k in st.buff)if(typeof st.buff[k]==='number'&&!/Mehr$/.test(k)&&st.buff[k]>0)st.buff[k]=Math.max(0,st.buff[k]-dt);
  if(st.pause>0){
    // Bereit-Gate: haben alle lebenden Kinder „bereit“ getippt, geht es nach 2 s weiter
    const ids=Object.keys(st.w);if(ids.length&&ids.every(j=>st.bereit[j]))st.pause=Math.min(st.pause,120);
    st.pause-=dt;if(st.pause<=0){st.bereit={};ev.push(['welle',st.welle]);
      st.wege=st.wegeAlle.filter(g=>!g.welle||g.welle<=st.welle);
      if(st.wege.length>(st.wegeZahl||0)&&st.wegeZahl)ev.push(['neuerWeg']);st.wegeZahl=st.wege.length;
      const d=!L.wild&&L.wellen[st.welle-1];
      if(d&&d.boss){kpBossNeu(st,d.boss,d.hpW).forEach(b=>st.s.push(b));st.boss=1;ev.push(['boss',d.boss.name||'Boss']);}}
    return ev;}
  // Nachschub in Trupps
  st.spawn-=dt;const cap=L.maxGegner||KP_MAXGEGNER;
  if(st.rest>0&&st.spawn<=0&&st.s.length<cap){
    const n=L.wild?1:Math.min(st.rest,1+Math.floor(rnd()*(L.trupp||1)));let erster=null;
    for(let i=0;i<n;i++){const s=kpGegner(st,rnd);
      if(erster&&s.weg>=0){s.weg=erster.weg;const g=st.wege[s.weg].p,a=g[0],b=g[1],d=Math.hypot(b[0]-a[0],b[1]-a[1])||1;
        s.x=a[0]-(b[0]-a[0])/d*16*i;s.y=a[1]-(b[1]-a[1])/d*16*i;}
      erster=erster||s;st.s.push(s);}
    st.rest-=n;
    // Belagerung: die Welle verteilt sich über L.spawnDauer Sekunden, unabhängig von der Spielerzahl
    st.spawn=L.spawnDauer?L.spawnDauer*60/Math.max(1,st.restStart||1)*n:
      L.wild||!L.takt?Math.max(10,(62-9*Math.min(st.welle,5))/(0.5+0.25*st.nSp)):L.takt*1.5/(1+0.25*st.nSp)*n;
  }
  // Zonen (Eisfeld, Bollwerk) altern
  st.zonen=st.zonen.filter(z=>(z[4]-=dt)>0);
  st.neu=st.neu||[];             // Kinder von Teilern/Bossen (auch aus Fähigkeiten zwischen zwei Schritten)
  // Gegner kriechen; Berührung kostet Helden Leben; im Kristall kosten sie Kristall-Leben (nicht im Kristallschild)
  const bleiben=[];
  for(const s of st.s){
    if(s.hp<=0)continue;
    let f=1;if(s.eis>0){s.eis-=dt;f=0;}else if(s.frost>0){s.frost-=dt;f=0.6;}
    for(const z of st.zonen)if(Math.hypot(s.x-z[1],s.y-z[2])<z[3]){if(z[0]==='halt'&&s.typ!=='b')f=0;else if(z[0]==='eis')f=Math.min(f,0.4);}
    if(kpKriechen(st,s,s.v*f*dt)){
      const sch=(KP_HTYPEN[s.k]||KP_HTYPEN.s1).k;
      if(!(st.buff.kschild>0)){st.k-=sch;ev.push(['kristall',s.x,s.y,sch]);}else ev.push(['schild',s.x,s.y]);
      continue;}
    const T=KP_HTYPEN[s.k]||KP_HTYPEN.s1;
    for(const j in st.w){const p=st.w[j];if(!lebt(p))continue;
      if(Math.hypot(p.x-s.x,p.y-s.y)<KP_WR+T.r){p.lp-=T.dps/60*dt*(f>0?1:0.5);}}
    if(s.wurf){s.wurfT-=dt;if(s.wurfT<=0){s.wurfT=s.wurf;
      for(let i=0;i<2;i++){const c=kpGegnerTyp(st,s.wurfTyp||'s1',s.x+(i?6:-6),s.y,s.weg,L.tempo+0.1,(L.wellen&&L.wellen[st.welle-1]&&L.wellen[st.welle-1].hpW)||1);c.seg=s.seg;st.neu.push(c);}ev.push(['wurf',s.x,s.y]);}}
    bleiben.push(s);}
  st.s=bleiben;
  // Helden: Trank, Fallen, Gold für Anwesenheit, Grundangriff, Gewitter
  for(const j in st.w){const p=st.w[j];if(!lebt(p))continue;
    if(p.lp<kpLpMax(p)*0.3&&p.trank>0){p.trank--;p.lp=Math.min(kpLpMax(p),p.lp+60);ev.push(['trank',j]);
      if(!p.trank){const i=p.items.indexOf('trank');if(i>=0)p.items.splice(i,1);}}
    if(p.lp<=0){p.lp=0;p.tot=(8+p.stufe)*60*(kpHat(p,'laterne2')?0.5:1);ev.push(['faellt',j,p.x,p.y]);continue;}
    if((p.goldT+=dt)>=180){p.goldT-=180;p.gold+=1;}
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
  st.s=st.s.filter(s=>s.hp>0).concat(st.neu);st.neu=[];
  st.boss=st.s.some(s=>s.boss)?1:0;
  if(st.k<=0){st.k=0;ev.push(['verloren']);return ev;}
  if(st.rest<=0&&!st.s.length){
    if(st.welle>=N){st.welle++;ev.push(['gewonnen']);}
    else{const d=!L.wild&&L.wellen[st.welle-1];
      st.welle++;st.rest=st.restStart=kpWelleRest(st,st.welle);st.pause=(d&&d.pause)||L.pause||KP_PAUSE;st.bereit={};
      ev.push(['geschafft',st.welle-1]);}
  }
  return ev;
}
// ── Bot-Verstand (rein, auch für die Simulation)
// Laufziel: verteilt sich auf die Wege (Weg w → Held w mod n); steht in Reichweite vor dem Gegner, kristallseitig.
function kpBotZiel(st,j,klug){
  const ids=Object.keys(st.w),k=Math.max(0,ids.indexOf(j)),mx=KP_W/2,my=KP_H/2,m=st.wege.length,p=st.w[j];
  const dk=s=>Math.hypot(s.x-mx,s.y-my);
  const leb=st.s.filter(s=>s.hp>0);
  if(!leb.length){                                   // Wartepunkt: vor dem Ende des eigenen Wegs, knapp außerhalb des Bannkreises
    if(m){const g=st.wege[k%m].p,a=g[g.length-2],d=Math.hypot(a[0]-mx,a[1]-my)||1,r=Math.min(d,Math.max(75,(st.L.ring||0)+20));return [mx+(a[0]-mx)/d*r,my+(a[1]-my)/d*r];}
    const a=k/Math.max(1,ids.length)*Math.PI*2;return [mx+Math.cos(a)*60,my+Math.sin(a)*60];}
  let pool=leb;
  if(klug){
    const meins=m?leb.filter(s=>s.weg>=0&&s.weg%ids.length===k%Math.max(1,Math.min(ids.length,m))):
      leb.filter(s=>{const a=(Math.atan2(s.y-my,s.x-mx)+Math.PI*2)%(Math.PI*2);return Math.floor(a/(Math.PI*2)*ids.length)===k;});
    if(meins.length)pool=meins;
  }
  const s=pool.slice().sort((a,b)=>dk(a)-dk(b))[klug?0:Math.min(pool.length-1,1)];
  if(!st.held||!p||!p.held)return [s.x,s.y];
  // Held: nicht in den Gegner hinein, sondern auf Angriffsweite zwischen Gegner und Kristall (klug); sonst direkt hin
  if(!klug)return [s.x,s.y];
  const r=kpReichH(p)*0.75,dx=mx-s.x,dy=my-s.y,d=Math.hypot(dx,dy)||1;
  if(p.lp<kpLpMax(p)*0.35&&!p.trank){return [mx+(p.x-mx)/(Math.hypot(p.x-mx,p.y-my)||1)*((st.L.ring||60)+6),my+(p.y-my)/(Math.hypot(p.x-mx,p.y-my)||1)*((st.L.ring||60)+6)];}
  return [s.x+dx/d*Math.min(r,d),s.y+dy/d*Math.min(r,d)];
}
// Heldenwahl: ergänzt das Team (erst die Helden, die noch keiner hat, in fester Reihenfolge)
function kpBotHeld(st,j){const da=Object.keys(st.w).filter(i=>i!==j).map(i=>st.w[i].held);
  const vor=['schmied','eis','kette','schild','laterne'].filter(h=>st.frei.includes(h));return vor.find(h=>!da.includes(h))||vor[0];}
const KP_BOT_KAUF=['trank','glut','sanduhr','mantel','ring','splitter','klinge','fernrohr'];
// Aktionen eines Bots in einem Entscheidungsschritt: Punkt lernen, kaufen, bereit, Fähigkeiten. Rückgabe Liste [art,wert].
function kpBotAktionen(st,j,klug){
  const p=st.w[j],out=[];if(!st.held||!p||!p.held)return out;
  // Lernen: Fähigkeit 1 → groß → 2
  if(p.fp>0)for(const f of [0,2,1])if(kpLernbar(st,j,f)){out.push(['l',f]);break;}
  if(kpLadenOffen(st)){
    const id=KP_BOT_KAUF.find(id=>(id==='splitter'?!p.splitter:!kpHat(p,id))&&(KP_ITEMS[id].sofort||p.items.length<KP_PLAETZE));
    if(id&&p.gold>=KP_ITEMS[id].preis)out.push(['k',id]);else if(!st.bereit[j])out.push(['b',1]);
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
  akt.forEach(([a,w])=>{if(a==='l')kpLernen(st,j,w);else if(a==='k')kpKauf(st,j,w);else if(a==='b')kpBereit(st,j);else if(a==='f')kpFaehigkeit(st,j,w,ev,z);});
}

// Netz-Kürzel: Gegnerart als Zahl
const KP_ART=['s1','s2','s3','f','p','t','h','g','b'];
const kpArt=s=>s.typ==='b'?'b':s.typ==='g'?'g':s.k||('s'+Math.min(3,s.max||1));
const gKoop={
  title:'💎 Kristallwacht',
  level:KP_LEVEL,
  levelFrei(i,sterneVon){const L=KP_LEVEL[i];if(!L)return false;   // kampagneErgebnis fragt auch nach dem Level hinter dem letzten
    return !!(L.wild||L.belagerung)||i===0||sterneVon(i-1)>=1;},     // Belagerung und Wilde Wache immer offen
  st:null,lv:0,ein:{},mein:{z:null},raf:0,takt:0,lauf:false,over:false,lastPub:0,zaps:[],fx:[],wahlKey:'',knopfKey:'',standKey:'',
  ladenZu:false,nebel:null,
  init(){
    this.lv=Math.max(0,Math.min(KP_LEVEL.length-1,levelWahl()|0));
    const L=KP_LEVEL[this.lv];
    // Z29/Z32: im Solo nur freigeschaltete Helden (Sterne gerätelokal), im Mehrspieler alle (Z2)
    const frei=soloMode?KP_HELDEN_LISTE.filter(h=>kpHeldFrei(h,i=>kampagneSterne('koop',i))):KP_HELDEN_LISTE;
    this.st=kpNeu(orderIds(),L,{frei});this.ein={};this.mein={z:null};this.over=false;this.lauf=false;this.zaps=[];this.fx=[];
    this.wahlKey='';this.knopfKey='';this.standKey='';this.ladenZu=true;Saft.reset();
    const rek=L.belagerung&&kampagneRekordLesen('welle_'+L.stufe,'koop');
    $('kp-hint').textContent=L.belagerung?(L.stufeDaten.name+' · 24 Wellen'+(rek?' · deine Bestmarke auf diesem Gerät: '+(rek>24?'alle 24 Wellen':'Welle '+rek+' von 24'):'')+' · tippe und halte, wohin dein Held läuft'):
      (L.lehre||'Gegner kommen von überall · tippe und halte, wohin dein Held läuft');
    if(this.raf)cancelAnimationFrame(this.raf);
    const loop=()=>{try{this.zeichne();}catch(e){if(!this.zFehler){this.zFehler=1;clog('koop zeichne:',e.message);}}this.raf=requestAnimationFrame(loop);};this.raf=requestAnimationFrame(loop);
    clearInterval(this.takt);this.stand();this.wahlZeigen();this.knoepfe();
    runCountdown(()=>{if(game!==gKoop||this.over)return;this.lauf=true;this.wahlZeigen();
      if(isHost){let t0=performance.now();this.takt=setInterval(()=>{const t=performance.now(),dt=Math.min(3,(t-t0)/16.67);t0=t;this.schritt(dt);},16);}});
  },
  schritt(dt){
    if(!this.lauf||this.over)return;
    this.ein[myJid]=this.mein;
    orderIds().forEach(j=>{if(!this.st.w[j])kpWaechterNeu(this.st,j);});
    const ev=kpSchritt(this.st,this.ein,dt);this.ereignisse(ev);
    const t=performance.now();
    if(t-this.lastPub>45||ev.some(e=>e[0]!=='zap'))this.senden(ev);
    if(ev.some(e=>e[0]==='gewonnen'||e[0]==='verloren'))this.ende(ev.some(e=>e[0]==='gewonnen'));
  },
  // Zustand an alle: Helden mit allem, was Knöpfe und Laden des Gastes brauchen (Gold, Punkte, Ränge, Abklingzeiten, Sachen)
  senden(ev){
    this.lastPub=performance.now();const st=this.st,w={};
    for(const j in st.w){const p=st.w[j];
      w[j]=[Math.round(p.x),Math.round(p.y),p.held?KP_HELDEN_LISTE.indexOf(p.held):-1,Math.ceil(p.lp),kpLpMax(p),p.stufe,Math.ceil(p.tot/60),p.pkt,
        Math.floor(p.xp),p.fp,p.gold,p.rang.join(''),p.cd.map(c=>Math.ceil(c/6)).join(','),p.items.join(','),p.trank,p.kraft,p.glueh>0?1:0,p.splitter];}
    const b=st.buff;
    const fest=ev?ev.filter(e=>e[0]!=='zap'):[],zaps=ev?ev.filter(e=>e[0]==='zap'):[];
    // v16.44: Ereignisse zuverlässig (Treffer, Welle, gewonnen/verloren …), Zustand schnell. Beim Schluss
    // reist der Zustand zuverlässig VOR dem Ereignis: der Gast rechnet ende() mit dem letzten Stand.
    const schluss=fest.some(e=>e[0]==='gewonnen'||e[0]==='verloren');
    if(fest.length&&!schluss)rtSend({t:'ke',ev:fest});
    (schluss?rtSend:rtSendSchnell)({t:'ks',lv:this.lv,w,s:st.s.map(s=>[Math.round(s.x),Math.round(s.y),Math.ceil(s.hp),s.max,KP_ART.indexOf(kpArt(s)),s.eis>0?2:s.frost>0?1:0]),
      k:st.k,km:st.kMax,welle:st.welle,p:Math.ceil(st.pause/60),ph:st.phase==='held'?1:0,ber:Object.keys(st.bereit),
      z:st.zonen.map(z=>[z[0],Math.round(z[1]),Math.round(z[2]),z[3]]),bf:[b.kschild>0?1:0,b.gold>0?1:0,b.leucht>0?1:0],ev:zaps.length?zaps:undefined});
    if(schluss)rtSend({t:'ke',ev:fest});
  },
  // Eigene Wünsche: Host rechnet sofort, Gäste schicken sie (Z13: jede Wahl gilt nur für die eigene Figur)
  tu(art,wert){
    const st=this.st;if(!st)return;
    if(isHost){const ev=[];let ok=false;
      if(art==='h')ok=kpHeld(st,myJid,wert);else if(art==='f')ok=kpFaehigkeit(st,myJid,wert,ev,this.mein.z);
      else if(art==='l')ok=kpLernen(st,myJid,wert);else if(art==='k')ok=kpKauf(st,myJid,wert);
      else if(art==='x')ok=kpVerkauf(st,myJid,wert);else if(art==='b')ok=kpBereit(st,myJid);
      if(ok){this.ereignisse(ev);this.senden(ev);this.stand();this.wahlZeigen();this.knoepfe();}
      else if(art==='k')toast('Das geht gerade nicht.');
      return;}
    rtSend(art==='h'?{t:'kh',h:wert}:art==='f'?{t:'kf',f:wert,z:this.mein.z}:art==='l'?{t:'kl',f:wert}:
      art==='k'?{t:'kk',g:wert}:art==='x'?{t:'kx',i:wert}:{t:'kb'});
  },
  onRt(from,d){
    if(isHost){const st=this.st;if(!st)return;
      if(d.t==='ki'){this.ein[from]={z:d.z};return;}
      const ev=[];let ok=false;
      if(d.t==='kh')ok=kpHeld(st,from,d.h);
      else if(d.t==='kf')ok=kpFaehigkeit(st,from,d.f|0,ev,d.z||(this.ein[from]&&this.ein[from].z));
      else if(d.t==='kl')ok=kpLernen(st,from,d.f|0);
      else if(d.t==='kk')ok=kpKauf(st,from,d.g);
      else if(d.t==='kx')ok=kpVerkauf(st,from,d.i|0);
      else if(d.t==='kb')ok=kpBereit(st,from);
      if(ok){this.ereignisse(ev);this.senden(ev);this.stand();this.wahlZeigen();}
      return;}
    if(d.t==='ks'&&this.st){
      // Gast: das Level kommt vom Host (G2: weicht die eigene Levelnummer ab, gilt die des Hosts)
      if(d.lv!=null&&d.lv!==this.lv&&KP_LEVEL[d.lv]){clog('koop: Level vom Host übernommen',this.lv,'→',d.lv);
        this.lv=d.lv;levelNr=d.lv;const alt=this.st;this.st=kpNeu(Object.keys(alt.w),KP_LEVEL[d.lv]);}
      const st=this.st;
      for(const j in d.w){const q=st.w[j]||(st.w[j]=kpHeldNeu(st,0,0));const a=d.w[j];let h,r,cd,it;
        [q.zx,q.zy,h,q.lp,q.lpm,q.stufe,q.totS,q.pkt,q.xp,q.fp,q.gold,r,cd,it,q.trank,q.kraft,q.glueh,q.splitter]=a;
        q.held=h>=0?KP_HELDEN_LISTE[h]:null;q.rang=String(r).split('').map(Number);q.cd=String(cd).split(',').map(c=>(+c||0)*6);
        q.items=it?String(it).split(','):[];q.tot=q.totS*60;if(q.x==null||!q.x){q.x=q.zx;q.y=q.zy;}}
      for(const j in st.w)if(!d.w[j])delete st.w[j];
      st.s=d.s.map(([x,y,hp,max,a,z])=>{const k=KP_ART[a]||'s1';return {x,y,hp,max,k,typ:k[0]==='s'?'s':k,eis:z===2?1:0,frost:z===1?1:0,boss:k==='b'||k==='g'};});
      st.k=d.k;st.kMax=d.km;st.welle=d.welle;if(st.wegeAlle)st.wege=st.wegeAlle.filter(g=>!g.welle||g.welle<=st.welle);st.pause=d.p*60;st.phase=d.ph?'held':'spiel';
      st.bereit={};(d.ber||[]).forEach(j=>st.bereit[j]=1);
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
  eingabe(){if(!isHost&&this.lauf)rtSend({t:'ki',z:this.mein.z});},
  // Daumen-Knopf: liegt ein Punkt bereit und ist die Fähigkeit lernbar, lernt der Knopf (＋); sonst zündet er sie
  taste(f){const st=this.st;if(!st||!this.lauf||this.over)return;
    if(kpLernbar(st,myJid,f)){Klang.punkt();this.tu('l',f);return;}
    if(kpBereitF(st,myJid,f)){Klang.tipp();this.tu('f',f);}
    else{const p=st.w[myJid];if(p&&p.rang[f]===0)toast(f===2?'Die große Fähigkeit lernst du ab Stufe 6.':'Noch nicht gelernt · du brauchst einen Punkt (Stufe steigt durch Erfahrung).');}
  },
  knoepfe(){
    const box=$('kp-faeh'),st=this.st;if(!box||!st)return;
    const p=st.w[myJid],an=!!(st.held&&this.lauf&&!this.over&&st.phase==='spiel'&&p&&p.held);
    if(!an){if(!box.hidden){box.hidden=true;this.knopfKey='';}return;}
    const H=KP_HELDEN[p.held];
    const key=p.held+'|'+p.rang.join('')+'|'+p.fp+'|'+p.stufe+'|'+p.cd.map(c=>Math.ceil(c/15)).join(',')+'|'+(p.tot>0);
    if(key===this.knopfKey)return;this.knopfKey=key;box.hidden=false;
    [0,1,2].forEach(f=>{const b=$('kp-f'+(f+1)),F=H.f[f],r=p.rang[f],lern=kpLernbar(st,myJid,f);
      const voll=Math.max(1,kpAbkl(p,f)),rest=p.cd[f]>0&&r>0?Math.min(1,p.cd[f]/voll):0;
      b.className='kpf'+(lern?' lern':'')+(r===0?' leer':'')+(rest>0||p.tot>0?' kuehl':'');
      b.style.setProperty('--cd',(p.tot>0?1:rest).toFixed(3));
      b.setAttribute('aria-label',F.name+(lern?' lernen':'')+' · Rang '+r+' von 3');
      b.innerHTML='<span class="kpf-em">'+F.em+'</span><span class="kpf-rang">'+'●'.repeat(r)+'○'.repeat(3-r)+'</span>'+
        (lern?'<span class="kpf-plus">＋</span>':rest>0?'<span class="kpf-zeit">'+Math.ceil(p.cd[f]/60)+'</span>':'');});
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
          return '<button type="button" class="kpw-karte kph'+(frei?'':' zu')+'" data-h="'+h+'"'+(frei?'':' aria-disabled="true"')+'><span class="kpw-em">'+(frei?H.em:'🔒')+'</span><b>'+H.name+'</b><small>'+
            (frei?H.rolle+'<br>'+H.f.map(F=>F.em).join(' '):H.frei.sterne+' ★ in Kapitel '+(H.frei.kap==='I'?'Ⅰ':'Ⅱ'))+'</small></button>';}).join('')+'</div>'+
        (da.length&&fehlt?'<div class="kpw-hinweis">Noch keiner nimmt '+KP_HELDEN[fehlt].em+' '+KP_HELDEN[fehlt].name+'</div>':'');
    }else if(this.lauf&&!this.over&&st.phase==='held'){key='w';html='<div class="kpw-warte">Die anderen wählen noch …</div>';}
    else if(this.lauf&&!this.over&&ich&&ich.held&&kpLadenOffen(st)&&!this.ladenZu){
      const N=kpWellenZahl(st.L),voll=ich.items.length>=KP_PLAETZE;
      key='l'+ich.gold+'|'+ich.items.join()+'|'+ich.splitter+'|'+ich.fp;
      klasse='kpwahl laden';
      html='<div class="kpw-kopf">🛒 Laden · <span class="kpl-gold">🪙 '+ich.gold+'</span></div>'+
        '<div class="kpw-unter">nur für deinen Helden · Welle '+Math.min(st.welle,N)+' kommt in <span class="kpl-zeit">'+Math.ceil(st.pause/60)+'</span> s</div>'+
        '<div class="kpl-gitter">'+KP_ITEM_LISTE.map(id=>{const I=KP_ITEMS[id],hat=id==='splitter'?ich.splitter:(id!=='trank'&&ich.items.includes(id));
          const geht=!hat&&ich.gold>=I.preis&&(I.sofort||!voll);
          return '<button type="button" class="kpl-ware'+(geht?'':' aus')+'" data-k="'+id+'"'+(geht?'':' aria-disabled="true"')+'><span class="kpl-em">'+I.em+'</span><span class="kpl-txt"><b>'+I.name+'</b><small>'+I.txt+'</small></span><span class="kpl-preis">'+(hat?'✓':I.preis)+'</span></button>';}).join('')+'</div>'+
        '<div class="kpl-meine"><span>Deine Sachen ('+ich.items.length+'/'+KP_PLAETZE+'):</span>'+(ich.items.length?ich.items.map((id,i)=>'<button type="button" class="kpl-mein" data-x="'+i+'" title="verkaufen für '+Math.floor(KP_ITEMS[id].preis/2)+'">'+KP_ITEMS[id].em+'</button>').join(''):'<i>noch nichts</i>')+
        (ich.items.length?'<small>tippen = verkaufen (halber Preis)</small>':'')+'</div>'+
        '<button type="button" class="kpl-bereit">▶ Bereit</button>';
    }
    if(key===this.wahlKey)return;this.wahlKey=key;
    el.className=klasse;el.hidden=!key;el.innerHTML=html;
    el.querySelectorAll('button').forEach(b=>b.onclick=()=>{
      if(b.getAttribute('aria-disabled')==='true'){if(b.dataset.h)toast('🔒 Sammle Sterne in den Lernkarten, um diesen Helden freizuschalten.');return;}
      Klang.tipp();
      if(b.dataset.h)this.tu('h',b.dataset.h);
      else if(b.dataset.k)this.tu('k',b.dataset.k);
      else if(b.dataset.x!=null)this.tu('x',+b.dataset.x);
      else if(b.classList.contains('kpl-bereit')){this.ladenZu=true;this.tu('b');this.wahlZeigen();}});
  },
  ereignisse(ev){
    let neu=false;const st=this.st;
    ev.forEach(e=>{
      if(e[0]==='zap'){this.zaps.push({j:e[1],x:e[2],y:e[3],t:performance.now()});if(e[1]===myJid&&Math.random()<0.4)Klang.tipp();}
      if(e[0]==='weg'){const b=e[4]==='b';Saft.funken(e[2],e[3],b?'#ffd84a':'#3ddc97',b?30:8,b?3:1.6,16);neu=true;
        if(b){Klang.punkt();Saft.schuettel(6);}}
      if(e[0]==='kristall'){Klang.crash();BotFig.reagiere('staunt',1200);Saft.schuettel(e[3]>1?8:4);Saft.funken(KP_W/2,KP_H/2,'#b493ff',14,2.2,22);neu=true;}
      if(e[0]==='geschafft'){Klang.punkt();BotFig.reagiere('jubel',2000);toast('🌊 Welle '+e[1]+' geschafft!'+(st&&st.L.laden?' · 🛒 Laden offen':''));this.ladenZu=false;neu=true;}
      if(e[0]==='boss'){Klang.countdown(true);Saft.schuettel(5);toast('👑 '+e[1]+' kommt!');}
      if(e[0]==='teilt')toast('💥 Er teilt sich!');
      if(e[0]==='neuerWeg')toast('⚠️ Ein neuer Weg öffnet sich!');
      if(e[0]==='welle')Klang.countdown(true);
      if(e[0]==='stufe'){neu=true;if(e[1]===myJid){Klang.punkt();toast('⬆ Stufe '+e[2]+'!'+(st&&kpLernbar(st,myJid,0)||kpLernbar(st,myJid,1)||kpLernbar(st,myJid,2)?' Tippe ＋ zum Lernen':''));}}
      if(e[0]==='faellt'){neu=true;Saft.funken(e[2],e[3],'#ff8a8a',12,2,20);if(e[1]===myJid)toast('💫 Dein Held ist erschöpft · gleich zurück am Kristall');}
      if(e[0]==='trank'&&e[1]===myJid)toast('🧪 Heiltrank getrunken');
      if(e[0]==='schild')Saft.funken(e[1],e[2],'#bfeaff',6,1.4,12);
      if(e[0]==='fx'||e[0]==='blitz'||e[0]==='wurf')this.fx.push({e,t:performance.now()});
      if(e[0]==='helden'||e[0]==='zurueck'||e[0]==='faeh')neu=true;
    });
    if(neu){this.stand();this.wahlZeigen();this.knoepfe();}
  },
  stand(){
    const st=this.st;if(!st)return;const N=kpWellenZahl(st.L),ich=st.w[myJid];
    const krist=st.kMax<=12?'●'.repeat(Math.max(0,st.k))+'<span style="opacity:.3">'+'●'.repeat(Math.max(0,st.kMax-st.k))+'</span>':Math.max(0,st.k)+' / '+st.kMax;
    const html='<div class="chip">'+esc(st.L.name)+'</div><div class="chip">💎 '+krist+'</div>'
      +'<div class="chip">🌊 Welle '+Math.min(st.welle,N)+' von '+N+'</div>'
      +(ich&&ich.held&&st.held?'<div class="chip">🪙 '+ich.gold+'</div>'+(ich.fp?'<div class="chip kp-punkt">＋'+ich.fp+' Punkt'+(ich.fp>1?'e':'')+'</div>':''):'')
      +(st.held&&st.L.laden&&kpLadenOffen(st)&&this.ladenZu&&st.welle>1?'<button type="button" class="chip kp-laden-auf">🛒 Laden</button>':'')
      +orderIds().map(j=>{const p=st.w[j],H=p&&p.held&&KP_HELDEN[p.held];
        return '<div class="chip"><span class="cd" style="background:'+colorOf(j)+'"></span>'+(H?H.em+' ':'')+(j===myJid?'Du':esc(nameOf(j)))+
          (H?' · St. '+p.stufe+(p.tot>0?' 💫':''):' '+((p&&p.pkt)||0))+'</div>';}).join('');
    if(html===this.standKey)return;this.standKey=html;
    $('kp-stand').innerHTML=html;
    const auf=$('kp-stand').querySelector('.kp-laden-auf');
    if(auf)auf.onclick=()=>{this.ladenZu=false;this.wahlZeigen();this.stand();};
  },
  ende(gewonnen){
    if(this.over)return;this.over=true;this.lauf=false;clearInterval(this.takt);this.stand();this.wahlZeigen();this.knoepfe();
    const st=this.st,L=st.L,N=kpWellenZahl(L),sterne=kpSterne(st,gewonnen),welle=gewonnen?N:Math.min(st.welle,N);
    // Eichung des Kind-Modells (ENTWURF §5): eine Zeile je Partie im Verbindungsprotokoll
    clog('koop ende',L.id,gewonnen?'geschafft':'fast','Kristall '+st.k+'/'+st.kMax,'Welle '+welle+'/'+N,
      (st.n/60).toFixed(0)+' s (Host-Schritte)',soloMode?'solo':'mp '+Object.keys(st.w).length,
      Object.values(st.w).map(p=>(p.held||'?')+' St.'+p.stufe+' '+p.items.join('+')).join(' · '));
    const summe=orderIds().reduce((a,j)=>a+((st.w[j]&&st.w[j].pkt)||0),0);
    const beitr='Zusammen '+summe+' Schleimis gestoppt! ('+orderIds().map(j=>{const p=st.w[j],H=p&&p.held&&KP_HELDEN[p.held];
      return (j===myJid?'Du':nameOf(j))+(H?' '+H.em+' St. '+p.stufe:'')+': '+((p&&p.pkt)||0);}).join(' · ')+')';
    // Z30: Bestmarke der Belagerung je Stufe, gerätelokal (nur Solo gespeichert)
    let rek='';
    if(L.belagerung){const r=kampagneRekord('welle_'+L.stufe,gewonnen?N+1:welle);
      rek=r.neu?' 🏁 Neue Bestmarke!':r.alt?' Bestmarke: Welle '+Math.min(N,r.alt)+(r.alt>N?' (geschafft)':'')+'.':'';}
    setTimeout(()=>{if(game!==gKoop)return;
      kampagneErgebnis(sterne);                         // Vertrag v16.36: vor showOverlay
      showOverlay(gewonnen?'🏆 Gemeinsam geschafft!':'✨ Fast! Welle '+welle+' von '+N,
        (gewonnen?'Der Kristall leuchtet weiter ('+st.k+' von '+st.kMax+'). ':'Die Schleimis waren diesmal zu viele. ')+beitr+rek,'🔁 Nochmal zusammen!');},700);
  },
  zeichneWege(x){
    const st=this.st,L=st.L;if(L.wild)return;
    x.save();x.lineCap='round';x.lineJoin='round';
    (st.wegeAlle||st.wege).forEach(g=>{const offen=st.wege.includes(g)||!st.wegeAlle;
      x.globalAlpha=offen?1:0.3;x.beginPath();g.p.forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b));
      x.strokeStyle='rgba(20,14,40,.55)';x.lineWidth=30;x.stroke();
      x.strokeStyle='rgba(214,190,140,.30)';x.lineWidth=24;x.stroke();
      x.setLineDash([3,9]);x.strokeStyle='rgba(255,240,200,.25)';x.lineWidth=2;x.stroke();x.setLineDash([]);});
    x.globalAlpha=1;
    if(L.ring){x.setLineDash([4,8]);x.strokeStyle='rgba(180,147,255,.35)';x.lineWidth=2;x.beginPath();x.arc(KP_W/2,KP_H/2,L.ring,0,7);x.stroke();x.setLineDash([]);
      x.fillStyle='rgba(180,147,255,.06)';x.beginPath();x.arc(KP_W/2,KP_H/2,L.ring,0,7);x.fill();}
    st.wege.forEach(g=>{const [a,b]=g.p[0],[c,d]=g.p[1],ax=Math.max(10,Math.min(KP_W-10,a)),ay=Math.max(10,Math.min(KP_H-10,b)),
      an=Math.atan2(d-b,c-a);x.fillStyle='rgba(61,220,151,.55)';x.beginPath();
      x.moveTo(ax+Math.cos(an)*9,ay+Math.sin(an)*9);x.lineTo(ax+Math.cos(an+2.4)*7,ay+Math.sin(an+2.4)*7);x.lineTo(ax+Math.cos(an-2.4)*7,ay+Math.sin(an-2.4)*7);x.fill();});
    x.restore();
  },
  zeichne(){
    const cv=$('kp-cv'),x=cv.getContext('2d'),st=this.st;if(!st)return;
    if(!isHost)for(const j in st.w){const q=st.w[j];if(q.zx!=null){q.x+=(q.zx-q.x)*0.4;q.y+=(q.zy-q.y)*0.4;}}
    x.save();Saft.ruckAnwenden(x);
    const g=x.createRadialGradient(KP_W/2,KP_H/2,10,KP_W/2,KP_H/2,300);g.addColorStop(0,'#1a1440');g.addColorStop(1,'#070b18');
    x.fillStyle=g;x.fillRect(-20,-20,KP_W+40,KP_H+40);Bild.flaeche(x,'kp_boden',KP_W,KP_H);
    if(!st.L.wild&&st.L.farbe){x.globalAlpha=0.18;x.fillStyle=st.L.farbe;x.fillRect(0,0,KP_W,KP_H);x.globalAlpha=1;}   // Kapitel-Tönung (Platzhalter, Phase 4)
    this.zeichneWege(x);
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
    st.s.forEach(s=>this.zeichneGegner(x,s));
    this.zaps=this.zaps.filter(z=>jetzt-z.t<140);
    this.zaps.forEach(z=>{const p=st.w[z.j];if(!p)return;const H=p.held&&KP_HELDEN[p.held];x.strokeStyle=H?H.farbe:colorOf(z.j);x.lineWidth=2.5;x.globalAlpha=1-(jetzt-z.t)/140;
      x.beginPath();x.moveTo(p.x,p.y);x.lineTo(z.x,z.y);x.stroke();Bild.zeichne(x,'kp_zap',z.x,z.y,20,20);x.globalAlpha=1;});
    this.zeichneFx(x,jetzt);
    for(const j in st.w){const p=st.w[j];if(p.x==null)continue;const f=colorOf(j),H=p.held&&KP_HELDEN[p.held];
      if(st.held&&p.tot>0){x.globalAlpha=0.35;x.fillStyle=f;x.beginPath();x.arc(p.x,p.y,KP_WR,0,7);x.fill();x.globalAlpha=1;
        x.fillStyle='#fff';x.font='800 11px system-ui';x.textAlign='center';x.fillText('💫 '+Math.ceil(p.tot/60),p.x,p.y+4);continue;}
      if(j===myJid){x.strokeStyle='rgba(255,255,255,.16)';x.lineWidth=1;x.beginPath();x.arc(p.x,p.y,H?kpReichH(p):KP_REICH,0,7);x.stroke();}
      if(p.glueh>0){x.fillStyle='rgba(255,140,40,.25)';x.beginPath();x.arc(p.x,p.y,KP_WR+7,0,7);x.fill();}
      if(!Bild.zeichne(x,'kp_waechter',p.x,p.y,KP_WR*2.4,KP_WR*2.4,0,f))Saft.leucht(x,f,14,()=>{x.fillStyle=f;x.beginPath();x.arc(p.x,p.y,KP_WR,0,7);x.fill();});
      if(H){x.strokeStyle=H.farbe;x.lineWidth=2;x.beginPath();x.arc(p.x,p.y,KP_WR+3,0,7);x.stroke();
        x.font='13px system-ui';x.textAlign='center';x.fillText(H.em,p.x,p.y+5);
        const lm=p.lpm||kpLpMax(p),q=Math.max(0,Math.min(1,p.lp/lm));x.fillStyle='rgba(0,0,0,.55)';x.fillRect(p.x-12,p.y-KP_WR-8,24,4);
        x.fillStyle=q>0.5?'#3ddc97':q>0.25?'#ffd84a':'#ff8a6a';x.fillRect(p.x-12,p.y-KP_WR-8,24*q,4);
        x.fillStyle='#fff';x.font='700 8px system-ui';x.fillText(p.stufe,p.x+KP_WR+4,p.y-KP_WR+2);}}
    // Nacht (Belagerung Welle 13–17): Sicht nur um die Helden
    const d=!st.L.wild&&st.L.wellen&&st.L.wellen[Math.min(st.welle,kpWellenZahl(st.L))-1];
    if(d&&d.nacht&&st.pause<=0)this.zeichneNacht(x);
    const N=kpWellenZahl(st.L);
    if(st.pause>0&&st.phase!=='held'&&this.lauf&&!this.over&&!(st.held&&kpLadenOffen(st)&&!this.ladenZu)){
      x.fillStyle='rgba(255,255,255,.8)';x.font='800 18px system-ui';x.textAlign='center';
      x.fillText(d&&d.boss?'👑 '+(d.boss.name||'Boss')+' kommt …':'🌊 Welle '+Math.min(st.welle,N)+' kommt in '+Math.ceil(st.pause/60)+' s',KP_W/2,40);}
    const boss=st.s.find(s=>s.typ==='b'&&!s.klein);
    if(boss){const bw=200;x.fillStyle='rgba(0,0,0,.55)';x.fillRect(KP_W/2-bw/2,8,bw,7);x.fillStyle='#ffd84a';x.fillRect(KP_W/2-bw/2,8,bw*Math.max(0,boss.hp)/boss.max,7);}
    Saft.zeichne(x,1,KP_W,KP_H);
    x.restore();
    this.knoepfe();
    if(st.pause>0){this.wahlZeigen();const uz=document.querySelector('#kp-wahl .kpl-zeit');if(uz)uz.textContent=Math.ceil(st.pause/60);}
    if((this._stT=(this._stT||0)+1)%15===0)this.stand();
  },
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
      const gr={s1:1,s2:2,s3:3,f:1,p:3,t:2,h:2}[a]||1,kl=a==='f'?0.75:1,sb='kp_schleimi'+gr+'_bogen',sg=(9+gr*2)*3.2*kl;
      if(a==='f'){x.strokeStyle='rgba(255,240,140,.5)';x.lineWidth=2;for(let i=-1;i<=1;i++){x.beginPath();x.moveTo(s.x-12,s.y+i*4);x.lineTo(s.x-20,s.y+i*4);x.stroke();}}
      let ok=false;if(Bild.da(sb)){x.globalAlpha=s.hp<s.max?0.8:1;ok=Bild.bogen(x,sb,s.x,s.y-sg*0.18,sg,sg,Math.floor(jetzt/(a==='f'?50:85)+s.x*0.1),6,12);x.globalAlpha=1;}
      if(!ok){x.fillStyle=a==='f'?'#e8d44a':a==='p'?'#7d8a7a':a==='t'?'#c06bd6':a==='h'?'#5b8ad6':gr>1?'#3aa86b':'#3ddc97';x.beginPath();x.ellipse(s.x,s.y,(9+gr*2)*kl,(7+gr*2)*kl,0,0,7);x.fill();
        x.fillStyle='#0b101c';x.beginPath();x.arc(s.x-3,s.y-1,1.6,0,7);x.arc(s.x+3,s.y-1,1.6,0,7);x.fill();}
      if(a==='p'){x.strokeStyle='#c9d1c4';x.lineWidth=3;x.beginPath();x.arc(s.x,s.y,14,Math.PI*1.1,Math.PI*1.9);x.stroke();}   // Panzerschale
      if(a==='t'){x.strokeStyle='#e9b6ff';x.lineWidth=1.5;x.beginPath();x.moveTo(s.x,s.y-10);x.lineTo(s.x,s.y+10);x.stroke();}  // Teiler: Naht
      if(a==='h'){x.strokeStyle='rgba(140,180,255,.45)';x.lineWidth=1;x.beginPath();x.arc(s.x,s.y,KP_HTYPEN.h.schutz,0,7);x.stroke();
        x.font='10px system-ui';x.textAlign='center';x.fillText('🛡️',s.x,s.y-12);}
      if(a==='f'){x.strokeStyle='#ffe066';x.lineWidth=1.5;x.beginPath();x.arc(s.x,s.y,sg*0.32,0,7);x.stroke();}
      if(s.max>4&&s.hp<s.max){x.fillStyle='rgba(0,0,0,.5)';x.fillRect(s.x-9,s.y+11,18,3);x.fillStyle='#3ddc97';x.fillRect(s.x-9,s.y+11,18*Math.max(0,s.hp)/s.max,3);}
    }
    if(s.eis>0){x.fillStyle='rgba(190,235,255,.45)';x.beginPath();x.arc(s.x,s.y,s.typ==='b'?30:12,0,7);x.fill();}
    else if(s.frost>0){x.strokeStyle='rgba(170,225,255,.9)';x.lineWidth=2;x.beginPath();x.arc(s.x,s.y,s.typ==='b'?30:13,0,7);x.stroke();}
  },
  onLeave(j){if(this.st){delete this.st.w[j];delete this.st.bereit[j];}this.stand();},
  destroy(){if(this.raf)cancelAnimationFrame(this.raf);this.raf=0;clearInterval(this.takt);this.takt=0;
    const el=$('kp-wahl');if(el){el.hidden=true;el.innerHTML='';el.className='kpwahl';}
    const fb=$('kp-faeh');if(fb)fb.hidden=true;this.wahlKey='';this.knopfKey='';}
};
(function(){
  const cv=$('kp-cv');
  const setz=e=>{if(gameId!=='koop')return;const b=cv.getBoundingClientRect();
    gKoop.mein.z=[(e.clientX-b.left)/b.width*KP_W,(e.clientY-b.top)/b.height*KP_H];gKoop.eingabe();e.preventDefault();};
  cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);setz(e);});
  cv.addEventListener('pointermove',e=>{if(e.buttons||e.pressure>0||e.pointerType==='mouse')setz(e);});
  [1,2,3].forEach(i=>{const b=$('kp-f'+i);if(b)b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();gKoop.taste(i-1);});});
})();

registerGame('koop',gKoop);
// ── Bot (v16.36 aus solo.js hierher verlegt; gehört dem Gewerk `kristall`) ──
// Phase 2b: spielt einen Helden wie ein Mitspieler über die echten Pfade (botRt): wählt einen ergänzenden Helden,
// lernt Punkte (1 → groß → 2), kauft nach fester Liste, tippt „bereit“, zündet Fähigkeiten (kpBotAktionen)
// und verteilt sich auf die Wege (kpBotZiel). Stufe des Kaders: Reaktionszeit und Klugheit (botP, botKlug).
function botKoop(t){
  const m=botMerk,st=gKoop.st;
  if(!gKoop.lauf||gKoop.over||!st||!st.w.bot)return;
  if(m.kpT&&t-m.kpT<Math.max(80,botP().sternMs/2))return;m.kpT=t;
  if(st.phase==='held'){if(!st.w.bot.held)botRt({t:'kh',h:kpBotHeld(st,'bot')});return;}
  const klug=botKlug(),z=kpBotZiel(st,'bot',klug);
  kpBotAktionen(st,'bot',klug).forEach(([a,w])=>botRt(a==='l'?{t:'kl',f:w}:a==='k'?{t:'kk',g:w}:a==='b'?{t:'kb'}:{t:'kf',f:w,z}));
  botRt({t:'ki',z});
}
