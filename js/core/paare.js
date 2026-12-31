/* ════════════ PAARE · ALLE SPIELEN GLEICHZEITIG (Stufe P · Zero 17.12., Z79) ══════════════
   „Bei Spielen, die man 1 gegen 1 spielt, aber mit mehreren im Raum ist: Ist es möglich, dass alle
   Teilnehmenden ihre Gegner zugewiesen bekommen und gleichzeitig spielen. Auch im Turniermodus.“
   „Es darf sich auswählen, ob es zuschaut oder Bot-Spiel machen will. Auch Paare, die fertig sind,
   sollten die Option bekommen.“
   Aufbau:
   · Der Gastgeber schickt EINEN Zustand {c:'paare', g, lv, r, P:[{a,b,n,q,m,x}], t}. Jedes Gerät gleicht
     seinen eigenen Eintrag ab (ruhige Gäste sehen nur das letzte ctrl, darum Zustand statt Ereignis).
     r = Runde, q = Generation des Paars (spielGen), n = Wiederholung, m = Platz im Turnierbaum, x = Abbruch.
   · Jedes Gerät führt nur sein Paar: duell=[a,b] lokal, duellIds() ohne Rückfall auf die ersten zwei.
   · Der Gastgeber reicht Spielnachrichten nur an Partner und Zuschauer dieses Paars weiter (paarZiele),
     Spiele nehmen nur Nachrichten ihres Paars an (paarDarf).
   · Meldungen reisen als Nebenfeld pa am eigenen Zustand g (up, st_o_, Schnappschuss): Ergebnis, Wahl,
     Zuschau-Ziel. Nur dieser Weg existiert auch ohne Blitz.
   · Fähigkeit pf:1 in up und st_o_. Fehlt sie bei einem Gerät, bietet der Gastgeber „Alle gleichzeitig“
     nicht an und nennt den Namen (Entscheid ohne Zero, Rückweg: PAAR_ALT_PRUEFEN).
   · Übungsspiel gegen den Bot im Raum: lokaler Schein-Mitspieler 'bot' (Bots aus solo.js), kein soloMode,
     isHost bleibt; der Raum läuft weiter, ein neuer Start beendet das Übungsspiel freundlich. */
