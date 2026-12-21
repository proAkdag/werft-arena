/* ════════════ SPIEL · FLOTTENJAGD (2 · duell-fähig · ruhiger Weg reicht) ══════
   v16.11 (Zero 12.12.: „ja weiter“ zu den neuen Spielen, PLAN_ARENA_V16 Teil 3).
   8×8-Meer, Flotte 4·3·3·2·2 (Schiffe berühren sich nicht, auch nicht schräg).
   GEHEIMNIS: Die eigenen Schiffe verlassen NIE das eigene Gerät. Jeder sendet nur
     s = eigene Schüsse [{n,i}] (n = laufende Schussnummer im Spiel)
     a = Antworten auf die Schüsse des Gegners ('w' Wasser · 't' Treffer ·
         'v'+Felder bei versenkt — erst dann wird ein Schiff sichtbar).
   Wer dran ist, rechnet jedes Gerät gleich aus der Schussfolge nach
   (flotteLage): Wasser → Wechsel, Treffer → nochmal; offene Antwort → warten.
   Rundennummer = spielGen() (gemeinsam), Startrecht wechselt je Runde. */
const FL_N=8,FL_SCHIFFE=[4,3,3,2,2];
// Bilder von Codex (v16.21): Schiffsbild je Länge, für senkrechte Schiffe einmal gedreht und gemerkt
const flBildCache={};
function flSchiffUrl(L,quer){const n='fl_schiff_'+Math.min(4,Math.max(2,L));if(quer)return Bild.src(n);
  const k=n+'_hoch';if(flBildCache[k])return flBildCache[k];const i=Bild.img(n);if(!i)return '';
  const c=document.createElement('canvas');c.width=i.naturalHeight;c.height=i.naturalWidth;const x=c.getContext('2d');
  x.translate(c.width/2,c.height/2);x.rotate(Math.PI/2);x.drawImage(i,-i.naturalWidth/2,-i.naturalHeight/2);
  return flBildCache[k]=c.toDataURL();}
function flBildVars(b){b.style.setProperty('--fl-w','url('+Bild.src('fl_wasser')+')');b.style.setProperty('--fl-p','url('+Bild.src('fl_platsch')+')');
  b.style.setProperty('--fl-t','url('+Bild.src('fl_treffer')+')');b.classList.add('mitbild');}
