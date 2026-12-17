/* ════════════ v12.6 SOLO-MODUS — 🤖 Alleine üben (TermWarriors-Vorbild) ═══════
   Kein Login, kein Netz, kein zweites Gerät: Der Bot ist ein SIMULIERTER PEER,
   der über die ECHTEN Pfade spricht (hostOnMsg 'up'/'rt' → players.bot / onRt).
   Die Spiele bleiben unangetastet — für sie sieht der Bot wie ein Mitspieler
   aus. v13.0: 7 von 8 Spielen — 🏃 Blitzrechnen · ⚡ Mühle · 🏓 Pong · ♟ Schach ·
   🤝 Team-Race (Koop-Mitrechner) · 🌀 Lichtspur (Fahr-KI) · 🚀 Sternenflug
   (Co-Pilot ↕). NUR Imposter bleibt ehrlich „Nur mit Mitspielern" — das Spiel
   lebt vom mündlichen Gespräch, ein mitredender Bot wäre eine Lüge.          */
const BOT_KANN={bojen:1,waage:1,leucht:1,run:1,mu:1,pong:1,schach:1,team:1,tron:1,stern:1,vier:1,schaetz:1,flotte:1,bombe:1,wort:1,hockey:1,schlange:1,panzer:1,koop:1};
/* v13.1 KADER — Gegner mit Gesicht statt Schieberegler. Der Kniff ist ASYMMETRIE:
   Kuno und Flinka sind beide „mittel", aber orthogonal — Kuno verliert Tempo-
   Spiele und ist in Denk-Spielen zäh, Flinka umgekehrt. tiefe: 0 = Zufall/Greedy
   mit Lücken · 1 = Sieg/Block bzw. Greedy · 2 = Voraussicht (Mühle 2-Ply,
   Schach Minimax-2). Charakter zeigt sich im VERHALTEN, nicht in Prosa.       */
const BOT_KADER={
  1:{name:'Pieps', emoji:'🐣',gruss:'Piep! Ich üb auch noch.',
     runMs:[6500,11000],denkMs:[1500,3000],klug:0.25,pongK:0.04,tronLook:8, sternMs:700,tiefe:0},
  2:{name:'Kuno',  emoji:'🐢',gruss:'Immer mit der Ruhe … ich denke erst.',
     runMs:[5200,9000], denkMs:[1800,3200],klug:0.92,pongK:0.055,tronLook:26,sternMs:450,tiefe:1},
  3:{name:'Flinka',emoji:'🦊',gruss:'Na los — wer zuerst?',
     runMs:[2600,4200], denkMs:[500,1100], klug:0.5, pongK:0.11,tronLook:14,sternMs:180,tiefe:0},
  4:{name:'Robo',  emoji:'🤖',gruss:'Beep. Fairer Kampf!',
     runMs:[3000,5000], denkMs:[800,1600], klug:0.85,pongK:0.09,tronLook:26,sternMs:280,tiefe:1},
  5:{name:'Omega', emoji:'👑',gruss:'Zeig mir alles, was du kannst.',
     runMs:[2000,3200], denkMs:[700,1400], klug:1,   pongK:0.16,tronLook:40,sternMs:120,tiefe:2},
};
const botP=()=>BOT_KADER[soloStufe];                   // soloStufe = Kader-Nummer 1–5
const botName=()=>botP().emoji+' '+botP().name;
let soloMode=false,soloStufe=2,soloTimer=null,soloGeist=false;
/* v16.55 ALLEIN OHNE BOT (Zero 16.12.: „wirklich solo modus bei spielen wo es passt … keine bots dabei“).
   soloAllein: Solo ohne Bot im Roster, kein Bot zieht; soloWatch läuft weiter (Bestzeit, Rekorde).
   ALLEIN_KANN: Spiele, die allein ein Ziel tragen (Bestmarke, Level, Sterne). Duelle und Gesprächsspiele
   brauchen ein Gegenüber; Schätzduell und Lichtspur zählen nur im Vergleich. Meldung: _arbeit/orch/solo_ohne_bot.meldung.md */
let soloAllein=false;
const ALLEIN_KANN={run:1,team:1,stern:1,leucht:1,waage:1,bombe:1,schlange:1,bojen:1,panzer:1,
  koop:1};                                             // Kristallwacht: allein gestimmt von kristall-allein (koop.js, Vertrag alleinLevel)
// Bestmarke allein: bucht den Wert (höher zählt) und liefert den Satz fürs Ergebnis. fmt(n) → „12 Äpfel“
function alleinBestmarke(schluessel,wert,fmt){
  fmt=fmt||String;const r=kampagneRekord(schluessel,wert);
  const text=r.neu&&r.alt>0?'Neue Bestmarke! Vorher: '+fmt(r.alt)+'.':r.neu?'Deine erste Bestmarke.':'Deine Bestmarke: '+fmt(r.alt)+'.';
  return {neu:r.neu,alt:r.alt,text};
}
// Allein: ist dieses Level ohne Gegner spielbar? G.alleinLevel(lv) geht vor G.ohneBot(lv); ohne beides: ja
function alleinLevelOffen(G,i){
  if(G&&typeof G.alleinLevel==='function')return !!G.alleinLevel(i);
  if(G&&typeof G.ohneBot==='function')return !!G.ohneBot(i);
  return true;
}
let botMerk={};                                        // Spiel-lokaler Bot-Zustand

/* v13.2 GEDÄCHTNIS — gerätelokal (localStorage, ehrlich „auf diesem Gerät":
   Schul-iPads werden geteilt). Siege je Spiel×Gegner, Bestzeit+Splits fürs
   Geist-Rennen, Koop-Rekorde, Liga-Stand. Kein Login nötig — Solo bleibt
   der Null-Hürden-Modus. Liga GLOBAL (Bau-Befund: Gegner-Wahl kommt VOR
   der Spiel-Wahl — eine Je-Spiel-Leiter wäre beim Freischalten unsichtbar). */
