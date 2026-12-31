/* ════════════ v16.36 KAMPAGNE — Level, Sterne, Freischalten (Ausbau 15.12.) ═════
   Zero 15.12.: „Singleplayer geräte lokal, multiplayer alles offen“.
   Vertrag für ein Spiel mit Leveln:
     G.level = [{name:'…', kapitel:'…', …eigene Felder}, …]   (Reihenfolge = Kampagne)
     im Spiel: levelWahl() → Index des gewählten Levels (alle Geräte gleich)
     am Ende:  kampagneErgebnis(sterne)  (0–3) VOR showOverlay(…)
     optional: G.levelFrei(i, sterneVon) → true/false  (eigene Freischalt-Regel)
     optional: kampagneRekord('welle', n) → Bestmarke im Solo (höherer Wert zählt), kampagneRekordLesen('welle')
     optional: L.ohneSterne = true → Levelwahl und Ergebnis zeigen keine Sterne (freies Spiel, Belagerung)
     optional: L.id → Sterne nach Kennung gespeichert (Reihenfolge darf sich ändern); L.altIndex = frühere Position, -1 = keine alten Sterne
     optional: L.rekord = Schlüssel wie bei kampagneRekord, L.rekordText(n) → Text der Bestmarke in der Levelwahl
     optional: G.ohneBot(lv) → true, wenn im Solo der Bot in diesem Level nicht mitspielt (kein Bot-Chip)
               v16.55: im Allein-Modus (soloAllein, ohne Bot) sind nur Level mit ohneBot(lv) offen
     optional: G.alleinLevel(lv) → true/false, geht im Allein-Modus vor ohneBot (feinere Wahl)
     optional: L.teamStern = true → dieses Level vergibt bis zu 4 Sterne (3 + Teamaufgabe, Z64); alte Stände 0–3 bleiben
     optional: L.kapitelSterne = n am ERSTEN Level eines Kapitels → Kapitelkopf zeigt „🔒 ab n ★“ (nur Anzeige;
               die Sperre selbst setzt G.levelFrei)
   Solo: Level 1 offen, jedes weitere ab 1 Stern im vorigen; Sterne bleiben auf
   diesem Gerät (soloMem().kpg, wie die Bot-Liga). Mehrspieler: alles offen, der
   Host wählt, nichts wird gespeichert. Die Wahl reist im Start-Ctrl ({c:'game',lv}). */
let levelNr=0;                                         // gewähltes Level der laufenden Partie
let kpgRunde=null;                                     // {g,i,s} Ergebnis dieser Runde (für das Overlay)
function levelWahl(){return levelNr;}
function kampagneHat(g){const G=GAMES[g];return !!(G&&Array.isArray(G.level)&&G.level.length);}
// v16.40 (Bestellung kristall H2, Zero Z30): Bestmarke je Spiel und Schlüssel, z. B. erreichte Welle der Belagerung.
// Nur im Solo gespeichert (wie die Sterne, Z2), gerätelokal; es zählt der höhere Wert. Rückgabe {wert, alt, neu}.
function kampagneRekord(schluessel,wert){
  const g=gameId,k=g+'_'+schluessel,alt=kampagneRekordLesen(schluessel,g);
  if(!soloMode||soloGeist)return {wert,alt,neu:false};
  const mem=soloMem();mem.kpgRekord=mem.kpgRekord||{};
  const neu=wert>alt;if(neu){mem.kpgRekord[k]=wert;soloMemSave();}
  return {wert,alt,neu};
}
function kampagneRekordLesen(schluessel,g){const m=soloMem(),r=m.kpgRekord||{};g=g||gameId;
  const v=r[g+'_'+schluessel]|0;
  if(g==='stern'&&schluessel==='tore')return Math.max(v,(m.best&&m.best.sternTore)|0);   // v16.46 (Bestellung stern 2): alter Endlosflug-Rekord zählt mit
  return v;}
