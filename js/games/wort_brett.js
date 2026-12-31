/* ════════════ WORTJAGD · FELDER EROBERN (Zero 22.12.2026) ══════════════════
   Zweite Spielart (Level 2, L.m=1): Alle sehen dasselbe Brett, vier Kategorien mal sechs Buchstaben. Wer auf ein freies Feld tippt,
   reserviert es für WJB_RES (Rahmen in seiner Farbe läuft ab), schreibt ein Wort und hat das Feld. Danach prüft die Gruppe wie im
   klassischen Spiel. Wer am Ende die meisten Felder hat, gewinnt.
   Erst der Regelkern (wjb…, ohne Bildschirm, _tests/wort_brett_sim.js rechnet damit), dann das Spiel als Erweiterung von gWort.
   Ein Feld: null = frei · {j,b} = reserviert von j bis b · {j,w} = erobert mit Wort w.
   Wünsche reisen als Zustand, nicht als Ereignis: Das Kind sendet seine letzten Züge als Liste [Nummer, Feld, Wort]. So geht auf dem
   ruhigen Weg nichts verloren, auch wenn der Gastgeber zwei Züge auf einmal sieht. Seine Antwort steht in L.q[j] = [Nummer, Stand]. */
const WJB_AB=16101,WJB_SP=6,WJB_KAT=4;                 // ab dieser Fassung (Haupt*1000+Neben) · Buchstaben · Kategorien
const WJB_ZEIT=120000,WJB_RES=15000,WJB_SPERRE=4000;   // Spielzeit · Reservierung · danach darf ein anderes Kind zuerst
const WJB_DA=1,WJB_HAT=2,WJB_WEG=3,WJB_DOPPELT=4,WJB_AUS=5;   // reserviert · erobert · jemand war schneller · Wort steht schon da · Zeit um
function wjbNeu(bu,nk){return {bu,f:Array(bu.length*nk).fill(null),q:{}};}
function wjbBu(L,i){return L.bu[i%L.bu.length];}
function wjbLos(L,j){for(let i=0;i<L.f.length;i++)if(L.f[i]&&L.f[i].j===j&&!L.f[i].w)L.f[i]=null;}   // eigene Reservierung aufgeben
// Ein Zug [n,i,w] des Kindes j. sp merkt sich, wer welches Feld gerade verfallen ließ. Gibt true zurück, wenn sich etwas ändert.
function wjbZug(L,j,z,t,sp){
  if(!Array.isArray(z)||!Number.isInteger(z[0])||!Number.isInteger(z[1])||z[1]<0||z[1]>=L.f.length)return false;
  const [n,i]=z,w=typeof z[2]==='string'?z[2].trim().slice(0,24):'',q=L.q[j]||[0,0];let neu=false;
  if(n<q[0]||n===q[0]&&q[1]!==WJB_DA&&q[1]!==WJB_DOPPELT)return false;
  if(n>q[0]){
    wjbLos(L,j);const frei=!L.f[i]&&!((sp[j+':'+i]||0)>t);
    if(frei)L.f[i]={j,b:t+WJB_RES};L.q[j]=[n,frei?WJB_DA:WJB_WEG];neu=true;if(!frei)return true;
  }
  if(!w||!wjPasst(w,wjbBu(L,i))||!L.f[i]||L.f[i].j!==j||L.f[i].w)return neu;
  const k=wjNorm(w);if(L.f.some(x=>x&&x.w&&wjNorm(x.w)===k)){if(L.q[j][2]!==k){L.q[j]=[n,WJB_DOPPELT,k];neu=true;}return neu;}   // k: Zu jedem abgelehnten Wort genau eine Antwort
  L.f[i]={j,w};L.q[j]=[n,WJB_HAT];return true;
}
// Abgelaufene Reservierungen freigeben. frist(j) = Nachlauf für Wörter, die noch unterwegs sind (ruhiger Weg)
function wjbAblauf(L,t,sp,frist){
  let neu=false;L.f.forEach((x,i)=>{if(!x||x.w||t<x.b+(frist?frist(x.j):0))return;L.f[i]=null;sp[x.j+':'+i]=t+WJB_SPERRE;if(L.q[x.j])L.q[x.j]=[L.q[x.j][0],WJB_AUS];neu=true;});
  return neu;
}
function wjbVoll(L){return L.f.every(x=>x&&x.w);}
// Felder je Kind nach der Prüfung; gestrichene Felder gehören niemandem
function wjbWerten(L,zw,ids){
  const p={},raus=[];ids.forEach(j=>p[j]=0);
  L.f.forEach((x,i)=>{if(!x||!x.w)return;const z=wjZweifler(zw||{},x.j,i,ids);if(ids.length>1&&z*2>=ids.length-1){raus.push(i);return;}p[x.j]=(p[x.j]||0)+1;});
  return {p,raus};
}
// ── Spiel ──
/* Verdeckte Sterne: Unter jedem vierten Feld liegt einer, er zählt WJB_STERN Felder. Erst bei der Auflösung sieht man, wo. Grund: Ohne sie
   gewinnt im Modell ein schwächeres Kind 1 % gegen ein mittleres, im klassischen Spiel 19 %, mit Sternen 13 %. WJB_STERN=1 schaltet sie ab. */
