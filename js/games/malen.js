/* ════════════ SPIEL · MALEN & RATEN (3–8 · ruhiger Weg reicht) ══════════════
   v16.14 (Zero 13.12.: „Ja, weiter“, PLAN_ARENA_V16 Teil 3). Jeder malt einmal.
   GEHEIMNIS wie bei der Flottenjagd: Nur das Gerät des
   Malers kennt das Wort — es wählt aus 3 Vorschlägen, prüft die Tipps selbst und
   sendet nur, WER es hat (treffer), dazu den Verlauf ohne richtige Tipps (feed),
   die Länge und ab Hälfte der Zeit den ersten Buchstaben. Erst in „zeigen“ wird
   das Wort gesendet. Striche: Punkte auf 400×300 gerundet, ausgedünnt, gedrosselt
   gesendet → das Bild baut sich auch über das Glossar stückweise auf.
   Punkte: 1. Treffer 3, 2. Treffer 2, danach 1; Maler +1 je Treffer (höchstens 3).
   Host leitet (Zeit, Reihenfolge, Punkte); sein eigener Spieler-Teil reist als
   p0 in seinem Zustand mit (sein myG ist der Leiter-Zustand). Kein Bot: Raten
   und Malen brauchen echte Menschen.
   Gewerk malen 17.12. (Zero: „Da muss der Pool größer werden … Kategorien am Anfang“, „Jedes Kind malt einmal“,
   „Gastgeber, wie bei der Wortjagd“):
   · Phase 'kat' vor allem anderen: Der Gastgeber tippt Kategorien an (vorgewählt alle, mindestens eine), „Los“ führt
     in 'start'. Die Kategorien (L.kat) sind öffentlich. Ein älterer Gast sieht nur „Gleich geht es los …“.
   · L.reihe ist die Malerreihe und zugleich das y in „Runde x von y“: beim Los zufällig gemischt (Fisher-Yates), wer
     später kommt, wird hinten angehängt, wer vor seinem Zug geht, fällt heraus. L.gemalt entscheidet, wer dran war.
     Keine Obergrenze mehr (vorher die ersten sechs der Raumliste, das 7. und 8. Kind malten nie).
   · Vorschläge: drei aus den gewählten Kategorien, gemischt. Erst in „zeigen“ sendet das Malergerät seine drei
     Vorschläge mit (ov, neben offen); der Gastgeber sammelt sie in L.alt, kein späterer Maler bekommt sie wieder,
     solange der Vorrat reicht. Ein älterer Maler kennt die Kategorien nicht und wählt aus seiner alten Liste.
   Prüferbefunde zu v16.86 (Gewerk malen, 17.12. nachmittags):
   · In die Reihe kommt nur, wer im Spiel ist (Zustand id 'malen' mit der laufenden gen), nie ein Gerät im Menü.
   · Punkte erst in „zeigen“: Der Gastgeber rechnet die Treffer mit malPruefe(offen, raten) gegen die Tipps der Rater
     nach (Reihenfolge aus dem Malergerät, nur bestätigte zählen). Kommt das Wort nicht binnen 2 × MAL_ZEIGEN an,
     gelten die bereinigten Treffer des Malers (L.tr). Fremde Zustände werden nur bereinigt gelesen.
   · Geht der Maler in der Wortwahl: sofort weiter, er gilt nicht als „hat gemalt“. Geht er im Malen: Punkte aus L.tr. */
