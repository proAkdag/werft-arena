/* ════════════ DUELL IM GROSSEN RAUM (v16.9 · Zero 12.12.) ══════════════════
   „wenn man zu 2+ in einem Raum ist sol man auch 2 Spieler spiele spielen können.
   Da sollen dann sich die zwei Spieler aufstellen und der rest ist zuschauer.
   Wenn sich mehr als 2 melden wird per zufall gewählt, oder … ein turnier“
   (Plan: PLAN_DUELL_TURNIER.md).
   · duell = [jidA, jidB] reist im Spiel-ctrl mit; ohne Duell gilt wie bisher
     die Reihenfolge des Raums (die ersten zwei).
   · chefJid() = duellIds()[0] ist die Spiel-Autorität (statt isHost) — auch wenn
     der Host selbst nur zuschaut.
   · Zuschauer sehen alles, geben nichts ein. */
let duell=null;                       // [a,b] des laufenden Zweierspiels (oder null)
let aufSpiel='',aufTimer=null;        // laufende Aufstellung (Spiel-ID)
let aufLv=0;                          // v16.65: vom Host gewähltes Level, reist mit dem Start nach der Aufstellung (Pong-Felder bei 3+ Spielern)
function duellVorLevel(g){return !soloMode&&duellFaehig(g)&&playerCount()>2;}   // Level-Spiel mit Aufstellung: erst Level, dann wer spielt
function duellIds(){const ids=orderIds();
  if(duell&&duell.length===2&&typeof paarAktiv==='function'&&paarAktiv())return duell.slice();   // Stufe P: im Paarbetrieb kein Rückfall auf die ersten zwei
  return (duell&&duell.length===2&&duell.every(j=>ids.includes(j)))?duell.slice():ids.slice(0,2);}
function imDuell(){return duellIds().includes(myJid);}
// v16.33 (Zero: „Die Spielerfarben und die spielfiguren sollten zusammen passen“): Figuren eines Duells tragen
// die Farben der beiden Spieler, nicht fest Blau und Orange (im Turnier spielt auch Platz 2 gegen 3).
function duellFarbe(i){return colorOf(duellIds()[i]);}
function duellFarbenSetzen(el){if(!el||!el.style||!el.style.setProperty)return;const a=duellFarbe(0),b=duellFarbe(1);
  el.style.setProperty('--a',a);el.style.setProperty('--b',b);el.style.setProperty('--glow-a',a+'66');el.style.setProperty('--glow-b',b+'66');}
