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
      +(jid===myJid?'<b>'+esc(name)+(name==='Du'?'':' (du)')+'</b>':esc(name));   // v16.60 (Liste U9): nicht „Du (du)“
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
  t.textContent=(fast?'Blitz-Verbindung':'Ruhige Verbindung')+(fast&&r?' — '+Math.round(r)+' ms':'')
    +((wegeZahl&&wegeZahl[1])?' ('+wegeZahl[1]+' ruhig)':'');   // v16.58
  refreshTiles();
}
// v16.60 (Liste S9, Antigravity C13): allein steht die eigene Bestmarke auf der Kachel (sonst die Beschreibung).
// Schlüssel wie in alleinBestmarke()/kampagneRekord() der Spiele; Blitzrechnen aus der Geist-Bestzeit.
const ALLEIN_KACHEL={bombe:['geloest',n=>n+(n===1?' Aufgabe':' Aufgaben')],leucht:['punkte',n=>n+(n===1?' Punkt':' Punkte')],
  schlange:['aepfel',n=>n+(n===1?' Apfel':' Äpfel')],waage:['fracht',n=>n+(n===1?' Kiste':' Kisten')],stern:['tore',n=>n+(n===1?' Tor':' Tore')]};
function alleinKachelBest(g){
  try{
    if(g==='run'){const ms=soloMem().best.runMs;return ms?'Deine Bestzeit: '+(ms/1000).toFixed(1)+' s':'';}
    const a=ALLEIN_KACHEL[g];if(!a||typeof kampagneRekordLesen!=='function')return '';
    const v=kampagneRekordLesen(a[0],g);return v>0?'Deine Bestmarke: '+a[1](v):'';
  }catch(e){return '';}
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
    ds.textContent=lock||(max===2&&n>2&&el.dataset.duell==='1'?'Zu zweit, die anderen schauen zu':
      ((typeof soloAllein!=='undefined'&&soloAllein&&alleinKachelBest(el.dataset.g))||ds.dataset.o));
    if(el.style)el.style.display=soloMode&&lock?'none':'';   // v16.60 (Liste U9): im Solo keine gesperrten Kacheln (Attrappe ohne style: nichts)
  });
  // v16.60 (Liste U9, Codex P1): im Solo keine leeren Mehrspieler-Gruppen; die Gruppen-Zeile sagt, mit wem man spielt
  document.querySelectorAll('.gcat').forEach(c=>{
    if(!c.style||typeof c.querySelectorAll!=='function'||c.id==='gcat-weiter')return;   // Regel 8: ohne echtes DOM nichts tun · Weiterspielen steuert menuOrdnen
    const offen=[...c.querySelectorAll('.tile')].some(t=>!(t.classList&&t.classList.contains('locked')));
    c.style.display=soloMode&&!offen?'none':'';
    const gn=c.querySelector('.gc-n');if(!gn||!gn.dataset)return;
    if(gn.dataset.o==null)gn.dataset.o=gn.textContent;
    gn.textContent=!soloMode?gn.dataset.o:soloGeist?'gegen deinen Geist':(typeof soloAllein!=='undefined'&&soloAllein)?'allein':'mit '+nameOf('bot');
    botMini(gn);                                        // v16.65 Z66: Bot-Figur statt Emoji
  });
  $('menu-hint').textContent=isHost?'Du wählst das Spiel für alle.':nameOf('0')+' wählt das Spiel …';
  menuOrdnen();
}

