/* ════════════ SPIEL · WORTJAGD (2–8 · ruhiger Weg reicht) ══════════════════
   v16.13 (Zero 13.12.: „Ja, weiter“, PLAN_ARENA_V16 Teil 3). Stadt-Land-Fluss-Art:
   ein Anfangsbuchstabe, vier Kategorien, 75 s. Wer „Fertig!“ tippt, gibt den
   anderen noch 10 s. Dann „Stifte weg“ (4 s Sammelzeit für den ruhigen Weg),
   danach PRÜFEN: alle sehen alle Antworten und dürfen 👎 tippen — zweifelt
   mindestens die Hälfte der anderen, zählt die Antwort nicht (kein Wörterbuch,
   die Gruppe entscheidet). Punkte: allein 10, doppelt 5, leer/falscher Buchstabe 0.
   3 Runden. Host leitet; sein eigener Beitrag liegt in this.eigen (sein myG
   ist der Leiter-Zustand), Gäste senden {r, ant, fertig, zw}. */
const WJ_RUNDEN=3,WJ_ZEIT=75000,WJ_NACH=10000,WJ_ZU=4000,WJ_PRUEF=25000;
const WJ_BUCHST='ABDEFGHKLMNPRSTW';
const WJ_KAT=['Tier','Stadt','Land','Vorname','Essen & Trinken','Beruf','Pflanze','Sportart','Ding im Haus'];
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
// Punkte je Spieler und Kategorie: allein 10, doppelt 5; Zweifel (≥ Hälfte der anderen) oder falscher Buchstabe 0
function wjWerten(antw,bu,zweifel,ids){
  antw=antw||{};zweifel=zweifel||{};                   // robust: ohne gesammelte Antworten gibt es 0 statt Absturz
  const p={},det={};
  ids.forEach(j=>{p[j]=0;det[j]=[];});
  for(let k=0;k<4;k++){
    const gueltig=ids.filter(j=>{const t=(antw[j]||[])[k];if(!wjPasst(t,bu))return false;
      const z=(zweifel[j+':'+k]||[]).filter(v=>v!==j).length;return !(ids.length>1&&z*2>=ids.length-1);});
    ids.forEach(j=>{
      let pk=0;
      if(gueltig.includes(j)){const n=wjNorm(antw[j][k]);pk=gueltig.filter(x=>wjNorm(antw[x][k])===n).length>1?5:10;}
      det[j].push(pk);p[j]+=pk;
    });
  }
  return {p,det};
}
const gWort={
  title:'🔤 Wortjagd',
  L:null,gen:0,loop:0,eigen:null,_ph:'',_r:0,_ende:false,_tipp:0,
  leiter(){const g=isHost?this.L:players['0'];return (g&&g.id==='wort'&&g.gen===this.gen)?g:null;},
  init(){
    this.gen=spielGen();this._ph='';this._r=0;this._ende=false;this.eigen={r:0,ant:['','','',''],fertig:false,zw:[]};
    if(isHost){this.L={id:'wort',gen:this.gen,r:0,phase:'start',t:now(),pkt:{}};publishG(this.L);}
    else this.senden();
    $('wj-kopf').textContent='';$('wj-info').textContent='Gleich geht es los …';
    $('wj-felder').innerHTML='';$('wj-pruef').innerHTML='';$('wj-fertig').style.display='none';
    clearInterval(this.loop);this.loop=setInterval(()=>this.takt(),200);
  },
  senden(){if(!isHost)publishG({id:'wort',gen:this.gen,...this.eigen});},
  takt(){if(isHost)this.leite();this.folge();},
  // ── Host ──
  beitrag(j){
    if(j===myJid)return this.eigen;
    const g=players[j];return (g&&g.id==='wort'&&g.gen===this.gen&&g.r===this.L.r)?g:null;
  },
  leite(){
    const L=this.L;if(!L)return;const t=now(),ids=orderIds();
    if(L.phase==='start'&&t-L.t>1500)return this.neueRunde();
    if(L.phase==='spiel'){
      if(!L.stopp){const f=ids.find(j=>{const b=this.beitrag(j);return b&&b.fertig;});
        if(f){L.stopp=t;L.stopper=f;publishG({...L});}}
      const ende=L.stopp?L.stopp+WJ_NACH:L.t+WJ_ZEIT;
      if(t>=ende||ids.every(j=>{const b=this.beitrag(j);return b&&b.fertig;})){L.phase='zu';L.t=t;publishG({...L});}
      return;
    }
    if(L.phase==='zu'&&t-L.t>WJ_ZU){
      L.antw={};ids.forEach(j=>{const b=this.beitrag(j);L.antw[j]=b?b.ant.slice(0,4):['','','',''];});
      L.zw={};L.phase='pruef';L.t=t;publishG({...L});return;
    }
    if(L.phase==='pruef'){
      const zw={};ids.forEach(j=>{const b=this.beitrag(j);(b&&b.zw||[]).forEach(k=>{(zw[k]=zw[k]||[]).push(j);});});
      if(JSON.stringify(zw)!==JSON.stringify(L.zw)){L.zw=zw;publishG({...L});}
      if(t-L.t>WJ_PRUEF||L.weiter)this.werten();
      return;
    }
    if(L.phase==='auf'&&t-L.t>5000){
      if(L.r>=WJ_RUNDEN){L.phase='ende';publishG({...L});}else this.neueRunde();
    }
  },
  neueRunde(){
    const L=this.L;L.r++;L.phase='spiel';L.t=now();L.stopp=0;L.stopper=null;L.weiter=false;L.antw=null;L.zw={};L.erg=null;
    let bu;do{bu=WJ_BUCHST[Math.floor(Math.random()*WJ_BUCHST.length)];}while(L.bu===bu);
    L.bu=bu;const k=WJ_KAT.slice().sort(()=>Math.random()-.5);
    // Stadt und Land nicht zugleich (beides Orte) — sonst bleibt es abwechslungsreich
    let ort=false;L.kat=k.filter(x=>{if(x==='Stadt'||x==='Land'){if(ort)return false;ort=true;}return true;}).slice(0,4);
    publishG({...L});
  },
  werten(){
    const L=this.L,ids=orderIds();
    const e=wjWerten(L.antw,L.bu,L.zw||{},ids);
    ids.forEach(j=>{L.pkt[j]=(L.pkt[j]||0)+e.p[j];});
    L.erg=e;L.phase='auf';L.t=now();publishG({...L});
  },
  // ── alle ──
  folge(){
    const L=this.leiter();if(!L)return;
    const key=L.r+'/'+L.phase;
    if(key!==this._ph){this._ph=key;this.phaseNeu(L);}
    if(L.phase==='spiel')this.uhr(L);
    if(L.phase==='pruef')this.pruefZeichnen(L);
  },
  phaseNeu(L){
    const ich=orderIds().includes(myJid);
    if(L.phase==='spiel'){
      this.eigen={r:L.r,ant:['','','',''],fertig:false,zw:[]};this.senden();
      $('wj-kopf').innerHTML='Runde '+L.r+' von '+WJ_RUNDEN+': Buchstabe <b class="wjbu">'+L.bu+'</b>';
      $('wj-pruef').innerHTML='';
      $('wj-felder').innerHTML=L.kat.map((k,i)=>'<label class="wjfeld"><span>'+esc(k)+'</span>'
        +'<input type="text" data-k="'+i+'" maxlength="24" autocomplete="off" autocapitalize="words" spellcheck="false" placeholder="'+L.bu+' …"></label>').join('');
      $('wj-felder').querySelectorAll('input').forEach(inp=>inp.oninput=()=>{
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
    const ende=L.stopp?L.stopp+WJ_NACH:L.t+WJ_ZEIT,rest=Math.max(0,Math.ceil((ende-now())/1000));
    $('wj-info').innerHTML=L.stopp?(L.stopper===myJid?'Du bist fertig! Die anderen haben noch '+rest+' s.':esc(nameOf(L.stopper))+' ist fertig — noch <b>'+rest+' s</b>!')
      :'Finde zu jeder Kategorie ein Wort mit <b>'+L.bu+'</b>. Noch '+rest+' s.';
  },
  pruefZeichnen(L,fertig){
    if(!L.antw)return;
    const ids=orderIds(),sig=JSON.stringify([L.zw,this.eigen.zw,fertig,L.erg&&L.erg.p]);
    if(sig===this._pruefSig)return;this._pruefSig=sig;
    const ich=ids.includes(myJid);
    $('wj-pruef').innerHTML='<div class="wjtab">'+L.kat.map((k,ki)=>'<div class="wjkat">'+esc(k)+'</div>'
      +ids.map(j=>{const t=(L.antw[j]||[])[ki]||'',ok=wjPasst(t,L.bu),zw=((L.zw||{})[j+':'+ki]||[]).filter(v=>v!==j).length;
        const meinZw=this.eigen.zw.includes(j+':'+ki),pk=fertig&&L.erg?L.erg.det[j][ki]:null;
        return '<div class="wjant'+(ok?'':' leer')+(pk===0&&ok?' raus':'')+'"><span class="cd" style="background:'+colorOf(j)+'"></span>'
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
  stand(L){
    return orderIds().map(j=>({j,p:L.pkt[j]||0})).sort((a,b)=>b.p-a.p)
      .map(x=>'<span class="cd" style="background:'+colorOf(x.j)+'"></span> '+(x.j===myJid?'Du':esc(nameOf(x.j)))+' '+x.p).join(', ');
  },
  fertig(){
    const L=this.leiter();if(!L||L.phase!=='spiel'||this.eigen.fertig)return;
    this.eigen.fertig=true;$('wj-fertig').disabled=true;this.senden();Klang.richtig();
  },
  onSnap(){},
  onLeave(){},
  destroy(){clearInterval(this.loop);this.loop=0;}
};
$('wj-fertig').onclick=()=>gWort.fertig();

registerGame('wort',gWort);