let soloCache=null;
function soloMem(){
  if(soloCache)return soloCache;
  const c=loadCfg();
  soloCache=(c.solo&&typeof c.solo==='object')?c.solo:{};
  soloCache.siege=soloCache.siege||{};
  soloCache.best=soloCache.best||{};
  soloCache.liga=soloCache.liga||3;                    // großzügig: Pieps/Kuno/Flinka sofort frei
  return soloCache;
}
function soloMemSave(){
  // v16.39 (Befund stern, Phase 2): zwei Tabs schrieben ihren alten Stand als Ganzes zurück und löschten Sterne des
  // anderen. Vor dem Schreiben frisch lesen und Sterne je Level sowie die Liga zusammenführen (es zählt der bessere Wert).
  const c=loadCfg(),m=soloMem(),alt=(c.solo&&typeof c.solo==='object')?c.solo:{};
  if(alt.kpg){m.kpg=m.kpg||{};for(const g in alt.kpg){const a=alt.kpg[g]||[],b=m.kpg[g]=m.kpg[g]||[];
    a.forEach((s,i)=>{if((s|0)>(b[i]|0))b[i]=s;});}}
  if((alt.liga|0)>(m.liga|0))m.liga=alt.liga;
  if(alt.kpgId){m.kpgId=m.kpgId||{};for(const g in alt.kpgId){const a=alt.kpgId[g]||{},b=m.kpgId[g]=m.kpgId[g]||{};
    for(const id in a)if((a[id]|0)>(b[id]|0))b[id]=a[id];}}
  if(alt.kpgRekord){m.kpgRekord=m.kpgRekord||{};for(const k in alt.kpgRekord)if((alt.kpgRekord[k]|0)>(m.kpgRekord[k]|0))m.kpgRekord[k]=alt.kpgRekord[k];}
  saveCfg({...c,solo:m});
}
function soloSieg(gid,win){                            // Duell entschieden → Tafel + Liga
  if(soloGeist||soloAllein||!win)return;               // v16.55: allein besiegt man niemanden, die Liga bleibt
                          // Geist = Selbstvergleich · keine Niederlagen-Zählung (kein Friedhof)
  const mem=soloMem();
  const k=gid+'_'+soloStufe;
  mem.siege[k]=(mem.siege[k]||0)+1;
  const neu=Math.min(5,soloStufe+1);
  if(neu>mem.liga){
    mem.liga=neu;
    toast('🔓 Neu im Kader: '+BOT_KADER[neu].emoji+' '+BOT_KADER[neu].name+'!');
  }
  soloMemSave();
}

function soloBoot(botAnzeigeName){                     // gemeinsamer Kern Solo/Geist
  soloMode=true;guestMode=false;
  isHost=true;myJid='0';
  const feld=$('start-name'),eing=(feld&&feld.value||'').trim();   // v16.26 (Liste B3)
  if(eing)saveCfg({...loadCfg(),gname:eing});
  myName=(eing||loadCfg().gname||'Du').slice(0,14);
  roomCode='';started=true;roomTp='p2p';               // rt-Spiele frei (lokal ist alles "Blitz")
  roster=botAnzeigeName?[['0',myName],['bot',botAnzeigeName]]:[['0',myName]];   // v16.55: allein ohne Bot
  players={};botMerk={};
  if(soloTimer)clearInterval(soloTimer);
  soloTimer=setInterval(botTick,60);                   // v13.0: 60 ms — Lichtspur-Sends sonst sichtbar sprunghaft
}
function soloStart(stufe){
  soloStufe=stufe||2;soloGeist=false;soloAllein=false;
  soloBoot(botName());
  enterMenu();
  toast(botName()+': „'+botP().gruss+'" — such dir ein Spiel aus!');
}
function soloStartGeist(){                             // 👻 direkt ins Blitzrechnen gegen die Bestzeit
  const mem=soloMem();
  if(!mem.best.runSplits){toast('Spiel erst eine Runde Blitzrechnen — dann wartet dein Geist.');return;}
  soloGeist=true;soloAllein=false;
  soloBoot('👻 Dein Bestes');
  startGame('run',false);
  toast('👻 Dein Geist rennt deine '+(mem.best.runMs/1000).toFixed(1)+' s — schlag ihn!');
}
function soloStartAllein(){                            // v16.55: allein, kein Bot spielt mit
  soloStufe=2;soloGeist=false;soloAllein=true;
  soloBoot(null);
  enterMenu();
  toast('🧭 Allein unterwegs. Such dir ein Spiel aus!');
}
function soloEnde(){
  if(soloTimer){clearInterval(soloTimer);soloTimer=null;}
  soloMode=false;soloGeist=false;soloAllein=false;botMerk={};
}
function renderSolo(){                                 // v13.2: Liga-Sperre + Ehrentafel + Geist-Knopf
  const mem=soloMem();
  document.querySelectorAll('[data-solo]').forEach(b=>{
    const nr=parseInt(b.dataset.solo);
    const zu=nr>mem.liga;
    if(!b.dataset.o)b.dataset.o=b.textContent;
    b.disabled=zu;b.style.opacity=1;if(b.classList)b.classList.toggle('zu',zu);
    b.textContent=zu?'🔒 '+b.dataset.o.split(' — ')[0].replace(/^\S+ /,'')+' — noch verschlossen':b.dataset.o;
    const bb=BOT_KADER[nr]&&Bild.src('bot_'+BOT_KADER[nr].name.toLowerCase());
    const bf=!zu&&BOT_KADER[nr]&&BotFig.html(BOT_KADER[nr].name.toLowerCase(),'botbild');
    const besiegt=Object.keys(mem.siege).some(k=>k.endsWith('_'+nr)&&mem.siege[k]>0);   // v16.27 (Liste C11)
    if(bf){b.innerHTML=bf+esc(b.dataset.o.replace(/^\S+ /,''))+(besiegt?' <span class="besiegt" title="schon besiegt">✓</span>':'');const f=b.querySelector('.botfig');
      b.onpointerenter=()=>BotFig.setze(f,'winkt',2200);}
    else if(!zu&&bb)b.innerHTML='<img class="botbild" src="'+bb+'" alt="">'+esc(b.dataset.o.replace(/^\S+ /,''));
  });
  const g=$('btn-geist');
  if(g){
    g.disabled=!mem.best.runSplits;
    g.textContent=mem.best.runSplits
      ?'👻 Geist-Rennen — schlag deine '+(mem.best.runMs/1000).toFixed(1)+' s'
      :'👻 Geist-Rennen — erst eine Runde Blitzrechnen';
  }
  const t=[];
  const s=Object.values(mem.siege).reduce((a,b)=>a+b,0);
  if(s>0)t.push('🏅 '+s+' Sieg'+(s===1?'':'e'));
  if(mem.best.runMs)t.push('🏃 '+(mem.best.runMs/1000).toFixed(1)+' s');
  if(mem.best.teamLvl>1)t.push('🤝 Level '+mem.best.teamLvl);
  if(mem.best.sternTore)t.push('🚀 '+mem.best.sternTore+(mem.best.sternTore===1?' Tor':' Tore'));
  if(mem.liga<5)t.push('🔓 Besiege '+BOT_KADER[mem.liga].name+' → '+BOT_KADER[mem.liga+1].name);
  $('solo-tafel').innerHTML=t.length
    ?t.join(', ')+'<br><span style="opacity:.55">— auf diesem Gerät —</span>':'';
}
// Bot spricht wie ein echter Peer: Zustands-Update bzw. rt über hostOnMsg.
function botUp(g){hostOnMsg('bot',{type:'up',g});}
function botRt(d){hostOnMsg('bot',{type:'rt',d});}
const botRnd=(a,b)=>a+Math.random()*(b-a);
const botKlug=()=>Math.random()<botP().klug;

