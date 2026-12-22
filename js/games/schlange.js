/* ════════════ SPIEL · SCHLANGEN-ARENA (2–8 · braucht Blitz) ══════════════════
   v16.16 (Zero 13.12.: „arbeite durch“, PLAN_ARENA_V16 Teil 3, Echtzeit-Gruppe).
   Raster 32×24, der Host rechnet alle 110 ms einen Schritt (snSchritt, rein und
   testbar), alle anderen schicken nur ihre Richtung ({t:'sd',d}). Zustand an
   alle ({t:'ss'}). Niemand scheidet aus: wer verunglückt, zerfällt zu Futter
   und kommt nach 3 s mit einer kleinen Schlange zurück. Gezählt werden
   gefressene Äpfel in 90 s.
   Nachtauftrag 22.12.: Tipps kommen in eine Reihe (snTipp/snZug), damit zwei schnelle Abbiegungen beide gelten; vor einem
   Hindernis hält die Schlange einen Schritt an (st.gn), nach der Rückkehr steht sie kurz (st.steh). Zerfallen gibt nur die
   angefressenen Glieder frei. Über das Netz reist nichts Neues: alte und neue Geräte spielen zusammen. */
// v16.61: Joypad über einen Alias, damit Suiten diese Datei auch ohne js/fx/joypad.js laden (stille Attrappe)
const snJp=typeof Joypad!=='undefined'?Joypad:{an:()=>false,ein(){},aus(){},stick:()=>({reset(){}}),kreuz:()=>({}),wischen(){},beiWechsel(){}};
const SN_C=32,SN_R=24,SN_TAKT=110,SN_ZEIT=90000,SN_ZURUECK=3000,SN_FUTTER=5,SN_START=3,SN_STEH=6,SN_REIHE=3;
const SN_DIR=[[0,-1],[1,0],[0,1],[-1,0]];
const SN_PUNKT=[.1,7.5],SN_STREIF=[7,8],SN_TORSTRICH=[6,5],SN_OHNE=[];   // Strichmuster, einmal angelegt
const snX=i=>(i%SN_C+.5)*15,snY=i=>(Math.floor(i/SN_C)+.5)*15;           // Feldmitte im Bild
const snNah=(a,b)=>Math.abs(a%SN_C-b%SN_C)+Math.abs(Math.floor(a/SN_C)-Math.floor(b/SN_C))===1;
/* v16.62 ARENEN (Auftrag Orchestrator, Liste S11 Codex P2: „Schlange mit Portalen und Engstellen“). Muster Panzer-Arenen:
   im Raum wählt der Host, im Solo kleine Level mit Sternen nach gefressenen Äpfeln. Die Karte steht nur hier,
   über das Netz reisen lv (Arena) und n (Schrittzähler, daraus die Torphase).
   w: Mauern [c,r,breite,höhe] · p: Portalpaare [[c,r],[c,r]] (Kopf auf dem einen Feld kommt auf dem anderen heraus,
   Richtung bleibt) · t: zwei Tore [c,r,breite,höhe], abwechselnd zu, Wechsel alle SN_TOR_TAKT Schritte. */
const SN_TOR_TAKT=60,SN_TOR_WARN=15;                     // 60 × 110 ms ≈ 6,6 s je Phase, die letzten 15 Schritte blinkt das Tor
const SN_LEVEL=[
  {id:'S1',name:'Offenes Feld',kapitel:'Arenen',frei:true,sterne:[6,10,15]},
  {id:'S2',name:'Engstelle',kapitel:'Arenen',frei:true,sterne:[5,9,13],
   w:[[16,0,1,4],[16,6,1,5],[16,13,1,5],[16,20,1,4]]},
  {id:'S3',name:'Portale',kapitel:'Arenen',frei:true,sterne:[6,10,15],
   w:[[13,10,6,4]],p:[[[3,3],[28,20]],[[28,3],[3,20]]]},
  {id:'S4',name:'Wechselnde Wege',kapitel:'Arenen',frei:true,sterne:[5,9,13],
   w:[[4,8,8,1],[20,8,8,1],[4,15,8,1],[20,15,8,1]],t:[[12,8,8,1],[12,15,8,1]]},
];
const SN_KARTEN={};
function snKarte(lv){
  if(SN_KARTEN[lv])return SN_KARTEN[lv];
  const L=SN_LEVEL[lv]||SN_LEVEL[0],feld=(c,r,b,h,set)=>{for(let y=r;y<r+h;y++)for(let x=c;x<c+b;x++)set.add(y*SN_C+x);return set;};
  const wand=new Set(),tore=(L.t||[]).map(t=>feld(t[0],t[1],t[2],t[3],new Set())),portal=new Map();
  (L.w||[]).forEach(w=>feld(w[0],w[1],w[2],w[3],wand));
  (L.p||[]).forEach(([a,b])=>{const i=a[1]*SN_C+a[0],j=b[1]*SN_C+b[0];portal.set(i,j);portal.set(j,i);});
  const tabu=new Set([...wand,...portal.keys()]);tore.forEach(t=>t.forEach(i=>tabu.add(i)));   // nie Start oder Futter
  return SN_KARTEN[lv]={wand,tore,portal,tabu};
}
const snTorZu=(st,k)=>Math.floor((st.n||0)/SN_TOR_TAKT)%2===k;   // Phase 0: Tor 0 zu, Tor 1 offen; Phase 1 umgekehrt
function snGesperrt(st,i){const K=snKarte(st.lv|0);
  return K.wand.has(i)||K.tore.some((t,k)=>snTorZu(st,k)&&t.has(i));}
