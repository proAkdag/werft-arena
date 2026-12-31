/* ════════════ IMPOSTER (3–8 · poll-fähig) ══════════════════════════
   Die Rollenverteilung ist digital, die Hinweise laufen MÜNDLICH im Raum.
   Ablauf: Karte ansehen → „Verstanden" (Karte verschwindet — Sitznachbarn!)
   → 👁-Halteknopf zum Nachschauen → der Host startet die Abstimmung.
   Rollen aus geteiltem Seed: jedes Gerät berechnet, zeigt nur die eigene.
   v16.84 (Zero 17.12.: „Imposter muss am Ende die Chance haben, das Wort einzugeben. Davor wählen die Spieler aus,
   wer der Imposter ist.“ Freie Eingabe, die Arena vergleicht; enttarnt und erraten = Imposter gewinnt):
   ph 'reveal' → 'vote' (jedes Kind tippt einen Namen, änderbar; Host schließt, oder 4 s nachdem alle gewählt haben)
   → enttarnt: 'rat' (der Imposter tippt das Wort, 40 s) → 'end' mit res. Nicht enttarnt oder Gleichstand: gleich 'end'.
   Stimmen (st) und Tipp (rat) reisen im eigenen g, auch über den ruhigen Weg; der Host zählt und vergleicht.
   Geheimhaltung: Das Gerät des Imposters setzt das Wort nie (word bleibt null) und zeigt es erst in der Auflösung.
   Grenze: Alle Geräte empfangen denselben Zustand (Schnappschuss mit wi). Wer den Zustand im Entwicklerwerkzeug
   liest, kann das Wort berechnen; ein Gastgeber als Imposter hält es zwangsläufig. Ältere Gäste sehen 'vote' und
   'rat' als „Besprecht euch!“ und die Auflösung wie bisher (ph 'end', seed, wi, ord bleiben gleich benannt).
   Nacht 22.12.: Der Host führt durch das Reden (wer = Kind, das dran ist, rd = Runde, sn = Zähler; das Kind meldet „Gesagt“ mit
   sg = sn). Niemand hält mehr alle auf: Fehlt eine Karte, geht es nach IMP_KARTE weiter, die Abstimmung endet nach IMP_WAHL
   von selbst. Gleichstand gibt einmal eine Stichwahl (stich = Namen, Stimme in s2). Alle neuen Felder dürfen fehlen.
   Runde 2 (22.12.): Bühne ist ein dunkler Raum mit Scheinwerfer. Alles unter „Regie“ ist nur Darstellung. Zwei Regeln: Karte und
   „Verstanden“ sehen und klingen für beide Rollen gleich (sonst verrät das Gerät den Imposter), und das Gerät des Enttarnten hat
   sein Eingabefeld sofort. Bewegt wird nur, wenn dieses Gerät die Phase davor gesehen hat (_frisch), nie nach dem Neuladen.
   Zusatzmodus „Falsches Wort“ (Zero 22.12.: „der Imposter bleibt, aber es gibt noch zusätzlich den Unschuldigen, der einfach ein falsches
   Wort bekommt“): Level 2, h.fw=1, ab vier Kindern. Der Unschuldige folgt aus dem Seed, seine Karte sieht aus wie jede andere Wortkarte.
   Er gehört zur Gruppe. Wählt die Gruppe ihn, erfahren es alle (h.nach = Kind) und sie wählt noch einmal: Ohne diese Nachwahl enttarnt sie
   den Imposter im Modell nur halb so oft wie im klassischen Spiel (_tests/imp_balance.js). h.wr zählt hier die Wahlgänge, eine Stimme gilt
   nur für ihren Gang (sw). wi bleibt das wahre Wort, darum stimmt die Auflösung auch auf älteren Geräten, die mitten in die Runde kommen. */

