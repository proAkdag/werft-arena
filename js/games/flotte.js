/* ════════════ SPIEL · FLOTTENJAGD (2 · duell-fähig · ruhiger Weg reicht) ══════
   v16.11 (Zero 12.12.: „ja weiter“ zu den neuen Spielen, PLAN_ARENA_V16 Teil 3).
   8×8-Meer, Flotte 4·3·3·2·2 (Schiffe berühren sich nicht, auch nicht schräg).
   GEHEIMNIS: Die eigenen Schiffe verlassen NIE das eigene Gerät. Jeder sendet nur
     s = eigene Schüsse [{n,i}] (n = laufende Schussnummer im Spiel)
     a = Antworten auf die Schüsse des Gegners ('w' Wasser · 't' Treffer ·
         'v'+Felder bei versenkt — erst dann wird ein Schiff sichtbar).
   Wer dran ist, rechnet jedes Gerät gleich aus der Schussfolge nach
   (flotteLage): Wasser → Wechsel, Treffer → nochmal; offene Antwort → warten.
   Rundennummer = spielGen() (gemeinsam), Startrecht wechselt je Runde.
   22.12.2026: Rand versenkter Schiffe ist gesperrt (flLeer), nächster Schuss vormerkbar, Aufstellen mit dem Finger, Restschiffe als Leiste,
   Neuladen behält die Flotte (merken/wiederholen). Regeln, Zugrecht und Pakete sind unverändert, ältere Fassungen spielen mit.
   Selbst setzen (Zero 22.12.: „Schiffe am Anfang selber setzen können“): Das Meer ist am Anfang leer, die Schiffe liegen im Hafen daneben.
   Ein Schiff im Hafen ist in flotte[] ein leeres Feld []. Zeiten: FL_STELL zum Aufstellen, FL_ZUG je Schuss, allein gegen den Bot keine. */
const FL_N=8,FL_SCHIFFE=[4,3,3,2,2],FL_STELL=60000,FL_ZUG=30000;
// Bilder von Codex (v16.21): Schiffsbild je Länge, für senkrechte Schiffe einmal gedreht und gemerkt
const flBildCache={};
function flSchiffUrl(L,quer){const n='fl_schiff_'+Math.min(4,Math.max(2,L));if(quer)return Bild.src(n);
  const k=n+'_hoch';if(flBildCache[k])return flBildCache[k];const i=Bild.img(n);if(!i)return '';
  const c=document.createElement('canvas');c.width=i.naturalHeight;c.height=i.naturalWidth;const x=c.getContext('2d');
  x.translate(c.width/2,c.height/2);x.rotate(Math.PI/2);x.drawImage(i,-i.naturalWidth/2,-i.naturalHeight/2);
  return flBildCache[k]=c.toDataURL();}
function flBildVars(b){b.style.setProperty('--fl-w','url('+Bild.src('fl_wasser')+')');b.style.setProperty('--fl-p','url('+Bild.src('fl_platsch')+')');
  b.style.setProperty('--fl-t','url('+Bild.src('fl_treffer')+')');b.classList.add('mitbild');}
function flotteSetzen(fest){                           // zufällige Flotte, Schiffe berühren sich nicht; fest = schon gesetzte Schiffe bleiben ([] = fehlt)
  for(let versuch=0;versuch<500;versuch++){
    const belegt=new Set(),sperre=new Set(),flotte=[];let ok=true;
    if(fest)fest.flat().forEach(z=>{sperre.add(z);flNachbarn(z,true).forEach(n=>sperre.add(n));});
    for(const [nr,L] of FL_SCHIFFE.entries()){
      if(fest&&fest[nr].length){flotte.push(fest[nr]);continue;}
      let gesetzt=false;
      for(let k=0;k<200&&!gesetzt;k++){
        const wa=Math.random()<.5,r=Math.floor(Math.random()*(wa?FL_N:FL_N-L+1)),c=Math.floor(Math.random()*(wa?FL_N-L+1:FL_N));
        const zellen=[];for(let j=0;j<L;j++)zellen.push(wa?r*FL_N+c+j:(r+j)*FL_N+c);
        if(zellen.some(z=>sperre.has(z)))continue;
        zellen.forEach(z=>{belegt.add(z);const zr=Math.floor(z/FL_N),zc=z%FL_N;
          for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++){const rr=zr+dr,cc=zc+dc;
            if(rr>=0&&rr<FL_N&&cc>=0&&cc<FL_N)sperre.add(rr*FL_N+cc);}});
        flotte.push(zellen);gesetzt=true;
      }
      if(!gesetzt){ok=false;break;}
    }
    if(ok)return flotte;
  }
  return null;
}
// Antwort des Besitzers auf einen Schuss: alle bisherigen Schussfelder des Gegners + das neue
function flotteAntwort(flotte,felder,i){
  const schiff=flotte.find(z=>z.includes(i));
  if(!schiff)return 'w';
  const getroffen=new Set(felder);getroffen.add(i);
  return schiff.every(z=>getroffen.has(z))?'v'+schiff.join('.'):'t';
}
// Wer ist dran? sA/sB Schüsse von A/B, aA/aB Antworten VON A/B auf die Schüsse des anderen.
function flotteLage(sA,aB,sB,aA,startA){
  const alle=[...sA.map((x,k)=>({...x,wer:'A',ant:aB[k]})),...sB.map((x,k)=>({...x,wer:'B',ant:aA[k]}))]
    .sort((p,q)=>p.n-q.n);
  let dran=startA?'A':'B';
  for(const x of alle){
    if(x.wer!==dran)continue;                          // ungültiger Schuss (sollte nie vorkommen) → überspringen
    if(x.ant===undefined)return {dran:null,n:alle.length};
    if(x.ant==='w')dran=dran==='A'?'B':'A';
  }
  return {dran,n:alle.length};
}
const flNachbarn=(i,acht)=>{const o=[],r=Math.floor(i/FL_N),c=i%FL_N;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)
  if((a||b)&&(acht||!a||!b)&&r+a>=0&&r+a<FL_N&&c+b>=0&&c+b<FL_N)o.push((r+a)*FL_N+c+b);return o;};
const flSchiffeVon=antw=>(antw||[]).filter(a=>a&&a[0]==='v').map(a=>a.slice(1).split('.').map(Number));   // versenkte Schiffe aus den Antworten
// Schiffe berühren sich nie: rund um ein versenktes Schiff ist sicher Wasser. Rechnet jedes Gerät für sich, nichts davon geht über die Leitung.
function flLeer(antw){const v=flSchiffeVon(antw),weg=new Set(v.flat()),leer=new Set();
  v.forEach(z=>z.forEach(i=>flNachbarn(i,true).forEach(n=>{if(!weg.has(n))leer.add(n);})));return leer;}
