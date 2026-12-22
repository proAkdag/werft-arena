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
   Nacht 22.12.2026 (Zeros Nachtauftrag):
   · Strich live: neue Punkte reisen als rt {m:'z'} (Blitz), Rückgängig und Leeren als {m:'u'}. Der ganze Zustand kommt weiter alle 500 ms und
     bleibt die Wahrheit (ruhiger Weg, ältere Fassung). eigen.v zählt mit: Ein Zustand, der älter ist als das Live-Bild, übermalt es nicht.
   · Papier hell. Farbe 0 ist Tinte (alte Geräte: hell auf dunkel), 6 das Papier (Radierer), ab 7 neue Farben (alte Geräte zeigen Weiß).
   · Hat das erste Kind es, bleiben höchstens MAL_SCHLUSS. Der Gastgeber schiebt dafür L.t, so zeigen auch alte Geräte die richtige Zeit.
   · „Fast!“ mit dem Tipp sieht nur, wer getippt hat. Der eigene Stand (Wort, Bild, Tipps) übersteht ein Neuladen (localStorage).
   · Geht der Maler in der Wortwahl: sofort weiter, er gilt nicht als „hat gemalt“. Geht er im Malen: Punkte aus L.tr. */
const MAL_W=400,MAL_H=300,MAL_ZEIT=80000,MAL_WAHL=12000,MAL_ZEIGEN=5000,MAL_MAXPKT=2400,MAL_SCHLUSS=40000,MAL_STUMM=8000,MAL_GALERIE=6000,MAL_SPAR=600;
const MAL_PAPIER='#f7f3e8',MAL_RADIERER=6;
const MAL_FARBEN=['#20283a','#e5383b','#ffc21a','#2a9d5c','#2f7de1','#8b5cf6',MAL_PAPIER,'#8a5a33','#ff8a3d','#f48fb1','#8d99ae','#8fd3ff'];   // Reihenfolge fest: der Index reist im Paket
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
// Rechtschreibung zählt nicht: doppelte Buchstaben, Dehnungs-h, ck, tz, ph, dt (Girafe, Farrad, Rakette). „ie“ und „i“ bleiben verschieden.
function malLaut(n){return n.replace(/ph/g,'f').replace(/ck/g,'k').replace(/tz/g,'z').replace(/dt/g,'t').replace(/([aeiou])h(?![aeiou])/g,'$1').replace(/(.)\1+/g,'$1');}
function malPruefe(wort,tipp){                         // → 'ja' | 'nah' | 'nein'
  const t=malNorm(String(tipp||'').trim().replace(/^(der|die|das|ein|eine|einen)\s+/i,''));if(!t)return 'nein';
  const formen=[wort].concat(MAL_AUCH[wort]||[]).map(malNorm);
  if(formen.includes(t))return 'ja';
  if(MAL_VORRAT_NORM.has(t))return 'nein';             // ein anderes Vorratswort (Birne für Biene) ist nie „ganz nah!“
  const l=malLaut(t);if(l.length>=3&&formen.some(w=>malLaut(w)===l))return 'ja';
  return formen.some(w=>w.length>=4&&malAbstand(w,t)<=(w.length>=8?2:1))?'nah':'nein';
}
function malHinweis(wort,anteil){                      // „_ _ _ _“, ab der Hälfte der erste, ab drei Vierteln ein Buchstabe in der Mitte (ab 5)
  const a=[...wort],m=a.length>=5?a.length>>1:-1;
  return a.map((ch,i)=>i===0&&anteil>=0.5?ch.toUpperCase():i===m&&anteil>=0.75?ch:'_').join(' ');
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
// Strich weich zeichnen: Bögen über die Mitten der Punkte. von>0 zeichnet nur die neuen Punkte ab von an (Punktnummer).
function malStrich(x,z,von){
  const p=z.p,n=p.length>>1;x.strokeStyle=MAL_FARBEN[z.f]||MAL_FARBEN[0];x.lineWidth=z.d;x.beginPath();
  if(n<2){x.moveTo(p[0],p[1]);x.lineTo(p[0]+.1,p[1]);x.stroke();return;}
  let k=Math.max(1,von||1);
  if(k===1)x.moveTo(p[0],p[1]);else x.moveTo((p[2*k-4]+p[2*k-2])/2,(p[2*k-3]+p[2*k-1])/2);
  for(;k<n;k++)x.quadraticCurveTo(p[2*k-2],p[2*k-1],(p[2*k-2]+p[2*k])/2,(p[2*k-1]+p[2*k+1])/2);
  x.lineTo(p[2*n-2],p[2*n-1]);x.stroke();
}
function malGut(z){return !!(z&&Array.isArray(z.p)&&z.p.length>=2&&z.p.length<=2*MAL_MAXPKT);}
const MAL_TASTEN=['QWERTZUIOPÜ','ASDFGHJKLÖÄ','YXCVBNMß'];
const gMalen={
  buehne:'form',title:'🎨 Malen & Raten',
  L:null,gen:0,loop:0,eigen:null,_ph:'',_ende:false,_sig:'',farbe:0,dick:6,zug:null,_sende:0,
  lv:null,gal:[],_nochmal:null,_ohne:0,_raf:0,
  // eigener Stand übersteht ein Neuladen des Geräts und das Schließen der App (ein Eintrag, nur für dieselbe Partie; am Ende gelöscht)
  merkKey(){return 'arena_malen_'+roomCode+'_'+myJid+'_'+this.gen;},
  merken(){try{localStorage.setItem('arena_malen',JSON.stringify({k:this.merkKey(),e:this.eigen}));}catch(e){}},
  holen(){try{const m=JSON.parse(localStorage.getItem('arena_malen')||'null');
    return m&&m.k===this.merkKey()&&m.e&&m.e.gen===this.gen&&Array.isArray(m.e.raten||m.e.striche)?m.e:null;}catch(e){return null;}},
  leiter(){const g=isHost?this.L:players['0'];return (g&&g.id==='malen'&&g.gen===this.gen)?g:null;},
  teil(j){
    if(j===myJid)return this.eigen;
    const g=j==='0'?(players['0']&&players['0'].p0):players[j];
    return (g&&g.gen===this.gen)?g:null;
  },
  init(){
    this.gen=spielGen();this._ph='';this._ende=false;this._sig='';this.zug=null;this._katSig='';this._kopf='';this._vor=null;
    this.eigen=(!isHost&&this.holen())||{gen:this.gen,r:0,raten:[]};
    this.lv=null;this.gal=[];this._nochmal={};this._tipps={};this._ohne=0;this._bis=0;this._echoN=0;this._warn=0;this._weg=null;this._fsig='';this._stSig='';clearTimeout(this._ovT);clearTimeout(this._wahlAuto);
    // Gewerk malen: erst Kategorien wählen (vorgewählt alle), die Reihe wird beim Los gemischt
    if(isHost){this.L={id:'malen',gen:this.gen,r:0,phase:'kat',t:now(),pkt:{},kat:MAL_KAT_NAMEN.slice(),reihe:[],gemalt:[],alt:[]};this.pub();}
    else this.pub();
    this.malfeld();
    $('mal-info').textContent='Gleich geht es los …';$('mal-wahl').innerHTML='';$('mal-feed').innerHTML='';$('mal-kopf').textContent='';
    $('mal-hinweis').textContent='';$('mal-werkzeug').style.display='none';$('mal-rate').style.display='none';
    $('mal-kat').innerHTML='';$('mal-kat').style.display='none';$('mal-cv').style.display='';
    $('mal-stand').innerHTML='';$('mal-gal').innerHTML='';$('mal-gal').style.display='none';$('mal-zeit').style.display='none';this.art('');this.tastenBauen();
    clearInterval(this.loop);this.loop=setInterval(()=>this.takt(),200);
  },
  // GEHEIMNIS: wort, vor (die drei Vorschläge) und die interne Liste gesehen verlassen das Malergerät nie.
  // Erst in „zeigen“ (offen gesetzt) reisen das Wort (offen) und die Vorschläge (ov) mit.
  sendbar(){const {wort,gesehen,vor,...rest}=this.eigen||{};if(rest.offen&&vor)rest.ov=vor;return rest;},
  pub(){this.merken();if(isHost)publishG({...this.L,p0:this.sendbar()});else publishG({id:'malen',...this.sendbar()});},
  takt(){if(isHost)this.leite();this.folge();this.malerPflicht();},
  // ── Host: Zeit, Reihenfolge, Punkte ──
  leite(){
    const L=this.L;if(!L)return;const t=now();
    if(L.phase==='kat'||L.phase==='ende')return;
    if(this.reiheAbgleich())this.pub();
    if(L.phase==='start'&&t-L.t>1500)return this.naechster();
    const m=this.teil(L.maler),da=this.dabei().includes(L.maler),hier=!!(m&&m.r===L.r&&m.laenge);   // im Menü zählt wie gegangen
    if(L.phase==='wahl'){
      // Maler ging in der Wortwahl: sofort weiter, er hat nicht gemalt (kommt er zurück, ist er wieder dran)
      if(!da){L.gemalt=(L.gemalt||[]).filter(j=>j!==L.maler);return this.naechster();}
      if((m&&m.r===L.r&&m.laenge)||t-L.t>MAL_WAHL+3000){L.phase='malen';L.t=t;L.tr=[];this.pub();}
      return;
    }
    if(L.phase==='malen'||L.phase==='zeigen')this.tippsMerken(L);
    if(L.phase==='malen'){
      const rater=this.dabei().filter(j=>j!==L.maler);
      if(da&&hier){const tr=malTreffer(m.treffer,rater);   // bereinigt, Punkte erst in „zeigen“
        if(JSON.stringify(tr)!==JSON.stringify(L.tr||[])){L.tr=tr;
          if(tr.length&&t-L.t<MAL_ZEIT-MAL_SCHLUSS)L.t=t-(MAL_ZEIT-MAL_SCHLUSS);   // das erste Kind hat es: Schlussphase
          this.pub();}
        this._ohne=0;}
      else if(da){                                     // kein Wort da (schläft, lädt neu): kurz warten, dann der Nächste statt 80 s leeres Bild
        if(!this._ohne)this._ohne=t;
        if(t-this._ohne>MAL_STUMM&&t-L.t<=MAL_ZEIT&&!(L.tr||[]).length){this._ohne=0;
          if(!this._nochmal[L.maler]){this._nochmal[L.maler]=1;L.gemalt=L.gemalt.filter(j=>j!==L.maler);L.reihe=L.reihe.filter(j=>j!==L.maler).concat(L.maler);}   // einmal ans Ende der Reihe
          return this.naechster();}
      }else{this.werten(L.tr||[]);L.phase='zeigen';L.t=t;this.pub();return;}   // Maler ging: gemeldete Treffer zählen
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
  // gesehene Tipps der Runde: ein Gerät mit v16.98 verliert seine beim Neuladen, der Treffer soll trotzdem zählen
  tippsMerken(L){
    if(this._tipps.r!==L.r)this._tipps={r:L.r};
    orderIds().forEach(j=>{const g=this.teil(j);if(j===L.maler||!g||g.r!==L.r||!Array.isArray(g.raten))return;const a=this._tipps[j]=this._tipps[j]||[];
      g.raten.forEach(tp=>{if(typeof tp==='string'&&a.length<80&&!a.includes(tp))a.push(tp);});});
  },
  // Treffer aus den Tipps der Rater nachrechnen; Reihenfolge wie vom Malergerät gemeldet, nur bestätigte zählen
  nachrechnen(L,wort){
    const rater=orderIds().filter(j=>j!==L.maler),ok=rater.filter(j=>this._tipps.r===L.r&&(this._tipps[j]||[]).some(tp=>malPruefe(wort,tp)==='ja'));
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
    this._ohne=0;L.maler=kandidat;L.r++;L.phase='wahl';L.t=now();L.rp=null;L.tr=[];this.pub();
  },
  // ── Maler-Gerät: Wort wählen, Tipps prüfen, Hinweis senden ──
  malerPflicht(){
    const L=this.leiter();if(!L||L.maler!==myJid||!this.eigen||this.eigen.r!==L.r||!this.eigen.wort)return;
    const e=this.eigen;let neu=false;
    if(L.phase==='malen'){
      orderIds().forEach(j=>{if(j===myJid)return;const g=this.teil(j);if(!g||g.r!==L.r)return;
        (g.raten||[]).forEach((tp,k)=>{const key=j+'#'+k+'#'+tp;if(e.gesehen.includes(key))return;
          e.gesehen.push(key);neu=true;
          const er=malPruefe(e.wort,tp);
          if(er==='ja'){if(e.treffer.includes(j))return;e.treffer.push(j);e.feed.push({j,ok:1,k});}
          else e.feed.push(er==='nah'?{j,t:'fast!',nah:1,k}:{j,t:String(tp).slice(0,24),nah:0,k});});});   // der knappe Tipp verriete den anderen das Wort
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
    this.eigen={gen:this.gen,r:L.r,wort:w,laenge:w.length,hinweis:malHinweis(w,0),striche:[],v:0,raten:[],treffer:[],feed:[],gesehen:[],offen:null,
      vor:(this._vor||[]).slice(0,3)};
    this._weg=null;$('mal-wahl').innerHTML='';$('mal-info').textContent='Gleich geht es los …';Klang.tipp();this.pub();
  },
  // ── Kategorien (Gastgeber tippt, alle sehen dieselbe Liste; Muster der Wortjagd, gWort.wahlZeichnen) ──
  wahlTipp(k){
    const L=this.L;if(!isHost||!L||L.phase!=='kat'||!MAL_KAT_NAMEN.includes(k))return;
    const neu=L.kat.includes(k)?L.kat.filter(x=>x!==k):[...L.kat,k];
    L.kat=MAL_KAT_NAMEN.filter(x=>neu.includes(x));this.pub();Klang.tipp();
    this.katZeichnen(L);
  },
  // „nur Tiere“ kostete sonst neun Tipps: alle an oder alle aus mit einem Knopf
  wahlAlle(){
    const L=this.L;if(!isHost||!L||L.phase!=='kat')return;
    L.kat=L.kat.length===MAL_KAT_NAMEN.length?[]:MAL_KAT_NAMEN.slice();this.pub();Klang.tipp();this.katZeichnen(L);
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
      +(isHost?'<div class="malknopf"><button class="btn btn-c" id="mal-los"'+(ok?'':' disabled')+'>Los ▶</button><button class="btn btn-ghost" id="mal-alle">'+(kat.length===MAL_KAT_NAMEN.length?'Keine':'Alle')+'</button></div>':'');
    const al=$('mal-alle');if(al)al.onclick=()=>this.wahlAlle();
    const b=$('mal-los');if(b)b.onclick=()=>this.los();
  },
  // ── Malen (Zeiger) ──
  malfeld(){
    const cv=$('mal-cv');if(cv._gebunden)return;cv._gebunden=true;
    const pos=e=>{const b=cv.getBoundingClientRect(),g=(v,m)=>Math.max(0,Math.min(m,Math.round(v*2)/2));   // halbe Einheiten, sonst zittert der Strich
      return [g((e.clientX-b.left)/b.width*MAL_W,MAL_W),g((e.clientY-b.top)/b.height*MAL_H,MAL_H)];};
    cv.addEventListener('pointerdown',e=>{
      const L=this.leiter();if(!L||L.maler!==myJid||L.phase!=='malen'||!this.eigen.striche||this.zug)return;   // zweiter Finger oder Handballen: der erste malt weiter
      if(this.punkte()>=MAL_MAXPKT){toast('Das Bild ist voll. „Leeren“ oder „Rückgängig“ hilft.');return;}
      try{cv.setPointerCapture(e.pointerId);}catch(x){}
      this._weg=null;const r=this.farbe===MAL_RADIERER;this.zug={f:this.farbe,d:r?Math.max(22,this.dick*1.6):this.dick,p:pos(e)};this._finger=e.pointerId;
      this.eigen.striche.push(this.zug);this._dirty=true;this._lo=0;this.stueck(this.zug,0);this.liveSenden();e.preventDefault();});
    cv.addEventListener('pointermove',e=>{if(!this.zug||e.pointerId!==this._finger)return;
      const z=this.zug.p,n=z.length>>1,L=typeof e.getCoalescedEvents==='function'?e.getCoalescedEvents():[];
      (L.length?L:[e]).forEach(q=>{const p=pos(q),dx=p[0]-z[z.length-2],dy=p[1]-z[z.length-1];if(dx*dx+dy*dy<4||z.length>=2*MAL_MAXPKT)return;z.push(p[0],p[1]);});
      if(z.length>>1===n)return;
      this._dirty=true;this.stueck(this.zug,n);if(now()-(this._lt||0)>=50)this.liveSenden();});
    const ende=e=>{if(!this.zug||(e&&e.pointerId!==this._finger))return;this.liveSenden();const z=this.zug;this.zug=null;z.p=malDuenn(z.p,3);this._dirty=true;this._sende=0;
      this.eigen.v++;
      if(this.punkte()<MAL_SPAR)this.zeichne(this.eigen.striche);this.malerPflicht();};   // volles Papier: das ganze Bild kostet am iPad zu viel, der Strich steht schon
    cv.addEventListener('pointerup',ende);cv.addEventListener('pointercancel',ende);
  },
  // neue Punkte des laufenden Strichs sofort an alle (Blitz); wer sie nicht bekommt, hat spätestens nach 500 ms den ganzen Zustand
  liveSenden(){
    const e=this.eigen,z=this.zug;if(!z||z.p.length<=(this._lo||0))return;this._lt=now();e.v++;
    if(typeof rtSend==='function')rtSend({m:'z',g:this.gen,r:e.r,v:e.v,i:e.striche.length-1,f:z.f,d:z.d,o:this._lo||0,p:z.p.slice(this._lo||0)});
    this._lo=z.p.length;
  },
  onRt(j,d){
    const L=this.leiter();if(!L||!d||j!==L.maler||j===myJid||d.g!==this.gen||d.r!==L.r||L.phase!=='malen'||!(d.v>0))return;
    if(!this.lv||this.lv.r!==d.r)this.lv={r:d.r,v:0,s:[],luecke:false};
    const lv=this.lv,s=lv.s;if(d.v<=lv.v)return;lv.v=d.v;
    if(d.m==='u'){if(d.n>=0&&d.n<=s.length){s.length=d.n;this.zeichne(s);}else lv.luecke=true;return;}
    if(d.m!=='z'||!Array.isArray(d.p)||d.p.length%2||d.p.length>400||!d.p.every(v=>typeof v==='number'&&isFinite(v)))return;
    if(d.i===s.length&&d.o===0&&d.p.length)s.push({f:d.f|0,d:Math.max(1,Math.min(60,+d.d||6)),p:[]});
    const z=s[d.i];
    if(!z||d.i!==s.length-1||!(d.o<=z.p.length)||d.o+d.p.length>2*MAL_MAXPKT){lv.luecke=true;return;}   // etwas fehlt: der nächste Zustand heilt es
    z.p.length=d.o;z.p=z.p.concat(d.p);this.stueck(z,d.o>>1);
  },
  punkte(){return (this.eigen.striche||[]).reduce((s,z)=>s+z.p.length/2,0);},
  zeichne(striche){
    this.bildAuf($('mal-cv'),striche);
  },
  bildAuf(cv,striche){
    const x=buehneScharf(cv,MAL_W,MAL_H);if(cv.id==='mal-cv')this._cw=cv.clientWidth;
    x.fillStyle=MAL_PAPIER;x.fillRect(0,0,MAL_W,MAL_H);x.lineCap='round';x.lineJoin='round';
    (Array.isArray(striche)?striche:[]).forEach(z=>{
if(malGut(z))malStrich(x,z,0);});   // fremder Strich ohne gültigen Aufbau: überspringen
  },
  // nur das neue Stück eines Strichs; hat sich die Größe geändert (gedreht), das ganze Bild
  stueck(z,von){
    const cv=$('mal-cv');if(cv.clientWidth!==this._cw)return this.zeichne(this.eigen.striche||(this.lv&&this.lv.s));
    const x=buehneScharf(cv,MAL_W,MAL_H);x.lineCap='round';x.lineJoin='round';malStrich(x,z,von);
  },
  // ── eigene Tastatur (Tablet): die des Geräts verdeckt die halbe Zeichnung ──
  eigeneTasten(){try{return window.innerWidth>=640&&(navigator.maxTouchPoints>0||matchMedia('(any-pointer:coarse)').matches);}catch(e){return false;}},
  tastenBauen(){
    const t=$('mal-tast');if(t._da)return;t._da=true;
    t.innerHTML=MAL_TASTEN.map((z,i)=>'<div>'+[...z].map(c=>'<button type="button" data-c="'+c+'">'+c+'</button>').join('')
      +(i===2?'<button type="button" class="weit" data-a="weg" aria-label="Buchstabe löschen">⌫</button><button type="button" class="weit ok" data-a="ok">Raten</button>':'')+'</div>').join('');
    t.addEventListener('pointerdown',e=>{const b=e.target.closest&&e.target.closest('button');if(!b)return;e.preventDefault();
      const f=$('mal-in');if(b.dataset.a==='ok')return this.raten();
      if(b.dataset.a==='weg')f.value=f.value.slice(0,-1);else if(f.value.length<24)f.value+=f.value?b.dataset.c.toLowerCase():b.dataset.c;
      b.classList.add('an');setTimeout(()=>b.classList.remove('an'),110);});
  },
  // Rolle und Phase für die Anordnung (g_malen.css)
  art(a){const g=$('g-malen');if(g.dataset)g.dataset.art=a;},
  // ── alle ──
  folge(){
    const L=this.leiter();if(!L)return;
    const key=L.r+'/'+L.phase;
    if(key!==this._ph){this._ph=key;this.phaseNeu(L);}
    if(L.phase==='kat'){this.katZeichnen(L);return;}
    if(L.phase==='ende')return;
    const x=L.n||L.r,kopf=L.r?'Runde '+x+' von '+Math.max(x,(L.reihe||[]).length):'';   // die Reihe wächst mit späten Beitritten
    if(kopf!==this._kopf){this._kopf=kopf;$('mal-kopf').textContent=kopf;}
    const m=this.teil(L.maler),ich=L.maler===myJid;
    // ruhiger Weg: das Wort des Malers kann später als 1,5 s nach „zeigen“ ankommen, dann hier nachtragen
    if(L.phase==='zeigen'&&!ich&&m&&m.r===L.r&&m.offen&&$('mal-hinweis').textContent!==m.offen){
      $('mal-hinweis').textContent=m.offen;const b=$('mal-wort');if(b)b.textContent=m.offen;}
    if(L.phase==='zeigen'){this.zeigenZeile(L);this.galerieMerken(L,m,ich);}
    if(L.phase==='wahl')this.zeitZeigen(L.t+MAL_WAHL-now(),MAL_WAHL);
    this.standZeichnen(L,m);
    if(L.phase==='malen'||L.phase==='zeigen'){
      if(!ich&&m&&m.r===L.r){const lv=this.lv&&this.lv.r===L.r?this.lv:null,alt=typeof m.v!=='number';
        if(alt||!lv||lv.luecke||m.v>=lv.v){const sig=alt?JSON.stringify(m.striche||[]):m.v+'/'+(m.striche||[]).length;
          if(sig!==this._sig){this._sig=sig;const s=(Array.isArray(m.striche)?m.striche:[]).filter(malGut).map(z=>({f:z.f,d:z.d,p:z.p.slice()}));
            if(!alt)this.lv={r:L.r,v:Math.max(m.v,lv&&!lv.luecke?lv.v:0),s,luecke:false};
            const steht=!alt&&lv&&!lv.luecke&&lv.s.length===s.length&&s.reduce((a,z)=>a+z.p.length/2,0)>=MAL_SPAR;   // live schon gezeichnet
            if(!steht)this.zeichne(s);}}}
      this.feedZeichnen(L,m);
      if(L.phase==='malen'){
        const habs=!!(m&&Array.isArray(m.treffer)&&m.treffer.includes(myJid)),kann=!ich&&!habs;
        const hw=ich?(this.eigen.wort||''):((m&&m.r===L.r&&m.hinweis)||''),h=$('mal-hinweis');
        if(h.textContent!==hw){h.textContent=hw;h.style.setProperty('--n',ich?hw.length*1.7:hw.length);}   // lange Wörter kleiner, eine Zeile
        this.zeitZeigen(L.t+MAL_ZEIT-now(),MAL_ZEIT);
        const tr=(L.tr||[]).length,echo=now()<this._bis;
        $('mal-info').innerHTML=ich?(this.eigen.wort?'Male es, ohne Buchstaben!':'Einen Moment …')
          :habs?'✓ Du hast es!':echo?'<b class="malnah">Fast! Ganz nah dran.</b>':tr?esc(nameOf(L.tr[0]))+' hat es. Schnell!':esc(nameOf(L.maler))+' malt. Was ist das?';
        $('mal-rate').style.display=kann?'flex':'none';this.art(ich?'maler':kann?'rater':'fertig');
      }
    }
  },
  zeitZeigen(ms,ganz){
    const s=Math.max(0,Math.ceil(ms/1000)),b=$('mal-zeit');b.style.display='';$('mal-zeit-i').style.transform='scaleX('+Math.max(0,Math.min(1,ms/ganz)).toFixed(3)+')';
    $('mal-zeit-t').textContent=s+' s';b.classList.toggle('knapp',s<=10);
    if(ganz===MAL_ZEIT&&s<=5&&s>0&&s!==this._warn){this._warn=s;Klang.countdown(false);}
  },
  standZeichnen(L,m){
    const rp=L.phase==='zeigen'&&L.rp&&typeof L.rp==='object'?L.rp:null,tr=L.phase==='malen'?malTreffer(m&&m.r===L.r?m.treffer:null,orderIds()):[];
    const z=orderIds().map(j=>({j,n:j===myJid?'Du':nameOf(j),p:+((L.pkt||{})[j]||0),z:rp?'':j===L.maler?'✎':tr.includes(j)?'✓':'',d:rp&&rp[j]>0?+rp[j]:0}));
    const sig=JSON.stringify(z);if(sig===this._stSig)return;this._stSig=sig;
    if($('mal-stand').dataset)$('mal-stand').dataset.n=z.length;
    $('mal-stand').innerHTML=z.map(x=>'<div class="mals'+(x.z==='✓'?' hat':'')+(x.j===L.maler?' dran':'')+'"><span class="cd" style="background:'+colorOf(x.j)+'"></span><span class="n">'+esc(x.n)+'</span>'
      +(x.z?'<i>'+x.z+'</i>':'')+(x.d?'<em>+'+x.d+'</em>':'')+'<b>'+x.p+'</b></div>').join('');
  },
  // jedes Gerät hebt die fertigen Bilder auf und zeigt sie am Ende
  galerieMerken(L,m,ich){
    const w=ich?this.eigen.wort:(m&&m.r===L.r&&m.offen);if(typeof w!=='string'||!w||this.gal.some(x=>x.r===L.r))return;
    const s=ich?this.eigen.striche:m.striche;this.gal.push({r:L.r,j:L.maler,w,n:nameOf(L.maler),s:(Array.isArray(s)?s:[]).filter(malGut)});
  },
  galerieZeigen(){
    const G=this.gal.filter(x=>x.s.length).slice(-8);if(!G.length)return false;
    const g=$('mal-gal');g.dataset.n=G.length;g.innerHTML=G.map(x=>'<figure><canvas width="400" height="300"></canvas><figcaption><b>'+esc(x.w)+'</b> von '+esc(x.j===myJid?'dir':x.n)+'</figcaption></figure>').join('');
    g.style.display='';this.art('galerie');g.querySelectorAll('canvas').forEach((c,i)=>this.bildAuf(c,G[i].s));return true;
  },
  phaseNeu(L){
    this.zug=null;$('mal-cv').classList.remove('malbar');
    const ich=L.maler===myJid,kat=L.phase==='kat';$('g-malen').classList.toggle('tast',!ich&&this.eigeneTasten());
    $('mal-kat').style.display=kat?'':'none';$('mal-cv').style.display=kat?'none':'';   // quer: Kategorien stehen, wo sonst das Bild steht
    if(!kat&&this._katSig){this._katSig='';$('mal-kat').innerHTML='';$('mal-wahl').innerHTML='';$('mal-kopf').textContent='';$('mal-info').textContent='Gleich geht es los …';}
    if(L.phase==='wahl'){
      this.zeichne([]);this._sig='';this.lv=null;this._fsig='';this._echoN=0;this._bis=0;this._warn=0;$('mal-feed').innerHTML='';$('mal-hinweis').textContent='';
      if(this.eigen.r!==L.r||!this.eigen.wort)this.eigen={gen:this.gen,r:L.r,raten:[]};
      this.pub();this.art(ich?'waehlt':'wartet');
      $('mal-werkzeug').style.display='none';$('mal-rate').style.display='none';
      if(ich){
        // gemischt aus den gewählten Kategorien (älterer Gastgeber ohne L.kat: alle), ohne schon Gezeigtes (L.alt)
        const w=malVorschlag(L.kat,L.alt);this._vor=w;
        $('mal-info').textContent='Du malst!';
        $('mal-wahl').innerHTML='<div class="malruf">Du malst! Such dir ein Wort aus.</div>'+w.map(x=>'<button class="btn btn-ghost" data-w="'+esc(x)+'">'+esc(x)+'</button>').join('');
        $('mal-wahl').querySelectorAll('button').forEach(b=>b.onclick=()=>this.waehle(b.dataset.w));
        this._wahlAuto=setTimeout(()=>{const L2=this.leiter();if(L2&&L2.r===L.r&&!this.eigen.wort)this.waehle(w[0]);},MAL_WAHL);
        Klang.countdown(true);
      }else{$('mal-wahl').innerHTML='<div class="malruf"><b>'+esc(nameOf(L.maler))+'</b> malt gleich.</div>';$('mal-info').textContent=nameOf(L.maler)+' sucht sich ein Wort aus …';}
    }
    if(L.phase==='malen'){
      $('mal-wahl').innerHTML='';
      $('mal-werkzeug').style.display=ich?'flex':'none';
      $('mal-cv').classList.toggle('malbar',ich);this.art(ich?'maler':'rater');
      if(ich){this.dick=[3,6,12,26].includes(this.dick)?this.dick:6;if(this.farbe===MAL_RADIERER)this.farbe=0;this.knoepfe();if(this.eigen.striche)this.zeichne(this.eigen.striche);Klang.countdown(true);}
      else{const f=$('mal-in'),t=this.eigeneTasten();f.value='';f.inputMode=t?'none':'text';
        $('mal-rate').style.display='flex';if(!t&&window.innerWidth>=640&&f.focus)f.focus({preventScroll:true});}
    }
    if(L.phase==='zeigen'){
      $('mal-werkzeug').style.display='none';$('mal-rate').style.display='none';$('mal-cv').classList.remove('malbar');
      const m=this.teil(L.maler),wort=ich?this.eigen.wort:(m&&m.offen);
      $('mal-hinweis').textContent=wort||'…';
      this.art('zeigen');$('mal-zeit').style.display='none';
      $('mal-wahl').innerHTML='<div class="malruf">Es war: <b id="mal-wort">'+esc(wort||'…')+'</b></div>';
      this._rpSig=null;this.zeigenZeile(L);   // die Punkte kommen, sobald der Gastgeber nachgerechnet hat (folge)
    }
    if(L.phase==='ende'&&!this._ende){
      this._ende=true;clearInterval(this.loop);this.loop=0;try{localStorage.removeItem('arena_malen');}catch(e){}
      const st=orderIds().map(j=>({j,p:L.pkt[j]||0})).sort((a,b)=>b.p-a.p);
      $('mal-wahl').innerHTML='';$('mal-hinweis').textContent='';$('mal-zeit').style.display='none';
      const gal=this.galerieZeigen();if(gal){$('mal-kopf').textContent='Eure Bilder';this._kopf='';$('mal-info').textContent='';}
      this._ovT=setTimeout(()=>{if(game!==gMalen)return;   // v16.60 (S1): Gleichstand fair
        ergebnisRang(st,'Du hast die meisten Punkte!',n=>n+' hat die meisten Punkte!',
          st.map(x=>(x.j===myJid?'Du':nameOf(x.j))+': '+x.p).join(', '),L.gen);},gal?MAL_GALERIE:700);
    }
  },
  zeigenZeile(L){
    const ich=L.maler===myJid,m=this.teil(L.maler),w=ich?this.eigen.wort:(m&&m.r===L.r&&m.offen);
    const rp=L.rp&&typeof L.rp==='object'?L.rp:null,sig=JSON.stringify([rp,w||'']);
    if(sig===this._rpSig)return;const vorher=this._rpSig;this._rpSig=sig;
    const b=$('mal-wort');if(b)b.textContent=w||'…';
    const hat=rp?malTreffer(L.tr,orderIds()).concat(orderIds().filter(j=>rp[j]>0&&j!==L.maler&&!(L.tr||[]).includes(j))).filter(j=>rp[j]>0):[],rater=orderIds().length-1;
    const nx=(Array.isArray(L.reihe)?L.reihe:[]).find(j=>!(L.gemalt||[]).includes(j)&&orderIds().includes(j));
    $('mal-info').innerHTML=(!rp?'':!hat.length?'Das war schwer. Niemand hatte es.':(hat[0]===myJid?'Du warst':esc(nameOf(hat[0]))+' war')+' am schnellsten.'+(rater>1&&hat.length>=rater?' Alle haben es!':''))
      +(rp&&nx?'<br>'+(nx===myJid?'<b>Gleich malst du!</b>':'Gleich malt '+esc(nameOf(nx))+'.'):'');
    if(rp&&(vorher===null||!JSON.parse(vorher)[0])){if(rp[myJid]>0)Klang.punkt();else Klang.tipp();}
  },
  feedZeichnen(L,m){
    const roh=(m&&m.r===L.r&&Array.isArray(m.feed)?m.feed:[]).filter(x=>x&&typeof x==='object'),mein=this.eigen.r===L.r&&L.maler!==myJid?this.eigen.raten||[]:[];
    // der eigene Tipp steht sofort da; das Urteil des Malergeräts kommt nach
    const k0=roh.reduce((a,x)=>x.j===myJid?Math.max(a,typeof x.k==='number'?x.k+1:a+1):a,0),hab=roh.some(x=>x.j===myJid&&x.ok);
    const f=roh.map(x=>x.j===myJid&&x.nah&&typeof mein[x.k]==='string'?{...x,t:mein[x.k]}:x).concat(hab||L.phase!=='malen'?[]:mein.slice(k0).map(t=>({j:myJid,t,offen:1})));
    const letzt=roh[roh.length-1],sig=roh.length+':'+(letzt?JSON.stringify(letzt):'')+'/'+f.length+'/'+k0;
    if(sig===this._fsig)return;
    const neuOk=roh.filter(x=>x.ok).length,eig=roh.filter(x=>x.j===myJid);
    if(this._fsig&&neuOk>(this._okN||0)){if(hab&&!this._hab)Klang.punkt();else Klang.richtig();}
    if(eig.length>this._echoN&&this._fsig){const x=eig[eig.length-1];if(x.nah){this._bis=now()+2500;Klang.treffer();}else if(!x.ok)Klang.daneben();
      if(!x.ok){const r=$('mal-rate');r.classList.remove('wackelt');void r.offsetWidth;r.classList.add('wackelt');}}
    this._okN=neuOk;this._hab=hab;this._echoN=eig.length;this._fsig=sig;
    $('mal-feed').innerHTML=f.slice(-5).map(x=>'<div class="malz'+(x.ok?' ok':'')+(x.offen?' offen':'')+'"><span class="cd" style="background:'+colorOf(x.j)+'"></span>'
      +(x.ok?esc(x.j===myJid?'Du hast':nameOf(x.j)+' hat')+' es! ✓':esc(x.j===myJid?'Du':nameOf(x.j))+': '+esc(x.t)+(x.nah&&x.t!=='fast!'?' <i>(ganz nah!)</i>':''))+'</div>').join('');
  },
  raten(){
    const L=this.leiter();if(!L||L.phase!=='malen'||L.maler===myJid)return;
    const v=$('mal-in').value.trim();if(!v)return;
    if(this.eigen.r!==L.r)this.eigen={gen:this.gen,r:L.r,raten:[]};
    if(this.eigen.raten.length>=40)return;
    this.eigen.raten=[...this.eigen.raten,v.slice(0,24)];$('mal-in').value='';Klang.tipp();this.pub();
    this.feedZeichnen(L,this.teil(L.maler));
  },
  knoepfe(){
    $('mal-werkzeug').querySelectorAll('[data-f]').forEach(x=>x.classList.toggle('an',+x.dataset.f===this.farbe));
    $('mal-werkzeug').querySelectorAll('[data-d]').forEach(x=>x.classList.toggle('an',+x.dataset.d===this.dick));
  },
  werkzeug(ev){
    const b=ev.target.closest('button');if(!b)return;
    if(b.dataset.f!==undefined)this.farbe=+b.dataset.f;  // der Radierer hat seine eigene Breite, die Pinselgröße bleibt
    if(b.dataset.d)this.dick=+b.dataset.d;
    this.knoepfe();const e=this.eigen,L=this.leiter();if(!e.striche||!L||L.phase!=='malen'||L.maler!==myJid)return;
    const zurueck=b.dataset.a==='zurueck',leeren=b.dataset.a==='leeren';if(!zurueck&&!leeren)return;
    this.zug=null;let ganz=false;
    if(leeren){if(!e.striche.length)return;this._weg=e.striche;e.striche=[];}
    else if(e.striche.length)e.striche.pop();
    else if(this._weg){e.striche=this._weg;this._weg=null;ganz=true;}   // „Leeren“ war ein Versehen
    else return;
    e.v++;this._dirty=true;this._sende=0;if(!ganz&&typeof rtSend==='function')rtSend({m:'u',g:this.gen,r:e.r,v:e.v,n:e.striche.length});
    Klang.tipp();this.zeichne(e.striche);this.malerPflicht();
  },
  // Neues aus dem Netz gleich im nächsten Bild zeigen, nicht erst im nächsten Takt (200 ms)
  onSnap(){if(this._raf||!this.loop)return;this._raf=requestAnimationFrame(()=>{this._raf=0;if(this.loop)this.takt();});},
  onLeave(){},
  destroy(){clearInterval(this.loop);this.loop=0;clearTimeout(this._wahlAuto);clearTimeout(this._ovT);if(this._raf)cancelAnimationFrame(this._raf);this._raf=0;}
};
$('mal-werkzeug').addEventListener('click',e=>gMalen.werkzeug(e));
$('mal-ok').onclick=()=>gMalen.raten();
$('mal-in').addEventListener('keydown',e=>{if(e.key==='Enter')gMalen.raten();});

registerGame('malen',gMalen);
