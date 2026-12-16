// ── Anzeige-Helfer ───────────────────────────────────────────
function orderIds(){return roster.map(r=>r[0]);}
function idxOf(jid){return orderIds().indexOf(jid);}
function colorOf(jid){return COLORS[idxOf(jid)]||'#888';}
function nameOf(jid){const r=roster.find(x=>x[0]===jid);return r?r[1]:'?';}
function playerCount(){return roster.length;}
function renderChips(elId){
  const el=$(elId);if(!el)return;
  el.innerHTML='';
  // v16.39 (Bestellung bojen 2): spielt der Bot in diesem Level nicht mit (G.ohneBot(lv)), keinen Bot-Chip zeigen
  const ohneBot=typeof soloMode!=='undefined'&&soloMode&&game&&typeof game.ohneBot==='function'&&game.ohneBot(levelNr);
  roster.forEach(([jid,name])=>{
    if(ohneBot&&jid==='bot')return;
    const d=document.createElement('div');d.className='chip';
    d.innerHTML='<span class="cd" style="background:'+colorOf(jid)+'"></span>'
      +(jid===myJid?'<b>'+esc(name)+' (du)</b>':esc(name));
    el.appendChild(d);
  });
}
// v16.57 (Orchestrator 16.12.: „wie viele Geräte gerade ruhig statt Blitz verbunden sind“): [Blitz, ruhig] der Mitspieler
// beim Host; der Gast bekommt die Zahl über den Schnappschuss (nw).
let wegeZahl=[0,0];
function wegeAnzeigen(){
  const el=$('room-wege');const [b,r]=wegeZahl||[0,0];
  const txt=(b+r)?('⚡ '+b+' mit Blitz. 🐢 '+r+' ruhig.'):'';
  if(el)el.textContent=txt;
  if(typeof refreshBadge==='function'&&$('conn-badge-t'))refreshBadge();
}
function refreshBadge(){
  const b=$('conn-badge'),t=$('conn-badge-t');
  const fast=roomTp==='p2p';
  b.className='connbadge '+(fast?'fast':'slow');
  b.style.display=typeof soloMode!=='undefined'&&soloMode?'none':'';   // v16.26 (Liste B3): im Solo kein Netz
  b.firstElementChild.textContent=fast?'⚡':'🐢';
  // v12.0: gemessene Latenz sichtbar — Joiner: eigene RTT · Host: langsamster Peer
  let r=rttMs;
  if(isHost){r=0;for(const j in peers)if(peers[j].rtt)r=Math.max(r,peers[j].rtt);}
  t.textContent=(fast?'Blitz-Verbindung':'Ruhige Verbindung')+(fast&&r?' · '+Math.round(r)+' ms':'')
    +((wegeZahl&&wegeZahl[1])?' ('+wegeZahl[1]+' ruhig)':'');   // v16.58
  refreshTiles();
}
function refreshTiles(){
  const n=playerCount(),fast=roomTp==='p2p';
  document.querySelectorAll('.tile').forEach(el=>{
    const ds=el.querySelector('.ds');
    if(!ds.dataset.o)ds.dataset.o=ds.textContent;
    const max=parseInt(el.dataset.max||'9');
    const min=parseInt(el.dataset.min||'2');             // v10.4
    const needRt=el.classList.contains('rt');
    let lock='';
    if(soloMode&&soloGeist&&el.dataset.g!=='run')lock='Geist-Rennen: nur Blitzrechnen.';   // v13.2
    else if((typeof soloAllein!=='undefined'&&soloAllein)){if(!ALLEIN_KANN[el.dataset.g])lock='Nur mit Bot oder Mitspielern.';}   // v16.55: allein ohne Bot (solo.js)
    else if(soloMode&&!BOT_KANN[el.dataset.g])lock='Nur mit Mitspielern.';   // v12.6: Imposter lebt vom Gespräch
    else if(n<min)lock='Ab '+min+' Spielern.';
    else if(n>max&&!(max===2&&el.dataset.duell==='1'))lock=max===2?'Nur zu zweit spielbar.':'Nur bis '+max+' Spieler.';   // v16.9: duell-fähige Zweierspiele: 2 spielen, Rest schaut zu
    else if(needRt&&!fast)lock='Braucht die Blitz-Verbindung.';
    el.classList.toggle('locked',!!lock);
    el.setAttribute('aria-disabled',lock?'true':'false');   // v13.8 (Codex D2): Hilfstechnik sieht die Sperre
    ds.textContent=lock||(max===2&&n>2&&el.dataset.duell==='1'?'Zu zweit · die anderen schauen zu':ds.dataset.o);
  });
  $('menu-hint').textContent=isHost?'Du wählst das Spiel für alle.':nameOf('0')+' wählt das Spiel …';
}

