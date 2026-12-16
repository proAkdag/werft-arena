// ── v12.1 LOBBY: „Ein Treffpunkt, zwei Wege" (Plan Teil D · TW-Protokoll adaptiert) ──
// Presence-Herzschlag 8 s · Poll 4 s · offline ab 25 s (TermWarriors-erprobte Zahlen).
// EIN Slot pro Person trägt alles: p_<uid> {name, uid, s, room?, n?, max?, t}.
//   s='frei'  … in der Lobby, ansprechbar
//   s='host'  … hat einen OFFENEN Warteraum → erscheint als „Offener Raum" [Beitreten]
//   s='raum'  … in einem Warteraum (als Mitspieler)
//   s='spiel' … Raum läuft (started)
// Das Raum-Angebot lebt IN der Presence: der Host-Herzschlag hält es frisch,
// ein Absturz lässt es nach 25 s von selbst verschwinden — kein Lösch-Protokoll.
// Der Herzschlag läuft IMMER weiter (auch im Raum/Spiel, 1 Write/8 s); nur der
// Lobby-POLL pausiert im Raum (A2-Lehre: Loops nie doppelt).
const LB_BEREICH='LOBBY',LB_HB=8000,LB_POLL=4000,LB_STALE=25000;
// v16.61 Z59 (Antigravity §4): Im Raum und im Spiel kann niemand beitreten — dort schreibt der Herzschlag nur, wenn
// seit dem letzten Schreiben 20 s vergangen sind (beim 8-s-Takt also alle 24 s statt 8 s). Ändert sich der Status,
// schreibt der nächste Takt sofort.
// Wer so selten schreibt, gilt erst nach 60 s als weg (LB_STALE_RUHIG). Ältere Geräte (vor v16.61) lesen die Lobby in
// alter Form (WA2_LOBBY) und sehen neue Geräte gar nicht, und umgekehrt.
const LB_HB_RUHIG=20000,LB_STALE_RUHIG=60000;
let lbHbTimer=null,lbPollTimer=null,lbPollBusy=false,lbHbZuletzt=0,lbHbStatus='';
let lbLast={};                                         // v13.5 (Codex A7): uid → letzte Lebenszeit (srv-ms) — w.o. prüft echte Presence
function lbLebt(uid){const s=lbLast[uid];return !!(s&&srvNow()-s<60000);}

