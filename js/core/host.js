// ═══ HOST: Signaling-Loop — beantwortet jedes neue Joiner-Offer ═══
// v13.8 (Codex A2): School-jids tragen die uid im Namen (u<uid>) — ein Slot zählt
// nur, wenn der SERVER-Autor zur behaupteten uid passt. Schließt auch die ERST-
// Belegung (vorher band die Bindung erst ab dem zweiten Kontakt). Gast-jids ohne
// uid bleiben unangetastet.
function jidEcht(jid,uid){const m=/^u(\d+)$/.exec(jid);return !m||uid===undefined||+m[1]===uid;}
// v13.8 (Codex A2): EIN Basis-Schema für BEIDE Zustandswege (DC-up UND Poll).
function gueltigesG(g){return !!(g&&typeof g==='object'&&typeof g.id==='string'&&(GAMES[g.id]||g.id==='auf'||g.id==='paar'));}   // v16.9: auch der Aufstellungs-Wunsch · Stufe P: Wartende im Paarbetrieb
function activePeerCount(){return Object.keys(peers).filter(j=>['p2p','poll'].includes(peers[j].mode)).length;}
function hostReapPeers(){
  const t=now();let changed=false;
  for(const j in peers){const P=peers[j];
    if(P.mode==='dead'||(P.mode==='connecting'&&t-(P.born||0)>50000)){    // ICE tot / Versuche vorbei
      try{P.pc&&P.pc.close()}catch(e){}
      if(P._sigId)deadSeen['o_'+j]=P._sigId;       // v10.7: dieses sig_o nie wieder beantworten
      delete peers[j];delete players[j];changed=true;clog('Reap connecting:',j);
    }else if(P.mode==='p2p'&&P._uid!==undefined&&t-P.lastSeen>(P.pause?PAUSE_MS:10000)){   // v16.58: Gast im Hintergrund → 60 s
      // v16.0 Wächter: stiller Blitz (WLAN-Wechsel schließt den Kanal oft nicht) —
      // der Joiner pingt alle 2 s; 10 s Stille → ruhiger Weg (Schulmodus; Gäste ohne Glossar nicht).
      nlog('Blitz zu',j,'still seit',Math.round((t-P.lastSeen)/1000),'s ·',sichtText(),P.pause?'· Gast pausiert':'');
      hostDcLost(j,P);
    }else if(P.mode==='poll'&&t-P.lastSeen>35000){
      // v10.7: 35 s statt 20 s — ein einziger zäher wsCall (15-s-Timeout) plus
      // serialisierte Ticks riss sonst LEBENDE Poll-Spieler aus dem Roster.
      // v13.4 (Codex A3): EIN Disconnect-Pfad — onPeerLost räumt UND informiert
      // das Spiel (onLeave/Menü-Rückfall liefen beim Poll-Reap sonst nie).
      clog('Reap poll:',j);
      onPeerLost(j);
    }
  }
  if(changed){rebuildRoster();updateTp();}
}
const HOST_BLITZ_LESEN=6000;                            // v16.61 Z59: Lesetakt im reinen Blitz-Spiel (sonst 1,2 s)
// Brücke (moodle.js glBruecke): Anker und ein Schnappschuss nur mit Fassung in alter Form (WA2_<raum>_…). Ein Gerät
// vor v16.61 findet damit den Raum und zeigt beim Beitritt seinen Fassungshinweis (join.js applySnap seit v16.54).
// Keine Spieldaten, kein Roster außer dem Host: Das alte Gerät wird nie aufgenommen. Beim Eröffnen und alle 4 min.
function hostBruecke(){
  if(!glBruecke||!roomCode)return;
  glPut(roomCode,'room',{room:roomCode,host:myName,t:now(),v:APP_VERSION,kf:KW_FORMAT},true).catch(()=>{});
  glPut(roomCode,'all',{seq:1,roster:[['0',myName]],tp:'poll',started:false,ctrl:null,pl:{},v:APP_VERSION,kf:KW_FORMAT,nw:[0,0]},true).catch(()=>{});
}
function hostStartSignaling(){
  if(sigTimer)clearInterval(sigTimer);
  let inflight=false;                                    // v10.3: Ticks nie überlappen lassen
  const fullTold={};                                     // v10.6: Voll-Absage nur 1× pro Offer
  let letzteLesung=0;lastSnapInhalt='';
  hostBruecke();
  sigTimer=setInterval(async()=>{
    if(inflight)return;inflight=true;
    try{
      hostReapPeers();
      // v16.61 Z59 (Antigravity §4): Läuft das Spiel und tragen alle Gäste den Blitz, braucht das Glossar nur noch
      // späte Angebote (neuer Blitz-Versuch nach einem Abriss) und Rückfälle. Fällt ein Gast auf den ruhigen Weg,
      // zählt er sofort als Poll-Gast (hostDcLost, Stille-Wächter 10 s), und der Takt ist wieder 1,2 s.
      const ruhig=started&&pollPeerCount()===0&&!Object.keys(peers).some(j=>peers[j].mode==='connecting');
      if(ruhig&&now()-letzteLesung<HOST_BLITZ_LESEN)return;
      letzteLesung=now();
      if(now()-lastAnchorW>240000){                          // Anker alle 4 min erneuern — sonst gilt er
        lastAnchorW=now();hostBruecke();                     // nach 10 min als stale und ein fremder
        glWrite('room',{room:roomCode,host:myName,t:now()})  // Lehrer-Sweep darf ihn löschen
          .catch(()=>{});
      }
      const room=await glReadRoom();
      for(const slot in room){
        if(slot.indexOf('sig_o_')===0){
          const jid=slot.slice(6),o=room[slot];
          if(!o||o.room!==roomCode)continue;
          if(!peers[jid]&&deadSeen['o_'+jid]&&o._id<=deadSeen['o_'+jid])continue;   // v10.7: Leiche
          if(!jidEcht(jid,o._uid)){clog('jid-Fälschung verworfen:',jid,'Autor',o._uid);continue;}   // v13.8
          const p=peers[jid];
          // v13.4 (Codex A2): jid ↔ Server-Autor binden — ein fremder Autor darf
          // eine bestehende jid nicht kapern (School-Modus; Gast-Pfad hat kein _uid).
          if(p&&p._uid!==undefined&&o._uid!==undefined&&p._uid!==o._uid){clog('jid-Kaperung verworfen:',jid);continue;}
          if(p&&p.oid===o.oid)continue;               // schon beantwortet
          if(activePeerCount()>=MAXPLAYERS-1&&!p){    // Geister zählen NICHT mit
            if(!fullTold[jid+o.oid]){fullTold[jid+o.oid]=1;   // v10.6: Joiner nicht raten lassen
              glWrite('sig_a_'+jid,{oid:o.oid,full:1,room:roomCode}).catch(()=>{});}
            continue;}
          // v16.0 (B1): NICHT mehr seriell — jedes Angebot läuft in einem eigenen
          // Ablauf. hostAnswer reserviert oid/Slot synchron vor dem ersten await,
          // der oid-Check oben verhindert die Doppelantwort im nächsten Tick.
          hostAnswer(jid,o).catch(e=>nlog('Antwort an',jid,'fehlgeschlagen:',e.message||e));
        }
        if(slot.indexOf('st_o_')===0){                 // Poll-Teilnehmer meldet sich
          const jid=slot.slice(5),v=room[slot];
          if(!v)continue;
          if(!peers[jid]&&deadSeen['st_'+jid]&&v._id<=deadSeen['st_'+jid])continue;   // v10.7: Leiche
          // v12.5 (Browser-Beweis-Fund): Steigt der Joiner auf Poll um (st_o NEUER
          // als sein sig_o), blockierte der zombie-connecting-Peer die Aufnahme
          // bis zum 50-s-Reap. Jetzt: bewussten Umstieg sofort übernehmen.
          if(!jidEcht(jid,v._uid)){clog('jid-Fälschung (Poll) verworfen:',jid,'Autor',v._uid);continue;}   // v13.8
          const P0=peers[jid];
          if(P0&&P0._uid!==undefined&&v._uid!==undefined&&P0._uid!==v._uid){clog('jid-Kaperung (Poll) verworfen:',jid);continue;}   // v13.4 (Codex A2)
          // v16.0: Ein Gerät, dessen Blitz-Versuch noch läuft (oder scheiterte), ist
          // über den ruhigen Weg SOFORT dabei — der Blitz-Versuch bleibt bestehen
          // und übernimmt, sobald sein DataChannel steht (früher: Versuch verworfen).
          if(P0&&(P0.mode==='connecting'||P0.mode==='dead')){
            if(P0.mode==='dead'){try{P0.pc&&P0.pc.close()}catch(e){}P0.pc=null;}
            P0.mode='poll';P0.lastSeen=now();P0._stId=v._id;
            nlog('ruhig dabei:',jid,P0.pc?'(Blitz-Versuch läuft weiter)':'');
            rebuildRoster();
          }
          if(!peers[jid]){
            if(activePeerCount()>=MAXPLAYERS-1){
              if(!fullTold[jid+'st']){fullTold[jid+'st']=1;   // v16.0: Absage auch auf dem ruhigen Weg
                glWrite('sig_a_'+jid,{oid:'st',full:1,room:roomCode}).catch(()=>{});}
              continue;}
            nlog('ruhig dabei:',jid);
            peers[jid]={mode:'poll',name:safeName(v.n)||'?',lastSeen:now(),_stId:v._id,_uid:v._uid};
            clog('Poll-Teilnehmer',jid);
            rebuildRoster();
          }
          if(peers[jid].mode==='poll'){
            // v16.0: nur ein NEUER Eintrag (neue Server-ID) ist ein Herzschlag — ein
            // liegengebliebener alter st_o hielt ein verschwundenes Gerät sonst ewig im Raum.
            if(v._id!==peers[jid]._stId){peers[jid].lastSeen=now();peers[jid]._stId=v._id;}
            if(v.n)peers[jid].name=safeName(v.n);
            hostVersionPruefen(jid,v.v,v.kf);
            if(v.pf)peers[jid]._pf=1;                   // Stufe P: kann „alle gleichzeitig“
            // v10.6 MESSBEFUND „Bereit kommt nie an": Poll-Zustände wurden nur in
            // players[] gelegt, game.onSnap() lief NIE → checkRdy sah das letzte
            // „Bereit" eines Poll-Spielers erst beim nächsten fremden Ereignis.
            if(gueltigesG(v.g)){players[jid]=v.g;if(game&&game.onSnap)game.onSnap();if(paarTab)paarRosterPruef();}   // v13.8 (Codex A2): Poll-Pfad prüft dasselbe Schema · Stufe P: Meldung lesen
            snapDirty=true;
          }
        }
      }
      updateTp();
      if(pollPeerCount()>0)await hostWriteSnap();      // Bridge: Snapshot ins Glossar
    }catch(e){clog('hostSig err',e.message||e);}
    finally{inflight=false;}
  },1200);
}
async function hostAnswer(jid,o){
  nlog('Blitz-Angebot von',jid,'Versuch',o.att,'·',candSummary(o.sdp));
  // v10.3: Slot synchron VOR jedem await reservieren — der oid-Check im Loop
  // stoppt den nächsten Tick (sonst zwei PCs pro jid).
  // v16.0: Den bestehenden Eintrag WEITERNUTZEN — ein Gerät auf dem ruhigen Weg
  // bleibt im Roster, während sein Blitz-Versuch läuft (früher ersetzte der
  // 'connecting'-Eintrag den Poll-Spieler und warf ihn kurz aus dem Raum).
  let P=peers[jid];
  if(P&&P.pc){try{P.pc.close()}catch(e){}}             // älterer Blitz-Versuch dieses Geräts
  if(!P){P={name:safeName(o.name)||'?',mode:'connecting',lastSeen:now(),born:now(),_uid:o._uid};peers[jid]=P;}
  if(P.mode==='p2p'){P.mode='poll';P.lastSeen=now();P.dc=null;}   // Gerät baut neu auf → solange ruhig
  P.oid=o.oid;P._sigId=o._id;P.dc=null;P.dcs=null;
  if(o.name)P.name=safeName(o.name);
  // v16.0 (B1): KEIN Mikrofon-Dialog mehr in der Signaling-Schleife — die
  // Blitz-Freigabe holt der Host einmal beim Eröffnen des Raums (hostOpenRoom).
  const pc=new RTCPeerConnection(rtcConfig());
  P.pc=pc;
  pc.oniceconnectionstatechange=()=>{
    nlog('Blitz',jid,'ICE',pc.iceConnectionState);
    if(pc.iceConnectionState!=='failed'||P.pc!==pc)return;
    const zeile=pc.__zeile?Promise.resolve():netScheitern(pc,'Blitz zu '+jid,o.sdp);pc.__zeile=1;   // v16.56: vor dem Schließen
    if(P.mode==='connecting')P.mode='dead';            // nie ruhig dabei gewesen → Reaper räumt
    else{P.pc=null;zeile.finally(()=>{try{pc.close()}catch(e){}});}   // ruhig dabei → bleibt ruhig; erst Zeile, dann zu
  };
  pc.ondatachannel=e=>{
    const dc=e.channel;
    dc.onopen=()=>{
      if(peers[jid]!==P||P.pc!==pc){try{pc.close()}catch(x){}return;}   // überholter Versuch
      P.dc=dc;P.mode='p2p';P.lastSeen=now();
      P.dcs=schnellKanal(pc,m=>hostOnMsg(jid,m));      // v16.44: schneller Kanal, gleiche id auf beiden Seiten
      pairInfo(pc).then(t=>nlog('⚡ Blitz offen:',jid,'·',t));
      rebuildRoster();updateTp();sendSnap();
    };
    dc.onclose=()=>{if(P.dc===dc&&P.mode==='p2p')hostDcLost(jid,P);};
    dc.onmessage=ev=>{try{hostOnMsg(jid,JSON.parse(ev.data));}catch(err){}};
  };
  await pc.setRemoteDescription({type:'offer',sdp:o.sdp});
  const ans=await pc.createAnswer();await pc.setLocalDescription(ans);
  await waitForICE(pc);
  if(P.pc!==pc||peers[jid]!==P)return;                // inzwischen überholt oder gegangen
  nlog('Blitz-Antwort an',jid,'·',candSummary(pc.localDescription.sdp));
  await glWrite('sig_a_'+jid,{oid:o.oid,sdp:pc.localDescription.sdp,room:roomCode,name:myName});
  rebuildRoster();
  // v16.56: ICE erreicht „failed“ oft nicht, bevor das nächste Angebot den Versuch schließt; Chrome verwirft
  // gescheiterte Adresspaare nach ~30 s aus den Stats. Darum 10 s nach der Antwort lesen (gemessen 16.12.: Paare bis ~14 s, danach „disconnected“ und leer).
  setTimeout(()=>{
    if(P.pc!==pc||pc.__zeile||P.mode==='p2p'||['connected','completed'].includes(pc.iceConnectionState))return;
    pc.__zeile=1;netScheitern(pc,'Blitz zu '+jid,o.sdp);
  },10000);
}
// v16.0 (B4): Blitz eines Mitspielers riss ab → er bleibt auf dem ruhigen Weg im
// Raum (Reap erst, wenn auch sein Glossar-Herzschlag 35 s schweigt).
function hostDcLost(jid,P){
  if(peers[jid]!==P)return;
  try{P.pc&&P.pc.close()}catch(e){}
  P.pc=null;P.dc=null;P.dcs=null;P.mode='poll';P.lastSeen=now();P.rtt=0;
  nlog('Blitz zu',jid,'abgerissen — ruhig weiter ·',sichtText());
  rebuildRoster();updateTp();
  if(started&&paarTab){                                // Stufe P: nur das Paar dieses Geräts endet, die anderen spielen weiter
    const t=document.querySelector('.tile[data-g="'+paarTab.g+'"]'),i=paarIndexVon(jid);
    if(t&&t.classList.contains('rt')&&i>=0&&!paarStand(i).fertig)
      paarSenden({g:paarTab.g,lv:paarTab.lv,t:paarTab.t,P:paarTab.P.map((p,k)=>k===i?{...p,x:jid}:p)});
  }else if(started&&game&&gameId){
    const t=document.querySelector('.tile[data-g="'+gameId+'"]');
    // 22.12. (Nachtauftrag, K1): Lädt eines von drei oder mehr Kindern neu, spielen die anderen weiter. Das Spiel muss es erlauben
    // (ohneEinen:true); wer zurückkommt, steigt als Nachzügler wieder ein. Zu zweit bleibt der Weg ins Menü.
    const da=1+Object.keys(peers).filter(j=>j!==jid&&peers[j].mode==='p2p').length;
    if(t&&t.classList.contains('rt')&&game.ohneEinen&&da>=2){
      toast(nameOf(jid)+' ist gerade weg. Ihr spielt weiter.');
      if(game.onLeave)game.onLeave(jid);
    }else if(t&&t.classList.contains('rt')){           // Echtzeit-Spiel geht ohne Blitz nicht
      toast(nameOf(jid)+' hat gerade nur die ruhige Verbindung — zurück ins Menü.');
      publishCtrl({c:'menu'});
    }
  }
  if(pollPeerCount()>0){lastSnapWrite=0;hostWriteSnap();}
}
// v16.54: Ab v16.54 trägt jede Gast-Meldung (up, st_o_) die Fassung; fehlt sie, ist der Gast älter.
// Einmal je Mitspieler und gemeldeter Fassung melden. Bots haben keinen peers-Eintrag und bleiben still.
// v16.73: Verträgt sich das Paketformat der Kristallwacht nicht (kwFormat), kommt statt des Toasts die Hinweiskarte.
// Prüfer v16.76 (Befund 4): Ein Gerät, das nach „Aktualisieren“ unter derselben Kennung wiederkommt, behält seinen
// Eintrag (hostAnswer); darum zählt die gemeldete Fassung, nicht der Eintrag. Ohne neue Fassung bleibt es still.
function hostVersionPruefen(jid,v,kf){
  const P=peers[jid];
  if(!P||(P._verV===v&&P._verKf===kf&&'_verV' in P))return;
  P._verV=v;P._verKf=kf;
  P.kf=kwFormat(v,kf);
  if(P.kf===KW_FORMAT&&FassKarte.offen()&&!kwFremdeGeraete().some(l=>l.length))FassKarte.zu();   // die Karte nennt kein Gerät mehr
  if(v===APP_VERSION&&P.kf===KW_FORMAT)return;
  const t=verHinweis((P.name||'Ein Mitspieler')+' hat',v);
  nlog(t);
  if(P.kf!==KW_FORMAT)fassungKarteHost('raum');else toast(t,9000);
}
// Namen der verbundenen Geräte mit anderem Format: [älter, neuer]. Bots haben keinen peers-Eintrag.
function kwFremdeGeraete(){
  const alt=[],neu=[];
  for(const j of Object.keys(peers).sort()){const P=peers[j];
    if(!['p2p','poll'].includes(P.mode)||P.kf==null||P.kf===KW_FORMAT)continue;
    (P.kf<KW_FORMAT?alt:neu).push(P.name||'?');}
  return [alt,neu];
}
function hostOnMsg(jid,m){
  const P=peers[jid];if(P)P.lastSeen=now();
  if(m.type==='pause'){if(P)P.pause=now();return;}       // v16.58: Gast im Hintergrund
  if(m.type==='weiter'){if(P)P.pause=0;return;}
  if(m.type==='bye'){nlog('Abmeldung von',jid);onPeerLost(jid);return;}   // v16.0: bewusst gegangen → sofort raus (kein 35-s-Warten)
  if(m.type==='up'){
    hostVersionPruefen(jid,m.v,m.kf);
    if(P&&m.pf)P._pf=1;                                // Stufe P: kann „alle gleichzeitig“
    else if(P&&paarTab&&!P._pfHin){P._pfHin=1;toast((P.name||'Ein Mitspieler')+' hat eine ältere Fassung. Bei „Alle gleichzeitig“ spielt es nicht mit.',9000);}   // Prüfer N4
    if(!gueltigesG(m.g))return;                        // v13.4/13.8 (Codex A2): Basis-Schema, EIN Helfer für beide Wege
    players[jid]=m.g;snapDirty=true;
    if(game&&game.onSnap)game.onSnap();
    if(paarTab&&jid!=='bot')paarRosterPruef();         // Stufe P: Ergebnis, Wahl, Zuschau-Ziel eines Mitspielers
    return;}
  if(m.type==='rt'){
    if(!rtFrisch(jid,m))return;                        // v16.44: veralteter Schnappschuss — weder anwenden noch weiterreichen
    if(game&&game.onRt&&paarDarf(jid))game.onRt(jid,m.d);   // Stufe P: nur Nachrichten des eigenen (oder beobachteten) Paars
    hostForwardRt(jid,m);return;}
  if(m.type==='ping'){if(P&&P.dc&&P.dc.readyState==='open')P.dc.send(JSON.stringify({type:'pong',t:m.t}));return;}
  if(m.type==='pong'){if(P)P.rtt=rttSample(P.rtt,now()-m.t);}   // v12.0: RTT je Peer (F2-Fairness-Basis)
}
// v16.44: Epoche und Laufnummer reisen unverändert mit; schnell Gesendetes geht schnell weiter.
function hostRtAnAlle(m,ausser){
  const msg=JSON.stringify(m),ziele=paarZiele(m.from);  // Stufe P: im Paarbetrieb nur Partner und Zuschauer des Paars
  for(const jid in peers){
    const P=peers[jid];
    if(jid===ausser||P.mode!=='p2p'||(ziele&&!ziele.includes(jid)))continue;
    const k=m.f&&schnellBereit(P.dcs)?P.dcs:P.dc;       // Rückfall: alter Kanal
    if(kanalOffen(k))k.send(msg);
  }
}
function hostForwardRt(fromJid,m){hostRtAnAlle({type:'rtf',from:fromJid,d:m.d,e:m.e,q:m.q,f:m.f},fromJid);}
function hostBroadcastRt(d,schnell){                    // eigenes rt vom Host an alle
  // (sein eigenes rt verarbeitet der Host direkt in der Spiellogik — kein Self-Call)
  hostRtAnAlle({type:'rtf',from:'0',d,e:RT_EPOCHE,q:++rtQ,f:schnell?1:undefined},null);
}
let snapDirty=false,lastSnapWrite=0;
function buildSnap(){
  let ro=roster,pl=players;                            // Stufe P: der Übungs-Bot des Gastgebers bleibt auf seinem Gerät
  if(paarBot){ro=roster.filter(r=>r[0]!=='bot');pl=Object.assign({},players);delete pl.bot;}
  return {seq:++snapSeq,roster:ro,tp:roomTp,started,
    ctrl:lastCtrl,pl,v:APP_VERSION,kf:KW_FORMAT,nw:wegeZahl};   // v16.54: Gast vergleicht die Fassung · v16.57 Wege
}
function sendSnap(){
  if(!isHost)return;
  const s=buildSnap();
  const msg=JSON.stringify({type:'snap',s});
  for(const jid in peers){
    const P=peers[jid];
    if(P.mode==='p2p'&&P.dc&&P.dc.readyState==='open')P.dc.send(msg);
  }
  snapDirty=false;
}
// v16.61 Z59 (Codex Punkt 5, Antigravity §4): nur bei Änderung schreiben, sonst ein Lebenszeichen alle SNAP_LEBEN
// mit neuer seq. Der Gast hält den Raum für verloren, wenn die seq 30 s steht (join.js); 8 s Takt + ein hängender
// Aufruf (15 s) + ein Lesetakt bleiben darunter. Vorher schrieb der Host bei Poll-Gästen alle 1,2 s, auch ohne Änderung.
const SNAP_LEBEN=8000;
let lastSnapInhalt='';
async function hostWriteSnap(){
  if(now()-lastSnapWrite<900)return;
  const s=buildSnap(),inhalt=JSON.stringify([s.roster,s.tp,s.started,s.ctrl,s.pl,s.v,s.nw]);
  if(inhalt===lastSnapInhalt&&now()-lastSnapWrite<SNAP_LEBEN){snapSeq--;return;}   // unverändert: seq nicht verbrauchen
  lastSnapWrite=now();lastSnapInhalt=inhalt;
  await glWrite('all',s).catch(e=>{lastSnapInhalt='';clog('snapWrite err',e.message||e);});   // Fehler → nächster Takt schreibt neu
}
function hostStartSnapLoop(){
  if(snapTimer)clearInterval(snapTimer);
  snapTimer=setInterval(()=>{if(snapDirty)sendSnap();},220);
}
function pollPeerCount(){let n=0;for(const j in peers)if(peers[j].mode==='poll')n++;return n;}
function updateTp(){
  if(isHost){const b=Object.keys(peers).filter(j=>peers[j].mode==='p2p').length,r=pollPeerCount();
    if(b!==wegeZahl[0]||r!==wegeZahl[1]){wegeZahl=[b,r];wegeAnzeigen();snapDirty=true;}}   // v16.57: Blitz ↔ ruhig
  const t=pollPeerCount()>0?'poll':'p2p';
  if(t!==roomTp){roomTp=t;snapDirty=true;refreshBadge();}
}
function rebuildRoster(){
  // Nur WIRKLICH verbundene Spieler (p2p/poll) zählen — 'connecting' erscheint
  // sonst als „da", obwohl noch keine Verbindung existiert (Ladebildschirm-Bug)
  const js=Object.keys(peers).filter(j=>['p2p','poll'].includes(peers[j].mode)).sort();
  roster=[['0',myName]].concat(js.map(j=>[j,peers[j].name||'?']));
  if(paarBot)paarBotRoster();                          // Stufe P: Übungs-Bot nur lokal
  wegeZahl=[js.filter(j=>peers[j].mode==='p2p').length,js.filter(j=>peers[j].mode==='poll').length];   // v16.57
  wegeAnzeigen();
  snapDirty=true;
  renderChips('room-chips');renderChips('menu-chips');renderChips('play-chips');
  $('btn-start').disabled=roster.length<2;
  if(isHost){
    const n=roster.length-1;
    const conn=Object.keys(peers).filter(j=>peers[j].mode==='connecting').length;
    let txt,cls='ok';
    if(n>0){raumHinweis='';txt=n+' Mitspieler da — du kannst starten!'+(conn>0?' ('+conn+' verbindet noch …)':'');}   // v16.56: Hinweis erledigt
    else if(raumHinweis){txt=raumHinweis;cls='warn';}  // v16.56: Weg nennen statt still „Warte auf Mitspieler …“
    else if(conn>0){txt='Mitspieler verbindet … einen Moment.';cls='info';}
    else txt='Warte auf Mitspieler …';
    $('room-status').className='status '+cls;
    $('room-status').textContent=txt;
  }
}
function onPeerLost(jid){
  if(!peers[jid])return;                               // v16.0: bye + dc.onclose melden denselben Abgang doppelt
  nlog('Mitspieler weg:',jid);
  if(typeof rtAbgang==='function')rtAbgang(jid);       // v16.9 Raum-Turnier
  const P=peers[jid];                                  // v10.7: Alt-Einträge dieses Peers sperren
  if(P){if(P._sigId)deadSeen['o_'+jid]=P._sigId;if(P._stId)deadSeen['st_'+jid]=P._stId;}
  delete peers[jid];delete players[jid];
  rebuildRoster();updateTp();
  if(paarTab&&started){                                // Stufe P: nur das Paar des Abgängers ist betroffen
    if(roster.filter(r=>r[0]!=='bot').length<2){publishCtrl({c:'menu'});enterMenu();}
    else paarRosterPruef();
    return;
  }
  if(started&&game){
    toast(nameOf(jid)+' hat die Verbindung verloren.');
    if(roster.length<2){publishCtrl({c:'menu'});enterMenu();}
    else if(game.onLeave)game.onLeave(jid);
  }
}