function botTick(){
  if(!soloMode||!game)return;
  const t=now();
  try{
    if(soloAllein){}                                   // v16.55: allein zieht kein Bot, nur soloWatch unten
    else if(gameId==='run')botRun(t);
    else if(gameId==='mu')botMu(t);
    else if(gameId==='vier')botVier(t);
    else if(gameId==='leucht')botLeucht(t);
    else if(gameId==='waage')botWaage(t);
    else if(gameId==='bojen')botBojen(t);
    else if(gameId==='schaetz')botSchaetz(t);
    else if(gameId==='flotte')botFlotte(t);
    else if(gameId==='bombe')botBombe(t);
    else if(gameId==='wort')botWort(t);
    else if(gameId==='hockey')botHockey(t);
    else if(gameId==='schlange')botSchlange(t);
    else if(gameId==='panzer')botPanzer(t);
    else if(gameId==='koop')botKoop(t);
    else if(gameId==='pong')botPong(t);
    else if(gameId==='schach')botSchach(t);
    else if(gameId==='team')botTeam(t);
    else if(gameId==='tron')botTron(t);
    else if(gameId==='stern')botStern(t);
    soloWatch(t);                                      // v13.2: Tafel/Liga/Bestzeit beobachten
  }catch(e){clog('bot err',e.message||e);}
}

/* v13.2 BEOBACHTER — erkennt Rundenenden aus den Spielzuständen (Spiele bleiben
   unangetastet) und schreibt Ehrentafel/Liga/Bestzeit. Je Spiel eine Flanke. */
function soloWatch(t){
  const m=botMerk;
  if(gameId==='run'&&gRun.rg){                         // Splits (fürs Geist-Rennen) + Bestzeit + Sieg
    const rg=gRun.rg;
    if(m.wRunRg!==rg){m.wRunRg=rg;m.kSpl=[];m.wRun=false;}
    const kc=(myG&&myG.id==='run'&&myG.rg===rg)?(myG.c||0):0;
    while(m.kSpl.length<kc)m.kSpl.push(t-(gRun.start||t));
    if(gRun.ended&&!m.wRun){
      m.wRun=true;
      const pb=players.bot;
      if(myG&&myG.d){
        const mem=soloMem();
        if(!mem.best.runMs||myG.ms<mem.best.runMs){
          const spl=m.kSpl.slice(0,RUN_GOAL);
          spl[RUN_GOAL-1]=myG.ms;                      // Endzeit exakt, Zwischenzeiten ±Tick
          mem.best.runMs=myG.ms;mem.best.runSplits=spl;
          soloMemSave();
          toast('🏅 Neue Bestzeit: '+(myG.ms/1000).toFixed(1)+' s — dein Geist ist jetzt schneller!');
        }
        if(pb&&pb.d)soloSieg('run',myG.ms<=pb.ms);
      }
    }
  }
  else if(gameId==='mu'&&gMu.mu&&gMu.mu.win){
    if(m.wMu!==gMu.mu){m.wMu=gMu.mu;
      if(gMu.mu.win!=='D')soloSieg('mu',gMu.mu.win==='H');}
  }
  else if(gameId==='schach'&&gSchach.st&&gSchach.st.res){
    if(m.wSch!==gSchach.st){m.wSch=gSchach.st;
      const r=gSchach.st.res;
      if(r==='W#'||r==='B#')soloSieg('schach',(r==='W#')===(gSchach.whiteJid!=='bot'));}
  }
  else if(gameId==='pong'&&gPong.over&&gPong.st){
    if(m.wPong!==gPong.st){m.wPong=gPong.st;
      if(!(gPong.lv|0))soloSieg('pong',gPong.st.sh>=PONG_GOAL);}   // Kind = roster[0] = links · v16.65: nur „Klassisch“ zählt für die Liga
  }
  else if(gameId==='tron'){
    if(!gTron.ended)m.wTron=false;
    else if(!m.wTron){m.wTron=true;soloSieg('tron',(gTron.wins['0']||0)>=3);}
  }
  else if(gameId==='team'){                            // Koop: Rekord = höchstes erreichtes Level
    if((m.wTeamMax||0)<gTeam.level)m.wTeamMax=gTeam.level;
    if(gTeam.ended&&!m.wTeam){m.wTeam=true;
      const mem=soloMem();
      if(m.wTeamMax>(mem.best.teamLvl||0)){mem.best.teamLvl=m.wTeamMax;soloMemSave();}}
    if(!gTeam.ended)m.wTeam=false;
  }
  else if(gameId==='panzer'&&gPanzer.over&&gPanzer.ligaSieg!=null){   // v16.37 (Bestellung panzer B1): nur Arenen zählen für die Liga, der Feldzug zählt Sterne
    if(m.wPz!==gPanzer.st){m.wPz=gPanzer.st;soloSieg('panzer',gPanzer.ligaSieg);}
  }
  else if(gameId==='bojen'&&typeof gBojen.ligaSieg==='function'){   // v16.46 (Bestellung bojen 1): freies Spiel gegen den Bot zählt für die Liga, Buchten nicht
    const r=gBojen.ligaSieg();if(r!=null&&m.wBj!==gBojen.st){m.wBj=gBojen.st;soloSieg('bojen',r);}
  }
  else if(gameId==='stern'&&gStern.st&&(!gStern.lv||gStern.lv.endlos)){   // Koop: Rekord = meiste Tore · v16.37 (Bestellung stern 1): nur im Endlosflug
    const tore=gStern.st.tore||0;
    const mem=soloMem();
    if(tore>(mem.best.sternTore||0)){mem.best.sternTore=tore;soloMemSave();}
  }
}