/* Schusswahl für einen Bot (rein): schuesse = Felder, antw = Antworten darauf, klug 0…1. Jagt einen Treffer in seiner Linie weiter, lässt den
   Rand versenkter Schiffe aus und sucht sonst im Schachbrett. Abgestimmt auf die Siegquoten von v16.98 (_tests/flotte_sim.js). */
function flBotWahl(schuesse,antw,klug){
  const weg=new Set(schuesse),v=flSchiffeVon(antw),tot=new Set(v.flat());flLeer(antw).forEach(i=>weg.add(i));
  const frei=[];for(let i=0;i<FL_N*FL_N;i++)if(!weg.has(i))frei.push(i);
  const offen=schuesse.filter((i,k)=>antw[k]==='t'&&!tot.has(i)),wuerfel=l=>l[Math.floor(Math.random()*l.length)];
  if(offen.length&&Math.random()<klug){
    let w=offen.flatMap(i=>flNachbarn(i)).filter(i=>!weg.has(i));
    if(offen.length>1){const quer=Math.abs(offen[0]-offen[1])<FL_N,l=w.filter(i=>offen.some(o=>Math.abs(o-i)===(quer?1:FL_N)));if(l.length)w=l;}
    if(w.length)return wuerfel(w);}
  if(Math.random()>=klug)return wuerfel(frei);
  const f=frei.filter(i=>(Math.floor(i/FL_N)+i%FL_N)%2===0);return wuerfel(f.length?f:frei);
}
// ── Aufstellen mit dem Finger (rein): passt das Schiff k auf die Felder z, ohne ein anderes zu berühren? ──
function flPasst(flotte,k,z){const andere=new Set(flotte.filter((_,j)=>j!==k).flat());
  return z.every(i=>!andere.has(i)&&!flNachbarn(i,true).some(n=>andere.has(n)));}
function flSchieb(z,dr,dc){const R=z.map(i=>Math.floor(i/FL_N)),C=z.map(i=>i%FL_N),k=(d,a)=>Math.max(-Math.min(...a),Math.min(FL_N-1-Math.max(...a),d));
  return z.map(i=>i+k(dr,R)*FL_N+k(dc,C));}                // am Rand bleibt es stehen
function flDreh(flotte,k,i){                            // um das angetippte Feld drehen; passt es dort nicht, die nächste Lage auf derselben Linie
  const z=flotte[k],L=z.length,quer=z[1]-z[0]===1,r=Math.floor(i/FL_N),c=i%FL_N,p=z.indexOf(i),lagen=[];
  for(let a=0;a<=FL_N-L;a++)lagen.push(a);const soll=(quer?r:c)-p;lagen.sort((a,b)=>Math.abs(a-soll)-Math.abs(b-soll));
  for(const a of lagen){const n=[];for(let j=0;j<L;j++)n.push(quer?(a+j)*FL_N+c:r*FL_N+a+j);if(flPasst(flotte,k,n))return n;}
  return null;}
/* Wohin mit Schiff k, wenn der Finger auf (r,c) zeigt und es am Feld p gegriffen ist? Die nächste freie Lage, höchstens ein Feld daneben.
   dreh: Geht es so nicht, legt sich das Schiff quer dazu (nur aus dem Hafen). Ohne freie Lage: null. */
function flNah(flotte,k,L,p,quer,r,c,dreh){
  for(const q of dreh?[quer,!quer]:[quer]){let gut=null,weit=9;const R=r-(q?0:p),C=c-(q?p:0);
    for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const y=Math.max(0,Math.min(FL_N-(q?1:L),R))+a,x=Math.max(0,Math.min(FL_N-(q?L:1),C))+b,d=Math.abs(a)+Math.abs(b);
      if(d>=weit||y<0||x<0||y>FL_N-(q?1:L)||x>FL_N-(q?L:1))continue;const z=[];for(let j=0;j<L;j++)z.push(q?y*FL_N+x+j:(y+j)*FL_N+x);if(flPasst(flotte,k,z)){gut=z;weit=d;}}
    if(gut)return gut;}
  return null;}