// Nachbarfeld in Richtung d: -1 = Rand oder Mauer/geschlossenes Tor; ein Portalfeld führt auf sein Gegenstück
function snZiel(st,i,d){
  const c=i%SN_C+SN_DIR[d][0],r=Math.floor(i/SN_C)+SN_DIR[d][1];
  if(c<0||c>=SN_C||r<0||r>=SN_R)return -1;
  let n=r*SN_C+c;const K=snKarte(st.lv|0);if(K.portal.has(n))n=K.portal.get(n);
  return snGesperrt(st,n)?-1:n;
}
// Sterne im Solo: gefressene Äpfel gegen die Schwellen des Levels
function snSterne(lv,aepfel){const L=SN_LEVEL[lv]||SN_LEVEL[0];return L.sterne.filter(z=>aepfel>=z).length;}
function snFrei(st,belegt,i){return i>=0&&i<SN_C*SN_R&&!belegt.has(i);}
// Startplatz: 3 freie Felder in einer Reihe, weit weg von anderen Köpfen
function snSpawn(st,rnd){
  rnd=rnd||Math.random;
  const belegt=new Set(snKarte(st.lv|0).tabu);Object.values(st.sn).forEach(k=>k.forEach(i=>belegt.add(i)));
  let best=null,bestW=-1;
  for(let v=0;v<60;v++){
    const d=Math.floor(rnd()*4),c=3+Math.floor(rnd()*(SN_C-6)),r=3+Math.floor(rnd()*(SN_R-6));
    const [dx,dy]=SN_DIR[d],k=[0,1,2].map(n=>(r-dy*n)*SN_C+(c-dx*n));
    if(!k.every(i=>snFrei(st,belegt,i))||belegt.has((r+dy)*SN_C+c+dx)||belegt.has((r+2*dy)*SN_C+c+2*dx))continue;   // v16.62: zwei Felder Luft vor dem Kopf
    let lauf=0;for(let x=c+dx,y=r+dy;lauf<10&&x>=0&&x<SN_C&&y>=0&&y<SN_R&&!belegt.has(y*SN_C+x);x+=dx,y+=dy)lauf++;   // freie Strecke vor dem Kopf
    let w=16;Object.values(st.sn).forEach(o=>{if(!o.length)return;const h=o[0];w=Math.min(w,Math.abs(h%SN_C-c)+Math.abs(Math.floor(h/SN_C)-r));});
    w+=lauf*3;if(w>bestW){bestW=w;best={k,d};}
  }
  return best;
}
function snFutterNeu(st,rnd){
  rnd=rnd||Math.random;
  const belegt=new Set([...st.f,...snKarte(st.lv|0).tabu]);Object.values(st.sn).forEach(k=>k.forEach(i=>belegt.add(i)));
  for(let v=0;v<200&&st.f.length<SN_FUTTER+Math.ceil(Object.keys(st.sn).length/2);v++){
    const i=Math.floor(rnd()*SN_C*SN_R);if(!belegt.has(i)){st.f.push(i);belegt.add(i);}
  }
}
const snNeu=lv=>({sn:{},dir:{},tot:{},f:[],pk:{},lv:lv|0,n:0,gn:{},steh:{}});
// Darf j jetzt nach w lenken? Nicht dieselbe Richtung, keine Umkehr, nicht in den eigenen Hals (wichtig, solange die Schlange steht)
function snLenkbar(st,j,w){const k=st.sn[j];return !!k&&k.length>0&&w>=0&&w<4&&w!==st.dir[j]&&(w+2)%4!==st.dir[j]&&snZiel(st,k[0],w)!==k[1];}
// Tipp einreihen: geprüft gegen den letzten eingereihten; die Gegenrichtung dazu heißt „doch andersherum“ und ersetzt ihn
function snTipp(st,reihe,j,d){
  if(!(d>=0&&d<4))return;const q=reihe[j]||(reihe[j]=[]),n=q.length;
  if(n&&q[n-1]===d)return;
  if(n&&(q[n-1]+2)%4===d){q[n-1]=d;return;}
  if(!n&&st.dir[j]!=null&&(d===st.dir[j]||(d+2)%4===st.dir[j]))return;
  if(n<SN_REIHE)q.push(d);
}
// Je Schritt und Schlange den nächsten gültigen Tipp holen → {jid:d}; ohne Schlange verfällt die Reihe. Eine einzelne Zahl gilt als Reihe.
function snZug(st,reihe){const w={};
  for(const j in reihe){const q=Array.isArray(reihe[j])?reihe[j]:(reihe[j]=[reihe[j]]);if(!st.sn[j]||!st.sn[j].length){q.length=0;continue;}
    while(q.length){const d=q.shift();if(snLenkbar(st,j,d)){w[j]=d;break;}}}
  return w;}