// ── v16.61 (Liste U8, Zero 16.12. „Startbildschirm auch angehen“) ────────────
// Weiterspielen: zuletzt gespielte Spiele und Abenteuer mit Fortschritt (gerätelokal), höchstens 4.
// Abzeichen: Spiele mit Leveln zeigen ihre Sterne. Raster: Spaltenzahl je Gruppe so, dass keine
// Kachel allein in der letzten Reihe steht (iPad/PC); am Handy nimmt eine übrige Kachel die ganze Breite.
const ZULETZT_KEY='arena_zuletzt';
function zuletztLesen(){try{const a=JSON.parse(localStorage.getItem(ZULETZT_KEY)||'[]');return Array.isArray(a)?a.filter(g=>GAMES[g]):[];}catch(e){return [];}}
function zuletztMerken(g){try{const a=zuletztLesen().filter(x=>x!==g);a.unshift(g);localStorage.setItem(ZULETZT_KEY,JSON.stringify(a.slice(0,6)));}catch(e){}}
function kampagneStand(g){
  if(typeof kampagneHat!=='function'||!kampagneHat(g)||typeof kampagneSterne!=='function')return null;
  // Level ohne Sterne (L.ohneSterne: freies Spiel, Belagerung, Probe) zählen weder im Zähler noch im Nenner (Prüfer v16.78 Befund 9)
  const Ls=GAMES[g].level;let s=0,n=0;try{Ls.forEach((L,i)=>{if(L&&L.ohneSterne)return;n++;s+=kampagneSterne(g,i);});}catch(e){return null;}
  return {sterne:s,max:n*3};
}
function menuSpalten(n){
  if(n<=4)return Math.max(1,n);
  for(const c of [4,3])if(n%c===0)return c;
  return n%4>=n%3?4:3;                                 // sonst die Reihe, die am vollsten endet
}
function menuOrdnen(){
  if(typeof document.querySelectorAll!=='function')return;
  const w=$('tiles-weiter'),wg=$('gcat-weiter');
  if(w&&wg&&w.style&&typeof w.querySelectorAll==='function'){
    w.textContent='';
    const orig=g=>document.querySelector('.gcat:not(#gcat-weiter) .tile[data-g="'+g+'"]');
    const offen=g=>{const t=orig(g);return t&&!t.classList.contains('locked');};
    const kpg=Object.keys(GAMES).filter(g=>{const k=kampagneStand(g);return soloMode&&k&&k.sterne>0;});
    const liste=[...new Set([...zuletztLesen(),...kpg])].filter(offen).slice(0,4);
    liste.forEach(g=>{const t=orig(g);const c=t.cloneNode(true);c.removeAttribute('style');c.classList.add('weiter');
      c.onclick=()=>t.click();c.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();t.click();}};
      c.tabIndex=0;c.setAttribute('role','button');w.appendChild(c);});
    wg.style.display=liste.length?'':'none';
  }
  document.querySelectorAll('.tile[data-g]').forEach(t=>{
    if(typeof t.querySelector!=='function')return;
    let b=t.querySelector('.abz');const k=soloMode?kampagneStand(t.dataset.g):null;
    if(!k){if(b)b.remove();return;}
    if(!b){b=document.createElement('span');b.className='abz';t.appendChild(b);}
    b.innerHTML=(typeof Sym!=='undefined'?Sym.html('stern'):'★')+k.sterne+' / '+k.max;
    b.setAttribute('aria-label',k.sterne+' von '+k.max+' Sternen');
  });
  document.querySelectorAll('.gcat .tiles').forEach(z=>{
    if(!z.style||typeof z.querySelectorAll!=='function')return;
    const sicht=[...z.querySelectorAll('.tile')].filter(t=>t.style.display!=='none'),n=sicht.length;
    z.style.setProperty('--sp',menuSpalten(n));
    sicht.forEach((t,i)=>t.classList.toggle('breit',n%2===1&&i===n-1));   // Handy: übrige Kachel über die ganze Breite
  });
}

