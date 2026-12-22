/* ════════════ SPIEL · SCHÄTZDUELL (2–8 · ruhiger Weg reicht) ══════════════
   v16.8 (Zero 12.12.: „na dann die neuen spiele“, PLAN_ARENA_V16 Teil 3).
   5 Runden, abwechselnd Punkte und Zeit, je Partie in anderer Spielart (SCH_ARTEN). Die letzte Runde zählt doppelt.
   · PUNKTE — ein Bild (aus gemeinsamem Seed, auf allen Geräten gleich) blitzt 2,5 s auf, dann tippt jeder seine Schätzung:
     ruhig · stern (nur die Sterne zählen) · treib (die Punkte treiben).
   · ZEIT — jedes Gerät misst selbst (fair, unabhängig von der Verbindung): zahl (N Sekunden) · wolke (Rakete fliegt hinter eine Wolke).
   Wer am nächsten dran ist: 3 Punkte, dann 2, dann 1. Kein Faktenquiz.
   Host ist Spielleiter: sein Zustand (players['0']) trägt Runde, Seed, Phase, Ergebnisse; alle anderen senden nur ihren Tipp.
   Verträglich mit v16.98: L.typ und L.ziel gelten wie immer, die Spielart (L.art) ändert nur das Bild. Ein altes Gerät zeigt
   dieselbe Anzahl als ruhige Punkte und dieselbe Zeit als Zahl. */
