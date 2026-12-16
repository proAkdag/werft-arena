/* ════════════ SPIEL · SCHÄTZDUELL (2–8 · ruhiger Weg reicht) ══════════════
   v16.8 (Zero 12.12.: „na dann die neuen spiele“, PLAN_ARENA_V16 Teil 3).
   5 Runden, abwechselnd:
   · PUNKTE — ein Punktbild (aus gemeinsamem Seed, auf allen Geräten gleich)
     blitzt 2,5 s auf, dann tippt jeder seine Schätzung.
   · ZEIT — „Tippe STOPP nach genau N Sekunden“: jedes Gerät misst selbst
     (fair, unabhängig von der Verbindung).
   Wer am nächsten dran ist: 3 Punkte, dann 2, dann 1. Kein Faktenquiz.
   Host ist Spielleiter: sein Zustand (players['0']) trägt Runde, Seed, Phase,
   Ergebnisse; alle anderen senden nur ihren Tipp. */
const SCH_RUNDEN=5,SCH_ZEIGEN=2500,SCH_FRIST=25000,SCH_AUF=4200;
function schRng(seed){let s=seed>>>0||1;return ()=>{s^=s<<13;s>>>=0;s^=s>>17;s^=s<<5;s>>>=0;return s/4294967296;};}
const gSchaetz={
  title:'🎯 Schätzduell',
  L:null,gen:0,r:0,tippR:0,meinTipp:null,zeit0:0,loop:0,phaseT:0,_auf:0,
  leiter(){return isHost?myG&&myG.id==='schaetz'?myG:null:(players['0']&&players['0'].id==='schaetz'?players['0']:null);},
  init(){
    this.r=0;this.tippR=0;this.meinTipp=null;this._auf=0;
    if(isHost){this.gen++;this.L={id:'schaetz',gen:this.gen,r:0,phase:'start',pkt:{},t:now()};publishG(this.L);}
    else publishG({id:'schaetz',gen:0,r:0,tipp:null});
    this.zeigeWarten('Gleich geht es los …');
    clearInterval(this.loop);this.loop=setInterval(()=>this.takt(),250);
  },
  // ── Host: Spielleitung ──
  takt(){
    if(isHost)this.leite();
    this.folge();
  },
  leite(){
    const L=this.L;if(!L)return;const t=now();
    if(L.phase==='start'&&t-L.t>1500)this.neueRunde();
    else if(L.phase==='tippen'){
      const alle=roster.every(([j])=>this.tippVon(j)!=null);
      // v16.26 (Liste A2): Die Frist lief ab Rundenbeginn; wer spät „Start“ drückte, verlor den Tipp stumm.
      // Läuft die eigene Stoppuhr noch, wartet der Spielleiter (höchstens das Dreifache der Zielzeit).
      const laeuft=L.typ==='zeit'&&$('sch2-stopp').dataset.lauf==='1'&&this.tippVon(myJid)==null&&performance.now()-this.zeit0<L.ziel*3000;
      if(alle||(!laeuft&&t-L.t>SCH_FRIST+(L.typ==='zeit'?L.ziel*2000+4000:SCH_ZEIGEN)))this.aufloesen();
    }
    else if(L.phase==='auf'&&t-L.t>SCH_AUF){
      // v16.63 (Liste S11, Codex P2): Teilen sich mehrere die Spitze, gibt es EINE Stechrunde für alle.
      // Bleibt es danach gleich, ist es ein ehrlicher Gleichstand (S1).
      if(L.r>=SCH_RUNDEN&&!L.stechen&&this.spitzeGeteilt(L)){L.stechen=1;this.neueRunde();}
      else if(L.r>=SCH_RUNDEN){L.phase='ende';L.t=t;publishG({...L});}
      else this.neueRunde();
    }
  },
  spitzeGeteilt(L){const p=roster.map(([j])=>L.pkt[j]||0),m=Math.max(...p);return p.filter(x=>x===m).length>1;},
  neueRunde(){
    const L=this.L;L.r++;L.typ=L.r%2===1?'punkte':'zeit';
    L.seed=Math.floor(Math.random()*1e9);
    const rnd=schRng(L.seed);
    L.ziel=L.typ==='punkte'?12+Math.floor(rnd()*49):5+Math.floor(rnd()*8);   // 12–60 Punkte · 5–12 s
    L.phase='tippen';L.t=now();L.erg=null;
    publishG({...L});
  },
  tippVon(j){
    if(j===myJid)return this.tippR===this.L.r?this.meinTipp:null;
    const g=players[j];return (g&&g.id==='schaetz'&&g.gen===this.L.gen&&g.r===this.L.r)?g.tipp:null;
  },
  aufloesen(){
    const L=this.L;
    const liste=roster.map(([j])=>({j,tipp:this.tippVon(j)})).filter(x=>x.tipp!=null)
      .map(x=>({...x,ab:Math.abs(x.tipp-L.ziel)})).sort((a,b)=>a.ab-b.ab);
    const gabe=[3,2,1];let platz=0;
    liste.forEach((x,i)=>{if(i>0&&x.ab>liste[i-1].ab)platz=i;x.p=gabe[platz]||0;L.pkt[x.j]=(L.pkt[x.j]||0)+x.p;});
    L.erg=liste;L.phase='auf';L.t=now();
    publishG({...L});
  },
  // ── alle: dem Leiter folgen ──
  folge(){
    const L=this.leiter();if(!L||!L.r&&L.phase!=='ende')return;
    if(!isHost&&L.gen!==this.gen){this.gen=L.gen;this.r=0;}
    if(L.phase==='tippen'&&this.r!==L.r){this.r=L.r;this.startRunde(L);}
    if(L.phase==='auf'&&this._auf!==L.r){this._auf=L.r;this.zeigeErgebnis(L);}
    if(L.phase==='ende'&&this._auf!=='ende'){this._auf='ende';this.ende(L);}
  },
  startRunde(L){
    this.meinTipp=null;
    $('sch2-runde').textContent=L.r>SCH_RUNDEN?'Stechen! Gleichstand an der Spitze, eine Runde mehr':'Runde '+L.r+' von '+SCH_RUNDEN;
    $('sch2-erg').innerHTML='';
    const cv=$('sch2-cv'),ein=$('sch2-ein'),stopp=$('sch2-stopp');
    ein.style.display='none';stopp.style.display='none';cv.style.display='none';
    if(L.typ==='punkte'){
      $('sch2-frage').textContent='Wie viele Punkte? Schau genau hin …';
      cv.style.display='block';this.punkte(L);Klang.tipp();
      setTimeout(()=>{if(game!==gSchaetz||this.r!==L.r)return;
        const x=cv.getContext('2d');x.clearRect(0,0,cv.width,cv.height);cv.style.display='none';
        $('sch2-frage').textContent='Wie viele Punkte waren es?';
        ein.style.display='flex';$('sch2-input').value='';},SCH_ZEIGEN);
    }else{
      $('sch2-frage').innerHTML='Tippe <b>STOPP</b>, wenn du glaubst, dass <b>'+L.ziel+' Sekunden</b> vergangen sind.';
      stopp.style.display='block';stopp.disabled=false;stopp.textContent='▶ Start';stopp.dataset.lauf='';
    }
  },
  punkte(L){
    const cv=$('sch2-cv'),x=cv.getContext('2d'),W=cv.width,H=cv.height,rnd=schRng(L.seed+7);
    x.clearRect(0,0,W,H);x.fillStyle='#0b101c';x.fillRect(0,0,W,H);
    const farben=['#5aa7ff','#ff8a5f','#3ddc97','#ffd166','#b493ff'];
    for(let i=0;i<L.ziel;i++){
      const px=14+rnd()*(W-28),py=14+rnd()*(H-28),r=4+rnd()*5;
      x.fillStyle=farben[Math.floor(rnd()*farben.length)];x.beginPath();x.arc(px,py,r,0,7);x.fill();
    }
  },
  stoppTipp(){
    const b=$('sch2-stopp'),L=this.leiter();if(!L||L.phase!=='tippen')return;
    if(!b.dataset.lauf){b.dataset.lauf='1';this.zeit0=performance.now();b.textContent='⏹ STOPP';Klang.tipp();
      $('sch2-frage').innerHTML='Die Zeit läuft … zähl im Kopf bis <b>'+L.ziel+'</b>!';return;}
    const s=Math.round((performance.now()-this.zeit0)/100)/10;
    b.disabled=true;b.style.display='none';this.abgeben(s);
  },
  abgeben(v){
    const L=this.leiter();if(!L||L.phase!=='tippen'||this.meinTipp!=null)return;
    this.meinTipp=v;this.tippR=L.r;Klang.richtig();
    $('sch2-ein').style.display='none';
    $('sch2-frage').textContent='Abgegeben! Warte auf die anderen …';
    if(!isHost)publishG({id:'schaetz',gen:L.gen,r:L.r,tipp:v});
  },
  // fein C5 (Betatest 2B): Abstand zum richtigen Wert neben dem Tipp, damit die Punktevergabe sichtbar wird
  abweichung(ab,einheit){
    if(ab==null||isNaN(ab))return '';
    const a=Math.round(ab*10)/10;
    return '<span style="font-size:13px;font-weight:600;color:var(--muted)">'+(a===0?'genau!':String(a).replace('.',',')+einheit+' daneben')+'</span>';
  },
  zeigeErgebnis(L){
    $('sch2-ein').style.display='none';$('sch2-stopp').style.display='none';
    const einheit=L.typ==='zeit'?' s':'';
    $('sch2-frage').innerHTML='Richtig: <b>'+L.ziel+einheit+'</b>';
    $('sch2-erg').innerHTML=(L.erg||[]).map((x,i)=>'<div class="schz'+(i===0?' erst':'')+'"><span class="cd" style="background:'+colorOf(x.j)+'"></span>'
      +(x.j===myJid?'Du':esc(nameOf(x.j)))+'<span>'+String(x.tipp).replace('.',',')+einheit+'</span>'+this.abweichung(x.ab,einheit)+'<b>+'+x.p+'</b></div>').join('')
      +roster.filter(([j])=>!(L.erg||[]).some(x=>x.j===j)).map(([j])=>'<div class="schz"><span class="cd" style="background:'+colorOf(j)+'"></span>'
        +(j===myJid?'Du':esc(nameOf(j)))+'<span>kein Tipp</span><b>+0</b></div>').join('')
      +this.stand(L);
    if(L.erg&&L.erg[0]&&L.erg[0].j===myJid)Klang.punkt();else Klang.tipp();
    if(L.erg&&L.erg[0])BotFig.punkt(L.erg[0].j);
  },
  stand(L){
    return '<div class="schstand">'+roster.map(([j])=>({j,p:L.pkt[j]||0})).sort((a,b)=>b.p-a.p)
      .map(x=>'<span><span class="cd" style="background:'+colorOf(x.j)+'"></span>'+(x.j===myJid?'Du':esc(nameOf(x.j)))+' '+x.p+'</span>').join(', ')+'</div>';
  },
  ende(L){
    const st=roster.map(([j])=>({j,p:L.pkt[j]||0})).sort((a,b)=>b.p-a.p);
    setTimeout(()=>{if(game!==gSchaetz)return;   // v16.60 (S1): geteilte Spitze = Gleichstand, nie Sieger nach Reihenfolge
      ergebnisRang(st,'Du schätzt am besten!',n=>n+' schätzt am besten!',
        st.map(x=>(x.j===myJid?'Du':nameOf(x.j))+': '+x.p).join(', '),L.gen);},400);
  },
  zeigeWarten(t){$('sch2-frage').textContent=t;$('sch2-runde').textContent='';$('sch2-erg').innerHTML='';
    $('sch2-ein').style.display='none';$('sch2-stopp').style.display='none';$('sch2-cv').style.display='none';},
  onSnap(){},
  onLeave(){},
  destroy(){clearInterval(this.loop);this.loop=0;}
};
$('sch2-stopp').onclick=()=>gSchaetz.stoppTipp();
bindNumpad('sch2-pad','sch2-input',()=>{const v=parseInt($('sch2-input').value,10);if(!isNaN(v))gSchaetz.abgeben(v);});

registerGame('schaetz',gSchaetz);