// v13.7: Werkstatt-Numpad (Muster mathe_kompass P1) — die iPad-Tastatur bleibt
// zu (inputmode="none" am Feld), getippt wird hier; Hardware-Tastatur (Ziffern, Rücktaste, Enter)
// fängt seit v16.60 bindNumpad selbst ab (Liste S7).
function bindNumpad(padId,inputId,onOk){
  $(padId).addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    const i=$(inputId),d=b.dataset.d;
    if(!i||i.disabled)return;                          // v16.47 (Betatest A7): gesperrtes Feld nimmt auch über das Pad nichts an (vor „Bereit“/Countdown)
    if(d!==undefined){if(i.value.replace(/\D/g,'').length<4)i.value+=d;}
    else if(b.dataset.act==='back')i.value=i.value.slice(0,-1);
    else if(b.dataset.act==='ok')onOk();
  });
  // v16.60 (Liste S7, Antigravity A15): Hardware-Tastatur am PC/iPad-Tastatur: Ziffern, Rücktaste, Enter.
  // Nur wenn dieses Pad sichtbar ist und kein anderes Textfeld den Fokus hat.
  document.addEventListener('keydown',e=>{
    const p=$(padId),i=$(inputId);
    if(!p||!i||i.disabled||e.ctrlKey||e.metaKey||e.altKey||!p.offsetParent)return;
    const t=e.target;if(t&&t!==i&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA'||t.isContentEditable))return;
    if(t===i&&e.key!=='Enter')return;                    // Fokus im Feld: Ziffern tippt der Browser selbst
    if(/^[0-9]$/.test(e.key)){if(i.value.replace(/\D/g,'').length<4)i.value+=e.key;e.preventDefault();}
    else if(e.key==='Backspace'){i.value=i.value.slice(0,-1);e.preventDefault();}
    else if(e.key==='Enter'){onOk();e.preventDefault();}
  });
}

// ── Menü / Spielsteuerung ────────────────────────────────────
function enterMenu(){
  clearInterval(countT);countT=null;$('count').style.display='none';
  if(typeof aufEnde==='function')aufEnde();duell=null;   // v16.9
  if(typeof rtMenu==='function')rtMenu();
  if(typeof paarEnde==='function')paarEnde(true);       // Stufe P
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
    showOverlay('🤝 Gleichstand'+(st.length>top.length?' an der Spitze':'')+': '+liste+'!',sub,null,{art:'gleich',gewinner:top,runde});return 'gleich';}
  const w=top[0];
  showOverlay(w===myJid?'🏆 '+du:'✨ '+andere(nameOf(w)),sub,null,{art:w===myJid?'sieg':'andere',gewinner:[w],runde});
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
  const ov=$('overlay'),cl=ov&&ov.classList;if(!(cl&&typeof cl.contains==='function'&&cl.contains('active')))ovZaehler++;
  const e=ergebnisNorm(title,erg);
  if(e.art==='sieg'||e.art==='bestmarke'||/Rekord|geschafft/i.test(title))Klang.sieg();else Klang.ende();   // v16.2: Endmoment hörbar (weich, nie beschämend)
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

