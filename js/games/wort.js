/* ════════════ SPIEL · WORTJAGD (2–8 · ruhiger Weg reicht) ══════════════════
   v16.13 (Zero 13.12.: „Ja, weiter“, PLAN_ARENA_V16 Teil 3). Stadt-Land-Fluss-Art:
   ein Anfangsbuchstabe, vier Kategorien, 75 s. Wer „Fertig!“ tippt, gibt den
   anderen noch 10 s. Dann „Stifte weg“ (4 s Sammelzeit für den ruhigen Weg),
   danach PRÜFEN: alle sehen alle Antworten und dürfen 👎 tippen — zweifelt
   mindestens die Hälfte der anderen, zählt die Antwort nicht (kein Wörterbuch,
   die Gruppe entscheidet). Punkte: allein 10, doppelt 5, leer/falscher Buchstabe 0.
   3 Runden. Host leitet; sein eigener Beitrag liegt in this.eigen (sein myG
   ist der Leiter-Zustand), Gäste senden {r, ant, fertig, zw}.
   v16.84 (Zero 17.12.: „Liste von Kategorien im Einstieg … je mehr Kategorien, desto mehr Zeit“; Gastgeber wählt,
   20 s je Kategorie): Vor Runde 1 wählt der Gastgeber in Phase 'wahl' 2 bis 9 Kategorien (Vorauswahl vier).
   Sie gelten für alle Runden. Rundenzeit L.zeit = 20 s je Kategorie, Prüfzeit L.pruefZeit wächst mit (≥ 25 s).
   Ältere Gäste lesen L.kat wie bisher; ihre Uhr zeigt 75 s, die Runde endet trotzdem beim Gastgeber.
   v16.86 (Zero 17.12.: „Ein Wort darin, was nicht akzeptiert wird von der Gruppe, bringt demjenigen 0 Punkte für die Runde“):
   Wer als Erstes „Fertig!“ tippt (L.stopper, so wie der Gastgeber ihn festhält), bekommt die Runde nur, wenn jede seiner
   Antworten zählt; sonst null (leer, falscher Buchstabe oder angezweifelt). L.erst=1 kündigt die Regel an: nur dann zeigen
   Gäste Zeichen und Sätze (ein älterer Gastgeber rechnet sie nicht). Der Gastgeber setzt erg.det und erg.p des Ersten auf 0,
   damit ältere Gäste „+0“ und denselben Stand sehen; erg.erst nennt ihn, erg.erst.roh hält seine eigentlichen Werte.
   Ebenfalls v16.86 (Zero 17.12., zwei Entscheide): Nach „Fertig!“ sind die eigenen Felder eingefroren, gewertet wird der
   Stand beim Tipp (festhalten). Durch Zweifel verliert der Erste die Runde nur bei mehr als der Hälfte der anderen und
   mindestens zwei Zweiflern; sonst kostet ihn ein Zweifel nur das eine Wort (wie alle).
   Härtung nach dem Prüfbericht zu v16.86 (Befunde 1, 3, 10, 11): Der Gastgeber zählt nur Kinder, die wirklich in dieser
   Partie sind (dabei), nimmt Zweifel je Kind nur einmal und nur in gültiger Form, nimmt „Fertig!“ eines Gasts erst, wenn er
   ihn in dieser Runde einmal nicht fertig gesehen hat, und fängt falsch getypte Gast-Zustände ab: Zeitablauf und „Weiter“
   greifen immer.
   Nacht 22.12. (Zeros Nachtauftrag): Uhr, die jeder sieht (Balken, letzte 5 s hörbar), Felder und „Fertig!“ über der iPad-Tastatur,
   Prüfen durch Tippen auf das Wort. Neue Paketfelder, alle dürfen fehlen: L.n (Uhr des Gastgebers beim Senden, gleicht falsch
   gestellte Geräteuhren aus), L.auf (Dauer der Wertung), beim Kind ok='zu'|'pruef'|'auf' (hat gesendet, geprüft, gelesen).
   Sind alle so weit, geht es sofort weiter. Der Bot steht unten (wortBot, ersetzt botWort aus solo.js).
   Runde 2 (22.12.): Bühne ist ein Schreibtisch mit Zetteln. Alles unter „Regie“ ist nur Darstellung: Texte und Punkte stehen sofort
   im Dokument, Bewegung und Ton kommen dazu. frisch() verhindert, dass nach dem Neuladen Altes noch einmal abläuft.
   Teil C (22.12.): Zweite Spielart „Felder erobern“ (L.m=1) steht in wort_brett.js und erweitert gWort; Vorwahl und Schluss sind gemeinsam. */
