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
   greifen immer. */
const WJ_RUNDEN=3,WJ_ZEIT=75000,WJ_NACH=10000,WJ_ZU=4000,WJ_PRUEF=25000;   // WJ_ZEIT/WJ_PRUEF: Rückfall für einen älteren Gastgeber
const WJ_JE_KAT=20000,WJ_PRUEF_JE_KAT=6500,WJ_KAT_MIN=2;
const WJ_BUCHST='ABDEFGHKLMNPRSTW';
const WJ_KAT=['Tier','Stadt','Land','Vorname','Essen & Trinken','Beruf','Pflanze','Sportart','Ding im Haus'];
const WJ_VORWAHL=['Tier','Stadt','Vorname','Essen & Trinken'];
function wjZeit(L){return (L&&L.zeit)||WJ_ZEIT;}
function wjPruefZeit(n){return Math.max(WJ_PRUEF,n*WJ_PRUEF_JE_KAT);}
// Wortschatz des Bots (und nur für ihn) — die Gruppe prüft, nicht diese Liste
const WJ_LEX={
  'Tier':'Affe Bär Dachs Esel Fuchs Gans Hase Katze Löwe Maus Nashorn Pferd Rabe Schaf Tiger Wolf Ameise Biber Delfin Eule Frosch Giraffe Hund Kuh Lama Möwe Nilpferd Pinguin Robbe Schwein Taube Wal',
  'Stadt':'Aachen Berlin Dortmund Essen Frankfurt Göttingen Hagen Köln Leipzig München Neuss Paris Rom Stuttgart Trier Wien Augsburg Bochum Dresden Erfurt Freiburg Gera Hamburg Kassel Lübeck Mainz Nürnberg Potsdam Regensburg Siegen Tokio Witten',
  'Land':'Albanien Belgien Dänemark Estland Frankreich Griechenland Hongkong Kanada Lettland Mexiko Norwegen Polen Rumänien Spanien Türkei Ägypten Brasilien Deutschland England Finnland Ghana Haiti Kenia Litauen Marokko Nepal Peru Russland Schweden Tunesien Wales',
  'Vorname':'Anna Ben David Emma Finn Greta Hannah Kai Lena Mia Noah Paul Rosa Sara Tom Wilma Ali Bea Dana Elif Felix Gül Hugo Kemal Lukas Mehmet Nora Pia Rami Selin Tim Willi',
  'Essen & Trinken':'Apfel Brot Dattel Eis Fisch Gurke Honig Käse Limo Milch Nudeln Pizza Reis Suppe Tee Wasser Ananas Banane Döner Erbsen Feige Gulasch Hirse Kakao Linsen Mango Nuss Pommes Rosinen Salat Tomate Waffel',
  'Beruf':'Arzt Bäcker Dachdecker Elektriker Friseur Gärtner Hausmeister Koch Lehrer Maler Notar Pilot Richter Schreiner Tischler Winzer Anwalt Bauer Designer Erzieher Fahrer Goldschmied Hebamme Kellner Lokführer Maurer Optiker Polizist Reporter Sänger Tierarzt Weber',
  'Pflanze':'Ahorn Birke Distel Efeu Farn Gras Hafer Kaktus Linde Mais Nelke Palme Rose Sonnenblume Tanne Weide Aloe Buche Dahlie Eiche Flieder Ginster Hasel Klee Lilie Minze Narzisse Petersilie Rhabarber Salbei Tulpe Weizen',
  'Sportart':'Angeln Boxen Darts Eishockey Fußball Golf Handball Karate Laufen Minigolf Netzball Polo Reiten Schwimmen Tennis Wandern Aerobic Badminton Dressur Eiskunstlauf Fechten Gymnastik Hockey Kanu Leichtathletik Marathon Parkour Rudern Segeln Turnen Wasserball',
  'Ding im Haus':'Aschenbecher Bett Dusche Eimer Fernseher Gabel Herd Kissen Lampe Messer Nagel Pfanne Regal Sofa Tisch Waschmaschine Abfluss Besen Decke Eierbecher Fenster Gardine Hammer Kühlschrank Löffel Mixer Nachttisch Pinsel Radio Spiegel Teller Wecker'
};
function wjNorm(t){return String(t||'').trim().toLowerCase().replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss').replace(/[^a-z]/g,'');}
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
const gWort={
  buehne:'form',title:'🔤 Wortjagd',
  L:null,gen:0,loop:0,eigen:null,_ph:'',_r:0,_ende:false,_tipp:0,
  leiter(){const g=isHost?this.L:players['0'];return (g&&g.id==='wort'&&g.gen===this.gen)?g:null;},
  init(){
    this.gen=spielGen();this._ph='';this._r=0;this._ende=false;this._wahlSig='';this.eigen={r:0,ant:['','','',''],fertig:false,zw:[]};
    if(isHost){const kat=(this._kat||WJ_VORWAHL).slice();   // Rückspiel: die letzte Auswahl ist vorgewählt
      this.L={id:'wort',gen:this.gen,r:0,phase:'wahl',t:now(),pkt:{},kat,zeit:kat.length*WJ_JE_KAT,erst:1};publishG(this.L);}
    else this.senden();
    $('wj-kopf').textContent='';$('wj-info').textContent='Gleich geht es los …';
    $('wj-felder').innerHTML='';$('wj-pruef').innerHTML='';$('wj-fertig').style.display='none';
    clearInterval(this.loop);this.loop=setInterval(()=>this.takt(),200);
  },
  senden(){if(!isHost)publishG({id:'wort',gen:this.gen,...this.eigen});},
  takt(){if(isHost)this.leite();this.folge();},
  // ── Host ──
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
    let ids=[];try{ids=this.dabei();}catch(e){ids=[myJid];}
    if(L.phase==='spiel'){
      let alle=false;
      try{                                             // Gast-Zustände können falsch getypt sein: Zeitablauf greift immer
        this.festhalten(ids);
        if(!L.stopp){const f=ids.find(j=>this.istFertig(j));if(f){L.stopp=t;L.stopper=f;publishG({...L});}}
        alle=ids.every(j=>this.istFertig(j));
      }catch(e){clog('wort leite',e&&e.message);}
      const ende=L.stopp?L.stopp+WJ_NACH:L.t+wjZeit(L);
      if(t>=ende||alle){L.phase='zu';L.t=t;publishG({...L});}
      return;
    }
    if(L.phase==='zu'){
      try{this.festhalten(ids);}catch(e){clog('wort leite',e&&e.message);}
      if(t-L.t<=WJ_ZU)return;
      L.antw={};ids.forEach(j=>{let a=[];
        try{const b=this.beitrag(j),f=this._fest&&this._fest.a[j];a=f||(b&&Array.isArray(b.ant)?b.ant:[]);}catch(e){}
        L.antw[j]=L.kat.map((_,k)=>typeof a[k]==='string'?a[k].slice(0,24):'');});   // a = Stand beim Tipp
      L.zw={};L.phase='pruef';L.t=t;publishG({...L});return;
    }
    if(L.phase==='pruef'){
      try{
        const zw=this.zweifelSammeln(L,ids);
        if(JSON.stringify(zw)!==JSON.stringify(L.zw)){L.zw=zw;publishG({...L});}
      }catch(e){clog('wort leite',e&&e.message);}
      if(t-L.t>wjPruefZeit(L.kat.length)||L.weiter)this.werten();
      return;
    }
    if(L.phase==='auf'&&t-L.t>5000){
      if(L.r>=WJ_RUNDEN){L.phase='ende';publishG({...L});}else this.neueRunde();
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
        const m=/^(.+):(\d+)$/.exec(x);if(!m||m[1]===j||!wer.includes(m[1])||+m[2]>=L.kat.length)return;
        (zw[x]=zw[x]||[]).push(j);});});
    return zw;
  },
  neueRunde(){
    this._fest=null;                                   // Stand beim Tipp und „nicht fertig gesehen“ gelten je Runde
    const L=this.L;L.r++;L.phase='spiel';L.t=now();L.stopp=0;L.stopper=null;L.weiter=false;L.antw=null;L.zw={};L.erg=null;
    let bu;do{bu=WJ_BUCHST[Math.floor(Math.random()*WJ_BUCHST.length)];}while(L.bu===bu);
    L.bu=bu;L.zeit=L.kat.length*WJ_JE_KAT;           // v16.84: Kategorien wählt der Gastgeber vor Runde 1 (Phase 'wahl'), sie bleiben
    publishG({...L});
  },
  // v16.84: Gastgeber tippt Kategorien an (Reihenfolge wie WJ_KAT), „Los“ ab zwei
  wahlTipp(k){
    const L=this.L;if(!isHost||!L||L.phase!=='wahl'||!WJ_KAT.includes(k))return;
    const neu=L.kat.includes(k)?L.kat.filter(x=>x!==k):[...L.kat,k];
    L.kat=WJ_KAT.filter(x=>neu.includes(x));L.zeit=L.kat.length*WJ_JE_KAT;publishG({...L});Klang.tipp();
    this.wahlZeichnen(L);                              // sofort zeigen, nicht erst im nächsten Takt (Los-Knopf passt gleich)
  },
  los(){
    const L=this.L;if(!isHost||!L||L.phase!=='wahl'||L.kat.length<WJ_KAT_MIN)return false;
    this._kat=L.kat.slice();this.neueRunde();return true;
  },
  werten(){
    const L=this.L,ids=orderIds().filter(j=>L.antw&&Object.prototype.hasOwnProperty.call(L.antw,j));   // nur wer eingesammelt wurde
    const e=wjWerten(L.antw,L.bu,L.zw||{},ids,L.kat.length,L.stopp?L.stopper:null);   // v16.86: Regel für den Ersten
    ids.forEach(j=>{L.pkt[j]=(L.pkt[j]||0)+e.p[j];});
    L.erg=e;L.phase='auf';L.t=now();publishG({...L});
  },
  // ── alle ──
  folge(){
    const L=this.leiter();if(!L)return;
    const key=L.r+'/'+L.phase;
    if(key!==this._ph){this._ph=key;this.phaseNeu(L);}
    if(L.phase==='wahl')this.wahlZeichnen(L);
    if(L.phase==='spiel')this.uhr(L);
    if(L.phase==='pruef')this.pruefZeichnen(L);
  },
  // v16.84: Auswahl vor Runde 1. Alle sehen dieselbe Liste, nur der Gastgeber kann tippen.
  wahlZeichnen(L){
    const kat=Array.isArray(L.kat)?L.kat:[],sig=kat.join('|');
    if(sig===this._wahlSig)return;this._wahlSig=sig;
    $('wj-kopf').textContent='Kategorien';
    $('wj-info').innerHTML=isHost?'Welche Kategorien spielt ihr?':esc(nameOf('0'))+' wählt die Kategorien.';
    $('wj-felder').innerHTML=WJ_KAT.map(k=>'<button type="button" class="wjwahl'+(kat.includes(k)?' an':'')+'" data-k="'+esc(k)+'" aria-pressed="'+kat.includes(k)+'"'
      +(isHost?'':' disabled')+'>'+esc(k)+'</button>').join('');
    $('wj-felder').querySelectorAll('.wjwahl').forEach(b=>b.onclick=()=>this.wahlTipp(b.dataset.k));
    const ok=kat.length>=WJ_KAT_MIN;
    $('wj-pruef').innerHTML='<div class="wjzeit">'+(ok?'<b>'+Math.round(kat.length*WJ_JE_KAT/1000)+' Sekunden</b> je Runde':'Wähle mindestens zwei.')+'</div>'
      +(isHost?'<button class="btn btn-c" id="wj-los" style="max-width:320px;margin-top:10px"'+(ok?'':' disabled')+'>Los ▶</button>':'');
    const b=$('wj-los');if(b)b.onclick=()=>this.los();
  },
  phaseNeu(L){
    const ich=orderIds().includes(myJid);
    if(L.phase==='spiel'){
      this.eigen={r:L.r,ant:L.kat.map(()=>''),fertig:false,zw:[]};this.senden();this._wahlSig='';
      $('wj-kopf').innerHTML='Runde '+L.r+' von '+WJ_RUNDEN+': Buchstabe <b class="wjbu">'+L.bu+'</b>';
      $('wj-pruef').innerHTML='';
      $('wj-felder').innerHTML=L.kat.map((k,i)=>'<label class="wjfeld"><span>'+esc(k)+'</span>'
        +'<input type="text" data-k="'+i+'" maxlength="24" autocomplete="off" autocapitalize="words" spellcheck="false" placeholder="'+L.bu+' …"></label>').join('');
      $('wj-felder').querySelectorAll('input').forEach(inp=>inp.oninput=()=>{
        if(this.eigen.fertig){inp.value=this.eigen.ant[+inp.dataset.k]||'';return;}   // v16.86: nach „Fertig!“ eingefroren
        this.eigen.ant[+inp.dataset.k]=inp.value;clearTimeout(this._tipp);this._tipp=setTimeout(()=>this.senden(),400);
        inp.classList.toggle('passt',wjPasst(inp.value,L.bu));});
      $('wj-fertig').style.display=ich?'':'none';$('wj-fertig').disabled=false;
      Klang.countdown(true);
    }
    if(L.phase==='zu'){
      $('wj-felder').querySelectorAll('input').forEach(i=>i.disabled=true);
      $('wj-fertig').style.display='none';
      $('wj-info').textContent='✋ Stifte weg!';this.senden();Klang.tipp();
    }
    if(L.phase==='pruef'){
      $('wj-felder').innerHTML='';
      $('wj-info').innerHTML=(typeof soloMode!=='undefined'&&soloMode?'Prüfe die Antworten von '+esc(nameOf('bot'))+': ':'Prüft zusammen: ')
        +'Gilt das? Tippe 👎 bei Antworten, die nicht passen.';
      if(typeof botMini==='function')botMini($('wj-info'));   // v16.65 Z66: Bot-Figur statt Emoji
      this._pruefSig='';
    }
    if(L.phase==='auf'){
      this.pruefZeichnen(L,true);
      const best=orderIds().map(j=>({j,p:(L.erg&&L.erg.p[j])||0})).sort((a,b)=>b.p-a.p)[0];
      $('wj-info').innerHTML='Gesamtstand: '+this.stand(L);
      if(best&&best.j===myJid)Klang.punkt();else Klang.tipp();
      if(best)BotFig.punkt(best.j);
    }
    if(L.phase==='ende'&&!this._ende){
      this._ende=true;clearInterval(this.loop);this.loop=0;
      const st=orderIds().map(j=>({j,p:L.pkt[j]||0})).sort((a,b)=>b.p-a.p);
      setTimeout(()=>{if(game!==gWort)return;   // v16.60 (S1): Gleichstand fair
        ergebnisRang(st,'Du findest die meisten Wörter!',n=>n+' findet die meisten Wörter!',
          st.map(x=>(x.j===myJid?'Du':nameOf(x.j))+': '+x.p).join(', '),L.gen);},600);
    }
  },
  uhr(L){
    const ende=L.stopp?L.stopp+WJ_NACH:L.t+wjZeit(L),rest=Math.max(0,Math.ceil((ende-now())/1000));
    if(L.stopp&&L.erst){                               // v16.86: der Erste erfährt die Regel im Moment des Tippens
      $('wj-info').innerHTML=L.stopper===myJid?'🏁 Du bist als Erstes fertig. Jetzt muss jedes Wort zählen.<br>Die anderen haben noch '+rest+' s.'
        :'🏁 '+esc(nameOf(L.stopper))+' ist als Erstes fertig. Noch <b>'+rest+' s</b>!';
      return;
    }
    $('wj-info').innerHTML=L.stopp?(L.stopper===myJid?'Du bist fertig! Die anderen haben noch '+rest+' s.':esc(nameOf(L.stopper))+' ist fertig — noch <b>'+rest+' s</b>!')
      :'Finde zu jeder Kategorie ein Wort mit <b>'+L.bu+'</b>. Noch '+rest+' s.';
  },
  pruefZeichnen(L,fertig){
    if(!L.antw)return;
    // Nur wer eingesammelt wurde, hat Zeilen. Wer in der Wertung beitritt, sieht die Liste ohne eigene Zeile (Befund 10).
    const ids=orderIds().filter(j=>Object.prototype.hasOwnProperty.call(L.antw,j)),sig=JSON.stringify([L.zw,this.eigen.zw,fertig,L.erg&&L.erg.p]);
    if(sig===this._pruefSig)return;this._pruefSig=sig;
    const ich=ids.includes(myJid);
    const erst=L.erst&&L.stopp?L.stopper:null,eg=fertig&&L.erg&&L.erg.erst&&L.erg.erst.j===erst?L.erg.erst:null;   // v16.86
    $('wj-pruef').innerHTML=this.erstZeile(L,erst,eg,fertig)
      +'<div class="wjtab">'+L.kat.map((k,ki)=>'<div class="wjkat">'+esc(k)+'</div>'
      +ids.map(j=>{const t=(L.antw[j]||[])[ki]||'',ok=wjPasst(t,L.bu),zw=wjZweifler(L.zw||{},j,ki,ids);
        const meinZw=this.eigen.zw.includes(j+':'+ki),pk=fertig&&L.erg?(((L.erg.det||{})[j]||[])[ki]||0):null;
        const pkRoh=eg&&j===erst&&eg.roh?eg.roh[ki]:pk;   // beim Ersten nur das wirklich gestrichene Wort durchstreichen
        return '<div class="wjant'+(ok?'':' leer')+(pkRoh===0&&ok?' raus':'')+'"><span class="cd" style="background:'+colorOf(j)+'"></span>'
          +(j===erst?'<span class="wjerst" title="Als Erstes fertig">🏁</span>':'')
          +'<span class="wjwort">'+(t?esc(t):'—')+'</span>'
          +(pk!=null?'<b>+'+pk+'</b>':(ok&&ich&&j!==myJid?'<button type="button" class="wjzw'+(meinZw?' an':'')+'" data-z="'+j+':'+ki+'">👎'+(zw?' '+zw:'')+'</button>':(zw?'<span class="wjzwz">👎 '+zw+'</span>':'')))
          +'</div>';}).join('')).join('')+'</div>'
      +this.besonders(L,fertig,ids)
      +(isHost&&!fertig?'<button class="btn btn-c" id="wj-weiter" style="max-width:320px;margin-top:10px">Weiter ▶</button>':'');
    $('wj-pruef').querySelectorAll('.wjzw').forEach(b=>b.onclick=()=>{
      const k=b.dataset.z,z=this.eigen.zw;
      this.eigen.zw=z.includes(k)?z.filter(x=>x!==k):[...z,k];this.senden();Klang.tipp();
      this._pruefSig='';this.pruefZeichnen(this.leiter());});
    const w=$('wj-weiter');if(w)w.onclick=()=>{if(this.L)this.L.weiter=true;};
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
    return orderIds().map(j=>({j,p:L.pkt[j]||0})).sort((a,b)=>b.p-a.p)
      .map(x=>'<span class="cd" style="background:'+colorOf(x.j)+'"></span> '+(x.j===myJid?'Du':esc(nameOf(x.j)))+' '+x.p).join(', ');
  },
  fertig(){
    const L=this.leiter();if(!L||L.phase!=='spiel'||this.eigen.fertig)return;
    $('wj-felder').querySelectorAll('input').forEach(i=>{this.eigen.ant[+i.dataset.k]=i.value;i.disabled=true;});   // v16.86: Felder einfrieren
    clearTimeout(this._tipp);this.eigen.fertig=true;$('wj-fertig').disabled=true;this.senden();Klang.richtig();
  },
  onSnap(){},
  onLeave(){},
  destroy(){clearInterval(this.loop);this.loop=0;clearTimeout(this._tipp);this._tipp=0;}   // nach dem Verlassen nichts mehr senden
};
$('wj-fertig').onclick=()=>gWort.fertig();

registerGame('wort',gWort);