const MAL_W=400,MAL_H=300,MAL_ZEIT=80000,MAL_WAHL=12000,MAL_ZEIGEN=5000,MAL_MAXPKT=2400;
const MAL_FARBEN=['#e8edf6','#ff6b6b','#ffd166','#3ddc97','#5aa7ff','#b493ff','#0b101c'];   // letzte = Radierer
// Wortvorrat je Kategorie (Klasse 5 bis 7: konkret, malbar, ein Begriff). Die 66 Wörter der ersten Liste (v16.14) stehen alle darin.
const MAL_KAT={
  'Tiere':'Katze Hund Fisch Schnecke Vogel Maus Elefant Giraffe Igel Schmetterling Spinne Biene Schildkröte Pferd Kuh Schwein Schaf Ente Huhn Hase Fuchs Bär Löwe Tiger Affe Schlange Krokodil Frosch Eule Pinguin Hai Wal Krake Zebra Kamel Känguru Marienkäfer Qualle Wolf Fledermaus',
  'Essen und Trinken':'Apfel Banane Brot Eis Pizza Kuchen Birne Erdbeere Kirsche Zitrone Ananas Karotte Tomate Gurke Kartoffel Pommes Nudeln Käse Wurst Brezel Torte Keks Bonbon Lutscher Milch Saft Popcorn Honig Spiegelei Salat Melone Traube Burger Waffel Schokolade Müsli',
  'Schule':'Buch Stift Schere Glocke Gitarre Tafel Heft Lineal Radiergummi Kleber Spitzer Rucksack Schultüte Globus Mäppchen Zirkel Taschenrechner Pinsel Füller Ordner Landkarte Kreide Schwamm Turnhalle Zeugnis Stundenplan Brotdose Trinkflasche Schulbus Mikroskop Flöte Klavier',
  'Sport und Spiel':'Ball Schuh Zelt Luftballon Tor Pokal Medaille Schwimmbad Rutsche Schaukel Trampolin Puppe Teddy Würfel Kreisel Skateboard Ski Schlitten Sandburg Springseil Hantel Pfeife Helm Rollschuh Puzzle Spielkarte Murmel Bumerang Basketball Zielscheibe Wippe Stoppuhr Boxhandschuh Riesenrad Tischtennis',
  'Fahrzeuge':'Auto Fahrrad Schiff Zug Flugzeug Rakete Bus Lastwagen Traktor Hubschrauber Motorrad Roller Boot Feuerwehrauto Krankenwagen Polizeiauto Bagger Kran Kanu Raumschiff Heißluftballon Straßenbahn Taxi Seilbahn Wohnwagen Müllauto Rennauto Zeppelin Schubkarre Kinderwagen Lokomotive Fähre Segelboot',
  'Natur und Wetter':'Baum Sonne Blume Mond Stern Pilz Wolke Regenbogen Regenschirm Schneemann Kaktus Tannenbaum Insel Vulkan Blitz Schneeflocke Berg Fluss Wasserfall Wald Blatt Rose Tulpe Sonnenblume Palme Wüste Höhle Strand Muschel Kleeblatt Feuer Tornado Regen Eiszapfen Welle Kastanie Sternschnuppe Pfütze Komet',
  'Zuhause':'Haus Brille Stuhl Tisch Uhr Schlüssel Kerze Leiter Tasse Hut Geschenk Bett Sofa Lampe Fenster Tür Treppe Badewanne Dusche Toilette Spiegel Kühlschrank Backofen Topf Pfanne Gabel Löffel Teller Kissen Besen Eimer Zahnbürste Kamm Waschmaschine Vorhang Schrank Kamin Gießkanne Bügeleisen',
  'Berufe':'Arzt Bäcker Koch Pilot Polizist Feuerwehrmann Lehrer Gärtner Bauer Friseur Zahnarzt Tierarzt Astronaut Taucher Fischer Förster Postbote Kellner Sänger Clown Detektiv Schornsteinfeger Bauarbeiter Fotograf Mechaniker Schreiner Kapitän Busfahrer Imker Hausmeister Müllmann Schäfer Elektriker Dirigent',
  'Märchen und Fantasie':'Krone Burg Drache Herz Prinzessin Prinz König Hexe Zauberer Fee Einhorn Ritter Riese Zwerg Meerjungfrau Gespenst Monster Pirat Schatzkiste Zauberstab Kobold Zaubertrank Zauberlampe Ufo Schatzkarte Kristallkugel Kessel Troll Wichtel Thron Zepter Kutsche Turm Zauberhut Lebkuchenhaus',
  'Technik':'Ampel Brücke Leuchtturm Roboter Computer Handy Fernseher Kamera Glühbirne Batterie Kopfhörer Mikrofon Lautsprecher Radio Tastatur Satellit Windrad Steckdose Kompass Taschenlampe Fernbedienung Drucker Wecker Toaster Staubsauger Föhn Mixer Waage Lupe Fernrohr Magnet Zahnrad Schraube Hammer Säge Bohrmaschine Antenne'
};
const MAL_KAT_NAMEN=Object.keys(MAL_KAT);
Object.keys(MAL_KAT).forEach(k=>{MAL_KAT[k]=MAL_KAT[k].split(' ');});
const MAL_WOERTER=MAL_KAT_NAMEN.reduce((a,k)=>a.concat(MAL_KAT[k]),[]);   // alle zusammen (älterer Gastgeber ohne L.kat)
function malMische(a){a=a.slice();for(let i=a.length-1;i>0;i--){const k=Math.floor(Math.random()*(i+1)),t=a[i];a[i]=a[k];a[k]=t;}return a;}
// drei Vorschläge aus den gewählten Kategorien, ohne die Wörter in aus; reicht der Vorrat nicht, wird aus allen ergänzt
function malVorschlag(kat,aus,n){
  n=n||3;const gilt=(Array.isArray(kat)?kat:[]).filter(k=>MAL_KAT_NAMEN.includes(k));
  const pool=gilt.length?gilt.reduce((a,k)=>a.concat(MAL_KAT[k]),[]):MAL_WOERTER;
  const weg=new Set((aus||[]).map(malNorm)),frei=malMische(pool.filter(w=>!weg.has(malNorm(w))));
  if(frei.length>=n)return frei.slice(0,n);
  return frei.concat(malMische(pool.filter(w=>!frei.includes(w))).slice(0,n-frei.length));
}
function malNorm(t){return String(t||'').trim().toLowerCase().replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss').replace(/[^a-z]/g,'');}
function malAbstand(a,b){                              // Levenshtein (kurze Wörter)
  const d=Array.from({length:a.length+1},(_,i)=>[i]);for(let j=1;j<=b.length;j++)d[0][j]=j;
  for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++)
    d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));
  return d[a.length][b.length];
}
// Weibliche Form gilt beim Raten auch (Orchestrator 17.12.). Paare ausdrücklich, keine Endungsregel. Angezeigt wird das
// Wort aus dem Vorrat. Bewusst ohne Paar: König (Königin ist eine eigene Figur, wie Prinz und Prinzessin), Hexe, Fee,
// Ritter, Kobold, Troll, Wichtel, Gespenst, Monster.
const MAL_AUCH=('Arzt:Ärztin Bäcker:Bäckerin Koch:Köchin Pilot:Pilotin Polizist:Polizistin Feuerwehrmann:Feuerwehrfrau Lehrer:Lehrerin '
  +'Gärtner:Gärtnerin Bauer:Bäuerin Friseur:Friseurin/Friseuse Zahnarzt:Zahnärztin Tierarzt:Tierärztin Astronaut:Astronautin Taucher:Taucherin '
  +'Fischer:Fischerin Förster:Försterin Postbote:Postbotin Kellner:Kellnerin Sänger:Sängerin Clown:Clownin Detektiv:Detektivin '
  +'Schornsteinfeger:Schornsteinfegerin Bauarbeiter:Bauarbeiterin Fotograf:Fotografin Mechaniker:Mechanikerin Schreiner:Schreinerin '
  +'Kapitän:Kapitänin Busfahrer:Busfahrerin Imker:Imkerin Hausmeister:Hausmeisterin Müllmann:Müllfrau Schäfer:Schäferin '
  +'Elektriker:Elektrikerin Dirigent:Dirigentin Zauberer:Zauberin Riese:Riesin Zwerg:Zwergin Pirat:Piratin')
  .split(' ').reduce((o,p)=>{const [a,b]=p.split(':');o[a]=b.split('/');return o;},{});