const WJB_STERN=3,WJB_VIELE=5,WJB_SP_VIELE=8;          // ab fünf Kindern acht Buchstaben, sonst ist das Brett nach 45 s voll
const WJ_LEVEL=[{id:'W1',name:'Klassisch',text:'Ein Buchstabe, viele Kategorien',kapitel:'Spielart',ohneSterne:true},
  {id:'W2',name:'Felder erobern',ab:WJB_AB,text:'Tippe auf ein Feld, schreib ein Wort, und es gehört dir.',kapitel:'Spielart',ohneSterne:true}];
function wjbPruefZeit(L){return Math.max(25000,1500*L.f.filter(x=>x&&x.w).length);}
Object.assign(gWort,{
  level:WJ_LEVEL,levelFrei:()=>true,_z:null,_n:0,_sp:null,_sterne:[],
  // Die Levelwahl prüft die Fassung nur vor der ersten Partie; bei „Nochmal“ kann ein altes Gerät dazugekommen sein
  gehtNicht(){
    if(levelNr!==1||!isHost||soloMode)return false;const alt=geraeteZuAlt(WJB_AB);if(!alt.length)return false;
    this.L=null;clearInterval(this.loop);this.loop=0;toast('Dafür '+(alt.length>1?'müssen ':'muss ')+paarNamenListe(alt)+' erst die Arena aktualisieren.',9000);
    setTimeout(()=>{if(game===gWort&&!this.L)publishCtrl({c:'menu'});},0);return true;},
  // ── Gastgeber ──
  bNeu(){
    const L=this.L,n=this.dabei().length,sp=n>=WJB_VIELE?WJB_SP_VIELE:WJB_SP,b=[...WJ_BUCHST];
    for(let i=b.length;i-->1;){const k=Math.floor(Math.random()*(i+1));[b[i],b[k]]=[b[k],b[i]];}
    Object.assign(L,wjbNeu(b.slice(0,sp).sort().join(''),L.kat.length),{r:1,phase:'brett',t:now(),zeit:WJB_ZEIT,antw:null,zw:{},erg:null});
    const frei=L.f.map((_,i)=>i);this._sterne=[];while(this._sterne.length<Math.round(L.f.length/4))this._sterne.push(frei.splice(Math.floor(Math.random()*frei.length),1)[0]);
    this._sp={};this.pub();
  },
  bLeite(L){
    const t=now();let ids=[];try{ids=this.dabei();}catch(e){ids=[myJid];}
    if(L.phase==='brett'||L.phase==='bzu'){
      let neu=false;const q=ids.slice();for(let i=q.length;i-->1;){const k=Math.floor(Math.random()*(i+1));[q[i],q[k]]=[q[k],q[i]];}   // gleichzeitige Tipps: das Los entscheidet, nicht der Sitzplatz
      q.forEach(j=>{try{const b=this.beitrag(j);if(!b||!Array.isArray(b.zug))return;
        b.zug.slice(-4).filter(Array.isArray).sort((x,y)=>x[0]-y[0]).forEach(z=>{if(L.phase==='brett'||(L.q[j]||[0])[0]===z[0])neu=wjbZug(L,j,z,t,this._sp)||neu;});}catch(e){clog('wort brett',e&&e.message);}});
      L.f.forEach((x,i)=>{if(x&&!x.w&&!ids.includes(x.j)){L.f[i]=null;neu=true;}});            // wer geht, hält kein Feld fest
      neu=wjbAblauf(L,t,this._sp,j=>peers[j]&&peers[j].mode==='poll'?4000:700)||neu;
      const offen=L.f.some(x=>x&&!x.w);
      if(L.phase==='brett'){
        const satt=ids.length>0&&t-L.t>3000&&ids.every(j=>{const b=this.beitrag(j);return !!b&&b.fertig===true;})&&!offen;
        if(wjbVoll(L)||satt||t-L.t>=WJB_ZEIT){L.phase='bzu';L.t=t;neu=true;}
      }else if(t-L.t>=1500&&(!offen||t-L.t>=WJ_ZU)){
        L.f=L.f.map(x=>x&&x.w?x:null);L.antw={};ids.forEach(j=>L.antw[j]=[]);L.f.forEach(x=>{if(x)L.antw[x.j]=[];});L.zw={};L.phase='bpruef';L.t=t;neu=true;}
      if(neu)this.pub();return;
    }
    if(L.phase==='bpruef'){
      try{const zw=this.zweifelSammeln(L,ids);if(JSON.stringify(zw)!==JSON.stringify(L.zw)){L.zw=zw;this.pub();}}catch(e){clog('wort brett',e&&e.message);}
      if(t-L.t>wjbPruefZeit(L)||!L.f.some(x=>x)||t-L.t>500&&this.alleOk(ids))this.bWerten(L);
      return;
    }
    if(L.phase==='bauf'&&(t-L.t>L.auf||t-L.t>500&&this.alleOk(ids))){L.phase='ende';this.pub();}
  },
  bWerten(L){
    const ids=Object.keys(L.antw),e=wjbWerten(L,L.zw,ids);e.felder={...e.p};
    this._sterne.forEach(i=>{const x=L.f[i];if(x&&x.w&&!e.raus.includes(i))e.p[x.j]+=WJB_STERN-1;});
    L.st=WJB_STERN>1?this._sterne.slice():[];L.erg=e;L.pkt=e.p;L.phase='bauf';L.auf=11000;L.t=now();this.pub();
  },
  // ── alle ──
  bPhase(L){
    this.regieAus();const ich=orderIds().includes(myJid),w=$('g-wort');w.dataset.ph=L.phase;w.classList.remove('tippt');$('wj-uhr').style.visibility=L.phase==='bzu'?'hidden':'';
    if(this.eigen.ok)this.eigen.ok='';
    if(this.eigen.r!==L.r||L.phase==='brett'){this.eigen={r:L.r,ant:[],fertig:false,zw:[],zug:[]};this.senden();}
    if(L.phase==='brett'){
      this._z=null;this._n=(L.q[myJid]||[0])[0];this._qs='';this._bs=null;this._sek=0;this._info='';this._zahl=L.f.filter(x=>x&&x.j===myJid&&x.w).length;
      $('wj-kopf').textContent='';$('wj-pruef').innerHTML='';$('wj-riese').textContent='';
      $('wj-felder').removeAttribute('data-n');
      $('wj-felder').innerHTML='<form class="wjbein" id="wjb-ein" autocomplete="off"><span id="wjb-was"></span><input type="text" id="wjb-in" maxlength="24" autocomplete="off" autocorrect="off" autocapitalize="words" spellcheck="false" enterkeyhint="done" aria-label="Dein Wort"><button class="btn btn-a" id="wjb-ok">Nehmen</button></form>'+this.bBrett(L);
      $('wjb-ein').onsubmit=e=>{e.preventDefault();this.bOk();};$('wjb-in').oninput=()=>this.bSagt('');
      $('wj-felder').querySelectorAll('.wjbf').forEach(b=>b.onclick=()=>this.bTipp(+b.dataset.i));
      $('wj-fertig').style.display=ich?'':'none';$('wj-fertig').disabled=false;this.bFertigText();
      const i=L.f.findIndex(x=>x&&x.j===myJid&&!x.w);if(i>=0){this._z={n:this._n,i,w:''};this.bEin(L,true);}else this.bEin(L,false);   // neu geladen, während das Feld reserviert ist
      if(this.frisch(L)){this.ton('setzt',{sonst:()=>Klang.countdown(true)});Regung.reihe($('wj-felder').querySelectorAll('.wjbk'),'einflug',35);}
    }else{
      const z=this._z;if(L.phase==='bzu'&&z&&!z.w)this.bNimm(true);
      $('wj-fertig').style.display='none';if($('wjb-in')&&$('wjb-in').blur)$('wjb-in').blur();
      if(L.phase==='bzu'){this._z=null;this.bEin(L,false);this._info='';$('wj-info').textContent=wjbVoll(L)?'Das Brett ist voll!':'✋ Stifte weg!';this.ton('glocke',{sonst:()=>Klang.tipp()});Regung.los($('wj-info'),'plopp');}
    }
    if(L.phase==='bpruef'||L.phase==='bauf'){
      const n=Object.keys(L.antw).length;this._z=null;this._bs=null;$('wj-mit').innerHTML='';
      $('wj-felder').innerHTML=this.bBrett(L);$('wj-felder').querySelectorAll('.wjbf').forEach(b=>b.onclick=()=>this.bZweifel(+b.dataset.i));
      $('wj-pruef').innerHTML=ich?'<button class="btn btn-c" id="wj-weiter">Weiter ▶</button>':'';const w2=$('wj-weiter');if(w2)w2.onclick=()=>{const M=this.leiter();if(!M)return;this.okMelden(M.phase);Klang.tipp();this.bWeiter(M);};
      $('wj-info').innerHTML=L.phase==='bpruef'?(soloMode?'Gelten die Wörter von '+esc(nameOf('bot'))+'? ':'Gelten die Wörter der anderen? ')+'Tippe an, was nicht passt.'+(n>2?' Ab <b>'+Math.ceil((n-1)/2)+'</b> Zweifeln ist ein Feld weg.':''):'Gesamtstand: '+this.bStand(L);
      if(typeof botMini==='function')botMini($('wj-info'));
      if(this.frisch(L)&&L.phase==='bpruef')this.ton('papier',{sonst:()=>{}});
    }
    this.bZeichnen(L);if(L.phase==='bauf')this.bAufloesen(L);
  },
  bFolge(L){
    if(L.phase==='brett'){
      const rest=this.balken(L.t,WJB_ZEIT),h='<b class="wjsek">Noch '+rest+' s</b>';if(h!==this._info){this._info=h;$('wj-info').innerHTML=h;}
      if(rest!==this._sek){if(rest<=5&&rest>0&&this._sek){this.ton('tick',{hoehe:1+(5-rest)*0.06,vol:0.6+(5-rest)*0.1,streu:0,sonst:()=>Klang.countdown(false)});Regung.los($('wj-info').querySelector('.wjsek'),'puls',{dauer:300});}this._sek=rest;}
      this.bAntwort(L);const z=this._z,x=z&&L.f[z.i];
      if(x&&x.j===myJid&&!x.w&&!z.w&&this.zeit()>=x.b)this.bNimm(true);                       // Rahmen abgelaufen: Was schon da steht, zählt noch
    }else if(L.phase!=='bzu')this.balken(L.t,L.phase==='bpruef'?wjbPruefZeit(L):L.auf);
    this.bZeichnen(L);
  },
  // Brett: Kategorien und Buchstaben als Rand, dazu die Felder. --c und --r stellen es quer oder hochkant auf (CSS)
  bBrett(L){
    const n=L.bu.length;return '<div class="wjb" style="--n:'+n+';--k:'+L.kat.length+'">'+[...L.bu].map((b,i)=>'<b class="wjbb" style="--c:'+(i+2)+'">'+b+'</b>').join('')
      +L.kat.map((k,i)=>'<span class="wjbk" style="--r:'+(i+2)+'">'+esc(k)+'</span>').join('')
      +L.f.map((_,i)=>'<button type="button" class="wjbf" data-i="'+i+'" style="--c:'+(i%n+2)+';--r:'+(Math.floor(i/n)+2)+'"></button>').join('')+'</div>';},
  bName(L,i){return L.kat[Math.floor(i/L.bu.length)]+' mit '+wjbBu(L,i);},
  // Nur die Felder anfassen, die sich ändern: Ein Neubau unter dem Finger verschluckte den Tipp
  bZeichnen(L){
    const alle=$('wj-felder').querySelectorAll('.wjbf');if(!alle.length)return;const neu=!this._bs,vor=this._bs||[],ids=L.antw?Object.keys(L.antw):[],auf=L.phase==='bauf',pr=L.phase==='bpruef',z=this._z;
    this._bs=L.f.map((x0,i)=>{
      let x=x0;if(L.phase==='brett'&&z&&z.i===i&&z.w&&(!x||x.j===myJid))x={j:myJid,w:z.w,da:1};else if(L.phase==='brett'&&z&&z.i===i&&!x)x={j:myJid,b:z.ab+WJB_RES,da:1};   // sofort zeigen, die Antwort kommt nach
      let zz=0,mein=false,raus=false;
      if(x&&x.w&&pr){const n1=ids.length-1,k=x.j+':'+i;mein=this.eigen.zw.includes(k);zz=wjZweifler(L.zw||{},x.j,i,ids)+(mein&&!((L.zw||{})[k]||[]).includes(myJid)?1:0);raus=n1>0&&zz*2>=n1;}
      if(auf&&L.erg)raus=L.erg.raus.includes(i);
      const s=!x?'':x.w?[x.j,x.w,zz,mein,raus,L.phase].join('|'):x.j+'|r'+(x.da?'':x.b);if(s===vor[i])return s;
      const el=alle[i],war=vor[i]||'',warRaus=el.classList.contains('raus');
      el.className='wjbf'+(x?x.w?' hat':' res':' frei')+(x&&x.j===myJid?' ich':'')+(raus?' raus':'')+(mein?' an':'')+(x&&x.w&&x.w.length>11?' lang':'')+(pr&&x&&x.w&&x.j!==myJid&&ids.includes(myJid)?' tipp':'');
      if(x)el.style.setProperty('--f',colorOf(x.j));
      el.disabled=L.phase!=='brett'&&!(pr&&x&&x.w&&x.j!==myJid);
      el.setAttribute('aria-label',this.bName(L,i)+(x?x.w?': '+x.w+', '+(x.j===myJid?'du':nameOf(x.j)):', reserviert':', frei'));if(pr)el.setAttribute('aria-pressed',mein);
      el.innerHTML=!x?'':x.w?'<span>'+esc(x.w)+'</span>'+(zz?'<small>'+(raus?'gestrichen':'👎 '+zz+' von '+Math.ceil((ids.length-1)/2))+'</small>':raus?'<small>gestrichen</small>':'')
        :'<svg viewBox="0 0 100 60" preserveAspectRatio="none" aria-hidden="true"><rect x="2" y="2" width="96" height="56" rx="6" pathLength="100" style="animation-duration:'+WJB_RES+'ms;animation-delay:'+Math.min(0,Math.round(x.b-WJB_RES-this.zeit()))+'ms"/></svg><span>'+(x.j===myJid?'Du':esc(nameOf(x.j)))+' …</span>';
      if(!neu&&L.phase==='brett'&&x&&x.w&&!war.includes('|'+x.w+'|')&&x.j!==myJid){this.ton('papier',{vol:0.45,pan:this.seite(el),sonst:()=>{}});Regung.los(el,'plopp');}
      if(!neu&&pr&&raus&&!warRaus){this.ton('strich',{ab:150,pan:this.seite(el),sonst:()=>Klang.tipp()});Regung.los(el,'nein');}
      return s;});
    if(L.phase==='brett'||L.phase==='bzu'){const h=this.bStand(L);if(h!==this._mitSig){this._mitSig=h;$('wj-mit').innerHTML=h;if(typeof botMini==='function')botMini($('wj-mit'));}}
    if(pr||auf)this.bWeiter(L);
  },
  bStand(L){const p={};orderIds().forEach(j=>p[j]=0);if(L.erg)Object.assign(p,L.erg.p);else L.f.forEach(x=>{if(x&&x.w)p[x.j]=(p[x.j]||0)+1;});
    return Object.keys(p).map(j=>({j,p:p[j],d:L.erg?p[j]-((L.erg.felder||{})[j]||0):0})).sort((a,b)=>b.p-a.p).map(x=>'<span class="wjst'+(x.j===myJid?' du':'')+'" data-p="'+x.p+'" data-d="'+x.d+'"><span class="cd" style="background:'+colorOf(x.j)+'"></span> '+(x.j===myJid?'Du':esc(nameOf(x.j)))+' <b>'+x.p+'</b></span>').join('');},
  bWeiter(L){const w=$('wj-weiter');if(!w)return;const mein=this.eigen.ok===L.phase,f=mein?Object.keys(L.antw).filter(j=>j!==myJid&&orderIds().includes(j)&&!(players[j]&&players[j].ok===L.phase)).map(nameOf):[];
    const t=!mein?(L.phase==='bpruef'?'Geprüft ▶':'Zum Ergebnis ▶'):f.length?'Warte auf '+f.slice(0,2).join(', ')+(f.length>2?' und '+(f.length-2)+' mehr':'')+' …':'Weiter …';if(w.textContent!==t)w.textContent=t;w.disabled=mein;},
  // ── Ein Feld nehmen ──
  bTipp(i){
    const L=this.leiter();if(!L||L.phase!=='brett'||!orderIds().includes(myJid))return;const x=L.f[i],z=this._z,el=$('wj-felder').querySelector('.wjbf[data-i="'+i+'"]');
    if(z&&z.i===i&&!z.w){$('wjb-in').focus();return;}
    if(x){Regung.los(el,'nein');this.bSagt(x.w?'':(x.j===myJid?'':nameOf(x.j)+' schreibt hier gerade.'));return;}
    this._z={n:++this._n,i,w:'',ab:this.zeit()};this.eigen.zug=[...this.eigen.zug,[this._n,i,'']].slice(-4);this.eigen.fertig=false;this.bFertigText();this.senden();
    this.ton('papier',{hoehe:1.15,pan:this.seite(el),sonst:()=>Klang.tipp()});this.bEin(L,true);this.bZeichnen(L);
  },
  bEin(L,an){                                          // Eingabe oben: Der Platz ist immer da, damit das Brett nicht springt
    const e=$('wjb-ein'),i=$('wjb-in');if(!e||!i)return;e.classList.toggle('an',an);$('g-wort').classList.toggle('tippt',an);i.disabled=!an;$('wjb-ok').disabled=!an;i.value='';this._sagt='';$('wjb-was').classList.remove('warn');
    $('wjb-was').textContent=an?this.bName(L,this._z.i)+':':'Tippe auf ein freies Feld.';i.placeholder=an?wjbBu(L,this._z.i)+' …':'';if(an)try{i.focus();}catch(x){}else if(i.blur)i.blur();
  },
  bSagt(t){const L=this.leiter(),w=$('wjb-was');if(!L||!w)return;if(!t&&!this._sagt)return;this._sagt=t;w.classList.toggle('warn',!!t);w.textContent=t||(this._z&&!this._z.w?this.bName(L,this._z.i)+':':'Tippe auf ein freies Feld.');if(t)Regung.los($('wjb-ein'),'nein');},
  bOk(){const L=this.leiter(),z=this._z;if(!L||!z||z.w)return;const v=$('wjb-in').value;
    if(!wjPasst(v,wjbBu(L,z.i))){this.bSagt(wjNorm(v)?'Dein Wort muss mit '+wjbBu(L,z.i)+' anfangen.':this.bName(L,z.i)+':');return;}
    if(this.bSchonDa(v)){this.bSagt('„'+v.trim()+'“ steht schon da. Nimm ein anderes.');return;}this.bNimm(false);},
  bSchonDa(v){const L=this.leiter(),k=wjNorm(v);return !!L&&L.f.some(x=>x&&x.w&&wjNorm(x.w)===k);},
  bNimm(knapp){                                        // knapp: Zeit ist um, ein angefangenes Wort ab drei Buchstaben geht noch raus
    const L=this.leiter(),z=this._z;if(!L||!z||z.w)return;const v=$('wjb-in').value.trim();if(knapp&&(wjNorm(v).length<3||!wjPasst(v,wjbBu(L,z.i))))return;
    z.w=v;this.eigen.zug=this.eigen.zug.filter(q=>q[0]!==z.n).concat([[z.n,z.i,v]]).slice(-4);this.senden();this.bEin(L,false);
  },
  // Antwort des Gastgebers auf den letzten Zug
  bAntwort(L){
    const q=L.q[myJid],z=this._z,s=q?q.join():'';if(!q||s===this._qs)return;this._qs=s;if(!z||q[0]!==z.n)return;const el=$('wj-felder').querySelector('.wjbf[data-i="'+z.i+'"]'),x=L.f[z.i];
    if(q[1]===WJB_HAT){this._z=null;this._zahl=L.f.filter(f=>f&&f.w&&f.j===myJid).length;this.ton('wort',{hoehe:WJ_LEITER[Math.max(0,this._zahl-1)%9]*0.9,streu:0,pan:this.seite(el),sonst:()=>Klang.richtig()});Regung.los(el,'plopp');Regung.funken(el,{n:10,farben:[colorOf(myJid),'#fff3c4'],weite:60});return;}
    if(q[1]===WJB_DOPPELT){const w=z.w;z.w='';this.bEin(L,true);$('wjb-in').value=w;this.bSagt('„'+w+'“ steht schon da. Nimm ein anderes.');this._bs[z.i]='?';this.eigen.zug=this.eigen.zug.map(k=>k[0]===z.n?[z.n,z.i,'']:k);this.senden();return;}
    if(q[1]===WJB_WEG||q[1]===WJB_AUS){this._z=null;this._bs[z.i]='?';this.bEin(L,false);this.bSagt(q[1]===WJB_AUS?'Zeit um, das Feld ist wieder frei.':x&&x.j!==myJid?nameOf(x.j)+' war schneller.':'Das Feld ist gerade gesperrt.');this.ton('strich',{sonst:()=>Klang.tipp()});}
  },
  bFertig(){this.eigen.fertig=!this.eigen.fertig;this.senden();this.bFertigText();Klang.tipp();},
  bFertigText(){const f=this.eigen.fertig;$('wj-fertig').classList.toggle('voll',f);$('wj-ftext').textContent=f?'Warte auf die anderen …':'Mir fällt nichts mehr ein';},
  bZweifel(i){
    const L=this.leiter();if(!L||L.phase!=='bpruef'||!L.f[i]||L.f[i].j===myJid)return;const k=L.f[i].j+':'+i,weg=this.eigen.zw.includes(k);
    this.eigen.zw=weg?this.eigen.zw.filter(x=>x!==k):[...this.eigen.zw,k];this.senden();this.ton(weg?'papier':'strich',{sonst:()=>Klang.tipp()});this.bZeichnen(L);
  },
  // Auflösung: Die Sterne unter den Feldern drehen sich einer nach dem anderen um, dann zählt der Stand hoch
  bAufloesen(L){
    const alle=$('wj-felder').querySelectorAll('.wjbf'),st=L.st||[],zeig=i=>{const el=alle[i],x=L.f[i],gilt=x&&!L.erg.raus.includes(i);if(!el)return;el.classList.add('stern');if(!gilt)el.classList.add('leer');const b=document.createElement('i');b.className='wjbs';b.textContent=gilt?'★ '+WJB_STERN:'★';el.appendChild(b);return gilt;};
    if(!this.frisch(L)||SAFT_RUHIG||!Regung.geht(alle[0])){st.forEach(zeig);return;}
    const zahlen=[...$('wj-info').querySelectorAll('.wjst')].map(e=>({e,b:e.querySelector('b'),p:+e.dataset.p,d:+e.dataset.d}));zahlen.forEach(z=>{z.b.textContent=z.p-z.d;});let n=0;const T=420,A=900;
    st.forEach((i,k)=>this.spaeter(A+k*T,()=>{const g=zeig(i),el=alle[i];Regung.los(el,'drehen');
      if(g){this.ton('solo',{hoehe:WJ_LEITER[Math.min(5,n++)]*0.84,streu:0,pan:this.seite(el),sonst:()=>Klang.richtig()});Regung.funken(el,{n:12,farben:['#ffd166','#fff3c4'],weite:70});}
      else this.ton('papier',{pan:this.seite(el),sonst:()=>{}});}));
    this.spaeter(A+st.length*T+200,()=>zahlen.forEach(z=>{if(z.d){Regung.zahl(z.b,z.p-z.d,z.p,{dauer:600});Regung.los(z.e,'puls');}}));
  }
});
/* ── Bot auf dem Brett ── Tempo, Trefferquote und Patzer wie im klassischen Spiel (WJ_BOT). Er kennt nur einen Teil der Felder.
   WJB_LANG streckt sein Tempo: Auf dem Brett zählt jede Sekunde, mit den Zeiten des klassischen Spiels schlug Pieps ein schwächeres Kind in 67 %. */