function chefJid(){return duellIds()[0];}
function istChef(){return myJid===chefJid();}
function duellGegner(jid){const d=duellIds();return d[0]===jid?d[1]:d[0];}
// Gemeinsame Rundennummer: die Nummer des Spiel-/Rückspiel-Steuerbefehls ist auf allen
// Geräten gleich — eigene Zähler liefen im Turnier auseinander (alte Stände sähen „neu“ aus).
function spielGen(){if(typeof paarGenAkt!=='undefined'&&paarGenAkt!=null)return paarGenAkt;return isHost?ctrlSeq:ctrlSeen;}   // Stufe P: paareigene Generation
function istZweier(g){const t=document.querySelector('.tile[data-g="'+g+'"]');return !!(t&&t.dataset.max==='2');}
function duellFaehig(g){const t=document.querySelector('.tile[data-g="'+g+'"]');return !!(t&&t.dataset.duell==='1');}
function zuschauerBand(){
  const b=$('zuschauer-band');if(!b)return;
  // Stufe P: im Paarbetrieb nennt das Band die Wahl und führt zurück zur Wahl
  if(typeof paarTab!=='undefined'&&paarTab&&game&&(paarRolle==='zu'||paarBot)){
    b.style.display='flex';const d=duellIds(),wahl='<button class="btn btn-ghost pw-band" data-pw="wahl">Andere Wahl</button>';
    const fertig=isHost&&!paarTab.t&&paarAlleFertig()?'<span><b>Alle Paare sind fertig.</b></span>':'';   // Gastgeber: weiter über „Andere Wahl“
    b.innerHTML=fertig+(paarBot?'<span>Du übst gegen den Bot. Es zählt nicht für die Runde.</span>'
      :'<span>Du schaust zu: <b style="color:'+colorOf(d[0])+'">'+esc(nameOf(d[0]))+'</b> gegen <b style="color:'+colorOf(d[1])+'">'+esc(nameOf(d[1]))+'</b></span>')+wahl;
    return;}
  const zeigen=!!game&&istZweier(gameId)&&!imDuell();
  b.style.display=zeigen?'flex':'none';
  if(zeigen){const d=duellIds(),zs=Bild.src('ui_zuschauer');b.innerHTML=(zs?'<img class="zsbild" src="'+zs+'" alt="">':'👀')+' Du schaust zu: <b style="color:'+colorOf(d[0])+'">'+esc(nameOf(d[0]))
    +'</b> gegen <b style="color:'+colorOf(d[1])+'">'+esc(nameOf(d[1]))+'</b>';}
}
// ── Aufstellung: wer spielt? ──
function aufStart(g){
  aufSpiel=g;
  const G=GAMES[g];
  $('auf-titel').textContent='Wer spielt '+(G?G.title:'')+'?';
  $('auf-ich').style.display='';$('auf-zu').style.display='';
  publishG({id:'auf',g,will:null});
  show('auf');aufRender();
  clearInterval(aufTimer);aufTimer=setInterval(aufRender,400);
}
function aufWunsch(will){publishG({id:'auf',g:aufSpiel,will});aufRender();Klang.tipp();}
function aufWillige(){
  return orderIds().filter(j=>{const g=j===myJid?myG:players[j];return g&&g.id==='auf'&&g.g===aufSpiel&&g.will===true;});
}
function aufRender(){
  if(!aufSpiel)return;
  const w=aufWillige(),meins=myG&&myG.id==='auf'?myG.will:null;
  $('auf-chips').innerHTML=orderIds().map(j=>{const g=j===myJid?myG:players[j];
    const s=g&&g.id==='auf'&&g.g===aufSpiel?g.will:null;
    return '<div class="chip'+(s===true?' auf-ja':s===false?' auf-nein':'')+'"><span class="cd" style="background:'+colorOf(j)+'"></span>'
      +(j===myJid?'Du':esc(nameOf(j)))+(s===true?' 🙋':s===false?' 👀':' …')+'</div>';}).join('');
  $('auf-ich').classList.toggle('aktiv',meins===true);$('auf-zu').classList.toggle('aktiv',meins===false);
  const host=$('auf-host');host.style.display=isHost?'flex':'none';
  if(isHost){
    $('auf-los').style.display=w.length===2?'':'none';
    $('auf-los2').style.display=w.length>2?'':'none';
    $('auf-turnier').style.display=w.length>=3?'':'none';
    // Stufe P: alle gleichzeitig nur, wenn jedes Gerät es kann (ältere Fassung: Namen nennen)
    const alt=w.length>=3&&PAAR_SPIELE[aufSpiel]?paarAlteGeraete():[],kann=w.length>=3&&!!PAAR_SPIELE[aufSpiel]&&!alt.length;
    $('auf-alle').style.display=kann?'':'none';$('auf-tgleich').style.display=kann?'':'none';
    $('auf-alt').style.display=alt.length?'':'none';
    $('auf-alt').textContent=alt.length?'Alle gleichzeitig geht erst, wenn '+paarNamenListe(alt)+(alt.length>1?' die Arena neu laden.':' die Arena neu lädt.'):'';
    $('auf-hint').textContent=w.length<2?'Mindestens zwei müssen „Ich spiele“ tippen.':
      w.length===2?'Bereit!':w.length+' wollen spielen — auslosen oder Turnier?';
  }else $('auf-hint').textContent=nameOf('0')+' startet, sobald sich genug gemeldet haben.';
}
function aufEnde(){clearInterval(aufTimer);aufTimer=null;aufSpiel='';}
function aufLos(paar){const g=aufSpiel;aufEnde();publishCtrl({c:'game',g,duell:paar,lv:aufLv});}   // v16.65: lv 0 bei Spielen ohne Level = wie bisher
function aufAuslosen(){
  const w=aufWillige().slice();for(let i=w.length-1;i>0;i--){const k=Math.floor(Math.random()*(i+1));[w[i],w[k]]=[w[k],w[i]];}
  toast('🎲 Ausgelost: '+nameOf(w[0])+' gegen '+nameOf(w[1]));aufLos(w.slice(0,2));
}
// Ergebnis-Haken der Zweierspiele: Sieger-jid oder null (Unentschieden)
function duellEnde(sieger){
  if(typeof paarAktiv==='function'&&paarAktiv()){paarErgebnis(sieger);return;}   // Stufe P: das Paar meldet dem Gastgeber
  if(typeof rtErgebnis==='function')rtErgebnis(sieger);   // Raum-Turnier (falls aktiv)
}
$('auf-ich').onclick=()=>aufWunsch(true);
$('auf-zu').onclick=()=>aufWunsch(false);
$('auf-los').onclick=()=>{const w=aufWillige();if(w.length===2)aufLos(w);};
$('auf-los2').onclick=aufAuslosen;
$('auf-abbr').onclick=()=>{if(isHost){aufEnde();publishCtrl({c:'menu'});}else toast(nameOf('0')+' entscheidet.');};
