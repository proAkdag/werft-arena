/* ════════════ LEUCHTFEUER · SIGNALKETTE (Runde 2 Teil C, 22.12.2026) ═══════
   Zero, gewählt: „Signalkette“. Die Kinder bauen das Muster selbst: reihum hängt eines eine Boje an.
   Niemand schaut nur zu: In jedem Schritt tippen ALLE die ganze Kette zugleich nach, jedes auf seinem Gerät. Wer an der Reihe ist,
   hängt am Ende seiner Wiederholung eine Boje an. Ein Fehler kostet nur das eigene Licht (drei hat jedes Kind), die Kette reißt nie.
   Wer kein Licht mehr hat, tippt und baut weiter mit.
   Ab fünf Kindern zwei Ketten, damit jedes öfter anhängt. Ist eine Kette entschieden, baut sie ohne Einsatz weiter, bis auch die andere fertig ist.
   Stand (Host, publishG): {id,gen,r:1,phase:'kette',k:[Kette,…]} · Kette K siehe ketteNeu · Gast meldet {id,gen,r:0,k:Kette,s:Schritt,e:0|1,n:Boje}. */
const LK_LICHTER=3,LK_ENDE=14,LK_ZWEI=5;                // Lichter je Kind · längste Kette · ab so vielen Kindern zwei Ketten
const LK_NAMEN=['Kette Nord','Kette Süd'];
// K: ids Reihenfolge · f Kette · s Schritt · b wer anhängt · li Lichter · m verpasste Schritte in Folge · d wem im letzten Schritt ein Licht ausging
//    von wer welche Boje anhängte · aus Sieger, sobald entschieden · t Beginn des Schritts
function ketteNeu(ids){const K={ids:ids.slice(),f:[],von:[],s:1,b:ids[0],li:{},m:{},d:{},aus:null,t:0};
  ids.forEach(j=>{K.li[j]=LK_LICHTER;K.m[j]=0;});return K;}
// Kinder mischen und auf ein oder zwei Ketten verteilen (5 = 3 + 2, 6 = 3 + 3, 7 = 4 + 3, 8 = 4 + 4)
function kettenTeilen(ids,rnd){
  const a=ids.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor((rnd||Math.random)()*(i+1));[a[i],a[j]]=[a[j],a[i]];}
  if(a.length<LK_ZWEI)return [ketteNeu(a)];const h=Math.ceil(a.length/2);return [ketteNeu(a.slice(0,h)),ketteNeu(a.slice(h))];}
// Welche Boje darf nicht angehängt werden? Dreimal dieselbe hintereinander wäre nur noch Zählen. −1 = alle erlaubt
const ketteSperre=f=>{const n=f.length;return n>1&&f[n-1]===f[n-2]?f[n-1]:-1;};
// Einen Schritt auswerten. erg {jid:{e:0 richtig|1 Fehler}}, fehlt eines, hat das Kind den Schritt verpasst. n = angehängte Boje (oder −1: das Meer wählt)
function ketteSchritt(K,erg,n,rnd){
  const lang=K.f.length,vorher=K.ids.filter(j=>K.li[j]>0);K.d={};
  K.ids.forEach(j=>{const e=erg[j];K.m[j]=e||!lang&&j!==K.b?0:K.m[j]+1;   // im ersten Schritt hat nur K.b etwas zu tun, sein Schweigen zählt mit
    if(!K.aus&&lang&&(!e||e.e)&&K.li[j]>0){K.li[j]--;K.d[j]=1;}});
  const zu=ketteSperre(K.f);if(!(n>=0&&n<5)||n===zu){do n=Math.floor((rnd||Math.random)()*5);while(n===zu);K.von.push('');}else K.von.push(K.b);
  K.f.push(n);
  if(!K.aus){const an=K.ids.filter(j=>K.li[j]>0);
    if(K.ids.length>1&&an.length<2||!an.length)K.aus=an.length?an:vorher;           // gehen die letzten zugleich aus, gewinnen sie zusammen
    else if(K.f.length>LK_ENDE){const m=Math.max(...an.map(j=>K.li[j]));K.aus=an.filter(j=>K.li[j]===m);}}
  K.s++;K.b=K.ids[(K.ids.indexOf(K.b)+1)%K.ids.length];
  return K;
}
/*KERN-ENDE*/

