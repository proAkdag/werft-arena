/* ════════════ SPIEL · MALEN & RATEN (3–8 · ruhiger Weg reicht) ══════════════
   v16.14 (Zero 13.12.: „Ja, weiter“, PLAN_ARENA_V16 Teil 3). Jeder malt einmal
   (höchstens 6 Runden). GEHEIMNIS wie bei der Flottenjagd: Nur das Gerät des
   Malers kennt das Wort — es wählt aus 3 Vorschlägen, prüft die Tipps selbst und
   sendet nur, WER es hat (treffer), dazu den Verlauf ohne richtige Tipps (feed),
   die Länge und ab Hälfte der Zeit den ersten Buchstaben. Erst in „zeigen“ wird
   das Wort gesendet. Striche: Punkte auf 400×300 gerundet, ausgedünnt, gedrosselt
   gesendet → das Bild baut sich auch über das Glossar stückweise auf.
   Punkte: 1. Treffer 3, 2. Treffer 2, danach 1; Maler +1 je Treffer (höchstens 3).
   Host leitet (Zeit, Reihenfolge, Punkte); sein eigener Spieler-Teil reist als
   p0 in seinem Zustand mit (sein myG ist der Leiter-Zustand). Kein Bot: Raten
   und Malen brauchen echte Menschen. */
const MAL_W=400,MAL_H=300,MAL_ZEIT=80000,MAL_WAHL=12000,MAL_ZEIGEN=5000,MAL_MAXPKT=2400;
const MAL_FARBEN=['#e8edf6','#ff6b6b','#ffd166','#3ddc97','#5aa7ff','#b493ff','#0b101c'];   // letzte = Radierer
const MAL_WOERTER=('Haus Baum Sonne Katze Hund Auto Fahrrad Blume Fisch Schiff Ball Apfel Banane Brille Stuhl Tisch Uhr Schlüssel '
  +'Regenschirm Schneemann Rakete Mond Stern Herz Pilz Schnecke Vogel Zug Flugzeug Krone Gitarre Kerze Brot Eis Wolke '
  +'Regenbogen Leiter Buch Stift Schere Glocke Tasse Hut Schuh Pizza Burg Zelt Brücke Spinne Biene Schildkröte Drache '
  +'Kaktus Ampel Tannenbaum Geschenk Luftballon Kuchen Maus Elefant Giraffe Igel Schmetterling Insel Vulkan Leuchtturm').split(' ');