/* ── 🏃 Blitzrechnen: rechnet im Stufen-Tempo bis zum Ziel ── */
function botRun(t){
  const m=botMerk;
  const rg=gRun.rg;
  if(m.runRg!==rg){                                    // neue Runde: bereit melden, Tempo würfeln
    m.runRg=rg;m.runC=0;m.runNext=0;m.runStart=0;
    if(soloGeist)m.geistSpl=(soloMem().best.runSplits||[]).slice();
    botUp({id:'run',c:0,d:false,ms:0,rg,rdy:rg});
    return;
  }
  if(!gRun.goDone)return;                              // Countdown läuft noch
  if(!m.runStart){m.runStart=t;m.runNext=t+botRnd(...botP().runMs);}
  if(m.runC>=RUN_GOAL)return;
  if(soloGeist){                                       // 👻 fährt die Bestzeit-Splits exakt nach
    const due=m.geistSpl[m.runC];
    if(due===undefined||t-m.runStart<due)return;
    m.runC++;
    const fertig=m.runC>=RUN_GOAL;
    botUp({id:'run',c:m.runC,d:fertig,ms:fertig?m.geistSpl[RUN_GOAL-1]:0,rg,rdy:rg});
    return;
  }
  if(t<m.runNext)return;
  m.runC++;m.runNext=t+botRnd(...botP().runMs);BotFig.punkt('bot');
  const fertig=m.runC>=RUN_GOAL;
  botUp({id:'run',c:m.runC,d:fertig,ms:fertig?(t-m.runStart):0,rg,rdy:rg});
}