const PAAR_TRENNUNG=true;               // Prüfschalter (Gegenfall G1): false = Nachrichten wie bisher an alle
const PAAR_ALT_PRUEFEN=true;            // Prüfschalter (Gegenfall G3): false = ältere Geräte werden nicht erkannt
const PAAR_SPIELE={pong:1,flotte:1,vier:1,mu:1,schach:1,hockey:1};
let paarTab=null;                       // letzter Paar-Zustand vom Gastgeber
let paarRolle='';                       // 'spielt' · 'zu' · 'bot' · 'wahl'
let paarZu=-1;                          // Index des Paars, dem ich zuschaue
let paarBot=false,paarBotTimer=null,paarBotK=0;
let paarGenAkt=null;                    // spielGen() im Paarbetrieb (paareigen, nicht die raumweite ctrl-Nummer)
let paarLaufQ=null;                     // q des Paarspiels, das auf diesem Gerät läuft
let paarMeldung=null;                   // eigenes Ergebnis {i,q,s} (s: jid oder '' bei Unentschieden)
let paarZuT=null,paarZuTick=null,paarRenderHash='';
let paarWiederQ=null,paarWiederT=null,paarNetzAlt='';
function paarAktiv(){return !!paarTab||paarBot;}
function paarMeinIndex(){if(!paarTab)return -1;return paarTab.P.findIndex(p=>p.a===myJid||p.b===myJid);}
function paarIndexVon(j){if(!paarTab)return -1;return paarTab.P.findIndex(p=>p.a===j||p.b===j);}
function paarMischen(w){const t=w.slice();for(let i=t.length-1;i>0;i--){const k=Math.floor(Math.random()*(i+1));[t[i],t[k]]=[t[k],t[i]];}return t;}
// Eigene Meldung als Nebenfeld am Zustand (publishG und Poll-Herzschlag hängen sie an)
function paarPaEigen(){
  if(!paarTab)return undefined;
  const i=paarMeinIndex(),m=paarMeldung&&i>=0&&paarMeldung.q===paarTab.P[i].q?paarMeldung:null;
  return {r:paarTab.r,i,q:i>=0?paarTab.P[i].q:0,s:m?m.s:null,w:paarRolle||'wahl',zu:paarRolle==='zu'?paarZu:-1};
}
function paarMit(g){return g&&typeof g==='object'?Object.assign({},g,{pa:paarPaEigen()}):g;}
// Was das Netz sieht: im Übungsspiel nur die Meldung, nie der Spielzustand gegen den Bot
function paarNetzG(g){return paarBot?{id:'paar',pa:paarPaEigen()}:g;}
function paarPaVon(j){if(j===myJid)return paarPaEigen();const g=players[j];return g&&g.pa&&paarTab&&g.pa.r===paarTab.r?g.pa:null;}
function paarMelden(){if(!paarTab)return;publishG(paarRolle==='spielt'&&myG&&myG.id===paarTab.g?myG:{id:'paar'});}   // nur der eigene Paar-Spielstand geht ins Netz, nie ein alter oder der des Übungsspiels (Prüfer H2)
// ── Weiterleitung beim Gastgeber und Annahme im Spiel ──
// null = wie bisher an alle; sonst die Empfänger: Partner und Zuschauer dieses Paars
function paarZiele(von){
  if(!paarTab||!PAAR_TRENNUNG)return null;
  const i=paarIndexVon(von);if(i<0)return [];
  const pv=paarPaVon(von);if(pv&&pv.w&&pv.w!=='spielt')return [];   // fertig, übt oder schaut: sendet ins Leere
  const p=paarTab.P[i],z=[p.a===von?p.b:p.a];
  orderIds().forEach(j=>{if(j===von||z.includes(j))return;const pa=paarPaVon(j);if(pa&&pa.w==='zu'&&pa.zu===i)z.push(j);});
  return z;
}
function paarDarf(von){return !paarAktiv()||!PAAR_TRENNUNG||duellIds().includes(von);}
// ── Fähigkeit: ältere Geräte (ohne pf) ──
function paarAlteGeraete(){
  if(!PAAR_ALT_PRUEFEN||!isHost)return [];
  return orderIds().filter(j=>j!==myJid&&j!=='bot'&&!(peers[j]&&peers[j]._pf)).map(j=>nameOf(j));
}
function paarNamenListe(n){return n.length>1?n.slice(0,-1).join(', ')+' und '+n[n.length-1]:(n[0]||'');}
// ── Start beim Gastgeber ──
function paarSenden(o){                 // o: {g,lv,P,t,neu}
  const q=ctrlSeq+1,r=o.neu||!paarTab?q:paarTab.r;
  // Echtzeit-Spiel: ein Gerät ohne Blitz kann nicht mitspielen, sein Paar endet gleich (der andere gewinnt durch Abgang; Prüfer H1)
  const t=document.querySelector('.tile[data-g="'+o.g+'"]'),rt=!!(t&&t.classList&&t.classList.contains('rt'));
  const ohne=j=>rt&&j!==myJid&&!(peers[j]&&peers[j].mode==='p2p');
  publishCtrl({c:'paare',g:o.g,lv:o.lv|0,r,t:o.t?1:0,
    P:o.P.map(p=>({a:p.a,b:p.b,n:p.n|0,q:p.q||q,m:p.m||null,x:typeof p.x==='string'&&p.x?p.x:ohne(p.a)?p.a:ohne(p.b)?p.b:''}))});
}
function paarLos(){
  if(!isHost)return;const w=aufWillige();if(w.length<3||paarAlteGeraete().length)return;
  const g=aufSpiel,lv=aufLv,z=paarMischen(w);aufEnde();
  const P=[];for(let i=0;i+1<z.length;i+=2)P.push({a:z[i],b:z[i+1]});
  paarSenden({g,lv,P,t:0,neu:true});
}
// ✕ beim Üben oder Zuschauen führt zur Wahl statt alle ins Menü (Prüfer N2)
function paarWahlWeg(){return typeof paarTab!=='undefined'&&!!paarTab&&(paarRolle==='bot'||paarRolle==='zu');}
// Zero 17.12. (N1): „Neue Runde“ lost alle Anwesenden neu; bei ungerader Zahl setzt möglichst ein anderes Kind aus als zuvor.
// Rückweg mit einer Zeile: false = dieselben Paare (Rückspiel, die andere Seite beginnt).
const PAAR_NEU_LOSEN=true;
// Reine Funktion (Node-Test _tests/paare_test.js): kand mischen, Paare bilden; das übrige Kind ist möglichst keins aus vorherAus.
function paarNeuLosen(kand,vorherAus){
  const w=paarMischen(kand);
  if(w.length%2===1&&vorherAus&&vorherAus.includes(w[w.length-1])){
    const k=w.findIndex(j=>!vorherAus.includes(j));
    if(k>=0)[w[k],w[w.length-1]]=[w[w.length-1],w[k]];
  }
  const P=[];for(let i=0;i+1<w.length;i+=2)P.push({a:w[i],b:w[i+1]});
  return P;
}
function paarNeueRunde(){
  if(!isHost||!paarTab||paarTab.t)return;
  const da=orderIds();
  if(PAAR_NEU_LOSEN){                   // alle Anwesenden, die im Paarbetrieb sind (Paar oder Wahl), neu mischen
    const kand=da.filter(j=>j!=='bot'&&(paarIndexVon(j)>=0||paarPaVon(j))&&(j===myJid||(peers[j]&&peers[j]._pf)));
    const P=paarNeuLosen(kand,kand.filter(j=>paarIndexVon(j)<0));   // wer diese Runde kein Paar hatte, setzt möglichst nicht wieder aus
    if(!P.length){publishCtrl({c:'menu'});return;}
    paarSenden({g:paarTab.g,lv:paarTab.lv,P,t:0,neu:true});return;
  }
  const P=paarTab.P.filter(p=>da.includes(p.a)&&da.includes(p.b)).map(p=>({a:p.b,b:p.a}));
  if(!P.length){publishCtrl({c:'menu'});return;}
  paarSenden({g:paarTab.g,lv:paarTab.lv,P,t:0,neu:true});
}
// ── Zustand anwenden (alle Geräte, auch der Gastgeber über applyCtrl) ──
function paarAnwenden(c){
  const neu=!paarTab||paarTab.r!==c.r||paarTab.g!==c.g;
  const will=myG&&myG.id==='auf'?myG.will:null;
  paarTab={r:c.r,g:c.g,lv:c.lv|0,P:Array.isArray(c.P)?c.P:[],t:c.t|0};
  const i=paarMeinIndex();
  if(neu){
    if(typeof aufEnde==='function')aufEnde();
    if(typeof rtMenu==='function'&&!paarTab.t)rtMenu();
    clearInterval(countT);countT=null;$('count').style.display='none';
    paarBotStop(true);paarMeldung=null;paarZu=-1;paarLaufQ=null;paarGenAkt=null;   // Übungsspiel endet freundlich
    clearTimeout(paarWiederT);paarWiederT=null;paarWiederQ=null;   // v16.87 (Antigravity): keine Wiederholung aus der alten Runde
    $('overlay').classList.remove('active');
    if(i>=0&&paarTab.P[i].x){paarRolle='spielt';paarXEnde(i);}   // schon beim Start ohne Verbindung: gleich zur Wahl
    else if(i>=0){paarRolle='spielt';paarZuweisung(i);}
    else if(will===false&&paarTab.P.length){paarZuschauen(0);}   // „Ich schaue zu“ aus der Aufstellung: gleich beim ersten Paar
    else{paarRolle='wahl';paarWahlZeigen();}
  }else if(i>=0&&paarTab.P[i].q!==paarLaufQ&&paarLaufQ!==null&&paarWiederQ!==paarTab.P[i].q){
    // Wiederholung nur dieses Paars, nach 3,2 s wie im alten Turnier: die verzögerte Überblendung des alten Spiels
    // (bis 1,5 s) soll sich nicht über das neue legen (Prüfer H3)
    const q=paarTab.P[i].q;paarWiederQ=q;toast('Unentschieden. Ihr spielt noch einmal.');
    clearTimeout(paarWiederT);paarWiederT=setTimeout(()=>{const k=paarMeinIndex();if(paarTab&&k>=0&&paarTab.P[k].q===q)paarSpielStart(k);},3200);
  }else if(paarRolle==='zu'&&paarTab.P[paarZu]&&paarTab.P[paarZu].q!==paarGenAkt&&paarWiederQ!==paarTab.P[paarZu].q){
    const k=paarZu,q=paarTab.P[k].q;paarWiederQ=q;   // Zuschauer folgen der Wiederholung (Prüfer M4)
    clearTimeout(paarWiederT);paarWiederT=setTimeout(()=>{if(paarTab&&paarRolle==='zu'&&paarZu===k&&paarTab.P[k].q===q)paarZuschauen(k);},3200);
  }else if(i>=0&&paarTab.P[i].x&&paarRolle==='spielt'&&!paarMeldung){paarXEnde(i);}   // x = Gerät, dessen Verbindung weg ist
  if(isHost&&!paarWacheT)paarWacheT=setInterval(paarWache,2000);
  paarMelden();paarRender();
}
// Paar endet, weil ein Gerät keine Verbindung hat (x): Überblendung mit Übersicht und Wahl, auch während der Zuweisung (Prüfer M3)
function paarXEnde(i){
  const p=paarTab.P[i],ich=p.x===myJid;
  clearTimeout(paarZuT);clearInterval(paarZuTick);
  paarMeldung={i,q:p.q,s:p.x===p.a?p.b:p.a};paarLaufQ=p.q;
  if(game&&game.destroy)game.destroy();game=null;gameId='';
  showOverlay(ich?'✨ Die Verbindung wackelt':'✨ Spiel beendet',ich?'Euer Spiel endet hier.':'Dein Gegner ist nicht mehr verbunden.');
}
// Gastgeber: Stille-Wache im Paarbetrieb. Im Raum ohne Moodle gibt es keine andere (eine geschlossene Seite fiel erst
// nach dem ICE-Abbruch auf, gemessen über 45 s). Ein Gerät, das 10 s nichts schickt (im Hintergrund 60 s, wie PAUSE_MS),
// beendet nur sein eigenes Paar; sein Gegner gewinnt durch Abgang. Der Raum selbst bleibt unberührt.
let paarWacheT=null;
function paarWache(){
  if(!isHost||!paarTab){clearInterval(paarWacheT);paarWacheT=null;return;}
  const t=now();
  for(const j in peers){const P=peers[j];
    if(P.mode!=='p2p'||t-P.lastSeen<(P.pause?PAUSE_MS:10000))continue;
    const i=paarIndexVon(j);
    if(i<0||paarTab.P[i].x||paarStand(i).fertig)continue;
    nlog('Paarbetrieb: '+j+' still seit '+Math.round((t-P.lastSeen)/1000)+' s, sein Paar endet');
    paarSenden({g:paarTab.g,lv:paarTab.lv,t:paarTab.t,P:paarTab.P.map((p,k)=>k===i?{...p,x:j}:p)});
    return;
  }
}
// Zuweisung: Gegner mit Name und Farbe, dann geht es los
function paarZuweisung(i){
  const p=paarTab.P[i],geg=p.a===myJid?p.b:p.a,r=paarTab.r;
  if(game&&game.destroy)game.destroy();game=null;gameId='';
  duell=[p.a,p.b];                      // schon jetzt: geht der Gegner während der Zuweisung, zählt der Abgang (Prüfer M3)
  const G=GAMES[paarTab.g];
  $('pz-spiel').textContent=G?G.title:'';
  $('pz-gegner').innerHTML='<span class="cd" style="background:'+colorOf(geg)+'"></span><b style="color:'+colorOf(geg)+'">'+esc(nameOf(geg))+'</b>';
  $('pz-liste').innerHTML=paarUebersichtHtml(true);
  let n=3;const los=()=>{$('pz-los').textContent=n>0?'Gleich geht es los.':'Los!';};los();
  clearTimeout(paarZuT);clearInterval(paarZuTick);
  paarZuTick=setInterval(()=>{n=Math.max(0,n-1);los();},1000);
  paarZuT=setTimeout(()=>{clearInterval(paarZuTick);if(paarTab&&paarTab.r===r&&paarMeinIndex()===i&&paarLaufQ===null&&!paarTab.P[i].x&&!paarMeldung)paarSpielStart(i);},3000);
  show('paarzu');Klang.countdown(true);
}
function paarSpielStart(i){
  clearTimeout(paarZuT);clearInterval(paarZuTick);
  const p=paarTab.P[i];paarBotStop(false);
  paarRolle='spielt';paarZu=-1;paarMeldung=null;
  duell=[p.a,p.b];levelNr=paarTab.lv;paarGenAkt=p.q;paarLaufQ=p.q;
  myG={id:'paar'};paarMelden();         // kein alter Spielstand mit fremder Generation (Prüfer H2)
  paarStarten();
}
// startGame im Paarbetrieb; misslingt der Start (Kachel gesperrt o. Ä.), führt der Weg zur Wahl statt auf einen Bildschirm ohne Knopf
function paarStarten(){startGame(paarTab.g,true);if(gameId!==paarTab.g){paarRolle=paarRolle==='spielt'&&!paarMeldung?'spielt':'wahl';paarWahlZeigen();}}
function paarZuschauen(i){
  if(!paarTab||!paarTab.P[i])return;
  clearTimeout(paarZuT);clearInterval(paarZuTick);
  const p=paarTab.P[i];paarBotStop(false);
  paarRolle='zu';paarZu=i;duell=[p.a,p.b];levelNr=paarTab.lv;paarGenAkt=p.q;
  myG={id:'paar'};paarMelden();         // erst melden, damit der Gastgeber die Nachrichten des Paars schickt
  paarStarten();
}
// ── Übungsspiel gegen den Bot im Raum ──
function paarBotRoster(){if(paarBot&&!roster.some(r=>r[0]==='bot'))roster=roster.concat([['bot',botName()]]);}
function paarBotStart(){
  if(!paarTab)return;
  clearTimeout(paarZuT);clearInterval(paarZuTick);
  paarBotStop(false);
  paarRolle='bot';paarZu=-1;paarBot=true;paarBotK++;
  duell=[myJid,'bot'];levelNr=paarTab.lv;paarGenAkt=900000+paarBotK;
  delete players.bot;botMerk={};paarBotRoster();
  myG={id:'paar'};paarMelden();
  paarStarten();
  if(paarBot)paarBotTimer=setInterval(paarBotTick,60);
}
function paarBotTick(){
  if(!paarBot||!game)return;
  const f={vier:botVier,mu:botMu,flotte:botFlotte,schach:schachBot,hockey:botHockey}[gameId];
  try{if(f)f(now());}catch(e){clog('Übungs-Bot:',e.message||e);}
}
function paarBotStop(freundlich){
  if(paarBotTimer){clearInterval(paarBotTimer);paarBotTimer=null;}
  if(!paarBot)return;
  paarBot=false;delete players.bot;botMerk={};myG={id:'paar'};   // Spielstand gegen den Bot bleibt nie liegen (Prüfer H2)
  roster=roster.filter(r=>r[0]!=='bot');
  if(game&&game.destroy)game.destroy();game=null;gameId='';
  if(freundlich)toast('Es geht weiter! Dein Übungsspiel ist zu Ende.',4000);
}
// ── Ergebnis und Abgang ──
function paarErgebnis(sieger){          // aus duellEnde(): nur wer in seinem Paar spielt, meldet
  if(paarBot||paarRolle!=='spielt'||!paarTab)return;
  const i=paarMeinIndex();if(i<0)return;const p=paarTab.P[i];
  if(!(duell&&duell.includes(p.a)&&duell.includes(p.b)))return;
  if(paarMeldung&&paarMeldung.q===p.q)return;
  paarMeldung={i,q:p.q,s:sieger==null?'':sieger};
  paarMelden();
  if(isHost)paarHostPruef();
  paarRender();
}
function paarRosterPruef(){             // nach jeder Änderung der Spielerliste: Gegner weg?
  if(!paarTab)return;
  const ids=orderIds();
  if(paarRolle==='spielt'&&!paarMeldung){
    const i=paarMeinIndex();
    if(i>=0){const p=paarTab.P[i],geg=p.a===myJid?p.b:p.a;
      if(!ids.includes(geg)){
        if(game&&game.onLeave){try{game.onLeave(geg);}catch(e){}}
        if(!$('overlay').classList.contains('active'))showOverlay('✨ Spiel beendet','Dein Gegner hat den Raum verlassen.');
        paarErgebnis(myJid);
      }}
  }
  if(isHost)paarHostPruef();
  paarRender();
}
// Stand eines Paars aus den Meldungen (auf jedem Gerät gleich lesbar)
function paarStand(i){
  const p=paarTab.P[i],ids=orderIds();
  const rep=j=>{const pa=paarPaVon(j);return pa&&pa.i===i&&pa.q===p.q&&pa.s!=null?pa.s:undefined;};
  let s=rep(p.a);if(s===undefined)s=rep(p.b);
  if(s!==undefined)return {fertig:true,s};
  if(p.x)return {fertig:true,s:p.x===p.a?p.b:p.x===p.b?p.a:'',x:true};   // Verbindung weg: der andere gewinnt durch Abgang
  const da=j=>ids.includes(j);
  if(!da(p.a)||!da(p.b))return {fertig:true,s:da(p.a)?p.a:da(p.b)?p.b:'',weg:true};
  return {fertig:false};
}
function paarAlleFertig(){return !!paarTab&&paarTab.P.every((p,i)=>paarStand(i).fertig);}
// ── Gastgeber: Turnier-Runde auswerten ──
function paarHostPruef(){
  if(!isHost||!paarTab||!paarTab.t||!rtBaum||!rtBaum.par||rtBaum.sieger)return;
  const nochmal=[];let neu=false;
  paarTab.P.forEach((p,i)=>{
    if(!p.m)return;const R=rtBaum.runden[p.m[0]],M=R&&R[p.m[1]];if(!M||M.s||!M.a||!M.b)return;   // leerer Platz: rtAbgang/rtWeiter entscheiden
    const st=paarStand(i);if(!st.fertig)return;
    if(!st.s){if(!st.weg)nochmal.push(i);return;}   // beide weg: keine Wiederholung (Prüfer M2)
    const r=rtParMelden(rtBaum,p.m[0],p.m[1],st.s);neu=neu||r!=='warten';
  });
  if(nochmal.length){
    const q=ctrlSeq+1;
    paarSenden({g:paarTab.g,lv:paarTab.lv,t:1,P:paarTab.P.map((p,i)=>nochmal.includes(i)?{...p,n:(p.n|0)+1,q,x:''}:p)});
  }
  if(neu){clearTimeout(paarBaumT);paarBaumT=setTimeout(()=>{paarBaumT=null;if(rtBaum&&isHost)publishCtrl({c:'tbaum',baum:rtBaum});},3200);}
}
let paarBaumT=null;                     // v16.87: Zeitgeber des Turnierbaums, paarEnde bricht ihn ab
// ── Ende des Paarbetriebs (Menü, neues Spiel, Turnierbaum) ──
function paarEnde(freundlich){
  clearTimeout(paarZuT);clearInterval(paarZuTick);clearInterval(paarWacheT);paarWacheT=null;
  clearTimeout(paarWiederT);paarWiederT=null;paarWiederQ=null;paarNetzAlt='';
  const warBot=paarBot;
  if(paarBotTimer){clearInterval(paarBotTimer);paarBotTimer=null;}
  if(paarBot){paarBot=false;delete players.bot;botMerk={};myG={id:'paar'};roster=roster.filter(r=>r[0]!=='bot');}   // v16.87 (Antigravity): wie paarBotStop, kein Übungsstand im Netz
  clearTimeout(paarBaumT);paarBaumT=null;             // v16.87: kein alter Baum nach einem schnellen Neustart
  if(freundlich&&warBot)toast('Es geht weiter! Dein Übungsspiel ist zu Ende.',4000);
  paarTab=null;paarRolle='';paarZu=-1;paarGenAkt=null;paarLaufQ=null;paarMeldung=null;paarRenderHash='';
  const o=$('ov-paar');if(o){o.innerHTML='';o.style.display='none';}
}
// ── Anzeige: Übersicht, Wahl, Überblendung ──
function paarName(j){return j===myJid?'Du':esc(nameOf(j));}
function paarChip(j){return '<span class="pz-wer"><span class="cd" style="background:'+colorOf(j)+'"></span>'+paarName(j)+'</span>';}
function paarUebersichtHtml(nurPaare){
  if(!paarTab)return '';
  return '<div class="pz-paare">'+paarTab.P.map((p,i)=>{
    const st=nurPaare?{fertig:false}:paarStand(i),meins=p.a===myJid||p.b===myJid;
    let stand='';
    if(!nurPaare){
      if(!st.fertig)stand='<span class="pz-stand">spielt noch</span>';
      else if(st.x)stand='<span class="pz-stand">Verbindung weg</span>';
      else if(!st.s)stand='<span class="pz-stand">Unentschieden</span>';
      else stand='<span class="pz-stand pz-sieg">'+Sym.html('pokal','1.1em')+' '+paarName(st.s)+'</span>';
    }
    return '<div class="pz-paar'+(meins?' meins':'')+(st.fertig?' fertig':'')+'">'+paarChip(p.a)+'<span class="pz-gegen">gegen</span>'+paarChip(p.b)+stand+'</div>';
  }).join('')+'</div>';
}
// Wahl-Block: Zuschauen (je laufendes Paar), Übungsspiel, beim Gastgeber Neue Runde und Menü
// v16.87 (Antigravity, Rest von Prüfer H3): Mein Paar spielt nach einem Unentschieden gleich noch einmal (3,2 s).
// Bis dahin keine Wahl, die der Zeitgeber wieder abbräche.
function paarGleichNochmal(){
  const i=paarMeinIndex();
  return i>=0&&paarWiederQ!=null&&paarTab.P[i].q===paarWiederQ&&paarLaufQ!==paarWiederQ;
}
function paarWahlHtml(){
  if(!paarTab)return '';
  if(paarGleichNochmal())return isHost?'<div class="pw-host"><button class="btn btn-ghost" data-pw="menu">'+Sym.html('raum','1.1em')+' Zurück zum Menü</button></div>':'';
  const t=document.querySelector('.tile[data-g="'+paarTab.g+'"]'),ohneBlitz=!!(t&&t.classList&&t.classList.contains('rt'))&&!isHost&&!kanalOffen(hostDC);
  const laufend=ohneBlitz?[]:paarTab.P.map((p,i)=>({p,i})).filter(x=>!paarStand(x.i).fertig&&x.p.a!==myJid&&x.p.b!==myJid);   // Echtzeit zuschauen braucht Blitz (Prüfer H1)
  let h='<div class="pw-knoepfe">';
  laufend.forEach(x=>{h+='<button class="btn btn-ghost pw-zu'+(paarRolle==='zu'&&paarZu===x.i?' aktiv':'')+'" data-pw="zu" data-i="'+x.i+'">'
    +Sym.html('auge','1.1em')+' '+esc(nameOf(x.p.a))+' gegen '+esc(nameOf(x.p.b))+'</button>';});
  h+='<button class="btn btn-c pw-bot" data-pw="bot">'+Sym.html('solo','1.1em')+' Gegen den Bot üben</button>';
  if(!laufend.length)h+='<div class="hint">Gerade spielt niemand.</div>';
  h+='</div>';
  if(isHost){
    h+='<div class="pw-host">';
    if(!paarTab.t&&paarAlleFertig())h+='<button class="btn btn-a" data-pw="neu">'+Sym.html('nochmal','1.1em')+' Neue Runde</button>';
    h+='<button class="btn btn-ghost" data-pw="menu">'+Sym.html('raum','1.1em')+' Zurück zum Menü</button></div>';
  }
  return h;
}
function paarWahlTitel(){
  if(!paarTab)return '';
  const i=paarMeinIndex();
  if(paarGleichNochmal())return 'Ihr spielt gleich noch einmal.';
  if(i>=0&&paarMeldung)return paarAlleFertig()?'Alle sind fertig.':'Die anderen spielen noch.';
  if(i<0&&paarTab.t)return 'Diese Runde spielst du nicht mit.';
  if(i<0)return 'Diese Runde hast du frei.';
  return 'Was möchtest du tun?';
}
function paarWahlZeigen(){
  clearTimeout(paarZuT);clearInterval(paarZuTick);
  paarBotStop(false);
  if(game&&game.destroy)game.destroy();game=null;gameId='';
  if(paarRolle!=='spielt'||paarMeldung)paarRolle='wahl';
  paarZu=-1;paarMelden();
  $('overlay').classList.remove('active');
  paarRenderHash='';show('paarwahl');paarRender();
}
// Überblendung am Spielende: im Paarbetrieb Übersicht und Wahl statt „Gastgeber entscheidet“
function paarOverlay(){
  const o=$('ov-paar');if(!o)return;
  if(!paarAktiv()){o.innerHTML='';o.style.display='none';return;}
  $('btn-rematch').style.display='none';
  $('ov-wait').style.display='none';
  $('btn-tomenu').style.display='none';
  ['btn-ov-modus','btn-ov-gegner'].forEach(id=>{const b=$(id);if(b&&b.style)b.style.display='none';});
  $('btn-ov-weiter').style.display='none';   // „Nächstes Level“ sendete einen Raum-Befehl (Prüfer H4)
  $('ov-sterne').style.display='none';       // v16.87 (Antigravity): ein Paarduell vergibt keine Sterne, leere wirkten wie „0 von 3“
  o.style.display='flex';paarRenderHash='';paarRender();
}
function paarRender(){
  if(!paarTab)return;
  const ov=$('overlay'),inOv=ov&&ov.classList&&ov.classList.contains('active')&&$('ov-paar').style.display!=='none';
  const scr=$('s-paarwahl'),inScr=scr&&scr.classList&&scr.classList.contains('active');
  const kopf=paarRolle==='bot'?'<button class="btn btn-a" data-pw="bot">'+Sym.html('nochmal','1.1em')+' Noch mal gegen den Bot</button>':'';
  const h=paarWahlTitel()+'|'+paarUebersichtHtml(false)+'|'+paarWahlHtml()+'|'+kopf+'|'+inOv+inScr;
  if(h===paarRenderHash)return;paarRenderHash=h;
  if(inScr){$('pw-titel').textContent=paarWahlTitel();$('pw-uebersicht').innerHTML=paarUebersichtHtml(false);$('pw-block').innerHTML=paarWahlHtml();
    $('pw-leave').style.display=isHost?'none':'';}
  if(inOv){$('ov-paar').innerHTML=kopf+(paarRolle==='bot'?'<div class="hint">Das Übungsspiel zählt nicht für die Runde.</div>':'<div class="pz-satz">'+esc(paarWahlTitel())+'</div>')
    +paarUebersichtHtml(false)+paarWahlHtml();}
  zuschauerBand();
}
function paarKlick(e){
  const b=e.target&&e.target.closest?e.target.closest('[data-pw]'):null;if(!b)return;
  const a=b.dataset.pw;Klang.tipp();
  if(a==='zu')paarZuschauen(+b.dataset.i);
  else if(a==='bot')paarBotStart();
  else if(a==='wahl')paarWahlZeigen();
  else if(a==='neu')paarNeueRunde();
  else if(a==='menu'&&isHost)publishCtrl({c:'menu'});
}
['ov-paar','pw-block','zuschauer-band'].forEach(id=>{const el=$(id);if(el&&el.addEventListener)el.addEventListener('click',paarKlick);});
$('pw-leave').onclick=()=>leaveToHome('Du hast den Raum verlassen.');
$('auf-alle').onclick=paarLos;
$('auf-tgleich').onclick=()=>rtStart(true);