function malNorm(t){return String(t||'').trim().toLowerCase().replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss').replace(/[^a-z]/g,'');}
function malAbstand(a,b){                              // Levenshtein (kurze Wörter)
  const d=Array.from({length:a.length+1},(_,i)=>[i]);for(let j=1;j<=b.length;j++)d[0][j]=j;
  for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++)
    d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));
  return d[a.length][b.length];
}
function malPruefe(wort,tipp){                         // → 'ja' | 'nah' | 'nein'
  const w=malNorm(wort),t=malNorm(tipp);
  if(!t)return 'nein';if(t===w)return 'ja';
  return (w.length>=4&&malAbstand(w,t)===1)?'nah':'nein';
}
function malHinweis(wort,anteil){                      // „_ _ _ _“, ab der Hälfte mit erstem Buchstaben
  return [...wort].map((ch,i)=>i===0&&anteil>=0.5?ch.toUpperCase():'_').join(' ');
}
function malPunkte(treffer,maler,ids){
  const p={};ids.forEach(j=>p[j]=0);
  treffer.forEach((j,k)=>{if(j in p&&j!==maler)p[j]+=k===0?3:k===1?2:1;});
  if(maler in p)p[maler]+=Math.min(3,treffer.filter(j=>j!==maler).length);
  return p;
}
function malDuenn(pts,min){                            // Punktliste [x,y,x,y,…] ausdünnen (Abstand ≥ min)
  if(pts.length<=4)return pts.slice();
  const o=[pts[0],pts[1]];
  for(let i=2;i<pts.length;i+=2){const dx=pts[i]-o[o.length-2],dy=pts[i+1]-o[o.length-1];
    if(dx*dx+dy*dy>=min*min||i===pts.length-2)o.push(pts[i],pts[i+1]);}
  return o;
}
const gMalen={
  title:'🎨 Malen & Raten',
  L:null,gen:0,loop:0,eigen:null,_ph:'',_ende:false,_sig:'',farbe:0,dick:6,zug:null,_sende:0,
  leiter(){const g=isHost?this.L:players['0'];return (g&&g.id==='malen'&&g.gen===this.gen)?g:null;},
  teil(j){
    if(j===myJid)return this.eigen;
    const g=j==='0'?(players['0']&&players['0'].p0):players[j];
    return (g&&g.gen===this.gen)?g:null;
  },
  init(){
    this.gen=spielGen();this._ph='';this._ende=false;this._sig='';this.zug=null;
    this.eigen={gen:this.gen,r:0,raten:[]};
    if(isHost){this.L={id:'malen',gen:this.gen,r:0,phase:'start',t:now(),pkt:{},reihe:orderIds().slice(0,6)};this.pub();}
    else this.pub();
    this.malfeld();
    $('mal-info').textContent='Gleich geht es los …';$('mal-wahl').innerHTML='';$('mal-feed').innerHTML='';
    $('mal-hinweis').textContent='';$('mal-werkzeug').style.display='none';$('mal-rate').style.display='none';
    clearInterval(this.loop);this.loop=setInterval(()=>this.takt(),200);
  },
  // GEHEIMNIS: wort und die interne Liste gesehen verlassen das Malergerät nie (erst offen in „zeigen“)
  sendbar(){const {wort,gesehen,...rest}=this.eigen||{};return rest;},
  pub(){if(isHost)publishG({...this.L,p0:this.sendbar()});else publishG({id:'malen',...this.sendbar()});},
  takt(){if(isHost)this.leite();this.folge();this.malerPflicht();},
  // ── Host: Zeit, Reihenfolge, Punkte ──
  leite(){
    const L=this.L;if(!L)return;const t=now();
    if(L.phase==='start'&&t-L.t>1500)return this.naechster();
    const m=this.teil(L.maler);
    if(L.phase==='wahl'&&((m&&m.r===L.r&&m.laenge)||t-L.t>MAL_WAHL+3000)){L.phase='malen';L.t=t;this.pub();return;}
    if(L.phase==='malen'){
      if(!orderIds().includes(L.maler)){L.phase='zeigen';L.t=t;this.pub();return;}
      const rater=orderIds().filter(j=>j!==L.maler),tr=(m&&m.r===L.r&&m.treffer)||[];
      if(t-L.t>MAL_ZEIT||(rater.length&&rater.every(j=>tr.includes(j)))){
        const p=malPunkte(tr,L.maler,orderIds());
        Object.keys(p).forEach(j=>L.pkt[j]=(L.pkt[j]||0)+p[j]);
        L.rp=p;L.phase='zeigen';L.t=t;this.pub();}
      return;
    }
    if(L.phase==='zeigen'&&t-L.t>MAL_ZEIGEN)this.naechster();
  },
  naechster(){
    const L=this.L,ids=orderIds();
    // wer schon gemalt hat, steht in gemalt — Abgänge verschieben so niemanden (keine Position als Zeiger)
    L.gemalt=L.gemalt||[];
    const kandidat=L.reihe.find(j=>ids.includes(j)&&!L.gemalt.includes(j));
    if(!kandidat){L.phase='ende';this.pub();return;}
    L.gemalt.push(kandidat);L.maler=kandidat;L.r++;L.phase='wahl';L.t=now();L.rp=null;this.pub();
  },
  // ── Maler-Gerät: Wort wählen, Tipps prüfen, Hinweis senden ──
  malerPflicht(){
    const L=this.leiter();if(!L||L.maler!==myJid||!this.eigen||this.eigen.r!==L.r||!this.eigen.wort)return;
    const e=this.eigen;let neu=false;
    if(L.phase==='malen'){
      orderIds().forEach(j=>{if(j===myJid)return;const g=this.teil(j);if(!g||g.r!==L.r)return;
        (g.raten||[]).forEach((tp,k)=>{const key=j+'#'+k;if(e.gesehen.includes(key))return;
          e.gesehen.push(key);neu=true;
          const er=malPruefe(e.wort,tp);
          if(er==='ja'){if(!e.treffer.includes(j))e.treffer.push(j);e.feed.push({j,ok:1});}
          else e.feed.push({j,t:String(tp).slice(0,24),nah:er==='nah'?1:0});});});
      const anteil=(now()-L.t)/MAL_ZEIT,h=malHinweis(e.wort,anteil);
      if(h!==e.hinweis){e.hinweis=h;neu=true;}
      if(e.feed.length>30){e.feed=e.feed.slice(-30);}
    }
    if(L.phase==='zeigen'&&!e.offen){e.offen=e.wort;neu=true;}
    // Striche gedrosselt (≤ 2/s), Rückgängig/Leeren eingeschlossen
    if(neu||(this._dirty&&now()-this._sende>500)){this._sende=now();this._dirty=false;this.pub();}
  },
  waehle(w){
    const L=this.leiter();if(!L||L.maler!==myJid||L.phase!=='wahl')return;
    this.eigen={gen:this.gen,r:L.r,wort:w,laenge:w.length,hinweis:malHinweis(w,0),striche:[],treffer:[],feed:[],gesehen:[],offen:null};
    $('mal-wahl').innerHTML='';Klang.tipp();this.pub();
  },
  // ── Malen (Zeiger) ──
  malfeld(){
    const cv=$('mal-cv');if(cv._gebunden)return;cv._gebunden=true;
    const pos=e=>{const b=cv.getBoundingClientRect();return [Math.round((e.clientX-b.left)/b.width*MAL_W),Math.round((e.clientY-b.top)/b.height*MAL_H)];};
    cv.addEventListener('pointerdown',e=>{
      const L=this.leiter();if(!L||L.maler!==myJid||L.phase!=='malen'||!this.eigen.striche)return;
      if(this.punkte()>=MAL_MAXPKT){toast('Das Bild ist voll — „Leeren“ hilft.');return;}
      cv.setPointerCapture(e.pointerId);this.zug={f:this.farbe,d:this.dick,p:pos(e)};
      this.eigen.striche.push(this.zug);this._dirty=true;this.zeichne(this.eigen.striche);e.preventDefault();});
    cv.addEventListener('pointermove',e=>{if(!this.zug)return;const p=pos(e),z=this.zug.p;
      const dx=p[0]-z[z.length-2],dy=p[1]-z[z.length-1];if(dx*dx+dy*dy<9)return;
      z.push(p[0],p[1]);this._dirty=true;this.zeichne(this.eigen.striche);});
    const ende=()=>{if(!this.zug)return;this.zug.p=malDuenn(this.zug.p,4);this.zug=null;this._dirty=true;this._sende=0;this.malerPflicht();this.pub();};
    cv.addEventListener('pointerup',ende);cv.addEventListener('pointercancel',ende);
  },
  punkte(){return (this.eigen.striche||[]).reduce((s,z)=>s+z.p.length/2,0);},
  zeichne(striche){
    const cv=$('mal-cv'),x=cv.getContext('2d');
    x.fillStyle='#0b101c';x.fillRect(0,0,MAL_W,MAL_H);
    x.lineCap='round';x.lineJoin='round';
    (striche||[]).forEach(z=>{x.strokeStyle=MAL_FARBEN[z.f]||'#fff';x.lineWidth=z.d;x.beginPath();
      x.moveTo(z.p[0],z.p[1]);if(z.p.length===2)x.lineTo(z.p[0]+.1,z.p[1]);
      for(let i=2;i<z.p.length;i+=2)x.lineTo(z.p[i],z.p[i+1]);x.stroke();});
  },
  // ── alle ──
  folge(){
    const L=this.leiter();if(!L)return;
    const key=L.r+'/'+L.phase;
    if(key!==this._ph){this._ph=key;this.phaseNeu(L);}
    const m=this.teil(L.maler),ich=L.maler===myJid;
    if(L.phase==='malen'||L.phase==='zeigen'){
      if(!ich&&m&&m.r===L.r){const sig=JSON.stringify(m.striche||[]).length+'/'+(m.striche||[]).length;
        if(sig!==this._sig){this._sig=sig;this.zeichne(m.striche);}}
      this.feedZeichnen(L,m);
      if(L.phase==='malen'){
        const rest=Math.max(0,Math.ceil((L.t+MAL_ZEIT-now())/1000));
        $('mal-hinweis').textContent=ich?(this.eigen.wort||''):((m&&m.r===L.r&&m.hinweis)||'');
        const habs=m&&m.treffer&&m.treffer.includes(myJid);
        $('mal-info').innerHTML=ich?'Male <b>'+esc(this.eigen.wort||'')+'</b> — ohne Buchstaben! Noch '+rest+' s.'
          :(habs?'✓ Du hast es! Noch '+rest+' s.':esc(nameOf(L.maler))+' malt. Was ist das? Noch '+rest+' s.');
        $('mal-rate').style.display=(!ich&&!habs)?'flex':'none';
      }
    }
  },
  phaseNeu(L){
    const ich=L.maler===myJid;
    $('mal-kopf').textContent=L.r?('Runde '+L.r+' von '+L.reihe.length):'';
    if(L.phase==='wahl'){
      this.zeichne([]);this._sig='';$('mal-feed').innerHTML='';$('mal-hinweis').textContent='';
      this.eigen={gen:this.gen,r:L.r,raten:[]};this.pub();
      $('mal-werkzeug').style.display='none';$('mal-rate').style.display='none';
      if(ich){
        const w=MAL_WOERTER.slice().sort(()=>Math.random()-.5).slice(0,3);
        $('mal-info').textContent='Du malst! Such dir ein Wort aus:';
        $('mal-wahl').innerHTML=w.map(x=>'<button class="btn btn-ghost" data-w="'+esc(x)+'">'+esc(x)+'</button>').join('');
        $('mal-wahl').querySelectorAll('button').forEach(b=>b.onclick=()=>this.waehle(b.dataset.w));
        this._wahlAuto=setTimeout(()=>{const L2=this.leiter();if(L2&&L2.r===L.r&&!this.eigen.wort)this.waehle(w[0]);},MAL_WAHL);
        Klang.countdown(true);
      }else{$('mal-wahl').innerHTML='';$('mal-info').textContent=nameOf(L.maler)+' sucht sich ein Wort aus …';}
    }
    if(L.phase==='malen'){
      $('mal-wahl').innerHTML='';
      $('mal-werkzeug').style.display=ich?'flex':'none';
      $('mal-cv').classList.toggle('malbar',ich);
      if(!ich){$('mal-in').value='';}
    }
    if(L.phase==='zeigen'){
      $('mal-werkzeug').style.display='none';$('mal-rate').style.display='none';$('mal-cv').classList.remove('malbar');
      const m=this.teil(L.maler),wort=ich?this.eigen.wort:(m&&m.offen);
      $('mal-hinweis').textContent=wort||'…';
      setTimeout(()=>{const m2=this.teil(L.maler);if(!ich&&m2&&m2.offen)$('mal-hinweis').textContent=m2.offen;},1500);
      const rp=L.rp||{};
      $('mal-info').innerHTML='Es war: <b id="mal-wort">'+esc(wort||'…')+'</b> · '+orderIds().filter(j=>rp[j]).map(j=>(j===myJid?'Du':esc(nameOf(j)))+' +'+rp[j]).join(' · ');
      if(rp[myJid])Klang.punkt();else Klang.tipp();
    }
    if(L.phase==='ende'&&!this._ende){
      this._ende=true;clearInterval(this.loop);this.loop=0;
      const st=orderIds().map(j=>({j,p:L.pkt[j]||0})).sort((a,b)=>b.p-a.p);
      setTimeout(()=>{if(game!==gMalen)return;
        showOverlay(st[0]&&st[0].j===myJid?'🏆 Du hast die meisten Punkte!':'✨ '+nameOf(st[0]?st[0].j:'')+' hat die meisten Punkte!',
          st.map(x=>(x.j===myJid?'Du':nameOf(x.j))+': '+x.p).join(' · '));},700);
    }
  },
  feedZeichnen(L,m){
    const f=(m&&m.r===L.r&&m.feed)||[],sig=f.length+':'+(f.length?JSON.stringify(f[f.length-1]):'');
    if(sig===this._fsig)return;
    if(this._fsig&&f.length&&f[f.length-1].ok)Klang.richtig();
    this._fsig=sig;
    $('mal-feed').innerHTML=f.slice(-6).map(x=>'<div class="malz'+(x.ok?' ok':'')+'"><span class="cd" style="background:'+colorOf(x.j)+'"></span>'
      +(x.ok?esc(x.j===myJid?'Du hast':nameOf(x.j)+' hat')+' es! ✓':esc(x.j===myJid?'Du':nameOf(x.j))+': '+esc(x.t)+(x.nah?' <i>(ganz nah!)</i>':''))+'</div>').join('');
  },
  raten(){
    const L=this.leiter();if(!L||L.phase!=='malen'||L.maler===myJid)return;
    const v=$('mal-in').value.trim();if(!v)return;
    if(this.eigen.r!==L.r)this.eigen={gen:this.gen,r:L.r,raten:[]};
    if(this.eigen.raten.length>=40)return;
    this.eigen.raten=[...this.eigen.raten,v.slice(0,24)];$('mal-in').value='';this.pub();
  },
  werkzeug(e){
    const b=e.target.closest('button');if(!b)return;
    if(b.dataset.f!==undefined){this.farbe=+b.dataset.f;if(this.farbe===MAL_FARBEN.length-1)this.dick=22;}   // Radierer = Hintergrundfarbe, breit
    if(b.dataset.d)this.dick=+b.dataset.d;
    if(b.dataset.a==='zurueck'&&this.eigen.striche){this.eigen.striche.pop();this._dirty=true;this._sende=0;}
    if(b.dataset.a==='leeren'&&this.eigen.striche){this.eigen.striche=[];this._dirty=true;this._sende=0;}
    $('mal-werkzeug').querySelectorAll('[data-f]').forEach(x=>x.classList.toggle('an',+x.dataset.f===this.farbe));
    $('mal-werkzeug').querySelectorAll('[data-d]').forEach(x=>x.classList.toggle('an',+x.dataset.d===this.dick));
    if(this.eigen.striche){this.zeichne(this.eigen.striche);this.malerPflicht();}
  },
  onSnap(){},
  onLeave(){},
  destroy(){clearInterval(this.loop);this.loop=0;clearTimeout(this._wahlAuto);}
};
$('mal-werkzeug').addEventListener('click',e=>gMalen.werkzeug(e));
$('mal-ok').onclick=()=>gMalen.raten();
$('mal-in').addEventListener('keydown',e=>{if(e.key==='Enter')gMalen.raten();});

registerGame('malen',gMalen);