// ── Wörterpool (kinder-/jugendgerecht, konkret, hinweisfreundlich) ──
const IMP_WORDS=[
  // Schule
  'Tafel','Pausenhof','Radiergummi','Klassenfahrt','Hausaufgaben','Turnhalle',
  'Federmäppchen','Zeugnis','Schulbus','Kreide','Spickzettel','Vertretungsstunde',
  // Essen
  'Döner','Pizza','Spaghetti','Pommes','Schokolade','Gummibärchen','Brezel',
  'Popcorn','Ketchup','Müsli','Pfannkuchen','Kaugummi','Eiswaffel','Lakritz',
  // Tiere
  'Pinguin','Faultier','Hai','Giraffe','Hamster','Adler','Delfin','Spinne',
  'Oktopus','Igel','Papagei','Chamäleon','Waschbär','Qualle','Biber',
  // Sport & Spiel
  'Fußball','Torwart','Skateboard','Trampolin','Schwimmbad','Elfmeter','Stadion',
  'Tischtennis','Klettern','Schiedsrichter','Verstecken','Seilspringen',
  // Technik
  'Smartphone','WLAN','Ladekabel','Kopfhörer','Emoji','Selfie','Controller',
  'Roboter','Drohne','Tastatur','Akku','Bildschirm','Passwort',
  // Orte
  'Freibad','Kino','Achterbahn','Zeltlager','Baumhaus','Bushaltestelle',
  'Supermarkt','Flughafen','Leuchtturm','Burg','Wüste','Dschungel','Hafen',
  // Alltag
  'Geburtstag','Taschengeld','Wecker','Schlafanzug','Regenschirm','Kopfkissen',
  'Zahnbürste','Mülltonne','Fahrrad','Gießkanne','Briefkasten','Taschenlampe',
  // Fantasie & Abenteuer
  'Drache','Zombie','Pirat','Zauberstab','Geheimgang','Superheld','Alien',
  'Ritter','Schatzkarte','Vampir','Meerjungfrau','Zeitmaschine',
  // Natur
  'Vulkan','Blitz','Regenbogen','Schneemann','Lagerfeuer','Wasserfall',
  'Gletscher','Komet','Sandburg','Muschel',
  // Musik & Kunst
  'Gitarre','Schlagzeug','Graffiti','Zirkus','Feuerwerk','Karneval'
];
// Zu jedem Wort ein ähnliches: Viele Hinweise passen zu beiden, aber nicht alle
const IMP_FALSCH={
  Tafel:'Whiteboard',Pausenhof:'Spielplatz',Radiergummi:'Anspitzer',Klassenfahrt:'Wandertag',Hausaufgaben:'Klassenarbeit',Turnhalle:'Sportplatz',
  Federmäppchen:'Schulranzen',Zeugnis:'Urkunde',Schulbus:'Straßenbahn',Kreide:'Filzstift',Spickzettel:'Einkaufszettel',Vertretungsstunde:'Freistunde',
  Döner:'Burger',Pizza:'Lasagne',Spaghetti:'Nudelsuppe',Pommes:'Chips',Schokolade:'Kakao',Gummibärchen:'Lutscher',Brezel:'Brötchen',
  Popcorn:'Nachos',Ketchup:'Mayonnaise',Müsli:'Cornflakes',Pfannkuchen:'Waffel',Kaugummi:'Bonbon',Eiswaffel:'Milchshake',Lakritz:'Hustenbonbon',
  Pinguin:'Eisbär',Faultier:'Koala',Hai:'Wal',Giraffe:'Elefant',Hamster:'Meerschweinchen',Adler:'Eule',Delfin:'Robbe',Spinne:'Ameise',
  Oktopus:'Krebs',Igel:'Maulwurf',Papagei:'Wellensittich',Chamäleon:'Gecko',Waschbär:'Fuchs',Qualle:'Seestern',Biber:'Otter',
  Fußball:'Handball',Torwart:'Stürmer',Skateboard:'Roller',Trampolin:'Hüpfburg',Schwimmbad:'Badesee',Elfmeter:'Eckball',Stadion:'Konzerthalle',
  Tischtennis:'Badminton',Klettern:'Turnen',Schiedsrichter:'Trainer',Verstecken:'Fangen',Seilspringen:'Hula-Hoop',
  Smartphone:'Tablet',WLAN:'Bluetooth',Ladekabel:'Steckdose',Kopfhörer:'Lautsprecher',Emoji:'Sticker',Selfie:'Passfoto',Controller:'Fernbedienung',
  Roboter:'Computer',Drohne:'Hubschrauber',Tastatur:'Klavier',Akku:'Batterie',Bildschirm:'Fernseher',Passwort:'Geheimzahl',
  Freibad:'Strand',Kino:'Theater',Achterbahn:'Riesenrad',Zeltlager:'Jugendherberge',Baumhaus:'Gartenhütte',Bushaltestelle:'Bahnhof',
  Supermarkt:'Wochenmarkt',Flughafen:'Bahnhof',Leuchtturm:'Aussichtsturm',Burg:'Schloss',Wüste:'Strand',Dschungel:'Wald',Hafen:'Schiff',
  Geburtstag:'Weihnachten',Taschengeld:'Trinkgeld',Wecker:'Armbanduhr',Schlafanzug:'Bademantel',Regenschirm:'Sonnenschirm',Kopfkissen:'Bettdecke',
  Zahnbürste:'Haarbürste',Mülltonne:'Papierkorb',Fahrrad:'Motorrad',Gießkanne:'Gartenschlauch',Briefkasten:'Schließfach',Taschenlampe:'Laterne',
  Drache:'Dinosaurier',Zombie:'Mumie',Pirat:'Räuber',Zauberstab:'Lichtschwert',Geheimgang:'Tunnel',Superheld:'Feuerwehrmann',Alien:'Monster',
  Ritter:'König',Schatzkarte:'Stadtplan',Vampir:'Werwolf',Meerjungfrau:'Fee',Zeitmaschine:'Raumschiff',
  Vulkan:'Berg',Blitz:'Donner',Regenbogen:'Sonnenuntergang',Schneemann:'Vogelscheuche',Lagerfeuer:'Kamin',Wasserfall:'Springbrunnen',
  Gletscher:'Eisberg',Komet:'Sternschnuppe',Sandburg:'Iglu',Muschel:'Schnecke',
  Gitarre:'Geige',Schlagzeug:'Trommel',Graffiti:'Plakat',Zirkus:'Jahrmarkt',Feuerwerk:'Wunderkerze',Karneval:'Halloween'
};
const IMP_FW_AB=16101,IMP_FW_MIN=4;                    // „Falsches Wort“: ab dieser Fassung (Haupt*1000+Neben), ab so vielen Kindern
const IMP_LEVEL=[{id:'I1',name:'Klassisch',text:'Alle außer dem Imposter haben dasselbe Wort.',kapitel:'Spielart',ohneSterne:true},
  {id:'I2',name:'Falsches Wort',ab:IMP_FW_AB,text:'Ein Kind hat ein falsches Wort. Ab vier Kindern.',kapitel:'Spielart',ohneSterne:true}];
