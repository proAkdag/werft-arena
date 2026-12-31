/* ═ ui.js · Teil 1 von 5 aus ui.js (Z109): Anzeige-Helfer
   Nur verschoben, nicht geändert; Reihenfolge in build.py JS_ORDER. */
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
      +(jid===myJid?'<b>'+esc(name)+(name==='Du'||(typeof HAELFTE!=='undefined'&&HAELFTE&&GETEILT[gameId]!=='split')?'':' (du)')+'</b>':esc(name));   // v16.60 (Liste U9): nicht „Du (du)“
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
  const n=playerCount(),fast=roomTp==='p2p',halb=typeof HAELFTE!=='undefined'&&!!HAELFTE;   // halb: zu zweit an einem Gerät
  document.querySelectorAll('.tile').forEach(el=>{
    const ds=el.querySelector('.ds');
    if(!ds.dataset.o)ds.dataset.o=ds.textContent;
    const max=parseInt(el.dataset.max||'9');
    const min=parseInt(el.dataset.min||'2');             // v10.4
    const needRt=el.classList.contains('rt');
    let lock='';
    if(halb)lock=geteiltSperre(el.dataset.g);
    if(lock||(halb&&el.dataset.g==='imp'));else if(soloMode&&soloGeist&&el.dataset.g!=='run')lock='Geist-Rennen: nur Blitzrechnen.';   // v13.2
    else if((typeof soloAllein!=='undefined'&&soloAllein)){if(!ALLEIN_KANN[el.dataset.g])lock='Nur mit Bot oder Mitspielern.';}   // v16.55: allein ohne Bot (solo.js)
    else if(soloMode&&!BOT_KANN[el.dataset.g])lock='Nur mit Mitspielern.';   // v12.6: Imposter lebt vom Gespräch
    else if(n<min)lock='Ab '+min+' Spielern.';
    else if(n>max&&!(max===2&&el.dataset.duell==='1'))lock=max===2?'Nur zu zweit spielbar.':'Nur bis '+max+' Spieler.';   // v16.9: duell-fähige Zweierspiele: 2 spielen, Rest schaut zu
    else if(needRt&&!fast)lock='Braucht die Blitz-Verbindung.';
    el.classList.toggle('locked',!!lock);
    el.setAttribute('aria-disabled',lock?'true':'false');   // v13.8 (Codex D2): Hilfstechnik sieht die Sperre
    ds.textContent=lock||(halb&&el.dataset.g==='imp'?'Reicht das Gerät herum. Ab 3 Spielern.':max===2&&n>2&&el.dataset.duell==='1'?'Zu zweit, die anderen schauen zu':
      ((typeof soloAllein!=='undefined'&&soloAllein&&alleinKachelBest(el.dataset.g))||ds.dataset.o));
    if(el.style)el.style.display=(soloMode||halb)&&lock?'none':'';   // v16.60 (Liste U9): im Solo und an einem Gerät keine gesperrten Kacheln (Attrappe ohne style: nichts)
  });
  // v16.60 (Liste U9, Codex P1): im Solo keine leeren Mehrspieler-Gruppen; die Gruppen-Zeile sagt, mit wem man spielt
  document.querySelectorAll('.gcat').forEach(c=>{
    if(!c.style||typeof c.querySelectorAll!=='function'||c.id==='gcat-weiter')return;   // Regel 8: ohne echtes DOM nichts tun · Weiterspielen steuert menuOrdnen
    const offen=[...c.querySelectorAll('.tile')].some(t=>!(t.classList&&t.classList.contains('locked')));
    c.style.display=(soloMode||halb)&&!offen?'none':'';
    const gn=c.querySelector('.gc-n');if(!gn||!gn.dataset)return;
    if(gn.dataset.o==null)gn.dataset.o=gn.textContent;
    gn.textContent=!soloMode?gn.dataset.o:soloGeist?'gegen deinen Geist':(typeof soloAllein!=='undefined'&&soloAllein)?'allein':'mit '+nameOf('bot');
    botMini(gn);                                        // v16.65 Z66: Bot-Figur statt Emoji
  });
  $('menu-hint').textContent=halb&&geteiltKlein()?'Auf Tablet und PC gibt es '+Object.values(GETEILT).filter(a=>a==='split').length+' Spiele mehr.':isHost?'Du wählst das Spiel für alle.':nameOf('0')+' wählt das Spiel …';
  menuOrdnen();
}