// Ein Schritt. st={sn:{jid:[kopf,…]},dir:{jid:d},tot:{jid:msBisZurueck},f:[…],pk:{jid:n}}
// st.gn (Gnadenschritt) und st.steh (Stillstand nach der Rückkehr) gelten nur, wenn der Zustand sie trägt (snNeu)
function snSchritt(st,wunsch,dt,rnd){
  const ev=[],ids=Object.keys(st.sn);
  ids.forEach(j=>{const w=wunsch[j];if(w!=null&&snLenkbar(st,j,w))st.dir[j]=w;});
  const neu={},waechst={};st.n=(st.n||0)+1;            // v16.62: Schrittzähler (Torphase)
  ids.forEach(j=>{const k=st.sn[j];if(!k.length)return;
    if(st.steh&&st.steh[j]>0){st.steh[j]--;return;}     // steht noch: nicht in neu, Körper bleibt liegen
    neu[j]=snZiel(st,k[0],st.dir[j]);                   // Rand, Mauer, geschlossenes Tor: -1 · Portal: Gegenstück
    waechst[j]=neu[j]>=0&&st.f.includes(neu[j]);});
  let belegt,kopfZahl;const stoesst=j=>neu[j]<0||belegt.has(neu[j])||kopfZahl.get(neu[j])>1;
  for(let nochmal=true;nochmal;){                       // hält eine Schlange an, bleibt ihr Schwanz liegen: Belegung neu rechnen
    belegt=new Set();kopfZahl=new Map();nochmal=false;
    ids.forEach(j=>{const k=st.sn[j],rueckt=(j in neu)&&!waechst[j];k.forEach((i,n)=>{if(!(rueckt&&n===k.length-1))belegt.add(i);});});
    Object.values(neu).forEach(i=>kopfZahl.set(i,(kopfZahl.get(i)||0)+1));
    if(st.gn){const halt=ids.filter(j=>j in neu&&!st.gn[j]&&stoesst(j));
      halt.forEach(j=>{st.gn[j]=1;delete neu[j];waechst[j]=false;});nochmal=halt.length>0;}
  }
  const sterben=ids.filter(j=>j in neu&&stoesst(j));
  ids.forEach(j=>{if(!(j in neu)||sterben.includes(j))return;
    const k=st.sn[j];k.unshift(neu[j]);if(st.gn)st.gn[j]=0;
    if(waechst[j]){st.f.splice(st.f.indexOf(neu[j]),1);st.pk[j]=(st.pk[j]||0)+1;ev.push(['iss',j,neu[j]]);}
    else k.pop();});
  sterben.forEach(j=>{const k=st.sn[j];ev.push(['tot',j,k[0]]);
    k.forEach((i,n)=>{if(n%2===0&&n<k.length-SN_START&&!st.f.includes(i))st.f.push(i);});   // nur Angefressenes wird Futter, ein Unfall schenkt nichts
    st.sn[j]=[];st.tot[j]=SN_ZURUECK;if(st.gn)st.gn[j]=0;});
  ids.forEach(j=>{if(st.sn[j].length||!(st.tot[j]>0)||sterben.includes(j))return;   // Uhr läuft erst ab dem nächsten Schritt
    st.tot[j]-=dt;if(st.tot[j]<=0){const p=snSpawn(st,rnd);if(p){st.sn[j]=p.k;st.dir[j]=p.d;st.tot[j]=0;if(st.steh)st.steh[j]=SN_STEH;ev.push(['da',j]);}else st.tot[j]=200;}});
  snFutterNeu(st,rnd);
  return ev;
}
const gSchlange={
  ohneEinen:true,buehne:'feld',title:'🐍 Schlangen-Arena',
  level:SN_LEVEL,                                       // v16.62: Arenen (Vertrag kampagne.js), alle offen, der Host wählt
  levelFrei(){return true;},
  st:null,wunsch:{},meinD:null,raf:0,takt:0,lauf:false,over:false,start:0,ende:0,
  init(){
    const ids=orderIds();
    this.st=snNeu(Math.max(0,Math.min(SN_LEVEL.length-1,levelWahl()|0)));this.wunsch={};this.vor={};this.seit={};this.plus=[];this.erster=null;this.tSchritt=0;this.sek=-1;this.rest=SN_ZEIT;this.meinD=null;this.over=false;this.lauf=false;Saft.reset();
    if(isHost){ids.forEach(j=>{this.st.sn[j]=[];this.st.tot[j]=0;this.st.pk[j]=0;});
      ids.forEach(j=>{const p=snSpawn(this.st);if(p){this.st.sn[j]=p.k;this.st.dir[j]=p.d;}});snFutterNeu(this.st);this.senden(null,true);}
    if(this.raf)cancelAnimationFrame(this.raf);
    const loop=()=>{this.zeichne();this.raf=requestAnimationFrame(loop);};this.raf=requestAnimationFrame(loop);
    clearInterval(this.takt);
    runCountdown(()=>{if(game!==gSchlange)return;this.lauf=true;this.start=now();this.ende=this.start+SN_ZEIT;
      if(isHost)this.takt=setInterval(()=>this.schritt(),SN_TAKT);});
    this.punkte();this.hinweis();this.uhr(SN_ZEIT);
  },
  senden(rest,sicher){(sicher?rtSend:rtSendSchnell)({t:'ss',s:{sn:this.st.sn,f:this.st.f,pk:this.st.pk,tot:this.st.tot,dir:this.st.dir,lv:this.st.lv,n:this.st.n},r:rest==null?SN_ZEIT:rest});},   // v16.44: laufender Takt schnell
  schritt(){
    if(!this.lauf||this.over)return;
    orderIds().forEach(j=>{if(!(j in this.st.sn)){this.st.sn[j]=[];this.st.tot[j]=1;this.st.pk[j]=0;}});   // spät Hinzugekommene
    Object.keys(this.st.sn).forEach(j=>{if(!orderIds().includes(j)){delete this.st.sn[j];delete this.st.dir[j];}});
    this.merken();
    const ev=snSchritt(this.st,snZug(this.st,this.wunsch),SN_TAKT);
    this.ereignisse(ev);
    const rest=Math.max(0,this.ende-now());
    this.senden(rest);
    if(rest<=0)this.fertig();
  },
  richtung(d){
    if(this.over||!this.st)return;                       // schon im Countdown erlaubt: der frühe Tipp gilt ab „LOS!“
    this.meinD=d;this.knopfLicht(d);
    if(isHost)this.tipp(myJid,d);else rtSend({t:'sd',d});
  },
  tipp(j,d){if(!this.lauf)this.wunsch[j]=[];snTipp(this.st,this.wunsch,j,d);},   // im Countdown gilt nur der letzte Tipp
  // fein B9 (Betatest 2A): der gedrückte Richtungsknopf leuchtet kurz gold auf, auch bei Taste und Wischen
  knopfLicht(d){
    const b=document.querySelector&&document.querySelector('#sn-pad [data-d="'+d+'"]');
    if(!b||!b.animate)return;
    b.animate([{background:'rgba(255,209,102,.55)',borderColor:'#ffd166'},{background:'#0b101c'}],{duration:SAFT_RUHIG?120:260,easing:'ease-out'});
  },
  hinweis(){const g=$('g-schlange'),h=g&&g.querySelector&&g.querySelector('.hint');if(!h)return;
    h.textContent=snJp.an()?'Wische, wohin deine Schlange soll.':'Lenke mit den Pfeiltasten oder W A S D.';},   // v16.61: Kreuz nur bei Berührung
  // Lage vor dem Schritt merken (Kopf, Schwanz, Länge): daraus gleitet das Bild zwischen zwei Feldern
  merken(){const sn=this.st&&this.st.sn||{};for(const j in sn){const k=sn[j],v=this.vor[j]||(this.vor[j]=[-1,-1,0]);
      v[0]=k.length?k[0]:-1;v[1]=k.length?k[k.length-1]:-1;v[2]=k.length;}
    this.tSchritt=performance.now();},
  onRt(from,d){
    if(d.t==='sd'&&isHost){if(this.st)this.tipp(from,d.d);return;}
    if(d.t==='ss'&&!isHost){
      this.merken();const alt=this.st;this.st=d.s;this.rest=d.r;
      // Ereignisse aus dem Unterschied (Ton/Funken auch beim Gast)
      const ev=[];Object.keys(d.s.pk).forEach(j=>{if((d.s.pk[j]||0)>((alt.pk||{})[j]||0))ev.push(['iss',j,d.s.sn[j]&&d.s.sn[j][0]]);});
      Object.keys(d.s.sn).forEach(j=>{if(alt.sn&&alt.sn[j]&&alt.sn[j].length&&!d.s.sn[j].length)ev.push(['tot',j,alt.sn[j][0]]);
        if(alt.sn&&alt.sn[j]&&!alt.sn[j].length&&d.s.sn[j].length)ev.push(['da',j]);});
      this.ereignisse(ev);
      if(!this.lauf&&d.r<SN_ZEIT){this.lauf=true;}
      if(d.r<=0)this.fertig();
      return;
    }
    if(d.t==='sw'&&!isHost){this.st.pk=d.pk;this.fertig();}
  },
  ereignisse(ev){
    let neuPkt=false;
    ev.forEach(([art,j,i])=>{
      const x=(i%SN_C+.5)*15,y=(Math.floor(i/SN_C)+.5)*15;
      if(art==='iss'){neuPkt=true;if(j===myJid){Klang.punkt();this.plus.push([x,y,performance.now()]);}BotFig.punkt(j);Saft.funken(x,y,'#ff6b6b',8,1.6,16);}
      if(art==='da')this.seit[j]=performance.now();
      if(art==='tot'&&i!=null){Klang.crash();BotFig.pech(j);Saft.funken(x,y,colorOf(j),22,2.6,30);Saft.schuettel(j===myJid?6:2.5);}
    });
    if(neuPkt)this.punkte();
  },
  punkte(){
    const pk=this.st.pk||{};
    let best=0;this.erster=null;orderIds().forEach(j=>{const p=pk[j]||0;if(p>best){best=p;this.erster=j;}else if(p===best)this.erster=null;});   // Krone nur bei alleiniger Führung
    $('sn-stand').innerHTML=orderIds().map(j=>({j,p:pk[j]||0})).sort((a,b)=>b.p-a.p)
      .map(x=>'<div class="chip"><span class="cd" style="background:'+colorOf(x.j)+'"></span>'+'<span class="nmk">'+(x.j===myJid?'Du':esc(nameOf(x.j)))+'</span>'+'<b>'+x.p+'</b>'+'</div>').join('');
  },
  uhr(ms){                                             // große Uhr neben dem Feld, die letzten 10 s gold, die letzten 5 s mit Ton
    const n=Math.ceil(ms/1000);if(n===this.sek)return;this.sek=n;
    const u=$('sn-uhr');if(!u)return;u.textContent=n;u.classList.toggle('knapp',n<=10);
    if(this.lauf&&n>0&&n<=5)Klang.countdown(false);},
  fertig(){
    if(this.over)return;this.over=true;this.lauf=false;clearInterval(this.takt);this.uhr(0);
    if(isHost)rtSend({t:'sw',pk:this.st.pk});
    this.punkte();
    const st=orderIds().map(j=>({j,p:this.st.pk[j]||0})).sort((a,b)=>b.p-a.p);
    kampagneErgebnis(snSterne(this.st.lv|0,this.st.pk[myJid]||0));   // v16.62: Sterne nach eigenen Äpfeln (nur Solo gespeichert)
    if((typeof soloAllein!=='undefined'&&soloAllein)){                          // v16.55: allein zählt die Bestmarke
      const p=st[0]?st[0].p:0,f=n=>n+(n===1?' Apfel':' Äpfel'),b=alleinBestmarke('aepfel',p,f);
      setTimeout(()=>{if(game===gSchlange)showOverlay(b.neu&&b.alt>0?'🎉 Neue Bestmarke!':'🐍 '+f(p)+' gefressen!',(b.neu&&b.alt>0?f(p)+'. ':'')+b.text);},700);
      return;}
    // Codex P0 (16.12.): Gleichstand an der Spitze ist Gleichstand, nie ein Sieger nach der Reihenfolge der Plätze (ergebnisRang, ui.js)
    setTimeout(()=>{if(game===gSchlange)ergebnisRang(st,'Du hast am meisten gefressen!',n=>n+' hat am meisten gefressen!',
      st.map(x=>(x.j===myJid?'Du':nameOf(x.j))+': '+x.p).join(', '));},700);
  },
  // Ein Feld ist 15 × 15. Der Kopf gleitet im Takt vom vorigen aufs neue Feld (this.tSchritt), der Schwanz ebenso.
  zeichne(){
    const cv=$('sn-cv'),W=SN_C*15,H=SN_R*15,x=buehneScharf(cv,W,H),st=this.st,t=performance.now(),p=Math.min(1,(t-this.tSchritt)/SN_TAKT);
    if(this.lauf&&!this.over)this.uhr(isHost?Math.max(0,this.ende-now()):(this.rest||0));
    x.save();Saft.ruckAnwenden(x);
    x.drawImage(this.grund(cv,st.lv|0,W,H),0,0,W,H);
    this.zeichneTore(x,st,t);
    const apfel=Bild.img('sn_apfel'),f=st.f||[];
    for(let n=0;n<f.length;n++){const cx=(f[n]%SN_C+.5)*15,cy=(Math.floor(f[n]/SN_C)+.5)*15,a=17+Math.sin(t/260+f[n])*1.1;
      if(apfel)x.drawImage(apfel,cx-a/2,cy-a/2,a,a);else{x.fillStyle='#ff6b6b';x.beginPath();x.arc(cx,cy,5,0,7);x.fill();}}
    const ids=orderIds();
    for(let n=0;n<ids.length;n++)if(ids[n]!==myJid)this.schlange(x,st,ids[n],n,p,t);
    this.schlange(x,st,myJid,ids.indexOf(myJid),p,t);    // die eigene liegt obenauf
    x.textAlign='center';
    for(let n=this.plus.length-1;n>=0;n--){const q=this.plus[n],a=(t-q[2])/600;if(a>=1){this.plus.splice(n,1);continue;}
      x.globalAlpha=1-a;x.fillStyle='#ffd166';x.font='900 17px system-ui';x.fillText('+1',Math.max(14,Math.min(W-14,q[0])),Math.max(16,q[1]-10-a*16));}
    x.globalAlpha=1;
    if((st.tot||{})[myJid]>0&&this.lauf){                // fein B9: sichtbarer Countdown 3, 2, 1 bis zum Wiedererscheinen
      const sek=Math.max(1,Math.ceil(st.tot[myJid]/1000));
      x.fillStyle='rgba(255,255,255,.8)';x.font='800 18px system-ui';
      x.fillText('Gleich bist du wieder da!',W/2,H/2-34);
      x.fillStyle='#ffd166';x.font='900 56px system-ui';x.fillText(String(sek),W/2,H/2+30);}
    Saft.zeichne(x,1,W,H);
    x.restore();
  },
  // Körper als ein Strich mit runden Enden, Muster je Platz (Punkte oder Streifen), damit ähnliche Farben unterscheidbar sind
  schlange(x,st,j,platz,p,t){
    const k=(st.sn||{})[j];if(!k||!k.length)return;
    const v=this.vor[j],l=k.length,bewegt=!!v&&v[0]>=0&&v[0]!==k[0]&&l>1&&p<1,ich=j===myJid,farbe=colorOf(j);
    let hx=snX(k[0]),hy=snY(k[0]);
    if(bewegt&&snNah(k[0],k[1])){const a=snX(k[1]),b=snY(k[1]);hx=a+(hx-a)*p;hy=b+(hy-b)*p;}
    x.beginPath();x.moveTo(hx,hy);
    for(let n=1;n<l;n++){if(!snNah(k[n],k[n-1]))x.moveTo(snX(k[n])-.01,snY(k[n]));x.lineTo(snX(k[n]),snY(k[n]));}   // Lücke am Portal
    if(bewegt&&v[2]===l&&v[1]!==k[l-1]&&snNah(v[1],k[l-1])){const a=snX(k[l-1]),b=snY(k[l-1]);x.lineTo(a+(snX(v[1])-a)*(1-p),b+(snY(v[1])-b)*(1-p));}
    x.lineCap='round';x.lineJoin='round';
    x.strokeStyle=ich?'#fff':'rgba(3,7,14,.75)';x.lineWidth=ich?15:14;x.stroke();
    x.strokeStyle=farbe;x.lineWidth=11;x.stroke();
    x.strokeStyle='rgba(255,255,255,.38)';x.lineWidth=platz>3?3:4.5;x.setLineDash(platz>3?SN_STREIF:SN_PUNKT);x.stroke();x.setLineDash(SN_OHNE);
    const d=(st.dir||{})[j]||0,s=ich?23:21,D=SN_DIR[d];
    if(!Bild.zeichne(x,'sn_kopf',hx,hy,s,s,(d-1)*Math.PI/2,farbe)){
      x.fillStyle=farbe;x.beginPath();x.arc(hx,hy,8,0,7);x.fill();x.fillStyle='#fff';
      for(let e=-1;e<2;e+=2){x.beginPath();x.arc(hx+D[0]*3+D[1]*e*3.5,hy+D[1]*3-D[0]*e*3.5,2.4,0,7);x.fill();}}
    if(j===this.erster){const ky=hy<24?hy+17:hy-13;       // Krone der alleinigen Führung, am oberen Rand darunter
      x.fillStyle='#ffd166';x.strokeStyle='#3a2a05';x.lineWidth=.8;x.beginPath();x.moveTo(hx-7,ky+3);x.lineTo(hx-8,ky-5);x.lineTo(hx-3.5,ky-1.5);x.lineTo(hx,ky-7);
      x.lineTo(hx+3.5,ky-1.5);x.lineTo(hx+8,ky-5);x.lineTo(hx+7,ky+3);x.closePath();x.fill();x.stroke();}
    if(ich&&(t-(this.seit[j]||-1e9)<1100||!this.lauf&&!this.over)){   // „Hier bist du“: vor dem Start und nach der Rückkehr
      const w=(t%700)/700,ax=hx+D[0]*24,ay=hy+D[1]*24;x.strokeStyle=x.fillStyle='#ffd166';x.globalAlpha=1-w;x.lineWidth=2.5;x.beginPath();x.arc(hx,hy,12+w*22,0,7);x.stroke();x.globalAlpha=1;
      x.beginPath();x.moveTo(ax+D[0]*8,ay+D[1]*8);x.lineTo(ax+D[1]*7,ay+D[0]*7);x.lineTo(ax-D[1]*7,ay-D[0]*7);x.fill();}
  },
  // Boden, Mauern und Portalringe einmal zeichnen und als Bild behalten (vorher in jedem Bild neu, Portale mit Schein)
  grund(cv,lv,W,H){
    const boden=Bild.img('sn_boden'),G=this._grund;
    if(G&&G.lv===lv&&G.w===cv.width&&G.h===cv.height&&G.boden===!!boden)return G.c;
    const c=G?G.c:document.createElement('canvas');c.width=cv.width;c.height=cv.height;
    const x=c.getContext('2d'),K=snKarte(lv);this._grund={c,lv,w:cv.width,h:cv.height,boden:!!boden};
    x.setTransform(c.width/W,0,0,c.height/H,0,0);x.fillStyle='#08101c';x.fillRect(0,0,W,H);
    if(boden)x.drawImage(boden,0,0,W,H);
    else{x.fillStyle='rgba(90,167,255,.06)';for(let r=0;r<SN_R;r++)for(let q=(r%2);q<SN_C;q+=2)x.fillRect(q*15,r*15,15,15);}
    K.wand.forEach(i=>{const a=i%SN_C*15,b=Math.floor(i/SN_C)*15;
      x.fillStyle='#51678f';x.fillRect(a,b,15,15);x.fillStyle='#8299c6';x.fillRect(a,b,15,3);x.fillStyle='#2b3a59';x.fillRect(a,b+12,15,3);x.strokeStyle='rgba(8,14,26,.7)';x.lineWidth=1;x.strokeRect(a+.5,b+.5,14,14);});
    this.jePortal(lv,(cx,cy,f)=>{const g=x.createRadialGradient(cx,cy,2,cx,cy,17);g.addColorStop(0,f);g.addColorStop(1,'rgba(0,0,0,0)');
      x.globalAlpha=.6;x.fillStyle=g;x.beginPath();x.arc(cx,cy,17,0,7);x.fill();x.globalAlpha=1;x.fillStyle='#060a14';x.beginPath();x.arc(cx,cy,7,0,7);x.fill();x.strokeStyle=f;x.lineWidth=2.5;x.stroke();});
    return c;
  },
  jePortal(lv,f){const P=(SN_LEVEL[lv]||SN_LEVEL[0]).p||SN_OHNE;
    for(let n=0;n<P.length;n++)for(let e=0;e<2;e++)f((P[n][e][0]+.5)*15,(P[n][e][1]+.5)*15,n?'#ff8a5f':'#5aa7ff');},
  // Tore: gold gefüllt (zu) oder nur umrandet (offen); in den letzten SN_TOR_WARN Schritten vor dem Schließen blinkt das offene
  zeichneTore(x,st,t){
    const lv=st.lv|0,T=(SN_LEVEL[lv]||SN_LEVEL[0]).t||SN_OHNE;
    const blink=SN_TOR_TAKT-((st.n||0)%SN_TOR_TAKT)<=SN_TOR_WARN&&Math.floor(t/180)%2===0;
    for(let k=0;k<T.length;k++){const a=T[k][0]*15,b=T[k][1]*15,w=T[k][2]*15,h=T[k][3]*15;
      if(snTorZu(st,k)){x.fillStyle='#ffd166';x.fillRect(a,b+1,w,h-2);x.fillStyle='rgba(60,40,0,.45)';for(let q=a+4;q<a+w;q+=15)x.fillRect(q,b+3,7,h-6);}
      else{x.strokeStyle=blink?'#ffd166':'rgba(255,209,102,.4)';x.lineWidth=blink?3:1.5;x.setLineDash(SN_TORSTRICH);x.strokeRect(a+1.5,b+1.5,w-3,h-3);x.setLineDash(SN_OHNE);}}
    this.jePortal(lv,(cx,cy)=>{const w=t/300;x.strokeStyle='#fff';x.lineWidth=1.8;x.beginPath();x.arc(cx,cy,4.2,w,w+2);x.stroke();x.beginPath();x.arc(cx,cy,4.2,w+3.14,w+5.14);x.stroke();});
  },
  onLeave(){this.punkte();},
  destroy(){if(this.raf)cancelAnimationFrame(this.raf);this.raf=0;clearInterval(this.takt);this.takt=0;}
};
addEventListener('keydown',e=>{
  if(gameId!=='schlange')return;
  const k=String(e.key||''),m={ArrowUp:0,ArrowRight:1,ArrowDown:2,ArrowLeft:3,w:0,d:1,s:2,a:3}[k.length===1?k.toLowerCase():k];   // v16.61: auch mit Feststelltaste
  if(m!==undefined){if(!e.repeat)gSchlange.richtung(m);e.preventDefault();}
});
(function(){                                          // v16.61 Joypad: Wischen ohne Abheben, Steuerkreuz statt Knopfreihe
  const cv=$('sn-cv'),pad=$('sn-pad');
  if(typeof Joypad==='undefined'||!cv||typeof cv.addEventListener!=='function')return;
  snJp.wischen(cv,{schwelle:16,aktiv:()=>gameId==='schlange',onDir:d=>gSchlange.richtung(d)});
  if(pad&&pad.classList&&typeof pad.classList.add==='function')snJp.kreuz(pad,{onDir:d=>{if(gameId==='schlange')gSchlange.richtung(d);}});
  snJp.beiWechsel(()=>{if(game===gSchlange)gSchlange.hinweis();});
})();