function impHash(n){let h=n|0;h=((h>>16)^h)*0x45d9f3b;h=((h>>16)^h)*0x45d9f3b;return Math.abs((h>>16)^h);}
const IMP_KARTE=20000,IMP_WAHL=60000,IMP_STICH=40000,IMP_WENIG=15000;   // Warten auf die letzte Karte · Abstimmung · Stichwahl · zu zweit übrig
const IMP_RAT=40000,IMP_ZU=4000,IMP_ALLE=4000;         // Ratezeit · Sammelzeit ruhiger Weg · Nachlauf, wenn alle gewählt haben
// Vergleich des geratenen Worts: Groß/klein, Leerzeichen, Artikel, ä/ae egal; kleine Tippfehler je nach Wortlänge
function impNorm(t){return String(t||'').toLowerCase().trim().replace(/^(der|die|das|ein|eine|einen)\s+/,'')
  .replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss').replace(/[^a-z]/g,'');}
function impAbstand(a,b){
  let v=Array.from({length:b.length+1},(_,i)=>i);
  for(let i=1;i<=a.length;i++){const w=[i];
    for(let j=1;j<=b.length;j++)w[j]=Math.min(v[j]+1,w[j-1]+1,v[j-1]+(a[i-1]===b[j-1]?0:1));v=w;}
  return v[b.length];
}
function impToleranz(n){return n<=4?0:n<=8?1:2;}
function impPasst(rat,wort){
  const r=impNorm(rat),w=impNorm(wort);if(!r||!w)return false;
  return impAbstand(r,w)<=impToleranz(w.length);
}

// Regeln ohne Raum und Netz: Auch imp_reihum.js (ein Gerät für alle) spielt damit
function impRollen(seed,ord,fw){const imp=ord[impHash(seed)%ord.length],rest=ord.filter(j=>j!==imp);return {imp,fal:fw&&rest.length?rest[impHash(seed+13)%rest.length]:''};}
function impAnfang(seed,n){return impHash(seed+7)%n;}   // wer beginnt: gelost, hat nichts mit der Rolle zu tun
function impZiehen(benutzt){                           // Nummer eines Worts; keins zweimal, bis die Liste leer ist (benutzt wird fortgeschrieben)
  if(benutzt.length>=IMP_WORDS.length)benutzt.length=0;
  const frei=IMP_WORDS.map((w,i)=>i).filter(i=>!benutzt.includes(i)),wi=frei[Math.floor(Math.random()*frei.length)];
  benutzt.push(wi);return wi;
}
function impKarte(imp,wort,fw){
  if(fw&&!imp)return '<div class="impklein">Dein Wort</div><div class="impword">'+wort+'</div><div class="impklein">Einer von euch ist der Imposter. Ein anderes Kind hat ein falsches Wort. Vielleicht du?</div>';
  return imp
    ?'<div class="impklein">Psst …</div><div class="impword" style="color:var(--b)">Du bist der Imposter!</div><div class="impklein">Du kennst das Wort nicht. Rede mit, als wüsstest du es.</div>'
    :'<div class="impklein">Das Geheimwort</div><div class="impword">'+wort+'</div><div class="impklein">Einer von euch kennt es nicht.</div>';
}

// Figur mit Hut in der Farbe des Kindes
function impFig(j){return impFigur(colorOf(j));}
function impFigur(farbe){return '<svg class="impfig" viewBox="0 0 48 60" aria-hidden="true" style="color:'+farbe+'"><ellipse cx="24" cy="57" rx="21" ry="3" fill="#000" opacity=".45"/>'
  +'<path fill="currentColor" d="M5 57c0-15 5-23 12-25l7 7 7-7c7 2 12 10 12 25z"/><path fill="#000" opacity=".28" d="M24 39l7-7c7 2 12 10 12 25H27z"/>'
  +'<path fill="#f0c9a0" d="M15 15h18c0 9-3 15-9 15s-9-6-9-15z"/><path fill="#000" opacity=".3" d="M15 15h18l-.4 5H15.4z"/>'
  +'<path fill="currentColor" d="M15 13c.5-6 3-10 9-10s8.5 4 9 10h6c2.5 0 2.5 4 0 4H9c-2.5 0-2.5-4 0-4z"/><path fill="#000" opacity=".4" d="M15 10h18l.2 3H14.8z"/></svg>';}
const gImp={
  buehne:'form',title:'🕵️ Imposter',level:IMP_LEVEL,levelFrei:()=>true,falJid:'',_intro:false,
  gen:0,order:[],impJid:'',word:null,myOk:false,revealed:false,endShown:0,loop:0,_wahlSig:'',_ratSig:'',_tipp:0,_alle:0,_namen:{},_seit:0,_wenig:0,_haelt:false,_dran:'',benutzt:[],
  init(){
    // v10.5 MESSBEFUND: gen wurde lokal gezählt und JEDES Gerät fror die EIGENE
    // Reihenfolge ein — Rejoins hingen auf „Warte auf die Rollen", Spätbeitritte
    // konnten sogar einen anderen Imposter berechnen. Jetzt beides Host-autoritativ.
    this.regieAus();this.raum();this.licht('');this._sah='';this._frisch=false;this._sek=0;this._stimmen=0;
    this.myOk=false;this.revealed=false;this.order=[];this.impJid='';this.falJid='';this.word=null;
    this._wahlSig='';this._ratSig='';this._alle=0;this._seit=0;this._wenig=0;this._haelt=false;this._dran='';clearTimeout(this._tipp);
    if(isHost){
      if(this.gehtNicht())return;
      this.gen++;
      const seed=1+Math.floor(Math.random()*1e9);
      const wi=impZiehen(this.benutzt);                // kein Wort zweimal, solange der Raum spielt
      publishG({id:'imp',gen:this.gen,ph:'reveal',seed,wi,ord:orderIds().slice(),...(levelNr===1?{fw:1}:{})});
    }else{this.gen=-1;publishG({id:'imp',gen:this.gen});}
    ['imp-card','imp-peek','imp-resolve','imp-wahl'].forEach(id=>{$(id).style.display='none';});
    $('imp-msg').textContent='';
    clearInterval(this.loop);this.loop=setInterval(()=>this.takt(),500);
    this.render();
  },
  // „Falsches Wort“ braucht vier Kinder und auf jedem Gerät die neue Fassung. Die Levelwahl prüft nur die Fassung und nur vor der
  // ersten Partie; bei „Neues Wort!“ kann ein altes Gerät dazugekommen oder ein Kind gegangen sein.
  gehtNicht(){
    if(levelNr!==1)return false;const alt=geraeteZuAlt(IMP_FW_AB),wenig=orderIds().length<IMP_FW_MIN;if(!alt.length&&!wenig)return false;
    ['imp-card','imp-peek','imp-resolve','imp-wahl'].forEach(id=>{$(id).style.display='none';});clearInterval(this.loop);
    toast(wenig?'„Falsches Wort“ geht ab vier Kindern. Spielt so lange „Klassisch“.':'Dafür '+(alt.length>1?'müssen ':'muss ')+paarNamenListe(alt)+' erst die Arena aktualisieren.',9000);
    publishG({id:'imp',gen:this.gen});setTimeout(()=>{if(game===gImp)publishCtrl({c:'menu'});},0);return true;},
  gOf(jid){const g=jid===myJid?myG:players[jid];
    return (g&&g.id==='imp'&&g.gen===this.gen)?g:null;},
  hg(){const g=isHost?myG:players['0'];                // Host-g OHNE gen-Schranke
    return (g&&g.id==='imp')?g:null;},
  adopt(){                                             // v10.5: gen vom Host übernehmen
    if(isHost)return;
    const h=this.hg();
    if(h&&this.gen!==h.gen){this.gen=h.gen;this.myOk=false;this.revealed=false;this._wahlSig='';this._ratSig='';
      publishG({id:'imp',gen:this.gen});}
  },
  setup(){
    const h=this.hg();if(!h||!h.seed||!h.ord||!h.ord.length)return false;
    this.order=h.ord;                                  // Reihenfolge des HOSTS, nie die eigene
    const R=impRollen(h.seed,this.order,h.fw);this.impJid=R.imp;this.falJid=R.fal;
    this.word=this.amImp()?null:myJid===this.falJid?IMP_FALSCH[IMP_WORDS[h.wi]]:IMP_WORDS[h.wi];       // v16.84: das Gerät des Imposters setzt das Wort nie
    roster.forEach(([j,n])=>{if(this.order.includes(j))this._namen[j]=n;});   // v16.87 (Befund 9): der Name bleibt, wenn das Kind geht
    return true;
  },
  amImp(){return myJid===this.impJid;},
  // Wer mitspielt: Host-Reihenfolge, noch im Raum und im Imposter (v16.87, Befund 1: ein Gerät im Menü sperrt nichts).
  // Die Partie-Nummer zählt hier nicht: Ein Gast, der gerade erst übernimmt, meldet gen -1 oder die alte.
  dabei(){return this.order.filter(j=>roster.some(r=>r[0]===j)&&this.imSpiel(j));},
  imSpiel(j){const g=j===myJid?myG:players[j];return !!(g&&g.id==='imp');},
  cardHTML(){return impKarte(this.amImp(),this.word,!!this.falJid);},
  rdyCount(){return this.dabei().filter(jid=>{const g=this.gOf(jid);return g&&g.rdy===this.gen;}).length;},   // v16.87: nur wer in der Partie ist
  ok(){
    if(this.myOk)return;this.myOk=true;
    publishG({...myG,rdy:this.gen});
    this.einstecken();this.render();
  },
  peek(showIt){                                        // Halteknopf: nur solange gedrückt
    if(showIt){if(!this.setup()||!this.order.includes(myJid))return;$('imp-cardtxt').innerHTML=this.cardHTML();}   // frisch: nach dem Neuladen war sie leer
    this._haelt=!!showIt;$('imp-card').classList.remove('zu');$('imp-card').classList.toggle('blick',!!showIt);
    $('imp-card').style.display=showIt?'block':'none';
    $('imp-ok').style.display='none';
  },
  // ── Reden: einer nach dem anderen ──
  // Reihenfolge wie die Spielerliste, der Anfang ist gelost (auf allen Geräten gleich, hat nichts mit der Rolle zu tun)
  reihe(){const h=this.hg(),n=this.order.length,a=h?impAnfang(h.seed,n):0;return this.order.slice(a).concat(this.order.slice(0,a));},
  naechster(){                                         // Host: weiter zum nächsten Kind, das im Spiel ist
    const h=this.hg();if(!isHost||!h||h.ph!=='reveal')return;
    const q=this.reihe(),d=this.dabei();if(!d.length)return;
    let i=h.wer?q.indexOf(h.wer):-1,rd=h.rd||1;
    for(let k=0;k<q.length;k++){i++;if(i>=q.length){i=0;rd++;}if(d.includes(q[i]))break;}
    publishG({...myG,wer:q[i],rd,sn:(h.sn||0)+1});
  },
  gesagt(){const h=this.hg();if(!h||h.ph!=='reveal'||h.wer!==myJid)return;this.ton('stimme',{vol:0.7,sonst:()=>Klang.tipp()});
    if(isHost)this.naechster();else{publishG({...myG,sg:h.sn});this._wahlSig='';this.render();}},
  bereit(){const n=this.rdyCount(),m=this.dabei().length;return n>=m||(n>=3&&this._seit>0&&now()-this._seit>=IMP_KARTE);},
  fehlen(l){const n=l.slice(0,3).map(j=>j===myJid?'du':nameOf(j));return n.join(', ')+(l.length>3?' und '+(l.length-3)+' mehr':'');},
  // ── Abstimmung ──
  wahl(){const h=this.hg(),d=this.dabei(),s=h&&h.stich;return s?d.filter(j=>s.includes(j)):h&&h.nach?d.filter(j=>j!==h.nach):d;},   // wer wählbar ist
  stimmeVon(j){const g=this.gOf(j),h=this.hg();if(!g)return null;
    const s=h&&h.wr?(g.sw===h.wr?g.st:null):h&&h.stich?(g.s2||(g.f?null:g.st)):g.st;   // Stichwahl: neue Stimme; Geräte ohne f (alte Fassung) kennen nur st
    return typeof s==='string'&&s!==j&&this.wahl().includes(s)?s:null;},
  stimmen(){return this.dabei().filter(j=>this.stimmeVon(j)).length;},
  waehle(j){
    const h=this.hg();if(!h||h.ph!=='vote'||j===myJid||!this.dabei().includes(myJid)||!this.wahl().includes(j))return;
    publishG({...myG,f:1,...(h.wr?{st:j,sw:h.wr}:h.stich?{s2:j}:{st:j})});this.ton('stimme',{sonst:()=>Klang.tipp()});this._wahlSig='';this.render();Regung.los($('imp-wahl').querySelector('.impname.an'),'druck',{dauer:200});
  },
  resolve(){                                           // Host: Abstimmung beginnt (Knopf „Abstimmen“)
    if(!isHost)return;const h=this.hg();if(!h||h.ph!=='reveal')return;
    publishG({...myG,ph:'vote',tv:now(),vbis:now()+IMP_WAHL,wer:null,...(h.fw?{wr:1}:{})});
  },
  schliessen(){                                        // Host: zählen, nur das Ergebnis festhalten (keine Liste, wer wen wählte)
    const h=this.hg();if(!isHost||!h||h.ph!=='vote')return;
    const n={};this.dabei().forEach(j=>{const s=this.stimmeVon(j);if(s)n[s]=(n[s]||0)+1;});
    const max=Math.max(0,...Object.values(n)),top=Object.keys(n).filter(j=>n[j]===max);
    if(max>0&&top.length>1&&!h.stich){this._alle=0;publishG({...myG,f:1,s2:null,stich:top,vbis:now()+IMP_STICH,...(h.wr?{wr:h.wr+1}:{})});return;}   // Gleichstand: einmal Stichwahl
    const eins=max>0&&top.length===1?top[0]:null;     // wieder Gleichstand oder keine Stimme: niemand ist enttarnt
    if(eins&&eins===this.falJid&&!h.nach){this._alle=0;publishG({...myG,stich:null,nach:eins,nachN:nameOf(eins),wr:h.wr+1,vbis:now()+IMP_WAHL});return;}   // der Unschuldige: noch einmal wählen
    const erg={top:eins,gleich:max>0&&top.length>1,enttarnt:eins===this.impJid,topN:eins?nameOf(eins):'',impN:nameOf(this.impJid)};
    if(erg.enttarnt)publishG({...myG,ph:'rat',erg,rbis:now()+IMP_RAT});
    else this.urteil({...erg,sieger:'imp',grund:'unentdeckt'});
  },
  // ── Raten (nur der Imposter) ──
  ratSenden(fertig){
    const i=$('imp-rat-in');if(!i)return;const h=this.hg();if(!h||h.ph!=='rat'||!this.amImp())return;
    if(fertig)clearTimeout(this._tipp);                // v16.87 (Befund 8): der 400-ms-Zeitgeber nimmt „Raten“ nicht zurück
    if(myG&&myG.ratF)return;                           // nach „Raten“ geht nichts mehr raus
    publishG({...myG,rat:String(i.value||'').slice(0,30),ratF:!!fertig});
    if(fertig){i.disabled=true;const b=$('imp-rat-ok');if(b)b.disabled=true;this.ton('stempel',{vol:0.7,sonst:()=>Klang.tipp()});}
  },
  urteil(e){
    const h=this.hg();if(!isHost||!h||h.ph==='end')return;
    publishG({...myG,ph:'end',res:e});
  },
  leite(){                                             // Host, im Takt und bei jedem Schnappschuss
    const h=this.hg();if(!isHost||!h||h.gen!==this.gen)return;const t=now();
    if((h.ph==='reveal'||h.ph==='vote')&&h.ord){       // zu zweit übrig: Abstimmen gibt immer Gleichstand
      if(h.ord.filter(j=>roster.some(r=>r[0]===j)).length>=3)this._wenig=0;
      else if(!this._wenig)this._wenig=t;
      else if(t-this._wenig>=IMP_WENIG){publishG({...myG,ph:'end',res:null,wenig:1,impN:nameOf(this.impJid)==='?'?this._namen[this.impJid]||'':nameOf(this.impJid)});return;}
    }
    if(h.ph==='reveal'&&this.order.length){
      if(!h.wer){
        if(this.rdyCount()<3)this._seit=0;else if(!this._seit)this._seit=t;
        if(this.dabei().length>=3&&this.bereit())this.naechster();
      }else{const g=h.wer===myJid?null:this.gOf(h.wer);if(!this.dabei().includes(h.wer)||(g&&g.sg===h.sn))this.naechster();}
    }else if(h.ph==='vote'){
      const d=this.dabei(),alle=d.length>0&&this.stimmen()>=d.length;
      if(!alle)this._alle=0;else if(!this._alle)this._alle=t;
      if((this._alle&&t-this._alle>=IMP_ALLE)||(h.vbis&&t>=h.vbis+(this.stimmen()<d.length?1500:0)))this.schliessen();
    }else if(h.ph==='rat'){
      const g=this.gOf(this.impJid);
      if((g&&g.ratF)||t>=h.rbis+IMP_ZU){              // Frist plus Sammelzeit: der letzte Stand kommt auch über den ruhigen Weg an
        const rat=g&&typeof g.rat==='string'?g.rat.slice(0,30):'';
        const ok=impPasst(rat,IMP_WORDS[h.wi]);
        this.urteil({...h.erg,rat,sieger:ok?'imp':'gruppe',grund:ok?'erraten':'falsch'});
      }
    }
  },
  takt(nurUhr){
    if(gameId!=='imp')return;
    if(!nurUhr)this.leite();
    const h=this.hg();if(!h)return;this.lichtNach();
    const bis=h.ph==='rat'?h.rbis:h.ph==='vote'?h.vbis:0,u=bis&&$('imp-uhr');
    if(u){const s=Math.max(0,Math.min(60,Math.ceil((bis-now())/1000)));u.textContent='Noch '+s+' s';u.classList.toggle('knapp',s<=10);
      if(s!==this._sek){if(s<=5&&s>0&&this._sek&&(h.ph==='rat'||!this.stimmeVon(myJid))){this.ton('herz',{vol:0.75,streu:0,sonst:()=>{}});Regung.los(u,'puls',{dauer:400});}this._sek=s;}}
  },
  render(){
    const h=this.hg();
    if(!h||!this.setup()){$('imp-msg').textContent='Warte auf die Rollen …';return;}
    const sah=h.seed+'|'+h.ph+(h.nach?'n':'')+(h.stich?'s':'');
    if(sah!==this._sah){this._frisch=!!this._sah&&this._sah.startsWith(h.seed+'|');this._sah=sah;this._sek=0;}
    if(h.ph==='end'){this.finish();return;}
    if(!this.order.includes(myJid)){                   // später dazugekommen: keine Karte, sonst stünde das Wort offen
      ['imp-card','imp-peek','imp-resolve'].forEach(id=>$(id).style.display='none');
      if(h.ph==='reveal'){$('imp-wahl').style.display='none';$('imp-msg').textContent='Du spielst ab dem nächsten Wort mit.';return;}}
    if(h.ph==='vote'){this.wahlZeichnen(h);return;}
    if(h.ph==='rat'){this.ratZeichnen(h);return;}
    if(!this.myOk||!h.wer){$('imp-wahl').style.display='none';this._wahlSig='';}
    // v10.7: Karte startet VERDECKT — beim Eintritt stand die Rolle sofort offen
    // auf dem Bildschirm (Sitznachbarn lasen mit). Erst der Tap deckt auf.
    const zu=!this.myOk&&!this.revealed;$('imp-card').classList.toggle('zu',zu);
    $('imp-cardtxt').innerHTML=zu
      ?'<div class="impklein">Deine geheime Karte</div><div class="impword">?</div><div class="impklein">Tippe, wenn niemand auf dein Gerät schaut.</div>'
      :this.cardHTML();
    if(!this.myOk){                                    // Phase 1: Karte ansehen
      $('imp-card').style.display='block';
      $('imp-ok').style.display=this.revealed?'block':'none';
      $('imp-peek').style.display='none';
      $('imp-msg').textContent='';this.licht('');
    }else{                                             // Phase 2: mündlich besprechen
      if(!this._haelt)$('imp-card').style.display='none';
      $('imp-peek').style.display='block';
      if(h.wer){this.redeZeichnen(h);return;}
      const n=this.rdyCount(),m=this.dabei().length,all=n>=m,ohne=this.dabei().filter(j=>{const g=this.gOf(j);return !(g&&g.rdy===this.gen);});
      $('imp-msg').textContent=all
        ?'Besprecht euch! '+(isHost?'Du startest die Abstimmung.':nameOf(this.order[0])+' startet die Abstimmung.')
        :'Es fehlt noch: '+this.fehlen(ohne)+'.';
      $('imp-resolve').style.display=(isHost&&all)?'block':'none';this.licht('');
    }
  },
  redeZeichnen(h){
    const ich=h.wer===myJid,g=this.gOf(myJid),fertig=ich&&!isHost&&g&&g.sg===h.sn,d=this.dabei(),q=this.reihe().filter(j=>d.includes(j)),da=q.indexOf(h.wer);
    $('imp-resolve').style.display=isHost?'block':'none';$('imp-resolve').classList.toggle('still',h.rd<=2);$('imp-msg').textContent='';
    const sig=['r',h.gen,h.sn,q.join(','),fertig].join('|');if(sig===this._wahlSig)return;this._wahlSig=sig;
    if(this._dran!==h.gen+'|'+h.sn){this._dran=h.gen+'|'+h.sn;if(ich)this.ton('dran',{sonst:()=>Klang.zug()});}
    const w=$('imp-wahl'),n=esc(nameOf(h.wer));w.style.display='flex';
    w.innerHTML='<div class="impfrage gross">'+(ich?'Du bist dran!':n+' ist dran')+'</div>'
      +'<div class="impstand">'+(h.rd>2?'Zwei Runden sind um. '+(isHost?'Stimmt ab, wenn ihr so weit seid.':esc(nameOf('0'))+' startet die Abstimmung.')
        :ich?(h.fw?'Sag etwas, das zu deinem Wort passt. Verrate es nicht.':'Sag ein Wort, das passt. Verrate das Geheimwort nicht.'):h.fw?'Hör gut zu: Passt das zu deinem Wort?':'Hör gut zu: Kennt '+n+' das Geheimwort?')+'</div>'
      +'<div class="impreihe">'+q.map((j,i)=>'<span class="impkind'+(j===h.wer?' dran':i<da?' war':'')+'">'+impFig(j)+'<b>'+(j===myJid?'Du':esc(nameOf(j)))+'</b></span>').join('')+'</div>'
      +(ich&&!fertig?'<button type="button" class="btn btn-a" id="imp-gesagt">Gesagt ✓</button>':isHost?'<button type="button" class="btn btn-ghost" id="imp-weiter">'+n+' überspringen</button>':'');
    const a=$('imp-gesagt'),b=$('imp-weiter');if(ich&&a)a.onclick=()=>this.gesagt();if(!ich&&b)b.onclick=()=>this.naechster();
    this.licht('#imp-wahl .impkind.dran');Regung.los(w.querySelector('.impkind.dran .impfig'),'huepf');Regung.los(w.querySelector('.impfrage'),'einflug',{dauer:260});
  },
  wahlZeichnen(h){
    if(this._intro)return;                             // die Enthüllung des falschen Worts läuft noch, danach zeichnet sie neu
    if(!this._haelt)$('imp-card').style.display='none';
    if(!this.myOk){this.myOk=true;}   // Abstimmung beginnt: Karte zu, Nachschauen bleibt
    $('imp-resolve').style.display='none';
    const d=this.dabei(),ich=d.includes(myJid),mein=this.stimmeVon(myJid),n=this.stimmen(),ohne=d.filter(j=>!this.stimmeVon(j)),kann=this.wahl();
    $('imp-peek').style.display=ich?'block':'none';
    const sig=[h.gen,d.join(','),mein,ohne.join(','),h.stich||'',h.nach||''].join('|');
    if(sig===this._wahlSig)return;
    const art=h.gen+(h.nach?'n':'')+(h.stich?'s':'v');if(h.nach&&!h.stich&&this._dran!==art&&this.falschZeigen(h))return;
    this._wahlSig=sig;let neu=false;if(this._dran!==art){this._dran=art;neu=true;}
    const w=$('imp-wahl');w.style.display='flex';
    w.innerHTML='<div class="impfrage gross">'+(h.stich?'Stichwahl: Wer ist es?':h.nach?'Und wer ist der Imposter?':'Wer ist der Imposter?')+'</div>'
      +(h.stich?'<div class="impstand">Die Stimmen waren gleich verteilt.</div>':h.nach?'<div class="impstand">'+this.falschSatz(h)+' Wählt noch einmal.</div>':h.fw?'<div class="impstand">Vorsicht: Ein Kind hat nur ein falsches Wort.</div>':'')
      +(ich?'<div class="impnamen">'+kann.filter(j=>j!==myJid).map(j=>'<button type="button" class="impname'+(mein===j?' an':'')+'" data-j="'+esc(j)+'" aria-pressed="'+(mein===j)+'">'
        +impFig(j)+'<span>'+esc(nameOf(j))+'</span></button>').join('')+'</div>':'')
      +'<div class="impzettel" aria-hidden="true">'+d.map((j,i)=>'<i'+(i<n?' class="da"':'')+'></i>').join('')+'</div>'
      +'<div class="impstand">'+(n>=d.length?'Alle haben gewählt.':'Es fehlt noch: '+esc(this.fehlen(ohne))+'.')+'</div>'+(h.vbis?'<div class="impstand impuhr" id="imp-uhr"></div>':'')
      +(isHost?'<button class="btn btn-c" id="imp-zu" style="max-width:280px">Abstimmung schließen</button>':'');
    w.querySelectorAll('.impname').forEach(b=>b.onclick=()=>this.waehle(b.dataset.j));
    const z=$('imp-zu');if(z)z.onclick=()=>this.schliessen();
    this.licht('#imp-wahl .impfrage');
    if(neu&&this._frisch){this.ton('abstimmung',{sonst:()=>Klang.countdown(true)});Regung.los(w.querySelector('.impfrage'),'plopp');Regung.reihe(w.querySelectorAll('.impname'),'einflug',45);}
    else if(!neu&&n>this._stimmen)Regung.los(w.querySelectorAll('.impzettel i')[n-1],'fallen',{dauer:300});
    this._stimmen=n;
    $('imp-msg').textContent=!ich?'Die anderen stimmen ab.':mein?'Du kannst noch wechseln.':'';
    this.takt(true);
  },
  ratZeichnen(h){
    ['imp-card','imp-peek','imp-resolve'].forEach(id=>$(id).style.display='none');
    const sig=[h.gen,h.rbis,this.amImp()].join('|');
    if(sig===this._ratSig)return;this._ratSig=sig;
    const e=h.erg||{},w=$('imp-wahl'),spannend=this._frisch&&!SAFT_RUHIG&&Regung.geht(w);w.style.display='flex';this.regieAus();
    const impN=this.amImp()?'Du':esc(e.impN||nameOf(this.impJid));
    w.innerHTML=this.reiheHTML(e.top)+'<div class="impstand">'+(e.top?'Die meisten Stimmen: '+(e.top===myJid?'Du':esc(e.topN||nameOf(e.top)))+'.':'')+'</div>'
      +'<div class="impfrage gross">'+(this.amImp()?'Du bist enttarnt!':impN+' ist der Imposter.')+'</div>'
      +(this.amImp()
        ?'<div class="impstand">Welches Wort war es?</div><div class="imprat"><input type="text" id="imp-rat-in" maxlength="30" autocomplete="off" autocapitalize="words" spellcheck="false" placeholder="Das Wort …">'
          +'<button class="btn btn-a" id="imp-rat-ok">Raten</button></div>'
        :'<div class="impstand">'+impN+' rät das Wort …</div>')
      +'<div class="impstand impuhr" id="imp-uhr"></div>';
    $('imp-msg').textContent='';
    if(spannend)this.suchen(w,e.top,!this.amImp());else this.licht('#imp-wahl .impkind.dran');
    const i=$('imp-rat-in');
    if(i){i.oninput=()=>{clearTimeout(this._tipp);this._tipp=setTimeout(()=>this.ratSenden(false),400);};
      i.onkeydown=ev=>{if(ev.key==='Enter'){ev.preventDefault();this.ratSenden(true);}};
      try{i.focus();}catch(err){}}
    const b=$('imp-rat-ok');if(b)b.onclick=()=>this.ratSenden(true);
    this.takt();
  },
  finish(){
    // v16.84: nach der Partie des Hosts zählen, nicht nach der eigenen. Beim „Neues Wort!“ setzt der Gast gen=-1, und der
    // alte Endzustand des Hosts lag noch vor: die alte Auflösung ging über dem neuen Spiel wieder auf (Raumprobe R2).
    // v16.87 (Prüfer v16.86, Befund 6): am Seed der Partie, nicht an ihrer Nummer. Ein zweiter Raum zählt wieder ab 1.
    const h=this.hg();if(!h||this.endShown===h.seed)return;this.endShown=h.seed;
    clearInterval(this.loop);this.loop=0;
    ['imp-card','imp-peek','imp-resolve','imp-wahl'].forEach(id=>{$(id).style.display='none';});
    const e=h.res,wort=IMP_WORDS[h.wi],fw=this.falJid?IMP_FALSCH[wort]:'';
    const falZ=fw?'\n'+(myJid===this.falJid?'Du hattest':(this._namen[this.falJid]||nameOf(this.falJid))+' hatte')+' das falsche Wort: „'+fw+'“':'';
    const ich=this.amImp(),impN=ich?'Du':(e&&e.impN)||h.impN||this._namen[this.impJid]||nameOf(this.impJid);
    this.regieAus();
    if(!e){                                            // älterer Gastgeber oder Imposter gegangen: Auflösung wie bisher
      showOverlay('🔎 Auflösung',(h.wenig?'Ihr seid nur noch zu zweit.\n':'')+(ich?'Du warst der Imposter.':'Imposter war: '+impN)+'\nDas Wort: „'+wort+'“'+falZ,'🔁 Neues Wort!');return;}
    const impGew=e.sieger==='imp';
    const titel=ich?(impGew?(e.grund==='erraten'?'🏆 Du hast das Wort erraten!':'🏆 Du bleibst unentdeckt!'):'✨ Die Gruppe gewinnt!')
      :(impGew?'✨ Der Imposter gewinnt!':'🏆 Die Gruppe gewinnt!');
    const z=[];
    z.push(e.top?'Die meisten Stimmen: '+(e.top===myJid?'Du':(e.topN||nameOf(e.top)))+'.':e.gleich?'Auch die Stichwahl endete gleich.':'Niemand hat gewählt.');
    z.push((ich?'Du warst':impN+' war')+' der Imposter.');
    if(e.grund!=='unentdeckt')z.push('Geraten: „'+(e.rat||'…')+'“');
    z.push('Das Wort: „'+wort+'“'+falZ);
    const gruppe=this.order.filter(j=>j!==this.impJid);
    this.schlussbild(h,e,wort,()=>showOverlay(titel,z.join('\n'),'🔁 Neues Wort!',{art:(impGew===ich)?'sieg':'andere',gewinner:impGew?[this.impJid]:gruppe,runde:'imp'+h.seed}));   // v16.87: Seed, wie oben
  },
  // ── Regie: nur Bild und Ton, nie Spielstand ──
  _regie:[],
  regieAus(){this._regie.forEach(clearTimeout);this._regie=[];this._intro=false;},
  spaeter(ms,f){this._regie.push(setTimeout(()=>{if(game===gImp)f();},ms));},
  ton(n,o){Klang.fein(n,o);},
  // Scheinwerfer: folgt einem Element (Auswahltext), '' = aus. Der Takt zieht nach, wenn sich die Lage ändert.
  _licht:'',
  licht(q){this._licht=q;this.lichtNach();},
  lichtNach(){
    const l=$('imp-licht'),el=this._licht&&typeof document.querySelector==='function'?document.querySelector(this._licht):null;if(!l)return;
    if(!el||!Regung.geht(el)){l.style.opacity='0';return;}
    const m=Regung.mitte(el);if(!m.b)return;            // dreht sich gerade: Licht bleibt, wo es ist
    l.style.opacity='1';l.style.transform='translate('+Math.round(m.x-(l.offsetWidth||460)/2)+'px,'+Math.round(m.y+m.h/2-innerHeight+34)+'px)';
  },
  // „Verstanden“: Die Karte klappt erst zu, dann fliegt nur die Rückseite in die Tasche. Das Wort ist dabei nie zu sehen.
  einstecken(){
    this.ton('stecken',{sonst:()=>Klang.tipp()});const c=$('imp-card'),p=$('imp-peek');if(!Regung.geht(c)||SAFT_RUHIG)return;
    c.classList.add('zu');$('imp-ok').style.display='none';$('imp-cardtxt').innerHTML='<div class="impword">?</div>';p.style.display='block';Regung.flug(c,p,{dauer:380,gross:0.12});
  },
  reiheHTML(ziel){return '<div class="impreihe klein">'+this.order.filter(j=>roster.some(r=>r[0]===j)).map(j=>'<span class="impkind'+(j===ziel?' dran':'')+'">'+impFig(j)+'<b>'+(j===myJid?'Du':esc(nameOf(j)))+'</b></span>').join('')+'</div>';},
  // Enthüllung: Trommel, der Scheinwerfer sucht, bleibt stehen, Schlag. Der Text steht sofort im Dokument, die Klasse „sucht“
  // hält ihn so lange unsichtbar (nur bei den Zuschauenden; wer enttarnt ist, tippt schon).
  suchen(w,ziel,verdeckt){
    const k=[...w.querySelectorAll('.impkind')];w.classList.toggle('sucht',!!verdeckt);w.classList.add('licht');
    this.ton('trommel',{streu:0,sonst:()=>Klang.countdown(false)});
    const wo=i=>'#imp-wahl .impkind:nth-child('+(i+1)+')',n=k.length;let i=Math.floor(Math.random()*n);   // Anfang gewürfelt, sonst verriete er das Ziel
    [0,190,370,540,720,930].forEach(t=>{const z=n?i++%n:0;this.spaeter(t,()=>this.licht(wo(z)));});
    this.spaeter(1230,()=>{w.classList.remove('sucht','licht');const el=w.querySelector('.impkind.dran');this.licht(el?'#imp-wahl .impkind.dran':'');
      this.ton(el?'enthuellt':'stecken',{streu:0,sonst:()=>Klang.treffer()});
      if(el){Regung.los(el.querySelector('.impfig'),'plopp',{dauer:420});Regung.funken(el,{n:12,farben:['#ffd166','#fff3c4']});}
      if(verdeckt)Regung.los(w.querySelector('.impfrage'),'plopp');});
  },
  falschSatz(h){return h.nach===myJid?'Du hattest das falsche Wort!':esc(h.nachN||nameOf(h.nach))+' hatte das falsche Wort!';},
  // Nachwahl beginnt: Das Licht sucht und findet das Kind mit dem falschen Wort, dann erst stehen die Namen zur Wahl
  falschZeigen(h){
    const w=$('imp-wahl');if(!this._frisch||SAFT_RUHIG||!Regung.geht(w))return false;
    this.regieAus();this._intro=true;w.style.display='flex';$('imp-msg').textContent='';$('imp-peek').style.display='none';
    w.innerHTML=this.reiheHTML(h.nach)+'<div class="impfrage gross">'+this.falschSatz(h)+'</div><div class="impstand">Der Imposter ist noch da.</div>';
    this.suchen(w,h.nach,true);this.spaeter(3400,()=>{this._intro=false;this._dran=h.gen+'nv';this._wahlSig='';this.render();const l=$('imp-wahl').querySelectorAll('.impname');Regung.reihe(l,'einflug',45);});return true;
  },
  // Vor der Schlusskarte: Wen hat die Gruppe gewählt, oder stimmt das geratene Wort?
  schlussbild(h,e,wort,zeig){
    const w=$('imp-wahl');if(!this._frisch||SAFT_RUHIG||!Regung.geht(w)){this.licht('');zeig();return;}
    w.style.display='flex';$('imp-msg').textContent='';
    if(e.grund==='unentdeckt'){
      w.innerHTML=this.reiheHTML(e.top)+'<div class="impfrage gross">'+(e.top?(e.top===myJid?'Du bist':esc(e.topN||nameOf(e.top))+' ist')+' nicht der Imposter!':e.gleich?'Wieder gleich viele Stimmen!':'Niemand hat gewählt!')+'</div>';
      this.suchen(w,e.top,true);this.spaeter(2500,zeig);return;}
    w.innerHTML=this.reiheHTML(this.impJid)+'<div class="impstand">Geraten:</div><div class="impurteil'+(e.grund==='erraten'?' gut':'')+'"><b>'+esc(e.rat||'…')+'</b><i>'+(e.grund==='erraten'?'Stimmt!':'Falsch')+'</i></div>';
    this.licht('#imp-wahl .impurteil');Regung.los(w.querySelector('.impurteil'),'drehen');this.ton('karte',{sonst:()=>Klang.karte()});
    this.spaeter(750,()=>{this.ton('stempel',{sonst:()=>Klang.treffer()});Regung.unruhe(w.querySelector('.impurteil'),5);});this.spaeter(1700,zeig);
  },
  // Raum: einmal gemalt. Ziegelwand, Mondlicht durch eine Jalousie von links oben, Dielenboden
  raum(c){
    c=c||$('imp-raum');if(!Regung.geht(c)||c.dataset.da)return;c.dataset.da='1';const W=c.width=720,H=c.height=540,x=c.getContext('2d');let s=11;const z=()=>(s=(s*16807)%2147483647)/2147483647;
    let g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,'#1c1d3a');g.addColorStop(1,'#12122a');x.fillStyle=g;x.fillRect(0,0,W,H);
    for(let r=0;r<19;r++)for(let k=-1;k<13;k++){x.fillStyle=z()<0.5?'rgba(120,120,190,'+z()*0.07+')':'rgba(4,4,14,'+z()*0.22+')';x.fillRect(k*60+(r%2)*30+1.5,r*24+1.5,57,21);}
    x.save();x.transform(1,0.16,-0.28,1,150,20);for(let i=0;i<9;i++){x.fillStyle='rgba(150,180,255,'+(0.11-i*0.006)+')';x.fillRect(20,i*27,205,14);}x.fillStyle='rgba(18,18,42,.75)';x.fillRect(118,-6,7,250);x.restore();
    g=x.createLinearGradient(0,448,0,H);g.addColorStop(0,'#241a26');g.addColorStop(1,'#120d18');x.fillStyle=g;x.fillRect(0,448,W,92);
    x.fillStyle='rgba(0,0,0,.55)';x.fillRect(0,444,W,5);for(let i=-8;i<=8;i++){x.strokeStyle='rgba(0,0,0,.4)';x.lineWidth=1.5;x.beginPath();x.moveTo(360+i*62,449);x.lineTo(360+i*110,H);x.stroke();}
    g=x.createRadialGradient(360,250,120,360,270,480);g.addColorStop(0,'rgba(4,4,14,0)');g.addColorStop(1,'rgba(4,4,14,.8)');x.fillStyle=g;x.fillRect(0,0,W,H);
  },
  onSnap(){this.adopt();this.leite();this.render();},
  onLeave(jid){
    if(jid===this.impJid&&isHost){const h=this.hg();
      if(h&&h.ph!=='end'){toast('Der Imposter hat den Raum verlassen!');publishG({...myG,ph:'end',res:null,impN:this._namen[jid]||''});}}   // v16.87: impN neben res, ältere Gäste lesen es nicht
    this._wahlSig='';this.render();
  },
  destroy(){this.regieAus();this.licht('');clearInterval(this.loop);this.loop=0;clearTimeout(this._tipp);
    ['imp-card','imp-peek','imp-resolve','imp-wahl'].forEach(id=>{$(id).style.display='none';});}
};
$('imp-ok').onclick=()=>gImp.ok();
$('imp-card').onclick=()=>{                            // v10.7: Tap deckt die eigene Karte auf
  if(gameId!=='imp'||gImp.myOk||gImp.revealed)return;
  gImp.revealed=true;gImp.render();gImp.ton('karte',{sonst:()=>Klang.karte()});Regung.los($('imp-card'),'drehen');
};
$('imp-resolve').onclick=()=>gImp.resolve();
(function(){                                           // 👁 Halteknopf (Touch + Maus)
  const b=$('imp-peek');
  const dn=e=>{e.preventDefault();if(gameId==='imp')gImp.peek(true);};
  const up=()=>{if(gameId==='imp'&&gImp.myOk&&gImp._haelt)gImp.peek(false);};
  b.addEventListener('pointerdown',dn);
  b.addEventListener('pointerup',up);
  b.addEventListener('pointerleave',up);
  b.addEventListener('pointercancel',up);
})();

registerGame('imp',gImp);