// ── v16.60 (Liste U2, Antigravity B19): Dialoge zugänglich ───────────────────
// Ergebnis, Levelwahl und Einstellungen sind modale Dialoge: role=dialog, aria-modal, Titel als Name,
// Hintergrund inert (Tab und Vorlesen bleiben im Dialog), Fokus hinein und beim Schließen zurück,
// Escape schließt, wo es einen Zurück-Weg gibt. Gesteuert über einen MutationObserver auf Klasse/Stil,
// damit die vielen bestehenden Öffnen/Schließen-Stellen unverändert bleiben. Muster: sperre.js.
const Dialoge={
  liste:[['overlay','ov-title',null,['btn-gear','btn-voll','toast','kw-karte']],   // v16.73: Hinweiskarte bleibt tippbar
         ['lvwahl','lv-titel','lv-zurueck',['toast','kw-karte']],
         ['settings','set-titel','btn-set-close',['toast','kw-karte']]],
  offen:null,traege:[],vorher:null,
  istOffen(el){return el.id==='overlay'?el.classList.contains('active'):!!el.style.display&&el.style.display!=='none';},
  auf(el,frei){
    if(document.body.classList.contains('sperre-an'))return;   // die Sperre führt selbst
    this.zu(true);this.offen=el;this.vorher=document.activeElement;
    for(const k of document.body.children){
      if(k===el||frei.includes(k.id)||k.inert||k.tagName==='SCRIPT')continue;
      k.inert=true;this.traege.push(k);}
    setTimeout(()=>{if(this.offen!==el)return;
      const z=[...el.querySelectorAll('button,input,select,[tabindex]')].find(b=>b.offsetParent&&!b.disabled);
      try{(z||el).focus({preventScroll:true});}catch(e){}},60);
  },
  zu(still){
    this.traege.forEach(k=>k.inert=false);this.traege=[];
    const war=this.offen,v=this.vorher;this.offen=null;this.vorher=null;
    if(!still&&war&&v&&v.isConnected&&v.offsetParent)try{v.focus({preventScroll:true});}catch(e){}
  },
  start(){
    if(typeof MutationObserver==='undefined'||!document.body)return;
    const st=$('settings');if(st){const t=st.querySelector('.ovcard>div');if(t&&!t.id)t.id='set-titel';}
    this.liste.forEach(([id,titel,zurueck,frei])=>{
      const el=$(id);if(!el)return;
      el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-labelledby',titel);
      if(!el.hasAttribute('tabindex'))el.setAttribute('tabindex','-1');
      let war=this.istOffen(el);
      new MutationObserver(()=>{const ist=this.istOffen(el);if(ist===war)return;war=ist;
        if(ist)this.auf(el,frei);else if(this.offen===el)this.zu();}).observe(el,{attributes:true,attributeFilter:['class','style']});
    });
    document.addEventListener('keydown',e=>{
      if(e.key!=='Escape'||!this.offen)return;
      const d=this.liste.find(x=>$(x[0])===this.offen);if(!d||!d[2])return;
      const b=$(d[2]);if(b&&b.offsetParent){e.preventDefault();b.click();}
    });
  }
};
Dialoge.start();