// v13.7: Werkstatt-Numpad (Muster mathe_kompass P1) — die iPad-Tastatur bleibt
// zu (inputmode="none" am Feld), getippt wird hier; Hardware-Tastatur+Enter
// funktionieren weiter über die bestehenden keydown-Handler der Spiele.
function bindNumpad(padId,inputId,onOk){
  $(padId).addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    const i=$(inputId),d=b.dataset.d;
    if(!i||i.disabled)return;                          // v16.47 (Betatest A7): gesperrtes Feld nimmt auch über das Pad nichts an (vor „Bereit“/Countdown)
    if(d!==undefined){if(i.value.replace(/\D/g,'').length<4)i.value+=d;}
    else if(b.dataset.act==='back')i.value=i.value.slice(0,-1);
    else if(b.dataset.act==='ok')onOk();
  });
}

// ── Menü / Spielsteuerung ────────────────────────────────────
function enterMenu(){
  clearInterval(countT);countT=null;$('count').style.display='none';
  if(typeof aufEnde==='function')aufEnde();duell=null;   // v16.9
  if(typeof rtMenu==='function')rtMenu();
  $('overlay').classList.remove('active');$('ov-back').style.display='none';
  if(game&&game.destroy)game.destroy();game=null;gameId='';
  players={};if(isHost){for(const j in peers)delete players[j];snapDirty=true;}
  refreshBadge();renderChips('menu-chips');
  show('menu');
}
function runCountdown(done){
  const el=$('count');let k=3;
  el.style.display='flex';el.textContent='3';Klang.countdown(false);
  clearInterval(countT);
  countT=setInterval(()=>{
    k--;
    if(k>0){el.textContent=k;Klang.countdown(false);}
    else if(k===0){el.textContent='LOS!';Klang.countdown(true);}
    else{clearInterval(countT);countT=null;el.style.display='none';done();}
  },700);
}
function startGame(g,fromRemote){
  const G=GAMES[g];if(!G)return;
  const tile=document.querySelector('.tile[data-g="'+g+'"]');
  if(tile&&tile.classList.contains('locked')){toast(tile.querySelector('.ds').textContent);return;}
  // v16.9: Zweierspiel bei mehr als zwei im Raum → erst Aufstellung (wer spielt, wer schaut zu)
  if(!fromRemote&&!soloMode&&duellFaehig(g)&&playerCount()>2){publishCtrl({c:'auf',g});return;}
  if(!fromRemote&&kampagneHat(g)){kampagneWahl(g);return;}   // v16.36: Spiel mit Leveln → erst die Levelwahl (Host/Solo)
  if(!fromRemote){publishCtrl({c:'game',g,duell:null});return;}    // Host: über ctrl (kommt via applyCtrl zurück)
  // v10.6: Poll-Spieler können ein 'menu'-ctrl überspringen (Snapshot trägt nur
  // das LETZTE ctrl) — ohne destroy liefe der raf-Loop des alten Spiels weiter.
  if(game&&game.destroy)game.destroy();
  if(soloMode)botMerk={};                              // v16.47 (Betatest A5/A6): Bot-Merkwerte gelten nur für ein Spiel; sonst hängen Team-Race, Wortjagd, Schach beim nächsten Öffnen
  gameId=g;game=G;
  $('overlay').classList.remove('active');
  $('btn-rematch').textContent='🔁 Rückspiel!';
  Object.keys(GAMES).forEach(k=>$('g-'+k).style.display='none');   // v11: Registry statt Handliste — neue Spiele brauchen diese Stelle nicht mehr
  $('g-'+g).style.display='flex';
  $('ph-mid').textContent=G.title;
  renderChips('play-chips');
  show('play');
  kpgRunde=null;$('lvwahl').style.display='none';     // v16.36
  G.init();
  zuschauerBand();                                     // v16.9
  if(G.go&&!G.usesReady)runCountdown(()=>{if(gameId===g&&game===G)G.go();});
}
function restartGame(fromRemote){
  if(!game)return;
  if(!fromRemote){publishCtrl({c:'rem'});return;}
  $('overlay').classList.remove('active');
  kpgRunde=null;                                       // v16.36: Rückspiel = dasselbe Level, neue Wertung
  game.init();
  if(game.go&&!game.usesReady){const G=game;runCountdown(()=>{if(game===G)G.go();});}
}
// v16.21: Figur über dem Ergebnis — Pokal (Blender) beim Sieg, sonst Medaille für alle; im Solo gegen Pieps jubelt Pieps
// v16.27 (Liste C1): Der Bot sagt am Ende einen Satz — passend zu Charakter und Ausgang
const BOT_SPRUECHE={
  pieps:{kind:['Puh, du bist schon echt flink!','Wow! Das muss ich noch üben.','Piep! Du warst besser. Nochmal?'],
    bot:['Piep! Glück gehabt!','Juhu! Ich hab es geschafft!','Das war knapp. Du schaffst mich bestimmt!'],
    gemJa:['Piep piep! Wir sind ein Team!','Zusammen sind wir stark!'],gemNein:['Fast! Nächstes Mal klappt es.','Piep! Wir üben zusammen weiter.']},
  kuno:{kind:['Gut gedacht. Das hat mich überrascht.','Hm. Da warst du schlauer als ich.','Ruhig und klug gespielt. Respekt.'],
    bot:['Langsam kommt man auch ans Ziel.','Ich habe lange nachgedacht. Das hat sich gelohnt.','Gut gespielt. Beim nächsten Mal bist du dran.'],
    gemJa:['Schritt für Schritt. So geht das.','Gemeinsam denkt es sich besser.'],gemNein:['Kein Grund zur Eile. Wir probieren es nochmal.','Fast. Nächstes Mal bleiben wir ruhiger.']},
  flinka:{kind:['Was? Du warst schneller als ich?','Na gut, diesmal du. Revanche!','Ui, ich war zu schlampig!'],
    bot:['Zack! Erste!','Hihi, zu schnell für dich?','Schnell gewonnen! Noch eine Runde?'],
    gemJa:['Zack, zack! Geschafft!','Wir zwei sind flott!'],gemNein:['Uff, zu hektisch. Gleich nochmal!','Fast! Ich war zu schnell.']},
  robo:{kind:['Beep. Sieg für dich. Gut gemacht.','Analyse: Du warst stärker.','Beep boop. Fairer Sieg!'],
    bot:['Beep. Fairer Kampf. Danke!','Sieg für Robo. Du bist nah dran.','Berechnung erfolgreich. Nochmal?'],
    gemJa:['Beep! Teamarbeit: hundert Prozent.','Mission erfüllt. Gemeinsam.'],gemNein:['Beep. Fast geschafft. Neuer Versuch?','Daten gespeichert. Nächstes Mal klappt es.']},
  omega:{kind:['Beeindruckend. Du hast mich besiegt.','Das war groß. Ich verneige mich.','Du hast alles gegeben. Und gewonnen.'],
    bot:['Gut gekämpft. Komm wieder.','Ich bin Omega. Doch du wirst stärker.','Ein würdiger Gegner. Nochmal?'],
    gemJa:['Gemeinsam sind wir unbesiegbar.','Ein königlicher Sieg für uns beide.'],gemNein:['Fast. Wir geben nicht auf.','Nächstes Mal halten wir stand.']}
};
// v16.41 (Bestellung panzer B5b): Solo, in dem der gewählte Kader-Bot wirklich mitspielt (nicht im Feldzug/allein: G.ohneBot(lv))
function soloMitBot(){return typeof soloMode!=='undefined'&&soloMode&&!soloGeist&&!(typeof soloAllein!=='undefined'&&soloAllein)&&!(game&&typeof game.ohneBot==='function'&&game.ohneBot(levelNr));}
function ovSpruch(title){
  const sp=$('ov-spruch');if(!sp)return;
  const solo=soloMitBot();let art='';
  if(solo){const gem=SIEG_GEMEINSAM[gameId];
    if(gem)art=/^✨/.test(title)?'gemNein':'gemJa';
    else if(/^🏆/.test(title))art='kind';
    else if(/^✨/.test(title)&&title.includes(nameOf('bot')))art='bot';}
  const liste=art&&(BOT_SPRUECHE[BotFig.name()]||{})[art],k=BOT_KADER[soloStufe];
  sp.textContent=liste&&k?k.emoji+' '+k.name+': „'+liste[Math.floor(Math.random()*liste.length)]+'“':'';
  sp.style.display=sp.textContent?'block':'none';
}
function ovFigur(title){
  const f=$('ov-figur');if(!f)return;
  const pokal=/🏆/.test(title)&&Bild.img('ui_pokal_bogen')&&Bild.src('ui_pokal_bogen');
  const solo=soloMitBot();
  const botjubel=!pokal&&solo&&/^✨/.test(title)&&title.includes(nameOf('bot'))&&Bild.img('bf_'+BotFig.name()+'_jubel')&&BotFig.url(BotFig.name(),'jubel');
  const pieps=!pokal&&!botjubel&&solo&&soloStufe===1&&Bild.img('bot_pieps_jubel')&&Bild.src('bot_pieps_jubel');
  const med=!pokal&&!pieps&&!botjubel&&/^✨/.test(title)&&Bild.img('ui_medaille')&&Bild.src('ui_medaille');
  const s=pokal||botjubel||pieps||med;
  f.className='ovfigur'+(pokal?' pokal':botjubel?' botjubel':s?' still':'');f.style.backgroundImage=s?'url('+s+')':'';
  if(solo&&pokal)BotFig.reagiere('staunt',3000);
  if(pokal)$('ov-title').textContent=title.replace(/^🏆\s*/,'');
}
// v16.26 (Liste A1): Die neuen Spiele meldeten keinen Sieg an soloSieg → Robo/Omega blieben zu.
// Ein 🏆-Ergebnis im Solo zählt jetzt als Sieg; ausgenommen sind Spiele mit eigener Zählung und gemeinsame Spiele.
const SIEG_EIGENE_ZAEHLUNG={run:1,mu:1,schach:1,pong:1,tron:1,panzer:1},   // v16.37: panzer zählt über gPanzer.ligaSieg (solo.js), sonst zählten Feldzug-Siege mit
SIEG_GEMEINSAM={koop:1,team:1,stern:1,waage:1};
function soloSiegAusErgebnis(title){
  if(typeof soloMode==='undefined'||!soloMode||soloGeist||!/^🏆/.test(title))return;
  if(SIEG_EIGENE_ZAEHLUNG[gameId]||SIEG_GEMEINSAM[gameId])return;
  soloSieg(gameId,true);
}
function showOverlay(title,sub,btn){
  if(/🏆|🎉|⭐|Rekord|geschafft/i.test(title))Klang.sieg();else Klang.ende();   // v16.2: Endmoment hörbar (weich, nie beschämend)
  Scorm.abschluss();                                   // v16.6: ein zu Ende gespieltes Spiel = „abgeschlossen“ im LMS
  $('ov-title').textContent=title;$('ov-sub').textContent=sub;
  ovFigur(title);ovSpruch(title);
  soloSiegAusErgebnis(title);
  $('btn-rematch').textContent=btn||((typeof soloAllein!=='undefined'&&soloAllein)?'🔁 Noch mal':'🔁 Rückspiel!');   // v16.55: allein gibt es kein Rückspiel
  const host=isHost;
  $('btn-rematch').style.display=host?'block':'none';
  $('btn-tomenu').style.display=host?'block':'none';
  $('ov-wait').style.display=host?'none':'block';
  $('ov-wait').textContent=host?'':nameOf('0')+' entscheidet, wie es weitergeht …';
  // v10.8: Das Vollbild-Overlay hatte für Mitspieler KEINEN Knopf — reagierte der
  // Host nicht, war der Joiner gefangen (✕ liegt unter dem Overlay, z-index 60).
  $('btn-ov-leave').textContent='Raum verlassen';
  $('btn-ov-leave').style.display=host?'none':'block';
  $('ov-back').style.display='none';                   // v12.7: frisches Overlay beendet einen Peek
  kampagneOverlay();                                   // v16.36: Sterne der Runde, „Nächstes Level“
  $('overlay').classList.add('active');
}
function leaveToHome(msg){
  const warSolo=soloMode;                              // v12.6: Ziel VOR dem Aufräumen merken
  const warBlick=blickMode;                            // v16.1: Blick-Raum → zurück zum Start (bzw. Lobby)
  cleanupRoom();
  if(msg)toast(msg);
  if(warSolo)renderSolo();                             // v13.2: Tafel/Liga frisch beim Rückweg
  if(warBlick){blickMode=false;guestMode=false;}
  const ziel=warSolo?'solo':(warBlick?(myUserId?'home':'login'):(guestMode?'guest':'home'));
  show(ziel);
  if(ziel==='home'&&myUserId)startLobby();             // v12.1
}
function cleanupRoom(){
  const raum=roomCode;                                 // v12.4: fürs bereichsgenaue Aufräumen sichern
  if(hostDC&&hostDC.readyState==='open'){try{hostDC.send('{"type":"bye"}');}catch(e){}}   // v16.0: Host weiß sofort Bescheid
  p2pRun++;p2pUp=false;lastRoomMap=null;               // v16.0: laufende Blitz-Schleife endet
  blickStop();blickJoinStop();                         // v16.1: Raum-Code, Kamera, offene Plätze
  stopScan();guestPend=null;stopRtt();soloEnde();      // v12.6: Bot-Loop stoppen
  [pollTimer,sigTimer,snapTimer].forEach(t=>{if(t)clearInterval(t);});
  pollTimer=sigTimer=snapTimer=null;
  try{clearInterval(countT);countT=null;$('count').style.display='none';}catch(e){}
  for(const j in peers){try{peers[j].pc&&peers[j].pc.close()}catch(e){}}
  peers={};
  if(hostPC){try{hostPC.close()}catch(e){}}hostPC=null;hostDC=null;hostDCs=null;
  if(game&&game.destroy)game.destroy();game=null;gameId='';
  joinConnected=false;started=false;roomTp='p2p';roster=[];players={};joinAck=false;deadSeen={};
  roomCode='';roomPrivat=false;                        // v12.1: sonst meldet die Presence weiter 'raum' · v14.0
  raumHinweis='';                                      // v16.56
  wegeZahl=[0,0];wegeAnzeigen();blitzLinkGezeigt=false;   // v16.57
  {const b=$('btn-blitz-link');if(b)b.style.display='none';}
  {const b=$('btn-mik-hilfe');if(b)b.style.display='none';}freigabeHinweisGezeigt=false;hostPause=0;   // v16.58
  ctrlSeq=0;ctrlSeen=0;lastCtrl=null;snapSeq=0;snapSeen=0;myG=null;myDirty=false;snapDirty=false;
  $('overlay').classList.remove('active');
  $('lvwahl').style.display='none';kpgRunde=null;levelNr=0;   // v16.36: offene Levelwahl nicht über dem Startbild stehen lassen
  try{if(raum)glSweepMine(raum);}catch(e){}            // v12.4: NUR die eigenen Raum-Slots
}