registerGame('schlange',gSchlange);
// ── Bot (v16.62 Charakter je Kader, S10; Nachtauftrag 22.12.: denkt in jedem Schritt) ──
// Vorher entschied der Bot nur alle 120 bis 700 ms und fuhr dadurch am Apfel vorbei: Robo fraß 4 Äpfel in 90 s.
// Jetzt sieht er den Weg in jedem Schritt, und die Stufe zeigt sich in menschlichen Fehlern:
//  such: so viele Schritte schaut er nach einem Apfel umher und fährt geradeaus · spaet: Anteil verspäteter Abbiegungen ·
//  blind: Anteil übersehener Abbiegungen (3 Schritte) · raum: meidet Sackgassen · abstand: hält so viele Felder von fremden Köpfen
//  Pieps: Tunnelblick, träumt und stößt an · Kuno: gemächlich, vorsichtig · Flinka: flott und riskant · Robo: präzise ·
//  Omega: passt sich an, hinten fährt er ohne Pausen, vorn vorsichtig
const SN_BOT_ART={1:{such:110,spaet:.35,blind:.25},2:{such:42,spaet:.12,blind:.03,raum:1,abstand:4},3:{such:24,spaet:.22,blind:.08},
  4:{such:19,spaet:.05,blind:.01,raum:1},5:{hinten:{such:9,spaet:.05,blind:.01,raum:1},vorn:{such:14,spaet:.03,blind:.005,raum:1,abstand:3}}};
