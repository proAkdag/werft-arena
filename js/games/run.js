/* ════════════════ SPIEL 1 · BLITZRECHNEN (2–8 · Poll-fähig) ═
   Jeder rechnet zwanzig Aufgaben. Die Zahlen sind verschieden, die Schwierigkeit an jeder Stelle ist für alle gleich.
   Eine Antwort zählt, sobald genug Ziffern dastehen. Wer weit zurückliegt, bekommt Aufgaben, die zwei Schritte bringen.
   Kommt der Erste an, haben die anderen noch 30 Sekunden (Endspurt).
   Zustand je Gerät: c Schritte · d im Ziel · ms eigene Laufzeit · rg Runde · rdy bereit · lz Laufzeit beim letzten Schritt
   (Nachzügler) · ab beim Schluss noch unterwegs. Nur der Gastgeber: es kann Endspurt · zu Runde ist geschlossen ·
   zur {jid:[c,d,ms]} Stand derer, die neu geladen haben. rdy und alles danach außer rg darf fehlen. */
const RUN_GOAL=20,RUN_SPURT=30000,RUN_WIND=3;            // Wind: ab so vielen Schritten Rückstand zählt die nächste Aufgabe doppelt
// Aufgabenfolge: drei Etappen, in jeder dieselben Arten für alle, nur gemischt. 1 leicht · 2 mittel · 3 schwer
const RUN_ETAPPEN=[['×1','+1','−1','×2','+2','−2'],['×1','+2','×3','−2','×2','+2','−3'],['+3','×3','−2','×2','+3','−3','×3']];
function runAufgabe(art){
  const z=(a,b)=>a+Math.floor(Math.random()*(b-a+1)),op=art[0],s=+art[1];let a,b;
  if(op==='×'){a=s===1?[2,5,10][z(0,2)]:s===2?z(3,4):z(6,9);b=s===1?z(2,9):s===2?z(3,9):z(6,9);if(Math.random()<.5)[a,b]=[b,a];return{text:a+' × '+b,ans:a*b,art};}
  if(op==='+'){
    if(s===1){a=z(3,9);b=z(3,9);}
    else if(s===2){a=z(12,58);b=z(3,9);}
    else{do{a=z(14,59);b=z(14,49);}while(a%10+b%10<10||a+b>100);}   // mit Übertrag
    return{text:a+' + '+b,ans:a+b,art};}
  if(s===1){a=z(8,18);b=z(3,Math.min(9,a-2));}
  else if(s===2){a=z(21,49);b=z(3,9);}
  else{do{a=z(31,60);b=z(12,a-6);}while(a%10>=b%10);}        // mit Übertrag
  return{text:a+' − '+b,ans:a-b,art};
}
function runFolge(){
  return RUN_ETAPPEN.flatMap(E=>{const m=E.slice();for(let i=m.length-1;i>0;i--){const k=Math.floor(Math.random()*(i+1));[m[i],m[k]]=[m[k],m[i]];}return m;});
}
// Tonleiter der Serie: jede richtige Antwort eine Stufe höher (Halbtöne, fünf Töne je Oktave), oben bleibt sie stehen
const RUN_LEITER=[0,2,4,7,9,12,14,16];
// Hintergrund: Stadion am Abend, einmal gemalt. Oben Himmel und Ränge mit Zuschauern, unten Rasen in Mähstreifen.
function runStadion(){
  if(typeof Image==='undefined'||!document.head||$('run-stadion'))return;
  const c=document.createElement('canvas');c.width=960;c.height=720;const x=c.getContext('2d');if(!x||!x.createLinearGradient)return;
  const v=(y0,y1,...f)=>{const g=x.createLinearGradient(0,y0,0,y1);f.forEach((q,i)=>g.addColorStop(i/(f.length-1),q));return g;};
  x.fillStyle=v(0,190,'#0c1533','#27315f','#6b4a6e');x.fillRect(0,0,960,190);
  x.fillStyle=v(60,300,'#141c38','#0c1328');x.beginPath();x.moveTo(0,84);x.quadraticCurveTo(480,150,960,84);x.lineTo(960,300);x.lineTo(0,300);x.fill();
  let s=7;const z=()=>(s=s*16807%2147483647)/2147483647,F=['#ffd166','#7fd8ff','#ff8fa3','#9be28f','#e9eefb','#c9a7ff'];
  for(let r=0;r<13;r++)for(let i=0;i<150;i++){if(z()<.2)continue;
    const px=i*6.5+(r%2)*3+z()*2,py=100+r*13+44*(1-Math.pow((px-480)/480,2));if(py>292)continue;
    x.globalAlpha=.16+.3*z();x.fillStyle=F[Math.floor(z()*6)];x.beginPath();x.arc(px,py,2.1,0,7);x.fill();}
  x.globalAlpha=1;x.fillStyle=v(288,720,'#1d5236','#123a29','#0a2119');x.fillRect(0,288,960,432);
  for(let i=0;i<8;i+=2){x.fillStyle='rgba(255,255,255,.035)';x.beginPath();x.moveTo(480+(i-4)*90,288);x.lineTo(480+(i-3)*90,288);x.lineTo(480+(i-3)*260,720);x.lineTo(480+(i-4)*260,720);x.fill();}
  x.fillStyle='rgba(255,255,255,.12)';x.fillRect(0,288,960,2);
  for(const mx of [70,890]){                           // Flutlicht
    const g=x.createRadialGradient(mx,34,4,mx,34,230);g.addColorStop(0,'rgba(255,246,214,.6)');g.addColorStop(.25,'rgba(255,240,196,.16)');g.addColorStop(1,'rgba(255,240,196,0)');x.fillStyle=g;x.fillRect(mx-230,0,460,270);
}
  x.fillStyle=v(0,720,'rgba(6,10,24,.22)','rgba(6,10,24,.12)','rgba(4,8,16,.5)');x.fillRect(0,0,960,720);
  const e=document.createElement('style');e.id='run-stadion';e.textContent='#g-run::before{background-image:url('+c.toDataURL('image/jpeg',.82)+')}';document.head.appendChild(e);
}
const gRun={
  buehne:'form',title:'🏃 Blitzrechnen',usesReady:true,
  cur:null,start:0,done:false,ended:false,rg:0,myRdy:false,goDone:false,
  los:false,folge:[],stand:{},lzAlt:undefined,lzT:0,fehl:0,sperre:0,neuNach:false,spurt:0,sek:-1,raf:0,zuletzt:'',
  serie:0,sah:{},vorDir:{},                            // nur Anzeige: richtige in Folge, zuletzt gesehener Stand je Kind, wer vor mir lag
  init(){
    runStadion();this.serie=0;this.sah={};this.vorDir={};
    this.done=false;this.ended=false;this.start=now();
    this.rg++;this.myRdy=false;this.goDone=false;this.los=false;
    this.stand={};                                     // Gastgeber: weitester Stand je Kind in dieser Runde (merken)
    this.folge=runFolge();this.fehl=0;this.sperre=0;this.neuNach=false;this.spurt=0;this.sek=-1;
    publishG(isHost?{id:'run',c:0,d:false,ms:0,rg:this.rg,rdy:0,es:1}:{id:'run',c:0,d:false,ms:0,rg:this.rg,rdy:0});
    this.cur=null;this.zeige(RUN_GOAL+' Aufgaben','text');                // die erste Aufgabe steht erst beim Start da, für alle gleichzeitig
    this.melde('','');
    $('run-ready').style.display='block';
    $('run-spurt').style.display='none';
    $('g-run').classList.toggle('viele',roster.length>4);$('g-run').classList.toggle('duo',roster.length<3);
    this.renderBars();
    const i=$('run-input');i.disabled=true;i.value='';
    if(this.raf)cancelAnimationFrame(this.raf);
    const lauf=()=>{this.takt();this.raf=requestAnimationFrame(lauf);};this.raf=requestAnimationFrame(lauf);
  },
  zeige(text,art){const p=$('run-problem');if(!p)return;p.textContent=text;p.classList.toggle('doppelt',art==='doppelt');p.classList.toggle('loesung',art==='loesung');p.classList.toggle('text',art==='text');},
  melde(text,farbe){const m=$('run-msg');m.textContent=text;m.style.color=farbe||'var(--muted)';},
  ready(){
    if(this.myRdy)return;this.myRdy=true;
    $('run-ready').style.display='none';
    this.melde('Warte auf die anderen …');
    publishG({...myG,rdy:this.rg});
    this.checkRdy();
  },
  rdyOf(jid){
    if(jid===myJid)return this.myRdy;
    const g=players[jid];return !!(g&&g.id==='run'&&g.rg===this.rg&&g.rdy===this.rg);
  },
  checkRdy(){
    if(!isHost||this.los||this.goDone)return;
    if(roster.every(([jid])=>this.rdyOf(jid)))publishCtrl({c:'go'});
  },
  onGo(){
    if(this.los)return;this.los=true;
    $('run-ready').style.display='none';
    this.melde('');this.zeige('Los geht es!','text');
    runCountdown(()=>{if(game===gRun)this.go();});
  },
  go(){
    this.goDone=true;                                  // erst jetzt läuft auch der Bot (bis v16.98 schon im Countdown, 2,8 s Vorsprung)
    // Nachzügler und Neugeladene: Die Uhr läuft seit dem Start der anderen, der eigene Stand kommt zurück
    const hg=isHost?null:this.gOf('0'),vor=hg&&hg.lz?hg.lz+now()-(this.lzT||now()):0;
    this.start=now()-vor;
    const i=$('run-input');i.disabled=false;i.focus();
    this.naechste();this.zurueck();
    this.renderBars();
  },
  // Neu geladen: Der Gastgeber nennt den alten Stand (zur). Auf dem ruhigen Weg kommt er erst nach dem Start an.
  zurueck(){
    const hg=isHost||!this.goDone||this.done||this.ended?null:this.gOf('0'),a=hg&&hg.zur&&hg.zur[myJid];
    if(!a||a[0]<=(myG.c||0))return;
    publishG({...myG,c:a[0],d:!!a[1],ms:a[2]||0,lz:now()-this.start});
    if(a[1]){this.done=true;$('run-input').disabled=true;this.zeige('Im Ziel!','text');}else this.naechste();
  },
  // Steht einer weit zurück, zählt seine nächste Aufgabe doppelt. Nicht im Solo: Dort zählt die Bestzeit, und die braucht zwanzig Antworten.
  rueckstand(){let v=0;if(typeof soloMode!=='undefined'&&soloMode)return 0;
    roster.forEach(([j])=>{const g=this.gOf(j);if(g&&j!==myJid)v=Math.max(v,g.c||0);});return v-(myG.c||0);},
  naechste(){
    const c=myG.c||0,vorher=this.cur&&this.cur.text;
    do{this.cur=runAufgabe(this.folge[c]||'×2');}while(this.cur.text===vorher);
    this.cur.schritt=c<RUN_GOAL-1&&this.rueckstand()>=RUN_WIND?2:1;this.fehl=0;
    this.zeige(this.cur.text,this.cur.schritt>1?'doppelt':'');
    if(this.cur.schritt>1){this.melde('Rückenwind! Zählt doppelt.','var(--gold)');this.wind();}
  },
  submit(){
    if(!this.goDone||this.done||this.ended||!this.cur||now()<this.sperre)return;   // v16.47 (Betatest A7): erst nach dem Start
    const i=$('run-input');const v=parseInt(i.value,10);
    if(isNaN(v))return;
    if(v===this.cur.ans){
      const g={...myG,c:Math.min(RUN_GOAL,(myG.c||0)+(this.cur.schritt||1)),lz:now()-this.start};
      i.value='';
      const rest=RUN_GOAL-g.c;
      this.serie=this.fehl?1:(this.serie||0)+1;this.treffer(this.cur,g.c>=RUN_GOAL);
      this.melde(rest>0&&rest<=5?'✓ Noch '+rest+'!':this.serie%5===0?'✓ '+this.serie+' in Folge!':'✓','var(--ok)');BotFig.punkt(myJid);
      if(g.c>=RUN_GOAL){this.done=true;g.d=true;g.ms=now()-this.start;i.disabled=true;
        this.zeige('Im Ziel!','text');this.melde('🏁 '+this.sekunden(g.ms),'var(--a)');}
      publishG(g);
      this.renderBars();this.check();
      if(!this.done)this.naechste();
    }else{
      this.fehl++;this.serie=0;this.renderBars();Klang.fein(this.fehl>1?'loesung':'daneben',{sonst:()=>Klang.daneben()});
      i.classList.remove('shake');void i.offsetWidth;i.classList.add('shake');
      i.value='';                                      // sofort leer: Was das Kind in der Pause tippt, gilt danach
      if(this.fehl>1){                                 // zweimal falsch: Lösung ansehen, dann eine neue Aufgabe derselben Art
        this.sperre=now()+1800;this.neuNach=true;
        this.zeige(this.cur.text+' = '+this.cur.ans,'loesung');this.melde('So geht es. Gleich kommt eine neue.','var(--gold)');
      }else{this.sperre=now()+500;this.melde('Noch mal!','var(--warn)');}
    }
  },
  // Läuft in jedem Bild: getippte Antwort werten, Sperre nach einem Fehler lösen, Endspurt zählen
  takt(){
    if(!this.goDone||this.ended)return;
    const t=now(),i=$('run-input');
    if(this.sperre){
      if(t>=this.sperre){this.sperre=0;if(this.neuNach){i.value='';this.neuNach=false;this.melde('');this.naechste();}}
    }else if(!this.done&&this.cur){
      const z=String(i.value).replace(/\D/g,'');
      if(z&&(+z===this.cur.ans||z.length>=String(this.cur.ans).length))this.submit();
    }
    if(isHost&&!(typeof soloMode!=='undefined'&&soloMode)&&t-this.start-(myG.lz||0)>10000)publishG({...myG,lz:t-this.start});   // Laufzeit für Nachzügler frisch halten
    this.endspurt(t);
  },
  endspurt(t){
    const hg=isHost?myG:players['0'];
    if(!isHost&&hg&&hg.id==='run'&&hg.zu===this.rg){this.schluss();return;}
    const allein=typeof soloMode!=='undefined'&&soloMode;
    if(allein&&this.done){if(!this.spurt)this.spurt=t;else if(t-this.spurt>900)this.schluss();return;}   // gegen Bot und Geist: nicht auf den Letzten warten
    if((allein&&soloGeist)||!(isHost||(hg&&hg.es)))return;     // Geist: zu Ende laufen · älterer Gastgeber: alle rechnen fertig wie bisher
    if(!this.spurt){
      if(!roster.some(([j])=>{const g=this.gOf(j);return g&&g.d;}))return;
      this.spurt=t;this.sek=-1;$('run-spurt').style.display='';Klang.fein('glocke',{vol:this.done?.5:1,sonst:()=>Klang.punkt()});if(!this.done)Regung.los($('run-spurt'),'plopp');
    }
    const rest=this.spurt+RUN_SPURT-t,s=Math.max(0,Math.ceil(rest/1000));
    if(s!==this.sek){this.sek=s;$('run-spurt').textContent=this.done?'Die anderen haben noch '+s+' s':'Endspurt! Noch '+s+' s';
      if(s<=5&&s>0&&!this.done){Klang.fein('tick',{hoehe:1+(5-s)*.06,streu:0,sonst:()=>Klang.countdown(false)});Regung.los($('run-spurt'),'puls',{dauer:300});}}
    if(rest<=0)$('run-input').disabled=true;
    // Der Gastgeber schließt kurz nach null (letzte Antworten sind noch unterwegs). Schläft sein Gerät, schließt jeder selbst.
    if(isHost?rest<-500:rest<-6000){if(isHost)publishG({...myG,zu:this.rg});this.schluss();}
  },
  schluss(){
    if(this.ended)return;
    this.ended=true;
    const t=now()-this.start,offen=g=>({...g,d:true,ab:1,ms:t+(RUN_GOAL-(g.c||0))*10000});   // ältere Geräte ordnen nach ms: wer weiter ist, liegt vorn
    if(typeof soloMode!=='undefined'&&soloMode){
      const b=players.bot;if(b&&!b.d&&myG.d){players.bot=offen(b);botMerk.runC=RUN_GOAL;}      // sonst zählte die Liga den Sieg nicht (soloWatch)
    }else if(!myG.d)publishG(offen(myG));
    this.ergebnis();
  },
  // Der Gastgeber merkt sich jeden Stand. Lädt ein Gerät neu, meldet es sich mit null; dann steht sein alter Stand in zur.
  merken(){
    if(!isHost||!this.goDone||this.ended)return;
    let neu=null;
    roster.forEach(([j])=>{if(j===myJid||j==='bot')return;const g=this.gOf(j),s=this.stand[j],c=g?g.c||0:0;
      if(g&&!s&&now()-this.start>3000)neu=neu||{...(myG.zur||{})};   // spät dazugekommen: gleich die Laufzeit nennen
      if(g&&(!s||c>=s[0]))this.stand[j]=[c,g.d?1:0,g.ms||0];
      else if(s&&s[0]>0&&!(myG.zur&&myG.zur[j]&&myG.zur[j][0]===s[0]))(neu=neu||{...(myG.zur||{})})[j]=s;});
    if(neu)publishG({...myG,zur:neu,lz:now()-this.start});
  },
  onSnap(){this.adopt();this.zurueck();this.merken();this.checkRdy();this.renderBars();this.check();},
  adopt(){
    // v10.6 MESSBEFUND „Bereit wird nicht gesehen": rg zählt LOKAL und wird nie
    // zurückgesetzt — wer vorher in einem anderen Raum spielte, bringt einen
    // fremden Stand mit; sein rdy trägt dann das falsche rg und der Host wertet
    // es nie. Fix wie Schach/Imposter v10.5: rg HOST-autoritativ übernehmen und
    // das eigene rdy auf den Host-Stand umstempeln.
    if(isHost)return;
    const hg=players['0'];
    if(hg&&hg.id==='run'&&hg.lz!==this.lzAlt){this.lzAlt=hg.lz;this.lzT=now();}   // wann kam die Laufzeit des Gastgebers an?
    if(hg&&hg.id==='run'&&typeof hg.rg==='number'&&hg.rg!==this.rg){
      this.rg=hg.rg;
      if(!this.los&&!this.myRdy)$('run-ready').style.display='block';
      publishG({...myG,rg:this.rg,rdy:this.myRdy?this.rg:0});
    }
  },
  // Stand eines Spielers in DIESER Runde (nach dem Rückspiel liegt kurz noch der alte Endstand im Netz)
  gOf(jid){const g=jid===myJid?myG:players[jid];return (g&&g.id==='run'&&g.rg===this.rg)?g:null;},
  // v16.2 R2: Rennbahn — Zeilen bleiben stehen und WACHSEN (vorher jedes Mal neu
  // gebaut → kein Gleiten), Läufer-Kopf an der Spitze, Zielflagge, Ankunft leuchtet.
  renderBars(){
    const el=$('run-bars');
    const key=roster.map(r=>r[0]).join(',');
    if(el.dataset.k!==key){
      el.dataset.k=key;el.innerHTML='';
      roster.forEach(([jid,name])=>{
        const me=jid===myJid,n=me?'Du':name,row=document.createElement('div');row.className='bar-row'+(me?' ich':'');row.dataset.j=jid;
        const kopf=jid==='bot'&&!(typeof soloGeist!=='undefined'&&soloGeist)&&typeof BotFig!=='undefined'&&BotFig.html(BotFig.name(),'laufbot')
          ||'<b style="background:'+colorOf(jid)+'">'+esc((String(n).match(/[\p{L}\p{N}]/u)||['?'])[0].toUpperCase())+'</b><i class="fuss"></i><i class="fuss zwei"></i>';
        row.innerHTML='<div class="bar-name" style="color:'+colorOf(jid)+'">'+esc(n)+'</div>'
          +'<div class="bar-track bahn"><div class="bar-fill" style="background:'+colorOf(jid)
          +';color:'+colorOf(jid)+'"><span class="laeufer">'+kopf+'</span></div></div>'
          +'<div class="bar-num">0</div>';
        if(jid==='bot'&&typeof botMini==='function')botMini(row.querySelector('.bar-name'));
        el.appendChild(row);
      });
    }
    let vorn=0;roster.forEach(([j])=>{const g=this.gOf(j);if(g&&g.c>vorn)vorn=g.c;});
    roster.forEach(([jid])=>{
      const row=el.querySelector('[data-j="'+jid+'"]');if(!row)return;
      const g=this.gOf(jid)||{c:0},c=g.c||0;
      row.querySelector('.bar-fill').style.width=Math.min(100,100*c/RUN_GOAL)+'%';
      row.querySelector('.bar-num').textContent=c;
      row.classList.toggle('angekommen',!!g.d&&!g.ab);
      row.classList.toggle('vorn',vorn>0&&c===vorn);
      row.classList.toggle('heiss',jid===myJid&&this.serie>=5&&!g.d);
      // Bewegung nur bei echtem Fortschritt: Der erste Blick auf einen Stand (Neuladen, Nachzügler) und doppelte Schnappschüsse bleiben still
      const war=this.sah[jid],da=!!g.d&&!g.ab;this.sah[jid]=[c,da];
      if(war&&this.goDone&&c>war[0])this.schritt(row,c-war[0]);
      if(war&&!war[1]&&da&&this.goDone&&war[0]<RUN_GOAL)this.zielband(row,jid);
    });
    this.ueberholt(el);
  },
  // ── Gefühl: Reine Anzeige, nichts davon wartet oder sperrt. Töne macht nur das eigene Kind, die anderen laufen leise. ──
  treffer(auf,fertig){                                  // die gelöste Aufgabe fliegt zum eigenen Läufer, die nächste steht schon da
    const pr=$('run-problem'),n=this.serie,st=RUN_LEITER[Math.min(RUN_LEITER.length-1,n-1)];
    if(!fertig)Klang.fein(n%5===0?'serie':'richtig',{hoehe:Math.pow(2,(n%5===0?0:st)/12),streu:0,ab:0,vol:.85,sonst:()=>Klang.richtig()});
    if(!Regung.geht(pr)||SAFT_RUHIG)return;
    pr.animate([{transform:'translateX(26px) scale(.95)'},{transform:'none'}],{duration:170,easing:'cubic-bezier(.2,.9,.3,1)'});
    $('run-input').animate([{backgroundColor:'#1f8f5f',boxShadow:'0 0 0 5px rgba(61,220,151,.45)'},{}],{duration:360,easing:'ease-out'});
    const r=pr.getBoundingClientRect(),l=document.querySelector('#run-bars .ich .laeufer');if(!l||!r.width)return;const z=l.getBoundingClientRect(),y=r.top-r.height*.12;
    const f=Regung.stueck('font:900 '+Math.round(r.height*.4)+'px/1 var(--mono,monospace);font-style:normal;white-space:nowrap;color:#7df0b8;text-shadow:0 2px 0 #06281a,0 0 12px rgba(61,220,151,.5)',
      [{transform:'translate('+(r.left+r.width/2)+'px,'+y+'px) translate(-50%,-50%)',opacity:.95},{transform:'translate('+(r.left+r.width/2)+'px,'+(y-r.height*.3)+'px) translate(-50%,-50%) scale(1.04)',opacity:1,offset:.3},
       {transform:'translate('+(z.left+z.width/2)+'px,'+(z.top+z.height/2)+'px) translate(-50%,-50%) scale(.22)',opacity:.2}],{duration:430,easing:'cubic-bezier(.4,.1,.5,1)'});
    if(f)f.textContent=auf.text+' = '+auf.ans;
    if(n%5===0&&!fertig)Regung.funken(l,{n:12});
  },
  schritt(row,n){                                       // Läufer spurtet: Füße, Neigung, Staub an der Ferse
    const l=row.querySelector('.laeufer');if(!l||!Regung.geht(l)||SAFT_RUHIG)return;
    row.classList.add('rennt');clearTimeout(row._r);row._r=setTimeout(()=>row.classList.remove('rennt'),460);
    l.animate([{transform:'none'},{transform:'translateY(-14%) rotate('+(8+4*n)+'deg) scale(1.1,.94)',offset:.3},{transform:'translateY(4%) rotate(3deg) scale(.95,1.05)',offset:.75},{transform:'none'}],{duration:440,easing:'ease-out'});
    const m=Regung.mitte(l),b=m.b;
    for(let i=0;i<2+n;i++)Regung.stueck('width:'+b*.26+'px;height:'+b*.26+'px;border-radius:50%;background:rgba(240,190,160,.55)',
      [{transform:'translate('+(m.x-b*.4)+'px,'+(m.y+b*.22)+'px) scale(.5)',opacity:.8},{transform:'translate('+(m.x-b*(.7+i*.3))+'px,'+(m.y+b*(.1-Math.random()*.3))+'px) scale(1.5)',opacity:0}],{duration:320+i*70,easing:'ease-out'});
  },
  ueberholt(el){                                        // nur wer selbst vorbeizieht, sieht und hört es
    const ich=(this.gOf(myJid)||{}).c||0;let an='';
    roster.forEach(([j])=>{if(j===myJid)return;const g=this.gOf(j);if(!g)return;const d=Math.sign(ich-(g.c||0));if(!d)return;
      if(d>0&&this.vorDir[j]<0&&this.goDone)an=j;this.vorDir[j]=d;});
    if(!an||this.done)return;
    const row=el.querySelector('.ich');if(!row)return;
    Klang.fein('vorbei',{start:.09,ab:900});this.melde('Vorbei an '+nameOf(an).replace(/^\P{L}+/u,'')+'!','var(--gold)');Regung.los($('run-msg'),'plopp');Regung.funken(row.querySelector('.laeufer'),{n:8});
  },
  zielband(row,jid){                                    // Zielband reißt, Papier fliegt; der Ton nur beim eigenen Zieleinlauf
    const ich=jid===myJid;if(ich)Klang.fein('ziel',{streu:0,sonst:()=>Klang.punkt()});
    const z=row.querySelector('.bar-track');if(!Regung.geht(z)||SAFT_RUHIG)return;
    const l=row.querySelector('.laeufer');setTimeout(()=>{if(game!==gRun)return;Regung.funken(l,{n:ich?26:12,farben:[colorOf(jid),'#fff','#ffd166'],eckig:true,weite:ich?130:70,dauer:800});},260);
    z.animate([{filter:'brightness(1)'},{filter:'brightness(1.7)'},{filter:'brightness(1)'}],{duration:600,delay:240});
  },
  wind(){                                               // Rückenwind: helle Streifen ziehen über die Tafel
    Klang.fein('wind',{ab:900});const p=$('run-problem');if(!Regung.geht(p)||SAFT_RUHIG)return;const r=p.getBoundingClientRect();
    for(let i=0;i<7;i++){const y=r.top+r.height*(.08+i*.14),b=60+Math.random()*90;
      Regung.stueck('width:'+b+'px;height:3px;border-radius:3px;background:linear-gradient(90deg,transparent,#ffe7a8)',[{transform:'translate('+(r.left-b)+'px,'+y+'px)',opacity:0},{opacity:.9,offset:.3},{transform:'translate('+r.right+'px,'+(y-8)+'px)',opacity:0}],{duration:420+Math.random()*200,delay:i*34,easing:'ease-in-out'});}
  },
  check(){
    if(this.ended||!this.goDone)return;
    const gs=roster.map(([jid])=>this.gOf(jid));
    if(gs.some(g=>!g||!g.d))return;
    this.ended=true;this.ergebnis();
  },
  sekunden(ms){return (ms/1000).toFixed(1).replace('.',',')+' s';},
  ergebnis(){
    $('run-input').disabled=true;$('run-spurt').style.display='none';
    const imZiel=g=>!!g.d&&!g.ab;
    const rank=roster.map(([jid])=>({jid,g:this.gOf(jid)||{c:0,ms:0,d:false}}))
      .sort((a,b)=>imZiel(b.g)-imZiel(a.g)||(imZiel(a.g)?a.g.ms-b.g.ms:(b.g.c||0)-(a.g.c||0)));
    const medals=['🥇','🥈','🥉'];                       // v10.6: ab Platz 4 nummerisch (8 Spieler!)
    const lines=rank.map((x,i)=>(medals[i]||((i+1)+'.'))+' '+(x.jid===myJid?'Du':nameOf(x.jid))
      +': '+(imZiel(x.g)?this.sekunden(x.g.ms):(x.g.c||0)+' von '+RUN_GOAL)).join('\n');
    if((typeof soloAllein!=='undefined'&&soloAllein)){                          // v16.55: allein zählt die Bestzeit (soloWatch bucht sie gleich danach)
      const ms=rank[0].g.ms,alt=soloMem().best.runMs,s=x=>this.sekunden(x);
      showOverlay(!alt||ms<alt?'🎉 Neue Bestzeit!':'🏁 Im Ziel!',RUN_GOAL+' Aufgaben in '+s(ms)+'. '+(!alt?'Dein Geist läuft ab jetzt mit dieser Zeit.':ms<alt?'Vorher: '+s(alt)+'.':'Deine Bestzeit: '+s(alt)+'.'));
      return;}
    const w=rank[0].jid;
    showOverlay(w===myJid?'🏆 Du gewinnst!':'✨ '+nameOf(w)+' gewinnt!',lines,null,{art:w===myJid?'sieg':'andere',gewinner:[w],stand:rank.map(x=>({j:x.jid,t:imZiel(x.g)?this.sekunden(x.g.ms):(x.g.c||0)+' von '+RUN_GOAL}))});
  },
  onLeave(){this.checkRdy();this.renderBars();this.check();},
  destroy(){if(this.raf)cancelAnimationFrame(this.raf);this.raf=0;$('run-ready').style.display='none';$('run-spurt').style.display='none';}
};
bindNumpad('run-pad','run-input',()=>gRun.submit());   // v13.7: eigenes Pad statt iPad-Tastatur
$('run-ready').onclick=()=>gRun.ready();
// Tastenton beim Aufsetzen des Fingers, nicht erst beim Loslassen
$('run-pad').addEventListener('pointerdown',e=>{const b=e.target.closest&&e.target.closest('button');if(!b||$('run-input').disabled)return;
  Klang.fein('taste',{vol:.6,ab:25,hoehe:b.dataset.act?.8:1+(+b.dataset.d-5)*.012,sonst:()=>{}});});

registerGame('run',gRun);
