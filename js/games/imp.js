/* ════════════ IMPOSTER (3–8 · poll-fähig) ══════════════════════════
   NUR die Rollenverteilung ist digital — das Spiel selbst läuft MÜNDLICH
   im Raum (Hinweise, Verdächtigen, Abstimmen: die Kinder unter sich).
   Ablauf: Karte ansehen → „Verstanden" (Karte verschwindet — Sitznachbarn!)
   → 👁-Halteknopf zum Nachschauen → der Host löst am Ende auf.
   Rollen aus geteiltem Seed: jedes Gerät berechnet, zeigt nur die eigene. */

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
function impHash(n){let h=n|0;h=((h>>16)^h)*0x45d9f3b;h=((h>>16)^h)*0x45d9f3b;return Math.abs((h>>16)^h);}

const gImp={
  title:'🕵️ Imposter',
  gen:0,order:[],impJid:'',word:'',myOk:false,revealed:false,endShown:0,
  init(){
    // v10.5 MESSBEFUND: gen wurde lokal gezählt und JEDES Gerät fror die EIGENE
    // Reihenfolge ein — Rejoins hingen auf „Warte auf die Rollen", Spätbeitritte
    // konnten sogar einen anderen Imposter berechnen. Jetzt beides Host-autoritativ.
    this.myOk=false;this.revealed=false;this.order=[];this.impJid='';this.word='';
    if(isHost){
      this.gen++;
      const seed=1+Math.floor(Math.random()*1e9);
      const wi=Math.floor(Math.random()*IMP_WORDS.length);
      publishG({id:'imp',gen:this.gen,ph:'reveal',seed,wi,ord:orderIds().slice()});
    }else{this.gen=-1;publishG({id:'imp',gen:this.gen});}
    ['imp-card','imp-peek','imp-resolve'].forEach(id=>$(id).style.display='none');
    $('imp-msg').textContent='';
    this.render();
  },
  gOf(jid){const g=jid===myJid?myG:players[jid];
    return (g&&g.id==='imp'&&g.gen===this.gen)?g:null;},
  hg(){const g=isHost?myG:players['0'];                // Host-g OHNE gen-Schranke
    return (g&&g.id==='imp')?g:null;},
  adopt(){                                             // v10.5: gen vom Host übernehmen
    if(isHost)return;
    const h=this.hg();
    if(h&&this.gen!==h.gen){this.gen=h.gen;this.myOk=false;this.revealed=false;
      publishG({id:'imp',gen:this.gen});}
  },
  setup(){
    const h=this.hg();if(!h||!h.seed||!h.ord||!h.ord.length)return false;
    this.order=h.ord;                                  // Reihenfolge des HOSTS, nie die eigene
    this.impJid=this.order[impHash(h.seed)%this.order.length];
    this.word=IMP_WORDS[h.wi];
    return true;
  },
  amImp(){return myJid===this.impJid;},
  cardHTML(){
    return this.amImp()
      ?'<div style="font-size:15px;color:var(--muted)">Psst …</div><div class="impword" style="color:var(--b)">🕵️ DU bist der Imposter!</div><div style="font-size:14px;margin-top:8px;color:var(--muted)">Du kennst das Wort nicht. Rede mit, als wüsstest du es — und flieg nicht auf.</div>'
      :'<div style="font-size:15px;color:var(--muted)">Das Geheimwort:</div><div class="impword">'+this.word+'</div><div style="font-size:14px;margin-top:8px;color:var(--muted)">Einer von euch kennt es nicht …</div>';
  },
  rdyCount(){return roster.filter(([jid])=>{const g=this.gOf(jid);return g&&g.rdy===this.gen;}).length;},
  ok(){
    if(this.myOk)return;this.myOk=true;
    publishG({...myG,rdy:this.gen});
    this.render();
  },
  peek(showIt){                                        // Halteknopf: nur solange gedrückt
    $('imp-card').style.display=showIt?'block':'none';
    $('imp-ok').style.display='none';
  },
  resolve(){
    if(!isHost)return;
    publishG({...myG,ph:'end'});
  },
  render(){
    const h=this.hg();
    if(!h||!this.setup()){$('imp-msg').textContent='Warte auf die Rollen …';return;}
    if(h.ph==='end'){this.finish();return;}
    // v10.7: Karte startet VERDECKT — beim Eintritt stand die Rolle sofort offen
    // auf dem Bildschirm (Sitznachbarn lasen mit). Erst der Tap deckt auf.
    $('imp-cardtxt').innerHTML=(!this.myOk&&!this.revealed)
      ?'<div style="font-size:15px;color:var(--muted)">Deine geheime Karte</div><div class="impword">🂠</div><div style="font-size:14px;margin-top:8px;color:var(--muted)">Tippe auf die Karte, wenn niemand auf dein Gerät schaut.</div>'
      :this.cardHTML();
    if(!this.myOk){                                    // Phase 1: Karte ansehen
      $('imp-card').style.display='block';
      $('imp-ok').style.display=this.revealed?'block':'none';
      $('imp-peek').style.display='none';
      $('imp-msg').textContent=this.revealed?'Merk dir deine Karte — dann „Verstanden".':'';
    }else{                                             // Phase 2: mündlich besprechen
      $('imp-card').style.display='none';
      $('imp-peek').style.display='block';
      const n=this.rdyCount(),all=n>=roster.length;
      $('imp-msg').textContent=all
        ?'Besprecht euch! '+(isHost?'Du löst am Ende auf.':nameOf(this.order[0])+' löst am Ende auf.')
        :n+'/'+roster.length+' haben ihre Karte gesehen …';
      $('imp-resolve').style.display=(isHost&&all)?'block':'none';
    }
  },
  finish(){
    if(this.endShown===this.gen)return;this.endShown=this.gen;
    ['imp-card','imp-peek','imp-resolve'].forEach(id=>$(id).style.display='none');
    const impN=this.amImp()?'Du':nameOf(this.impJid);
    showOverlay('🔎 Auflösung',
      'Imposter war: '+impN+'\nDas Wort: „'+this.word+'"','🔁 Neues Wort!');
  },
  onSnap(){this.adopt();this.render();},
  onLeave(jid){
    if(jid===this.impJid&&isHost){const h=this.hg();
      if(h&&h.ph!=='end'){toast('Der Imposter hat den Raum verlassen!');publishG({...myG,ph:'end'});}}
    this.render();
  },
  destroy(){['imp-card','imp-peek','imp-resolve'].forEach(id=>$(id).style.display='none');}
};
$('imp-ok').onclick=()=>gImp.ok();
$('imp-card').onclick=()=>{                            // v10.7: Tap deckt die eigene Karte auf
  if(gameId!=='imp'||gImp.myOk||gImp.revealed)return;
  gImp.revealed=true;gImp.render();Klang.karte();
};
$('imp-resolve').onclick=()=>gImp.resolve();
(function(){                                           // 👁 Halteknopf (Touch + Maus)
  const b=$('imp-peek');
  const dn=e=>{e.preventDefault();if(gameId==='imp')gImp.peek(true);};
  const up=()=>{if(gameId==='imp'&&gImp.myOk)gImp.peek(false);};
  b.addEventListener('pointerdown',dn);
  b.addEventListener('pointerup',up);
  b.addEventListener('pointerleave',up);
  b.addEventListener('pointercancel',up);
})();

registerGame('imp',gImp);