const flPlatz=(flotte,k)=>{for(let i=0;i<FL_N*FL_N;i++)if(flNah(flotte,k,FL_SCHIFFE[k],0,true,i>>3,i&7,true))return true;return false;};   // gibt es für Schiff k noch irgendwo Platz?
function flotteVersenkt(a){return (a||[]).filter(x=>x&&x[0]==='v').length;}
const gFlotte={
  buehne:'brett',title:'🚢 Flottenjagd',
  gen:0,flotte:null,s:[],a:[],myRdy:false,los:false,over:false,_ton:'',
  rolle(){const d=this.ids||duellIds();          // fest seit init(): Geht einer, rückte duellIds() sonst nach und ein Zuschauer würde Spieler
    return myJid===d[0]?'A':(myJid===d[1]?'B':null);},
  jid(r){const d=this.ids||duellIds();return r==='A'?d[0]:d[1];},
  gVon(j){const g=j===myJid?myG:players[j];return (g&&g.id==='flotte'&&g.gen===this.gen)?g:null;},
  init(){
    for(const id of ['fl-meer','fl-ziel']){const b=$(id);
      if(!b.children.length)for(let i=0;i<FL_N*FL_N;i++){const z=document.createElement('div');z.className='fz';z.dataset.i=i;
        if(id==='fl-ziel')z.onclick=()=>this.schuss(i);b.appendChild(z);}
      this.rand(b);}
    brettTastatur($('fl-ziel'),FL_N,'Zielmeer',i=>'Feld '+String.fromCharCode(65+Math.floor(i/FL_N))+(i%FL_N+1));   // v16.60 (U4)
    this.ids=duellIds().slice();this.weg=0;clearInterval(this.wegT);this.wegT=setInterval(()=>{this.fehlt();this.uhr();},1000);
    this.vor=null;clearTimeout(this.vorT);this._dranAlt=undefined;this._alt={};this._frisch={};this.zieht=null;
    this.gen=spielGen();this.s=[];this.a=[];this.myRdy=false;this.los=false;this.over=false;this._ton='';this._ab=false;this._wahl=null;this._zugVorher=undefined;this.wechselStopp();
    this.flotte=this.rolle()?FL_SCHIFFE.map(()=>[]):null;this.hand=0;this.voll=false;this.bis=Date.now()+FL_STELL;this._zug='';this.zugAb=this._uhr=Date.now();
    this.wiederholen();if(this.bildNeu)this.bildNeu();this.stellLage();
    const sp=!!this.rolle()&&!this.myRdy;
    $('fl-ready').style.display=sp?'':'none';$('fl-neu').style.display=sp?'':'none';
    this.pub();this.render();
  },
  /* Neu geladen (22.12.: bis v16.98 würfelte das Gerät dann eine andere Flotte und beantwortete damit alte Schüsse). Flotte, Schüsse und
     Antworten liegen in diesem Tab (sessionStorage), nur für diesen Raum, diese Partie und dieses Kind. Ohne Speicher: wie früher. */
  ort(){return soloMode||!roomCode||(typeof paarBot!=='undefined'&&paarBot)?null:'wa2_flotte_'+roomCode+'_'+myJid;},
  merken(){const o=this.ort();if(!o||!this.flotte)return;
    try{sessionStorage.setItem(o,JSON.stringify({gen:this.gen,f:this.flotte,s:this.s,a:this.a,r:this.myRdy,b:this.bis}));}catch(e){}},
  wiederholen(){const o=this.ort();if(!o||!this.flotte)return;
    try{const m=JSON.parse(sessionStorage.getItem(o)||'null');if(!m||m.gen!==this.gen||!Array.isArray(m.f)||m.f.length!==FL_SCHIFFE.length)return;
      this.flotte=m.f;this.s=m.s||[];this.a=m.a||[];this.myRdy=!!m.r;if(m.b)this.bis=Math.max(m.b,Date.now()+8000);}catch(e){}},
  // fein C4 (Betatest 2A): Koordinaten A–H oben, 1–8 links. Ein Rahmen UM das Brett, denn meer() zählt
  // die Kinder des Bretts als Felder. Aus JS mit Inline-Stil, weil games.css geteilt ist.
  rand(b){
    if(!b||!b.parentNode||!document.createElement||(b.parentNode.dataset&&b.parentNode.dataset.flrand))return;
    const r=document.createElement('div');r.dataset.flrand='1';
    r.style.cssText='display:grid;grid-template-columns:18px auto;grid-template-rows:19px auto;gap:2px 3px;position:relative';
    const schrift='font:700 14px var(--mono);color:var(--muted);display:grid;place-items:center';
    const oben=document.createElement('div');oben.style.cssText='grid-column:2;display:grid;grid-template-columns:repeat('+FL_N+',1fr);gap:3px;padding:0 7px';
    const links=document.createElement('div');links.style.cssText='grid-column:1;grid-row:2;display:grid;grid-template-rows:repeat('+FL_N+',1fr);gap:3px;padding:7px 0';
    for(let k=0;k<FL_N;k++){
      const o=document.createElement('span');o.style.cssText=schrift;o.textContent='ABCDEFGH'[k];oben.appendChild(o);
      const l=document.createElement('span');l.style.cssText=schrift;l.textContent=String(k+1);links.appendChild(l);}
    b.parentNode.insertBefore(r,b);
    r.appendChild(oben);r.appendChild(links);b.style.gridColumn='2';b.style.gridRow='2';r.appendChild(b);
  },
  // fein C4: kurzes Schild am Feld i des Meeres, in dem der Schuss landete (1,1 s, nie Rot). Eigene Schüsse Gold, Treffer auf mich hellblau
  schild(brettId,text,i,fremd){
    const b=$(brettId),r=b&&b.parentNode;if(!r||!r.dataset||!r.dataset.flrand||!document.createElement)return;
    const s=document.createElement('div'),f=fremd?'#9fd3ff':'#ffd166',z=i==null?27:i,c=z%FL_N,ze=Math.floor(z/FL_N),t='translate(-50%,-50%)';s.textContent=text;
    s.style.cssText='position:absolute;left:'+Math.max(30,Math.min(72,(c+0.5)*12+4))+'%;top:'+(ze<2?(ze+1.9)*12+4:(ze-0.6)*12+4)+'%;transform:'+t+';z-index:3;pointer-events:none;white-space:nowrap;'
      +'padding:6px 16px;border-radius:999px;background:rgba(11,16,28,.9);border:2px solid '+f+';color:'+f+';font:900 20px system-ui,-apple-system,sans-serif;box-shadow:0 6px 22px rgba(0,0,0,.5)';
    r.appendChild(s);
    if(s.animate)s.animate([{opacity:0,transform:t+' scale(.7)'},{opacity:1,transform:t+' scale(1.08)',offset:.12},{opacity:1,transform:t+' scale(1)',offset:.2},
      {opacity:1,offset:.8},{opacity:0,transform:t+' translateY(-14px)'}],{duration:1100,easing:'ease-out'});
    setTimeout(()=>s.remove(),1100);
  },
  // Das Meer wackelt (Saft.schuettel wirkt nur auf Leinwände)
  wackeln(brettId,px){const b=$(brettId),r=b&&b.parentNode;if(!r||!r.animate||(typeof SAFT_RUHIG!=='undefined'&&SAFT_RUHIG))return;
    for(const e of r.children||[])if(e.animate&&e.style.zIndex!=='3')e.animate([0,-1,.8,-.6,.4,0].map(k=>({transform:'translate('+k*px+'px,'+(-k*px/2)+'px)'})),{duration:320});},   // ohne das Schild: Es bleibt lesbar und über den Funken
  // fein M3 (Smartphone-Inventur): unter 640 px Breite nur EIN Meer, umschaltbar über die Reiter
  // „🎯 Zielmeer“ / „⚓ Meine Flotte“. Im eigenen Zug das Zielmeer, im Zug des Gegners die eigene Flotte,
  // ein Tipp auf einen Reiter gilt bis zum nächsten Zugwechsel. Vor dem Kampf die eigene Flotte.
  // Klassen fürs Aussehen (CSS beim Gewerk mobil): #fl-tabs.fltabs, button.fltab[data-t=ziel|meer], .fltab.an,
  // #g-flotte.fl-schmal, #g-flotte.fl-zeigt-ziel / .fl-zeigt-meer. Ein- und Ausblenden macht dieser Code selbst (Inline).
  // iPad und PC (breiter als 640 px) bleiben unverändert.
  reiter(r,L){
    const g=$('g-flotte'),meere=g&&g.querySelector&&g.querySelector('.flmeere');if(!meere||!meere.parentNode||!document.createElement)return;
    let tabs=$('fl-tabs');
    if(!tabs||!tabs.parentNode){
      tabs=document.createElement('div');tabs.id='fl-tabs';tabs.className='fltabs';tabs.setAttribute('role','tablist');
      tabs.innerHTML='<button type="button" class="fltab" data-t="ziel" role="tab">🎯 Zielmeer</button><button type="button" class="fltab" data-t="meer" role="tab">⚓ Meine Flotte</button>';
      tabs.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-t]');if(b){this.wechselStopp();this._wahl=b.dataset.t;this.render();}});
      meere.parentNode.insertBefore(tabs,meere);
      if(typeof matchMedia==='function'){const mq=matchMedia('(max-width:640px)');
        if(mq.addEventListener)mq.addEventListener('change',()=>{if(gameId==='flotte'&&game===gFlotte)this.render();});}
    }
    const schmal=typeof matchMedia==='function'&&matchMedia('(max-width:640px)').matches;
    const aktiv=schmal&&!!r&&!this.over;
    if(this.los&&L.dran!=null&&L.dran!==this._zugVorher){
      const nachEigenemSchuss=this._zugVorher===r&&L.dran!==r;
      this._zugVorher=L.dran;this.wechselStopp();
      // Nach dem eigenen Schuss bleibt das Zielmeer kurz stehen, damit das Kind seinen Einschlag sieht.
      if(nachEigenemSchuss&&aktiv)this._wechselT=setTimeout(()=>{this._wechselT=null;if(this.over||game!==gFlotte)return;this._wahl='meer';this.render();},850);
      else this._wahl=L.dran===r?'ziel':'meer';
    }
    const zeig=!this.los?'meer':(this._wahl||'ziel');
    tabs.style.display=aktiv&&this.los?'':'none';
    g.classList.toggle('fl-schmal',aktiv);
    g.classList.toggle('fl-zeigt-ziel',aktiv&&zeig==='ziel');g.classList.toggle('fl-zeigt-meer',aktiv&&zeig==='meer');
    tabs.querySelectorAll('.fltab').forEach(b=>{const an=b.dataset.t===zeig;b.classList.toggle('an',an);b.setAttribute('aria-selected',an?'true':'false');});
    const seite=id=>{const b=$(id);return b&&b.closest?b.closest('.flseite'):null;};
    const sm=seite('fl-meer'),sz=seite('fl-ziel');
    if(sm)sm.style.display=aktiv&&zeig!=='meer'?'none':'';
    if(sz)sz.style.display=aktiv&&zeig!=='ziel'?'none':'';
  },
  wechselStopp(){if(this._wechselT){clearTimeout(this._wechselT);this._wechselT=null;}},
  // f = eigene Flotte, erst NACH dem Ende (sonst nie): So sieht der Verlierer, wo der Rest lag. Ältere Geräte lesen es nicht.
  pub(){if(!this.rolle())return;this.merken();const g={id:'flotte',gen:this.gen,rdy:this.myRdy?this.gen:0,s:this.s,a:this.a};if(this.over)g.f=this.flotte;publishG(g);},
  // Zufällig verteilen: Leeres oder volles Meer wird ganz neu verteilt, sonst bleiben die selbst gesetzten Schiffe liegen und nur der Rest kommt dazu
  neu(){if(this.myRdy||!this.rolle())return;const alt=this.flotte,teil=!this.voll&&alt.some(z=>z.length);this.zieht=null;
    this.flotte=(teil&&flotteSetzen(alt))||flotteSetzen();this.stellLage();this.merken();if(!this.gesetzt)Klang.tipp();this.render();
    if(this.gesetzt)this.gesetzt(this.flotte.filter(z=>!teil||!alt.includes(z)).flat());},
  // Schiff k liegt jetzt auf den Feldern z ([] = wieder im Hafen)
  setze(k,z){this.flotte=this.flotte.map((q,j)=>j===k?z:q);this.stellLage();this.merken();this.render();if(!z.length||!this.gesetzt)Klang.zug();else this.gesetzt(z);},
  // hand = Schiff, das ein Tipp ins Meer setzt; voll = alle gesetzt; eng = für eines im Hafen ist kein Platz mehr
  stellLage(){if(!this.flotte)return;const f=this.flotte;this.voll=f.every(z=>z.length);this.hand=f[this.hand]&&!f[this.hand].length?this.hand:f.findIndex(z=>!z.length);
    this.eng=!this.voll&&f.some((z,k)=>!z.length&&!flPlatz(f,k));},
  // Hafen: ein Knopf je Schiff. Ziehen und Tippen steht unten bei den Zeigern, die Tastatur setzt das Schiff an eine zufällige freie Stelle
  hafen(){const e=$('fl-pier');if(!e||!e.children)return;
    if(!e.children.length)FL_SCHIFFE.forEach((L,k)=>{const b=document.createElement('button');b.type='button';b.className='flschiff';b.dataset.k=k;b.style.setProperty('--L',L);
      b.onclick=v=>{if(v.detail||this.myRdy||!this.flotte||this.flotte[k].length)return;const f=flotteSetzen(this.flotte.map((z,j)=>j===k?[]:z));if(f)this.setze(k,f[k]);};e.appendChild(b);});
    const Z=this.zieht;for(let k=0;k<e.children.length;k++){const b=e.children[k],u=flSchiffUrl(FL_SCHIFFE[k],true),weg=this.flotte[k].length>0||!!(Z&&Z.k===k),c='flschiff'+(weg?' fort':this.hand===k?' hand':'');
      if(b.className!==c)b.className=c;if(u&&b._u!==u){b._u=u;b.style.setProperty('--b','url('+u+')');}
      b.disabled=weg&&!Z;b.setAttribute('aria-label','Schiff mit '+FL_SCHIFFE[k]+' Feldern'+(weg?', gesetzt':''));}
    const da=!this.voll&&this.flotte.some(z=>z.length),t=da?'Rest zufällig':'Zufällig verteilen',n=$('fl-neu-t');if(n&&n.textContent!==t)n.textContent=t;
    $('fl-ready').classList.toggle('wartet',!this.voll);},
  // Jede Sekunde: Aufstellzeit und Zugzeit. Rechnet jedes Gerät nur für sich, nichts davon geht ins Netz. Schlief das Gerät, bleiben noch 8 Sekunden
  uhr(){const t=Date.now(),schlief=t-this._uhr>4000,r=this.rolle();this._uhr=t;if(game!==gFlotte||!r||this.over||soloMode||this.weg)return;
    if(!this.los){const e=$('fl-uhr');if(this.myRdy)return;if(schlief)this.bis=Math.max(this.bis,t+8000);const s=Math.max(0,Math.ceil((this.bis-t)/1000));
      if(e){e.textContent='Noch '+s+' s';e.classList.toggle('knapp',s<=10);}
      if(s<=5&&s>0)Klang.countdown(false);
      if(t>=this.bis){this.zieht=null;if(!this.voll)this.neu();this.ready();}
      return;}
    const L=this.lage(),k=L.dran+'/'+this.s.length;if(k!==this._zug){this._zug=k;this.zugAb=t;}
    if(L.dran!==r)return;if(schlief)this.zugAb=Math.max(this.zugAb,t-FL_ZUG+8000);
    if(t-this.zugAb>=FL_ZUG){const i=this.vor!=null?this.vor:flBotWahl(this.s.map(x=>x.i),this.antworten(),0);this.zielWahl=i;this.schuss(i);}
    else if(t-this.zugAb>=FL_ZUG-10000)this.render();},
  zugRest(){return soloMode||!this._zug?99:Math.ceil((this.zugAb+FL_ZUG-Date.now())/1000);},
  ready(){if(this.myRdy||!this.rolle())return;this.stellLage();
    if(!this.voll){Klang.daneben();if(typeof Regung!=='undefined')Regung.reihe([...$('fl-pier').children].filter(b=>!/fort/.test(b.className)),'huepf',60);return;}   // noch Schiffe im Hafen
    this.zieht=null;this.myRdy=true;
    $('fl-ready').style.display='none';$('fl-neu').style.display='none';this.pub();this.onSnap();},
  // Zustand beider Seiten (für Spieler wie Zuschauer gleich gerechnet)
  seiten(){
    const A=this.gVon(this.jid('A')),B=this.gVon(this.jid('B'));
    return {A,B,sA:A?A.s||[]:[],aA:A?A.a||[]:[],sB:B?B.s||[]:[],aB:B?B.a||[]:[]};
  },
  lage(){const x=this.seiten();return flotteLage(x.sA,x.aB,x.sB,x.aA,this.gen%2===0);},
  schuss(i){
    const r=this.rolle();if(!r||!this.los||this.over)return;
    const L=this.lage(),aw=this.antworten();
    if(this.s.some(x=>x.i===i)||flLeer(aw).has(i)){Klang.daneben();return;}   // schon beschossen oder sicher Wasser: kostet keinen Schuss
    if(L.dran!==r){                                      // der andere zielt noch: Feld vormerken, zweites Tippen nimmt es zurück
      if(this.s.length>aw.length)return;                 // der eigene Schuss fliegt noch
      this.vor=this.vor===i?null:i;Klang.tipp();this.render();return;}
    this.vor=null;clearTimeout(this.vorT);this.vorT=0;
    // v16.63 (Liste U15): Sind die Felder kleiner als 36 px (Handy quer, gemessen 27 px bei 844 × 390), peilt das
    // erste Tippen nur an (goldener Rahmen), erst das zweite auf dasselbe Feld schießt — ein Fehltipp kostet keinen Schuss.
    const z0=$('fl-ziel').children[i],klein=z0&&typeof z0.getBoundingClientRect==='function'&&z0.getBoundingClientRect().width>0&&z0.getBoundingClientRect().width<36;
    if(klein&&this.zielWahl!==i){this.zielWahl=i;Klang.tipp();this.render();return;}
    this.zielWahl=null;
    this.s=[...this.s,{n:L.n,i}];if(!this.fluege)Klang.tipp();
    this.pub();this.render();
  },
  // Antworten auf meine Schüsse
  antworten(){const x=this.seiten();return this.rolle()==='A'?x.aB:x.aA;},
  // Bin ich gerade an die Reihe gekommen und habe ein Feld vorgemerkt, fliegt der Schuss nach kurzem Moment von selbst
  vormerkung(dran){const r=this.rolle(),neu=dran===r&&this._dranAlt!==r;if(dran!=null)this._dranAlt=dran;
    if(!r||!neu||this.vor==null||!this.los||this.over)return;clearTimeout(this.vorT);
    this.vorT=setTimeout(()=>{const i=this.vor;this.vorT=0;if(game!==gFlotte||i==null||this.over||this.lage().dran!==r)return;this.vor=null;this.zielWahl=i;this.schuss(i);},550);},
  onSnap(){
    const r=this.rolle();
    if(r){
      const geg=this.gVon(this.jid(r==='A'?'B':'A'));
      if(geg&&geg.s&&geg.s.length>this.a.length&&this.flotte){   // Schüsse auf mein Meer beantworten
        const neu=this.a.slice();
        for(let k=neu.length;k<geg.s.length;k++)
          neu.push(flotteAntwort(this.flotte,geg.s.slice(0,k).map(x=>x.i),geg.s[k].i));
        this.a=neu;this.pub();
      }
    }
    const x=this.seiten();
    if(!this.los&&(!r||this.myRdy)&&x.A&&x.B&&x.A.rdy===this.gen&&x.B.rdy===this.gen){this.los=true;if(this.losKlang)this.losKlang();else Klang.countdown(true);}
    this.vormerkung(this.lage().dran);
    this.render();
    if(!this.over&&this.los){
      if(flotteVersenkt(x.aA)>=FL_SCHIFFE.length)this.finish('B');
      else if(flotteVersenkt(x.aB)>=FL_SCHIFFE.length)this.finish('A');
    }
  },
  // Ein Meer zeichnen: Schüsse des Angreifers + Antworten des Besitzers (+ eigene Schiffe, falls meins)
  // rest = Schiffe, die am Ende aufgedeckt werden
  meer(id,schuesse,antw,flotte,rest){
    const zellen=$(id).children,stand={};
    schuesse.forEach((x,k)=>{const a=antw[k];if(a===undefined)stand[x.i]='o';
      else if(a==='w')stand[x.i]='w';else if(a==='t')stand[x.i]='t';
      else{a.slice(1).split('.').forEach(z=>stand[+z]='v');}});
    const auf=new Set(rest?rest.flat():[]),leer=flLeer(antw),jetzt=performance.now(),alt=this._alt[id],F=this._frisch,hg=this._hg=this._hg||{},H=hg[id]=hg[id]||[];
    for(let i=0;i<FL_N*FL_N;i++)if(alt&&stand[i]&&alt[i]!==stand[i])F[id+i]=jetzt;   // gerade eingeschlagen: Animation
    this._alt[id]=stand;const letzt=schuesse.length?schuesse[schuesse.length-1].i:-1,Z=id==='fl-meer'?this.zieht:null;
    if(rest)flotte=rest;
    const nah=new Set();if(Z)flotte.forEach((z,k)=>{if(k!==Z.k)z.forEach(i=>flNachbarn(i,true).forEach(n=>nah.add(n)));});   // beim Ziehen sieht man, wo ein Nachbar stört
    const schiff=new Set(flotte?flotte.flat():[]);
    const bild=!!Bild.img('fl_wasser'),brett=$(id),teil={};
    if(bild&&!brett.classList.contains('mitbild'))flBildVars(brett);
    if(bild&&flotte)flotte.forEach(s=>{const t=[...s].sort((a,b)=>a-b),L=t.length,quer=L<2||t[1]-t[0]===1,u=flSchiffUrl(L,quer);if(!u)return;
      t.forEach((z,k)=>{const p=L>1?k/(L-1)*100:0;
        teil[z]='url('+u+') '+(quer?p+'% 0':'0 '+p+'%')+' / '+(quer?L*100+'% 100%':'100% '+L*100+'%')+' no-repeat';});});
    if(bild&&(!flotte||rest)){                                   // v16.27 (Liste C6): versenkte Schiffe im Zielmeer zeigen
      const gesehen=new Set();
      Object.keys(stand).map(Number).filter(i=>stand[i]==='v').forEach(s0=>{if(gesehen.has(s0))return;
        const grp=[s0];gesehen.add(s0);
        for(let k=0;k<grp.length;k++){const z=grp[k];
          [z-1,z+1,z-FL_N,z+FL_N].forEach(n=>{if(stand[n]==='v'&&!gesehen.has(n)&&(Math.abs(n-z)===FL_N||Math.floor(n/FL_N)===Math.floor(z/FL_N))){gesehen.add(n);grp.push(n);}});}
        const t=grp.sort((a,b)=>a-b),L=t.length,quer=L<2||t[1]-t[0]===1,u=flSchiffUrl(L,quer);if(!u)return;
        t.forEach((z,k)=>{const p=L>1?k/(L-1)*100:0;
          teil[z]='linear-gradient(rgba(90,30,30,.4),rgba(90,30,30,.4)),url('+u+') '+(quer?p+'% 0':'0 '+p+'%')+' / '+(quer?L*100+'% 100%':'100% '+L*100+'%')+' no-repeat';});});
    }
    for(let i=0;i<zellen.length;i++){
      let c='fz';if(schiff.has(i))c+=' schiff';if(stand[i])c+=' '+stand[i];
      if(!flotte&&id==='fl-ziel'&&this.zielWahl===i&&!stand[i])c+=' wahl';   // v16.63 (U15): angepeilt, zweites Tippen schießt
      if(!stand[i]&&leer.has(i))c+=' leer';
      if(auf.has(i)&&stand[i]!=='v')c+=' auf';
      if(id==='fl-ziel'&&this.vor===i&&!stand[i])c+=' vor';
      if(i===letzt&&stand[i]&&!this.over)c+=' letzt';
      if(F[id+i]&&jetzt-F[id+i]<900)c+=' frisch';
      if(Z&&Z.z&&Z.z.includes(i))c+=Z.ok?' zieht':' zieht klemmt';else if(nah.has(i)&&!schiff.has(i))c+=' nah';
      if(zellen[i].className!==c)zellen[i].className=c;      // nur bei Änderung, sonst beginnt die Animation von vorn
      if(bild){const b=teil[i]?teil[i]+(this.tief?'':',var(--fl-w) center/cover'):'';if(H[i]!==b){H[i]=b;zellen[i].style.background=b;}}   // nur bei Änderung: Das Setzen allein kostete beim Dauerfeuer Bilder
    }
  },
  // Leiste unter dem Meer: jedes Schiff als Balken, versenkte blass und durchgestrichen
  rest(id,antw,wer){const e=$(id);if(!e)return;const weg=flSchiffeVon(antw).map(z=>z.length);
    const h=FL_SCHIFFE.map(L=>{const k=weg.indexOf(L);if(k>=0)weg.splice(k,1);return '<span class="flr'+(k>=0?' weg':'')+'">'+'<i></i>'.repeat(L)+'</span>';}).join('');
    if(e._h!==h){e._h=h;e.innerHTML=h;}
    if(e.setAttribute)e.setAttribute('aria-label',wer+': noch '+(FL_SCHIFFE.length-flotteVersenkt(antw))+' von '+FL_SCHIFFE.length+' Schiffen');},
  // Flotte des Gegners nach dem Ende: aus seinem Zustand, gegen den Bot aus dessen Gedächtnis; nur gültige Felder
  aufgedeckt(j){if(!this.over)return null;const g=this.gVon(j),f=g&&g.f||(j==='bot'&&typeof botMerk!=='undefined'&&botMerk.fGen===this.gen?botMerk.fl:null);
    return Array.isArray(f)&&f.length===FL_SCHIFFE.length&&f.every(z=>Array.isArray(z)&&z.every(i=>Number.isInteger(i)&&i>=0&&i<FL_N*FL_N))?f:null;},
  render(){
    const r=this.rolle(),x=this.seiten();
    const fliegt=this.fluege?this.fluege(x,r):false;     // Geschoss noch in der Luft: Seine Antwort zeigt das Bild erst beim Einschlag (Regeln und Eingabe kennen sie schon)
    const L=flotteLage(x.sA,x.aB,x.sB,x.aA,this.gen%2===0);
    const ich=r,geg=r==='A'?'B':'A',g0=$('g-flotte');
    if(g0&&g0.classList){const T=(k,v)=>g0.classList.toggle(k,!!v);T('fl-los',this.los);T('fl-stellt',r&&!this.myRdy&&!this.los);
      T('fl-ich',r&&this.los&&!this.over&&L.dran===r);T('fl-geg',r&&this.los&&!this.over&&L.dran===geg);}
    if(r&&!this.myRdy&&!this.los)this.hafen();
    if(r){
      // mein Meer: Schüsse des Gegners + meine Antworten; Zielmeer: meine Schüsse + seine Antworten
      this.meer('fl-meer',ich==='A'?x.sB:x.sA,ich==='A'?x.aA:x.aB,this.zieht?this.flotte.map((z,k)=>k===this.zieht.k?this.zieht.z||[]:z):this.flotte);
      this.meer('fl-ziel',this.s,ich==='A'?x.aB:x.aA,null,fliegt?null:this.aufgedeckt(this.jid(geg)));
      $('fl-tmeer').textContent='Deine Flotte';
      $('fl-tziel').textContent='Meer von '+nameOf(this.jid(geg));
    }else{
      this.meer('fl-meer',x.sB,x.aA,null,fliegt?null:this.aufgedeckt(this.jid('A')));this.meer('fl-ziel',x.sA,x.aB,null,fliegt?null:this.aufgedeckt(this.jid('B')));
      $('fl-tmeer').textContent='Meer von '+nameOf(this.jid('A'));
      $('fl-tziel').textContent='Meer von '+nameOf(this.jid('B'));
    }
    this.rest('fl-rmeer',r==='B'?x.aB:x.aA,$('fl-tmeer').textContent);this.rest('fl-rziel',r?(ich==='A'?x.aB:x.aA):x.aB,$('fl-tziel').textContent);
    const kann=!!(r&&this.los&&!this.over&&L.dran===r);
    $('fl-ziel').classList.toggle('kann',kann);
    this.reiter(r,L);
    if(this.amZug&&!this.over&&L.dran!==null)this.amZug(kann);
    // Ton zum letzten Ergebnis (eigener wie fremder Schuss)
    const alle=x.aA.concat(x.aB),ton={n:alle.length,nA:x.aB.length,nB:x.aA.length,t:alle.filter(a=>a!=='w').length,v:flotteVersenkt(alle),
      tA:x.aB.filter(a=>a!=='w').length,tB:x.aA.filter(a=>a!=='w').length,vA:flotteVersenkt(x.aB),vB:flotteVersenkt(x.aA)};
    if(this.los&&!this._ab){this._ab=true;this._ton='';}   // erstes Bild der Partie (auch nach dem Neuladen, für Zuschauer): Altes bleibt still
    if(this._ton&&ton.n>this._ton.n){                   // neue Antwort: versenkt › Treffer › Wasser
      // fein C4: Schild über dem Meer, in das geschossen wurde (Schüsse von A liegen bei B auf „fl-meer“, sonst auf „fl-ziel“).
      // Spieler sehen eigene Treffer in Gold, Treffer auf die eigene Flotte ruhig in Blau; Zuschauer beide in Gold.
      const brett=sch=>(r==='B')===(sch==='A')?'fl-meer':'fl-ziel';
      for(const sch of ['A','B']){const fremd=!!r&&sch!==r,S=sch==='A'?x.sA:x.sB,an=sch==='A'?x.aB:x.aA,k=an.length-1,i=k>=0&&S[k]?S[k].i:null;
        if(an.length<=(this._ton['n'+sch]||0))continue;
        const art=ton['v'+sch]>(this._ton['v'+sch]||0)?'v':ton['t'+sch]>(this._ton['t'+sch]||0)?'t':'w';
        if(art==='v'){this.schild(brett(sch),fremd?'Schiff verloren':'Versenkt! ⚓',i,fremd);this.wackeln(brett(sch),7);}
        else if(art==='t'){this.schild(brett(sch),fremd?'Getroffen':'Treffer! 💥',i,fremd);this.wackeln(brett(sch),3);}
        if(this.einschlag)this.einschlag(art,brett(sch),i,fremd,an);
        else if(art==='v'){Klang.crash();if(!fremd)Klang.punkt();}else if(art==='t')Klang.treffer(780);else Klang.wand();}
      if(ton.tA>(this._ton.tA||0))BotFig.punkt(this.jid('A'));else if(ton.tB>(this._ton.tB||0))BotFig.punkt(this.jid('B'));
    }
    this._ton=ton;
    const info=$('fl-info');
    const rest=a=>FL_SCHIFFE.length-flotteVersenkt(a);
    $('fl-stand').textContent=r?('Deine Schiffe: '+rest(this.a)+', Schiffe von '+nameOf(this.jid(geg))+': '+rest(ich==='A'?x.aB:x.aA)):
      (nameOf(this.jid('A'))+': '+rest(x.aA)+' Schiffe, '+nameOf(this.jid('B'))+': '+rest(x.aB)+' Schiffe');
    if(this.over){info.textContent='';return;}
    if(this.weg){info.textContent='Ein Kind ist gerade weg …';return;}
    if(!this.los){info.textContent=r?(this.myRdy?'Warte auf '+nameOf(this.jid(geg))+' …':this.voll?'Ein Tipp dreht ein Schiff. Bereit?':this.eng?'Kein Platz mehr: Rück ein Schiff':this.flotte.some(z=>z.length)?'Schiffe dürfen sich nicht berühren':'Zieh deine Schiffe ins Meer'):'Gleich geht es los …';return;}
    if(L.dran===null)info.textContent='Der Schuss fliegt …';
    else if(r&&L.dran===r&&this.zugRest()<=10)info.textContent='Du bist dran! Noch '+Math.max(0,this.zugRest())+' s';
    else if(r&&L.dran===r)info.textContent=this.vor!=null?'Dein Schuss geht los …':rest(this.antworten())===1?'Du bist dran! Noch ein Schiff':'Du bist dran! Wohin schießt du?';
    else info.textContent=nameOf(this.jid(L.dran))+(!r?' zielt …':this.vor!=null?' zielt … Dein Feld ist vorgemerkt':' zielt … Merk dir ein Feld vor');
  },
  finish(sieger){
    if(this.over)return;this.over=true;this.wechselStopp();this.vor=null;clearTimeout(this.vorT);this.pub();this.render();
    const sj=this.jid(sieger),r=this.rolle(),fehlt=r?FL_SCHIFFE.length-flotteVersenkt(this.antworten()):0;duellEnde(sj);
    const u=!r?'Alle Schiffe versenkt!':sj===myJid?'Alle Schiffe versenkt, mit '+this.s.length+' Schüssen':fehlt===1?'Dir fehlte nur noch ein Schiff':'Dir fehlten noch '+fehlt+' Schiffe';
    setTimeout(()=>{if(game===gFlotte)showOverlay(sj===myJid?'🏆 Du gewinnst!':'✨ '+nameOf(sj)+' gewinnt!',u);},1900);   // Zeit für den letzten Einschlag und die aufgedeckten Schiffe
  },
  // Ein Spieler fehlt im Raum (drei oder mehr Kinder; zu zweit führt der Kern ins Menü). Jedes Gerät sieht selbst nach, denn onLeave ruft der Kern
  // nur beim Gastgeber. Kommt das Kind wieder (neu geladen), geht es mit derselben Flotte weiter. Muster: schach.js
  fehlt(){
    if(game!==gFlotte||this.over||!this.ids||(typeof paarAktiv==='function'&&paarAktiv()))return;
    const da=orderIds(),wer=this.ids.find(j=>!da.includes(j)),t=performance.now();
    if(!wer){if(this.weg===-1)$('overlay').classList.remove('active');if(this.weg){this.weg=0;this.render();}return;}
    if(!this.weg){this.weg=t;$('fl-info').textContent='Ein Kind ist gerade weg …';}
    else if(this.weg>0&&t-this.weg>4000){this.weg=-1;this.vor=null;clearTimeout(this.vorT);
      showOverlay('✨ Spiel beendet',this.rolle()?'Dein Gegner hat den Raum verlassen.':'Ein Spieler hat den Raum verlassen.');}
  },
  onLeave(jid){if(jid!=null&&this.ids&&!this.ids.includes(jid))return;   // nur ein Zuschauer ging: die Partie läuft weiter
    if(typeof paarAktiv==='function'&&paarAktiv()){clearTimeout(this.vorT);showOverlay('✨ Spiel beendet','Dein Gegner hat den Raum verlassen.');return;}
    this.fehlt();},
  destroy(){if(this.bildNeu)this.bildNeu();this.wechselStopp();clearInterval(this.wegT);clearTimeout(this.vorT);this.zieht=null;$('fl-ready').style.display='none';$('fl-neu').style.display='none';}
};
$('fl-ready').onclick=()=>gFlotte.ready();
$('fl-neu').onclick=()=>gFlotte.neu();

