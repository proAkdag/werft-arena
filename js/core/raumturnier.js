/* ════════════ RAUM-TURNIER (v16.9 · Zero 12.12.) ════════════════════════════
   „wenn sich mehr als 2 melden … es wird direkt ein turnier draus“.
   Anders als das Glossar-Turnier v12–v14 (raumübergreifend, von Zero in v15.0
   wegen Instabilität entfernt) läuft dieses IN EINEM RAUM: alle sind schon
   verbunden, der Host führt den Baum und schickt ihn per ctrl an alle.
   K.-o. mit Freilosen (zufällige Setzung), je Duell eine Partie; Unentschieden →
   nochmal. Zwischen den Duellen: Baum für alle, nächstes Duell startet nach 5 s.
   Ende: Ehrung für den Sieger UND alle Teilnehmer — niemand wird vorgeführt. */
let rtBaum=null,rtTimer=null,rtWarte=null;
function rtNeu(spiel,teil){
  const t=teil.slice();for(let i=t.length-1;i>0;i--){const k=Math.floor(Math.random()*(i+1));[t[i],t[k]]=[t[k],t[i]];}
  let S=2;while(S<t.length)S*=2;
  while(t.length<S)t.push(null);                      // Freilose landen bei den ersten Setzplätzen
  const r0=[];for(let i=0;i<S/2;i++)r0.push({a:t[i],b:t[S-1-i],s:null});
  const b={spiel,teil:teil.slice(),runden:[r0],akt:null,sieger:null,v:1};
  rtWeiter(b);return b;
}
// Freilose auflösen, nächste Runde bauen, nächstes offenes Duell bestimmen
function rtWeiter(b){
  for(;;){
    const R=b.runden[b.runden.length-1];
    R.forEach(m=>{if(!m.s&&m.a&&!m.b)m.s=m.a;else if(!m.s&&!m.a&&m.b)m.s=m.b;});
    const offen=R.findIndex(m=>!m.s&&m.a&&m.b);
    if(offen>=0){b.akt={r:b.runden.length-1,i:offen};return b;}
    const sieger=R.map(m=>m.s).filter(Boolean);
    if(sieger.length<=1){b.sieger=sieger[0]||null;b.akt=null;return b;}
    const N=[];for(let i=0;i<sieger.length;i+=2)N.push({a:sieger[i],b:sieger[i+1]||null,s:null});
    b.runden.push(N);
  }
}
function rtAktiv(){return !!(rtBaum&&!rtBaum.sieger);}
function rtStart(){                                     // Host, aus der Aufstellung
  const w=aufWillige();if(w.length<3)return;
  const g=aufSpiel;aufEnde();
  rtBaum=rtNeu(g,w);publishCtrl({c:'tbaum',baum:rtBaum});
}
function rtZeigen(b){                                   // alle: Baum anzeigen (Spiel endet dafür)
  rtBaum=b;
  if(game&&game.destroy)game.destroy();game=null;gameId='';duell=null;
  $('overlay').classList.remove('active');
  const name=j=>j?(j===myJid?'Du':esc(nameOf(j))):'<i>frei</i>';
  const farb=j=>j?'<span class="cd" style="background:'+colorOf(j)+'"></span>':'';
  $('rt-titel').textContent='🏆 Turnier · '+((GAMES[b.spiel]||{}).title||'');
  $('rt-baum').innerHTML=b.runden.map((R,ri)=>'<div class="rtrunde"><div class="rtkopf">'
      +(R.length===1?'Finale':R.length===2?'Halbfinale':'Runde '+(ri+1))+'</div>'
      +R.map((m,mi)=>{const akt=b.akt&&b.akt.r===ri&&b.akt.i===mi;
        return '<div class="rtduell'+(akt?' akt':'')+'">'
          +'<div class="'+(m.s&&m.s===m.a?'sieg':m.s?'raus':'')+'">'+farb(m.a)+name(m.a)+'</div>'
          +'<div class="'+(m.s&&m.s===m.b?'sieg':m.s?'raus':'')+'">'+farb(m.b)+name(m.b)+'</div></div>';}).join('')
      +'</div>').join('');
  clearTimeout(rtTimer);clearInterval(rtWarte);
  if(b.sieger){
    // v16.35 (Liste E5): Siegerehrung mit dem animierten Pokal, Sieger in seiner Farbe, Zweiter aus dem Finale
    const fin=b.runden[b.runden.length-1][0],zweiter=fin?(fin.a===b.sieger?fin.b:fin.a):null;
    const pk=Bild.img('ui_pokal_bogen')&&Bild.src('ui_pokal_bogen');
    $('rt-naechst').innerHTML=(pk?'<div class="ovfigur pokal rtpokal" style="background-image:url('+pk+')"></div>':'')
      +'<div class="rtsieger">'+(pk?'':'🏆 ')+'<span style="color:'+colorOf(b.sieger)+'">'+name(b.sieger)+'</span>'+(b.sieger===myJid?' gewinnst':' gewinnt')+' das Turnier!</div>'
      +(zweiter?'<div class="rtzweiter">🥈 Zweiter Platz: '+farb(zweiter)+name(zweiter)+'</div>':'')
      +'<div class="hint">Danke fürs Mitspielen: '+b.teil.map(j=>name(j)).join(' · ')+'</div>';
    $('rt-jetzt').style.display='none';
    $('rt-abbr').style.display=isHost?'':'none';$('rt-abbr').textContent='Zurück zum Menü';
    Klang.sieg();Scorm.abschluss();
  }else{
    const m=b.runden[b.akt.r][b.akt.i];
    let n=5;
    const text=()=>'Nächstes Duell: '+farb(m.a)+'<b>'+name(m.a)+'</b> gegen '+farb(m.b)+'<b>'+name(m.b)+'</b>'
      +'<div class="hint">'+([m.a,m.b].includes(myJid)?'Du bist dran!':'Du schaust zu.')+' Start in '+n+' s</div>';
    $('rt-naechst').innerHTML=text();
    rtWarte=setInterval(()=>{n=Math.max(0,n-1);$('rt-naechst').innerHTML=text();},1000);
    $('rt-jetzt').style.display=isHost?'':'none';
    $('rt-abbr').style.display=isHost?'':'none';$('rt-abbr').textContent='Turnier beenden';
    if(isHost)rtTimer=setTimeout(rtDuellLos,5000);
    if([m.a,m.b].includes(myJid))Klang.countdown(true);else Klang.tipp();
  }
  show('rt');
}
function rtDuellLos(){
  if(!isHost||!rtAktiv())return;
  clearTimeout(rtTimer);clearInterval(rtWarte);
  const m=rtBaum.runden[rtBaum.akt.r][rtBaum.akt.i];
  publishCtrl({c:'game',g:rtBaum.spiel,duell:[m.a,m.b]});
}
function rtErgebnis(sieger){                           // aus duellEnde() der Zweierspiele (nur Host wertet)
  if(!isHost||!rtAktiv()||gameId!==rtBaum.spiel)return;
  const m=rtBaum.runden[rtBaum.akt.r][rtBaum.akt.i];
  const paar=duellIds();if(!(paar.includes(m.a)&&paar.includes(m.b)))return;
  if(m.s)return;                                        // schon gewertet
  if(!sieger){toast('Unentschieden — das Duell wird wiederholt.');setTimeout(()=>{if(rtAktiv())rtDuellLos();},3200);return;}
  m.s=sieger;rtWeiter(rtBaum);rtBaum.v++;
  setTimeout(()=>{if(rtBaum)publishCtrl({c:'tbaum',baum:rtBaum});},3200);
}
function rtAbgang(jid){                                 // Teilnehmer weg → Gegner kommt weiter
  if(!isHost||!rtAktiv())return;
  let geaendert=false;
  rtBaum.runden.forEach(R=>R.forEach(m=>{if(m.s)return;
    if(m.a===jid){m.a=null;geaendert=true;}if(m.b===jid){m.b=null;geaendert=true;}}));
  if(!geaendert)return;
  rtWeiter(rtBaum);rtBaum.v++;
  setTimeout(()=>{if(rtBaum)publishCtrl({c:'tbaum',baum:rtBaum});},1200);
}
function rtMenu(){rtBaum=null;clearTimeout(rtTimer);clearInterval(rtWarte);}
$('auf-turnier').onclick=rtStart;
$('rt-jetzt').onclick=rtDuellLos;
$('rt-abbr').onclick=()=>{if(!isHost)return;rtBaum=null;publishCtrl({c:'menu'});};