const WJ_RUNDEN=3,WJ_ZEIT=75000,WJ_NACH=10000,WJ_ZU=4000,WJ_PRUEF=25000;   // WJ_ZEIT/WJ_PRUEF: Rückfall für einen älteren Gastgeber
const WJ_ZU_MIN=1200,WJ_AUF=8000,WJ_LESEN=2000,WJ_AUF_ALT=5000;   // Wertung und Mindestlesezeit: 2 s je Kategorie, mindestens 8 s
const WJ_JE_KAT=20000,WJ_PRUEF_JE_KAT=6500,WJ_KAT_MIN=2;
const WJ_BUCHST='ABDEFGHKLMNPRSTW';
const WJ_KAT=['Tier','Stadt','Land','Vorname','Essen & Trinken','Beruf','Pflanze','Sportart','Ding im Haus'];
const WJ_VORWAHL=['Tier','Stadt','Vorname','Essen & Trinken'];
function wjZeit(L){return (L&&L.zeit)||WJ_ZEIT;}
function wjPruefZeit(n){return Math.max(WJ_PRUEF,n*WJ_PRUEF_JE_KAT);}
// Wortschatz des Bots (und nur für ihn) — die Gruppe prüft, nicht diese Liste
const WJ_LEX={
  'Tier':'Affe Bär Dachs Esel Fuchs Gans Hase Katze Löwe Maus Nashorn Pferd Rabe Schaf Tiger Wolf Ameise Biber Delfin Eule Frosch Giraffe Hund Kuh Lama Möwe Nilpferd Pinguin Robbe Schwein Taube Wal Adler Büffel Dromedar Elefant Falke Gorilla Huhn Krokodil Luchs Maulwurf Nachtigall Panda Reh Schlange Truthahn Waschbär',
  'Stadt':'Aachen Berlin Dortmund Essen Frankfurt Göttingen Hagen Köln Leipzig München Neuss Paris Rom Stuttgart Trier Wien Augsburg Bochum Dresden Erfurt Freiburg Gera Hamburg Kassel Lübeck Mainz Nürnberg Potsdam Regensburg Siegen Tokio Witten Athen Bremen Duisburg Eisenach Flensburg Gelsenkirchen Hannover Kiel London Madrid Neapel Prag Rostock Salzburg Tübingen Warschau',
  'Land':'Albanien Belgien Dänemark Estland Frankreich Griechenland Honduras Kanada Lettland Malaysia Norwegen Polen Rumänien Spanien Türkei Ägypten Brasilien Deutschland Ecuador Finnland Ghana Haiti Kenia Litauen Marokko Nepal Peru Russland Schweden Tunesien Weißrussland Argentinien Bulgarien Fidschi Georgien Kroatien Libanon Malta Niederlande Portugal Ruanda Schweiz Tschechien',
  'Vorname':'Anna Ben David Emma Finn Greta Hannah Kai Lena Mia Noah Paul Rosa Sara Tom Wilma Ali Bea Dana Elif Felix Gül Hugo Kemal Lukas Mehmet Nora Pia Rami Selin Tim Willi Amir Berat Diana Elias Fatma Gustav Hatice Karim Leyla Mert Nina Peter Ronja Simon Tarik Walter',
  'Essen & Trinken':'Apfel Brot Dattel Eis Fisch Gurke Honig Käse Limo Milch Nudeln Pizza Reis Suppe Tee Wasser Ananas Banane Döner Erbsen Feige Gulasch Hirse Kakao Linsen Mango Nuss Pommes Rosinen Salat Tomate Waffel Avocado Birne Dinkelbrot Eintopf Frikadelle Grießbrei Haferflocken Kuchen Lasagne Müsli Nougat Paprika Rührei Spaghetti Toast Wurst',
  'Beruf':'Arzt Bäcker Dachdecker Elektriker Friseur Gärtner Hausmeister Koch Lehrer Maler Notar Pilot Richter Schreiner Tischler Winzer Anwalt Bauer Designer Erzieher Fahrer Goldschmied Hebamme Kellner Lokführer Maurer Optiker Polizist Reporter Sänger Tierarzt Weber Apotheker Busfahrer Dolmetscher Eisverkäufer Fotograf Grafiker Handwerker Krankenpfleger Landwirt Metzger Näherin Pfarrer Rettungssanitäter Schauspieler Taxifahrer Wissenschaftler',
  'Pflanze':'Ahorn Birke Distel Efeu Farn Gras Hafer Kaktus Linde Mais Nelke Palme Rose Sonnenblume Tanne Weide Aloe Buche Dahlie Eiche Flieder Ginster Hasel Klee Lilie Minze Narzisse Petersilie Rhabarber Salbei Tulpe Weizen Aster Brennnessel Dill Enzian Fichte Gänseblümchen Holunder Kastanie Lavendel Mohn Nussbaum Pappel Raps Schilf Thymian Wacholder',
  'Sportart':'Angeln Boxen Darts Eishockey Fußball Golf Handball Karate Laufen Minigolf Netzball Polo Reiten Schwimmen Tennis Wandern Aerobic Badminton Dressur Eiskunstlauf Fechten Gymnastik Hockey Kanu Leichtathletik Marathon Parkour Rudern Segeln Turnen Wasserball Aikido Bogenschießen Diskuswurf Einradfahren Faustball Gewichtheben Hochsprung Klettern Langlauf Motocross Nordic-Walking Paddeln Ringen Surfen Tauchen Weitsprung',
  'Ding im Haus':'Aschenbecher Bett Dusche Eimer Fernseher Gabel Herd Kissen Lampe Messer Nagel Pfanne Regal Sofa Tisch Waschmaschine Abfluss Besen Decke Eierbecher Fenster Gardine Hammer Kühlschrank Löffel Mixer Nachttisch Pinsel Radio Spiegel Teller Wecker Abfalleimer Badewanne Dose Eierkocher Föhn Glas Handtuch Kerze Locher Matratze Nudelholz Papierkorb Rollo Schere Topf Wanne'
};
function wjLesezeit(n){return Math.max(WJ_AUF,n*WJ_LESEN);}
// Akzente zählen zum Grundbuchstaben (Şerife → S, Çağla → C, Émile → E), sonst fiele der erste Buchstabe weg
function wjNorm(t){return String(t||'').normalize('NFC').trim().toLowerCase().replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss')
  .replace(/ı/g,'i').replace(/ł/g,'l').replace(/ø/g,'o').replace(/đ/g,'d').normalize('NFD').replace(/[^a-z]/g,'');}