const WJB_LANG={1:1.45,2:1.2,3:1.35,4:1.1,5:1.15};
function wjbBot(t){
  const m=botMerk,L=gWort.L,B=WJ_BOT[soloStufe]||WJ_BOT[2],F=1000*(WJB_LANG[soloStufe]||1.3),pause=()=>botRnd(B.s[0]*F,B.s[1]*F),k=L.gen+'.b';
  const sag=()=>botUp({id:'wort',gen:L.gen,r:L.r,ant:[],zug:m.bZug,fertig:!!m.bFertig,zw:m.wZw,ok:m.wOk});
  const von=i=>WJ_LEX[L.kat[Math.floor(i/L.bu.length)]].split(' ').filter(w=>wjPasst(w,wjbBu(L,i))&&!L.f.some(x=>x&&x.w&&wjNorm(x.w)===wjNorm(w))),wahl=a=>a[Math.floor(Math.random()*a.length)];
  if(m.wR!==k){Object.assign(m,{wR:k,bZug:[],bN:0,bFertig:false,wZw:[],wOk:'',bWill:null,bKennt:L.f.map(()=>Math.random()<B.trifft),wNext:t+pause()});sag();return;}
  if(L.phase==='brett'){
    if(t<m.wNext)return;
    if(m.bWill){const [n,i,w]=m.bWill;m.bZug=[[n,i,w]];m.bWill=null;m.wNext=t+pause()*0.7;sag();return;}
    const frei=L.f.map((x,i)=>!x&&m.bKennt[i]&&von(i).length?i:-1).filter(i=>i>=0);
    if(!frei.length){if(!m.bFertig){m.bFertig=true;sag();}m.wNext=t+1000;return;}
    const i=wahl(frei),kat=L.kat[Math.floor(i/L.bu.length)],falsch=Math.random()<B.patzt?[].concat(...WJ_KAT.map(x=>WJ_LEX[x].split(' '))).filter(w=>wjPasst(w,wjbBu(L,i))&&wjFremd(w,kat)):[];
    m.bFertig=false;m.bWill=[++m.bN,i,falsch.length?wahl(falsch):wahl(von(i))];m.bZug=[[m.bN,i,'']];m.wNext=t+pause()*0.3;sag();return;}
  if(L.phase==='bpruef'){
    if(m.wPr!==k){m.wPr=k;m.wNext=t+botRnd(1500,2800);return;}if(m.wOk==='bpruef'||t<m.wNext)return;
    m.wZw=L.f.map((x,i)=>x&&x.w&&x.j===myJid&&(wjUnsinn(x.w)||wjFremd(x.w,L.kat[Math.floor(i/L.bu.length)]))?myJid+':'+i:'').filter(Boolean);m.wOk='bpruef';sag();return;}
  if(L.phase==='bauf'&&m.wOk!=='bauf'){m.wOk='bauf';sag();}
}