function lbStatus(){                                   // Presence aus dem globalen Zustand ableiten
  if(roomCode&&started)return 'spiel';
  if(roomCode&&isHost)return 'host';
  if(roomCode)return 'raum';
  return 'frei';
}
// v16.63 Lobby zuerst (Zero 16.12.): Der Host-Eintrag trägt auch Spiel (g), Alter des Raums (alt, ms beim Schreiben;
// der Leser rechnet die Server-Schreibzeit dazu, so stört keine Geräteuhr) und h=1. Laufende und private Räume stehen
// mit h=1 in der Lobby, aber ohne Raumcode: Kinder sehen sie nicht, die Lehrkraft (glLehrer) sieht sie zur Übersicht.
let lbSeit={code:'',t:0};
function lbPresence(){
  const p={name:myName||myFullname.split(' ')[0]||'Spieler',uid:myUserId,s:lbStatus(),t:now()};
  if(isHost&&roomCode){
    if(lbSeit.code!==roomCode)lbSeit={code:roomCode,t:now()};
    p.h=1;p.n=roster.length;p.max=MAXPLAYERS;p.alt=now()-lbSeit.t;if(gameId)p.g=gameId;
    if(p.s==='host'&&!roomPrivat)p.room=roomCode;     // v14.0: privat = kein Lobby-Angebot
    else if(roomPrivat)p.pr=1;
  }
  return p;
}
function lbSpielName(g){
  try{const t=g&&document.querySelector('.tile[data-g="'+g+'"] .nm');if(t&&t.textContent)return t.textContent.trim();}catch(e){}
  return g||'';
}
// „Raum von Anna (2/8), Viererreihe, seit 3 min“ — ohne Malpunkt als Trenner (U7)
function lbRaumText(v){
  const min=Math.floor(((v.alt||0)+glAge(v))/60000);
  return 'Raum von '+esc(safeName(v.name))+' ('+(v.n||1)+'/'+(v.max||MAXPLAYERS)+')'
    +(v.g?', '+esc(lbSpielName(v.g)):'')
    +(v.alt!==undefined?(min>=1?', seit '+min+' min':', gerade eröffnet'):'');
}
function lbWriteHb(){
  if(!myUserId||!glId)return;
  const p=lbPresence();lbHbZuletzt=now();lbHbStatus=p.s+'|'+(p.room||'')+'|'+(p.n||'');
  glPut(LB_BEREICH,'p_'+myUserId,p).catch(()=>{});
  lbBruecke(p);
}
function lbHbTakt(){                                   // v16.61: alle 8 s; im Raum/Spiel nur jeder dritte Takt, außer der Status änderte sich
  if(!myUserId||!glId)return;
  const p=lbPresence(),st=p.s+'|'+(p.room||'')+'|'+(p.n||'');
  const takt=(p.s==='spiel'||p.s==='raum')?LB_HB_RUHIG:0;
  if(st!==lbHbStatus||now()-lbHbZuletzt>=takt)lbWriteHb();
  else lbBruecke(p);
}
// Brücke (moodle.js glBruecke): Wer einen öffentlichen Raum anbietet, steht alle 16 s auch in der alten Lobby
// (WA2_LOBBY). Ältere Geräte werten Einträge bis 25 s als frisch und sehen so das Raum-Angebot.
let lbAltZuletzt=0;
function lbBruecke(p){
  if(!glBruecke||p.s!=='host'||!p.room||now()-lbAltZuletzt<16000)return;
  lbAltZuletzt=now();
  glPut(LB_BEREICH,'p_'+myUserId,p,true).catch(()=>{});
}
function startLobby(){
  stopLobbyPoll();
  if(lbHbTimer)clearInterval(lbHbTimer);
  lbWriteHb();
  lbHbTimer=setInterval(lbHbTakt,LB_HB);
  lbPollTimer=setInterval(lbPoll,LB_POLL);
  lbPoll();
}
function stopLobbyPoll(){                              // Raum betreten: Poll aus, Herzschlag läuft weiter
  if(lbPollTimer){clearInterval(lbPollTimer);lbPollTimer=null;}
}
function stopLobbyAll(){                               // Abmelden: alles aus
  stopLobbyPoll();
  if(lbHbTimer){clearInterval(lbHbTimer);lbHbTimer=null;}
}
async function lbPoll(){
  if(lbPollBusy||!myUserId||!glId)return;
  lbPollBusy=true;
  try{
    const map=await glRead(LB_BEREICH);
    renderLobby(glOwned(map,'p_'));                    // Identitäts-Eisengesetz: nur echte Autoren
  }catch(e){clog('lobby err',e.message||e);}
  finally{lbPollBusy=false;}
}
// Baut beide Listen als HTML-String (esc-Pflicht: Namen sind Fremd-Strings).
function renderLobby(pres){
  const leute=[],raeume=[],uebersicht=[];             // uebersicht: nur für die Lehrkraft (laufend, privat, voll)
  for(const slot in pres){
    const v=pres[slot];
    if(!v||!v.uid)continue;
    lbLast[v.uid]=srvNow()-glAge(v);                   // v13.5: Presence-Gedächtnis (auch eigene/stale)
    if(v.uid===myUserId)continue;
    if(glAge(v)>=((v.s==='spiel'||v.s==='raum')?LB_STALE_RUHIG:LB_STALE))continue;   // offline ab 25 s (im Raum/Spiel 60 s) — v13.5 (Codex A9): SERVER-Schreibzeit statt Client-t
    leute.push(v);
    if(v.s==='host'&&v.room&&(v.n||1)<(v.max||MAXPLAYERS))raeume.push(v);
    else if(v.h&&typeof glLehrer!=='undefined'&&glLehrer)uebersicht.push(v);
  }
  leute.sort((a,b)=>String(a.name).localeCompare(String(b.name)));
  raeume.sort((a,b)=>(a.t||0)-(b.t||0));
  uebersicht.sort((a,b)=>(b.alt||0)-(a.alt||0));

  const rEl=$('lobby-rooms');
  if(rEl){
    const zu=v=>v.s==='spiel'?'im Spiel':(v.n||1)>=(v.max||MAXPLAYERS)?'voll':'wartet';
    rEl.innerHTML=(raeume.length
      ?raeume.map(v=>'<div class="lobrow"><span>'+lbRaumText(v)
        +'</span><button class="btn-join-lobby" data-room="'+esc(String(v.room))+'">Beitreten</button></div>').join('')
      :'<div class="lobhint">Kein offener Raum — eröffne einen!</div>')
      +uebersicht.map(v=>'<div class="lobrow lob-lehrer"><span>'+lbRaumText(v)+'</span><span class="lobstate busy">'
        +(v.pr?'privat, ':'')+zu(v)+'</span></div>').join('');
    rEl.querySelectorAll('.btn-join-lobby').forEach(b=>{
      b.onclick=()=>{myName=$('my-name').value.trim()||'Spieler';joinerJoinRoom(b.dataset.room);};
    });
  }
  const lEl=$('lobby-list');
  if(lEl){
    const stTxt={frei:'● bereit',host:'🎮 Raum offen',raum:'🚪 im Raum',spiel:'⚔ im Spiel'};
    lEl.innerHTML=leute.length
      ?leute.map(v=>'<div class="lobrow"><span>'+esc(safeName(v.name))+'</span><span class="lobstate '
        +(v.s==='frei'?'frei':'busy')+'">'+(stTxt[v.s]||'●')+'</span></div>').join('')
      :'<div class="lobhint">Noch niemand da — warte auf Mitspieler …</div>';
  }
}
// Best-effort-Aufräumen beim Schließen (TW-Muster): eigene Einträge weg.
window.addEventListener('beforeunload',()=>{try{stopLobbyAll();glSweepMine();}catch(e){}});