function wjPasst(t,bu){const n=wjNorm(t);return n.length>=2&&n[0]===bu.toLowerCase();}
// Wie viele andere Kinder der Runde zweifeln die Antwort von j in Kategorie k an? Jedes Kind zählt höchstens einmal.
function wjZweifler(zweifel,j,k,ids){
  const z=Object.prototype.hasOwnProperty.call(zweifel,j+':'+k)?zweifel[j+':'+k]:null;
  return Array.isArray(z)?new Set(z.filter(v=>v!==j&&ids.includes(v))).size:0;
}
// Punkte je Spieler und Kategorie: allein 10, doppelt 5; Zweifel (≥ Hälfte der anderen) oder falscher Buchstabe 0
function wjWerten(antw,bu,zweifel,ids,nk,erst){
  antw=antw||{};zweifel=zweifel||{};                   // robust: ohne gesammelte Antworten gibt es 0 statt Absturz
  const p={},det={};
  ids.forEach(j=>{p[j]=0;det[j]=[];});
  for(let k=0;k<(nk||4);k++){
    const gueltig=ids.filter(j=>{const t=(antw[j]||[])[k];if(!wjPasst(t,bu))return false;
      const z=wjZweifler(zweifel,j,k,ids);return !(ids.length>1&&z*2>=ids.length-1);});
    ids.forEach(j=>{
      let pk=0;
      if(gueltig.includes(j)){const n=wjNorm(antw[j][k]);pk=gueltig.filter(x=>wjNorm(antw[x][k])===n).length>1?5:10;}
      det[j].push(pk);p[j]+=pk;
    });
  }
  // v16.86: Der Erste („Fertig!“) behält seine Punkte nur, wenn jede Antwort zählt. Die Doppel der anderen bleiben, wie sie sind.
  // Zero 17.12.: Durch Zweifel verliert er die Runde nur, wenn mehr als die Hälfte der anderen UND mindestens zwei
  // zweifeln. Erreicht ein Zweifel nur die normale Schwelle, kostet er ihn nur dieses Wort. Leer/falscher Buchstabe: null.
  if(erst!=null&&ids.includes(erst)){
    const roh=det[erst].slice(),n1=ids.length-1;let aus=0;
    for(let k=0;k<roh.length;k++){
      if(!wjPasst((antw[erst]||[])[k],bu)){aus++;continue;}
      const z=wjZweifler(zweifel,erst,k,ids);
      if(z>=2&&z*2>n1)aus++;
    }
    if(aus){det[erst]=roh.map(()=>0);p[erst]=0;}
    return {p,det,erst:{j:erst,aus,roh}};
  }
  return {p,det};
}
const WJ_LEITER=[1,1.122,1.26,1.498,1.682,2,2.245,2.52,2.997];   // Fünftonleiter: jedes weitere Wort klingt eine Stufe höher
const gWort={
  buehne:'form',title:'🔤 Wortjagd',
  L:null,gen:0,loop:0,eigen:null,_ph:'',_r:0,_ende:false,_tipp:0,
  leiter(){const g=isHost?this.L:players['0'];return (g&&g.id==='wort'&&g.gen===this.gen)?g:null;},
  init(){
    this.gen=spielGen();this._ph='';this._r=0;this._ende=false;this._wahlSig='';this.eigen={r:0,ant:['','','',''],fertig:false,zw:[]};
    if(typeof botWort==='function')botWort=wortBot;      // solo.js lädt später und ruft botWort
    this.regieAus();this._stoppDa=false;this.tisch();this._ab=null;this._ln=0;this._bu=[];this._info='';this._sek=0;
    if(isHost){let kat=(this._kat||WJ_VORWAHL).slice();   // Rückspiel: die letzte Auswahl ist vorgewählt
      const m=levelNr===1;if(this.gehtNicht())return;if(m&&kat.length!==WJB_KAT)kat=WJ_VORWAHL.slice();
      this.L={id:'wort',gen:this.gen,r:0,phase:'wahl',t:now(),pkt:{},kat,zeit:kat.length*WJ_JE_KAT,...(m?{m:1}:{erst:1})};this.pub();}
    else this.senden();
    $('wj-kopf').textContent='';$('wj-info').textContent='Gleich geht es los …';
    $('wj-felder').innerHTML='';$('wj-pruef').innerHTML='';$('wj-fertig').style.display='none';
    $('g-wort').dataset.ph='wahl';$('wj-mit').innerHTML='';$('wj-uhr').style.visibility='hidden';
    clearInterval(this.loop);this.loop=setInterval(()=>this.takt(),200);
  },
  senden(){
    if(!isHost)publishG({id:'wort',gen:this.gen,...this.eigen});
    const L=this.leiter();if(L&&L.phase==='spiel')try{sessionStorage.setItem('wj_runde',JSON.stringify({t:L.t,gen:L.gen,ant:this.eigen.ant,fertig:this.eigen.fertig}));}catch(e){}
  },
  // Lädt ein Gerät mitten in der Runde neu, stehen seine Wörter wieder da (t = Beginn der Runde beim Gastgeber, also eindeutig)
  gemerkt(L){try{const a=JSON.parse(sessionStorage.getItem('wj_runde'));return a&&a.t===L.t&&a.gen===L.gen&&Array.isArray(a.ant)?a:null;}catch(e){return null;}},
  takt(){if(isHost)this.leite();this.folge();},
  // Uhr des Gastgebers auf diesem Gerät. Geht die eigene Uhr falsch (mehr als 5 s), hilft L.n; die kleinste Differenz ist die beste.
  zeit(){return now()-(!isHost&&this._ab!=null&&Math.abs(this._ab)>5000?this._ab:0);},
  uhrStellen(L){if(isHost||!L.n||L.n===this._ln)return;this._ln=L.n;const d=now()-L.n;if(this._ab==null||d<this._ab)this._ab=d;},
  // ── Host ──
  pub(){this.L.n=now();publishG({...this.L});},
  // Sind alle in dieser Phase so weit? Ältere Geräte melden kein ok, dann entscheidet die Zeit.
  alleOk(ids){const p=this.L.phase,A=this.L.antw;   // wer erst beim Prüfen dazukommt, hat keinen Knopf und zählt nicht
    return ids.filter(j=>p==='zu'||A&&Object.prototype.hasOwnProperty.call(A,j)).every(j=>{const b=this.beitrag(j);return !!b&&(b.ok===p||p==='zu'&&this.istFertig(j));});},
  beitrag(j){
    if(j===myJid)return this.eigen&&this.eigen.r===this.L.r?this.eigen:null;
    const g=players[j];return (g&&typeof g==='object'&&g.id==='wort'&&g.gen===this.gen&&g.r===this.L.r)?g:null;
  },
  // Wer ist in dieser Partie? Der Gastgeber und jedes Gerät, dessen Zustand die Wortjagd mit dieser Partie trägt.
  // Ein Gerät im Menü (Befund 1: Beitritt nach „Nochmal“) zählt weder bei „alle fertig“ noch bei den Zweifel-Schwellen.
  dabei(){
    return orderIds().filter(j=>{if(j===myJid)return true;const g=players[j];return !!g&&typeof g==='object'&&g.id==='wort'&&g.gen===this.gen;});
  },
  // „Fertig!“ eines Gasts gilt erst, wenn der Gastgeber ihn in dieser Runde einmal nicht fertig gesehen hat
  // (ein vorab gesetztes fertig:true mit der Nummer der kommenden Runde zählt nicht).
  istFertig(j){
    const b=this.beitrag(j);if(!b||b.fertig!==true)return false;
    return j===myJid||!!(this._fest&&this._fest.los[j]);
  },
  leite(){
    const L=this.L;if(!L)return;const t=now();
    if(L.phase!=='wahl'&&L.phase!=='ende'&&t-(L.n||0)>10000)this.pub();   // frische Uhr für Nachzügler
    if(L.m){if(L.phase!=='wahl'&&L.phase!=='ende')this.bLeite(L);return;}
    let ids=[];try{ids=this.dabei();}catch(e){ids=[myJid];}
    if(L.phase==='spiel'){
      let alle=false;
      try{                                             // Gast-Zustände können falsch getypt sein: Zeitablauf greift immer
        this.festhalten(ids);
        if(!L.stopp){const f=ids.find(j=>this.istFertig(j));if(f){L.stopp=t;L.stopper=f;this.pub();}}
        alle=ids.every(j=>this.istFertig(j));
      }catch(e){clog('wort leite',e&&e.message);}
      const ende=L.stopp?L.stopp+WJ_NACH:L.t+wjZeit(L);
      if(t>=ende||alle){L.phase='zu';L.t=t;this.pub();}
      return;
    }
    if(L.phase==='zu'){
      try{this.festhalten(ids);}catch(e){clog('wort leite',e&&e.message);}
      if(t-L.t<=WJ_ZU&&!(t-L.t>=WJ_ZU_MIN&&this.alleOk(ids)))return;
      L.antw={};ids.forEach(j=>{let a=[];
        try{const b=this.beitrag(j),f=this._fest&&this._fest.a[j];a=f||(b&&Array.isArray(b.ant)?b.ant:[]);}catch(e){}
        L.antw[j]=L.kat.map((_,k)=>typeof a[k]==='string'?a[k].slice(0,24):'');});   // a = Stand beim Tipp
      L.zw={};L.phase='pruef';L.t=t;this.pub();return;
    }
    if(L.phase==='pruef'){
      try{
        const zw=this.zweifelSammeln(L,ids);
        if(JSON.stringify(zw)!==JSON.stringify(L.zw)){L.zw=zw;this.pub();}
      }catch(e){clog('wort leite',e&&e.message);}
      // „Weiter“ des Gastgebers schneidet niemandem die Prüfung ab: Ohne die anderen gilt es erst nach der Lesezeit
      const alle=t-L.t>500&&this.alleOk(ids),ich=this.eigen&&this.eigen.ok==='pruef'&&t-L.t>wjLesezeit(L.kat.length);
      if(t-L.t>wjPruefZeit(L.kat.length)||L.weiter||alle||ich)this.werten();
      return;
    }
    if(L.phase==='auf'&&(t-L.t>(L.auf||WJ_AUF_ALT)||t-L.t>500&&this.alleOk(ids))){
      if(L.r>=WJ_RUNDEN){L.phase='ende';this.pub();}else this.neueRunde();
    }
  },
  // v16.86 (Zero 17.12.: Felder einfrieren): Wer „Fertig!“ tippt, wird mit dem Stand gewertet, den der Gastgeber beim ersten
  // Sehen des Tipps hat. Spätere Änderungen (auch von älteren Geräten, die nicht selbst sperren) zählen nicht.
  // los: Gäste, die der Gastgeber in dieser Runde schon einmal nicht fertig gesehen hat (nur in der Phase „spiel“).
  festhalten(ids){
    const L=this.L,key=L.gen+'.'+L.r;
    if(!this._fest||this._fest.k!==key)this._fest={k:key,a:Object.create(null),los:Object.create(null)};
    ids.forEach(j=>{const b=this.beitrag(j);if(!b)return;
      if(b.fertig!==true){if(L.phase==='spiel')this._fest.los[j]=true;return;}
      if(!this._fest.a[j]&&this.istFertig(j))this._fest.a[j]=Array.isArray(b.ant)?b.ant.slice():[];});
  },
  // Zweifel sammeln: je Kind nur ein Feld aus Texten „jid:k“ mit bekanntem jid (nicht dem eigenen) und k im Bereich, jedes einmal
  zweifelSammeln(L,ids){
    const zw=Object.create(null),wer=ids.filter(j=>L.antw&&Object.prototype.hasOwnProperty.call(L.antw,j));
    wer.forEach(j=>{let z=[];try{const b=this.beitrag(j);z=b&&Array.isArray(b.zw)?b.zw:[];}catch(e){}
      new Set(z.filter(x=>typeof x==='string')).forEach(x=>{
        const m=/^(.+):(\d+)$/.exec(x);if(!m||m[1]===j||!wer.includes(m[1])||+m[2]>=(L.f||L.kat).length)return;
        (zw[x]=zw[x]||[]).push(j);});});
    return zw;
  },
  neueRunde(){
    this._fest=null;                                   // Stand beim Tipp und „nicht fertig gesehen“ gelten je Runde
    const L=this.L;L.r++;L.phase='spiel';L.t=now();L.stopp=0;L.stopper=null;L.weiter=false;L.antw=null;L.zw={};L.erg=null;
    const frei=[...WJ_BUCHST].filter(b=>!(this._bu||[]).includes(b)),bu=frei[Math.floor(Math.random()*frei.length)];   // jeder Buchstabe höchstens einmal je Partie
    this._bu=[...(this._bu||[]),bu].slice(-WJ_RUNDEN);L.bu=bu;L.zeit=L.kat.length*WJ_JE_KAT;           // v16.84: Kategorien wählt der Gastgeber vor Runde 1 (Phase 'wahl'), sie bleiben
    this.pub();
  },
  // v16.84: Gastgeber tippt Kategorien an (Reihenfolge wie WJ_KAT), „Los“ ab zwei
  wahlTipp(k){
    const L=this.L;if(!isHost||!L||L.phase!=='wahl'||!WJ_KAT.includes(k))return;
    const neu=L.kat.includes(k)?L.kat.filter(x=>x!==k):[...L.kat,k];
    L.kat=WJ_KAT.filter(x=>neu.includes(x));L.zeit=L.kat.length*WJ_JE_KAT;this.pub();this.ton('papier',{hoehe:neu.includes(k)?1.1:0.86,sonst:()=>Klang.tipp()});
    this.wahlZeichnen(L);                              // sofort zeigen, nicht erst im nächsten Takt (Los-Knopf passt gleich)
  },
  los(){
    const L=this.L;if(!isHost||!L||L.phase!=='wahl'||(L.m?L.kat.length!==WJB_KAT:L.kat.length<WJ_KAT_MIN))return false;
    this._kat=L.kat.slice();if(L.m)this.bNeu();else this.neueRunde();return true;
  },
  werten(){
    const L=this.L,ids=orderIds().filter(j=>L.antw&&Object.prototype.hasOwnProperty.call(L.antw,j));   // nur wer eingesammelt wurde
    const e=wjWerten(L.antw,L.bu,L.zw||{},ids,L.kat.length,L.stopp?L.stopper:null);   // v16.86: Regel für den Ersten
    ids.forEach(j=>{L.pkt[j]=(L.pkt[j]||0)+e.p[j];});
    L.erg=e;L.phase='auf';L.auf=wjLesezeit(L.kat.length);L.t=now();this.pub();
  },
  // ── alle ──
  folge(){
    const L=this.leiter();if(!L)return;
    this.uhrStellen(L);
    const key=L.r+'/'+L.phase;
    const brett=!!L.m&&L.phase!=='wahl'&&L.phase!=='ende';
    if(key!==this._ph){this._ph=key;if(brett)this.bPhase(L);else this.phaseNeu(L);}
    if(brett){this.bFolge(L);return;}
    if(L.phase==='wahl')this.wahlZeichnen(L);
    if(L.phase==='spiel'){this.uhr(L);this.mitZeichnen(L);}
    if(L.phase==='pruef'||L.phase==='auf'){this.pruefZeichnen(L,L.phase==='auf');
      this.balken(L.t,L.phase==='pruef'?wjPruefZeit(L.kat.length):L.auf||WJ_AUF_ALT);}
  },
  // v16.84: Auswahl vor Runde 1. Alle sehen dieselbe Liste, nur der Gastgeber kann tippen.
  wahlZeichnen(L){
    const kat=Array.isArray(L.kat)?L.kat:[],sig=kat.join('|');
    if(sig===this._wahlSig)return;const vor=this._wahlSig?this._wahlSig.split('|'):null;this._wahlSig=sig;
    $('wj-kopf').textContent='Kategorien';
    $('wj-info').innerHTML=isHost?'Welche Kategorien spielt ihr?':esc(nameOf('0'))+' wählt die Kategorien.';
    $('wj-felder').innerHTML=WJ_KAT.map(k=>'<button type="button" class="wjwahl'+(kat.includes(k)?' an':'')+'" data-k="'+esc(k)+'" aria-pressed="'+kat.includes(k)+'"'
      +(isHost?'':' disabled')+'>'+esc(k)+'</button>').join('');
    $('wj-felder').querySelectorAll('.wjwahl').forEach(b=>{b.onclick=()=>this.wahlTipp(b.dataset.k);
      if(vor&&vor.includes(b.dataset.k)!==kat.includes(b.dataset.k))Regung.los(b,kat.includes(b.dataset.k)?'plopp':'druck');});
    const ok=L.m?kat.length===WJB_KAT:kat.length>=WJ_KAT_MIN;
    $('wj-pruef').innerHTML='<div class="wjzeit">'+(L.m?(ok?'Ein Brett, zwei Minuten. Unter manchen Feldern liegt ein Stern, er zählt drei Felder.':'Wähle genau vier.'):ok?'<b>'+Math.round(kat.length*WJ_JE_KAT/1000)+' Sekunden</b> je Runde':'Wähle mindestens zwei.')+'</div>'
      +(isHost?'<button class="btn btn-c" id="wj-los" style="max-width:320px;margin-top:10px"'+(ok?'':' disabled')+'>Los ▶</button>':'');
    const b=$('wj-los');if(b)b.onclick=()=>this.los();
  },
  // ok='pruef' heißt: Dieses Kind ist mit der Phase fertig. Gilt für die laufende Phase, die nächste löscht es.
  okMelden(p){this.eigen.ok=p;this.senden();},
  phaseNeu(L){
    const ich=orderIds().includes(myJid);this.regieAus();
    $('g-wort').dataset.ph=L.phase;$('wj-uhr').style.visibility=['spiel','pruef','auf'].includes(L.phase)?'':'hidden';
    if(L.phase!=='spiel'){$('wj-mit').innerHTML='';$('wj-fertig').style.display='none';clearInterval(this._roll);this._roll=0;}
    if(this.eigen.ok)this.eigen.ok='';
    // Beim Prüfen neu geladen: wieder in dieser Runde melden, sonst warten alle auf dieses Gerät
    if((L.phase==='pruef'||L.phase==='auf')&&this.eigen.r!==L.r){this.eigen={r:L.r,ant:[],fertig:false,zw:[]};this.senden();}
    if(L.phase==='spiel'){
      const alt=this.gemerkt(L);
      this.eigen={r:L.r,ant:L.kat.map((k,i)=>alt&&typeof alt.ant[i]==='string'?alt.ant[i]:''),fertig:!!alt&&alt.fertig===true,zw:[]};this.senden();this._wahlSig='';
      $('wj-kopf').innerHTML='<b class="wjbu" id="wj-bu">'+L.bu+'</b><span>Runde '+L.r+' von '+WJ_RUNDEN+'</span>';
      $('wj-pruef').innerHTML='';this._mitSig='';this._mitAn=null;this._sek=0;this._stoppDa=!!L.stopp;this._steht=this.eigen.ant.slice();$('wj-riese').textContent='';
      const zu=this.eigen.fertig?' disabled':'';
      $('wj-felder').dataset.n=L.kat.length;
      $('wj-felder').innerHTML=L.kat.map((k,i)=>'<label class="wjfeld"><span>'+esc(k)+'</span>'
        +'<input type="text" data-k="'+i+'" maxlength="24" autocomplete="off" autocorrect="off" autocapitalize="words" spellcheck="false" enterkeyhint="next" value="'+esc(this.eigen.ant[i])+'"'+zu+'>'
        +'<i class="wjnein">Beginnt nicht mit '+L.bu+'</i></label>').join('');
      const felder=[...$('wj-felder').querySelectorAll('input')];
      const zeig=inp=>{inp.classList.toggle('passt',wjPasst(inp.value,L.bu));const n=wjNorm(inp.value);inp.classList.toggle('falsch',!!n&&n[0]!==L.bu.toLowerCase());};
      felder.forEach((inp,i)=>{zeig(inp);if(wjPasst(inp.value,L.bu))this.haken(inp,true);
        inp.onblur=()=>this.wortSteht(L,inp,i);
        inp.oninput=()=>{
          if(this.eigen.fertig){inp.value=this.eigen.ant[i]||'';return;}   // v16.86: nach „Fertig!“ eingefroren
          this.eigen.ant[i]=inp.value;clearTimeout(this._tipp);this._tipp=setTimeout(()=>this.senden(),400);zeig(inp);this.haken(inp,false);this.fertigText(L);};
        // Enter springt ins nächste leere Feld. Es tippt nie „Fertig!“: Das kostet mit einer Lücke die Runde.
        inp.onkeydown=ev=>{if(ev.key!=='Enter')return;ev.preventDefault();this.wortSteht(L,inp,i);
          const f=felder.slice(i+1).concat(felder.slice(0,i)).find(x=>!x.value.trim());if(f)f.focus();else inp.blur();};});
      $('wj-fertig').style.display=ich?'':'none';$('wj-fertig').disabled=this.eigen.fertig;this.fertigText(L);
      this.buchstabe(L,felder);
      if(felder[0]&&typeof matchMedia==='function'&&matchMedia('(hover:hover) and (pointer:fine)').matches)felder[0].focus();   // am PC gleich tippen
    }
    if(L.phase==='zu'){
      $('wj-felder').querySelectorAll('input').forEach(i=>i.disabled=true);
      clearTimeout(this._tipp);$('wj-info').textContent='✋ Stifte weg!';this._info='';this.okMelden('zu');
      this.ton('stifte',{sonst:()=>Klang.tipp()});Regung.los($('wj-info'),'plopp');
    }
    if(L.phase==='pruef'){
      $('wj-felder').innerHTML='';
      const n=orderIds().filter(j=>L.antw&&Object.prototype.hasOwnProperty.call(L.antw,j)).length;
      $('wj-info').innerHTML=(typeof soloMode!=='undefined'&&soloMode?'Gelten die Wörter von '+esc(nameOf('bot'))+'? ':'Gelten die Wörter der anderen? ')
        +'Tippe an, was nicht passt.'+(n>2?'<br>Ab <b>'+Math.ceil((n-1)/2)+'</b> Zweifeln ist ein Wort gestrichen.':'');
      if(typeof botMini==='function')botMini($('wj-info'));   // v16.65 Z66: Bot-Figur statt Emoji
      this._pruefSig='';this._neu=this.frisch(L);
      if(this._neu)for(const t of [0,130])this.spaeter(t,()=>this.ton('papier',{sonst:()=>{}}));
    }
    if(L.phase==='auf'){
      this._pruefSig='';this._neu=this.frisch(L);this.pruefZeichnen(L,true);
      const best=orderIds().map(j=>({j,p:(L.erg&&L.erg.p[j])||0})).sort((a,b)=>b.p-a.p||(b.j===myJid)-(a.j===myJid))[0];
      $('wj-info').innerHTML='Gesamtstand: '+this.stand(L);
      if(typeof botMini==='function')botMini($('wj-info'));
      this.aufloesen(L,best);
    }
    if(L.phase==='ende'&&!this._ende){
      this._ende=true;clearInterval(this.loop);this.loop=0;
      const st=orderIds().map(j=>({j,p:L.pkt[j]||0})).sort((a,b)=>b.p-a.p);
      setTimeout(()=>{if(game!==gWort)return;   // v16.60 (S1): Gleichstand fair
        const stand=st.map(x=>(x.j===myJid?'Du':nameOf(x.j))+': '+x.p).join(', ');
        if(L.m)ergebnisRang(st,'Du eroberst die meisten Felder!',n=>n+' erobert die meisten Felder!',stand,L.gen);
        else ergebnisRang(st,'Du findest die meisten Wörter!',n=>n+' findet die meisten Wörter!',stand,L.gen);},600);
    }
  },
  // Balken über den Feldern: voll = ganze Zeit; die letzten 10 s warm
  balken(t0,dauer){
    const rest=Math.max(0,t0+dauer-this.zeit());
    $('wj-balken').style.transform='scaleX('+Math.min(1,rest/dauer).toFixed(3)+')';
    $('wj-uhr').classList.toggle('knapp',rest<=10000);return Math.ceil(rest/1000);
  },
  uhr(L){
    const rest=L.stopp?this.balken(L.stopp,WJ_NACH):this.balken(L.t,wjZeit(L));
    let knapp=false;if(rest!==this._sek){knapp=rest<=5&&rest>0&&!!this._sek&&!this.eigen.fertig;this._sek=rest;}
    const satz=!L.stopp?(this.eigen.fertig?'Du bist fertig.':'Finde zu jeder Kategorie ein Wort.')
      :L.stopper===myJid?(L.erst?'🏁 Du bist als Erstes fertig. Jetzt muss jedes Wort zählen.':'Du bist fertig!')
      :(L.erst?'🏁 ':'')+esc(nameOf(L.stopper))+' ist '+(L.erst?'als Erstes ':'')+'fertig.';
    const h='<b class="wjsek">Noch '+rest+' s</b> '+satz;
    if(h!==this._info){this._info=h;$('wj-info').innerHTML=h;if(typeof botMini==='function')botMini($('wj-info'));}
    if(knapp){this.ton('tick',{hoehe:1+(5-rest)*0.06,vol:0.6+(5-rest)*0.1,streu:0,sonst:()=>Klang.countdown(false)});Regung.los($('wj-info').querySelector('.wjsek'),'puls',{dauer:300});}
    if(L.stopp&&!this._stoppDa){this._stoppDa=true;this.gestoppt(L);}
    if(!!L.stopp!==this._stoppText)this.fertigText(L);
  },
  // Der Knopf sagt vorher, was der Tipp bewirkt (Regel für den Ersten, Z89)
  fertigText(L){
    this._stoppText=!!L.stopp;
    const fehlt=this.eigen.ant.filter(t=>!wjPasst(t,L.bu)).length;
    $('wj-ftext').textContent=this.eigen.fertig?'Abgegeben':L.stopp?'Abgeben':!L.erst?'':fehlt?(fehlt===1?'1 Wort fehlt':fehlt+' Wörter fehlen')+', das gibt 0 Punkte':'Alles voll!';
    $('wj-fertig').classList.toggle('voll',!fehlt&&!this.eigen.fertig);
  },
  // Der Buchstabe rollt kurz, dann setzt er auf wie ein Druckstein. Tippen geht die ganze Zeit.
  buchstabe(L,felder){
    const fest=neu=>{clearInterval(this._roll);this._roll=0;const b=$('wj-bu');if(b){b.textContent=L.bu;b.classList.add('da');}felder.forEach(f=>f.placeholder=L.bu+' …');
      $('wj-riese').textContent=L.bu;if(neu)this.setztAuf(b,felder);};
    clearInterval(this._roll);this._roll=0;
    if(this.zeit()-L.t>3000){fest(false);return;}
    if(typeof matchMedia!=='function'||matchMedia('(prefers-reduced-motion:reduce)').matches){fest(true);return;}
    this.ton('rolle',{streu:0,sonst:()=>{}});
    let n=0;this._roll=setInterval(()=>{const b=$('wj-bu');if(++n>11||!b){fest(!!b);return;}b.textContent=WJ_BUCHST[(n*5+L.bu.charCodeAt(0))%WJ_BUCHST.length];},70);
  },
  // Wie weit sind die anderen? Je Kategorie ein Punkt, ohne das Wort zu zeigen.
  mitZeichnen(L){
    const an=[];
    const html=orderIds().filter(j=>j!==myJid).map(j=>{
      const g=players[j],b=g&&g.id==='wort'&&g.gen===this.gen&&g.r===L.r?g:null;if(!b)return '';
      const a=Array.isArray(b.ant)?b.ant:[];
      return '<span class="wjmit"><span class="cd" style="background:'+colorOf(j)+'"></span><span class="nmk">'+esc(nameOf(j))+'</span>'
        +'<span class="wjpkt">'+L.kat.map((k,i)=>{const da=wjPasst(a[i],L.bu);an.push(da?j+':'+i:'');return '<i'+(da?' class="an"':'')+'></i>';}).join('')+'</span>'+(b.fertig===true?'🏁':'')+'</span>';}).join('');
    if(html===this._mitSig)return;this._mitSig=html;$('wj-mit').innerHTML=html;if(typeof botMini==='function')botMini($('wj-mit'));
    const vor=this._mitAn;this._mitAn=an;if(vor)$('wj-mit').querySelectorAll('.wjpkt i').forEach((p,i)=>{if(an[i]&&!vor.includes(an[i]))Regung.los(p,'puls',{dauer:420});});
  },
  // Stand einer Zeile in der Prüfung: Zweifel, eigene Stimme, gestrichen?
  zeile(L,ids,j,ki){
    const z=wjZweifler(L.zw||{},j,ki,ids),mein=this.eigen.zw.includes(j+':'+ki),n1=ids.length-1,
      zz=z+(mein&&!((L.zw||{})[j+':'+ki]||[]).includes(myJid)?1:0),raus=n1>0&&zz*2>=n1;   // eigene Stimme sofort zeigen
    return {mein,raus,text:raus?'gestrichen':zz?'👎 '+zz+' von '+Math.ceil(n1/2):'',k:'wjant'+(j===myJid?' ich':'')+(j!==myJid&&ids.includes(myJid)?' wjzw':'')+(mein?' an':'')+(raus?' raus':'')};
  },
  pruefZeichnen(L,fertig){
    if(!L.antw)return;
    // Nur wer eingesammelt wurde, hat Zeilen. Wer in der Wertung beitritt, sieht die Liste ohne eigene Zeile (Befund 10).
    const ids=orderIds().filter(j=>Object.prototype.hasOwnProperty.call(L.antw,j)),sig=JSON.stringify([L.r,ids,!!fertig]);
    if(sig!==this._pruefSig){this._pruefSig=sig;this.pruefBauen(L,!!fertig,ids);}
    // Danach nur noch ändern, was sich ändert: Ein Neubau unter dem Finger verschluckte den Tipp, wenn gerade ein anderes Kind zweifelte.
    if(!fertig)$('wj-pruef').querySelectorAll('.wjant[data-z]').forEach(el=>{
      const m=/^(.+):(\d+)$/.exec(el.dataset.z),x=this.zeile(L,ids,m[1],+m[2]);
      if(el.className!==x.k){const neu=x.raus&&!el.classList.contains('raus');el.className=x.k;if(neu)this.gestrichen(el);if(el.tagName==='BUTTON')el.setAttribute('aria-pressed',x.mein);}
      const s=el.querySelector('.wjzwz');if(s.textContent!==x.text)s.textContent=x.text;});
    this.weiterText(L,ids);
  },
  pruefBauen(L,fertig,ids){
    const ich=ids.includes(myJid);
    const erst=L.erst&&L.stopp?L.stopper:null,eg=fertig&&L.erg&&L.erg.erst&&L.erg.erst.j===erst?L.erg.erst:null;   // v16.86
    $('wj-pruef').style.setProperty('--aus',300+L.kat.length*this.schritt(L)+'ms');
    $('wj-pruef').innerHTML=this.erstZeile(L,erst,eg,fertig)
      +'<div class="wjtab'+(this._neu?' neu':'')+'" style="--takt:'+this.schritt(L)+'ms" data-n="'+L.kat.length+'">'+L.kat.map((k,ki)=>'<div class="wjkarte" style="--i:'+ki+'"><div class="wjkat">'+esc(k)+'</div>'
      +ids.map(j=>{const t=(L.antw[j]||[])[ki]||'',ok=wjPasst(t,L.bu),pk=fertig&&L.erg?(((L.erg.det||{})[j]||[])[ki]||0):null;
        const pkRoh=eg&&j===erst&&eg.roh?eg.roh[ki]:pk;   // beim Ersten nur das wirklich gestrichene Wort durchstreichen
        const x=pk==null&&ok?this.zeile(L,ids,j,ki):null,tipp=!!x&&ich&&j!==myJid;
        const kl=x?x.k:('wjant'+(j===myJid?' ich':'')+(ok?'':' leer')+(pkRoh===0&&ok?' raus':'')+(pk===10?' solo':pkRoh===5?' dop':''));
        return '<'+(tipp?'button type="button" aria-pressed="'+x.mein+'"':'div')+' class="'+kl+'"'+(x?' data-z="'+esc(j)+':'+ki+'"':'')+'>'
          +'<span class="cd" style="background:'+colorOf(j)+'"></span>'+(j===erst?'<span class="wjerst" title="Als Erstes fertig">🏁</span>':'')
          +'<span class="wjwort">'+(t?esc(t):'—')+'</span>'
          +(pk!=null?(pkRoh===5?'<i class="wjdop">doppelt</i>':'')+'<b>+'+pk+'</b>':'<span class="wjzwz">'+(x?x.text:'')+'</span>')
          +'</'+(tipp?'button':'div')+'>';}).join('')+'</div>').join('')+'</div>'
      +this.besonders(L,fertig,ids)
      +(ich&&(isHost||L.n)?'<button class="btn btn-c" id="wj-weiter">Weiter ▶</button>':'');   // ein älterer Gastgeber (ohne L.n) liest ok nicht
    $('wj-pruef').querySelectorAll('.wjzw').forEach(b=>b.onclick=()=>{
      const k=b.dataset.z,z=this.eigen.zw,M=this.leiter();if(!M||M.phase!=='pruef')return;
      const weg=z.includes(k);this.eigen.zw=weg?z.filter(x=>x!==k):[...z,k];this.senden();
      this.ton(weg?'papier':'strich',{sonst:()=>Klang.tipp()});Regung.los(b,'druck');this.pruefZeichnen(M);});
    const w=$('wj-weiter');if(w)w.onclick=()=>{const M=this.leiter();if(!M)return;this.okMelden(M.phase);Klang.tipp();this.pruefZeichnen(M,M.phase==='auf');};
  },
  // Knopf unten: „Weiter“, danach auf wen gewartet wird
  weiterText(L,ids){
    const w=$('wj-weiter');if(!w)return;
    const mein=this.eigen.ok===L.phase;let t=L.phase==='pruef'?'Geprüft ▶':L.r>=WJ_RUNDEN?'Zum Ergebnis ▶':'Nächste Runde ▶';
    if(mein){const f=ids.filter(j=>j!==myJid&&!(players[j]&&players[j].ok===L.phase)).map(nameOf);
      t=f.length?'Warte auf '+f.slice(0,2).join(', ')+(f.length>2?' und '+(f.length-2)+' mehr':'')+' …':'Weiter …';}
    if(w.textContent!==t)w.textContent=t;w.disabled=mein;
  },
  // v16.63 (Liste S11, Codex P2): Rückblick am Rundenende — die besonderen Antworten (gültig und nur einmal gefunden, 10 Punkte)
  besonders(L,fertig,ids){
    if(!fertig||!L.erg||!L.erg.det)return '';
    const b=[];ids.forEach(j=>L.kat.forEach((k,ki)=>{if((L.erg.det[j]||[])[ki]===10)b.push({j,k,t:(L.antw[j]||[])[ki]});}));
    if(!b.length)return '<div class="wjbes">Diesmal hatte niemand etwas ganz für sich allein.</div>';
    return '<div class="wjbes"><b>Besonders, nur einmal gefunden:</b> '+b.map(x=>'<span class="wjbesw"><span class="cd" style="background:'+colorOf(x.j)+'"></span>'
      +esc(x.t)+' <i>('+esc(x.k)+')</i></span>').join(' ')+'</div>';
  },
  // v16.86: ein ruhiger Satz über den Ersten — in der Prüfung, worum es geht; in der Wertung, was daraus wurde
  erstZeile(L,erst,eg,fertig){
    if(!erst||!orderIds().includes(erst))return '';
    const du=erst===myJid,wer=du?'Du warst':esc(nameOf(erst))+' war';
    let satz;
    if(!fertig)satz=wer+' als Erstes fertig. '+(du?'Jetzt muss jedes Wort zählen.':'Jedes Wort muss zählen.');
    else if(!eg)return '';
    const weg=eg&&Array.isArray(eg.roh)?eg.roh.filter(x=>x===0).length:0;   // v16.86: nur einzeln weggezweifelt, Runde bleibt
    if(fertig&&eg){satz=wer+' als Erstes fertig. '+(eg.roh&&weg===eg.roh.length?'Kein Wort zählt.':eg.aus>0?(eg.aus===1?'Ein Wort zählte nicht.':'Nicht jedes Wort zählte.')
      :weg===0?'Jedes Wort zählt.':(weg===1?'Ein Wort zählt nicht.':'Manche Wörter zählen nicht.')+' Die anderen zählen.');}
    return '<div class="wjerstz'+(fertig&&eg&&eg.aus===0&&weg===0?' gut':'')+'">🏁 <span class="cd" style="background:'+colorOf(erst)+'"></span> '+satz+'</div>';
  },
  stand(L){
    return orderIds().map(j=>({j,p:L.pkt[j]||0,d:(L.erg&&L.erg.p[j])||0})).sort((a,b)=>b.p-a.p)
      .map(x=>'<span class="wjst'+(x.j===myJid?' du':'')+'" data-p="'+x.p+'" data-d="'+x.d+'"><span class="cd" style="background:'+colorOf(x.j)+'"></span> '+(x.j===myJid?'Du':esc(nameOf(x.j)))+' <b>'+x.p+'</b>'+(x.d?' <i>+'+x.d+'</i>':'')+'</span>').join(' ');
  },
  gehtNicht:()=>false,                                 // siehe wort_brett.js
  fertig(){
    const L=this.leiter();if(!L||L.phase!=='spiel'||this.eigen.fertig)return;
    $('wj-felder').querySelectorAll('input').forEach(i=>{this.eigen.ant[+i.dataset.k]=i.value;i.disabled=true;});   // v16.86: Felder einfrieren
    clearTimeout(this._tipp);this.eigen.fertig=true;$('wj-fertig').disabled=true;this.fertigText(L);this.senden();
    this.ton(L.stopp?'papier':'glocke',{sonst:()=>Klang.richtig()});Regung.los($('wj-fertig'),'druck');Regung.reihe($('wj-felder').querySelectorAll('.wjfeld'),'druck',45);
  },
  // ── Regie: nur Bild und Ton, nie Spielstand ──
  _regie:[],
  regieAus(){this._regie.forEach(clearTimeout);this._regie=[];},
  spaeter(ms,f){this._regie.push(setTimeout(()=>{if(game===gWort)f();},ms));},
  ton(n,o){Klang.fein(n,o);},
  frisch(L){return this.zeit()-L.t<2500;},             // Phase hat gerade begonnen (nicht: Gerät neu geladen)
  seite(el){return Regung.geht(el)?(Regung.mitte(el).x/innerWidth*2-1)*0.6:0;},
  schritt(L){return Math.round(Math.min(430,2700/L.kat.length));},   // Takt der Auflösung: höchstens rund 3 s für alle Kategorien
  haken(inp,an){const f=inp.parentNode;if(f&&f.classList)f.classList.toggle('steht',an);},
  // Ein Wort steht, sobald das Kind das Feld verlässt; dasselbe Wort klingt nur einmal
  wortSteht(L,inp,i){
    if(!wjPasst(inp.value,L.bu)||this.eigen.fertig)return;this.haken(inp,true);
    if(!this._steht||this._steht[i]===inp.value)return;this._steht[i]=inp.value;
    const n=this.eigen.ant.filter(t=>wjPasst(t,L.bu)).length;
    this.ton('wort',{hoehe:WJ_LEITER[Math.max(0,Math.min(8,n-1))]*0.9,streu:0,pan:this.seite(inp),sonst:()=>Klang.tipp()});
    Regung.los(inp,'huepf',{dauer:260});
  },
  setztAuf(b,felder){
    this.ton('setzt',{start:SAFT_RUHIG?0:0.24,sonst:()=>Klang.countdown(true)});
    this.spaeter(250,()=>{Regung.funken(b,{n:14,farben:['#d8b98a','#8d6a45','#ffe2a6'],weite:70});Regung.reihe(felder.map(f=>f.parentNode),'huepf',40,{dauer:260});Regung.los($('wj-riese'),'hell');});
  },
  // Jemand hat als Erstes abgegeben: Glocke bei allen, beim Ersten selbst klang sie schon beim Tipp
  gestoppt(L){
    if(L.stopper!==myJid)this.ton('glocke',{sonst:()=>Klang.richtig()});
    Regung.los($('wj-uhr'),'hell',{dauer:700});Regung.los($('wj-info'),'puls');
  },
  gestrichen(el){this.ton('strich',{ab:150,pan:this.seite(el),sonst:()=>Klang.tipp()});Regung.los(el.querySelector('.wjwort'),'nein');},
  // Wertung: Karte für Karte, danach zählen die Punkte hoch. Der Takt steht als --takt auch im CSS.
  aufloesen(L,best){
    const ende=()=>{if(best&&best.p&&best.j===myJid)Klang.punkt();else this.ton('papier',{sonst:()=>Klang.tipp()});if(best&&best.p)BotFig.punkt(best.j);};
    if(!this._neu){if(best&&best.p)BotFig.punkt(best.j);return;}
    const k=[...$('wj-pruef').querySelectorAll('.wjkarte')],T=SAFT_RUHIG?0:this.schritt(L),mein=(L.erg&&L.erg.det&&L.erg.det[myJid])||[];let n=0;
    if(!T){ende();return;}
    const zahlen=[...$('wj-info').querySelectorAll('.wjst')].map(x=>({el:x.querySelector('b'),d:+x.dataset.d||0,p:+x.dataset.p||0,x}));
    zahlen.forEach(z=>{z.i=z.x.querySelector('b+i');if(z.d){z.el.textContent=z.p-z.d;if(z.i)z.i.style.visibility='hidden';}});
    k.forEach((el,i)=>this.spaeter(300+i*T,()=>{
      const p=mein[i]||0,o={pan:this.seite(el),streu:0};
      if(p===10){this.ton('solo',{...o,hoehe:WJ_LEITER[Math.min(5,n++)]*0.84,sonst:()=>Klang.richtig()});Regung.funken(el.querySelector('.wjant.solo.ich b')||el,{n:9,weite:44});}
      else if(p===5)this.ton('doppelt',{...o,sonst:()=>Klang.tipp()});else this.ton('papier',{...o,sonst:()=>Klang.tipp()});}));
    this.spaeter(300+k.length*T+150,()=>{ende();zahlen.forEach(z=>{if(z.d){Regung.zahl(z.el,z.p-z.d,z.p,{dauer:600});Regung.los(z.x,'puls');if(z.i)z.i.style.visibility='';}});});
  },
  // Schreibtisch: einmal in eine eigene Leinwand gemalt, Licht von links oben
  tisch(){
    const c=$('wj-tisch');if(!c||c.dataset.da)return;c.dataset.da='1';
    const W=c.width=720,H=c.height=540,x=c.getContext('2d');let s=7;const z=()=>(s=(s*16807)%2147483647)/2147483647;
    for(let i=0;i<5;i++){
      const y=i*108;x.fillStyle=['#33241c','#3a2920','#2f211a','#382720','#31231b'][i];x.fillRect(0,y,W,108);
      for(let k=0;k<34;k++){const h=y+2+z()*104,a=z()*5,f=z()*6.3;x.strokeStyle=z()<0.6?'rgba(12,6,3,'+(0.1+z()*0.2)+')':'rgba(214,160,104,'+(0.03+z()*0.07)+')';x.lineWidth=0.5+z()*1.4;
        x.beginPath();for(let u=0;u<=W;u+=24)x.lineTo(u,Math.max(y+2,Math.min(y+106,h+Math.sin(u/110+f)*a)));x.stroke();}
      x.fillStyle='rgba(8,4,2,.75)';x.fillRect(0,y,W,2);x.fillStyle='rgba(255,214,160,.07)';x.fillRect(0,y+2,W,1);
      const n=120+z()*480;x.fillStyle='rgba(8,4,2,.6)';x.fillRect(n,y,2,108);
    }
    let g=x.createRadialGradient(150,30,20,190,90,640);g.addColorStop(0,'rgba(255,205,130,.30)');g.addColorStop(0.45,'rgba(255,190,110,.08)');g.addColorStop(1,'rgba(6,4,10,.62)');x.fillStyle=g;x.fillRect(0,0,W,H);
  },
  onSnap(){},
  onLeave(){},
  destroy(){clearInterval(this.loop);this.loop=0;clearTimeout(this._tipp);this._tipp=0;clearInterval(this._roll);this._roll=0;this.regieAus();}   // nach dem Verlassen nichts mehr senden
};
/* ── Bot (ersetzt botWort aus solo.js) ── Zeit je Wort in s, trifft (Anteil gefundener Wörter), patzt (Anteil Wörter aus der
   falschen Kategorie, damit es beim Prüfen etwas zu finden gibt). Charakter wie im Kader: Kuno langsam und sicher, Flinka schnell und schlampig. */