const SCH_RUNDEN=5,SCH_VOR=1400,SCH_BLICK=2500,SCH_ZEIGEN=SCH_VOR+SCH_BLICK;   // Ansage, dann Bild; SCH_ZEIGEN liest auch der Bot (solo.js)
const SCH_FRIST=20000,SCH_FRIST_ZEIT=15000,SCH_AUF_MIN=2200,SCH_AUF_HALB=4200,SCH_AUF=8000;   // Auflösung: alle „Weiter“ → frühestens MIN, die Hälfte → HALB, sonst AUF
const SCH_ARTEN={punkte:['ruhig','stern','treib'],zeit:['zahl','wolke']};
function schRng(seed){let s=seed>>>0||1;return ()=>{s^=s<<13;s>>>=0;s^=s>>17;s^=s<<5;s>>>=0;return s/4294967296;};}
const gSchaetz={
  buehne:'form',title:'🎯 Schätzduell',
  L:null,gen:0,r:0,lauf:0,endGen:null,weiterR:0,rundeT:0,bild:0,tippR:0,meinTipp:null,zeit0:0,loop:0,phaseT:0,_auf:0,
  leiter(){return isHost?myG&&myG.id==='schaetz'?myG:null:(players['0']&&players['0'].id==='schaetz'?players['0']:null);},
  init(){
    this.r=0;this.tippR=0;this.meinTipp=null;this._auf=0;this.lauf++;this.weiterR=0;cancelAnimationFrame(this.bild);
    if(isHost){this.gen++;this.L={id:'schaetz',gen:this.gen,r:0,phase:'start',pkt:{},t:now(),plan:this.planen()};publishG(this.L);}
    else publishG({id:'schaetz',gen:0,r:0,tipp:null,k:1});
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
      // Läuft irgendwo noch eine Stoppuhr, wartet der Spielleiter, höchstens das Dreifache der Zielzeit (v16.26 nur die eigene).
      const laeuft=L.typ==='zeit'&&roster.some(([j])=>this.tippVon(j)==null&&this.uhrBei(j))&&t-L.t<SCH_FRIST_ZEIT+L.ziel*3000;
      if(alle||(!laeuft&&t-L.t>this.frist(L)))this.aufloesen();
    }
    else if(L.phase==='auf'&&this.weiterGeht(L,t-L.t)){
      // v16.63 (Liste S11, Codex P2): Teilen sich mehrere die Spitze, gibt es EINE Stechrunde für alle.
      // Bleibt es danach gleich, ist es ein ehrlicher Gleichstand (S1).
      if(L.r>=SCH_RUNDEN&&!L.stechen&&this.spitzeGeteilt(L)){L.stechen=1;this.neueRunde();}
      else if(L.r>=SCH_RUNDEN){L.phase='ende';L.t=t;publishG({...L});}
      else this.neueRunde();
    }
  },
  frist:L=>L.typ==='zeit'?SCH_FRIST_ZEIT+L.ziel*2000:SCH_ZEIGEN+SCH_FRIST,
  uhrBei(j){if(j===myJid)return $('sch2-stopp').dataset.lauf==='1';const g=players[j];return !!(g&&g.id==='schaetz'&&g.gen===this.L.gen&&g.uhr===this.L.r);},
  // Geräte vor v16.99 haben keinen Knopf „Weiter“: Sie zählen nach der alten Dauer als fertig
  altesGeraet:j=>j!==myJid&&j!=='bot'&&!(players[j]&&players[j].k),
  weiterGeht(L,ms){
    if(ms>SCH_AUF)return true;if(ms<=SCH_AUF_MIN)return false;
    const l=roster.map(([j])=>j).filter(j=>j!=='bot'),da=l.filter(j=>this.weiterBei(j)||ms>SCH_AUF_HALB&&this.altesGeraet(j)).length;
    return da===l.length||ms>SCH_AUF_HALB&&da*2>=l.length;
  },
  weiterBei(j){if(j===myJid)return this.weiterR===this.L.r;if(j==='bot')return true;const g=players[j];return !!(g&&g.id==='schaetz'&&g.gen===this.L.gen&&g.w===this.L.r);},
  // Spielarten der Partie: Runde 1 ruhig, danach jede Art höchstens einmal, in ausgeloster Reihenfolge
  planen(){const z=a=>Math.random()<0.5?a:[a[1],a[0]],[p2,p3]=z(SCH_ARTEN.punkte.slice(1)),[z1,z2]=z(SCH_ARTEN.zeit);return ['ruhig',z1,p2,z2,p3];},
  spitzeGeteilt(L){const p=roster.map(([j])=>L.pkt[j]||0),m=Math.max(...p);return p.filter(x=>x===m).length>1;},
  neueRunde(){
    const L=this.L;L.r++;L.typ=L.r%2===1?'punkte':'zeit';
    L.art=roster.some(([j])=>this.altesGeraet(j))?SCH_ARTEN[L.typ][0]:(L.plan||[])[L.r-1]||SCH_ARTEN[L.typ][0];   // mit einem Gerät vor v16.99 im Raum sehen alle dieselbe Aufgabe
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
  // Die letzte Runde zählt doppelt: Zu zweit stand der Sieger sonst oft schon vorher fest
  mal:L=>L.r===SCH_RUNDEN?2:1,
  aufloesen(){
    const L=this.L;
    const liste=roster.map(([j])=>({j,tipp:this.tippVon(j)})).filter(x=>x.tipp!=null)
      .map(x=>({...x,ab:Math.abs(x.tipp-L.ziel)})).sort((a,b)=>a.ab-b.ab);
    const gabe=[3,2,1].map(p=>p*this.mal(L));let platz=0;
    liste.forEach((x,i)=>{if(i>0&&x.ab>liste[i-1].ab)platz=i;x.p=gabe[platz]||0;L.pkt[x.j]=(L.pkt[x.j]||0)+x.p;});
    L.erg=liste;L.phase='auf';L.t=now();
    publishG({...L});
  },
  // ── alle: dem Leiter folgen ──
  folge(){
    const L=this.leiter();if(!L||!L.r&&L.phase!=='ende')return;
    // Rückspiel: Der Befehl kommt oft vor dem neuen Zustand. Das Ende der vorigen Partie wird kein zweites Mal gezeigt.
    if(L.phase==='ende'&&L.gen===this.endGen)return;
    if(!isHost&&L.gen!==this.gen){this.gen=L.gen;this.r=0;this._auf=0;}
    if(L.phase==='tippen'&&this.r!==L.r){this.r=L.r;this.endGen=null;this.startRunde(L);}
    if(L.phase==='tippen')this.warten(L);
    if(L.phase==='auf'&&this._auf!==L.r){this._auf=L.r;this.r=L.r;this.zeigeErgebnis(L);}
    if(L.phase==='auf')this.weiterStand(L);
    if(L.phase==='ende'&&this._auf!=='ende'){this._auf='ende';this.endGen=L.gen;this.ende(L);}
  },
  startRunde(L){
    this.meinTipp=null;this.rundeT=performance.now();const lauf=++this.lauf,da=()=>game===gSchaetz&&this.lauf===lauf;
    const finale=L.r===SCH_RUNDEN&&L.stechen==null&&L.plan;
    $('sch2-runde').textContent=L.r>SCH_RUNDEN?'Stechen! Gleichstand an der Spitze, eine Runde mehr':finale?'Finale! Diese Runde zählt doppelt':'Runde '+L.r+' von '+SCH_RUNDEN;
    this.leeren();
    const cv=$('sch2-cv'),ein=$('sch2-ein'),stopp=$('sch2-stopp');
    if(L.typ==='punkte'){
      const was=L.art==='stern'?'Sterne':'Punkte';
      $('sch2-frage').innerHTML='<span class="schgross">Augen auf!</span>'+(L.art==='stern'?'Achte nur auf die Sterne.':L.art==='treib'?'Die Punkte treiben.':'Gleich blitzen Punkte auf.');Klang.zug();
      setTimeout(()=>{if(!da())return;
        $('sch2-frage').textContent='Wie viele '+was+' sind es?';cv.style.display='block';Klang.tipp();const t0=performance.now();
        const mal=()=>{if(!da()||cv.style.display==='none')return;this.punkte(L,(performance.now()-t0)/1000);if(L.art==='treib')this.bild=requestAnimationFrame(mal);};mal();},SCH_VOR);
      setTimeout(()=>{if(!da())return;
        cv.style.display='none';
        $('sch2-frage').textContent='Wie viele '+was+' waren es?';
        ein.style.display='flex';$('sch2-input').value='';},SCH_ZEIGEN);
    }else{
      if(L.art==='wolke'){$('sch2-frage').innerHTML='Tippe <b>STOPP</b>, wenn die Rakete am Ziel ist.';cv.style.display='block';this.flug(L,0);}
      else $('sch2-frage').innerHTML='Tippe <b>STOPP</b> nach genau <b>'+L.ziel+' Sekunden</b>.';
      stopp.style.display='block';stopp.disabled=false;stopp.textContent='▶ Start';stopp.dataset.lauf='';stopp.classList.remove('lauf');
    }
  },
  leeren(){for(const i of ['sch2-ein','sch2-stopp','sch2-cv','sch2-weiter'])$(i).style.display='none';$('sch2-stopp').dataset.lauf='';$('sch2-erg').innerHTML='';$('sch2-wer').innerHTML='';this._wer='';this.aufl(false);},
  aufl(an){const g=$('g-schaetz');if(g&&g.classList&&typeof g.classList.toggle==='function')g.classList.toggle('aufl',an);},   // Auflösung: eine Spalte, volle Breite,
  // Lage der Punkte aus dem Seed: keiner verdeckt einen anderen, darum ist „genau“ möglich. Sternbild: L.ziel Sterne, dazu Punkte als Ablenkung.
  lage(L){
    const W=420,H=300,rnd=schRng(L.seed+7),n=L.ziel+(L.art==='stern'?Math.round(L.ziel*(0.5+rnd()*0.6)):0),l=[];
    for(let i=0;i<n;i++){const r=4+rnd()*5;let x,y,k=0;
      do{x=14+rnd()*(W-28);y=14+rnd()*(H-28);}while(l.some(q=>Math.hypot(q.x-x,q.y-y)<q.r+r+2)&&++k<200);
      const w=rnd()*6.283,v=18+rnd()*30;l.push({x,y,r,f:Math.floor(rnd()*5),stern:i<L.ziel,vx:Math.cos(w)*v,vy:Math.sin(w)*v});}
    return l;
  },
  punkte(L,t){
    const W=420,H=300,x=buehneScharf($('sch2-cv'),W,H),farben=['#5aa7ff','#ff8a5f','#3ddc97','#ffd166','#b493ff'];
    if(this._lageS!==L.seed){this._lageS=L.seed;this._lage=this.lage(L);}
    const sp=(p,v,a,b)=>{let m=(p+v*t-a)%(2*(b-a));if(m<0)m+=2*(b-a);return a+(m<b-a?m:2*(b-a)-m);};   // pendelt zwischen den Wänden
    x.clearRect(0,0,W,H);x.fillStyle='#0b101c';x.fillRect(0,0,W,H);
    for(const q of this._lage){
      const px=L.art==='treib'?sp(q.x,q.vx,14,W-14):q.x,py=L.art==='treib'?sp(q.y,q.vy,14,H-14):q.y;
      if(L.art==='stern'){x.fillStyle=q.stern?'#ffd166':'#4b6fa8';x.beginPath();
        if(q.stern)for(let k=0;k<10;k++){const w=k*0.6283-1.571,R=(q.r+2)*(k%2?0.45:1);k?x.lineTo(px+Math.cos(w)*R,py+Math.sin(w)*R):x.moveTo(px+Math.cos(w)*R,py+Math.sin(w)*R);}
        else x.arc(px,py,q.r*0.8,0,7);
        x.closePath();x.fill();}
      else{x.fillStyle=farben[q.f];x.beginPath();x.arc(px,py,q.r,0,7);x.fill();}
    }
  },
  // Rakete auf dem Weg zum Ziel, q = Anteil der Strecke. Ab 40 % verdeckt die Wolke alles bis zum Ziel.
  flug(L,q){
    const W=420,H=130,x=buehneScharf($('sch2-cv'),W,H),X=v=>34+v*(W-74),y=H/2;
    x.clearRect(0,0,W,H);x.fillStyle='#0b101c';x.fillRect(0,0,W,H);
    const rnd=schRng(L.seed+7);x.fillStyle='#8fa3c8';for(let i=0;i<40;i++)x.fillRect(rnd()*W,rnd()*H,1.2,1.2);
    x.strokeStyle='rgba(125,141,176,.5)';x.lineWidth=1.5;x.setLineDash([5,6]);x.beginPath();x.moveTo(X(0),y);x.lineTo(X(1),y);x.stroke();x.setLineDash([]);
    if(q<0.55){const px=X(q);
      if(q>0){x.fillStyle='#ffb14a';x.beginPath();x.moveTo(px-13,y-4);x.lineTo(px-24-Math.random()*6,y);x.lineTo(px-13,y+4);x.fill();}
      x.fillStyle='#cfe0ff';x.beginPath();x.moveTo(px+16,y);x.lineTo(px-4,y-9);x.lineTo(px-14,y-12);x.lineTo(px-11,y);x.lineTo(px-14,y+12);x.lineTo(px-4,y+9);x.closePath();x.fill();
      x.fillStyle='#5aa7ff';x.beginPath();x.arc(px+1,y,3.6,0,7);x.fill();}
    x.fillStyle='#35456b';for(const [a,b,R] of [[.47,0,24],[.53,-12,26],[.55,14,24],[.63,-16,30],[.66,12,30],[.75,-14,30],[.77,13,28],[.85,-8,24],[.86,10,20]]){x.beginPath();x.arc(X(a),y+b,R,0,7);x.fill();}
    x.strokeStyle='#7be0a8';x.lineWidth=3;x.beginPath();x.moveTo(X(1),y-34);x.lineTo(X(1),y+34);x.stroke();
    x.fillStyle='#7be0a8';x.beginPath();x.moveTo(X(1),y-34);x.lineTo(X(1)+20,y-26);x.lineTo(X(1),y-18);x.fill();
  },
  // Druck auf den Knopf: gezählt wird beim Aufsetzen des Fingers, nicht beim Loslassen
  stoppTipp(){
    const b=$('sch2-stopp'),L=this.leiter();if(!L||L.phase!=='tippen'||this.meinTipp!=null)return;
    if(!b.dataset.lauf){b.dataset.lauf='1';this.zeit0=performance.now();b.textContent='⏹ STOPP';b.classList.add('lauf');Klang.tipp();
      if(!isHost)publishG({id:'schaetz',gen:L.gen,r:L.r,tipp:null,uhr:L.r,k:1});
      if(L.art==='wolke'){const lauf=this.lauf,mal=()=>{if(game!==gSchaetz||this.lauf!==lauf||this.meinTipp!=null||$('sch2-cv').style.display==='none')return;
        const q=(performance.now()-this.zeit0)/1000/L.ziel;this.flug(L,q);if(q<0.6)this.bild=requestAnimationFrame(mal);};mal();}
      else $('sch2-frage').innerHTML='Zähl im Kopf bis <b>'+L.ziel+'</b>!';
      return;}
    const ms=performance.now()-this.zeit0;if(ms<700)return;   // Doppeltipp auf „Start“ stoppt nicht
    b.disabled=true;b.style.display='none';b.dataset.lauf='';this.abgeben(Math.round(ms/100)/10);
  },
  abgeben(v){
    const L=this.leiter();if(!L||L.phase!=='tippen'||this.meinTipp!=null)return;
    this.meinTipp=v;this.tippR=L.r;Klang.richtig();
    $('sch2-ein').style.display='none';$('sch2-cv').style.display='none';
    $('sch2-frage').innerHTML='<span class="schgross">'+(L.typ==='zeit'?'Gestoppt!':String(v))+'</span>'+(L.typ==='zeit'?'':'Dein Tipp steht.');
    if(!isHost)publishG({id:'schaetz',gen:L.gen,r:L.r,tipp:v,k:1});
  },
  // fein C5 (Betatest 2B): Abstand zum richtigen Wert neben dem Tipp, damit die Punktevergabe sichtbar wird
  abweichung(ab,einheit){
    if(ab==null||isNaN(ab))return '';
    const a=Math.round(ab*10)/10;
    return '<span class="schab'+(a===0?' genau':'')+'">'+(a===0?'genau!':String(a).replace('.',',')+einheit+' daneben')+'</span>';
  },
  // Während getippt wird: wer ist fertig, und wie lange noch (die laufende Stoppuhr bekommt keine Zahl zum Mitzählen)
  warten(L){
    const fertig=j=>j===myJid?this.meinTipp!=null:(g=>!!(g&&g.id==='schaetz'&&g.gen===L.gen&&g.r===L.r&&g.tipp!=null))(players[j]);
    const rest=Math.ceil((this.frist(L)-(performance.now()-this.rundeT))/1000),zahl=rest<=10&&rest>0&&this.meinTipp==null&&$('sch2-stopp').dataset.lauf!=='1';
    const h=(zahl?'<span class="schrest">Noch '+rest+' s</span>':'')+(this.meinTipp==null?'':roster.map(([j])=>'<span class="schwer'+(fertig(j)?' da':'')+'"><span class="cd" style="background:'+colorOf(j)+'"></span>'
      +(j===myJid?'Du':esc(nameOf(j)))+(fertig(j)?' <b>✓</b>':' …')+'</span>').join(''));
    if(h!==this._wer){this._wer=h;$('sch2-wer').innerHTML=h;}
  },
  /* Auflösung: je Kind eine Zeile mit Strecke. In der Mitte liegt der richtige Wert, links zu wenig oder zu früh, rechts zu viel oder zu spät.
     Die Zeilen erscheinen von hinten nach vorn, der Beste zuletzt. */
  zeigeErgebnis(L){
    this.lauf++;this.leeren();this.aufl(true);
    const einheit=L.typ==='zeit'?' s':'',E=L.erg||[],n=E.length,weit=Math.max(L.typ==='zeit'?0.5:3,...E.map(x=>x.ab)),ohne=roster.filter(([j])=>!E.some(x=>x.j===j));
    const name=j=>'<span class="cd" style="background:'+colorOf(j)+'"></span><span class="schname">'+(j===myJid?'Du':esc(nameOf(j)))+'</span>';
    $('sch2-frage').innerHTML='Richtig: <b class="schgross">'+L.ziel+einheit+'</b>';
    $('sch2-erg').innerHTML='<div class="schachse"><span>'+(einheit?'zu früh':'zu wenig')+'</span><span>'+(einheit?'zu spät':'zu viel')+'</span></div>'
      +E.map((x,i)=>'<div class="schz'+(x.ab===E[0].ab?' erst':'')+(x.j===myJid?' ich':'')+'" style="animation-delay:'+((n-1-i)*0.22).toFixed(2)+'s">'+name(x.j)
        +'<span class="schbahn"><i style="left:'+(50+46*(x.tipp-L.ziel)/weit).toFixed(1)+'%;background:'+colorOf(x.j)+'"></i></span>'
        +'<span class="schtipp">'+String(x.tipp).replace('.',',')+einheit+'</span>'+this.abweichung(x.ab,einheit)+'<b>+'+x.p+'</b></div>').join('')
      +ohne.map(([j])=>'<div class="schz">'+name(j)+'<span class="schbahn leer"></span><span class="schtipp">kein Tipp</span><span></span><b>+0</b></div>').join('')
      +this.stand(L);
    const b=$('sch2-weiter');b.style.display='block';b.disabled=false;b.textContent='Weiter';
    const lauf=this.lauf,ich=E.find(x=>x.j===myJid);
    setTimeout(()=>{if(game!==gSchaetz||this.lauf!==lauf)return;   // Ton und Jubel, wenn die beste Zeile erscheint
      if(ich&&ich.ab===0)Klang.sieg();else if(ich&&ich.ab===E[0].ab)Klang.punkt();else Klang.tipp();
      if(E[0])BotFig.punkt(E[0].j);},Math.max(0,n-1)*220);
  },
  weiter(){
    const L=this.leiter();if(!L||L.phase!=='auf'||this.weiterR===L.r)return;
    this.weiterR=L.r;const b=$('sch2-weiter');b.disabled=true;Klang.tipp();
    if(!isHost)publishG({id:'schaetz',gen:L.gen,r:L.r,tipp:this.tippR===L.r?this.meinTipp:null,w:L.r,k:1});
    this.weiterStand(L);
  },
  weiterStand(L){                                        // nach dem eigenen „Weiter“: auf wen wird noch gewartet
    if(this.weiterR!==L.r)return;
    const da=roster.filter(([j])=>j===myJid||j==='bot'||(g=>!!(g&&g.gen===L.gen&&g.w===L.r))(players[j])).length,t='Gleich geht es weiter'+(roster.length>2?' ('+da+' von '+roster.length+')':'')+' …',b=$('sch2-weiter');
    if(b.textContent!==t)b.textContent=t;
  },
  stand(L){
    return '<div class="schstand"><span>Stand</span>'+roster.map(([j])=>({j,p:L.pkt[j]||0})).sort((a,b)=>b.p-a.p)
      .map(x=>'<span><span class="cd" style="background:'+colorOf(x.j)+'"></span>'+(x.j===myJid?'Du':esc(nameOf(x.j)))+' <b>'+x.p+'</b></span>').join('')+'</div>';
  },
  ende(L){
    const st=roster.map(([j])=>({j,p:L.pkt[j]||0})).sort((a,b)=>b.p-a.p);
    const lauf=this.lauf;setTimeout(()=>{if(game!==gSchaetz||this.lauf!==lauf)return;   // v16.60 (S1): geteilte Spitze = Gleichstand, nie Sieger nach Reihenfolge
      ergebnisRang(st,'Du schätzt am besten!',n=>n+' schätzt am besten!',
        st.map(x=>(x.j===myJid?'Du':nameOf(x.j))+': '+x.p).join(', '),L.gen);},400);
  },
  zeigeWarten(t){this.leeren();$('sch2-frage').textContent=t;$('sch2-runde').textContent='';},
  onSnap(){},
  onLeave(){},
  destroy(){clearInterval(this.loop);this.loop=0;this.lauf++;cancelAnimationFrame(this.bild);}
};
// Der Finger zählt beim Aufsetzen; der Klick danach gehört zum selben Druck, auch wenn der lange dauert. Ohne Zeiger (Tastatur, Vorlesehilfe) zählt der Klick.
$('sch2-stopp').onpointerdown=e=>{if(e.button)return;gSchaetz._zeiger=1;gSchaetz.stoppTipp();};
$('sch2-stopp').onpointercancel=()=>{gSchaetz._zeiger=0;};
$('sch2-stopp').onclick=()=>{if(gSchaetz._zeiger){gSchaetz._zeiger=0;return;}gSchaetz.stoppTipp();};
$('sch2-weiter').onclick=()=>gSchaetz.weiter();
bindNumpad('sch2-pad','sch2-input',()=>{const v=parseInt($('sch2-input').value,10);if(!isNaN(v))gSchaetz.abgeben(v);});

registerGame('schaetz',gSchaetz);
