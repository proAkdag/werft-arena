/* ═ Kristallwacht · Spielobjekt gKoop (Datei 7 von 8, Reihenfolge in build.py JS_ORDER). Netzversand, Empfang, Bedienung, Laden, Ereignisse.
   Braucht DOM und Netz. Node-Proben lesen alle Teile über _tests/_koop_quelle.js. */
const gKoop={
  title:'💎 Kristallwacht',
  level:KP_LEVEL,
  levelFrei(i,sterneVon){const L=KP_LEVEL[i];if(!L)return false;   // kampagneErgebnis fragt auch nach dem Level hinter dem letzten
    return true;},   // alle Level offen (Kapitel I und II entfernt, Zero 21.12.)   // Heldenprobe (CP 1, L.probe): immer offen     // Belagerung und Wilde Wache immer offen
  // Zero 16.12. („das man da auch allein sich durchschlagen kann und keine bots dabei hat“): Allein-Modus des Kerns
  // (soloAllein, solo.js v16.55: kein Bot im Roster). Jedes Level trägt allein (Vertrag alleinLevel); gestimmt für ein Kind
  // allein (KP_*_SOLO, Simulation Team „allein“). Wählt das Kind „mit Bot“, spielt der Kader-Bot wie bisher mit.
  alleinLevel(){return true;},
  kinder(){return orderIds();},
  allein(){return this.kinder().length===1;},
  st:null,lv:0,ein:{},mein:{z:null,r:null},tasten:new Set(),tastatur:false,ladenReiter:'held',raf:0,takt:0,lauf:false,over:false,lastPub:0,zaps:[],fx:[],wahlKey:'',knopfKey:'',standKey:'',
  ladenZu:false,nebel:null,
  init(){
    this.lv=Math.max(0,Math.min(KP_LEVEL.length-1,levelWahl()|0));
    const L=KP_LEVEL[this.lv];
    this.st=kpNeu(this.kinder(),L);   // alle Helden frei (Kapitel I und II entfernt, Zero 21.12.)this.ein={};
    if(!isHost&&!L.wild)this.st.tore=[];                // Gast: die Torlage kommt vom Host (erster Zustand), vorher keine eigene zeigen
    this.mein={z:null,r:null};this.letzteR=null;if(this.stick)this.stick.reset();kpJp.ein('links');this.tasten.clear();this.ladenReiter='held';this.over=false;this.lauf=false;this.nestGesagt=0;this.nestOrte=[];this.zaps=[];this.fx=[];
    this.wahlKey='';this.knopfKey='';this.standKey='';this.ladenZu=!L.torWahl;Saft.reset();
    // Stufe 4.2: Karten am Kristall, vor der ersten Welle offen (dort wählt das Team die Tore)
    this.leisteAuf=!!L.lauf;this.marktReiter='sachen';this.leisteReiter=L.torWahl?'tore':'staerken';this.leisteBau='';this.leisteKey='';this._kaufNah=false;this.bereitW=0;this.leisteT=0;this.leisteArm=null;this.leisteZeiger=null;
    this.tastatur=this.tastatur||!!(typeof matchMedia==='function'&&matchMedia('(pointer:fine)').matches);
    this.hinweis();
    if(this.raf)cancelAnimationFrame(this.raf);
    const loop=()=>{try{this.zeichne();}catch(e){if(!this.zFehler){this.zFehler=1;clog('koop zeichne:',e.message);}}this.raf=requestAnimationFrame(loop);};this.raf=requestAnimationFrame(loop);
    clearInterval(this.takt);this.stand();this.wahlZeigen();this.knoepfe();
    runCountdown(()=>{if(game!==gKoop||this.over)return;this.lauf=true;this.wahlZeigen();
      if(isHost){let t0=performance.now();this.takt=setInterval(()=>{const t=performance.now(),dt=Math.min(3,(t-t0)/16.67);t0=t;this.schritt(dt);},16);}});
  },
  // Hinweiszeile; Tasten nur, wenn eine Tastatur da ist (Z42: feiner Zeiger oder schon eine Taste gedrückt)
  hinweis(){const L=KP_LEVEL[this.lv],el=$('kp-hint');if(!el||!L)return;
    const rek=L.belagerung&&kampagneRekordLesen('welle_'+L.stufe,'koop');
    const lauf=typeof HAELFTE!=='undefined'&&HAELFTE&&this.tastatur?'':this.tastatur?'WASD oder Pfeile: laufen. 1 2 3 oder Q E R: Fähigkeiten. Leertaste: bereit. B: Laden.':kpJp.an()?'Links lenkst du deinen Helden, rechts zündest du die Fähigkeiten.':'Tippe und halte, wohin dein Held läuft.';
    el.textContent=L.belagerung?(L.stufeDaten.name+', 24 Wellen.'+(rek?' Deine Bestmarke auf diesem Gerät: '+(rek>24?'alle 24 Wellen.':'Welle '+rek+' von 24.'):'')+' '+lauf):
      ((L.lehre||'Gegner kommen von überall.')+' '+lauf);},
  schritt(dt){
    if(!this.lauf||this.over)return;
    this.ein[myJid]=this.mein;
    this.kinder().forEach(j=>{if(!this.st.w[j])kpWaechterNeu(this.st,j);});
    const ev=kpSchritt(this.st,this.ein,dt);this.ereignisse(ev);
    const t=performance.now();
    // Z67: flinke Ereignisse aus Schritten ohne Versand puffern, sonst sieht der Gast die meisten Treffer nicht (höchstens 40)
    this.flink=(this.flink||[]).concat(ev.filter(kpFlink)).slice(-40);
    if(t-this.lastPub>45||ev.some(e=>!kpFlink(e))){this.senden(ev.filter(e=>!kpFlink(e)).concat(this.flink));this.flink=[];}
    if(ev.some(e=>e[0]==='gewonnen'||e[0]==='verloren'))this.ende(ev.some(e=>e[0]==='gewonnen'));
  },
  // Zustand an alle: Helden mit allem, was Knöpfe und Laden des Gastes brauchen (Gold, Punkte, Ränge, Abklingzeiten, Sachen)
  senden(ev){
    this.lastPub=performance.now();const st=this.st,w={};
    for(const j in st.w){const p=st.w[j];
      w[j]=[Math.round(p.x),Math.round(p.y),p.held?KP_HELDEN_LISTE.indexOf(p.held):-1,Math.ceil(p.lp),kpLpMax(p),p.stufe,Math.ceil(p.tot/60),p.pkt,
        Math.floor(p.xp),p.fp,Math.floor(p.gold),p.rang.join(''),p.cd.map(c=>Math.ceil(c/6)).join(','),p.items.map(id=>String.fromCharCode(97+KP_ITEM_PACK.indexOf(id))).join(''),p.trank,p.kraft,p.glueh>0?1:0,p.schutzW===st.welle?1:0,(p.sk||[]).join(''),p.krone?1:undefined,
        st.L.markt&&p.an?(p.wf|0)+p.an.map(id=>String.fromCharCode(97+KP_ITEM_PACK.indexOf(id))).join(''):undefined];}
    const b=st.buff;
    const fest=ev?ev.filter(e=>!kpFlink(e)):[],zaps=ev?ev.filter(kpFlink):[];
    // v16.44: Ereignisse zuverlässig (Treffer, Welle, gewonnen/verloren …), Zustand schnell. Beim Schluss
    // reist der Zustand zuverlässig VOR dem Ereignis: der Gast rechnet ende() mit dem letzten Stand.
    const schluss=fest.some(e=>e[0]==='gewonnen'||e[0]==='verloren');
    if(fest.length&&!schluss)rtSend({t:'ke',ev:fest});
    (schluss?rtSend:rtSendSchnell)({t:'ks',lv:this.lv,w,s:'',sn:kpGegnerPacken(st.s),rs:kpSchildPacken(st.s)||undefined,sp:kpSpottPacken(Object.keys(w),st.s)||undefined,sb:st.s.filter(kpGegnerBoss).map(s=>[Math.round(s.x),Math.round(s.y),Math.ceil(s.hp),s.max,KP_ART.indexOf(kpArt(s)),s.eis>0?2:s.frost>0?1:0,Math.round(kpSwingQ(s)*9)]),sw:kpSwingPacken(st.s)||undefined,
      k:st.k,km:st.kMax,welle:st.welle,p:Math.ceil(st.pause/60),ph:st.phase==='held'?1:0,ber:Object.keys(st.bereit),
      z:st.zonen.map(z=>[z[0],Math.round(z[1]),Math.round(z[2]),z[3]]),bf:[b.kschild>0?1:0,b.gold>0?1:0,b.leucht>0?1:0],
      to:st.tore,au:st.aufw,ka:st.kasse,ev:zaps.length?zaps:undefined,
      n:st.nSp,tn:st.torNeu||undefined,
      al:st.al?[Math.round(st.al.x),Math.round(st.al.y),st.al.z,Math.ceil(st.al.t/60),st.al.j?Object.keys(st.w).indexOf(st.al.j):-1]:undefined,pr:st.probe?Math.max(1,Math.ceil(st.probe.t/60)):undefined});   // Stufe 4.2: Spielerzahl (Kassenpreis) und Tore aus dieser Welle; ältere Gäste lesen beides nicht
    if(schluss)rtSend({t:'ke',ev:fest});
  },
  // Ziel gerichteter Fähigkeiten (Sprung): hat der Daumen den Stick kurz vor dem Tippen losgelassen, gilt die
  // zuletzt gelaufene Richtung (v16.61, Entwurf Antigravity 5.2). Nur clientseitig, das Paket bleibt {t:'kf',f,z}.
  zielEin(){const m=this.mein;return m.z||m.r||!this.letzteR?m:{z:null,r:this.letzteR};},
  // Eigene Wünsche: Host rechnet sofort, Gäste schicken sie (Z13: jede Wahl gilt nur für die eigene Figur)
  tu(art,wert){
    const st=this.st;if(!st)return;
    if(isHost){const ev=[];let ok=false;
      if(art==='h')ok=kpHeld(st,myJid,wert);else if(art==='f')ok=kpFaehigkeit(st,myJid,wert,ev,kpZielAus(st.w[myJid],this.zielEin()));
      else if(art==='l')ok=kpLernen(st,myJid,wert);else if(art==='k')ok=kpKauf(st,myJid,wert,ev);
      else if(art==='x')ok=kpVerkauf(st,myJid,wert);else if(art==='b')ok=kpBereit(st,myJid);
      else if(art==='t')ok=kpTorOeffnen(st,myJid,wert,ev);else if(art==='a')ok=kpEinzahlen(st,myJid,wert,ev);
      else if(art==='s')ok=kpStaerkeKauf(st,myJid,wert,ev);
      else if(art==='m')ok=kpRezeptKauf(st,myJid,wert,ev);else if(art==='w')ok=kpWuerfeln(st,myJid,ev);
      else if(art==='g')ok=kpGeben(st,myJid,wert[0],wert[1],ev);
      if(ok){this.ereignisse(ev);this.senden(ev);this.stand();this.wahlZeigen();this.knoepfe();}
      else if(art==='k'||art==='a'||art==='s'||art==='g'||art==='t'||art==='m')toast('Das geht gerade nicht.');
      return;}
    rtSend(art==='h'?{t:'kh',h:wert}:art==='f'?{t:'kf',f:wert,z:kpZielAus(st.w[myJid],this.zielEin())}:art==='l'?{t:'kl',f:wert}:
      art==='k'?{t:'kk',g:wert}:art==='x'?{t:'kx',i:wert}:art==='t'?{t:'kt',i:wert}:art==='a'?{t:'ka',a:wert}:art==='s'?{t:'kv',a:wert}:art==='m'?{t:'km',r:wert}:art==='w'?{t:'kw'}:
      art==='g'?{t:'kg',an:wert[0],m:wert[1]}:{t:'kb'});
  },
  onRt(from,d){
    if(isHost){const st=this.st;if(!st)return;
      if(d.t==='ki'){const ok=v=>Array.isArray(v)&&v.length===2&&v.every(Number.isFinite);this.ein[from]={z:ok(d.z)?d.z:null,r:ok(d.r)?d.r:null};return;}
      const ev=[];let ok=false;
      if(d.t==='kh')ok=kpHeld(st,from,d.h);
      else if(d.t==='kf')ok=kpFaehigkeit(st,from,d.f|0,ev,d.z||kpZielAus(st.w[from],this.ein[from]));
      else if(d.t==='kl')ok=kpLernen(st,from,d.f|0);
      else if(d.t==='kk')ok=kpKauf(st,from,d.g,ev);
      else if(d.t==='kx')ok=kpVerkauf(st,from,d.i|0);
      else if(d.t==='kb')ok=kpBereit(st,from);
      else if(d.t==='kt')ok=kpTorOeffnen(st,from,d.i|0,ev);
      else if(d.t==='ka')ok=kpEinzahlen(st,from,String(d.a),ev);
      else if(d.t==='kv')ok=kpStaerkeKauf(st,from,String(d.a),ev);
      else if(d.t==='km')ok=kpRezeptKauf(st,from,String(d.r),ev);
      else if(d.t==='kw')ok=kpWuerfeln(st,from,ev);
      else if(d.t==='kg')ok=kpGeben(st,from,String(d.an),d.m,ev);     // Geber ist immer der Absender (from)
      if(ok){this.ereignisse(ev);this.senden(ev);this.stand();this.wahlZeigen();}
      return;}
    if(d.t==='ks'&&this.st){
      // Gast: das Level kommt vom Host (G2: weicht die eigene Levelnummer ab, gilt die des Hosts)
      if(d.lv!=null&&d.lv!==this.lv&&KP_LEVEL[d.lv]){clog('koop: Level vom Host übernommen',this.lv,'→',d.lv);
        this.lv=d.lv;levelNr=d.lv;const alt=this.st;this.st=kpNeu(Object.keys(alt.w),KP_LEVEL[d.lv]);}
      const st=this.st,gegnerAlt=st.s,jetztG=performance.now();
      for(const j in d.w){const q=st.w[j]||(st.w[j]=kpHeldNeu(st,0,0));const a=d.w[j];let h,r,cd,it,sk,kr,an;
        [q.zx,q.zy,h,q.lp,q.lpm,q.stufe,q.totS,q.pkt,q.xp,q.fp,q.gold,r,cd,it,q.trank,q.kraft,q.glueh,q.schutz,sk,kr,an]=a;q.krone=kr?1:0;if(an){q.wf=+an[0];q.an=[...an.slice(1)].map(c=>KP_ITEM_PACK[c.charCodeAt(0)-97]);}q.sk=String(sk||'').split('').map(Number);
        q.held=h>=0?KP_HELDEN_LISTE[h]:null;q.rang=String(r).split('').map(Number);q.cd=String(cd).split(',').map(c=>(+c||0)*6);
        q.items=it?(String(it).includes(',')||String(it).length>KP_PLAETZE?String(it).split(','):String(it).split('').map(c=>KP_ITEM_PACK[c.charCodeAt(0)-97]).filter(Boolean)):[];q.tot=q.totS*60;if(q.x==null||!q.x){q.x=q.zx;q.y=q.zy;}}
      for(const j in st.w)if(!d.w[j])delete st.w[j];
      const genau=([x,y,hp,max,a,z,q])=>{const k=KP_ART[a]||'s1';return {x,y,hp,max,k,typ:k[0]==='s'?'s':k,eis:z===2?1:0,frost:z===1?1:0,boss:k==='b'||k==='g',swq:(q|0)/9};};   // Bosse, Glieder (und Hosts vor 16.12.: alles)
      // CP 1 (Fassungsschnitt v16.69): neue Packung in sn. Ein Host vor v16.69 schickt die alte Packung in s: nicht lesbar, dann nur Bosse.
      if(typeof d.sn==='string'){const nor=kpGegnerEntpacken(d.sn);kpSwingEntpacken(nor,d.sw);kpSchildEntpacken(nor,d.rs);kpSpottEntpacken(Object.keys(d.w||{}),nor,d.sp);st.s=nor.concat((d.sb||[]).map(genau));}
      else if(typeof d.s==='string')st.s=(d.sb||[]).map(genau);else st.s=(d.s||[]).map(genau);
      if(Array.isArray(gegnerAlt))kpGleiten(gegnerAlt,st.s);
      {const a=jetztG-(this.gleitT||0);this.gleitD=a<400?Math.max(35,Math.min(160,(this.gleitD||62)*0.8+a*0.2)):62;this.gleitT=jetztG;}   // Dauer = mittlerer Abstand der Pakete
      st.k=d.k;st.kMax=d.km;st.welle=d.welle;kpRandPruefen(st);if(d.to)st.tore=d.to;st.aufw=d.au||{};st.kasse=d.ka||{};st.pause=d.p*60;st.phase=d.ph?'held':'spiel';
      if(d.n>0){st.nSp=d.n|0;if(!st.L.belagerung)st.nW=st.nSp;}st.torNeu=d.tn|0;            // Stufe 4.2: der Gast rechnet Kassenpreis und Beute wie der Gastgeber
      st.bereit={};(d.ber||[]).forEach(j=>st.bereit[j]=1);
      st.zonen=(d.z||[]).map(z=>[z[0],z[1],z[2],z[3],1]);st.buff={kschild:d.bf[0],gold:d.bf[1],leucht:d.bf[2]};
      st.al=d.al?{x:d.al[0],y:d.al[1],z:d.al[2],t:d.al[3]*60,j:Object.keys(d.w)[d.al[4]]||null}:null;st.probe=d.pr?{t:d.pr*60}:null;   // Prüfungen (koop_altar.js)
      this.wahlZeigen();
      if(d.ev)this.keEreignisse(d.ev);                   // heute nur Zaps; ältere Hosts schickten alles hier
      if(!this.lauf)this.lauf=true;
      return;
    }
    if(d.t==='ke'&&this.st)this.keEreignisse(d.ev||[]);
  },
  // Offene Nester merkt sich jedes Gerät am Ort (das Paket trägt nur Leben und Ring)
  nestAuf(nx,ny){(this.nestOrte=this.nestOrte||[]).push([nx,ny,this.st&&this.st.welle]);},
  keEreignisse(ev){                                      // Gast: Ereignisse anwenden, Ende erkennen
    this.ereignisse(ev);
    if(ev.some(e=>e[0]==='gewonnen'||e[0]==='verloren'))this.ende(ev.some(e=>e[0]==='gewonnen'));
  },
  eingabe(){if(!isHost&&this.lauf)rtSend({t:'ki',z:this.mein.z,r:this.mein.r});},
  // Daumen-Knopf: liegt ein Punkt bereit und ist die Fähigkeit lernbar, lernt der Knopf (＋); sonst zündet er sie
  taste(f){const st=this.st;if(!st||!this.lauf||this.over)return;
    if(kpLernbar(st,myJid,f)){Klang.punkt();this.tu('l',f);return;}
    if(kpBereitF(st,myJid,f)){Klang.tipp();this.tu('f',f);}
    else{const p=st.w[myJid];if(p&&p.rang[f]===0)toast(f===2?'Die große Fähigkeit lernst du ab Stufe 6.':'Noch nicht gelernt: Du brauchst einen Punkt. Deine Stufe steigt durch Erfahrung.');}
  },
  knoepfe(){
    const box=$('kp-faeh'),st=this.st;if(!box||!st)return;
    const p=st.w[myJid],an=!!(st.held&&this.lauf&&!this.over&&st.phase==='spiel'&&p&&p.held);
    if(!an){if(!box.hidden){box.hidden=true;this.knopfKey='';}return;}
    const H=KP_HELDEN[p.held];
    const key=(this.tastatur?'T':'')+p.held+'|'+p.rang.join('')+'|'+p.fp+'|'+p.stufe+'|'+p.cd.map(c=>Math.ceil(c/15)).join(',')+'|'+(p.tot>0);
    if(key===this.knopfKey)return;this.knopfKey=key;box.hidden=false;
    [0,1,2].forEach(f=>{const b=$('kp-f'+(f+1)),F=H.f[f],r=p.rang[f],lern=kpLernbar(st,myJid,f);
      const voll=Math.max(1,kpAbkl(p,f)),rest=p.cd[f]>0&&r>0?Math.min(1,p.cd[f]/voll):0;
      b.className='kpf'+(lern?' lern':'')+(r===0?' leer':'')+(rest>0||p.tot>0?' kuehl':'');
      b.style.setProperty('--cd',(p.tot>0?1:rest).toFixed(3));
      b.setAttribute('aria-label',F.name+(lern?' lernen':'')+', Rang '+r+' von 3');b.title=F.name+': '+F.txt;   // C2: Name am PC
      b.innerHTML='<span class="kpf-em">'+kpKw('faehigkeit',F.id,F.em)+'</span><span class="kpf-rang">'+'●'.repeat(r)+'○'.repeat(3-r)+'</span>'+
        (lern?'<span class="kpf-plus">＋</span>':rest>0?'<span class="kpf-zeit">'+Math.ceil(p.cd[f]/60)+'</span>':'')+
        (this.tastatur?'<span class="kpf-taste">'+((typeof HAELFTE!=='undefined'&&HAELFTE==='b')?'IOP'[f]:f+1)+'</span>':'')+
        (lern?'<span class="kpf-name">'+F.name+'</span>':'');});   // C2: beim Lernen steht der Name daneben
  },
  // Wahl-Ebene über dem Spielfeld (#kp-wahl): Heldenwahl vor der ersten Welle, Laden in der Pause
  wahlZeigen(){
    const el=$('kp-wahl'),st=this.st;if(!el||!st)return;
    const ich=st.w[myJid];let key='',html='',klasse='kpwahl';
    if(this.lauf&&!this.over&&st.phase==='held'&&ich&&!ich.held){
      const da=Object.values(st.w).map(p=>p.held).filter(Boolean),fehlt=st.frei.find(h=>!da.includes(h));
      key='h'+da.join()+st.frei.join();
      html='<div class="kpw-kopf">Wähle deinen Helden</div><div class="kpw-reihe">'+
        KP_HELDEN_LISTE.map(h=>{const H=KP_HELDEN[h],frei=st.frei.includes(h);
          return '<button type="button" class="kpw-karte kph'+(frei?'':' zu')+'" data-h="'+h+'"'+(frei?'':' aria-disabled="true"')+'><span class="kpw-em">'+(frei?kpKw('held',h,H.em):'🔒')+'</span><b>'+H.name+'</b><small>'+
            (frei?H.rolle+'<br>'+H.f.map(F=>kpKw('faehigkeit',F.id,F.em)).join(' '):'')+'</small></button>';}).join('')+'</div>'+
        (da.length&&fehlt?'<div class="kpw-hinweis">Noch keiner nimmt '+kpKw('held',fehlt,KP_HELDEN[fehlt].em)+' '+KP_HELDEN[fehlt].name+'</div>':'');
    }else if(this.lauf&&!this.over&&st.phase==='held'){key='w';html='<div class="kpw-warte">Die anderen wählen noch …</div>';}
    else if(this.lauf&&!this.over&&ich&&ich.held&&!st.L.lauf&&kpLadenOffen(st)&&!this.ladenZu){
      const N=kpWellenZahl(st.L),voll=ich.items.length>=KP_PLAETZE,gold=Math.floor(ich.gold);
      const andere=Object.keys(st.w).filter(j=>j!==myJid&&st.w[j].held);
      // Reiter (Phase 3): Held (Gegenstände) · Kristall (Aufwertungen, gemeinsame Kasse) · Tore (Belagerung) · Geben (Mehrspieler)
      const reiter=[['held','🛒 Held']].concat(kpStaerkenOffen(st)?[['staerken','💪 Stärken']]:[],kpAufwOffen(st)?[['kristall','💎 Kristall']]:[],st.L.torWahl?[['tore','🚪 Tore']]:[],andere.length?[['geben','🤝 Geben']]:[]);
      if(!reiter.some(r=>r[0]===this.ladenReiter))this.ladenReiter='held';
      const R=this.ladenReiter;
      key='l'+R+'|'+gold+'|'+ich.items.join()+'|'+(ich.sk||[]).join('')+'|'+ich.fp+'|'+JSON.stringify(st.aufw)+JSON.stringify(st.kasse)+'|'+st.tore.join()+'|'+andere.map(j=>Math.floor(st.w[j].gold)).join();
      klasse='kpwahl laden';
      let inhalt='';
      if(R==='held')inhalt='<div class="kpl-gitter">'+KP_ITEM_LISTE.map(id=>{const I=KP_ITEMS[id],hat=ich.items.includes(id);
          const geht=!hat&&gold>=I.preis&&!voll;
          return '<button type="button" class="kpl-ware'+(geht?'':' aus')+'" data-k="'+id+'"'+(geht?'':' aria-disabled="true"')+'><span class="kpl-em">'+kpKw('laden',id,I.em)+'</span><span class="kpl-txt"><b>'+I.name+'</b><small>'+I.txt+'</small></span><span class="kpl-preis">'+(hat?'✓':I.preis)+'</span></button>';}).join('')+'</div>'+
        '<div class="kpl-meine"><span>Deine Sachen ('+ich.items.length+'/'+KP_PLAETZE+'):</span>'+(ich.items.length?ich.items.map((id,i)=>'<button type="button" class="kpl-mein" data-x="'+i+'" title="verkaufen für '+Math.floor(KP_ITEMS[id].preis/2)+'">'+kpKw('laden',id,KP_ITEMS[id].em)+'</button>').join(''):'<i>noch nichts</i>')+
        (ich.items.length?'<small>tippen = verkaufen (halber Preis)</small>':'')+'</div>';
      else if(R==='staerken')inhalt='<div class="kpw-unter">Nur für deine Figur. Jede Stufe kostet mehr.</div><div class="kpl-gitter kpl-vier">'+
        KP_STAERKEN_LISTE.map(id=>{const S=KP_STAERKEN[id],n=kpStaerke(ich,id),max=S.preis.length,preis=kpStaerkePreis(ich,id),fertig=preis==null,geht=!fertig&&gold>=preis;
          return '<button type="button" class="kpl-ware'+(geht?'':' aus')+'" data-s="'+id+'"'+(geht?'':' aria-disabled="true"')+'><span class="kpl-em">'+kpKw('staerke',id,S.em)+'</span><span class="kpl-txt"><b>'+S.name+': '+'●'.repeat(n)+'○'.repeat(max-n)+'</b><small>'+S.txt+'</small></span><span class="kpl-preis">'+(fertig?'✓':preis)+'</span></button>';}).join('')+'</div>';
      else if(R==='kristall')inhalt='<div class="kpw-unter">Alle zahlen in eine Kasse. Ein Tipp zahlt dein Gold ein, bis die Stufe bezahlt ist.</div><div class="kpl-gitter">'+
        KP_AUFW_LISTE.map(id=>{const A=KP_AUFW[id],n=st.aufw[id]|0,max=kpAufwMax(id),fertig=n>=max,preis=fertig?0:kpAufwPreis(id,n,st.nW),drin=st.kasse[id]|0;
          const geht=!fertig&&gold>0;
          return '<button type="button" class="kpl-ware'+(geht?'':' aus')+'" data-a="'+id+'"'+(geht?'':' aria-disabled="true"')+'><span class="kpl-em">'+kpKw('aufw',id,A.em)+'</span><span class="kpl-txt"><b>'+A.name+': '+(A.wieder?'Stufe '+n:'●'.repeat(n)+'○'.repeat(max-n))+'</b><small>'+A.txt+'</small></span><span class="kpl-preis">'+(fertig?'✓':drin+' / '+preis)+'</span></button>';}).join('')+'</div>';
      else if(R==='tore'){const extra=Math.max(0,st.tore.length-st.torMin);
        // Zero 16.12.: die Spieler wählen die Anzahl, die Lage würfelt sich jede Welle neu (Karte zeigt die Lage dieser Welle)
        // Zero 16.12.: wo die Tore liegen, sieht niemand; gewählt wird nur die Anzahl
        inhalt='<div class="kpw-unter">Jedes Tor bringt gleich viele Gegner. Jedes Tor über '+st.torMin+' gibt allen +'+Math.round(KP_TOR_BONUS*100)+' % Gold und Erfahrung. Woher sie kommen, weiß niemand.</div>'+
          '<div class="kpt-zahl" aria-label="offene Tore">'+(st.tore.length>8?'🚪 × '+st.tore.length:'🚪'.repeat(st.tore.length))+'</div>'+
          '<button type="button" class="kpt-mehr" data-t="1">🚪 Ein Tor mehr</button>'+
          '<div class="kpw-unter">Offen: <b>'+st.tore.length+'</b>. Beute +'+Math.round(KP_TOR_BONUS*100*extra)+' %</div>';}
      else if(R==='geben')inhalt='<div class="kpw-unter">Gold geben geht nur jetzt in der Pause</div><div class="kpg-liste">'+andere.map(j=>{const q=st.w[j],H=KP_HELDEN[q.held];
          return '<div class="kpg-zeile"><span class="cd" style="background:'+colorOf(j)+'"></span><b>'+kpKw('held',q.held,H.em)+' '+esc(nameOf(j))+'</b><span class="kpl-gold">🪙 '+Math.floor(q.gold)+'</span>'+
            [25,100].map(m=>'<button type="button" class="kpg-gib'+(gold>=m?'':' aus')+'" data-g="'+j+'" data-m="'+m+'"'+(gold>=m?'':' aria-disabled="true"')+'>+'+m+'</button>').join('')+'</div>';}).join('')+'</div>';
      html='<div class="kpw-kopf">🛒 Laden: <span class="kpl-gold">🪙 '+gold+'</span></div>'+
        '<div class="kpl-reiter">'+reiter.map(([id,t])=>'<button type="button" class="kpl-tab'+(id===R?' an':'')+'" data-r="'+id+'">'+t+'</button>').join('')+'</div>'+
        '<div class="kpw-unter">Welle '+Math.min(st.welle,N)+' kommt in <span class="kpl-zeit">'+Math.ceil(st.pause/60)+'</span> s</div>'+inhalt+
        '<button type="button" class="kpl-bereit">▶ Bereit'+(this.tastatur?' <small>('+((typeof HAELFTE!=='undefined'&&HAELFTE==='b')?'Enter':'Leertaste')+')</small>':'')+'</button>';
    }
    if(key===this.wahlKey)return;this.wahlKey=key;
    if(key&&el.hidden&&this.stick)this.stick.reset();   // CP 0: geht die Wahl auf, ruht der Stick (Finger darunter lenkt nicht weiter)
    el.className=klasse;el.hidden=!key;el.innerHTML=html;
    el.querySelectorAll('button').forEach(b=>b.onclick=()=>{
      if(b.dataset.r){this.ladenReiter=b.dataset.r;Klang.tipp();this.wahlZeigen();return;}
      if(b.getAttribute('aria-disabled')==='true'){if(b.dataset.h)toast('🔒 Sammle Sterne in den Lernkarten, um diesen Helden freizuschalten.');return;}
      Klang.tipp();
      if(b.dataset.h)this.tu('h',b.dataset.h);
      else if(b.dataset.k)this.tu('k',b.dataset.k);
      else if(b.dataset.a)this.tu('a',b.dataset.a);
      else if(b.dataset.s)this.tu('s',b.dataset.s);
      else if(b.dataset.t!=null)this.tu('t',+b.dataset.t);
      else if(b.dataset.g)this.tu('g',[b.dataset.g,+b.dataset.m]);
      else if(b.dataset.x!=null)this.tu('x',+b.dataset.x);
      else if(b.classList.contains('kpl-bereit'))this.bereitTippen();});
  },
  bereitTippen(){this.ladenZu=true;this.tu('b');this.wahlZeigen();this.stand();},
  ereignisse(ev){
    let neu=false;const st=this.st,evT=performance.now();   // evT: ein Zeitstempel je Bündel (Sprungkette, Nebentreffer)
    ev.forEach(e=>{
      if(e[0]==='hieb'){(this.hiebe=this.hiebe||[]).push({j:e[1],t:performance.now()});const p=st&&st.w[e[1]];
        if(p&&p.x!=null)Saft.funken(p.x,p.y,'#fff2c0',8,1.6,14);if(e[1]===myJid)Klang.probe('hieb')||Klang.tipp();}
      if(e[0]==='weicht'||e[0]==='spuck'||e[0]==='gheil')this.fx.push({e,t:performance.now()});
      if(e[0]==='zap'){const n=Number.isFinite(e[4])?e[4]:this.zaps.filter(z=>z.j===e[1]&&z.t===evT).length,rueck=[...this.zaps].reverse(),v=n>0&&rueck.find(z=>z.j===e[1]&&z.n===n-1),h=n>0&&rueck.find(z=>z.j===e[1]&&z.n===0);this.zaps.push({j:e[1],x:e[2],y:e[3],t:evT,n,v:v||null,h:h||null});/* n vom Kampfteil (B2-Nachtrag 03:10), sonst Reihenfolge im Bündel */if(e[1]===myJid&&Math.random()<0.4)Klang.tipp();}
      if(e[0]==='weg'){const b=e[4]==='b';Saft.funken(e[2],e[3],b?'#ffd84a':'#3ddc97',b?30:8,b?3:1.6,16);neu=true;
        if(b){Klang.punkt();Saft.schuettel(6);}}
      if(e[0]==='kristall'){Klang.crash();if(soloMitBot())BotFig.reagiere('staunt',1200);Saft.schuettel(e[3]>1?8:4);Saft.funken(KP_W/2,KP_H/2,'#b493ff',14,2.2,22);neu=true;}
      if(e[0]==='geschafft'){
        // v16.67: Bestmarke schon bei jeder geschafften Welle buchen (vorher nur in ende(): ein verlassener oder
        // abgebrochener Lauf verlor seine Wellen). rekVor = Marke vor diesem Lauf, für „Neue Bestmarke!“ im Schlussbild.
        if(st&&st.L.belagerung){if(this.rekVor==null)this.rekVor=kampagneRekordLesen('welle_'+st.L.stufe,'koop');kampagneRekord('welle_'+st.L.stufe,e[1]+1);}
        clog('koop welle',e[1]+1,'von',st?kpWellenZahl(st.L):'?');
        Klang.punkt();if(soloMitBot())BotFig.reagiere('jubel',2000);toast('🌊 Welle '+e[1]+' geschafft!'+(st&&st.L.laden&&!st.L.lauf?' Der Laden ist offen.':''));this.ladenZu=false;neu=true;}
      if(e[0]==='eiswelle')(this.eisWellen=this.eisWellen||[]).push({x:e[1],y:e[2],r:e[3],t:performance.now()});
      if(e[0]==='wuerfel'&&e[1]===myJid)Klang.tipp();
      if(e[0]==='nest'){if(e[1]===1){if(!this.nestGesagt){this.nestGesagt=1;toast('Vor einem Tor wächst ein Nest. Stell dich davor, wenn du dich traust!');}}
        else if(e[1]===2){this.nestAuf(e[2],e[3]);Klang.countdown(true);Saft.schuettel(4);toast('Das Nest ist offen! Wächter kommen.');}
        else{neu=true;Klang.probe('aufwertung')||Klang.punkt();Saft.funken(e[2],e[3],'#ff9a8a',24,2.6,24);toast('Nest zerstört! Dieses Tor ist zu. '+KP_NEST.gold+' Gold für alle.');}}
      if(e[0]==='altar')toast('Ein goldener Altar leuchtet am Rand. Wer wagt sich hin?');
      if(e[0]==='spiegel'){neu=true;const ich=e[1]===myJid,wer=esc(nameOf(e[1]));
        if(e[2]==='da'){Klang.countdown(true);toast(ich?'Du kämpfst gegen dein eigenes Abbild!':wer+' kämpft am Altar.');}
        else if(e[2]==='weg')toast(ich?'Dein Abbild verschwindet. Versuch es am nächsten Altar.':'Das Abbild am Altar ist fort.');}
      if(e[0]==='krone'){neu=true;Klang.probe('aufwertung')||Klang.punkt();const p=st&&st.w[e[1]];if(p&&p.x!=null)Saft.funken(p.x,p.y,'#ffd84a',26,3,26);
        toast(e[1]===myJid?'👑 Du hast dich selbst besiegt! Die Siegerkrone macht dich stärker.':'👑 '+esc(nameOf(e[1]))+' trägt jetzt die Siegerkrone!');}
      if(e[0]==='probe'){neu=true;if(e[1]===1){Klang.countdown(true);Saft.schuettel(8);toast('Ein Riese! Ihr könnt ihn nicht besiegen. Lauft und haltet durch!');}
        else{Klang.punkt();toast(e[1]===2?'Geschafft! '+e[2]+(e[2]===1?' Held steht':' Helden stehen')+' noch. Gold für alle!':'Der Riese zieht weiter. Es geht weiter!');}}
      if(e[0]==='pfall'){neu=true;Saft.funken(e[2],e[3],'#ff8a8a',12,2,20);if(e[1]===myJid)toast('Du ruhst dich aus. Feuere die anderen an!');}
      if(e[0]==='boss'){Klang.countdown(true);Saft.schuettel(5);toast('👑 '+e[1]+' kommt!');}
      if(e[0]==='teilt')toast('💥 Er teilt sich!');
      if(e[0]==='tor'){neu=true;Klang.probe('tor_auf')||Klang.countdown(true);   // Ton Phase 4 (Medienwerkstatt)
        toast('🚪 '+(e[2]===myJid?'Du hast':esc(nameOf(e[2]))+' hat')+' ein Tor geöffnet. Mehr Gegner, mehr Beute!');}
      if(e[0]==='aufw'){neu=true;Klang.probe('aufwertung')||Klang.punkt();const A=KP_AUFW[e[1]];if(A)toast('💎 '+A.em+' '+A.name+(A.wieder?'':' Stufe '+e[2])+' für alle!');}
      if(e[0]==='staerke'){neu=true;if(e[1]===myJid)Klang.probe('aufwertung')||Klang.punkt();}
      if(e[0]==='gibt'){neu=true;if(e[2]===myJid){Klang.punkt();toast('🤝 '+esc(nameOf(e[1]))+' schenkt dir '+e[3]+' Gold');}else if(e[1]===myJid)toast('🤝 '+e[3]+' Gold verschenkt');}
      if(e[0]==='schutz'){Saft.funken(e[2],e[3],'#ffe7a0',12,2,18);if(e[1]===myJid)toast('🕯️ Die Schutzlaterne hat dich gerettet');}
      if(e[0]==='kblitz')this.fx.push({e,t:performance.now()});
      if(e[0]==='welle'){Klang.countdown(true);this.welleT=performance.now();
        {const d=st&&!st.L.wild&&st.L.wellen&&st.L.wellen[e[1]-1];if(d&&d.muster&&KP_MUSTER_NAME[d.muster])toast(KP_MUSTER_NAME[d.muster]);}   // Wellen-Muster ansagen
        if(st&&st.L.lauf){if(performance.now()-(this.leisteT||0)>3000)this.leisteAuf=false;if(this.leisteReiter==='tore')this.leisteReiter='staerken';}}   // Stufe 4.2: die Welle beginnt, die Karten gehen zu (außer das Kind tippt gerade)   // welleT: Zange leuchtet 2 s ab Wellenbeginn
      if(e[0]==='haendler'){neu=true;const H=st&&st.L.haendler;if(H)Saft.funken(H.x,H.y,'#ffd84a',e[1]?16:8,2,18);if(e[1])Klang.punkt();
        toast(e[1]?'Ein Händler ist da.':'Der Händler zieht weiter.');}
      if(e[0]==='kauf'){neu=true;const p=st&&st.w[e[1]];if(p&&p.x!=null)Saft.funken(p.x,p.y,'#ffd84a',18,2.4,22);(this.kaeufe=this.kaeufe||[]).push({j:e[1],t:performance.now()});
        const was=e[2]==='donner'?'die Donnerklinge':e[2]==='phoenix'?'den Phönixschutz':e[2]==='eiswind'?'den Eiswind-Bogen':'den Donnerkern';
        if(e[1]===myJid){Klang.punkt();toast('Du hast '+was+'!');}else toast(esc(nameOf(e[1]))+' hat '+was+'.');}
      if(e[0]==='stufe'){neu=true;this.stufeAuf(e[1],e[2]);}   // CP 0: Lichtimpuls am Helden, eine Meldung je Bündel (stufeAuf)
      if(e[0]==='faellt'){neu=true;Saft.funken(e[2],e[3],'#ff8a8a',12,2,20);if(e[1]===myJid)toast('💫 Dein Held ist erschöpft. In 20 s ist er zurück am Kristall.');}
      if(e[0]==='trank'&&e[1]===myJid)toast('🧪 Heiltrank getrunken');
      if(e[0]==='spott')(this.spottFx=this.spottFx||[]).push({j:e[1],x:e[2],y:e[3],t:performance.now()});   // CP 1: Bindung beginnt
      if(e[0]==='heil')(this.heile=this.heile||[]).push({an:e[2],t:performance.now()});                       // CP 1: Laternenkind heilt
      if(e[0]==='schild')Saft.funken(e[1],e[2],'#bfeaff',6,1.4,12);
      if(e[0]==='fx'||e[0]==='blitz'||e[0]==='wurf')this.fx.push({e,t:performance.now()});
      if(e[0]==='helden'||e[0]==='zurueck'||e[0]==='faeh')neu=true;
    });
    if(neu){this.stand();this.wahlZeigen();this.knoepfe();}
  },
  // CP 0 (17.12.), Vollbild (buehne2, 17.12.): Anzeigen IM Feld an festen Plätzen (g_koop.css). Das Gerüst wird einmal gebaut,
  // danach wechseln nur Werte und Sichtbarkeit (visibility, nie display): nichts verschiebt das Feld. Welle oben links als Pille
  // mit dem Wort; Gold, Laden und dein Leben oben rechts; die Kristallzahl zeichnet zeichneBuehne() am
  // Kristall, hier steht sie nur als Text für Vorleseprogramme (.kpk-sr).
  stand(){
    const st=this.st,kopf=$('kp-stand');if(!st||!kopf||typeof kopf.querySelector!=='function')return;
    const N=kpWellenZahl(st.L),ich=st.w[myJid],held=!!(ich&&ich.held&&st.held);
    if(!kopf.querySelector('.kpk-krist')){
      kopf.className='kpkopf';kopf.setAttribute('role','status');
      kopf.innerHTML='<span class="kpk-welle">'+kpSym('welle')+'<span class="kpk-wt">Welle <b></b> <small></small></span></span>'+
        '<span class="kpk-wert kpk-gold">'+kpSym('gold')+'<span class="kpk-sr">Gold </span><b></b></span>'+
        '<button type="button" class="kpk-knopf kpk-laden" aria-label="Laden öffnen">'+kpSym('laden')+'</button>'+
        '<span class="kpk-lp" role="img"><i></i></span><span class="kpk-krist kpk-sr"></span>';
      kopf.querySelector('.kpk-laden').onclick=()=>this.ladenKnopf();}
    const setz=(sel,t)=>{const el=kopf.querySelector(sel);if(el&&el.textContent!==t)el.textContent=t;};
    // nur echte Elemente (Node-Suiten liefern Attrappen ohne Kinder, Datensatz und Klassenliste)
    const zeig=(sel,an)=>{const el=kopf.querySelector(sel);if(!(el&&el.classList&&typeof el.classList.toggle==='function'&&el.dataset&&typeof el.setAttribute==='function'))return null;
      el.classList.toggle('kpk-weg',!an);return el;};
    setz('.kpk-krist','Kristall: '+Math.max(0,Math.ceil(st.k))+' von '+st.kMax+' Leben');
    setz('.kpk-welle b',String(Math.min(st.welle,N)));setz('.kpk-welle small','von '+N);
    setz('.kpk-gold b',held?String(Math.floor(ich.gold)):'');zeig('.kpk-gold',held);
    const lp=zeig('.kpk-lp',held);
    if(lp&&held){const lm=ich.lpm||kpLpMax(ich),q=Math.max(0,Math.min(1,ich.lp/lm)),i=lp.firstChild;
      if(i&&i.style)i.style.width=Math.round(q*100)+'%';lp.dataset.q=q>0.5?'gut':q>0.25?'mittel':'knapp';
      lp.setAttribute('aria-label','Dein Leben: '+Math.ceil(Math.max(0,ich.lp))+' von '+lm);}
    {const lb=zeig('.kpk-laden',st.L.lauf?!!this._kaufNah:!!(st.held&&st.L.laden&&kpLadenOffen(st)&&this.ladenZu&&(st.welle>1||st.L.torWahl)));
      if(lb&&st.L.lauf){lb.setAttribute('aria-pressed',String(!!this.leisteAuf));lb.setAttribute('aria-label',this.leisteAuf?'Laden schließen':'Laden öffnen');}}
    // Hinweis nur vor dem Gefecht (Heldenwahl, Countdown); er liegt unter der Bühne außerhalb des Flusses
    const h=$('kp-hint');if(h&&h.classList)h.classList.toggle('kp-aus',!!(this.lauf&&st.phase!=='held'));
  },
  ende(gewonnen){
    if(this.over)return;this.over=true;this.lauf=false;clearInterval(this.takt);this.stand();this.wahlZeigen();this.knoepfe();
    const st=this.st,L=st.L,N=kpWellenZahl(L),sterne=kpSterne(st,gewonnen),welle=gewonnen?N:Math.min(st.welle,N);
    // Eichung des Kind-Modells (ENTWURF §5): eine Zeile je Partie im Verbindungsprotokoll
    clog('koop ende',L.id,gewonnen?'geschafft':'fast','Kristall '+st.k+'/'+st.kMax,'Welle '+welle+'/'+N,
      (st.n/60).toFixed(0)+' s (Host-Schritte)',soloMode?'solo':'mp '+Object.keys(st.w).length,
      Object.values(st.w).map(p=>(p.held||'?')+' St.'+p.stufe+' '+p.items.join('+')).join(' · '));
    const ids=this.kinder(),allein=ids.length===1,summe=ids.reduce((a,j)=>a+((st.w[j]&&st.w[j].pkt)||0),0);
    const beitr=allein?'Du hast '+summe+' Schleimis gestoppt!':   // Zero 16.12.: allein gespielt, kein „zusammen“
      'Zusammen '+summe+' Schleimis gestoppt! ('+ids.map(j=>{const p=st.w[j],H=p&&p.held&&KP_HELDEN[p.held];
      return (j===myJid?'Du':nameOf(j))+(H?' '+H.em+' St. '+p.stufe:'')+': '+((p&&p.pkt)||0);}).join(', ')+')';
    // Z30: Bestmarke der Belagerung je Stufe, gerätelokal (nur Solo gespeichert)
    let rek='';
    if(L.belagerung){const vor=this.rekVor!=null?this.rekVor:kampagneRekordLesen('welle_'+L.stufe,'koop'),wert=gewonnen?N+1:welle;
      const r=kampagneRekord('welle_'+L.stufe,wert),neu=r.neu||(soloMode&&!soloGeist&&wert>vor);this.rekVor=null;
      rek=neu?' Neue Bestmarke!':vor?' Bestmarke: Welle '+Math.min(N,vor)+(vor>N?' (geschafft)':'')+'.':'';}
    setTimeout(()=>{if(game!==gKoop)return;
      kampagneErgebnis(sterne);                         // Vertrag v16.36: vor showOverlay
      showOverlay(gewonnen?(allein?'🏆 Geschafft!':'🏆 Gemeinsam geschafft!'):'✨ Fast! Welle '+welle+' von '+N,
        (gewonnen?'Der Kristall leuchtet weiter ('+st.k+' von '+st.kMax+'). ':'Die Schleimis waren diesmal zu viele. ')+beitr+rek,allein?'🔁 Nochmal!':'🔁 Nochmal zusammen!');},700);
  },
  // Kaufkarte (DOM #kp-haendler, liegt in .kpbuehne vor der Wahl-Ebene): nur bei Nähe des eigenen Helden. Gerüst einmal, danach Texte
  // und Klassen. Gekauft wird nur, wenn eine Berührung AUF dem Knopf beginnt und dort endet (pointerdown merkt die Zeiger-Id,
  // pointerup derselben Id im Knopf kauft); ein Finger, der schon lag (Stick, Fähigkeit), erzeugt hier kein pointerdown.
  // Tastatur: K (nur bei Nähe), Enter und Leertaste am Knopf. Ort je Lage im CSS (g_koop.css „Stufe 3“).
  haendlerZeigen(){const el=$('kp-haendler'),st=this.st;if(!el||!st||typeof el.querySelector!=='function'||!el.style||typeof el.style.setProperty!=='function')return;
    const H=kpHaendler(st),ich=st.w[myJid],an=!!(H&&this.lauf&&!this.over&&ich&&ich.held&&!(ich.tot>0)&&kpHaendlerNah(st,ich));
    if(!an){if(!el.hidden){el.hidden=true;this.kaufZeiger=null;}this.haendlerKey='';this.kaufFenster(false);return;}
    this.kaufFenster(true);
    if(!el.querySelector('.kphd-kauf')){
      el.innerHTML='<div class="kphd-kopf"><span class="kphd-em"></span><b class="kphd-name"></b></div><div class="kphd-rezept" role="img"></div>'+
        '<div class="kphd-zeile"><span class="kphd-info"></span><button type="button" class="kphd-kauf"></button></div>';
      const b=el.querySelector('.kphd-kauf');
      b.addEventListener('pointerdown',e=>{this.kaufZeiger=e.pointerId;e.stopPropagation();});
      b.addEventListener('pointerup',e=>{const z=this.kaufZeiger;this.kaufZeiger=null;if(z!==e.pointerId)return;const r=b.getBoundingClientRect();
        if(e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom)this.kaufen();
        if(typeof b.blur==='function')b.blur();});   // Fokus nicht im Knopf lassen: sonst kauft später die Leertaste
      b.addEventListener('pointercancel',()=>{this.kaufZeiger=null;});
      b.addEventListener('pointerleave',()=>{this.kaufZeiger=null;});   // Maus, Trackpad, Stift: Druck im Knopf, Lösen außerhalb darf später nicht kaufen
      b.addEventListener('click',e=>{if(e.detail===0)this.kaufen();});}   // nur Tastatur; Berührung und Maus kaufen über pointerup
    const I=KP_ITEMS[H.ware]||{},R=H.rezept,its=ich.items||[],hat=its.includes(H.ware)||!!(R&&its.includes(R.wird)),gold=Math.floor(ich.gold||0),kann=kpHaendlerKann(st,myJid);
    {const [hx]=this.zuSicht(Math.min(H.x-12,KP_W-40),0),[,hy]=this.zuSicht(0,H.y-34);
      el.style.setProperty('--hr',((1-hx)*100).toFixed(2)+'%');el.style.setProperty('--hb',((1-hy)*100).toFixed(2)+'%');}   // Unterkante 34 über dem Händler: das „Du“ des Helden bleibt frei
    const key=H.ware+'|'+gold+'|'+hat+'|'+kann;if(key===this.haendlerKey){if(el.hidden)el.hidden=false;return;}this.haendlerKey=key;
    const W=KP_ITEMS[R&&R.wird]||{},zeichen=id=>kpKw('laden',id,(KP_ITEMS[id]||{}).em||'');
    el.className='kphd'+(kann||hat?'':' matt')+(hat?' hat':'');
    el.querySelector('.kphd-em').innerHTML=zeichen(H.ware);el.querySelector('.kphd-name').textContent=I.name||'';
    const rz=el.querySelector('.kphd-rezept');
    if(R){rz.innerHTML=R.aus.map(zeichen).join('<span>+</span>')+'<span>+</span>'+zeichen(H.ware)+'<span>→</span>'+zeichen(R.wird)+'<small>'+(W.name||'')+'</small>';
      rz.setAttribute('aria-label',R.aus.map(id=>(KP_ITEMS[id]||{}).name).join(', ')+' und '+I.name+' werden zur '+(W.name||'')+'.');}
    el.querySelector('.kphd-info').textContent=hat?'Gekauft.':kann?'Dein Gold: '+gold+'.':gold<H.preis?'Dir fehlt Gold. Du hast '+gold+'.':'Das geht gerade nicht.';
    const b=el.querySelector('.kphd-kauf');b.innerHTML='Kaufen '+kpSym('gold')+' '+H.preis;b.setAttribute('aria-label',(I.name||'')+' kaufen für '+H.preis+' Gold');
    b.classList.toggle('aus',!kann);b.classList.toggle('kphd-weg',hat);if(kann)b.removeAttribute('aria-disabled');else b.setAttribute('aria-disabled','true');
    el.hidden=false;},
  // Solange die Karte offen ist: Lösen oder Abbrechen des gemerkten Zeigers irgendwo im Fenster räumt den Druck (die Maus hat immer
  // dieselbe Zeiger-Id); andere Finger (Stick-Daumen) räumen ihn nicht. Jedes Lösen nimmt dem Kaufknopf den Fokus. Der Knopf sieht sein pointerup vor dem Fenster.
  // Abgebaut beim Schließen der Karte und in destroy. Tastatur (Tab, Enter, Leertaste) erzeugt kein pointerup und bleibt unberührt.
  kaufFenster(an){if(typeof addEventListener!=='function')return;
    if(an&&!this.kaufAb){const f=e=>{if(e&&e.pointerId===this.kaufZeiger)this.kaufZeiger=null;const b=document.querySelector('#kp-haendler .kphd-kauf');
        if(b&&document.activeElement===b&&typeof b.blur==='function')b.blur();};
      addEventListener('pointerup',f);addEventListener('pointercancel',f);
      this.kaufAb=()=>{removeEventListener('pointerup',f);removeEventListener('pointercancel',f);};}
    else if(!an&&this.kaufAb){this.kaufAb();this.kaufAb=null;}},
  // ── Stufe 4.2 · Kaufen am Kristall (Level mit L.lauf, heute die Belagerung). Steht der eigene Held am Kristall, zeigt die
  //    Kopfzeile den Laden-Knopf (.kpk-laden). Erst ein Tipp darauf öffnet die Karten (#kp-leiste, in .kpbuehne vor der
  //    Wahl-Ebene); wer weggeht, schließt sie. Vor der ersten Welle sind sie überall offen. Reiter: Stärken (eigene Figur),
  //    Kristall (Kasse), Sachen, Tore, Geben. Der Laden der Pause entfällt in diesen Leveln.
  //    Gekauft wird nur, wenn eine Berührung AUF einer Karte beginnt und auf derselben endet; ein Finger, der schon lag (Stick,
  //    Fähigkeit), erzeugt hier kein pointerdown. Solange der Finger auf einer Karte liegt, nennt die Infozeile, was sie tut.
  //    Das Gerüst steht je Reiter einmal, danach ändern sich nur Texte und Klassen: Gold ändert sich mit jedem Treffer, ein neu
  //    gesetzter Knopf verlöre die Berührung, die auf ihm liegt.
  //    Nähe mit Spielraum: Knopf ab KP_KAUF_R, weg erst 10 weiter (Rückstoß flackert nicht); der Host lässt KP_KAUF_TOL zu.
  kaufNah(){const st=this.st,ich=st&&st.w[myJid];
    return this._kaufNah=!!(st&&st.L.lauf&&this.lauf&&!this.over&&ich&&kpAmKristall(st,ich,KP_KAUF_R+(this._kaufNah?10:0)));},
  // Stufe 4.3: Am Markt gehen die Karten von selbst auf (der Weg dorthin ist die Entscheidung); ✕ schließt sie bis zum Weggehen.
  marktNah(){const st=this.st,ich=st&&st.w[myJid];
    return this._marktNah=!!(st&&st.L.markt&&this.lauf&&!this.over&&kpMarktNah(st,ich,KP_HAENDLER_R+(this._marktNah?10:0)));},
  leisteZeigen(){const el=$('kp-leiste'),st=this.st;if(!el||!st||typeof el.querySelectorAll!=='function')return;
    const war=this._kaufNah,nah=this.kaufNah();if(war&&!nah)this.leisteAuf=false;   // wer weggeht, schließt die Karten
    if(nah!==war)this.stand();
    const amM=this.marktNah();if(!amM)this.marktZu=false;const markt=amM&&!this.marktZu;
    if(!markt&&(!nah||!this.leisteAuf)){if(!el.hidden){el.hidden=true;this.leisteZeiger=null;this.leisteArm=null;}return;}
    if(!el._bereit){el._bereit=1;
      const knopf=e=>{const z=typeof document.elementFromPoint==='function'?document.elementFromPoint(e.clientX,e.clientY):e.target;return z&&z.closest?z.closest('#kp-leiste button'):null;};
      el.addEventListener('pointerdown',e=>{const b=knopf(e);this.leisteZeiger=b?{id:e.pointerId,b}:null;this.leisteT=performance.now();e.stopPropagation();this.leisteZeigen();});   // Infozeile nennt sofort, was die Karte tut
      el.addEventListener('pointerup',e=>{const z=this.leisteZeiger;this.leisteZeiger=null;e.stopPropagation();if(!z||z.id!==e.pointerId||knopf(e)!==z.b)return;
        this.leisteTipp(z.b.dataset.q,z.b);if(typeof z.b.blur==='function')z.b.blur();});   // Fokus nicht im Knopf lassen: sonst kauft später die Leertaste
      el.addEventListener('pointercancel',()=>{this.leisteZeiger=null;});
      el.addEventListener('pointerleave',()=>{this.leisteZeiger=null;});
      el.addEventListener('click',e=>{if(e.detail!==0)return;const b=e.target&&e.target.closest?e.target.closest('button'):null;if(b&&b.dataset.q)this.leisteTipp(b.dataset.q,b);});   // nur Tastatur
      // Jedes Lösen und Abbrechen irgendwo im Fenster nimmt den Knöpfen der Leiste den Fokus (wie kaufFenster beim Händler):
      // sonst behielte ein Knopf ihn nach einem Druck, der außerhalb endete, und die Leertaste kaufte später
      if(typeof addEventListener==='function'){const weg=()=>{const a=document.activeElement;if(a&&a!==el&&el.contains(a)&&typeof a.blur==='function')a.blur();};
        addEventListener('pointerup',weg);addEventListener('pointercancel',weg);}}
    const ich=st.w[myJid],gold=Math.floor(ich.gold||0),andere=Object.keys(st.w).filter(j=>j!==myJid&&st.w[j].held);
    const sachenHier=!st.L.markt||kpVorStart(st);   // Shop getrennt: Sachen gibt es beim Händler (vor Welle 1 überall)
    const reiter=markt?[['sachen',kpSym('laden')||'🛒','Sachen'],['markt',kpKw('laden','donner','🌩️'),'Rezepte']]
      :[['staerken',kpKw('staerke','kraft','💪'),'Stärken'],['kristall',kpKw('aufw','haut','💎'),'Kristall']].concat(sachenHier?[['sachen',kpSym('laden')||'🛒','Sachen']]:[],
        st.L.torWahl?[['tore','🚪','Tore']]:[],andere.length?[['geben','🤝','Geben']]:[]);
    if(markt){if(this.marktReiter!=='markt')this.marktReiter='sachen';}else if(!reiter.some(r=>r[0]===this.leisteReiter))this.leisteReiter='staerken';
    const R=markt?this.marktReiter:this.leisteReiter,arm=this.leisteArm&&performance.now()<this.leisteArm.bis?this.leisteArm.id:'';
    // Karte: [Schlüssel, Zeichen, Name, Zeile, Preis, geht, Grund wenn nicht, Klasse, Beschreibung]
    let K=[],info='';const ganz='Das ist schon ganz ausgebaut.',arm0='Dafür fehlt dir Gold.';
    if(R==='markt'){info='Bring zwei Teile mit. Der Händler hat das dritte und verbindet sie.';
      K=KP_REZEPT_LISTE.map(id=>{const I=KP_ITEMS[id],A=kpRezeptAngebot(st,myJid,id),hat=kpHat(ich,id),teile=KP_REZEPTE[id].aus;
        const zeile=teile.map(t=>kpHat(ich,t)?'●':'○').join(''),fehlt=A&&A.fehlt?KP_ITEMS[A.fehlt].name:'';
        return ['m:'+id,kpKw('laden',id,I.em),I.name,zeile,hat?'✓':A?String(A.preis):'–',!!A&&gold>=A.preis,
          hat?'Das hast du schon.':A?'Dafür fehlt dir Gold.':'Dafür brauchst du zwei der drei Teile: '+teile.map(t=>KP_ITEMS[t].name).join(', ')+'.',hat?' hat':'',
          (A?(fehlt?'Der Händler gibt dir '+fehlt+' dazu und verbindet: ':'Der Händler verbindet: '):'Aus ')+teile.map(t=>KP_ITEMS[t].name).join(', ')+'. Ein Platz statt drei. '+I.txt];});}
    else if(R==='staerken'){info='Nur für deine Figur. Jede Stufe kostet mehr.';
      K=KP_STAERKEN_LISTE.map(id=>{const S=KP_STAERKEN[id],n=kpStaerke(ich,id),max=S.preis.length,preis=kpStaerkePreis(ich,id),fertig=preis==null;
        return ['s:'+id,kpKw('staerke',id,S.em),S.name,'●'.repeat(n)+'○'.repeat(max-n),fertig?'✓':String(preis),!fertig&&gold>=preis,fertig?ganz:arm0,'',S.txt];});}
    else if(R==='kristall'){info='Alle zahlen in eine Kasse. Ein Tipp zahlt dein Gold ein.';
      K=KP_AUFW_LISTE.map(id=>{const A=KP_AUFW[id],n=st.aufw[id]|0,max=kpAufwMax(id),fertig=n>=max,preis=fertig?0:kpAufwPreis(id,n,st.nW),drin=st.kasse[id]|0;
        return ['a:'+id,kpKw('aufw',id,A.em),A.name,A.wieder?'Stufe '+n:'●'.repeat(n)+'○'.repeat(max-n),fertig?'✓':drin+' / '+preis,!fertig&&gold>0,fertig?ganz:arm0,'',A.txt];});}
    else if(R==='sachen'){const voll=ich.items.length>=KP_PLAETZE;
      info=arm?KP_ITEMS[arm].name+': Noch einmal tippen verkauft für '+Math.floor(KP_ITEMS[arm].preis/2)+' Gold.':'Deine Plätze: '+ich.items.length+' von '+KP_PLAETZE+'.';
      // Belagerung: Trank, drei Angebote und Würfel stehen fest, dahinter die eigenen Sachen zum Verkaufen
      const wb=!!(st.L.markt&&ich.an),fest=wb?['trank',...ich.an]:KP_ITEM_LISTE;
      K=fest.concat(wb?ich.items.filter(id=>!fest.includes(id)&&!KP_ITEMS[id].rezept):[]).map(id=>{const I=KP_ITEMS[id],hat=ich.items.includes(id),halb=Math.floor(I.preis/2);
        return ['k:'+id,kpKw('laden',id,I.em),I.name,'',hat?(arm===id?'+'+halb+' ?':'✓'):String(I.preis),hat||(gold>=I.preis&&!voll),gold<I.preis?arm0:'Deine Plätze sind voll.',hat?(arm===id?' hat arm':' hat'):'',
          I.txt+(hat?'. Zweimal tippen verkauft für '+halb+' Gold.':'')];});
      if(wb){if(!arm)info='Heute im Angebot. '+info;K.splice(fest.length,0,['w:1','🎲','Neu würfeln','',ich.wf>0?'1×':'–',ich.wf>0,'In der nächsten Welle kannst du wieder würfeln.','','Tauscht die drei Angebote aus, einmal je Welle.']);}}
    else if(R==='tore'){const extra=Math.max(0,kpTorZaehlt(st)-st.torMin),neu=st.torNeu|0;
      info='Offen: '+st.tore.length+'. Beute +'+Math.round(KP_TOR_BONUS*100*extra)+' %'+(neu?', ab der nächsten Welle +'+Math.round(KP_TOR_BONUS*100*(extra+neu))+' %.':'.');
      K=[['t:1','🚪','Ein Tor mehr','','+'+Math.round(KP_TOR_BONUS*100)+' %',true,'','',
        'Jedes Tor bringt gleich viele Gegner und allen +'+Math.round(KP_TOR_BONUS*100)+' % Gold und Erfahrung. Es zählt ab der nächsten Welle.']];}
    else if(R==='geben'){info='Gold an ein anderes Kind geben.';
      andere.forEach(j=>{const q=st.w[j],H=KP_HELDEN[q.held]||{};[25,100].forEach(m=>K.push(['g:'+m+':'+j,kpKw('held',q.held,H.em||''),nameOf(j),String(Math.floor(q.gold||0)),'+'+m,gold>=m,arm0,'',m+' Gold an '+nameOf(j)]));});}
    const bau=R+'|'+reiter.map(r=>r[0]).join()+'|'+K.map(k=>k[0]).join();
    if(bau!==this.leisteBau){this.leisteBau=bau;this.leisteKey='';this.leisteZeiger=null;
      el.innerHTML='<div class="kplst-kopf">'+reiter.map(([id,em,name])=>'<button type="button" class="kplst-tab'+(R===id?' an':'')+'" data-q="r:'+id+'" aria-pressed="'+(R===id)+'" aria-label="'+name+'" title="'+name+'">'+em+'<span>'+name+'</span></button>').join('')+
        '<span class="kplst-gold">'+kpSym('gold')+'<b></b></span><button type="button" class="kplst-bereit" data-q="b" hidden></button><button type="button" class="kplst-zu" data-q="z" aria-label="Schließen" title="Schließen">'+(kpSym('kreuz')||'✕')+'</button></div>'+
        '<div class="kplst-info"></div><div class="kplst-karten kplst-'+R+'">'+K.map(k=>'<button type="button" class="kplst-k" data-q="'+esc(k[0])+'"><span class="kplst-em">'+k[1]+'</span><b>'+esc(k[2])+'</b><i></i><small></small></button>').join('')+'</div>';}
    const zb=this.leisteZeiger&&this.leisteZeiger.b,druck=zb&&zb.dataset?zb.dataset.q||'':'';
    const pauseS=st.pause>0?Math.ceil(st.pause/60):0,bereit=pauseS>0&&this.bereitW!==st.welle;
    const key=gold+'|'+arm+'|'+druck+'|'+pauseS+'|'+bereit+'|'+info+'|'+K.map(k=>k[3]+'~'+k[4]+'~'+k[5]+'~'+k[7]).join('|');
    if(key===this.leisteKey){if(el.hidden)el.hidden=false;return;}this.leisteKey=key;
    const bs=el.querySelectorAll('.kplst-k');
    K.forEach((k,n)=>{const b=bs[n];if(!b)return;const kl='kplst-k'+(k[5]?'':' aus')+k[7];
      if(b.className!==kl)b.className=kl;
      if(k[5])b.removeAttribute('aria-disabled');else b.setAttribute('aria-disabled','true');
      b.dataset.grund=k[5]?'':k[6];
      const i=b.querySelector('i'),s=b.querySelector('small');if(i.textContent!==k[3])i.textContent=k[3];if(s.textContent!==k[4])s.textContent=k[4];
      b.setAttribute('aria-label',k[2]+(k[3]?', '+k[3]:'')+', '+(k[4]==='✓'?'fertig':k[4])+'. '+k[8]);b.title=k[2]+': '+k[8];});
    const dk=druck&&K.find(k=>k[0]===druck),inf=el.querySelector('.kplst-info'),txt=dk?dk[2]+': '+dk[8]:info;
    if(inf&&inf.textContent!==txt)inf.textContent=txt;
    {const gb=el.querySelector('.kplst-gold b');if(gb&&gb.textContent!==String(gold))gb.textContent=String(gold);}   // Gold (Handy hoch: die Kopfzeile ruht)
    const bb=el.querySelector('.kplst-bereit');
    if(bb){bb.hidden=!bereit;const t=bereit?'▶ <span>Bereit</span> ('+pauseS+')':'';if(bb.innerHTML!==t){bb.innerHTML=t;bb.setAttribute('aria-label',bereit?'Bereit, die Welle kommt in '+pauseS+' s':'');}}   // Handy hoch: nur ▶ und Sekunden
    el.hidden=false;},
  leisteTipp(q,b){const st=this.st;if(!st||!this.lauf||this.over)return;const t=String(q).split(':'),art=t[0],id=t[1];
    this.leisteT=performance.now();
    if(art==='r'){if(this._marktNah&&!this.marktZu)this.marktReiter=id;else this.leisteReiter=id;this.leisteArm=null;Klang.tipp();this.leisteZeigen();return;}
    if(art==='z'){if(this._marktNah)this.marktZu=true;else this.leisteAuf=false;Klang.tipp();this.leisteZeigen();this.stand();return;}
    if(art==='b'){Klang.tipp();this.bereitW=st.welle;this.tu('b');this.leisteKey='';return;}
    const ich=st.w[myJid];if(!ich||!(art==='m'?kpMarktNah(st,ich):art==='k'||art==='w'?kpSachenOffen(st,myJid):kpAmKristall(st,ich)))return;
    if(art==='k'&&ich.items.includes(id)){const jetzt=performance.now();   // eigene Sache: erst der zweite Tipp verkauft
      if(jetzt-((this.leisteGekauft||{})[id]||-1e9)<1500)return;   // gerade gekauft: ein schneller Doppel- oder Dreifachtipp verkauft nicht
      if(this.leisteArm&&this.leisteArm.id===id&&jetzt<this.leisteArm.bis){this.leisteArm=null;Klang.tipp();this.tu('x',ich.items.indexOf(id));}
      else{this.leisteArm={id,bis:jetzt+3000};Klang.tipp();}
      this.leisteKey='';return;}
    if(b&&typeof b.getAttribute==='function'&&b.getAttribute('aria-disabled')==='true'){toast(b.dataset.grund||'Das geht gerade nicht.');return;}
    Klang.tipp();
    if(art==='k')(this.leisteGekauft=this.leisteGekauft||{})[id]=performance.now();
    if(art==='g')this.tu('g',[t.slice(2).join(':'),+id]);else if(art==='t')this.tu('t',0);else this.tu(art,id);
    this.leisteKey='';},
  ladenKnopf(){const st=this.st;if(!st)return;
    if(st.L.lauf){if(!this._kaufNah)return;this.leisteAuf=!this.leisteAuf;this.leisteT=performance.now();Klang.tipp();this.leisteZeigen();this.stand();return;}
    this.ladenZu=false;this.wahlZeigen();this.stand();},
  kaufen(){const st=this.st,t=performance.now();if(!st||!this.lauf||this.over||!kpHaendlerKann(st,myJid))return false;
    if(t-(this.kaufT||-1e9)<1500)return false;this.kaufT=t;Klang.tipp();this.tu('k',kpHaendler(st).ware);return true;},   // Doppeltipp: eine Anfrage
  onLeave(j){if(this.st)kpAbmelden(this.st,j);this.stand();},   // kpAbmelden parkt den Helden, kpWaechterNeu holt ihn mit Sachen und Gold zurück
  destroy(){if(this.raf)cancelAnimationFrame(this.raf);this.raf=0;clearInterval(this.takt);this.takt=0;
    const el=$('kp-wahl');if(el){el.hidden=true;el.innerHTML='';el.className='kpwahl';}
    const fb=$('kp-faeh');if(fb)fb.hidden=true;this.wahlKey='';this.knopfKey='';
    const hd=$('kp-haendler');if(hd)hd.hidden=true;this.haendlerKey='';this.kaufZeiger=null;this.kaufFenster(false);
    const ls=$('kp-leiste');if(ls)ls.hidden=true;this.leisteKey='';this.leisteBau='';this.leisteZeiger=null;this.leisteArm=null;this.leisteAuf=false;this._kaufNah=false;
    if(this.stick)this.stick.reset();kpJp.aus();this.rekVor=null;}
};
(function(){
  const cv=$('kp-cv');
  // v16.61 Joypad: Stick links lenkt (derselbe Vektor r wie WASD), die Daumen-Knöpfe 1 2 3 bleiben rechts.
  // Mit Stick läuft kein Finger mehr auf dem Feld: Er läge sonst auf dem eigenen Helden (Zero 16.12.).
  const g=$('g-koop');
  if(g&&typeof g.appendChild==='function'&&typeof document.createElement==='function'){
    const z=document.createElement('div');z.id='kp-stick';g.appendChild(z);
    gKoop.stick=kpJp.stick(z,{onVec:v=>{if(gameId!=='koop')return;const m=gKoop.mein,alt=m.r;
      if(v){m.r=v;m.z=null;gKoop.letzteR=v;}else m.r=kpTastenRichtung(gKoop.tasten);
      if(String(alt)!==String(m.r))gKoop.eingabe();}});
    kpJp.beiWechsel(()=>{if(game===gKoop)gKoop.hinweis();});}
  // CP 0: Kopfzeile (#kp-stand) und Hinweis (#kp-hint) wandern in die Bühne; dort liegen sie absolut über bzw. unter dem
  // Feld (g_koop.css). So kann keine Anzeige das Feld verschieben. Nur mit echtem DOM (Node-Suiten laden mit Attrappen).
  {const bu=cv&&cv.parentNode,kopf=$('kp-stand'),hint=$('kp-hint');
    if(bu&&typeof bu.insertBefore==='function'&&kopf&&hint&&kopf.parentNode){bu.insertBefore(kopf,cv);bu.appendChild(hint);}}
  // Stufe 3: Kaufkarte des Händlers, vor der Wahl-Ebene (die Wahl deckt sie zu)
  {const bu=cv&&cv.parentNode,w=$('kp-wahl');if(bu&&w&&typeof bu.insertBefore==='function'&&typeof document.createElement==='function'){
    const h=document.createElement('div');h.id='kp-haendler';h.className='kphd';h.hidden=true;h.setAttribute('role','group');h.setAttribute('aria-label','Händler');bu.insertBefore(h,w);
    // Stufe 4.2: Leiste am Kristall, ebenfalls vor der Wahl-Ebene
    const l=document.createElement('div');l.id='kp-leiste';l.className='kplst';l.hidden=true;l.setAttribute('role','group');l.setAttribute('aria-label','Am Kristall kaufen');bu.insertBefore(l,w);}}
  const setz=e=>{if(gameId!=='koop')return;if(e.pointerType!=='mouse'&&kpJp.an())return;const b=cv.getBoundingClientRect();
    gKoop.mein.z=gKoop.ausSicht((e.clientX-b.left)/b.width,(e.clientY-b.top)/b.height);gKoop.mein.r=null;gKoop.eingabe();e.preventDefault();};
  cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);setz(e);});
  // Z42: Die Maus lenkt nur mit gedrückter Taste. Vorher folgte der Held jeder Mausbewegung, auch auf dem Weg zu einem Knopf.
  cv.addEventListener('pointermove',e=>{if(e.buttons||(e.pointerType!=='mouse'&&e.pressure>0))setz(e);});
  [1,2,3].forEach(i=>{const b=$('kp-f'+i);if(b)b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();gKoop.taste(i-1);});});
  // Tastatur (Z42): WASD/Pfeile laufen (mehrere zugleich = schräg), 1/2/3 und Q/E/R Fähigkeiten, Leertaste/Enter bereit, B Laden
  const aktiv=()=>gameId==='koop'&&game===gKoop&&!!gKoop.st&&!gKoop.over;
  const fremd=e=>{const t=e.target,n=t&&t.tagName;return e.ctrlKey||e.metaKey||e.altKey||n==='INPUT'||n==='TEXTAREA'||n==='SELECT'||!!(t&&t.isContentEditable);};
  const richtung=()=>{const alt=gKoop.mein.r,r=kpTastenRichtung(gKoop.tasten);
    if(r){gKoop.mein.r=r;gKoop.mein.z=null;}else gKoop.mein.r=null;   // losgelassen: Held bleibt stehen
    if(String(alt)!==String(gKoop.mein.r))gKoop.eingabe();};
  addEventListener('keydown',e=>{if(!aktiv()||fremd(e))return;const k=String(e.key||'').toLowerCase();
    if(!gKoop.tastatur){gKoop.tastatur=true;gKoop.hinweis();gKoop.knopfKey='';gKoop.wahlKey='';gKoop.knoepfe();gKoop.wahlZeigen();}
    if(KP_TASTEN_LAUF[k]){e.preventDefault();if(!gKoop.tasten.has(k)){gKoop.tasten.add(k);richtung();}return;}
    if(e.repeat)return;
    if(k==='k'&&kpHaendlerNah(gKoop.st,gKoop.st.w[myJid])){e.preventDefault();gKoop.kaufen();return;}   // Stufe 3: Kauf per Taste K, nur am Händler
    if(k in KP_TASTEN_FAEH){e.preventDefault();gKoop.taste(KP_TASTEN_FAEH[k]);return;}
    const st=gKoop.st,knopf=e.target&&e.target.tagName==='BUTTON';
    if((k===' '||k==='enter')&&!knopf&&gKoop.lauf&&kpLadenOffen(st)){e.preventDefault();gKoop.bereitW=st.welle;gKoop.leisteKey='';gKoop.bereitTippen();return;}
    if(k==='b'&&gKoop.lauf&&st.L.lauf){e.preventDefault();gKoop.ladenKnopf();return;}   // Stufe 4.2: B öffnet und schließt die Karten am Kristall
    if(k==='b'&&gKoop.lauf&&kpLadenOffen(st)){e.preventDefault();gKoop.ladenZu=!gKoop.ladenZu;gKoop.wahlZeigen();gKoop.stand();}});
  addEventListener('keyup',e=>{const k=String(e.key||'').toLowerCase();if(gKoop.tasten.delete(k))richtung();});
  addEventListener('blur',()=>{if(gKoop.tasten.size){gKoop.tasten.clear();richtung();}});
})();