// ── v16.73 Hinweiskarte bei gemischten Fassungen (Zero 17.12.: „Hinweiskarte“, keine Sperre) ─────────────
// Erscheint nur, wenn das Paketformat der Kristallwacht nicht passt (kwFormat in util.js); sonst bleibt es beim
// ruhigen Toast. Sie sperrt nichts: Ein Tipp auf „Verstanden“, Enter oder Escape schließt sie, der Start läuft
// daneben weiter. Je Raum und Gerät einmal im Raum und einmal vor der Kristallwacht; ein neues älteres Gerät
// öffnet sie wieder (mit allen Namen). Enter und Escape fängt die Karte vor dem Dialog darunter (Levelwahl).
const FassKarte={
  gesehen:{},vorher:null,tasten:false,kurz:'',   // gesehen leert cleanupRoom (je Betreten eines Raums)
  namen(l){return l.length<2?(l[0]||''):l.slice(0,-1).join(', ')+' und '+l[l.length-1];},
  zeigen(schluessel,titel,saetze,kurz){   // schluessel: Text oder Liste; die Karte kommt, wenn einer davon neu ist; kurz: Toast, falls das Spiel sie schließt
    if(typeof document==='undefined'||!document.body||typeof document.createElement!=='function')return;   // Prüfstände ohne DOM
    const ks=[].concat(schluessel);if(ks.every(k=>this.gesehen[k]))return;ks.forEach(k=>{this.gesehen[k]=1;});
    if(!this.tasten&&typeof window!=='undefined'&&window.addEventListener){this.tasten=true;
      window.addEventListener('keydown',e=>{if(!this.offen()||(e.key!=='Escape'&&e.key!=='Enter'))return;
        e.preventDefault();e.stopImmediatePropagation();this.zu();},true);}
    let el=$('kw-karte');
    if(!el){el=document.createElement('div');el.id='kw-karte';
      el.setAttribute('role','alertdialog');el.setAttribute('aria-modal','false');
      el.setAttribute('aria-labelledby','kw-karte-titel');el.setAttribute('aria-describedby','kw-karte-text');
      el.innerHTML='<div class="kwk-box"><div class="kwk-titel" id="kw-karte-titel"></div>'+
        '<div class="kwk-text" id="kw-karte-text"></div><button class="btn btn-a kwk-ok" type="button">Verstanden</button></div>';
      el.querySelector('.kwk-ok').addEventListener('click',()=>this.zu());
      document.body.appendChild(el);}
    el.querySelector('.kwk-titel').textContent=titel;
    const tx=el.querySelector('.kwk-text');tx.textContent='';
    saetze.forEach(s=>{const p=document.createElement('p');p.textContent=s;tx.appendChild(p);});
    el.inert=false;this.kurz=kurz||titel+'.';
    if(!el.classList.contains('an'))this.vorher=document.activeElement;
    el.classList.add('an');
    setTimeout(()=>{try{if(this.offen())el.querySelector('.kwk-ok').focus({preventScroll:true});}catch(e){}},120);   // nach dem Fokus der Dialoge (60 ms)
  },
  zu(){
    if(!this.offen())return;
    $('kw-karte').classList.remove('an');
    const v=this.vorher;this.vorher=null;
    if(v&&v.isConnected&&v.offsetParent)try{v.focus({preventScroll:true});}catch(e){}
  },
  offen(){const el=$('kw-karte');return !!(el&&el.classList&&el.classList.contains&&el.classList.contains('an'));}   // auch an Prüfständen ohne DOM
};
const KWK_TUN=['Dort oben „Aktualisieren“ tippen.','Kein Knopf zu sehen? Dann die Arena dort schließen und mit Internet neu öffnen.'];
// Gastgeber: nennt die Geräte mit älterer Arena (kwFremdeGeraete in host.js). anlass 'raum' oder 'start'.
function fassungKarteHost(anlass){
  if(!isHost||typeof kwFremdeGeraete!=='function')return;
  const [alt,neu]=kwFremdeGeraete();
  if(anlass==='raum'&&typeof game!=='undefined'&&game&&(alt.length||neu.length)){   // mitten im Spiel keine Karte über dem Feld
    toast(FassKarte.namen(alt.length?alt:['Dieses Gerät'])+(alt.length>1?' haben':' hat')+' eine ältere Arena.',9000);return;}
  if(alt.length){
    const wer=FassKarte.namen(alt)+(alt.length>1?' haben':' hat')+' eine ältere Arena.';
    FassKarte.zeigen(alt.map(n=>anlass+'|'+roomCode+'|a|'+n),'Ältere Arena im Raum',
      [wer,'Die Kristallwacht läuft dort dann nicht richtig.'].concat(KWK_TUN,['Starten könnt ihr trotzdem.']),wer);
  }else if(neu.length){
    FassKarte.zeigen(anlass+'|'+roomCode+'|n','Dieses Gerät hat eine ältere Arena',
      ['Die Kristallwacht läuft dann nicht richtig.','Hier oben „Aktualisieren“ tippen.',
       'Kein Knopf zu sehen? Dann die Arena schließen und mit Internet neu öffnen.','Starten könnt ihr trotzdem.']);
  }
}
// Gast: hf = Format des Raums. Älter → das leitende Gerät aktualisiert; neuer → dieses Gerät.
function fassungKarteGast(hf){
  const leiter=(roster&&roster[0]&&roster[0][0]==='0'&&roster[0][1])?safeName(roster[0][1]):'';
  if(hf<KW_FORMAT){
    FassKarte.zeigen('gast|'+roomCode+'|a','Der Raum hat eine ältere Arena',
      [(leiter?'Das Gerät von '+leiter:'Das Gerät')+' leitet den Raum.','Es hat eine ältere Arena.',
       'Die Kristallwacht läuft dann nicht richtig.'].concat(KWK_TUN));
  }else{
    FassKarte.zeigen('gast|'+roomCode+'|n','Dieses Gerät hat eine ältere Arena',
      ['Die Kristallwacht läuft dann nicht richtig.','Hier oben „Aktualisieren“ tippen.',
       'Kein Knopf zu sehen? Dann die Arena schließen und mit Internet neu öffnen.']);
  }
}

