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
   von selbst. Gleichstand gibt einmal eine Stichwahl (stich = Namen, Stimme in s2). Alle neuen Felder dürfen fehlen. */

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

const gImp={
  buehne:'form',title:'🕵️ Imposter',
  gen:0,order:[],impJid:'',word:null,myOk:false,revealed:false,endShown:0,loop:0,_wahlSig:'',_ratSig:'',_tipp:0,_alle:0,_namen:{},_seit:0,_wenig:0,_haelt:false,_dran:'',benutzt:[],
  init(){
    // v10.5 MESSBEFUND: gen wurde lokal gezählt und JEDES Gerät fror die EIGENE
    // Reihenfolge ein — Rejoins hingen auf „Warte auf die Rollen", Spätbeitritte
    // konnten sogar einen anderen Imposter berechnen. Jetzt beides Host-autoritativ.
    this.myOk=false;this.revealed=false;this.order=[];this.impJid='';this.word=null;
    this._wahlSig='';this._ratSig='';this._alle=0;this._seit=0;this._wenig=0;this._haelt=false;this._dran='';clearTimeout(this._tipp);
    if(isHost){
      this.gen++;
      const seed=1+Math.floor(Math.random()*1e9);
      // kein Wort zweimal, solange der Raum spielt
      if(this.benutzt.length>=IMP_WORDS.length)this.benutzt=[];
      const frei=IMP_WORDS.map((w,i)=>i).filter(i=>!this.benutzt.includes(i)),wi=frei[Math.floor(Math.random()*frei.length)];
      this.benutzt.push(wi);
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
      ?'<div class="impklein">Psst …</div><div class="impword" style="color:var(--b)">Du bist der Imposter!</div><div class="impklein">Du kennst das Wort nicht. Rede mit, als wüsstest du es.</div>'
      :'<div class="impklein">Das Geheimwort</div><div class="impword">'+this.word+'</div><div class="impklein">Einer von euch kennt es nicht.</div>';
  },
  rdyCount(){return this.dabei().filter(jid=>{const g=this.gOf(jid);return g&&g.rdy===this.gen;}).length;},   // v16.87: nur wer in der Partie ist
  ok(){
    if(this.myOk)return;this.myOk=true;
    publishG({...myG,rdy:this.gen});
    this.render();
  },
  peek(showIt){                                        // Halteknopf: nur solange gedrückt
    if(showIt){if(!this.setup()||!this.order.includes(myJid))return;$('imp-cardtxt').innerHTML=this.cardHTML();}   // frisch: nach dem Neuladen war sie leer
    this._haelt=!!showIt;$('imp-card').classList.remove('zu');$('imp-card').classList.toggle('blick',!!showIt);
    $('imp-card').style.display=showIt?'block':'none';
    $('imp-ok').style.display='none';
  },
  // ── Reden: einer nach dem anderen ──
  // Reihenfolge wie die Spielerliste, der Anfang ist gelost (auf allen Geräten gleich, hat nichts mit der Rolle zu tun)
  reihe(){const h=this.hg(),n=this.order.length,a=h?impHash(h.seed+7)%n:0;return this.order.slice(a).concat(this.order.slice(0,a));},
  naechster(){                                         // Host: weiter zum nächsten Kind, das im Spiel ist
    const h=this.hg();if(!isHost||!h||h.ph!=='reveal')return;
    const q=this.reihe(),d=this.dabei();if(!d.length)return;
    let i=h.wer?q.indexOf(h.wer):-1,rd=h.rd||1;
    for(let k=0;k<q.length;k++){i++;if(i>=q.length){i=0;rd++;}if(d.includes(q[i]))break;}
    publishG({...myG,wer:q[i],rd,sn:(h.sn||0)+1});
  },
  gesagt(){const h=this.hg();if(!h||h.ph!=='reveal'||h.wer!==myJid)return;Klang.tipp();
    if(isHost)this.naechster();else{publishG({...myG,sg:h.sn});this._wahlSig='';this.render();}},
  bereit(){const n=this.rdyCount(),m=this.dabei().length;return n>=m||(n>=3&&this._seit>0&&now()-this._seit>=IMP_KARTE);},
  fehlen(l){const n=l.slice(0,3).map(j=>j===myJid?'du':nameOf(j));return n.join(', ')+(l.length>3?' und '+(l.length-3)+' mehr':'');},
  // ── Abstimmung ──
  wahl(){const h=this.hg(),d=this.dabei(),s=h&&h.stich;return s?d.filter(j=>s.includes(j)):d;},   // wer wählbar ist
  stimmeVon(j){const g=this.gOf(j),h=this.hg();if(!g)return null;
    const s=h&&h.stich?(g.s2||(g.f?null:g.st)):g.st;   // Stichwahl: neue Stimme; Geräte ohne f (alte Fassung) kennen nur st
    return typeof s==='string'&&s!==j&&this.wahl().includes(s)?s:null;},
  stimmen(){return this.dabei().filter(j=>this.stimmeVon(j)).length;},
  waehle(j){
    const h=this.hg();if(!h||h.ph!=='vote'||j===myJid||!this.dabei().includes(myJid)||!this.wahl().includes(j))return;
    publishG({...myG,f:1,...(h.stich?{s2:j}:{st:j})});Klang.tipp();this._wahlSig='';this.render();
  },
  resolve(){                                           // Host: Abstimmung beginnt (Knopf „Abstimmen“)
    if(!isHost)return;const h=this.hg();if(!h||h.ph!=='reveal')return;
    publishG({...myG,ph:'vote',tv:now(),vbis:now()+IMP_WAHL,wer:null});
  },
  schliessen(){                                        // Host: zählen, nur das Ergebnis festhalten (keine Liste, wer wen wählte)
    const h=this.hg();if(!isHost||!h||h.ph!=='vote')return;
    const n={};this.dabei().forEach(j=>{const s=this.stimmeVon(j);if(s)n[s]=(n[s]||0)+1;});
    const max=Math.max(0,...Object.values(n)),top=Object.keys(n).filter(j=>n[j]===max);
    if(max>0&&top.length>1&&!h.stich){this._alle=0;publishG({...myG,f:1,s2:null,stich:top,vbis:now()+IMP_STICH});return;}   // Gleichstand: einmal Stichwahl
    const eins=max>0&&top.length===1?top[0]:null;     // wieder Gleichstand oder keine Stimme: niemand ist enttarnt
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
    const h=this.hg();if(!h)return;
    const bis=h.ph==='rat'?h.rbis:h.ph==='vote'?h.vbis:0,u=bis&&$('imp-uhr');
    if(u){const s=Math.max(0,Math.min(60,Math.ceil((bis-now())/1000)));u.textContent='Noch '+s+' s';u.classList.toggle('knapp',s<=10);}
  },
  render(){
    const h=this.hg();
    if(!h||!this.setup()){$('imp-msg').textContent='Warte auf die Rollen …';return;}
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
      $('imp-msg').textContent='';
    }else{                                             // Phase 2: mündlich besprechen
      if(!this._haelt)$('imp-card').style.display='none';
      $('imp-peek').style.display='block';
      if(h.wer){this.redeZeichnen(h);return;}
      const n=this.rdyCount(),m=this.dabei().length,all=n>=m,ohne=this.dabei().filter(j=>{const g=this.gOf(j);return !(g&&g.rdy===this.gen);});
      $('imp-msg').textContent=all
        ?'Besprecht euch! '+(isHost?'Du startest die Abstimmung.':nameOf(this.order[0])+' startet die Abstimmung.')
        :'Es fehlt noch: '+this.fehlen(ohne)+'.';
      $('imp-resolve').style.display=(isHost&&all)?'block':'none';
    }
  },
  redeZeichnen(h){
    const ich=h.wer===myJid,g=this.gOf(myJid),fertig=ich&&!isHost&&g&&g.sg===h.sn,d=this.dabei(),q=this.reihe().filter(j=>d.includes(j)),da=q.indexOf(h.wer);
    $('imp-resolve').style.display=isHost?'block':'none';$('imp-resolve').classList.toggle('still',h.rd<=2);$('imp-msg').textContent='';
    const sig=['r',h.gen,h.sn,q.join(','),fertig].join('|');if(sig===this._wahlSig)return;this._wahlSig=sig;
    if(this._dran!==h.gen+'|'+h.sn){this._dran=h.gen+'|'+h.sn;if(ich)Klang.zug();}
    const w=$('imp-wahl'),n=esc(nameOf(h.wer));w.style.display='flex';
    w.innerHTML='<div class="impfrage gross">'+(ich?'Du bist dran!':n+' ist dran')+'</div>'
      +'<div class="impstand">'+(h.rd>2?'Zwei Runden sind um. '+(isHost?'Stimmt ab, wenn ihr so weit seid.':esc(nameOf('0'))+' startet die Abstimmung.')
        :ich?'Sag ein Wort, das passt. Verrate das Geheimwort nicht.':'Hör gut zu: Kennt '+n+' das Geheimwort?')+'</div>'
      +'<div class="impreihe">'+q.map((j,i)=>'<span class="impkind'+(j===h.wer?' dran':i<da?' war':'')+'"><span class="cd" style="background:'+colorOf(j)+'"></span>'+(j===myJid?'Du':esc(nameOf(j)))+'</span>').join('')+'</div>'
      +(ich&&!fertig?'<button type="button" class="btn btn-a" id="imp-gesagt">Gesagt ✓</button>':isHost?'<button type="button" class="btn btn-ghost" id="imp-weiter">'+n+' überspringen</button>':'');
    const a=$('imp-gesagt'),b=$('imp-weiter');if(ich&&a)a.onclick=()=>this.gesagt();if(!ich&&b)b.onclick=()=>this.naechster();
  },
  wahlZeichnen(h){
    if(!this._haelt)$('imp-card').style.display='none';
    if(!this.myOk){this.myOk=true;}   // Abstimmung beginnt: Karte zu, Nachschauen bleibt
    $('imp-resolve').style.display='none';
    const d=this.dabei(),ich=d.includes(myJid),mein=this.stimmeVon(myJid),n=this.stimmen(),ohne=d.filter(j=>!this.stimmeVon(j)),kann=this.wahl();
    $('imp-peek').style.display=ich?'block':'none';
    const sig=[h.gen,d.join(','),mein,ohne.join(','),h.stich||''].join('|');
    if(sig===this._wahlSig)return;this._wahlSig=sig;
    const art=h.gen+(h.stich?'s':'v');if(this._dran!==art){this._dran=art;Klang.countdown(true);}
    const w=$('imp-wahl');w.style.display='flex';
    w.innerHTML='<div class="impfrage gross">'+(h.stich?'Stichwahl: Wer ist es?':'Wer ist der Imposter?')+'</div>'
      +(h.stich?'<div class="impstand">Die Stimmen waren gleich verteilt.</div>':'')
      +(ich?'<div class="impnamen">'+kann.filter(j=>j!==myJid).map(j=>'<button type="button" class="impname'+(mein===j?' an':'')+'" data-j="'+esc(j)+'" aria-pressed="'+(mein===j)+'">'
        +'<span class="cd" style="background:'+colorOf(j)+'"></span>'+esc(nameOf(j))+'</button>').join('')+'</div>':'')
      +'<div class="impstand">'+(n>=d.length?'Alle haben gewählt.':'Es fehlt noch: '+esc(this.fehlen(ohne))+'.')+'</div>'+(h.vbis?'<div class="impstand impuhr" id="imp-uhr"></div>':'')
      +(isHost?'<button class="btn btn-c" id="imp-zu" style="max-width:280px">Abstimmung schließen</button>':'');
    w.querySelectorAll('.impname').forEach(b=>b.onclick=()=>this.waehle(b.dataset.j));
    const z=$('imp-zu');if(z)z.onclick=()=>this.schliessen();
    $('imp-msg').textContent=!ich?'Die anderen stimmen ab.':mein?'Du kannst noch wechseln.':'';
    this.takt(true);
  },
  ratZeichnen(h){
    ['imp-card','imp-peek','imp-resolve'].forEach(id=>$(id).style.display='none');
    const sig=[h.gen,h.rbis,this.amImp()].join('|');
    if(sig===this._ratSig)return;this._ratSig=sig;
    const e=h.erg||{},w=$('imp-wahl');w.style.display='flex';
    const impN=this.amImp()?'Du':esc(e.impN||nameOf(this.impJid));
    w.innerHTML='<div class="impstand">'+(e.top?'Die meisten Stimmen: '+(e.top===myJid?'Du':esc(e.topN||nameOf(e.top)))+'.':'')+'</div>'
      +'<div class="impfrage gross">'+(this.amImp()?'Du bist enttarnt!':impN+' ist der Imposter.')+'</div>'
      +(this.amImp()
        ?'<div class="impstand">Welches Wort war es?</div><div class="imprat"><input type="text" id="imp-rat-in" maxlength="30" autocomplete="off" autocapitalize="words" spellcheck="false" placeholder="Das Wort …">'
          +'<button class="btn btn-a" id="imp-rat-ok">Raten</button></div>'
        :'<div class="impstand">'+impN+' rät das Wort …</div>')
      +'<div class="impstand impuhr" id="imp-uhr"></div>';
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
      showOverlay('🔎 Auflösung',(h.wenig?'Ihr seid nur noch zu zweit.\n':'')+(ich?'Du warst der Imposter.':'Imposter war: '+impN)+'\nDas Wort: „'+wort+'“','🔁 Neues Wort!');return;}
    const impGew=e.sieger==='imp';
    const titel=ich?(impGew?(e.grund==='erraten'?'🏆 Du hast das Wort erraten!':'🏆 Du bleibst unentdeckt!'):'✨ Die Gruppe gewinnt!')
      :(impGew?'✨ Der Imposter gewinnt!':'🏆 Die Gruppe gewinnt!');
    const z=[];
    z.push(e.top?'Die meisten Stimmen: '+(e.top===myJid?'Du':(e.topN||nameOf(e.top)))+'.':e.gleich?'Auch die Stichwahl endete gleich.':'Niemand hat gewählt.');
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
  const up=()=>{if(gameId==='imp'&&gImp.myOk&&gImp._haelt)gImp.peek(false);};
  b.addEventListener('pointerdown',dn);
  b.addEventListener('pointerup',up);
  b.addEventListener('pointerleave',up);
  b.addEventListener('pointercancel',up);
})();

registerGame('imp',gImp);
