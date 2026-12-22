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
  ...SCH_BILD,                                         // Zeichnen: schaetz_bild.js
  ...SCH_HAND,                                         // Spielart „Mit den Händen“: schaetz_hand.js
  buehne:'form',title:'🎯 Schätzduell',
  L:null,gen:0,r:0,lauf:0,endGen:null,weiterR:0,rundeT:0,bild:0,tippR:0,meinTipp:null,zeit0:0,loop:0,phaseT:0,_auf:0,
  leiter(){return isHost?myG&&myG.id==='schaetz'?myG:null:(players['0']&&players['0'].id==='schaetz'?players['0']:null);},
  init(){
    this.r=0;this.tippR=0;this.meinTipp=null;this._auf=0;this.lauf++;this.weiterR=0;cancelAnimationFrame(this.bild);
    this.hd=null;this.meinM=null;
    const alt=isHost&&this.handModus()&&!soloMode?geraeteZuAlt(16101):[];   // Rückspiel geht an der Sperre der Levelwahl vorbei
    if(alt.length){this.gen++;this.L=null;publishG({id:'schaetz',gen:this.gen,r:0,phase:'zu',alt});clearInterval(this.loop);this.loop=0;this.zeigeWarten('');this.altZeigen(alt);return;}
    if(isHost){this.gen++;this.L={id:'schaetz',gen:this.gen,r:0,phase:'start',pkt:{},t:now(),plan:this.handModus()?this.handPlan():this.planen()};publishG(this.L);}
    else publishG({id:'schaetz',gen:0,r:0,tipp:null,k:1});
    this.zeigeWarten('Gleich geht es los …');
    clearInterval(this.loop);this.loop=setInterval(()=>this.takt(),250);
  },
  altZeigen(alt){showOverlay('🔄 Erst aktualisieren',alt.join(', ')+(alt.length>1?' haben':' hat')+' eine ältere Arena. Ladet sie dort neu, dann schätzt ihr mit den Händen.');},
  // ── Host: Spielleitung ──
  takt(){
    if(isHost)this.leite();
    this.folge();
  },
  leite(){
    const L=this.L;if(!L)return;const t=now();
    if(L.phase==='start'&&t-L.t>1500)this.neueRunde();
    else if(L.phase==='tippen'){
      const alle=roster.every(([j])=>this.tippVon(j)!=null||L.typ==='hand'&&this.handFremd(j));
      // Läuft irgendwo noch eine Stoppuhr, wartet der Spielleiter, höchstens das Dreifache der Zielzeit (v16.26 nur die eigene).
      const laeuft=L.typ==='zeit'&&roster.some(([j])=>this.tippVon(j)==null&&this.uhrBei(j))&&t-L.t<SCH_FRIST_ZEIT+L.ziel*3000;
      if(alle||(!laeuft&&t-L.t>this.frist(L)+(L.typ==='hand'?1500:0)))this.aufloesen();
    }
    else if(L.phase==='auf'&&this.weiterGeht(L,t-L.t)){
      // v16.63 (Liste S11, Codex P2): Teilen sich mehrere die Spitze, gibt es EINE Stechrunde für alle.
      // Bleibt es danach gleich, ist es ein ehrlicher Gleichstand (S1).
      if(L.r>=SCH_RUNDEN&&!L.stechen&&this.spitzeGeteilt(L)){L.stechen=1;this.neueRunde();}
      else if(L.r>=SCH_RUNDEN){L.phase='ende';L.t=t;publishG({...L});}
      else this.neueRunde();
    }
  },
  // Ein älteres Gerät, das mitten in der Partie dazukommt, kennt die Aufgaben nicht: Niemand wartet darauf
  handFremd:j=>{const P=typeof peers!=='undefined'&&peers[j];return !!(P&&P._verV&&P._verV!==APP_VERSION&&fassungZahl(P._verV)<16101);},
  frist:L=>L.typ==='hand'?SCH_FRIST_HAND:L.typ==='zeit'?SCH_FRIST_ZEIT+L.ziel*2000:SCH_ZEIGEN+SCH_FRIST,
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
    const L=this.L;L.r++;const hand=this.handModus();L.typ=hand?'hand':L.r%2===1?'punkte':'zeit';
    L.art=hand?(L.plan||[])[L.r-1]||SCH_HAENDE[Math.floor(Math.random()*5)]:roster.some(([j])=>this.altesGeraet(j))?SCH_ARTEN[L.typ][0]:(L.plan||[])[L.r-1]||SCH_ARTEN[L.typ][0];   // mit einem Gerät vor v16.99 im Raum sehen alle dieselbe Aufgabe
    L.seed=Math.floor(Math.random()*1e9);
    const rnd=schRng(L.seed);
    L.ziel=hand?this.handZiel(L.art,rnd):L.typ==='punkte'?12+Math.floor(rnd()*49):5+Math.floor(rnd()*8);   // 12–60 Punkte · 5–12 s
    L.phase='tippen';L.t=now();L.erg=null;
    this.bh=hand&&soloMode?this.handBotPlan(L):null;
    publishG({...L});
  },
  mVon(j){if(j===myJid)return this.meinM;if(j==='bot'&&this.bh)return this.bh.m;const g=players[j];return g?g.m:null;},
  tippVon(j){
    if(j==='bot'&&this.L.typ==='hand')return this.bh&&now()>=this.bh.t?this.bh.v:null;
    if(j===myJid)return this.tippR===this.L.r?this.meinTipp:null;
    const g=players[j];return (g&&g.id==='schaetz'&&g.gen===this.L.gen&&g.r===this.L.r)?g.tipp:null;
  },
  // Die letzte Runde zählt doppelt: Zu zweit stand der Sieger sonst oft schon vorher fest
  mal:L=>L.r===SCH_RUNDEN?2:1,
  aufloesen(){
    const L=this.L;
    const liste=roster.map(([j])=>({j,tipp:this.tippVon(j)})).filter(x=>x.tipp!=null)
      .map(x=>({...x,ab:Math.abs(x.tipp-L.ziel),...(L.typ==='hand'?{m:this.mVon(x.j)}:{})})).sort((a,b)=>a.ab-b.ab);
    const gabe=[3,2,1].map(p=>p*this.mal(L));let platz=0;
    liste.forEach((x,i)=>{if(i>0&&x.ab>liste[i-1].ab)platz=i;x.p=gabe[platz]||0;L.pkt[x.j]=(L.pkt[x.j]||0)+x.p;});
    L.erg=liste;L.phase='auf';L.t=now();
    publishG({...L});
  },
  // ── alle: dem Leiter folgen ──
  folge(){
    const L=this.leiter();if(L&&L.alt&&!isHost&&this.altGen!==L.gen){this.altGen=L.gen;this.altZeigen(L.alt);}
    if(!L||!L.r&&L.phase!=='ende')return;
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
    this.meinTipp=null;this.meinM=null;this.hd=null;this.rundeT=performance.now();const lauf=++this.lauf,da=()=>game===gSchaetz&&this.lauf===lauf;
    const finale=L.r===SCH_RUNDEN&&L.stechen==null&&L.plan;
    $('sch2-runde').textContent=L.r>SCH_RUNDEN?'Stechen! Gleichstand an der Spitze, eine Runde mehr':finale?'Finale! Diese Runde zählt doppelt':'Runde '+L.r+' von '+SCH_RUNDEN;
    $('sch2-runde').classList.toggle('schfin',!!finale||L.r>SCH_RUNDEN);
    this.leeren();if(finale||L.r>SCH_RUNDEN){Klang.fein('finale',{vol:0.85,streu:0,sonst:()=>Klang.zug()});Regung.los($('sch2-runde'),'plopp',{dauer:420});}
    const cv=$('sch2-cv'),ein=$('sch2-ein'),stopp=$('sch2-stopp');
    if(L.typ==='hand')this.handStart(L);
    else if(L.typ==='punkte'){
      const was=L.art==='stern'?'Sterne':'Punkte';
      $('sch2-frage').innerHTML='<span class="schgross">Augen auf!</span>'+(L.art==='stern'?'Achte nur auf die Sterne.':L.art==='treib'?'Die Punkte treiben.':'Gleich blitzen Punkte auf.');
      setTimeout(()=>{if(!da())return;                    // Anlauf: Die Blende erscheint geschlossen und öffnet sich auf ein leeres Bild
        $('sch2-frage').textContent=L.art==='stern'?'Achte nur auf die Sterne.':L.art==='treib'?'Die Punkte treiben.':'Augen auf!';   // eine Zeile: Das Bild steht schon da, wo es gleich gebraucht wird
        cv.style.display='block';Klang.fein('blende',{vol:0.6,streu:0,sonst:()=>Klang.zug()});const t0=performance.now();
        const auf=()=>{if(!da()||this._bildAn)return;const q=SAFT_RUHIG?1:Math.min(1,(performance.now()-t0)/420);this.blende(Ease.beide(q));if(q<1)this.bild=requestAnimationFrame(auf);};this._bildAn=false;auf();},SCH_VOR-SCH_BLENDE);
      setTimeout(()=>{if(!da())return;
        $('sch2-frage').textContent='Wie viele '+was+' sind es?';cv.style.display='block';this._bildAn=true;cancelAnimationFrame(this.bild);Klang.fein('bild',{vol:0.7,streu:0,sonst:()=>Klang.tipp()});const t0=performance.now();
        const mal=()=>{if(!da()||cv.style.display==='none')return;this.punkte(L,(performance.now()-t0)/1000);if(L.art==='treib')this.bild=requestAnimationFrame(mal);};mal();},SCH_VOR);
      setTimeout(()=>{if(!da())return;
        cv.style.display='none';
        $('sch2-frage').textContent='Wie viele '+was+' waren es?';
        ein.style.display='flex';$('sch2-input').value='';Regung.los(ein,'einflug',{dauer:260});},SCH_ZEIGEN);
    }else{
      if(L.art==='wolke'){$('sch2-frage').innerHTML='Tippe <b>STOPP</b>, wenn die Rakete am Ziel ist.';cv.style.display='block';this.flug(L,0);}
      else $('sch2-frage').innerHTML='Tippe <b>STOPP</b> nach genau <b>'+L.ziel+' Sekunden</b>.';
      stopp.style.display='block';stopp.disabled=false;stopp.textContent='▶ Start';stopp.dataset.lauf='';stopp.classList.remove('lauf');Regung.los(stopp,'plopp');
    }
  },
  leeren(){cancelAnimationFrame(this.bild);$('sch2-cv').classList.remove('klein','hand');for(const i of ['sch2-fertig','sch2-ein','sch2-stopp','sch2-cv','sch2-weiter'])$(i).style.display='none';$('sch2-stopp').dataset.lauf='';$('sch2-erg').innerHTML='';$('sch2-wer').innerHTML='';this._wer='';this.aufl(false);},
  aufl(an){const g=$('g-schaetz');if(g&&g.classList&&typeof g.classList.toggle==='function')g.classList.toggle('aufl',an);},   // Auflösung: eine Spalte, volle Breite,
  // Druck auf den Knopf: gezählt wird beim Aufsetzen des Fingers, nicht beim Loslassen
  stoppTipp(){
    const b=$('sch2-stopp'),L=this.leiter();if(!L||L.phase!=='tippen'||this.meinTipp!=null)return;
    if(!b.dataset.lauf){b.dataset.lauf='1';this.zeit0=performance.now();b.textContent='⏹ STOPP';b.classList.add('lauf');Regung.los(b,'druck');Klang.fein('taste',{vol:1,hoehe:1.5,streu:0,sonst:()=>Klang.tipp()});
      if(!isHost)publishG({id:'schaetz',gen:L.gen,r:L.r,tipp:null,uhr:L.r,k:1});
      if(L.art==='wolke'){const lauf=this.lauf,mal=()=>{if(game!==gSchaetz||this.lauf!==lauf||this.meinTipp!=null||$('sch2-cv').style.display==='none')return;
        const q=(performance.now()-this.zeit0)/1000/L.ziel;this.flug(L,q);if(q<0.6)this.bild=requestAnimationFrame(mal);};mal();}
      else $('sch2-frage').innerHTML='Zähl im Kopf bis <b>'+L.ziel+'</b>!';
      return;}
    const ms=performance.now()-this.zeit0;if(ms<700)return;   // Doppeltipp auf „Start“ stoppt nicht
    b.disabled=true;b.style.display='none';b.dataset.lauf='';this.abgeben(Math.round(ms/100)/10);
  },
  abgeben(v,m){
    const L=this.leiter();if(!L||L.phase!=='tippen'||this.meinTipp!=null)return;
    this.meinTipp=v;this.meinM=m==null?null:m;this.tippR=L.r;this._war=null;Klang.fein('stempel',{vol:0.9,hoehe:L.typ==='zeit'?1.35:1,streu:0.02,sonst:()=>Klang.richtig()});
    $('sch2-ein').style.display='none';$('sch2-cv').style.display='none';$('sch2-fertig').style.display='none';
    $('sch2-frage').innerHTML='<span class="schgross schmarke" style="--f:'+colorOf(myJid)+'">'+(L.typ==='zeit'?'Gestoppt!':L.typ==='hand'?'Fertig!':String(v))+'</span>'+(L.typ==='punkte'?'Dein Tipp steht.':'');
    if(isHost){L.hf=L.r;publishG({...L});}               // nur „fertig“, nie die Zahl: Der Gast sieht dann auch beim Gastgeber den Haken
    else publishG({id:'schaetz',gen:L.gen,r:L.r,tipp:v,k:1,...(m==null?{}:{m})});
  },
  // fein C5 (Betatest 2B): Abstand zum richtigen Wert neben dem Tipp, damit die Punktevergabe sichtbar wird
  abweichung(ab,einheit){
    if(ab==null||isNaN(ab))return '';
    const a=Math.round(ab*10)/10;
    return '<span class="schab'+(a===0?' genau':'')+'">'+(a===0?'genau!':String(a).replace('.',',')+einheit+' daneben')+'</span>';
  },
  // Während getippt wird: wer ist fertig, und wie lange noch (die laufende Stoppuhr bekommt keine Zahl zum Mitzählen)
  warten(L){
    const fertig=j=>j===myJid?this.meinTipp!=null:j==='bot'&&L.typ==='hand'?this.tippVon(j)!=null:j==='0'?L.hf===L.r:(g=>!!(g&&g.id==='schaetz'&&g.gen===L.gen&&g.r===L.r&&g.tipp!=null))(players[j]);
    const rest=Math.ceil((this.frist(L)-(performance.now()-this.rundeT))/1000),zahl=rest<=10&&rest>0&&this.meinTipp==null&&$('sch2-stopp').dataset.lauf!=='1';
    if(L.typ==='hand'&&this.meinTipp==null&&this.hd&&this.hd.da&&this.frist(L)-(performance.now()-this.rundeT)<400){this.handFertig();return;}   // Zeit um: Was da steht, zählt
    const h=(zahl?'<span class="schrest">Noch '+rest+' s</span>':'')+(this.meinTipp==null?'':roster.map(([j])=>'<span class="schwer'+(fertig(j)?' da':'')+'"><span class="cd" style="background:'+colorOf(j)+'"></span>'
      +(j===myJid?'Du':esc(nameOf(j)))+(fertig(j)?' <b>✓</b>':' …')+'</span>').join(''));
    if(h===this._wer)return;this._wer=h;$('sch2-wer').innerHTML=h;
    if(this.meinTipp==null)return;
    if(!this._war){this._war={};roster.forEach(([j])=>{if(fertig(j))this._war[j]=1;});return;}   // schon vor dem eigenen Tipp fertig: still
    roster.forEach(([j],i)=>{                          // wer danach fertig wird, hüpft einmal
      if(!fertig(j)||this._war[j])return;this._war[j]=1;
      Regung.los($('sch2-wer').querySelectorAll('.schwer')[i],'huepf');Klang.fein('punkt',{vol:0.35,hoehe:0.85,ab:160,streu:0.03,sonst:()=>{}});});
  },
  /* Auflösung: je Kind eine Zeile mit Strecke. In der Mitte liegt der richtige Wert, links zu wenig oder zu früh, rechts zu viel oder zu spät.
     Erst zählt das Bild bis zur richtigen Zahl (SCH_ZAEHL), dann erscheinen die Zeilen von hinten nach vorn, der Beste zuletzt. Alles steht vor
     SCH_AUF_MIN, „Weiter“ gilt von Anfang an. Die Endwerte stehen sofort im Dokument, bewegt wird nur die Anzeige. */
  zeigeErgebnis(L){
    this.lauf++;this.leeren();this.aufl(true);
    const einheit=L.typ==='zeit'?' s':L.typ==='hand'?' %':'',zeit=L.typ==='zeit',E=L.erg||[],n=E.length,weit=Math.max(zeit?0.5:L.typ==='hand'?6:3,...E.map(x=>x.ab)),ohne=roster.filter(([j])=>!E.some(x=>x.j===j));
    const zaehl=SAFT_RUHIG?0:SCH_ZAEHL,takt=Math.min(260,640/Math.max(1,n)),wann=i=>zaehl+(n-1-i)*takt,lauf=this.lauf,da=()=>game===gSchaetz&&this.lauf===lauf;
    const mit=roster.length<=4&&(window.innerHeight||0)>=700;
    const name=j=>'<span class="cd" style="background:'+colorOf(j)+'"></span><span class="schname">'+(j===myJid?'Du':esc(nameOf(j)))+'</span>';
    $('sch2-frage').innerHTML='Richtig: <b class="schgross schzahl" id="sch2-zahl">'+L.ziel+einheit+'</b>'+({seil:' je Stück',strich:' vom Vorbild',kuchen:' links'}[L.typ==='hand'&&L.art]||'');
    $('sch2-erg').innerHTML='<div class="schachse"><span>'+(zeit?'zu früh':'zu wenig')+'</span><span>'+(zeit?'zu spät':'zu viel')+'</span></div>'
      +E.map((x,i)=>'<div class="schz'+(x.ab===E[0].ab?' erst':'')+(x.j===myJid?' ich':'')+'" style="--d:'+(wann(i)/1000).toFixed(2)+'s">'+name(x.j)
        +'<span class="schbahn"><u style="--x:'+(50+Math.min(0,46*(x.tipp-L.ziel)/weit)).toFixed(1)+'%;--w:'+(46*x.ab/weit).toFixed(1)+'%;--f:'+colorOf(x.j)+'" class="'+(x.tipp<L.ziel?'li':'re')+'"></u><i style="left:'+(50+46*(x.tipp-L.ziel)/weit).toFixed(1)+'%;background:'+colorOf(x.j)+'"></i></span>'
        +'<span class="schtipp">'+String(x.tipp).replace('.',',')+einheit+'</span>'+this.abweichung(x.ab,einheit)+'<b>+'+x.p+'</b></div>').join('')
      +ohne.map(([j])=>'<div class="schz" style="--d:'+(zaehl/1000).toFixed(2)+'s">'+name(j)+'<span class="schbahn leer"></span><span class="schtipp">kein Tipp</span><span></span><b>+0</b></div>').join('')
      +this.stand(L);
    const b=$('sch2-weiter');b.style.display='block';b.disabled=false;b.textContent='Weiter';
    if(mit){const cv=$('sch2-cv');cv.classList.add('klein');cv.style.setProperty('--n',roster.length);cv.style.setProperty('--v',zeit?3.23:1.4);cv.style.display='block';}
    this.zaehlung(L,einheit,mit,da);
    const ich=E.find(x=>x.j===myJid),pkt=[...$('sch2-erg').querySelectorAll('.schstand b')];
    if(!SAFT_RUHIG)pkt.forEach(b=>{b.textContent=b.dataset.alt;});
    setTimeout(()=>{if(!da())return;$('sch2-zahl').textContent=L.ziel+einheit;Klang.fein('ziel',{vol:0.75,streu:0,sonst:()=>Klang.tipp()});Regung.los($('sch2-zahl'),'puls',{dauer:380});Regung.funken($('sch2-zahl'),{n:10});},zaehl);
    E.forEach((x,i)=>{if(i)setTimeout(()=>{if(da())Klang.fein('punkt',{vol:0.4,hoehe:1+0.12*(n-1-i),streu:0,ab:160,sonst:()=>{}});},wann(i));});
    setTimeout(()=>{if(!da())return;                   // Ton und Jubel, wenn die beste Zeile erscheint
      pkt.forEach(b=>Regung.zahl(b,+b.dataset.alt,+b.dataset.neu,{dauer:360}));
      if(ich&&ich.ab===E[0].ab){const z=$('sch2-erg').querySelector('.schz.ich');if(ich.ab===0){Klang.fein('genau',{vol:0.9,streu:0,sonst:()=>Klang.sieg()});Regung.funken(z,{n:26,weite:260});}
        else{Klang.fein('beste',{vol:0.8,streu:0,sonst:()=>Klang.punkt()});Regung.funken(z,{n:14,weite:200});}}
      else if(n)Klang.fein('punkt',{vol:0.5,hoehe:1+0.12*(n-1),streu:0,sonst:()=>Klang.tipp()});
      if(E[0])BotFig.punkt(E[0].j);},wann(0)+120);
  },
  weiter(){
    const L=this.leiter();if(!L||L.phase!=='auf'||this.weiterR===L.r)return;
    this.weiterR=L.r;const b=$('sch2-weiter');b.disabled=true;Klang.fein('taste',{vol:0.8,sonst:()=>Klang.tipp()});Regung.los(b,'druck');
    if(!isHost)publishG({id:'schaetz',gen:L.gen,r:L.r,tipp:this.tippR===L.r?this.meinTipp:null,w:L.r,k:1,...(this.meinM==null?{}:{m:this.meinM})});
    this.weiterStand(L);
  },
  weiterStand(L){                                        // nach dem eigenen „Weiter“: auf wen wird noch gewartet
    if(this.weiterR!==L.r)return;
    const da=roster.filter(([j])=>j===myJid||j==='bot'||(g=>!!(g&&g.gen===L.gen&&g.w===L.r))(players[j])).length,t='Gleich geht es weiter'+(roster.length>2?' ('+da+' von '+roster.length+')':'')+' …',b=$('sch2-weiter');
    if(b.textContent!==t)b.textContent=t;
  },
  stand(L){
    return '<div class="schstand"><span>Stand</span>'+roster.map(([j])=>({j,p:L.pkt[j]||0})).sort((a,b)=>b.p-a.p)
      .map(x=>'<span><span class="cd" style="background:'+colorOf(x.j)+'"></span>'+(x.j===myJid?'Du':esc(nameOf(x.j)))+' <b data-alt="'+(x.p-(((L.erg||[]).find(e=>e.j===x.j)||{}).p||0))+'" data-neu="'+x.p+'">'+x.p+'</b></span>').join('')+'</div>';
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
$('sch2-fertig').onclick=()=>gSchaetz.handFertig();
[['pointerdown','ab'],['pointermove','zieh'],['pointerup','weg'],['pointercancel','weg']].forEach(([t,w])=>$('sch2-cv').addEventListener(t,e=>gSchaetz.handFinger(e,w)));
$('sch2-pad').addEventListener('click',e=>{const b=e.target&&e.target.closest&&e.target.closest('button');if(!b||b.dataset.act==='ok')return;   // Tastenton, je Ziffer etwas höher
  Klang.fein('taste',{vol:0.6,hoehe:b.dataset.d!==undefined?0.9+0.04*b.dataset.d:0.75,streu:0.02,ab:25,sonst:()=>{}});Regung.los($('sch2-input'),'druck',{dauer:90});});
bindNumpad('sch2-pad','sch2-input',()=>{const v=parseInt($('sch2-input').value,10);if(!isNaN(v))gSchaetz.abgeben(v);});

registerGame('schaetz',gSchaetz);