const lkZeigeMs=n=>n?1000:300,lkFristMs=n=>4000+n*1300,LK_BAU=6000;   // neues Zeichen zeigen · Zeit für die Kette · Zeit zum Anhängen
const LK_BOT=[null,{k:5.5,ms:[700,1500]},{k:7,ms:[900,1800]},{k:7.8,ms:[200,700]},{k:9,ms:[400,900]},{k:10.2,ms:[300,800]}];   // Merkspanne und Bedenkzeit je Gegner
const LK_LATERNE='<svg viewBox="0 0 40 52" aria-hidden="true"><path class="g" d="M20 2v6M11 12h18l3 6H8z"/><rect class="g" x="8" y="44" width="24" height="5" rx="2"/><rect class="s" x="11" y="18" width="18" height="26" rx="4"/><path class="f" d="M20 23c5 6 5 9 5 11a5 5 0 0 1-10 0c0-3 3-5 5-11z"/></svg>';
// Ablauf der Spielart. Zeichnet und klingt über gLeucht (Bojen, Punkte, Frist, Nachricht), hat aber eine eigene Runde: den Schritt der Kette.
const LK={
  key:'',kann:0,fehler:0,neu:-1,meins:null,ki:-1,gen:0,genAb:-1,zu:false,wach:0,botWer:'',botAb:0,li:3,
  start(){this.key='';this.kann=0;this.meins=null;this.ki=-1;this.gen=0;this.zu=false;this.wach=0;this.botWer='';this.li=LK_LICHTER;},
  an(L){return !!L&&(L.phase==='kette'||L.phase==='kende');},
  // ── Gastgeber ──
  los(){const G=gLeucht;G.gen++;const t=now(),k=kettenTeilen(orderIds());k.forEach(K=>K.t=t+1200);
    G.L={id:'leucht',gen:G.gen,r:1,phase:'kette',k,t};publishG({...G.L});},
  meldung(j,i,s){if(j===myJid)return this.meins&&this.meins.k===i&&this.meins.s===s?this.meins:null;
    const g=players[j],L=gLeucht.leiter();return g&&L&&g.id==='leucht'&&g.gen===L.gen&&g.k===i&&g.s===s?g:null;},
  leute(L){                                            // Wer geht, verschwindet aus seiner Kette; wer kommt, steigt mit einem Licht in die kleinere ein
    const da=orderIds();let neu=false;
    L.k.forEach(K=>{const weg=K.ids.filter(j=>!da.includes(j));if(!weg.length)return;neu=true;
      while(weg.includes(K.b)&&weg.length<K.ids.length)K.b=K.ids[(K.ids.indexOf(K.b)+1)%K.ids.length];
      K.ids=K.ids.filter(j=>da.includes(j));if(K.aus)K.aus=K.aus.filter(j=>da.includes(j));});
    if(L.k.length>1){const e=L.k.findIndex(K=>!K.ids.length||K.ids.length<2&&!K.aus);   // allein in der Kette: zu den anderen, das eigene Licht kommt mit
      if(e>=0){const A=L.k[e],Z=L.k[1-e];A.ids.forEach(j=>{Z.ids.push(j);Z.li[j]=A.li[j];Z.m[j]=0;});L.k=[Z];neu=true;}}
    da.forEach(j=>{if(L.k.some(K=>K.ids.includes(j)))return;const K=L.k.slice().sort((a,b)=>a.ids.length-b.ids.length)[0];K.ids.push(j);K.li[j]=1;K.m[j]=0;neu=true;});
    L.k.forEach(K=>{const an=K.ids.filter(j=>K.li[j]>0);if(!K.aus&&K.f.length&&K.ids.length>1&&an.length===1)K.aus=an;});
    return neu;},
  leite(){
    const L=gLeucht.L,t=now();if(L.phase!=='kette')return;
    if(L.fertig){if(t-L.fertig>3200){L.phase='kende';publishG({...L});}return;}
    if(soloMode)this.bot(L,t);
    let neu=this.leute(L);
    L.k.forEach((K,i)=>{if(L.fertig||t<K.t)return;
      const n=K.f.length,erg={};K.ids.forEach(j=>{const m=this.meldung(j,i,K.s);if(m)erg[j]={e:m.e?1:0};});
      // Wer zweimal nichts gemeldet hat, schläft: Auf ihn wartet niemand, bis er wieder tippt. Im ersten Schritt hat nur eines etwas zu tun
      const wer=n?K.ids.filter(j=>K.m[j]<2||erg[j]||(players[j]&&players[j].w===K.s&&players[j].gen===L.gen)):[K.b],alle=wer.length&&wer.every(j=>erg[j]);
      if(!alle&&t-K.t<lkZeigeMs(n)+lkFristMs(n)+LK_BAU+(pollPeerCount()>0?9000:3000))return;
      const m=this.meldung(K.b,i,K.s);ketteSchritt(K,erg,m?m.n:-1);K.t=t;neu=true;
      if(L.k.every(x=>x.aus))L.fertig=t;});
    if(neu)publishG({...L});
  },
  bot(L,t){                                            // meldet wie ein Kind: Merkspanne statt Allwissen, hängt auch an
    const i=L.k.findIndex(K=>K.ids.includes('bot'));if(i<0)return;const K=L.k[i],P=LK_BOT[soloStufe]||LK_BOT[2],n=K.f.length,wer=L.gen+'.'+K.s;
    if(this.botWer!==wer){this.botWer=wer;this.botAb=K.t+lkZeigeMs(n)+n*430+botRnd(...P.ms)+(K.b==='bot'?900:0);}
    if(t<this.botAb||this.meldung('bot',i,K.s))return;
    let b=Math.floor(Math.random()*5);if(soloStufe===1&&n&&Math.random()<.4)b=K.f[n-1];   // Pieps mag dieselbe Boje noch einmal
    botUp({id:'leucht',gen:L.gen,r:0,k:i,s:K.s,e:Math.random()<lkKann(P.k,n)?0:1,n:b});},
  // ── jedes Gerät ──
  folgen(L){
    const G=gLeucht;if(L.phase==='kende'&&L.gen===this.genAb)return;
    if(this.gen!==L.gen){const g=L.gen;this.start();this.gen=g;}
    const i=L.k.findIndex(K=>K.ids.includes(myJid)),K=L.k[i];
    this.stand(L,i);
    if(L.phase==='kende'){this.genAb=L.gen;this.ende(L,i);return;}
    if(!K){G.sag('Gleich bist du dabei …');return;}
    if(L.fertig){if(!this.zu){this.zu=true;this.schluss(L,i);}return;}
    const key=L.gen+'.'+i+'.'+K.s;if(key===this.key)return;
    if(this.ki!==i){this.ki=i;this.kann=0;}
    this.key=key;this.schritt(L,K,i);
  },
  schritt(L,K,i){
    const G=gLeucht,n=K.f.length,von=K.von[n-1],ich=K.b===myJid;
    G.clearTimers();G.bojenAus();G.r=0;G.phase='zeigen';G.folge=K.f.slice();G.eingaben=[];G.sperre=0;this.fehler=0;this.neu=-1;
    G.setBojenAktiv(false);G.frist(0);G.licht(0);$('lf-dots').innerHTML='';
    $('lf-runde').textContent=(L.k.length>1?LK_NAMEN[i]+', ':'')+(K.aus?'Zugabe, ':'')+(n===1?'1 Boje':n?n+' Bojen':'Signalkette');
    const li=K.li[myJid]|0,aus=!!K.d[myJid]&&li<this.li;this.li=li;this.unten(K,aus);
    if(aus)lfKlang('licht_aus',{vol:.6});
    if(!n){G.later(()=>{if(ich)this.anhaengen(K);else{G.phase='warten';G.sag(this.name(K.b)+' legt die erste Boje.');}},300);return;}
    G.sag(aus?(li?'Ein Licht ist aus. '+(li===1?'Eines brennt':'Zwei brennen')+' noch.':'Dein Licht ist aus. Du baust weiter mit!')+'\nSchau, die nächste Boje!'
      :von===myJid?'Deine Boje hängt!':von?this.name(von)+' hängt eine Boje an.':'Das Meer spült eine Boje an.');
    const ab=n-this.kann===1?n-1:0,takt=ab?0:Math.max(260,440-n*14);this.kann=n;   // kennt das Gerät die Kette nicht (neu geladen, umgestiegen), kommt sie ganz
    for(let k=ab;k<n;k++)G.later(()=>G.leuchteBoje(K.f[k],Math.min(420,takt?takt*.7:420),true),320+(k-ab)*takt);
    G.later(()=>{G.phase='tippen';G.setBojenAktiv(true);this.punkte();G.frist(lkFristMs(n));
      G.sag(ich?'Tippe die Kette nach. Danach hängst du eine an!':n===1?'Tippe sie nach!':'Jetzt die ganze Kette, von vorn!','plopp');if(ich)lfKlang('du',{vol:.5,streu:0});
      G.later(()=>{if(G.phase==='tippen'){this.fehler=1;if(ich)this.anhaengen(K);else this.abgeben(-1);}},lkFristMs(n));},lkZeigeMs(n)+(n-1-ab)*takt);
  },
  name:j=>j===myJid?'Du':nameOf(j),
  tippe(id){
    const G=gLeucht,L=G.leiter(),K=L&&L.k&&L.k[this.ki];if(!K||performance.now()<G.sperre)return;
    if(G.phase==='anhaengen'){
      if(id===ketteSperre(K.f)){G.sag('Dreimal dieselbe geht nicht. Nimm eine andere!');if(lfRegt())Regung.los(G.boje(id),'nein');return;}
      G.leuchteBoje(id,420,true);lfKlang('kette',{vol:.6,start:.09});if(lfRegt())Regung.funken(G.boje(id),{farben:['#ffd166',LF_BOJEN[id].col],n:14});this.abgeben(id);return;}
    if(G.phase!=='tippen')return;
    if((K.m[myJid]|0)>1&&this.wach!==K.s&&!isHost){this.wach=K.s;publishG({id:'leucht',gen:L.gen,r:0,w:K.s});}   // war weggenickt: ab jetzt wartet die Kette wieder
    const x=G.eingaben.length,soll=G.folge[x];G.eingaben.push(id);
    if(id===soll){G.leuchteBoje(id,260,true);if(lfRegt()&&!Saft.sparsam)Regung.funken(G.boje(id),{farben:[LF_BOJEN[id].col,'#ffffff'],n:5,dauer:380});}
    else{this.fehler=1;G.sperre=performance.now()+LF_SPERRE;lfKlang('blubb',{vol:.6,ab:0},()=>Klang.daneben());G.daneben(id);G.wellen(G.boje(id),'#9fd3ff');
      const h=G.boje(soll);if(h){h.classList.add('hilfe');G.later(()=>h.classList.remove('hilfe'),600);}}
    this.punkte();G.licht(G.eingaben.filter((e,k)=>e===G.folge[k]).length/G.folge.length);
    if(x+1===G.folge.length){if(K.b===myJid)this.anhaengen(K);else this.abgeben(-1);}
  },
  anhaengen(K){
    const G=gLeucht;G.phase='anhaengen';G.sperre=performance.now()+(K.f.length?250:0);G.setBojenAktiv(true);this.punkte();G.frist(LK_BAU-500);
    G.sag(K.f.length?'Häng eine Boje an!':'Du legst die erste Boje!','plopp');if(!K.f.length)lfKlang('du',{vol:.5,streu:0});
    if(lfRegt())Regung.reihe(document.querySelectorAll('#lf-bojen .lf-boje'),'huepf',45,{dauer:300});
    const key=this.key;G.later(()=>{if(G.phase==='anhaengen'&&this.key===key)this.abgeben(-1);},LK_BAU-500);
  },
  punkte(){                                            // je Boje der Kette ein Punkt, beim Anhängen einer mit Pluszeichen dazu
    const G=gLeucht,d=$('lf-dots');G.punkteZeigen(-1);if(G.phase==='anhaengen')d.innerHTML+='<span class="lf-dot lk-plus">+</span>';
    const e=d.children&&d.children[G.phase==='anhaengen'?G.folge.length:G.eingaben.length-1];if(e&&lfRegt())Regung.los(e,'plopp',{dauer:220});},
  abgeben(n){
    const G=gLeucht,L=G.leiter(),K=L.k[this.ki],lang=K.f.length;G.phase='warten';G.setBojenAktiv(false);G.frist(0);
    this.meins={k:this.ki,s:K.s,e:this.fehler,n};
    if(!isHost)publishG({id:'leucht',gen:L.gen,r:0,...this.meins});
    const rest=K.ids.length>1?(K.b!==myJid?'\n'+this.name(K.b)+' ist mit Anhängen dran.':'\nGleich zeigt sie sich allen.'):'';
    if(lang){G.sag((this.fehler?'Fast! Weiter geht es.':lang>7?'Wahnsinn, die ganze Kette!':'Ganze Kette richtig!')+rest);
      if(!this.fehler)lfKlang('punkte',{vol:.45,hoehe:Math.min(1.5,.9+lang*.04),streu:0});}
    else G.sag('Die Kette beginnt!');
    this.stand(L,this.ki);
  },
  // unten: die eigenen drei Laternen und wer als Nächstes anhängt
  unten(K,aus){
    const li=K.li[myJid]|0,v=K.ids.indexOf(K.b),reihe=K.ids.map((_,k)=>K.ids[(v+k)%K.ids.length]);
    $('lf-erg').innerHTML='<div class="lk-lichter" role="img" aria-label="'+li+' von '+LK_LICHTER+' Lichtern">'+[0,1,2].map(k=>'<span class="lk-lat'+(k<li?' an':'')+(aus&&k===li?' eben':'')+'">'+LK_LATERNE+'</span>').join('')+'</div>'
      +'<div class="lk-reihe"><span>Anhängen:</span>'+reihe.map((j,k)=>'<span class="lk-wer'+(k?'':' dran')+'"><span class="cd" style="background:'+colorOf(j)+'"></span>'+(j===myJid?'Du':esc(nameOf(j)))+'</span>').join('')+'</div>'
      +(K.f.length<3?'<div class="lk-regel">Ein Fehler löscht eines deiner Lichter. Wer das letzte hält, gewinnt!</div>':'');
  },
  stand(L,i){                                          // Namen mit Lichtern, die eigene Kette zuerst; ab fünf Kindern je Kette eine Zeile
    const G=gLeucht,ks=L.k.map((K,k)=>({K,k})).sort((a,b)=>(b.k===i)-(a.k===i));
    const h=ks.map(({K,k},z)=>K.ids.map(j=>{const l=K.li[j]|0,ok=!L.fertig&&this.meldung(j,k,K.s);
      return '<span class="chip'+(ok?' fertig':'')+(z?' lk-andere':'')+'"'+(ks.length>1?' style="grid-row:'+(z+1)+'"':'')+'><span class="cd" style="background:'+colorOf(j)+'"></span><span class="nmk">'+(j===myJid?'Du':esc(nameOf(j)))
        +'</span><b class="lk-li" aria-label="'+l+' Lichter">'+[0,1,2].map(x=>'<i'+(x<l?' class="an"':'')+'></i>').join('')+'</b></span>';}).join('')).join('');
    if(h!==G._stand){G._stand=h;$('lf-stand').innerHTML=h;}
  },
  liste(js){const n=js.map(j=>this.name(j));return n.length>1?n.slice(0,-1).join(', ')+' und '+n[n.length-1]:n[0]||'';},
  schluss(L,i){                                        // kurz innehalten: beide Ketten liegen offen da, die eigene leuchtet noch einmal durch
    const G=gLeucht,K=L.k[i];G.clearTimers();G.bojenAus();G.phase='auf';G.setBojenAktiv(false);G.frist(0);G.licht(1);$('lf-dots').innerHTML='';
    $('lf-runde').textContent=K.f.length-1+' Bojen gemerkt';G.sag((K.aus.includes(myJid)?K.aus.length>1?'Ihr haltet':'Du hältst':this.liste(K.aus)+(K.aus.length>1?' halten':' hält'))+' das letzte Licht!','plopp');
    $('lf-erg').innerHTML=L.k.map((X,k)=>'<div class="lk-band">'+(L.k.length>1?'<span>'+LK_NAMEN[k]+'</span>':'')+X.f.slice(0,-1).map((b,n)=>'<span class="lf-chip" style="color:'+LF_BOJEN[b].col+'" aria-label="'+LF_BOJEN[b].name+'">'+LF_BOJEN[b].svg
      +'<i style="background:'+(X.von[n]?colorOf(X.von[n]):'#8fa3c4')+'"></i></span>').join('')+'</div>').join('')+'<div class="lk-reihe">Der Farbpunkt zeigt, wer die Boje angehängt hat.</div>';
    if(lfRegt()&&$('lf-erg').querySelectorAll)Regung.reihe($('lf-erg').querySelectorAll('.lf-chip'),'einflug',45);
    G.folge=K.f.slice(0,-1);G.feiern();
  },
  ende(L,i){
    const G=gLeucht;G.phase='ende';G.setBojenAktiv(false);const K=L.k[i]||L.k[0],w=K.aus||[],ich=w.includes(myJid);
    const sub=L.k.map((X,k)=>(L.k.length>1?LK_NAMEN[k]+': ':'')+(X.f.length-1)+' Bojen gemerkt'+(X===K?'':', '+this.liste(X.aus||[])+((X.aus||[]).length>1?' halten':(X.aus||[])[0]===myJid?' hältst':' hält')+' das letzte Licht')).join('. ')+'.';
    const alle=[].concat(...L.k.map(X=>X.aus||[]));
    setTimeout(()=>{if(game!==G)return;
      showOverlay(ich?w.length>1?'🏆 Zusammen haltet ihr das letzte Licht!':'🏆 Du hältst das letzte Licht!':'✨ '+this.liste(w)+(w.length>1?' halten':' hält')+' das letzte Licht!',(ich&&w.length>1?this.liste(w)+'. ':'')+sub,null,{art:ich?w.includes('bot')?'gleich':'sieg':'andere',gewinner:alle});},300);
  }
};
const lkKann=(k,n)=>n?.985/(1+Math.exp((n-k)/.9)):1;   // Merkmodell der Gegner, dasselbe wie in leucht_kette_sim.js