function flotteSetzen(){                               // zufällige Flotte, Schiffe berühren sich nicht
  for(let versuch=0;versuch<500;versuch++){
    const belegt=new Set(),sperre=new Set(),flotte=[];let ok=true;
    for(const L of FL_SCHIFFE){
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
function flotteVersenkt(a){return (a||[]).filter(x=>x&&x[0]==='v').length;}
const gFlotte={
  buehne:'brett',title:'🚢 Flottenjagd',
  gen:0,flotte:null,s:[],a:[],myRdy:false,los:false,over:false,_ton:'',
  rolle(){const d=duellIds();return myJid===d[0]?'A':(myJid===d[1]?'B':null);},
  jid(r){const d=duellIds();return r==='A'?d[0]:d[1];},
  gVon(j){const g=j===myJid?myG:players[j];return (g&&g.id==='flotte'&&g.gen===this.gen)?g:null;},
  init(){
    for(const id of ['fl-meer','fl-ziel']){const b=$(id);
      if(!b.children.length)for(let i=0;i<FL_N*FL_N;i++){const z=document.createElement('div');z.className='fz';z.dataset.i=i;
        if(id==='fl-ziel')z.onclick=()=>this.schuss(i);b.appendChild(z);}
      this.rand(b);}
    brettTastatur($('fl-ziel'),FL_N,'Zielmeer',i=>'Feld '+String.fromCharCode(65+Math.floor(i/FL_N))+(i%FL_N+1));   // v16.60 (U4)
    this.gen=spielGen();this.s=[];this.a=[];this.myRdy=false;this.los=false;this.over=false;this._ton='';this._wahl=null;this._zugVorher=undefined;this.wechselStopp();
    this.flotte=this.rolle()?flotteSetzen():null;
    const sp=!!this.rolle();
    $('fl-ready').style.display=sp?'':'none';$('fl-neu').style.display=sp?'':'none';
    this.pub();this.render();
  },
  // fein C4 (Betatest 2A): Koordinaten A–H oben, 1–8 links. Ein Rahmen UM das Brett, denn meer() zählt
  // die Kinder des Bretts als Felder. Aus JS mit Inline-Stil, weil games.css geteilt ist.
  rand(b){
    if(!b||!b.parentNode||!document.createElement||(b.parentNode.dataset&&b.parentNode.dataset.flrand))return;
    const r=document.createElement('div');r.dataset.flrand='1';
    r.style.cssText='display:grid;grid-template-columns:14px auto;grid-template-rows:15px auto;gap:2px 3px;position:relative';
    const schrift='font:700 11px var(--mono);color:var(--muted);display:grid;place-items:center';
    const oben=document.createElement('div');oben.style.cssText='grid-column:2;display:grid;grid-template-columns:repeat('+FL_N+',1fr);gap:3px;padding:0 7px';
    const links=document.createElement('div');links.style.cssText='grid-column:1;grid-row:2;display:grid;grid-template-rows:repeat('+FL_N+',1fr);gap:3px;padding:7px 0';
    for(let k=0;k<FL_N;k++){
      const o=document.createElement('span');o.style.cssText=schrift;o.textContent='ABCDEFGH'[k];oben.appendChild(o);
      const l=document.createElement('span');l.style.cssText=schrift;l.textContent=String(k+1);links.appendChild(l);}
    b.parentNode.insertBefore(r,b);
    r.appendChild(oben);r.appendChild(links);b.style.gridColumn='2';b.style.gridRow='2';r.appendChild(b);
  },
  // fein C4: kurzes Schild über dem Meer, in dem der Schuss landete (1 s, Gold, nie Rot)
  schild(brettId,text){
    const b=$(brettId),r=b&&b.parentNode;if(!r||!r.dataset||!r.dataset.flrand||!document.createElement)return;
    const s=document.createElement('div');s.textContent=text;
    s.style.cssText='position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:3;pointer-events:none;white-space:nowrap;'
      +'padding:8px 16px;border-radius:999px;background:rgba(11,16,28,.88);border:2px solid #ffd166;color:#ffd166;font:900 20px system-ui;box-shadow:0 6px 22px rgba(0,0,0,.5)';
    r.appendChild(s);
    if(s.animate)s.animate([{opacity:0,transform:'translate(-50%,-50%) scale(.8)'},{opacity:1,transform:'translate(-50%,-50%) scale(1)',offset:.15},
      {opacity:1,offset:.8},{opacity:0}],{duration:1000,easing:'ease-out'});
    setTimeout(()=>s.remove(),1000);
  },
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
  pub(){if(this.rolle())publishG({id:'flotte',gen:this.gen,rdy:this.myRdy?this.gen:0,s:this.s,a:this.a});},
  neu(){if(this.myRdy||!this.rolle())return;this.flotte=flotteSetzen();Klang.tipp();this.render();},
  ready(){if(this.myRdy||!this.rolle())return;this.myRdy=true;
    $('fl-ready').style.display='none';$('fl-neu').style.display='none';this.pub();this.onSnap();},
  // Zustand beider Seiten (für Spieler wie Zuschauer gleich gerechnet)
  seiten(){
    const A=this.gVon(this.jid('A')),B=this.gVon(this.jid('B'));
    return {A,B,sA:A?A.s||[]:[],aA:A?A.a||[]:[],sB:B?B.s||[]:[],aB:B?B.a||[]:[]};
  },
  lage(){const x=this.seiten();return flotteLage(x.sA,x.aB,x.sB,x.aA,this.gen%2===0);},
  schuss(i){
    const r=this.rolle();if(!r||!this.los||this.over)return;
    const L=this.lage();if(L.dran!==r)return;
    if(this.s.some(x=>x.i===i)){Klang.daneben();return;}
    // v16.63 (Liste U15): Sind die Felder kleiner als 36 px (Handy quer, gemessen 27 px bei 844 × 390), peilt das
    // erste Tippen nur an (goldener Rahmen), erst das zweite auf dasselbe Feld schießt — ein Fehltipp kostet keinen Schuss.
    const z0=$('fl-ziel').children[i],klein=z0&&typeof z0.getBoundingClientRect==='function'&&z0.getBoundingClientRect().width>0&&z0.getBoundingClientRect().width<36;
    if(klein&&this.zielWahl!==i){this.zielWahl=i;Klang.tipp();this.render();return;}
    this.zielWahl=null;
    this.s=[...this.s,{n:L.n,i}];Klang.tipp();
    this.pub();this.render();
  },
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
    if(!this.los&&x.A&&x.B&&x.A.rdy===this.gen&&x.B.rdy===this.gen){this.los=true;Klang.countdown(true);}
    this.render();
    if(!this.over&&this.los){
      if(flotteVersenkt(x.aA)>=FL_SCHIFFE.length)this.finish('B');
      else if(flotteVersenkt(x.aB)>=FL_SCHIFFE.length)this.finish('A');
    }
  },
  // Ein Meer zeichnen: Schüsse des Angreifers + Antworten des Besitzers (+ eigene Schiffe, falls meins)
  meer(id,schuesse,antw,flotte){
    const zellen=$(id).children,stand={};
    schuesse.forEach((x,k)=>{const a=antw[k];if(a===undefined)stand[x.i]='o';
      else if(a==='w')stand[x.i]='w';else if(a==='t')stand[x.i]='t';
      else{a.slice(1).split('.').forEach(z=>stand[+z]='v');}});
    const schiff=new Set(flotte?flotte.flat():[]);
    const bild=!!Bild.img('fl_wasser'),brett=$(id),teil={};
    if(bild&&!brett.classList.contains('mitbild'))flBildVars(brett);
    if(bild&&flotte)flotte.forEach(s=>{const t=[...s].sort((a,b)=>a-b),L=t.length,quer=L<2||t[1]-t[0]===1,u=flSchiffUrl(L,quer);if(!u)return;
      t.forEach((z,k)=>{const p=L>1?k/(L-1)*100:0;
        teil[z]='url('+u+') '+(quer?p+'% 0':'0 '+p+'%')+' / '+(quer?L*100+'% 100%':'100% '+L*100+'%')+' no-repeat';});});
    if(bild&&!flotte){                                   // v16.27 (Liste C6): versenkte Schiffe im Zielmeer zeigen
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
      zellen[i].className=c;
      if(bild)zellen[i].style.background=teil[i]?teil[i]+',var(--fl-w) center/cover':'';
    }
  },
  render(){
    const r=this.rolle(),x=this.seiten(),L=this.lage();
    const ich=r,geg=r==='A'?'B':'A';
    if(r){
      // mein Meer: Schüsse des Gegners + meine Antworten; Zielmeer: meine Schüsse + seine Antworten
      this.meer('fl-meer',ich==='A'?x.sB:x.sA,this.a,this.flotte);
      this.meer('fl-ziel',this.s,ich==='A'?x.aB:x.aA,null);
      $('fl-tmeer').textContent='Deine Flotte';
      $('fl-tziel').textContent='Meer von '+nameOf(this.jid(geg));
    }else{
      this.meer('fl-meer',x.sB,x.aA,null);this.meer('fl-ziel',x.sA,x.aB,null);
      $('fl-tmeer').textContent='Meer von '+nameOf(this.jid('A'));
      $('fl-tziel').textContent='Meer von '+nameOf(this.jid('B'));
    }
    const kann=!!(r&&this.los&&!this.over&&L.dran===r);
    $('fl-ziel').classList.toggle('kann',kann);
    this.reiter(r,L);
    // Ton zum letzten Ergebnis (eigener wie fremder Schuss)
    const alle=x.aA.concat(x.aB),ton={n:alle.length,t:alle.filter(a=>a!=='w').length,v:flotteVersenkt(alle),
      tA:x.aB.filter(a=>a!=='w').length,tB:x.aA.filter(a=>a!=='w').length,vA:flotteVersenkt(x.aB),vB:flotteVersenkt(x.aA)};
    if(this._ton&&ton.n>this._ton.n){                   // neue Antwort: versenkt › Treffer › Wasser
      if(ton.v>this._ton.v){Klang.treffer(420);Saft.schuettel(6);}
      else if(ton.t>this._ton.t)Klang.treffer(780);else Klang.wand();
      // fein C4: Schild über dem Meer, in das geschossen wurde (Schüsse von A liegen bei B auf „fl-meer“, sonst auf „fl-ziel“).
      // Spieler sehen es nur für eigene Schüsse (kein goldenes „versenkt“ über der eigenen Flotte), Zuschauer für beide.
      const brett=sch=>(r==='B')===(sch==='A')?'fl-meer':'fl-ziel';
      for(const sch of ['A','B']){if(r&&sch!==r)continue;
        if(ton['v'+sch]>(this._ton['v'+sch]||0))this.schild(brett(sch),'Schiff versenkt! ⚓');
        else if(ton['t'+sch]>(this._ton['t'+sch]||0))this.schild(brett(sch),'Treffer! 💥');}
      if(ton.tA>(this._ton.tA||0))BotFig.punkt(this.jid('A'));else if(ton.tB>(this._ton.tB||0))BotFig.punkt(this.jid('B'));
    }
    this._ton=ton;
    const info=$('fl-info');
    const rest=a=>FL_SCHIFFE.length-flotteVersenkt(a);
    $('fl-stand').textContent=r?('Deine Schiffe: '+rest(this.a)+', Schiffe von '+nameOf(this.jid(geg))+': '+rest(ich==='A'?x.aB:x.aA)):
      (nameOf(this.jid('A'))+': '+rest(x.aA)+' Schiffe, '+nameOf(this.jid('B'))+': '+rest(x.aB)+' Schiffe');
    if(this.over){info.textContent='';return;}
    if(!this.los){info.textContent=r?(this.myRdy?'Warte auf '+nameOf(this.jid(geg))+' …':'Deine Flotte steht. Neu verteilen oder bereit?'):'Gleich geht es los …';return;}
    if(L.dran===null)info.textContent='Der Schuss fliegt …';
    else if(r&&L.dran===r)info.textContent='Du bist dran — tippe ins Zielmeer!';
    else info.textContent=nameOf(this.jid(L.dran))+' zielt …';
  },
  finish(sieger){
    if(this.over)return;this.over=true;this.wechselStopp();this.render();
    const sj=this.jid(sieger);duellEnde(sj);
    setTimeout(()=>{if(game===gFlotte)showOverlay(sj===myJid?'🏆 Du gewinnst!':'✨ '+nameOf(sj)+' gewinnt!','Alle Schiffe versenkt!');},900);
  },
  onLeave(){showOverlay('✨ Spiel beendet','Dein Gegner hat den Raum verlassen.');},
  destroy(){this.wechselStopp();$('fl-ready').style.display='none';$('fl-neu').style.display='none';}
};
$('fl-ready').onclick=()=>gFlotte.ready();
$('fl-neu').onclick=()=>gFlotte.neu();

registerGame('flotte',gFlotte);