// v16.42: Sterne nach Level-Kennung (L.id) statt nach Position, damit neue Level die Reihenfolge ändern dürfen
// (Befund kristall 2b: in v16.41 lag die Wilde Wache auf Position 4, jetzt II-1). Ohne L.id gilt die Position wie bisher.
// Liegt unter der Kennung noch nichts, gilt der alte Stand an derselben Position (bisherige Geräte verlieren nichts);
// L.altIndex = andere frühere Position, L.altIndex = -1: neues Level ohne alte Sterne.
// Das Level nach i. weiter:'L4' nennt es mit Kennung, wenn es in der Liste (= Nummer im Netz) nicht direkt dahinter steht.
function kpgNaechstes(g,i){const L=kpgLevel(g,i),n=L&&L.weiter?GAMES[g].level.findIndex(q=>q.id===L.weiter):-1;return n<0?i+1:n;}
function kpgLevel(g,i){const G=GAMES[g];return G&&Array.isArray(G.level)?G.level[i]:null;}
const kpgMax=(g,i)=>{const L=kpgLevel(g,i);return L&&L.teamStern?4:3;};   // Z64: Level mit Teamaufgabe bis 4 Sterne
function kampagneSterne(g,i){
  const m=soloMem(),L=kpgLevel(g,i);
  if(L&&L.id!=null){const o=(m.kpgId||{})[g]||{};if(o[L.id]!=null)return o[L.id]|0;
    if(L.altIndex!=null)i=L.altIndex;if(i<0)return 0;}
  const a=(m.kpg||{})[g];return a&&a[i]?a[i]|0:0;
}
function kpgSetze(g,i,s){
  const m=soloMem(),L=kpgLevel(g,i);
  if(L&&L.id!=null){m.kpgId=m.kpgId||{};const o=m.kpgId[g]=m.kpgId[g]||{};o[L.id]=s;}
  else{m.kpg=m.kpg||{};const a=m.kpg[g]=m.kpg[g]||[];a[i]=s;}
  soloMemSave();
}
function kampagneFrei(g,i){
  if(!soloMode)return true;                            // Mehrspieler: alles offen
  const G=GAMES[g];
  if((typeof soloAllein!=='undefined'&&soloAllein)&&!alleinLevelOffen(G,i))return false;  // v16.55: allein bleiben Level zu, die einen Gegner brauchen
  if(G&&typeof G.levelFrei==='function')return !!G.levelFrei(i,j=>kampagneSterne(g,j));
  return i===0||kampagneSterne(g,i-1)>=1;
}
function kampagneErgebnis(sterne){
  const g=gameId,i=levelNr,s=Math.max(0,Math.min(kpgMax(g,i),sterne|0));
  kpgRunde={g,i,s};
  if(!soloMode||soloGeist||!kampagneHat(g))return kpgRunde;
  const vorher=kampagneSterne(g,i),warFrei=kampagneFrei(g,i+1);
  if(s>vorher&&!(kpgLevel(g,i)||{}).ohneSterne)kpgSetze(g,i,s);   // Level ohne Sterne speichern keine (Prüfer v16.78 Befund 9)
  const G=GAMES[g];
  if(!warFrei&&i+1<G.level.length&&kampagneFrei(g,i+1))kpgRunde.neu=true;   // sagt der Hauptknopf am Spielende („Neu: …“)
  return kpgRunde;
}
const kpgSternHtml=(s,max)=>'<span class="voll">'+'★'.repeat(s)+'</span><span class="leer">'+'☆'.repeat(Math.max(0,(max||3)-s))+'</span>';   // leer gedämpft (Sichtbefund 15.12.: Gold auf Gold unlesbar)
// Levelwahl (nur Host bzw. Solo): Kacheln nach Kapitel, gesperrte im Solo mit Schloss
// Level mit ab:16101 (neue Spielart) braucht auf jedem Gerät mindestens Fassung 16.101. Gibt die Namen der älteren Geräte zurück.
function fassungZahl(v){const m=/(\d+)\.(\d+)/.exec(v||'');return m?+m[1]*1000+ +m[2]:0;}
function geraeteZuAlt(ab){
  return Object.keys(peers).filter(j=>['p2p','poll'].includes(peers[j].mode)&&peers[j]._verV!==APP_VERSION&&fassungZahl(peers[j]._verV)<ab).map(j=>nameOf(j));}
