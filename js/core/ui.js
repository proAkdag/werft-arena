/* ═ ui.js · Teil 3 von 5 aus ui.js (Z109): Menü und Spielsteuerung
   Nur verschoben, nicht geändert; Reihenfolge in build.py JS_ORDER. */
// ── Menü / Spielsteuerung ────────────────────────────────────
function enterMenu(){
  if(typeof blickKameraAus==='function')blickKameraAus();   // ab hier spielt der Raum
  clearInterval(countT);countT=null;$('count').style.display='none';
  if(typeof aufEnde==='function')aufEnde();duell=null;   // v16.9
  if(typeof rtMenu==='function')rtMenu();
  if(typeof paarEnde==='function')paarEnde(true);       // Stufe P
  $('overlay').classList.remove('active');$('ov-back').style.display='none';
  if(game&&game.destroy)game.destroy();game=null;gameId='';
  players={};if(isHost){for(const j in peers)delete players[j];snapDirty=true;}
  refreshBadge();renderChips('menu-chips');
  show('menu');if(typeof Regung!=='undefined'&&typeof document.querySelectorAll==='function')Regung.reihe([...document.querySelectorAll('#s-menu .tile')].filter(t=>t.offsetParent),'einflug',16,{dauer:300});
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
  if(tile&&tile.classList.contains('locked')&&!(fromRemote&&typeof paarAktiv==='function'&&paarAktiv()&&(paarBot||!tile.classList.contains('rt')||kanalOffen(hostDC)||isHost))){toast(tile.querySelector('.ds').textContent);return;}   // Stufe P: Paarstart prüft den Blitz selbst (paarSenden); Übungsspiel ist lokal
  if(!fromRemote&&isHost&&!soloMode&&g==='koop')fassungKarteHost('start');   // v16.73: Karte vor der Kristallwacht, der Start läuft weiter
  // v16.9: Zweierspiel bei mehr als zwei im Raum → erst Aufstellung (wer spielt, wer schaut zu)
  if(!fromRemote&&!soloMode&&duellFaehig(g)&&playerCount()>2&&!kampagneHat(g)){aufLv=0;publishCtrl({c:'auf',g});return;}   // v16.65: Level-Spiele wählen erst das Level (kampagne.js), dann die Aufstellung
  if(!fromRemote&&kampagneHat(g)){kampagneWahl(g);return;}   // v16.36: Spiel mit Leveln → erst die Levelwahl (Host/Solo)
  if(!fromRemote){publishCtrl({c:'game',g,duell:null});return;}    // Host: über ctrl (kommt via applyCtrl zurück)
  if(FassKarte.offen()){const k=FassKarte.kurz;FassKarte.zu();if(k)toast(k,9000);}   // Prüfer v16.76 (Befund 7): keine Karte über dem laufenden Spiel
  // v10.6: Poll-Spieler können ein 'menu'-ctrl überspringen (Snapshot trägt nur
  // das LETZTE ctrl) — ohne destroy liefe der raf-Loop des alten Spiels weiter.
  if(game&&game.destroy)game.destroy();
  if(soloMode)botMerk={};                              // v16.47 (Betatest A5/A6): Bot-Merkwerte gelten nur für ein Spiel; sonst hängen Team-Race, Wortjagd, Schach beim nächsten Öffnen
  gameId=g;game=G;zuletztMerken(g);                    // v16.61 (U8): „Weiterspielen“ im Menü
  $('overlay').classList.remove('active');
  Sym.text($('btn-rematch'),'🔁 Rückspiel!');
  Object.keys(GAMES).forEach(k=>$('g-'+k).style.display='none');   // v11: Registry statt Handliste — neue Spiele brauchen diese Stelle nicht mehr
  $('g-'+g).style.display='flex';buehneSetzen(G.buehne);if(typeof buehneDrehHinweis==='function')buehneDrehHinweis(g);Klang.fachSetzen(g);Regung.leeren();Saft.messen();
  $('ph-mid').textContent=G.title;
  renderChips('play-chips');
  show('play');if(typeof vorhang==='function')vorhang(g);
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
// v16.63 (Liste S10, Codex P2): Sprüche passen zu Ergebnis UND Spielart. Gleichstand bekommt eigene Sätze (S1),
// und in Denk-, Schätz- und Wortspielen redet niemand von Tempo (Befund: Flinka sprach beim Schätz-Gleichstand
// von Schnelligkeit). Jeder Bot behält seinen Charakter: Pieps übt, Kuno denkt, Flinka riskiert, Robo rechnet, Omega wächst mit.
BOT_SPRUECHE.pieps.gleich=['Piep! Gleich viele! Das ist ja lustig.','Unentschieden! Wir sind gleich gut.'];
BOT_SPRUECHE.kuno.gleich=['Gleichstand. Wir haben beide gut überlegt.','Unentschieden. Das ist ein ehrliches Ergebnis.'];
BOT_SPRUECHE.flinka.gleich=['Gleich viele? Nächstes Mal wage ich mehr!','Unentschieden. Ich wollte es zu genau wissen.'];
BOT_SPRUECHE.robo.gleich=['Beep. Gleichstand. Die Werte sind identisch.','Unentschieden. Präzision auf beiden Seiten.'];
BOT_SPRUECHE.omega.gleich=['Gleichstand. Du bist auf meiner Höhe.','Unentschieden. Nächstes Mal lege ich nach.'];
const SPIEL_DENKEN={schaetz:1,wort:1,malen:1,schach:1,mu:1,vier:1,flotte:1,imp:1,leucht:1};   // kein Tempo-Gerede
const BOT_SPRUECHE_DENKEN={
  flinka:{kind:['Ich hab zu wild geraten. Du warst genauer!','Mutig war ich. Klug warst du.','Ui, zu viel riskiert!'],
    bot:['Gewagt und gewonnen!','Ich hab einfach drauflosgetippt. Hat geklappt!','Risiko lohnt sich manchmal!']},
  pieps:{kind:['Du hast besser aufgepasst als ich!','Piep! Da hab ich mich vertan.'],
    bot:['Piep! Da hatte ich Glück beim Raten.','Juhu! Ich hab richtig gedacht!']}
};
// v16.41 (Bestellung panzer B5b): Solo, in dem der gewählte Kader-Bot wirklich mitspielt (nicht im Feldzug/allein: G.ohneBot(lv))
function soloMitBot(){return typeof soloMode!=='undefined'&&soloMode&&!soloGeist&&!(typeof soloAllein!=='undefined'&&soloAllein)&&!(game&&typeof game.ohneBot==='function'&&game.ohneBot(levelNr));}
// v16.60 (Liste S3, Codex P0): Das Ergebnis ist ein Wert, nicht der Titeltext.
// erg = {art, gewinner:[jid…], runde}. art: 'sieg' (ich allein vorn) · 'andere' (jemand anders allein vorn) ·
// 'gleich' (geteilte Spitze, keine Freischaltung) · 'fast' · 'bestmarke' · 'ende'. Fehlt erg, wird es EINMAL aus
// dem heutigen Titel-Präfix abgeleitet (Übergang für Spiele, die noch kein erg geben). Figur, Spruch, Klang und
// Solo-Sieg lesen nur noch erg, damit Titel künftig ohne Emoji (Symbole) auskommen.
function ergebnisAusTitel(title){
  const t=title||'';
  const art=/^🏆/.test(t)?'sieg':/^✨/.test(t)?'andere':/^🤝/.test(t)?'gleich':/^(💫|💪)/.test(t)?'fast':
    (/^(🎉|⭐)/.test(t)||/Rekord|geschafft/i.test(t))?'bestmarke':'ende';
  const gewinner=art==='sieg'?[myJid]:(art==='andere'&&typeof nameOf==='function'&&t.includes(nameOf('bot')))?['bot']:[];
  return {art,gewinner,runde:null};
}
function ergebnisNorm(title,erg){
  const e=erg&&erg.art?erg:ergebnisAusTitel(title);
  return {art:e.art,gewinner:e.gewinner||[],runde:e.runde==null?null:e.runde};
}
// Rangliste → Ergebnis mit fairem Gleichstand (Liste S1): geteilte Spitze heißt „gleich“, nie ein Sieger nach Reihenfolge.
// st: [{j,p}] (Reihenfolge egal) · du: Text für den eigenen Sieg · andere: name→Text · sub: Untertitel · runde: Kennung
function ergebnisRang(st,du,andere,sub,runde){
  const max=st.reduce((m,x)=>Math.max(m,x.p),-Infinity);
  const top=st.filter(x=>x.p===max).map(x=>x.j);
  if(top.length!==1){
    const n=top.map(j=>j===myJid?'Du':nameOf(j));
    const liste=n.length>1?n.slice(0,-1).join(', ')+' und '+n[n.length-1]:(n[0]||'');
    showOverlay('🤝 Gleichstand'+(st.length>top.length?' an der Spitze':'')+': '+liste+'!',sub,null,{art:'gleich',gewinner:top,runde,stand:st});return 'gleich';}
  const w=top[0];
  showOverlay(w===myJid?'🏆 '+du:'✨ '+andere(nameOf(w)),sub,null,{art:w===myJid?'sieg':'andere',gewinner:[w],runde,stand:st.slice().sort((a,b)=>b.p-a.p)});
  return w;
}
// v16.63 (Z66, Zero „Kleine Bot-Figur“): In Sprechblase, Toast und Ergebnis steht vor dem Bot-Namen die kleine
// Blender-Figur (bf_<bot>_ruhe, erstes Bild) statt des Emoji. Ersetzt nur Textknoten (Spielernamen bleiben Text);
// Roster-Name, Canvas und Gewinner-Erkennung behalten „🐣 Pieps“. Ohne DOM oder ohne Bild bleibt das Emoji stehen.
function botMini(el){
  if(!el||typeof BOT_KADER==='undefined'||typeof BotFig==='undefined'||typeof document==='undefined'||typeof document.createTreeWalker!=='function')return 0;
  const ketten=Object.values(BOT_KADER).map(k=>({s:k.emoji+' '+k.name,b:k.name.toLowerCase(),lang:k.emoji.length+1})).filter(x=>BotFig.url(x.b,'ruhe'));
  if(!ketten.length)return 0;
  const tw=document.createTreeWalker(el,4),knoten=[];while(tw.nextNode())knoten.push(tw.currentNode);   // 4 = NodeFilter.SHOW_TEXT
  let n=0;
  knoten.forEach(t=>{
    let rest=t.nodeValue;const teile=[];
    for(;;){let best=null,pos=-1;
      ketten.forEach(x=>{const i=rest.indexOf(x.s);if(i>=0&&(pos<0||i<pos)){pos=i;best=x;}});
      if(!best)break;
      if(pos)teile.push(document.createTextNode(rest.slice(0,pos)));
      const f=document.createElement('i');f.className='botfig botmini';f.dataset.bot=best.b;f.setAttribute('aria-hidden','true');
      f.style.backgroundImage='url('+BotFig.url(best.b,'ruhe')+')';teile.push(f);n++;
      rest=rest.slice(pos+best.lang);}
    if(!teile.length)return;
    if(rest)teile.push(document.createTextNode(rest));
    teile.forEach(k=>t.parentNode.insertBefore(k,t));t.remove();
  });
  return n;
}
function ovSpruch(title,erg){
  const sp=$('ov-spruch');if(!sp)return;
  const e=ergebnisNorm(title,erg);
  const solo=soloMitBot();let art='';
  if(solo){const gem=SIEG_GEMEINSAM[gameId];
    if(gem)art=(e.art==='andere'||e.art==='fast')?'gemNein':'gemJa';
    else if(e.art==='sieg')art='kind';
    else if(e.art==='andere'&&e.gewinner.includes('bot'))art='bot';
    else if(e.art==='gleich')art='gleich';}                // v16.63 (S10): eigener Satz beim Gleichstand
  const b=BotFig.name(),denk=SPIEL_DENKEN[gameId]&&(BOT_SPRUECHE_DENKEN[b]||{})[art];
  const liste=art&&(denk||(BOT_SPRUECHE[b]||{})[art]),k=BOT_KADER[soloStufe];
  sp.textContent=liste&&k?k.emoji+' '+k.name+': „'+liste[Math.floor(Math.random()*liste.length)]+'“':'';
  sp.style.display=sp.textContent?'block':'none';botMini(sp);
}
function ovFigur(title,erg){
  const f=$('ov-figur');if(!f)return;
  const e=ergebnisNorm(title,erg);
  const pokal=e.art==='sieg'&&Bild.img('ui_pokal_bogen')&&Bild.src('ui_pokal_bogen');
  const solo=soloMitBot();
  const botjubel=!pokal&&solo&&e.art==='andere'&&e.gewinner.includes('bot')&&Bild.img('bf_'+BotFig.name()+'_jubel')&&BotFig.url(BotFig.name(),'jubel');
  const pieps=!pokal&&!botjubel&&solo&&soloStufe===1&&Bild.img('bot_pieps_jubel')&&Bild.src('bot_pieps_jubel');
  const med=!pokal&&!pieps&&!botjubel&&e.art==='andere'&&Bild.img('ui_medaille')&&Bild.src('ui_medaille');
  const s=pokal||botjubel||pieps||med;
  f.className='ovfigur'+(pokal?' pokal':botjubel?' botjubel':s?' still':'');f.style.backgroundImage=s?'url('+s+')':'';
  if(solo&&pokal)BotFig.reagiere('staunt',3000);
  if(pokal)$('ov-title').textContent=title.replace(/^🏆\s*/,'');
}
// v16.26 (Liste A1): Die neuen Spiele meldeten keinen Sieg an soloSieg → Robo/Omega blieben zu.
// Ein 🏆-Ergebnis im Solo zählt jetzt als Sieg; ausgenommen sind Spiele mit eigener Zählung und gemeinsame Spiele.
// v16.60 (Liste S2): bojen bucht seine Liga über gBojen.ligaSieg in soloWatch (solo.js) — hier nicht noch einmal.
const SIEG_EIGENE_ZAEHLUNG={run:1,mu:1,schach:1,pong:1,tron:1,panzer:1,bojen:1},   // v16.37: panzer zählt über gPanzer.ligaSieg (solo.js), sonst zählten Feldzug-Siege mit
SIEG_GEMEINSAM={koop:1,team:1,stern:1,waage:1};
// Buchung genau einmal je Runde (Liste S3, mehrfache Zustellung): Kennung = erg.runde, sonst je Öffnen des Overlays.
let ovZaehler=0,ovGebucht=null;
function soloSiegAusErgebnis(title,erg){
  const e=ergebnisNorm(title,erg);
  if(typeof soloMode==='undefined'||!soloMode||soloGeist)return false;
  if(e.art!=='sieg'||e.gewinner.length!==1||e.gewinner[0]!==myJid)return false;   // Gleichstand schaltet nichts frei
  if(SIEG_EIGENE_ZAEHLUNG[gameId]||SIEG_GEMEINSAM[gameId])return false;
  const key=e.runde!=null?gameId+':'+e.runde:'ov'+ovZaehler;
  if(key===ovGebucht)return false;
  ovGebucht=key;soloSieg(gameId,true);return true;
}
function showOverlay(title,sub,btn,erg){
  if(typeof HAELFTE!=='undefined'&&HAELFTE&&GETEILT[gameId]!=='split')title=String(title).replace(/Du gewinnst/,myName+' gewinnt');   // beide sehen dasselbe Bild
  const ov=$('overlay'),cl=ov&&ov.classList,neu=!(cl&&typeof cl.contains==='function'&&cl.contains('active'));if(neu)ovZaehler++;
  const e=ergebnisNorm(title,erg);
  if(e.art==='sieg'||e.art==='bestmarke'||/Rekord|geschafft/i.test(title)){Klang.sieg();if(gameId!=='koop'&&(e.art!=='sieg'||!e.gewinner.length||e.gewinner.includes(myJid)))Regung.konfetti();}else Klang.ende();   // v16.2: Endmoment hörbar (weich, nie beschämend)
  Scorm.abschluss();                                   // v16.6: ein zu Ende gespieltes Spiel = „abgeschlossen“ im LMS
  Sym.text($('ov-title'),title);$('ov-sub').textContent=sub;   // v16.60 (U1): Präfix-Emoji → Symbol (Logik liest erg, nicht den Titel)
  ovFigur(title,e);ovSpruch(title,e);botMini($('ov-title'));botMini($('ov-sub'));   // v16.63 Z66: Bot-Figur statt Emoji
  soloSiegAusErgebnis(title,e);
  Sym.text($('btn-rematch'),btn||((typeof soloAllein!=='undefined'&&soloAllein)?'🔁 Noch mal':'🔁 Rückspiel!'));   // v16.55: allein gibt es kein Rückspiel · v16.60: Symbol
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
  if(typeof endeAuftritt==='function')endeAuftritt(ov,e,sub,erg,neu);   // ende.js: Stand, sinnvolle Knöpfe, Auftritt
  $('overlay').classList.add('active');
  if(typeof paarOverlay==='function')paarOverlay();    // Stufe P: Übersicht und Wahl statt „… entscheidet“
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
  if(typeof paarEnde==='function')paarEnde(false);     // Stufe P: Zeitgeber und Paar-Zustand enden mit dem Raum (Prüfer M1)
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
  ctrlSeq=0;ctrlSeen=0;lastCtrl=null;ctrlNach=null;snapSeq=0;snapSeen=0;myG=null;myDirty=false;snapDirty=false;
  $('overlay').classList.remove('active');
  $('lvwahl').style.display='none';kpgRunde=null;levelNr=0;   // v16.36: offene Levelwahl nicht über dem Startbild stehen lassen
  FassKarte.zu();FassKarte.gesehen={};verGemeldet=null;   // Prüfer v16.76 (Befund 2): „einmal je Raum“ gilt je Betreten, auch ohne Raumcode
  try{if(raum)glSweepMine(raum);}catch(e){}            // v12.4: NUR die eigenen Raum-Slots
}