// Weg über freie Felder (Mauern, Tore, Portale wie im Spiel): Richtung zum nächsten erreichbaren Apfel, sonst zum meisten Raum
function snWeg(st,j,P,ohneFutter){
  const k=st.sn[j],zu=new Set(),erst=new Map(),q=[],f=new Set(ohneFutter?[]:st.f);let ziel=-1;
  for(const o in st.sn){const b=st.sn[o];for(let n=0;n<b.length-1;n++)zu.add(b[n]);
    if(P.abstand&&o!==j&&b.length)for(let i=0;i<SN_C*SN_R;i++)if(Math.abs(i%SN_C-b[0]%SN_C)+Math.abs(Math.floor(i/SN_C)-Math.floor(b[0]/SN_C))<P.abstand-1)zu.add(i);}
  [0,1,3].forEach(n=>{const d=(st.dir[j]+n)%4,i=snZiel(st,k[0],d);if(i>=0&&!zu.has(i)&&!erst.has(i)){erst.set(i,d);q.push(i);}});
  for(let a=0;a<q.length&&a<400;a++){const i=q[a],e=erst.get(i);
    if(ziel<0&&f.has(i))ziel=e;if(ziel>=0)break;
    for(let d=0;d<4;d++){const n=snZiel(st,i,d);if(n>=0&&!zu.has(n)&&!erst.has(n)){erst.set(n,e);q.push(n);}}}
  if(ziel>=0&&!P.raum)return ziel;
  // Platz hinter jeder Richtung einzeln fluten: Wer hineinfährt, muss mit seiner ganzen Länge Platz haben
  const platz=d=>{const a=snZiel(st,k[0],d);if(a<0||zu.has(a))return 0;const g=new Set([a]),s=[a],soll=k.length+4;
    while(s.length&&g.size<soll){const i=s.shift();for(let e=0;e<4;e++){const n=snZiel(st,i,e);if(n>=0&&!zu.has(n)&&!g.has(n)){g.add(n);s.push(n);}}}return Math.min(g.size,soll);};
  if(ziel>=0&&platz(ziel)>k.length)return ziel;
  let best=st.dir[j],w=platz(best);[1,3].forEach(n=>{const d=(st.dir[j]+n)%4,r=platz(d);if(r>w){w=r;best=d;}});return best;
}
function botSchlange(){
  const m=botMerk,st=gSchlange.st;
  if(!gSchlange.lauf||gSchlange.over||!st||!st.sn||!st.sn.bot||!st.sn.bot.length)return;
  if(m.snN===st.n)return;m.snN=st.n;                    // einmal je Schritt
  const k=st.sn.bot,d0=st.dir.bot,ich=st.pk.bot||0;let P=SN_BOT_ART[soloStufe]||SN_BOT_ART[2];
  if(P.vorn){let max=0;for(const j in st.pk)if(j!=='bot')max=Math.max(max,st.pk[j]||0);P=ich>max?P.vorn:P.hinten;}
  if(ich>(m.snPk||0))m.snSuch=P.such;m.snPk=ich;
  if(m.snSpaet>0){m.snSpaet--;return;}
  const vor=snZiel(st,k[0],d0);let frei=vor>=0;for(const j in st.sn)if(frei&&st.sn[j].indexOf(vor)>=0)frei=false;
  let d=d0;
  if(m.snSuch>0){m.snSuch--;if(!frei)d=snWeg(st,'bot',P,true);}else d=snWeg(st,'bot',P);
  if(d===d0)return;
  if(Math.random()<P.blind){m.snSpaet=3;return;}
  if(Math.random()<P.spaet){m.snSpaet=Math.random()<.7?0:1;return;}
  botRt({t:'sd',d});
}