/* ── ⚡ Mühle: Sieg nehmen → Block setzen → sonst zufällig (legal) ── */
function botMuZuege(mu,me){
  const b=mu.board,out=[];
  const place=(mu.placed.H<3||mu.placed.J<3);
  if(place){b.forEach((v,i)=>{if(!v)out.push({place:i});});}
  else b.forEach((v,i)=>{if(v===me)for(const z of gMu.ADJ[i])if(!b[z])out.push({from:i,to:z});});
  return out;
}
function botMuWertung(mu,z,wer){                       // führt Zug auf Kopie aus → Mühle?
  const b=mu.board.slice();
  if(z.place!==undefined)b[z.place]=wer;else{b[z.from]='';b[z.to]=wer;}
  return WINS.some(L=>b[L[0]]===wer&&b[L[1]]===wer&&b[L[2]]===wer);
}
function botMuSim(mu,z,wer){                           // Zug auf Kopie → {board,placed}
  const b=mu.board.slice(),pl={...mu.placed};
  if(z.place!==undefined){b[z.place]=wer;pl[wer]++;}else{b[z.from]='';b[z.to]=wer;}
  return {board:b,placed:pl};
}
function botMuTief(mu,zuege){                          // v13.1 (tiefe≥2): 2-Ply — meide Züge,
  const sicher=zuege.filter(z=>{                       // nach denen der Spieler sofort schließt
    const n=botMuSim(mu,z,'J');
    return !botMuZuege(n,'H').some(g=>botMuWertung(n,g,'H'));
  });
  const pool=sicher.length?sicher:zuege;
  const droh=pool.filter(z=>{                          // … und baue eigene Drohung (2 + frei)
    const n=botMuSim(mu,z,'J');
    return WINS.some(L=>{
      const c=[n.board[L[0]],n.board[L[1]],n.board[L[2]]];
      return c.filter(x=>x==='J').length===2&&c.some(x=>!x);
    });
  });
  const wahl=droh.length?droh:pool;
  return wahl[Math.floor(Math.random()*wahl.length)];
}
// botSchlange und botHockey stehen seit v16.63 in schlange.js und hockey.js (joypad)
// v16.13 Wortjagd-Bot: findet je Kategorie ein Wort aus seinem kleinen Wortschatz (klug = öfter), zweifelt nie
function botWort(t){
  const m=botMerk,L=gWort.L;
  if(!L||!L.r)return;
  // v16.47 (Betatest A6): Schlüssel Partie + Runde, sonst alte Wörter in Runde 1 der nächsten Partie
  if(m.wR!==L.gen+'.'+L.r){m.wR=L.gen+'.'+L.r;m.wAnt=L.kat.map(()=>'');m.wFertig=false;m.wNext=t+botRnd(4000,9000);
    botUp({id:'wort',gen:L.gen,r:L.r,ant:m.wAnt.slice(),fertig:false,zw:[]});return;}
  if(L.phase!=='spiel'||m.wFertig||t<m.wNext)return;
  const k=m.wAnt.findIndex(x=>x==='');
  if(k<0){
    // v16.86: Als Erster tippt er „Fertig!“ nur ohne Lücke (jedes Wort aus seinem Wortschatz). Mit Lücke wartet er,
    // bis die Zeit abläuft oder das Kind fertig ist; danach tippt er wie bisher.
    if(L.stopp||!m.wAnt.includes('-'))m.wFertig=true;
    else{m.wNext=t+1000;return;}
  }
  else{
    const lex=(WJ_LEX[L.kat[k]]||'').split(' ').filter(w=>wjPasst(w,L.bu));
    m.wAnt[k]=(lex.length&&Math.random()<(botKlug()?0.95:0.6))?lex[Math.floor(Math.random()*lex.length)]:'-';
    m.wNext=t+botRnd(5000,12000);
  }
  botUp({id:'wort',gen:L.gen,r:L.r,ant:m.wAnt.map(x=>x==='-'?'':x),fertig:m.wFertig,zw:[]});
}
// v16.63 S10: Falsche Antwort mit Charakter, gleiche Fehlerquote (klug). Pieps macht Fehler, die ein Kind kennt:
// Zehner vergessen, nicht entbündelt, Zeichen vertauscht, mal und plus verwechselt. Die anderen liegen knapp daneben.
function botBombeFehler(a,stufe){
  const e=a.erg,k=[];
  if(stufe===1){
    if(a.op==='+'){if(a.n%10+a.b>=10)k.push(e-10);k.push(a.n-a.b);}
    if(a.op==='−'){if(a.n%10<a.b)k.push(e+10);k.push(a.n+a.b);}
    if(a.op==='·')k.push(a.n+a.b);
    if(a.op===':')k.push(a.n-a.b);
  }
  const ok=k.filter(x=>x!==e&&x>=0);
  return ok.length?ok[Math.floor(Math.random()*ok.length)]:e+(Math.random()<.5?-1:1);
}
// v16.12 Zahlenbombe-Bot: rechnet nach Denkzeit, klug = richtig, sonst knapp daneben
function botBombe(t){
  const m=botMerk,L=gBombe.L;
  if(!L||L.phase!=='lauf'||L.halter!=='bot')return;
  // v16.47 (Betatest A5): Schlüssel Partie + Zug
  if(m.bSeq!==L.gen+'.'+L.seq){m.bSeq=L.gen+'.'+L.seq;m.bAt=t+botRnd(...botP().denkMs);m.bDone=false;}
  if(m.bDone||t<m.bAt)return;
  m.bDone=true;
  const ant=botKlug()?L.auf.erg:botBombeFehler(L.auf,soloStufe);
  botUp({id:'bombe',gen:L.gen,seq:L.seq,ant});
}
// v16.11 Flottenjagd-Bot: eigene Flotte bleibt im Bot; beantwortet Schüsse, jagt Treffer nach (klug)
function botFlotte(t){
  const m=botMerk,g=gFlotte;
  if(!g.gen&&g.gen!==0)return;
  if(m.fGen!==g.gen){m.fGen=g.gen;m.fl=flotteSetzen();m.s=[];m.a=[];m.fDenk=0;}
  const mein=myG&&myG.id==='flotte'&&myG.gen===g.gen?myG:null;
  let neu=false;
  if(mein&&mein.s.length>m.a.length){
    for(let k=m.a.length;k<mein.s.length;k++)m.a.push(flotteAntwort(m.fl,mein.s.slice(0,k).map(x=>x.i),mein.s[k].i));
    neu=true;}
  // Bot ist B (zweiter im Duell); Kind ist A
  if(g.los&&!g.over&&mein){
    const L=flotteLage(mein.s,m.a,m.s,mein.a||[],g.gen%2===0);
    if(L.dran==='B'&&m.s.length===(mein.a||[]).length){
      if(!m.fDenk)m.fDenk=t+botRnd(...botP().denkMs);
      else if(t>=m.fDenk){
        m.fDenk=0;
        const geschossen=new Set(m.s.map(x=>x.i)),ant=mein.a||[];
        const versenkt=new Set();ant.forEach(a=>{if(a[0]==='v')a.slice(1).split('.').forEach(z=>versenkt.add(+z));});
        const offen=m.s.filter((x,k)=>ant[k]==='t'&&!versenkt.has(x.i)).map(x=>x.i);
        let wahl=[];
        if(offen.length&&botKlug()){
          offen.forEach(i=>{const r=Math.floor(i/FL_N),c=i%FL_N;
            [[r-1,c],[r+1,c],[r,c-1],[r,c+1]].forEach(([rr,cc])=>{const z=rr*FL_N+cc;
              if(rr>=0&&rr<FL_N&&cc>=0&&cc<FL_N&&!geschossen.has(z))wahl.push(z);});});
        }
        if(!wahl.length){for(let z=0;z<FL_N*FL_N;z++)if(!geschossen.has(z)&&(!botKlug()||((z>>3)+(z&7))%2===0))wahl.push(z);}
        if(!wahl.length){for(let z=0;z<FL_N*FL_N;z++)if(!geschossen.has(z))wahl.push(z);}
        m.s.push({n:L.n,i:wahl[Math.floor(Math.random()*wahl.length)]});neu=true;
      }
    }
  }
  if(neu||m.fUp!==g.gen){m.fUp=g.gen;botUp({id:'flotte',gen:g.gen,rdy:g.gen,s:m.s.slice(),a:m.a.slice()});}
}
// v16.8 Schaetzduell-Bot: schaetzt mit Streuung (klug = enger), Zeit-Runde wartet echt
// v16.28 Leuchtfeuer-Bot: schaut die Folge mit an, „denkt“ beim Nachtippen, Fehlerprofil je Bot (Antigravity-Messung)
function botLeucht(t){
  const m=botMerk,L=gLeucht.L;if(!L||L.phase!=='spiel')return;
  const key=L.gen+'.'+L.r;
  if(m.lKey!==key){m.lKey=key;m.lFertig=false;m.lDenk=t+lfZeigeMs(L.r)+botRnd(...botP().denkMs)+LF_LAENGEN[L.r-1]*350;}
  if(m.lFertig||t<m.lDenk)return;m.lFertig=true;
  const P=[null,[3,0.28],[5,0.08],[4,0.18],[6,0.06],[7,0.02]][soloStufe]||[4,0.15];
  botUp({id:'leucht',gen:L.gen,r:L.r,erg:leuchtBotErgebnis(leuchtFolge(L.r,L.seed),{leuchtSicher:P[0],leuchtFehler:P[1]})});
}
// v16.86 Frachtschiff-Bot (Gewerk fracht): handelt nur, wenn die Anzeige ruht; ankert gelegentlich, wählt den
// Abwurf-Zeitpunkt (waageBotZug) und wirft, wenn der Kran dort ist. Stärke je Kader in WG_BOT_PROFIL (waage.js).
function botWaage(t){
  const m=botMerk,g=gWaage,lg=g.logik;
  if(!lg||!g.L||lg.status!=='spiel'||!g.ruhtAnzeige())return;
  const key=g.L.gen+'.'+g.L.ev.length,P=WG_BOT_PROFIL[soloStufe]||WG_BOT_PROFIL[2];
  if(m.wKey!==key){m.wKey=key;m.wDenk=t+Math.min(1200,botRnd(...botP().denkMs)*0.6);m.wP=-1;}
  if(t<m.wDenk)return;
  if(m.wAnk!==key){m.wAnk=key;if(Math.random()<P.anker){const i=waageBotAnker(lg,'bot');if(i>=0&&g.annehmenAnker('bot',i))return;}}
  if(lg.ids[lg.turnIdx]!=='bot')return;
  if(m.wP<0)m.wP=waageBotZug(lg,'bot',P,Math.random,g.kranTicks());
  if(g.kranTicks()>=m.wP){const p=m.wP;m.wP=-1;g.annehmen('bot',p);}
}
// Punkte-Schätzung als reine Funktion (Bot-Messung): ziel 12–60, stufe Kader 1–5.
// v16.63 S10: Pieps unterschätzt große Mengen (typischer Kinderfehler), Flinka setzt alles auf einen Blick
// (oft fast genau, sonst weit daneben), Kuno nennt vorsichtig eine runde Zahl. Stärke gemessen gleich.
const SCH_CHARAKTER={pieps:{unter:0.3,streu:0.36},flinka:{nah:0.1,weit:0.8},kuno:{streu:0.18}};
function botSchaetzPunkte(ziel,stufe){
  const C=SCH_CHARAKTER,z=()=>Math.random()*2-1;
  if(stufe===1)return Math.round(ziel*(1-C.pieps.unter*(ziel-12)/48+z()*C.pieps.streu));
  if(stufe===3)return Math.round(ziel*(1+z()*(Math.random()<0.5?C.flinka.nah:C.flinka.weit)));
  if(stufe===2)return Math.max(5,Math.round(ziel*(1+z()*C.kuno.streu)/5)*5);
  const streu=([0,0.45,0.2,0.32,0.13,0.06][stufe]||0.25)*(0.4+Math.random()*1.2);
  return Math.round(ziel*(1+z()*streu));
}
function botSchaetz(t){
  const m=botMerk,L=gSchaetz.L;
  if(!L||L.phase!=='tippen')return;
  const key=L.gen+'.'+L.r;
  if(m.sKey!==key){m.sKey=key;m.sDone=false;
    m.sStreu=[0,0.45,0.2,0.32,0.13,0.06][soloStufe]||0.25;   // v16.26 (Liste B1): Streuung je Bot
    m.sAt=t+(L.typ==='zeit'?L.ziel*1000*(1+(Math.random()*2-1)*m.sStreu):SCH_ZEIGEN+botRnd(...botP().denkMs));}
  if(m.sDone||t<m.sAt)return;
  m.sDone=true;
  let v=L.typ==='zeit'?Math.round((t-L.t)/100)/10:botSchaetzPunkte(L.ziel,soloStufe);
  botUp({id:'schaetz',gen:L.gen,r:L.r,tipp:Math.max(0,v)});
}
/* v16.63 S10 CHARAKTER IM ZUG (Liga-Stärke gemessen gleich: _tests/bot_charakter_sim.js, Basis vorher).
   BOT_KADER-Zahlen bleiben, sie speisen auch die Joypad-Bots. Der Charakter steckt nur in der Art der Fehler
   und in der Wahl unter gleich guten Zügen:
   Pieps sieht Schrägen nicht (Anfängerfehler), dafür gerade Reihen öfter (VIER_GERADE).
   Flinka baut lieber eigene Dreier, als sich abzusichern. Robo wählt ohne Zufall die mittigste Spalte.
   Omega antwortet dort, wo das Kind zuletzt geworfen hat (passt sich dem Spiel des Kindes an).
   Kuno zeigt sich in der Denkzeit: Er zögert, wenn eine Reihe droht (botVier).                       */