const MAL_VORRAT_NORM=new Set(MAL_WOERTER.map(w=>malNorm(w)));
function malPruefe(wort,tipp){                         // → 'ja' | 'nah' | 'nein'
  const t=malNorm(tipp);if(!t)return 'nein';
  const formen=[wort].concat(MAL_AUCH[wort]||[]).map(malNorm);
  if(formen.includes(t))return 'ja';
  if(MAL_VORRAT_NORM.has(t))return 'nein';             // ein anderes Vorratswort (Birne für Biene) ist nie „ganz nah!“
  return formen.some(w=>w.length>=4&&malAbstand(w,t)===1)?'nah':'nein';
}
function malHinweis(wort,anteil){                      // „_ _ _ _“, ab der Hälfte mit erstem Buchstaben
  return [...wort].map((ch,i)=>i===0&&anteil>=0.5?ch.toUpperCase():'_').join(' ');
}
// fremde Trefferliste bereinigen: nur ein Feld, je Kind einmal, nur Rater der Runde
function malTreffer(x,rater){
  if(!Array.isArray(x))return [];const o=[];
  x.forEach(j=>{if(typeof j==='string'&&rater.includes(j)&&!o.includes(j))o.push(j);});return o;
}
function malPunkte(treffer,maler,ids){
  const p={};ids.forEach(j=>p[j]=0);
  treffer.forEach((j,k)=>{if(j in p&&j!==maler)p[j]+=k===0?3:k===1?2:1;});
  if(maler in p)p[maler]+=Math.min(3,treffer.filter(j=>j!==maler).length);
  return p;
}
function malDuenn(pts,min){                            // Punktliste [x,y,x,y,…] ausdünnen (Abstand ≥ min)
  if(pts.length<=4)return pts.slice();
  const o=[pts[0],pts[1]];
  for(let i=2;i<pts.length;i+=2){const dx=pts[i]-o[o.length-2],dy=pts[i+1]-o[o.length-1];
    if(dx*dx+dy*dy>=min*min||i===pts.length-2)o.push(pts[i],pts[i+1]);}
  return o;
}
const gMalen={
  buehne:'form',title:'🎨 Malen & Raten',
  L:null,gen:0,loop:0,eigen:null,_ph:'',_ende:false,_sig:'',farbe:0,dick:6,zug:null,_sende:0,
  leiter(){const g=isHost?this.L:players['0'];return (g&&g.id==='malen'&&g.gen===this.gen)?g:null;},
  teil(j){
    if(j===myJid)return this.eigen;
    const g=j==='0'?(players['0']&&players['0'].p0):players[j];
    return (g&&g.gen===this.gen)?g:null;
  },
  init(){
    this.gen=spielGen();this._ph='';this._ende=false;this._sig='';this.zug=null;this._katSig='';this._kopf='';this._vor=null;
    this.eigen={gen:this.gen,r:0,raten:[]};
    // Gewerk malen: erst Kategorien wählen (vorgewählt alle), die Reihe wird beim Los gemischt
    if(isHost){this.L={id:'malen',gen:this.gen,r:0,phase:'kat',t:now(),pkt:{},kat:MAL_KAT_NAMEN.slice(),reihe:[],gemalt:[],alt:[]};this.pub();}
    else this.pub();
    this.malfeld();
    $('mal-info').textContent='Gleich geht es los …';$('mal-wahl').innerHTML='';$('mal-feed').innerHTML='';$('mal-kopf').textContent='';
    $('mal-hinweis').textContent='';$('mal-werkzeug').style.display='none';$('mal-rate').style.display='none';
    $('mal-kat').innerHTML='';$('mal-kat').style.display='none';$('mal-cv').style.display='';
    clearInterval(this.loop);this.loop=setInterval(()=>this.takt(),200);
  },
  // GEHEIMNIS: wort, vor (die drei Vorschläge) und die interne Liste gesehen verlassen das Malergerät nie.
  // Erst in „zeigen“ (offen gesetzt) reisen das Wort (offen) und die Vorschläge (ov) mit.
  sendbar(){const {wort,gesehen,vor,...rest}=this.eigen||{};if(rest.offen&&vor)rest.ov=vor;return rest;},
  pub(){if(isHost)publishG({...this.L,p0:this.sendbar()});else publishG({id:'malen',...this.sendbar()});},
  takt(){if(isHost)this.leite();this.folge();this.malerPflicht();},
  // ── Host: Zeit, Reihenfolge, Punkte ──
  leite(){
    const L=this.L;if(!L)return;const t=now();
    if(L.phase==='kat'||L.phase==='ende')return;
    if(this.reiheAbgleich())this.pub();
    if(L.phase==='start'&&t-L.t>1500)return this.naechster();
    const m=this.teil(L.maler),da=this.dabei().includes(L.maler);   // im Menü zählt wie gegangen
    if(L.phase==='wahl'){
      // Maler ging in der Wortwahl: sofort weiter, er hat nicht gemalt (kommt er zurück, ist er wieder dran)
      if(!da){L.gemalt=(L.gemalt||[]).filter(j=>j!==L.maler);return this.naechster();}
      if((m&&m.r===L.r&&m.laenge)||t-L.t>MAL_WAHL+3000){L.phase='malen';L.t=t;L.tr=[];this.pub();}
      return;
    }
    if(L.phase==='malen'){
      const rater=this.dabei().filter(j=>j!==L.maler);
      if(da){const tr=malTreffer(m&&m.r===L.r?m.treffer:null,rater);   // bereinigt, Punkte erst in „zeigen“
        if(JSON.stringify(tr)!==JSON.stringify(L.tr||[])){L.tr=tr;this.pub();}}
      else{this.werten(L.tr||[]);L.phase='zeigen';L.t=t;this.pub();return;}   // Maler ging: gemeldete Treffer zählen
      const tr=L.tr||[];
      if(t-L.t>MAL_ZEIT||(rater.length&&rater.every(j=>tr.includes(j)))){L.rp=null;L.phase='zeigen';L.t=t;this.pub();}
      return;
    }
    if(L.phase==='zeigen'){
      let neu=this.altSammeln();
      if(!L.rp){const off=this.offenVon(L);
        if(off)neu=this.werten(this.nachrechnen(L,off))||true;
        else if(t-L.t>2*MAL_ZEIGEN||!da)neu=this.werten(L.tr||[])||true;}   // Wort kam nicht: Treffer des Malers (bereinigt)
      if(neu)this.pub();
      if(L.rp&&t-L.t>MAL_ZEIGEN)this.naechster();
    }
  },
  // wer wirklich im Spiel ist: das eigene Gerät oder ein Zustand id 'malen' mit der laufenden Partie (kein Gerät im Menü)
  dabei(){
    return orderIds().filter(j=>{if(j===myJid)return true;const g=players[j];return !!(g&&g.id==='malen'&&g.gen===this.gen);});
  },
  offenVon(L){
    const m=L.maler===myJid?this.eigen:this.teil(L.maler);
    return m&&m.r===L.r&&typeof m.offen==='string'&&m.offen?m.offen:null;
  },
  // Treffer aus den Tipps der Rater nachrechnen; Reihenfolge wie vom Malergerät gemeldet, nur bestätigte zählen
  nachrechnen(L,wort){
    const rater=orderIds().filter(j=>j!==L.maler),ok=rater.filter(j=>{const g=this.teil(j);
      return !!(g&&g.r===L.r&&Array.isArray(g.raten)&&g.raten.some(tp=>typeof tp==='string'&&malPruefe(wort,tp)==='ja'));});
    return (L.tr||[]).filter(j=>ok.includes(j)).concat(ok.filter(j=>!(L.tr||[]).includes(j)));
  },
  werten(tr){
    const L=this.L,p=malPunkte(tr,L.maler,orderIds());
    Object.keys(p).forEach(j=>L.pkt[j]=(L.pkt[j]||0)+p[j]);L.rp=p;return true;
  },
  // Jedes Kind malt einmal: Neue kommen hinten an, wer ging, ohne zu malen, fällt heraus (so stimmt „von y“ überall).
  // Wer gemalt hat, bleibt stehen, auch nach dem Gehen; kommt er zurück, malt er nicht noch einmal.
  reiheAbgleich(){
    const L=this.L,ids=this.dabei(),gm=L.gemalt||[],alt=Array.isArray(L.reihe)?L.reihe:[];
    const neu=alt.filter(j=>ids.includes(j)||gm.includes(j));
    ids.forEach(j=>{if(!neu.includes(j))neu.push(j);});
    if(neu.length===alt.length&&neu.every((j,i)=>j===alt[i]))return false;
    L.reihe=neu;return true;
  },
  // ab „zeigen“ öffentlich: das Wort und die drei Vorschläge des Malers → L.alt, damit keiner sie wieder vorgeschlagen bekommt
  altSammeln(){
    const L=this.L,m=L.maler===myJid?this.sendbar():(L.maler!=null?this.teil(L.maler):null);   // eigenes Gerät: so, wie es gesendet wird
    if(!m||m.r!==L.r||!m.offen)return false;
    L.alt=L.alt||[];let neu=false;
    [m.offen].concat(Array.isArray(m.ov)?m.ov:[]).slice(0,4).forEach(w=>{w=String(w).slice(0,24);if(!L.alt.includes(w)){L.alt.push(w);neu=true;}});
    return neu;
  },
  naechster(){
    const L=this.L,ids=this.dabei();
    // wer schon gemalt hat, steht in gemalt — Abgänge verschieben so niemanden (keine Position als Zeiger)
    L.gemalt=L.gemalt||[];this.altSammeln();this.reiheAbgleich();
    const kandidat=L.reihe.find(j=>ids.includes(j)&&!L.gemalt.includes(j));
    if(!kandidat){L.phase='ende';this.pub();return;}
    L.gemalt.push(kandidat);L.n=L.gemalt.length;   // n: wie viele bisher dran waren (r zählt auch übersprungene Wortwahlen)
    L.maler=kandidat;L.r++;L.phase='wahl';L.t=now();L.rp=null;L.tr=[];this.pub();
  },
  // ── Maler-Gerät: Wort wählen, Tipps prüfen, Hinweis senden ──
  malerPflicht(){
    const L=this.leiter();if(!L||L.maler!==myJid||!this.eigen||this.eigen.r!==L.r||!this.eigen.wort)return;
    const e=this.eigen;let neu=false;
    if(L.phase==='malen'){
      orderIds().forEach(j=>{if(j===myJid)return;const g=this.teil(j);if(!g||g.r!==L.r)return;
        (g.raten||[]).forEach((tp,k)=>{const key=j+'#'+k;if(e.gesehen.includes(key))return;
          e.gesehen.push(key);neu=true;
          const er=malPruefe(e.wort,tp);
          if(er==='ja'){if(!e.treffer.includes(j))e.treffer.push(j);e.feed.push({j,ok:1});}
          else e.feed.push({j,t:String(tp).slice(0,24),nah:er==='nah'?1:0});});});
      const anteil=(now()-L.t)/MAL_ZEIT,h=malHinweis(e.wort,anteil);
      if(h!==e.hinweis){e.hinweis=h;neu=true;}
      if(e.feed.length>30){e.feed=e.feed.slice(-30);}
    }
    if(L.phase==='zeigen'&&!e.offen){e.offen=e.wort;neu=true;}
    // Striche gedrosselt (≤ 2/s), Rückgängig/Leeren eingeschlossen
    if(neu||(this._dirty&&now()-this._sende>500)){this._sende=now();this._dirty=false;this.pub();}
  },
  waehle(w){
    const L=this.leiter();if(!L||L.maler!==myJid||L.phase!=='wahl')return;
    clearTimeout(this._wahlAuto);                      // keine alte Automatik (schnelles Rückspiel, Hinweis Antigravity)
    this.eigen={gen:this.gen,r:L.r,wort:w,laenge:w.length,hinweis:malHinweis(w,0),striche:[],treffer:[],feed:[],gesehen:[],offen:null,
      vor:(this._vor||[]).slice(0,3)};
    $('mal-wahl').innerHTML='';Klang.tipp();this.pub();
  },
  // ── Kategorien (Gastgeber tippt, alle sehen dieselbe Liste; Muster der Wortjagd, gWort.wahlZeichnen) ──
  wahlTipp(k){
    const L=this.L;if(!isHost||!L||L.phase!=='kat'||!MAL_KAT_NAMEN.includes(k))return;
    const neu=L.kat.includes(k)?L.kat.filter(x=>x!==k):[...L.kat,k];
    L.kat=MAL_KAT_NAMEN.filter(x=>neu.includes(x));this.pub();Klang.tipp();
    this.katZeichnen(L);
  },
  los(){
    const L=this.L;if(!isHost||!L||L.phase!=='kat'||!L.kat.length)return false;
    L.reihe=malMische(this.dabei());L.gemalt=[];L.alt=[];L.phase='start';L.t=now();this.pub();return true;
  },
  katZeichnen(L){
    const kat=Array.isArray(L.kat)?L.kat:[],sig=kat.join('|');
    if(sig===this._katSig)return;this._katSig=sig;
    $('mal-kopf').textContent='Kategorien';this._kopf='';
    $('mal-info').innerHTML=isHost?'Welche Kategorien malt ihr?':esc(nameOf('0'))+' wählt die Kategorien.';
    $('mal-kat').innerHTML=MAL_KAT_NAMEN.map(k=>'<button type="button" class="wjwahl'+(kat.includes(k)?' an':'')+'" data-k="'+esc(k)+'" aria-pressed="'+kat.includes(k)+'"'
      +(isHost?'':' disabled')+'>'+esc(k)+'</button>').join('');
    $('mal-kat').querySelectorAll('.wjwahl').forEach(b=>b.onclick=()=>this.wahlTipp(b.dataset.k));
    const ok=kat.length>0;
    $('mal-wahl').innerHTML='<div class="wjzeit">'+(!ok?'Wähle mindestens eine.':kat.length>1?'Die Wörter werden gemischt.':'Alle Wörter aus <b>'+esc(kat[0])+'</b>.')+'</div>'
      +(isHost?'<button class="btn btn-c" id="mal-los"'+(ok?'':' disabled')+'>Los ▶</button>':'');
    const b=$('mal-los');if(b)b.onclick=()=>this.los();
  },
  // ── Malen (Zeiger) ──
  malfeld(){
    const cv=$('mal-cv');if(cv._gebunden)return;cv._gebunden=true;
    const pos=e=>{const b=cv.getBoundingClientRect();return [Math.round((e.clientX-b.left)/b.width*MAL_W),Math.round((e.clientY-b.top)/b.height*MAL_H)];};
    cv.addEventListener('pointerdown',e=>{
      const L=this.leiter();if(!L||L.maler!==myJid||L.phase!=='malen'||!this.eigen.striche)return;
      if(this.punkte()>=MAL_MAXPKT){toast('Das Bild ist voll — „Leeren“ hilft.');return;}
      cv.setPointerCapture(e.pointerId);this.zug={f:this.farbe,d:this.dick,p:pos(e)};
      this.eigen.striche.push(this.zug);this._dirty=true;this.zeichne(this.eigen.striche);e.preventDefault();});
    cv.addEventListener('pointermove',e=>{if(!this.zug)return;const p=pos(e),z=this.zug.p;
      const dx=p[0]-z[z.length-2],dy=p[1]-z[z.length-1];if(dx*dx+dy*dy<9)return;
      z.push(p[0],p[1]);this._dirty=true;this.zeichne(this.eigen.striche);});
    const ende=()=>{if(!this.zug)return;this.zug.p=malDuenn(this.zug.p,4);this.zug=null;this._dirty=true;this._sende=0;this.malerPflicht();this.pub();};
    cv.addEventListener('pointerup',ende);cv.addEventListener('pointercancel',ende);
  },
  punkte(){return (this.eigen.striche||[]).reduce((s,z)=>s+z.p.length/2,0);},
  zeichne(striche){
    const x=buehneScharf($('mal-cv'),MAL_W,MAL_H);
    x.fillStyle='#0b101c';x.fillRect(0,0,MAL_W,MAL_H);
    x.lineCap='round';x.lineJoin='round';
    (Array.isArray(striche)?striche:[]).forEach(z=>{
      if(!z||!Array.isArray(z.p)||z.p.length<2||z.p.length>2*MAL_MAXPKT)return;   // fremder Strich ohne gültigen Aufbau: überspringen
      x.strokeStyle=MAL_FARBEN[z.f]||'#fff';x.lineWidth=z.d;x.beginPath();
      x.moveTo(z.p[0],z.p[1]);if(z.p.length===2)x.lineTo(z.p[0]+.1,z.p[1]);
      for(let i=2;i<z.p.length;i+=2)x.lineTo(z.p[i],z.p[i+1]);x.stroke();});
  },
  // ── alle ──
  folge(){
    const L=this.leiter();if(!L)return;
    const key=L.r+'/'+L.phase;
    if(key!==this._ph){this._ph=key;this.phaseNeu(L);}
    if(L.phase==='kat'){this.katZeichnen(L);return;}
    const x=L.n||L.r,kopf=L.r?'Runde '+x+' von '+Math.max(x,(L.reihe||[]).length):'';   // die Reihe wächst mit späten Beitritten
    if(kopf!==this._kopf){this._kopf=kopf;$('mal-kopf').textContent=kopf;}
    const m=this.teil(L.maler),ich=L.maler===myJid;
    // ruhiger Weg: das Wort des Malers kann später als 1,5 s nach „zeigen“ ankommen, dann hier nachtragen
    if(L.phase==='zeigen'&&!ich&&m&&m.r===L.r&&m.offen&&$('mal-hinweis').textContent!==m.offen){
      $('mal-hinweis').textContent=m.offen;const b=$('mal-wort');if(b)b.textContent=m.offen;}
    if(L.phase==='zeigen')this.zeigenZeile(L);
    if(L.phase==='malen'||L.phase==='zeigen'){
      if(!ich&&m&&m.r===L.r){const sig=JSON.stringify(m.striche||[]).length+'/'+(m.striche||[]).length;
        if(sig!==this._sig){this._sig=sig;this.zeichne(m.striche);}}
      this.feedZeichnen(L,m);
      if(L.phase==='malen'){
        const rest=Math.max(0,Math.ceil((L.t+MAL_ZEIT-now())/1000));
        $('mal-hinweis').textContent=ich?(this.eigen.wort||''):((m&&m.r===L.r&&m.hinweis)||'');
        const habs=!!(m&&Array.isArray(m.treffer)&&m.treffer.includes(myJid));
        $('mal-info').innerHTML=ich?'Male <b>'+esc(this.eigen.wort||'')+'</b> — ohne Buchstaben! Noch '+rest+' s.'
          :(habs?'✓ Du hast es! Noch '+rest+' s.':esc(nameOf(L.maler))+' malt. Was ist das? Noch '+rest+' s.');
        $('mal-rate').style.display=(!ich&&!habs)?'flex':'none';
      }
    }
  },
  phaseNeu(L){
    const ich=L.maler===myJid,kat=L.phase==='kat';
    $('mal-kat').style.display=kat?'':'none';$('mal-cv').style.display=kat?'none':'';   // quer: Kategorien stehen, wo sonst das Bild steht
    if(!kat&&this._katSig){this._katSig='';$('mal-kat').innerHTML='';$('mal-wahl').innerHTML='';$('mal-kopf').textContent='';$('mal-info').textContent='Gleich geht es los …';}
    if(L.phase==='wahl'){
      this.zeichne([]);this._sig='';$('mal-feed').innerHTML='';$('mal-hinweis').textContent='';
      this.eigen={gen:this.gen,r:L.r,raten:[]};this.pub();
      $('mal-werkzeug').style.display='none';$('mal-rate').style.display='none';
      if(ich){
        // gemischt aus den gewählten Kategorien (älterer Gastgeber ohne L.kat: alle), ohne schon Gezeigtes (L.alt)
        const w=malVorschlag(L.kat,L.alt);this._vor=w;
        $('mal-info').textContent='Du malst! Such dir ein Wort aus:';
        $('mal-wahl').innerHTML=w.map(x=>'<button class="btn btn-ghost" data-w="'+esc(x)+'">'+esc(x)+'</button>').join('');
        $('mal-wahl').querySelectorAll('button').forEach(b=>b.onclick=()=>this.waehle(b.dataset.w));
        this._wahlAuto=setTimeout(()=>{const L2=this.leiter();if(L2&&L2.r===L.r&&!this.eigen.wort)this.waehle(w[0]);},MAL_WAHL);
        Klang.countdown(true);
      }else{$('mal-wahl').innerHTML='';$('mal-info').textContent=nameOf(L.maler)+' sucht sich ein Wort aus …';}
    }
    if(L.phase==='malen'){
      $('mal-wahl').innerHTML='';
      $('mal-werkzeug').style.display=ich?'flex':'none';
      $('mal-cv').classList.toggle('malbar',ich);
      if(!ich){$('mal-in').value='';}
    }
    if(L.phase==='zeigen'){
      $('mal-werkzeug').style.display='none';$('mal-rate').style.display='none';$('mal-cv').classList.remove('malbar');
      const m=this.teil(L.maler),wort=ich?this.eigen.wort:(m&&m.offen);
      $('mal-hinweis').textContent=wort||'…';
      this._rpSig=null;this.zeigenZeile(L);   // die Punkte kommen, sobald der Gastgeber nachgerechnet hat (folge)
    }
    if(L.phase==='ende'&&!this._ende){
      this._ende=true;clearInterval(this.loop);this.loop=0;
      const st=orderIds().map(j=>({j,p:L.pkt[j]||0})).sort((a,b)=>b.p-a.p);
      setTimeout(()=>{if(game!==gMalen)return;   // v16.60 (S1): Gleichstand fair
        ergebnisRang(st,'Du hast die meisten Punkte!',n=>n+' hat die meisten Punkte!',
          st.map(x=>(x.j===myJid?'Du':nameOf(x.j))+': '+x.p).join(', '),L.gen);},700);
    }
  },
  zeigenZeile(L){
    const ich=L.maler===myJid,m=this.teil(L.maler),w=ich?this.eigen.wort:(m&&m.r===L.r&&m.offen);
    const rp=L.rp&&typeof L.rp==='object'?L.rp:null,sig=JSON.stringify([rp,w||'']);
    if(sig===this._rpSig)return;const vorher=this._rpSig;this._rpSig=sig;
    $('mal-info').innerHTML='Es war: <b id="mal-wort">'+esc(w||'…')+'</b>'+(rp?' — '+orderIds().filter(j=>rp[j]>0).map(j=>(j===myJid?'Du':esc(nameOf(j)))+' +'+(+rp[j])).join(', '):'');
    if(rp&&(vorher===null||!JSON.parse(vorher)[0])){if(rp[myJid]>0)Klang.punkt();else Klang.tipp();}
  },
  feedZeichnen(L,m){
    const f=(m&&m.r===L.r&&Array.isArray(m.feed)?m.feed:[]).filter(x=>x&&typeof x==='object'),sig=f.length+':'+(f.length?JSON.stringify(f[f.length-1]):'');
    if(sig===this._fsig)return;
    if(this._fsig&&f.length&&f[f.length-1].ok)Klang.richtig();
    this._fsig=sig;
    $('mal-feed').innerHTML=f.slice(-6).map(x=>'<div class="malz'+(x.ok?' ok':'')+'"><span class="cd" style="background:'+colorOf(x.j)+'"></span>'
      +(x.ok?esc(x.j===myJid?'Du hast':nameOf(x.j)+' hat')+' es! ✓':esc(x.j===myJid?'Du':nameOf(x.j))+': '+esc(x.t)+(x.nah?' <i>(ganz nah!)</i>':''))+'</div>').join('');
  },
  raten(){
    const L=this.leiter();if(!L||L.phase!=='malen'||L.maler===myJid)return;
    const v=$('mal-in').value.trim();if(!v)return;
    if(this.eigen.r!==L.r)this.eigen={gen:this.gen,r:L.r,raten:[]};
    if(this.eigen.raten.length>=40)return;
    this.eigen.raten=[...this.eigen.raten,v.slice(0,24)];$('mal-in').value='';this.pub();
  },
  werkzeug(e){
    const b=e.target.closest('button');if(!b)return;
    if(b.dataset.f!==undefined){this.farbe=+b.dataset.f;if(this.farbe===MAL_FARBEN.length-1)this.dick=22;}   // Radierer = Hintergrundfarbe, breit
    if(b.dataset.d)this.dick=+b.dataset.d;
    if(b.dataset.a==='zurueck'&&this.eigen.striche){this.eigen.striche.pop();this._dirty=true;this._sende=0;}
    if(b.dataset.a==='leeren'&&this.eigen.striche){this.eigen.striche=[];this._dirty=true;this._sende=0;}
    $('mal-werkzeug').querySelectorAll('[data-f]').forEach(x=>x.classList.toggle('an',+x.dataset.f===this.farbe));
    $('mal-werkzeug').querySelectorAll('[data-d]').forEach(x=>x.classList.toggle('an',+x.dataset.d===this.dick));
    if(this.eigen.striche){this.zeichne(this.eigen.striche);this.malerPflicht();}
  },
  onSnap(){},
  onLeave(){},
  destroy(){clearInterval(this.loop);this.loop=0;clearTimeout(this._wahlAuto);}
};
$('mal-werkzeug').addEventListener('click',e=>gMalen.werkzeug(e));
$('mal-ok').onclick=()=>gMalen.raten();
$('mal-in').addEventListener('keydown',e=>{if(e.key==='Enter')gMalen.raten();});

registerGame('malen',gMalen);