// CP 0: Meldung zum Stufenaufstieg. Mehrere Stufen in einem Zug ergeben eine Meldung; Stufe 6 und 15 sind markant.
function kpStufenText(stufen){const s=stufen.filter(Number.isFinite);if(!s.length)return {text:'',markant:false};
  const hoch=Math.max(...s),tief=Math.min(...s),markant=s.some(n=>n===6||n===15);
  const kopf=hoch===tief?'Stufe '+hoch+'!':'Stufe '+tief+' bis '+hoch+'!';
  const extra=s.includes(15)?' Höchste Stufe!':s.includes(6)?' Die große Fähigkeit ist frei.':'';
  return {text:'⬆ '+kopf+extra,markant};}
registerGame('koop',gKoop);
// ── Bot (v16.36 aus solo.js hierher verlegt; gehört dem Gewerk `kristall`) ──
// Phase 2b: spielt einen Helden wie ein Mitspieler über die echten Pfade (botRt): wählt einen ergänzenden Helden,
// lernt Punkte (1 → groß → 2), kauft nach fester Liste, zahlt in die Kristall-Kasse ein, tippt „bereit“, zündet
// Fähigkeiten (kpBotAktionen) und verteilt sich auf die Tore (kpBotZiel). Tore öffnet der Bot in der App nicht: das
// entscheidet das Kind (Z37). Stufe des Kaders: Reaktionszeit und Klugheit (botP, botKlug).
function botKoop(t){
  const m=botMerk,st=gKoop.st;
  if(!gKoop.lauf||gKoop.over||!st||!st.w.bot)return;
  if(m.kpT&&t-m.kpT<Math.max(80,botP().sternMs/2))return;m.kpT=t;
  if(st.phase==='held'){if(!st.w.bot.held)botRt({t:'kh',h:kpBotHeld(st,'bot')});return;}
  const klug=botKlug(),z=kpBotZiel(st,'bot',klug);
  kpBotAktionen(st,'bot',klug,'min').forEach(([a,w])=>botRt(a==='l'?{t:'kl',f:w}:a==='k'?{t:'kk',g:w}:a==='a'?{t:'ka',a:w}:
    a==='t'?{t:'kt',i:w}:a==='b'?{t:'kb'}:{t:'kf',f:w,z}));
  botRt({t:'ki',z});
}