// ── v16.60 (Liste U3, Antigravity B20): Ansagen, Beschriftungen, Gliederung ───
// Toast und Statuszeilen werden vorgelesen (aria-live), jedes Feld-Label zeigt auf sein Eingabefeld,
// jeder Bildschirm ist ein Hauptbereich und der große Titel eine Überschrift erster Ebene.
(function zugang(){
  if(typeof document==='undefined'||!document.body||typeof document.body.setAttribute!=='function')return;
  const t=$('toast');if(t){t.setAttribute('role','status');t.setAttribute('aria-live','polite');}
  document.querySelectorAll('.status,#hand-status,#room-status,#login-status').forEach(s=>{s.setAttribute('aria-live','polite');s.setAttribute('role','status');});
  let n=0;
  document.querySelectorAll('.field').forEach(f=>{const l=f.querySelector('label'),i=f.querySelector('input,select,textarea');
    if(!l||!i||l.htmlFor||l.contains(i))return;if(!i.id)i.id='feld-'+(++n);l.htmlFor=i.id;});
  document.querySelectorAll('.screen').forEach(s=>s.setAttribute('role','main'));   // nur der sichtbare zählt (display:none fällt aus dem Baum)
  document.querySelectorAll('.screen .title').forEach(h=>{h.setAttribute('role','heading');h.setAttribute('aria-level','1');});
})();

// ── v16.60 (Liste U4, Antigravity B21): Brettspiele per Tastatur ─────────────
// Ein Tab-Halt je Brett (roving tabindex), Pfeiltasten wandern im Raster, Enter/Leertaste tippt das Feld.
// name(i) liefert die Ansage je Feld. Einmal je Brett (dataset.tast), danach bleiben die Felder bestehen.
function brettTastatur(bd,spalten,label,name){
  if(!bd||typeof bd.setAttribute!=='function'||bd.dataset.tast)return;bd.dataset.tast='1';   // Prüfstände ohne DOM: nichts tun
  const felder=()=>[...bd.children].filter(k=>k.nodeType===1);
  bd.setAttribute('role','group');bd.setAttribute('aria-label',label);
  felder().forEach((f,i)=>{f.setAttribute('role','button');f.tabIndex=i===0?0:-1;f.setAttribute('aria-label',name(i));});
  bd.addEventListener('keydown',e=>{
    const fs=felder(),i=fs.indexOf(document.activeElement);if(i<0)return;
    const z=Math.floor(fs.length/spalten),schritt={ArrowRight:1,ArrowLeft:-1,ArrowDown:spalten,ArrowUp:-spalten}[e.key];
    if(schritt!==undefined){let j=i+schritt;
      if(Math.abs(schritt)===1&&Math.floor(j/spalten)!==Math.floor(i/spalten))j=i;   // nicht über den Zeilenrand
      if(j<0||j>=fs.length||z<1)j=i;
      fs[i].tabIndex=-1;fs[j].tabIndex=0;fs[j].focus();e.preventDefault();}
    else if(e.key==='Enter'||e.key===' '){fs[i].click();e.preventDefault();}
  });
}

// iPad (Zero 21.12.: „Zoom wird ungewollt ausgelöst“, Kristallwacht, zwei Finger und schnelles Tippen): Safari auf dem iPad
// übergeht user-scalable=no. Das Kneifen kommt als gesturestart/gesturechange (nur WebKit) und lässt sich dort abbrechen;
// den Doppeltipp-Zoom verhindert touch-action im Spielbereich (g_koop.css). Probe: _tests/zoom_probe.py
if(typeof document!=='undefined'&&typeof document.addEventListener==='function')
  ['gesturestart','gesturechange','gestureend'].forEach(t=>document.addEventListener(t,e=>{if(e.cancelable)e.preventDefault();},{passive:false}));