const VIER_GERADE=0.38;                                // Pieps: so oft prüft er gerade Reihen (gemessen, gleiche Siegquote)
function vierGeradeSieg(b,wer){                        // nur waagerecht und senkrecht, die Schräge übersieht Pieps
  for(let r=0;r<VIER_R;r++)for(let c=0;c<VIER_C;c++){const i=r*VIER_C+c;if(b[i]!==wer)continue;
    if(c+3<VIER_C&&b[i+1]===wer&&b[i+2]===wer&&b[i+3]===wer)return true;
    if(r+3<VIER_R&&b[i+VIER_C]===wer&&b[i+2*VIER_C]===wer&&b[i+3*VIER_C]===wer)return true;}
  return false;
}
function vierDreier(b,wer){                            // Zahl offener Dreier (drei eigene + ein freies Feld in einer Linie)
  let n=0;const d=[[0,1],[1,0],[1,1],[1,-1]];
  for(let r=0;r<VIER_R;r++)for(let c=0;c<VIER_C;c++)for(const [dr,dc] of d){
    const rr=r+3*dr,cc=c+3*dc;if(rr<0||rr>=VIER_R||cc<0||cc>=VIER_C)continue;
    let e=0,f=0;for(let k=0;k<4;k++){const x=b[(r+k*dr)*VIER_C+c+k*dc];if(x===wer)e++;else if(!x)f++;}
    if(e===3&&f===1)n++;}
  return n;
}
// Zugwahl als reine Funktion (Bot-Messung _tests/bot_charakter_sim.js): b Brett, frei Spalten, stufe Kader 1–5,
// zuletzt = Spalte des letzten Kinderzugs (Omega)
function botVierWahl(b,frei,stufe,zuletzt){
  const st=BOT_KADER[stufe]||BOT_KADER[2],klug=()=>Math.random()<st.klug;
  const probe=(c,wer)=>{const n=b.slice();n[vierZiel(n,c)]=wer;return n;};
  let wahl=null;
  if(stufe===1){                                       // Pieps: nur gerade Reihen, die aber öfter
    if(Math.random()<VIER_GERADE)wahl=frei.find(c=>vierGeradeSieg(probe(c,'J'),'J'));
    if(wahl==null&&Math.random()<VIER_GERADE)wahl=frei.find(c=>vierGeradeSieg(probe(c,'H'),'H'));
  }else{
    if(klug())wahl=frei.find(c=>vierSieg(probe(c,'J'),'J'));
    if(wahl==null&&klug())wahl=frei.find(c=>vierSieg(probe(c,'H'),'H'));
  }
  if(wahl==null){
    let pool=frei;
    if(stufe!==1&&stufe!==3&&klug()){const sicher=frei.filter(c=>{const n=probe(c,'J');
      return !frei.some(d=>vierZiel(n,d)>=0&&vierSieg((()=>{const x=n.slice();x[vierZiel(x,d)]='H';return x;})(),'H'));});
      if(sicher.length)pool=sicher;}
    else if(stufe===1&&Math.random()<st.klug){const sicher=frei.filter(c=>{const n=probe(c,'J');
      return !frei.some(d=>vierZiel(n,d)>=0&&vierSieg((()=>{const x=n.slice();x[vierZiel(x,d)]='H';return x;})(),'H'));});
      if(sicher.length)pool=sicher;}
    let gew;
    if(stufe===4)gew=pool.map(c=>4-Math.abs(3-c)+Math.random()*0.6);         // Robo: kaum Zufall, mittig
    else if(stufe===3)gew=pool.map(c=>4-Math.abs(3-c)+Math.random()*2+2*vierDreier(probe(c,'J'),'J'));   // Flinka: Angriff
    else if(stufe===5&&zuletzt!=null)gew=pool.map(c=>4-Math.abs(3-c)+Math.random()*2+(Math.abs(c-zuletzt)<=1?0.4:0)); // Omega: antwortet beim Kind
    else gew=pool.map(c=>4-Math.abs(3-c)+Math.random()*2);   // Mitte zählt mehr
    wahl=pool[gew.indexOf(Math.max(...gew))];
  }
  return wahl;
}
// v16.7 Viererreihe-Bot: gewinnen › blocken › keine Steilvorlage › Mitte bevorzugt
function botVier(t){
  const m=botMerk,g=gVier;
  if(!g.v)return;
  if(m.vGen!==g.gen){m.vGen=g.gen;m.vDenk=0;m.vWahl=null;m.vBrett=null;m.vKind=null;botUp({id:'vier',v:g.v,rdy:g.gen});return;}
  if(!g.los||g.over||g.v.win||g.v.turn!=='J')return;
  if(!m.vDenk){                                        // Kuno zögert, wenn eine Reihe droht; Flinka wirft schnell
    const bb=g.v.board,droht=[...Array(VIER_C).keys()].some(c=>{const z=vierZiel(bb,c);if(z<0)return false;const n=bb.slice();n[z]='H';return !!vierSieg(n,'H');});
    m.vDenk=t+botRnd(...botP().denkMs)*(soloStufe===2&&droht?1.7:soloStufe===3?0.6:1);return;}
  if(t<m.vDenk)return;
  m.vDenk=0;
  const v={...g.v,board:g.v.board.slice(),line:[]},b=v.board;
  if(m.vWahl==null){const k=b.findIndex((x,i)=>x==='H'&&!(m.vBrett&&m.vBrett[i]==='H'));if(k>=0)m.vKind=k%VIER_C;}
  const frei=[];for(let c=0;c<VIER_C;c++)if(vierZiel(b,c)>=0)frei.push(c);
  if(!frei.length)return;
  let wahl=botVierWahl(b,frei,soloStufe,m.vKind);
  if(m.vWahl==null){m.vWahl=wahl;m.vDenk=t+900;vierSchweben(wahl);return;}   // erst zeigen, dann werfen
  wahl=m.vWahl;m.vWahl=null;vierSchweben(-1);
  const i=vierZiel(b,wahl);b[i]='J';m.vBrett=b.slice();
  const L=vierSieg(b,'J');
  if(L){v.win='J';v.line=L;}else if(b.every(x=>x))v.win='D';else v.turn='H';
  v.seq++;
  botUp({id:'vier',v,rdy:g.gen});
}
function botMu(t){
  const m=botMerk,g=gMu;
  if(!g.mu)return;
  if(m.muGen!==g.gen){                                 // neue Runde: bereit
    m.muGen=g.gen;m.muDenk=0;
    botUp({id:'mu',mu:g.mu,rdy:g.gen});
    return;
  }
  if(!g.startedMu||g.over||g.mu.win)return;
  if(g.mu.turn!=='J')return;                           // Bot ist immer zweiter (roster[1])
  if(!m.muDenk){m.muDenk=t+botRnd(...botP().denkMs);return;}
  if(t<m.muDenk)return;
  m.muDenk=0;
  const mu={...g.mu,board:g.mu.board.slice(),placed:{...g.mu.placed},line:(g.mu.line||[]).slice()};
  const zuege=botMuZuege(mu,'J');
  if(!zuege.length){mu.turn='H';mu.seq++;botUp({id:'mu',mu,rdy:g.gen});return;}   // Blockade: aussetzen
  let zug=null;
  if(botKlug())zug=zuege.find(z=>botMuWertung(mu,z,'J'))||null;      // 1. eigener Sieg
  if(!zug&&botKlug()){                                                // 2. Spieler-Mühle blocken
    const gefahr=botMuZuege(mu,'H').find(z=>botMuWertung(mu,z,'H'));
    if(gefahr){
      const ziel=gefahr.place!==undefined?gefahr.place:gefahr.to;
      zug=zuege.find(z=>(z.place!==undefined?z.place:z.to)===ziel)||null;
    }
  }
  if(!zug&&botP().tiefe>=2)zug=botMuTief(mu,zuege);    // v13.1: Omega denkt einen Zug voraus
  if(!zug)zug=zuege[Math.floor(Math.random()*zuege.length)];
  if(zug.place!==undefined){mu.board[zug.place]='J';mu.placed.J++;}
  else{mu.board[zug.from]='';mu.board[zug.to]='J';}
  for(const L of WINS)if(mu.board[L[0]]==='J'&&mu.board[L[1]]==='J'&&mu.board[L[2]]==='J'){mu.win='J';mu.line=L;}
  if(!mu.win)mu.turn='H';
  mu.seq++;
  if(!mu.win&&mu.seq>=MU_MAXZUG){mu.win='D';mu.line=[];}   // Unentschieden-Netz gilt auch für Robo
  botUp({id:'mu',mu,rdy:g.gen});
}