const WJ_BOT={1:{s:[8,14],trifft:.65,patzt:.25},2:{s:[9,14],trifft:.85,patzt:.05},3:{s:[4.5,8],trifft:.88,patzt:.15},4:{s:[7,11],trifft:.92,patzt:.05},5:{s:[6,9],trifft:.94,patzt:.05}};
let WJ_LEX_NORM=null;
function wjImLex(n,k){if(!WJ_LEX_NORM){WJ_LEX_NORM={};for(const x in WJ_LEX)WJ_LEX_NORM[x]=new Set(WJ_LEX[x].split(' ').map(wjNorm));}
  return !!WJ_LEX_NORM[k]&&WJ_LEX_NORM[k].has(n);}
// Gehört das Wort sicher in eine andere Kategorie? Vorname, Ding im Haus und die Paare rund ums Essen überschneiden sich, da schweigt er.
function wjFremd(t,k){
  const n=wjNorm(t);if(k==='Vorname'||k==='Ding im Haus'||wjImLex(n,k))return false;
  const von=WJ_KAT.filter(x=>x!==k&&wjImLex(n,x));
  return von.length>0&&von.every(x=>x!=='Vorname'&&!(k==='Essen & Trinken'&&(x==='Tier'||x==='Pflanze'))&&!(x==='Essen & Trinken'&&(k==='Tier'||k==='Pflanze')));
}
// Kein Wort: kein Vokal oder viermal derselbe Buchstabe (dreimal gibt es: Seeelefant, Schifffahrt)
function wjUnsinn(t){const n=wjNorm(t);return !/[aeiouy]/.test(n)||/(.)\1{3}/.test(n);}
function wortBot(t){
  const m=botMerk,L=gWort.L;if(!L||!L.r)return;if(L.m){wjbBot(t);return;}
  const B=WJ_BOT[soloStufe]||WJ_BOT[2],pause=()=>botRnd(B.s[0]*1000,B.s[1]*1000);
  const sag=x=>botUp({id:'wort',gen:L.gen,r:L.r,ant:m.wAnt.map(w=>w==='-'?'':w),fertig:m.wFertig,zw:m.wZw,ok:m.wOk,...x});
  if(m.wR!==L.gen+'.'+L.r){m.wR=L.gen+'.'+L.r;m.wAnt=L.kat.map(()=>'');m.wFertig=false;m.wZw=[];m.wOk='';m.wNext=t+pause();sag();return;}
  if(L.phase==='zu'){if(m.wOk!=='zu'){m.wOk='zu';sag();}return;}
  if(L.phase==='auf'){if(m.wOk!=='auf'){m.wOk='auf';sag();}return;}
  if(L.phase==='pruef'){                               // liest kurz, streicht Unsinn und Wörter aus der falschen Kategorie
    if(m.wPr!==m.wR){m.wPr=m.wR;m.wNext=t+botRnd(1500,2800);return;}
    if(m.wOk==='pruef'||t<m.wNext)return;
    const a=(L.antw&&L.antw[myJid])||[];
    m.wZw=L.kat.map((k,i)=>wjPasst(a[i],L.bu)&&(wjUnsinn(a[i])||wjFremd(a[i],k))?myJid+':'+i:'').filter(Boolean);
    m.wOk='pruef';sag();return;
  }
  if(L.phase!=='spiel'||m.wFertig||t<m.wNext)return;
  const k=m.wAnt.findIndex(x=>x==='');
  if(k<0){                                             // v16.86: Als Erster nur ohne Lücke, sonst wartet er auf das Kind oder die Zeit
    if(L.stopp||!m.wAnt.includes('-'))m.wFertig=true;else{m.wNext=t+1000;return;}
  }else{
    const von=kat=>WJ_LEX[kat].split(' ').filter(w=>wjPasst(w,L.bu)),wahl=a=>a[Math.floor(Math.random()*a.length)];
    const falsch=Math.random()<B.patzt?[].concat(...WJ_KAT.map(von)).filter(w=>wjFremd(w,L.kat[k])):[];
    const gut=Math.random()<B.trifft?von(L.kat[k]||''):[];
    m.wAnt[k]=falsch.length?wahl(falsch):gut.length?wahl(gut):'-';m.wNext=t+pause();
  }
  sag();
}
$('wj-fertig').onclick=()=>{const L=gWort.leiter();if(L&&L.phase==='brett')gWort.bFertig();else gWort.fertig();};

registerGame('wort',gWort);