// Nennt dem Gastgeber die älteren Geräte und meldet true, wenn die Spielart mit ihnen nicht geht (Levelwahl, „Nächstes Level“, „Noch mal“)
function levelZuNeu(L){
  const alt=L&&L.ab&&!soloMode&&isHost?geraeteZuAlt(L.ab):[];
  if(alt.length)toast('Dafür '+(alt.length>1?'müssen ':'muss ')+paarNamenListe(alt)+' erst die Arena aktualisieren.',9000);
  return !!alt.length;
}
function kampagneWahl(g){
  const G=GAMES[g],box=$('lv-liste');
  $('lv-titel').textContent=G.title;
  box.innerHTML='';let kap=null;
  let summe=0;if(soloMode)G.level.forEach((L,i)=>{summe+=kampagneSterne(g,i);});
  // vorn:true zieht eine Spielart in der Anzeige nach oben. Der Platz in G.level bleibt, er ist die Nummer im Netz.
  G.level.map((L,i)=>[L,i]).sort((a,b)=>(b[0].vorn?1:0)-(a[0].vorn?1:0)).forEach(([L,i])=>{
    if(L.kapitel&&L.kapitel!==kap){kap=L.kapitel;const h=document.createElement('div');h.className='lv-kap';h.textContent=kap;
      // v16.37 (Bestellung stern 5a): Kapitelschwelle sichtbar, solange sie im Solo nicht erreicht ist
      if(soloMode&&L.kapitelSterne&&summe<L.kapitelSterne){const z=document.createElement('span');z.className='lv-schwelle';
        z.textContent='🔒 ab '+L.kapitelSterne+' ★ (du hast '+summe+')';h.appendChild(z);}
      box.appendChild(h);}
    const frei=kampagneFrei(g,i),s=soloMode?kampagneSterne(g,i):0;
    const b=document.createElement('button');
    b.className='lv-btn'+(frei?'':' zu');b.dataset.i=i;
    b.innerHTML='<span class="lv-nr">'+(frei?(L.vorn?'Neu':i+1):'🔒')+'</span><span class="lv-nm">'+(L.sym&&typeof Sym!=='undefined'?Sym.html(L.sym)+' ':'')+esc(L.name)+(L.text||L.aufgabe?'<small class="lv-text">'+esc(L.text||L.aufgabe)+'</small>':'')+'</span>'+
      (soloMode&&!L.ohneSterne?'<span class="lv-st" aria-label="'+s+' von '+kpgMax(g,i)+' Sternen">'+kpgSternHtml(s,kpgMax(g,i))+'</span>':'')+   // v16.39: L.ohneSterne (z. B. freies Spiel)
      // v16.42 (Bestellung kristall K2): Bestmarke in der Kachel, wenn das Level einen Rekord-Schlüssel nennt
      (soloMode&&L.rekord&&kampagneRekordLesen(L.rekord,g)?'<span class="lv-st">🏁 '+esc(typeof L.rekordText==='function'?L.rekordText(kampagneRekordLesen(L.rekord,g)):String(kampagneRekordLesen(L.rekord,g)))+'</span>':'');
    b.onclick=()=>{
      if(!frei){toast((typeof soloAllein!=='undefined'&&soloAllein)&&!alleinLevelOffen(G,i)?'Dieses Level braucht einen Gegner. Spiel es mit Bot oder Mitspielern.':'Erst das Level davor schaffen.');return;}
      if(levelZuNeu(L))return;
      $('lvwahl').style.display='none';
      if(typeof duellVorLevel==='function'&&duellVorLevel(g)){aufLv=i;publishCtrl({c:'auf',g});}   // v16.65: Zweierspiel bei 3+ → Aufstellung, Level reist mit
      else publishCtrl({c:'game',g,duell:null,lv:i});
    };
    box.appendChild(b);
  });
  $('lvwahl').style.display='flex';
  if(typeof wahlAuftritt==='function'&&typeof box.querySelectorAll==='function')wahlAuftritt(g,box);   // ende.js: große Karten mit Bild
}
// Overlay: Sterne der Runde und „Nächstes Level“ (Host/Solo, wenn frei)
function kampagneOverlay(){
  const r=kpgRunde,st=$('ov-sterne'),w=$('btn-ov-weiter');
  st.style.display='none';w.style.display='none';
  if(!r||r.g!==gameId||!kampagneHat(gameId))return;
  if(/Rückspiel/.test($('btn-rematch').textContent))Sym.text($('btn-rematch'),'🔁 Noch mal');   // v16.65: Symbol statt Emoji   // v16.37 (Bestellung stern 6, bojen 3): dasselbe Level neu
  const L=kpgLevel(gameId,r.i);                        // v16.42 (Bestellung kristall K1): Level ohne Sterne zeigen keine
  if(!(L&&L.ohneSterne)){const mx=kpgMax(gameId,r.i);st.innerHTML=kpgSternHtml(r.s,mx);st.setAttribute('aria-label',r.s+' von '+mx+' Sternen');st.style.display='block';}
  const n=kpgNaechstes(gameId,r.i);
  if(isHost&&n<GAMES[gameId].level.length&&kampagneFrei(gameId,n)){
    w.textContent=(r.neu?'▶ Neu: ':'▶ Nächstes Level: ')+GAMES[gameId].level[n].name;w.style.display='block';
    // Runde ohne Stern: „Noch mal“ steht oben, das (schon früher freigespielte) nächste Level darunter. Die Kristallwacht bleibt, wie sie ist.
    const re=$('btn-rematch'),ohne=r.s===0&&!(L&&L.ohneSterne)&&gameId!=='koop';
    w.className='btn '+(ohne?'btn-ghost':'btn-a');if(re.parentNode)re.parentNode.insertBefore(ohne?re:w,ohne?w:re);
  }
}
function kampagneWeiter(){
  if(!kpgRunde)return;const g=gameId,n=kpgNaechstes(g,kpgRunde.i);
  if(levelZuNeu(kpgLevel(g,n)))return;
  publishCtrl({c:'game',g,duell:(typeof duell!=='undefined'&&duell)||null,lv:n});   // v16.65: nächstes Level mit demselben Paar
}