/* ── 🏓 Pong: folgt dem Ball mit stufen-abhängiger Trägheit ── */
function botPong(t){
  const m=botMerk,s=gPong.st;
  if(!s)return;
  if(!m.pongT||t-m.pongT>40){
    m.pongT=t;
    if(m.pongY===undefined)m.pongY=115;
    const PH=gPong.ph();
    m.pongY+=(s.by-(m.pongY+PH/2))*botP().pongK*(0.8+Math.random()*0.4);
    m.pongY=Math.max(0,Math.min(gPong.H-PH,m.pongY));
    botRt({t:'py',y:m.pongY});
  }
}

/* ── ♟ Schach: Greedy-Anfänger (Schlagwert + Zufall, legal via Engine) ── */
const BOT_SCHWERT={q:9,r:5,b:3,n:3,p:1,k:0,Q:9,R:5,B:3,N:3,P:1,K:0,'.':0};
function botSchWert(bd,meWeiss){                       // Material aus Bot-Sicht
  let s=0;
  for(let i=0;i<64;i++){const p=bd[i];if(p==='.')continue;
    s+=(p>='A'&&p<='Z'?1:-1)*(BOT_SCHWERT[p]||0);}
  return meWeiss?s:-s;
}
function botSchMini(st,zuege){                         // v13.1 (tiefe≥2): Minimax Tiefe 2 + Beta-Cut —
  const meW=st.w;let best=null,bestV=-1e9;             // hängt nichts ein, nimmt Matt in 1
  for(const z of zuege){
    const n1=schApply(st,z);
    const antw=schGen(n1);
    let worst;
    if(!antw.length)worst=schAtt(n1.bd,schKing(n1.bd,n1.w),!n1.w)?1e6:0;   // Matt gesetzt / Patt
    else{
      worst=1e9;
      for(const a of antw){
        const n2=schApply(n1,a);
        // v13.5 (Codex): Terminal-Check in der Antwortschicht — ein Matt GEGEN den
        // Bot versteckte sich hinter ruhigem Material (Horizont-Loch der Tiefe 2).
        let v;
        if(!schGen(n2).length)v=schAtt(n2.bd,schKing(n2.bd,n2.w),!n2.w)?-1e6:0;
        else v=botSchWert(n2.bd,meW);
        if(v<worst)worst=v;
        if(worst<=bestV)break;                         // schlechter als bester Zug → abbrechen
      }
    }
    const j=worst+Math.random()*0.1;                   // Mini-Jitter: nicht immer derselbe Zug
    if(j>bestV){bestV=j;best=z;}
  }
  return best;
}
function botSchach(t){
  const m=botMerk,g=gSchach;
  const hg=myG&&myG.id==='schach'?myG:null;            // Host-Wahrheit = Spieler-Publish
  if(!hg)return;
  if(m.schGen!==hg.gen){                               // neue Partie: gen übernehmen + bereit
    m.schGen=hg.gen;m.schDenk=0;m.schSeq=0;m.schRdy=0;   // v16.46 (Befund Antigravity A4): sonst ab Partie 2 nie wieder bereit
    botUp({id:'schach',gen:hg.gen,rdy:0,mode:null,st:null});
    return;
  }
  if(hg.mode!=null&&m.schRdy!==hg.gen){m.schRdy=hg.gen;botUp({id:'schach',gen:hg.gen,rdy:hg.gen,mode:null,st:null});return;}
  const st=g.st;
  if(!st||st.res||g.ph!=='play')return;
  const botWeiss=(g.whiteJid==='bot');
  if(st.w!==botWeiss)return;                           // nicht am Zug
  if(st.seq===m.schSeq)return;                         // diesen Zustand schon beantwortet?
  if(!m.schDenk){m.schDenk=t+botRnd(...botP().denkMs);return;}
  if(t<m.schDenk)return;
  m.schDenk=0;m.schSeq=st.seq;
  const zuege=schGen(st);
  if(!zuege.length)return;                             // Engine meldet Ende selbst
  let zug;
  if(botP().tiefe>=2){zug=botSchMini(st,zuege);}
  else if(botKlug()){
    let best=-1;const gut=[];
    for(const z of zuege){
      const w=BOT_SCHWERT[st.bd[z.t]]+(z.p?8:0)+Math.random()*0.5;
      if(w>best+0.001){best=w;gut.length=0;gut.push(z);}
      else if(Math.abs(w-best)<=0.5)gut.push(z);
    }
    zug=gut[Math.floor(Math.random()*gut.length)];
  }else zug=zuege[Math.floor(Math.random()*zuege.length)];
  const el=now()-st.t;
  const nst=schApply(st,zug);
  if(g.mode>0){if(st.w)nst.cw=Math.max(0,st.cw-el);else nst.cb=Math.max(0,st.cb-el);}
  nst.t=now();nst.res=schEnd(nst);
  m.schSeq=nst.seq;
  botUp({id:'schach',gen:hg.gen,rdy:hg.gen,mode:null,st:nst});
}