/* Aufstellen mit dem Finger, aus dem Hafen und im Meer: Ziehen setzt oder verschiebt, ein Tipp dreht ein gesetztes Schiff, ein Tipp ins leere
   Meer setzt das gewählte Schiff. Neben dem Meer losgelassen liegt es wieder im Hafen. zieht = {k Schiff, p gegriffenes Feld, z Felder oder null} */
(function(){
  const M=$('fl-meer').closest&&$('fl-meer').closest('.flmeere'),b=$('fl-meer');if(!M||typeof M.setPointerCapture!=='function')return;
  const g=gFlotte,darf=()=>gameId==='flotte'&&!!g.flotte&&!g.myRdy&&!g.los;
  const feld=e=>{const a=b.children[0].getBoundingClientRect(),z=b.children[FL_N*FL_N-1].getBoundingClientRect(),w=(z.right-a.left)/FL_N,h=(z.bottom-a.top)/FL_N;
    return [Math.floor((e.clientY-a.top)/h),Math.floor((e.clientX-a.left)/w),w];};
  const drin=(r,c,rand)=>r>=-rand&&c>=-rand&&r<FL_N+rand&&c<FL_N+rand;
  const geist=(Z,e,w)=>{let d=$('fl-geist');if(!d){d=document.createElement('div');d.id='fl-geist';d.setAttribute('aria-hidden','true');$('g-flotte').appendChild(d);}
    const L=FL_SCHIFFE[Z.k],an=!!e&&!Z.z&&Z.weit;d.style.display=an?'block':'none';if(!an)return;
    d.style.width=(Z.quer?L:1)*w+'px';d.style.height=(Z.quer?1:L)*w+'px';d.style.backgroundImage='url('+flSchiffUrl(L,Z.quer)+')';
    d.style.transform='translate('+(e.clientX-(Z.quer?Z.p+.5:.5)*w)+'px,'+(e.clientY-(Z.quer?.5:Z.p+.5)*w)+'px)';};
  const folge=(Z,e)=>{const [r,c,w]=feld(e),vor=Z.z,L=FL_SCHIFFE[Z.k];
    if(drin(r,c,Z.hafen?0:1)){const n=flNah(g.flotte,Z.k,L,Z.p,Z.quer,r,c,Z.hafen);Z.ok=!!n;
      Z.z=n||flSchieb(Array.from({length:L},(_,j)=>Z.quer?j:j*FL_N),r-(Z.quer?0:Z.p),c-(Z.quer?Z.p:0));}
    else{Z.z=null;Z.ok=false;}
    geist(Z,e,w);if((vor||[]).join()!==(Z.z||[]).join()||Z.ok!==Z.okAlt){Z.okAlt=Z.ok;g.render();}};
  M.addEventListener('pointerdown',e=>{if(!darf()||g.zieht)return;const [r,c]=feld(e),t=e.target.closest&&e.target.closest('.flschiff');let Z=null;
    if(t){const k=+t.dataset.k,q=t.getBoundingClientRect(),L=FL_SCHIFFE[k];if(g.flotte[k].length)return;Z={k,hafen:true,quer:true,p:Math.max(0,Math.min(L-1,Math.floor((e.clientX-q.left)/q.width*L))),z:null,weit:false};g.hand=k;}
    else if(drin(r,c,0)){const i=r*FL_N+c,k=g.flotte.findIndex(z=>z.includes(i));
      if(k>=0){const z=g.flotte[k];Z={k,i,r,c,quer:z[1]-z[0]===1,p:z.indexOf(i),z,ok:true,weit:false};}
      else if(g.hand>=0)Z={k:g.hand,hafen:true,quer:true,p:(FL_SCHIFFE[g.hand]-1)>>1,z:null,weit:true};}
    if(!Z)return;Z.id=e.pointerId;Z.x=e.clientX;Z.y=e.clientY;
    try{M.setPointerCapture(e.pointerId);}catch(_){}
    g.zieht=Z;Klang.tipp();if(Z.weit)folge(Z,e);g.render();e.preventDefault();});
  M.addEventListener('pointermove',e=>{const Z=g.zieht;if(!Z||Z.id!==e.pointerId)return;
    if(!Z.weit){if(Z.hafen)Z.weit=Math.hypot(e.clientX-Z.x,e.clientY-Z.y)>8;else{const [r,c]=feld(e);Z.weit=r!==Z.r||c!==Z.c;}if(!Z.weit)return;}
    folge(Z,e);});
  const los=ab=>e=>{const Z=g.zieht;if(!Z||Z.id!==e.pointerId)return;g.zieht=null;geist(Z,null);
    if(ab||!darf()){g.render();return;}
    const n=Z.weit?(Z.z?(Z.ok?Z.z:null):Z.hafen?null:[]):Z.hafen?null:flDreh(g.flotte,Z.k,Z.i);
    if(n){g.setze(Z.k,n);return;}
    if(Z.weit||!Z.hafen)Klang.daneben();g.render();};
  M.addEventListener('pointerup',los(false));M.addEventListener('pointercancel',los(true));
})();

registerGame('flotte',gFlotte);
