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
   'rat' als „Besprecht euch!“ und die Auflösung wie bisher (ph 'end', seed, wi, ord bleiben gleich benannt). */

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

const gImp={
  buehne:'form',title:'🕵️ Imposter',
  gen:0,order:[],impJid:'',word:null,myOk:false,revealed:false,endShown:0,loop:0,_wahlSig:'',_ratSig:'',_tipp:0,_alle:0,_namen:{},
  init(){
    // v10.5 MESSBEFUND: gen wurde lokal gezählt und JEDES Gerät fror die EIGENE
    // Reihenfolge ein — Rejoins hingen auf „Warte auf die Rollen", Spätbeitritte
    // konnten sogar einen anderen Imposter berechnen. Jetzt beides Host-autoritativ.
    this.myOk=false;this.revealed=false;this.order=[];this.impJid='';this.word=null;
    this._wahlSig='';this._ratSig='';this._alle=0;clearTimeout(this._tipp);
    if(isHost){
      this.gen++;
      const seed=1+Math.floor(Math.random()*1e9);
      const wi=Math.floor(Math.random()*IMP_WORDS.length);
      publishG({id:'imp',gen:this.gen,ph:'reveal',seed,wi,ord:orderIds().slice()});
    }else{this.gen=-1;publishG({id:'imp',gen:this.gen});}
    ['imp-card','imp-peek','imp-resolve','imp-wahl'].forEach(id=>{$(id).style.display='none';});
    $('imp-msg').textContent='';
    clearInterval(this.loop);this.loop=setInterval(()=>this.takt(),500);
    this.render();
  },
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
    this.impJid=this.order[impHash(h.seed)%this.order.length];
    this.word=this.amImp()?null:IMP_WORDS[h.wi];       // v16.84: das Gerät des Imposters setzt das Wort nie
    roster.forEach(([j,n])=>{if(this.order.includes(j))this._namen[j]=n;});   // v16.87 (Befund 9): der Name bleibt, wenn das Kind geht
    return true;
  },
  amImp(){return myJid===this.impJid;},
  // Wer mitspielt: Host-Reihenfolge, noch im Raum und im Imposter (v16.87, Befund 1: ein Gerät im Menü sperrt nichts).
  // Die Partie-Nummer zählt hier nicht: Ein Gast, der gerade erst übernimmt, meldet gen -1 oder die alte.
  dabei(){return this.order.filter(j=>roster.some(r=>r[0]===j)&&this.imSpiel(j));},
  imSpiel(j){const g=j===myJid?myG:players[j];return !!(g&&g.id==='imp');},
  cardHTML(){
    return this.amImp()
      ?'<div style="font-size:15px;color:var(--muted)">Psst …</div><div class="impword" style="color:var(--b)">🕵️ DU bist der Imposter!</div><div style="font-size:14px;margin-top:8px;color:var(--muted)">Du kennst das Wort nicht. Rede mit, als wüsstest du es — und flieg nicht auf.</div>'
      :'<div style="font-size:15px;color:var(--muted)">Das Geheimwort:</div><div class="impword">'+this.word+'</div><div style="font-size:14px;margin-top:8px;color:var(--muted)">Einer von euch kennt es nicht …</div>';
  },
  rdyCount(){return this.dabei().filter(jid=>{const g=this.gOf(jid);return g&&g.rdy===this.gen;}).length;},   // v16.87: nur wer in der Partie ist
  ok(){
    if(this.myOk)return;this.myOk=true;
    publishG({...myG,rdy:this.gen});
    this.render();
  },
  peek(showIt){                                        // Halteknopf: nur solange gedrückt
    $('imp-card').style.display=showIt?'block':'none';
    $('imp-ok').style.display='none';
  },
  // ── Abstimmung ──
  stimmeVon(j){const g=this.gOf(j),d=this.dabei();return g&&typeof g.st==='string'&&g.st!==j&&d.includes(g.st)?g.st:null;},
  stimmen(){return this.dabei().filter(j=>this.stimmeVon(j)).length;},
  waehle(j){
    const h=this.hg();if(!h||h.ph!=='vote'||j===myJid||!this.dabei().includes(myJid)||!this.dabei().includes(j))return;
    publishG({...myG,st:j});Klang.tipp();this._wahlSig='';this.render();
  },
  resolve(){                                           // Host: Abstimmung beginnt (Knopf „Abstimmen“)
    if(!isHost)return;const h=this.hg();if(!h||h.ph!=='reveal')return;
    publishG({...myG,ph:'vote',tv:now()});
  },
  schliessen(){                                        // Host: zählen, nur das Ergebnis festhalten (keine Liste, wer wen wählte)
    const h=this.hg();if(!isHost||!h||h.ph!=='vote')return;
    const n={};this.dabei().forEach(j=>{const s=this.stimmeVon(j);if(s)n[s]=(n[s]||0)+1;});
    const max=Math.max(0,...Object.values(n)),top=Object.keys(n).filter(j=>n[j]===max);
    const eins=max>0&&top.length===1?top[0]:null;     // Gleichstand oder keine Stimme: niemand ist enttarnt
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
    if(fertig){i.disabled=true;const b=$('imp-rat-ok');if(b)b.disabled=true;Klang.tipp();}
  },
  urteil(e){
    const h=this.hg();if(!isHost||!h||h.ph==='end')return;
    publishG({...myG,ph:'end',res:e});
  },
  leite(){                                             // Host, im Takt und bei jedem Schnappschuss
    const h=this.hg();if(!isHost||!h||h.gen!==this.gen)return;const t=now();
    if(h.ph==='vote'){
      const d=this.dabei(),alle=d.length>0&&this.stimmen()>=d.length;
      if(!alle)this._alle=0;else if(!this._alle)this._alle=t;
      if(this._alle&&t-this._alle>=IMP_ALLE)this.schliessen();
    }else if(h.ph==='rat'){
      const g=this.gOf(this.impJid);
      if((g&&g.ratF)||t>=h.rbis+IMP_ZU){              // Frist plus Sammelzeit: der letzte Stand kommt auch über den ruhigen Weg an
        const rat=g&&typeof g.rat==='string'?g.rat.slice(0,30):'';
        const ok=impPasst(rat,IMP_WORDS[h.wi]);
        this.urteil({...h.erg,rat,sieger:ok?'imp':'gruppe',grund:ok?'erraten':'falsch'});
      }
    }
  },
  takt(){
    if(gameId!=='imp')return;
    this.leite();
    const h=this.hg();if(!h)return;
    if(h.ph==='rat'){const u=$('imp-uhr');if(u)u.textContent='Noch '+Math.max(0,Math.ceil((h.rbis-now())/1000))+' s';}
  },
  render(){
    const h=this.hg();
    if(!h||!this.setup()){$('imp-msg').textContent='Warte auf die Rollen …';return;}
    if(h.ph==='end'){this.finish();return;}
    if(h.ph==='vote'){this.wahlZeichnen(h);return;}
    if(h.ph==='rat'){this.ratZeichnen(h);return;}
    $('imp-wahl').style.display='none';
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
      const n=this.rdyCount(),m=this.dabei().length,all=n>=m;
      $('imp-msg').textContent=all
        ?'Besprecht euch! '+(isHost?'Du startest die Abstimmung.':nameOf(this.order[0])+' startet die Abstimmung.')
        :n+'/'+m+' haben ihre Karte gesehen …';
      $('imp-resolve').style.display=(isHost&&all)?'block':'none';
    }
  },
  wahlZeichnen(h){
    if(!this.myOk){this.myOk=true;$('imp-card').style.display='none';}   // Abstimmung beginnt: Karte zu, Nachschauen bleibt
    $('imp-resolve').style.display='none';$('imp-peek').style.display='block';
    const d=this.dabei(),ich=d.includes(myJid),mein=this.stimmeVon(myJid),n=this.stimmen();
    const sig=[h.gen,d.join(','),mein,n].join('|');
    if(sig===this._wahlSig)return;this._wahlSig=sig;
    const w=$('imp-wahl');w.style.display='flex';
    w.innerHTML='<div class="impfrage">Wer ist der Imposter?</div>'
      +(ich?'<div class="impnamen">'+d.filter(j=>j!==myJid).map(j=>'<button type="button" class="impname'+(mein===j?' an':'')+'" data-j="'+esc(j)+'" aria-pressed="'+(mein===j)+'">'
        +'<span class="cd" style="background:'+colorOf(j)+'"></span>'+esc(nameOf(j))+'</button>').join('')+'</div>':'')
      +'<div class="impstand">'+(n>=d.length?'Alle haben gewählt.':n+' von '+d.length+' haben gewählt.')+'</div>'
      +(isHost?'<button class="btn btn-c" id="imp-zu" style="max-width:280px">Abstimmung schließen</button>':'');
    w.querySelectorAll('.impname').forEach(b=>b.onclick=()=>this.waehle(b.dataset.j));
    const z=$('imp-zu');if(z)z.onclick=()=>this.schliessen();
    $('imp-msg').textContent=!ich?'Die anderen stimmen ab.':mein?'Du kannst noch wechseln.':'';
  },
  ratZeichnen(h){
    ['imp-card','imp-peek','imp-resolve'].forEach(id=>$(id).style.display='none');
    const sig=[h.gen,h.rbis,this.amImp()].join('|');
    if(sig===this._ratSig)return;this._ratSig=sig;
    const e=h.erg||{},w=$('imp-wahl');w.style.display='flex';
    const impN=this.amImp()?'Du':esc(e.impN||nameOf(this.impJid));
    w.innerHTML='<div class="impstand">'+(e.top?'Die meisten Stimmen: '+(e.top===myJid?'Du':esc(e.topN||nameOf(e.top)))+'.':'')+'</div>'
      +'<div class="impfrage">'+(this.amImp()?'Du bist enttarnt!':impN+' ist der Imposter.')+'</div>'
      +(this.amImp()
        ?'<div class="impstand">Welches Wort war es?</div><div class="imprat"><input type="text" id="imp-rat-in" maxlength="30" autocomplete="off" autocapitalize="words" spellcheck="false" placeholder="Das Wort …">'
          +'<button class="btn btn-a" id="imp-rat-ok">Raten</button></div>'
        :'<div class="impstand">'+impN+' rät das Wort …</div>')
      +'<div class="impstand" id="imp-uhr"></div>';
    $('imp-msg').textContent='';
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
    const e=h.res,wort=IMP_WORDS[h.wi];
    const ich=this.amImp(),impN=ich?'Du':(e&&e.impN)||h.impN||this._namen[this.impJid]||nameOf(this.impJid);
    if(!e){                                            // älterer Gastgeber oder Imposter gegangen: Auflösung wie bisher
      showOverlay('🔎 Auflösung','Imposter war: '+impN+'\nDas Wort: „'+wort+'"','🔁 Neues Wort!');return;}
    const impGew=e.sieger==='imp';
    const titel=ich?(impGew?(e.grund==='erraten'?'🏆 Du hast das Wort erraten!':'🏆 Du bleibst unentdeckt!'):'✨ Die Gruppe gewinnt!')
      :(impGew?'✨ Der Imposter gewinnt!':'🏆 Die Gruppe gewinnt!');
    const z=[];
    z.push(e.top?'Die meisten Stimmen: '+(e.top===myJid?'Du':(e.topN||nameOf(e.top)))+'.':e.gleich?'Die Stimmen waren gleich verteilt.':'Niemand hat gewählt.');
    z.push((ich?'Du warst':impN+' war')+' der Imposter.');
    if(e.grund!=='unentdeckt')z.push('Geraten: „'+(e.rat||'…')+'“');
    z.push('Das Wort: „'+wort+'“');
    const gruppe=this.order.filter(j=>j!==this.impJid);
    showOverlay(titel,z.join('\n'),'🔁 Neues Wort!',{art:(impGew===ich)?'sieg':'andere',gewinner:impGew?[this.impJid]:gruppe,runde:'imp'+h.seed});   // v16.87: Seed, wie oben
  },
  onSnap(){this.adopt();this.leite();this.render();},
  onLeave(jid){
    if(jid===this.impJid&&isHost){const h=this.hg();
      if(h&&h.ph!=='end'){toast('Der Imposter hat den Raum verlassen!');publishG({...myG,ph:'end',res:null,impN:this._namen[jid]||''});}}   // v16.87: impN neben res, ältere Gäste lesen es nicht
    this._wahlSig='';this.render();
  },
  destroy(){clearInterval(this.loop);this.loop=0;clearTimeout(this._tipp);
    ['imp-card','imp-peek','imp-resolve','imp-wahl'].forEach(id=>{$(id).style.display='none';});}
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