/* ── 🤝 Team-Race: rechnet als Koop-Partner im Stufentempo mit (v13.0) ── */
function botTeam(t){
  const m=botMerk,g=gTeam;
  const key=g.tg+'_'+g.level;
  if(m.teamKey!==key){                                 // neues Level: Zähler zurück + bereit
    m.teamKey=key;m.teamC=0;m.teamFin=false;m.teamNext=0;
    botUp({id:'team',tg:g.tg,lvl:g.level,c:0,fin:false,rdy:g.level});
    return;
  }
  if(!g.run||g.ended||m.teamFin)return;
  if(g.left()<=0){                                     // Zeit um → fin melden (allFin-Vertrag)
    m.teamFin=true;
    botUp({id:'team',tg:g.tg,lvl:g.level,c:m.teamC,fin:true,rdy:g.level});
    return;
  }
  if(!m.teamNext){m.teamNext=t+botRnd(...botP().runMs);return;}
  if(t<m.teamNext)return;
  m.teamC++;m.teamNext=t+botRnd(...botP().runMs);
  botUp({id:'team',tg:g.tg,lvl:g.level,c:m.teamC,fin:false,rdy:g.level});
}

/* botTronFrei, botTronRay, botTron stehen seit v16.63 in tron.js (joypad) */

/* ── 🚀 Sternenflug: Co-Pilot ↕ — zielt auf die Mitte des nächsten Tors (v13.0) ── */
