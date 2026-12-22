/* ═ waage.js · Teil 2 von 2 aus waage.js (Z109): Spielobjekt gWaage: Netz, Anzeige, Kran, Zeichnung
   Reihenfolge in build.py JS_ORDER. Nacht 22.12.2026: Regeln, Physik und Pakete wie v16.98, neu ist die Anzeige:
   eigener Abwurf fällt beim Gast sofort (vorweg), Kran fährt zum nächsten Zugbeginn zurück, statt zu springen,
   Wurfbogen statt Senkrechter, Ruf nach der Landung, Platsch und Abrutschen, Bild aus waage_bild.js. */
/* ── SPIEL-CONTROLLER (Netz, Anzeige mit eigenem Physiklauf, Kran, Abwurf, Ankern, Zeichnung) ── */
const WG_TICK_MS=1000/60;
const WG_RUECK_MS=450,WG_RUECK_V=0.95;                 // Kran fährt so lange nach dem Abwurf zurück, mit so viel px je ms
// Ruf nach der Ruhe aus der Neigung vorher und nachher (Grad): gerettet, im Lot, Vorsicht oder nichts
function waageUrteil(vor,nach,maxKipp,kisten){
  const a=Math.abs(vor)/maxKipp,b=Math.abs(nach)/maxKipp;
  if(b>=0.55)return 'gefahr';
  if(a>=0.4&&b<=a-0.2)return 'rettung';
  return kisten>=3&&Math.abs(nach)<=0.8?'lot':'';
}
const WG_RUF={gefahr:['Vorsicht!','#ff8a5f'],rettung:['Gerettet!','#ffd166'],lot:['Im Lot!','#3ddc97']};
// Flugbahn der hängenden Kiste (Unterkante, Feldpixel) nach p Kran-Ticks: anteil 1 bis zum Deck, sonst nur der Anfang
function waageBogen(st,p,anteil){
  const kr=waageKran(st,p),T=WG_TYPEN[st.queue[0].typ],y0=WG_KRAN_Y+T.h,B=[];
  const ende=Math.sqrt(2*(WG_PIVOT_Y-WG_DECK_Y-y0)/WG_G)*Math.sqrt(anteil);
  for(let i=0;i<=8;i++){const t=ende*i/8;B.push(WG_W/2+kr.x+kr.vx*t,y0+WG_G*t*t/2);}
  return B;
}
const wgKisten=n=>n+(n===1?' Kiste':' Kisten');       // im Kindertext heißt es immer „Kiste“

const gWaage={
  buehne:'feld',title:'🚢 Frachtschiff',                             // v16.86: neuer Name (Bestmarke allein unter 'fracht', alte 'container' zählen nicht: anderes Spiel)
  st:null,raf:0,over:false,
  kranPx:WG_W/2,schiffX:0,auslauf:false,einfahrt:false,visWinkel:0,
  L:null,gen:0,logik:null,angewandt:0,gesendet:-1,loop:0,stGen:-1,
  zugStart:0,zugBereit:false,kranHalt:null,acc:0,lastTs:0,wunsch:{},werftWarte:0,werftP:-1,fristP:-1,gleit:null,altRaum:false,
  sinkT:0,ankerZeig:0,geist:null,
  vorweg:false,vorwegSeit:0,vorWinkel:null,ruf:null,wurfT:0,dranT:0,welle:0,gischt:[],hudAlt:'',
  // Runde 2, nur Bild und Ton: Pendel der hängenden Kiste, Tauchen des Schiffs, Aufprall je Kiste, Serie „Im Lot“, Ächzen
  pendel:{a:0,v:0,x:0,vx:0},hub:{y:0,v:0},druck:[],nass:[],serie:0,knarzStufe:0,rutschT:0,auslaufT:0,losDreh:0,hakenT:0,salut:0,frei:null,dachT:0,dachRuck:0,              // dachT: seit wann der Satz zum Deckshaus steht, dachRuck: wann zuletzt eine Kiste dagegen stieß
  ankerWunsch:-1,hilfeT:0,
  einrasten:true,                                      // Prüfschalter: false nur in Gegenproben (Anzeige rastet dann nicht auf die Ruhelage des Gastgebers ein)
  leiter(){return isHost?(myG&&myG.id==='waage'?myG:null):(players['0']&&players['0'].id==='waage'?players['0']:null);},
  // Netz: Regel 3 führt die Einträge unter e3. Ein älteres Gerät (kommt nur noch als Zuschauer dazu) findet dann kein ev und zeigt seinen
  // Satz statt eines Schiffs mit falschen Kisten.
  liste(L){return L&&(L.rg===3?L.e3:L.ev);},
  ev(){return this.liste(this.leiter())||[];},
  init(){
    this.over=false;this.st=null;this.angewandt=0;this.gesendet=-1;this.stGen=-1;this.wunsch={};this.werftWarte=0;this.werftP=-1;
    this.fristP=-1;this.gleit=null;this.vorweg=false;this.hudAlt='';this.zeigeAltRaum(false);
    if(isHost){
      this.gen++;const seed=Math.floor(Math.random()*1e9);
      const alt=!soloMode&&typeof geraeteZuAlt==='function'?geraeteZuAlt(WG_REGEL_AB):[];   // ein Raum, eine Regel: Mit einem älteren Gerät spielen alle die alte
      this.L={id:'waage',gen:this.gen,seed,ids:orderIds(),fr:2,...(alt.length?{}:{rg:WG_REGEL}),ev:[],ruhe:null};
      this.logik=waageNeu(this.L.ids,seed,1,this.L.rg);
      this.veroeffentliche();
      if(alt.length)toast('Ohne Deckshaus, weil '+paarNamenListe(alt)+' eine ältere Arena '+(alt.length>1?'haben.':'hat.'),6000);
    }else publishG({id:'waage',gen:0,fr:2});
    $('wg-info').textContent='Gleich geht es los …';$('wg-stand').innerHTML='';
    this.bindInputs();this.hinweis();
    clearInterval(this.loop);this.loop=setInterval(()=>this.takt(),200);
    if(this.raf)cancelAnimationFrame(this.raf);
    const loop=(ts)=>{this.schrittAnim(ts);this.zeichne(ts);this.raf=requestAnimationFrame(loop);};
    this.raf=requestAnimationFrame(loop);
  },
  // Anzeige aus Seed und Mitspielern aufbauen; wer später kommt, steigt an der letzten Ruhelage ein
  starteAnzeige(L){
    this.st=waageNeu(L.ids,L.seed,1,L.rg);this.dachT=0;this.dachRuck=0;this.angewandt=0;this.gesendet=-1;this.over=false;this.auslauf=false;this.einfahrt=false;
    this.schiffX=0;this.kranHalt=null;this.wunsch={};this.sinkT=0;this.visWinkel=0;this.acc=0;this.geist=null;this.fristP=-1;this.gleit=null;
    this.vorweg=false;this.vorWinkel=null;this.ruf=null;this.dranT=0;this.welle=0;this.gischt.length=0;this.ankerWunsch=-1;this.neuesDeck();this.serie=0;this.salut=0;this.pendel={a:0,v:0,x:this.kranPx,vx:0};
    if(L.ruhe&&L.ruhe.n<=(this.liste(L)||[]).length){waageEntpack(this.st,L.ruhe);this.angewandt=L.ruhe.n;
      if(this.st.status==='schiff_voll')waageNaechstesSchiff(this.st);}
    Saft.reset();
    if(this.st.status==='spiel'){this.zugStart=performance.now();this.zugBereit=true;this.dranMelden();}
    else if(this.st.status==='gewonnen')this.gewonnen(true);else this.verloren(true);   // Neuladen in eine beendete Partie: gleich das Schlussbild
    this.updateHud();
  },
  takt(){
    const L=this.leiter();if(!L||!L.ids)return;
    // v16.87 (Prüfer 2): Gastgeber mit älterer Arena (Rasterspiel, Zustand ohne fr und ev): Satz statt Feld, kein Wunsch
    if(!isHost&&!(L.fr>=2&&Array.isArray(this.liste(L)))){if(!this.altRaum){this.st=null;this.zeigeAltRaum(true);}return;}
    if(this.altRaum)this.zeigeAltRaum(false);
    if(!this.st||this.stGen!==L.gen){this.stGen=L.gen;this.starteAnzeige(L);}
    if(isHost)this.leite();
    const E=this.ev();                                 // eigener Abwurf-Wunsch überholt (ein anderes Kind hat inzwischen abgeworfen): Kran läuft weiter
    if(this.gesendet>=0&&E.length>this.gesendet&&E.slice(this.gesendet).some(e=>e.p!=null&&e.w!==myJid)){this.gesendet=-1;this.kranHalt=null;}
    this.fristPruefen();
    this.updateHud();
  },
  zeigeAltRaum(an){
    this.altRaum=an;
    const g=$('g-waage');if(g&&g.classList)g.classList.toggle('wg-alt',an);
    if(!an)return;
    $('wg-info').textContent='Der Raum hat eine ältere Arena. Bitte dort aktualisieren.';$('wg-stand').innerHTML='';this.hudAlt='';
    const ab=$('wg-abwurf');if(ab){ab.disabled=true;ab.classList.toggle('an',false);}
  },
  kranTicks(){if(this.kranHalt!=null)return this.kranHalt;return this.zugBereit?Math.max(0,Math.floor((performance.now()-this.zugStart)/WG_TICK_MS)):0;},
  ruhtAnzeige(){const st=this.st;return !!st&&!st.sim&&!this.auslauf&&!this.einfahrt&&!this.over&&!this.vorweg&&st.status==='spiel'&&this.angewandt===this.ev().length;},
  kannAbwurf(){return this.ruhtAnzeige()&&this.zugBereit&&this.st.ids[this.st.turnIdx]===myJid&&this.gesendet!==this.ev().length;},
  // Zeitlimit je Zug (Prüfer 14): gilt nur, wenn mindestens zwei Kinder (ohne Bot) mitspielen; allein und mit Bot wartet niemand
  fristAktiv(){const st=this.st;return !!st&&st.ids.filter(j=>j!=='bot').length>1;},
  fristRest(){                                         // Anteil der Ankündigung, der noch bleibt (1 … 0), sonst null
    if(!this.fristAktiv()||!this.kannAbwurf())return null;
    const t=this.kranTicks();return t<WG_FRIST-WG_HINWEIS?null:Math.max(0,(WG_FRIST-t)/WG_HINWEIS);
  },
  // Nach WG_FRIST wirft das eigene Gerät: an der ruhigsten Stelle der nächsten Fahrt über das Deck (wie der fehlerfreie Bot)
  fristPruefen(){
    if(!this.fristAktiv()||!this.kannAbwurf()){this.fristP=-1;return;}
    const t=this.kranTicks();if(t<WG_FRIST){this.fristP=-1;return;}
    if(!(this.fristP>=0))this.fristP=waageBotZug(this.st,myJid,{waageFehler:0,spanne:0.5,proben:16},null,t);
    if(t>=this.fristP){const p=this.fristP;this.fristP=-1;this.abwurf(p);}
  },

  /* Gastgeber: Wünsche annehmen, prüfen, anhängen */
  veroeffentliche(){const {ev,...L}=this.L;publishG({...L,[L.rg===3?'e3':'ev']:ev.slice()});},
  annehmen(wer,p){
    const lg=this.logik;if(!lg||!this.L||lg.status!=='spiel'||lg.ids[lg.turnIdx]!==wer)return false;
    p=Math.floor(+p);if(!waageAbwurf(lg,wer,p))return false;
    waageBisRuhe(lg);                                  // rechnet sofort bis zur Ruhe (unabhängig von der Bildrate)
    this.L.ev.push({w:wer,p});
    this.L.ruhe=waagePack(lg,this.L.ev.length);
    if(lg.status==='schiff_voll')waageNaechstesSchiff(lg);
    this.veroeffentliche();return true;
  },
  ankerErlaubt(wer,i){return waageKannAnkern(this.logik,wer,i);},   // der Gastgeber prüft Zustand und Vorrat
  annehmenAnker(wer,i){
    const lg=this.logik;if(!lg||!this.L||!this.ankerErlaubt(wer,i))return false;
    waageAnkerSetzen(lg,wer,i);
    this.L.ev.push({w:wer,a:i});this.veroeffentliche();return true;
  },
  leite(){
    const lg=this.logik,L=this.L;if(!lg||!L)return;
    const n=L.ev.length;
    // Wunsch mit Nummer w gilt, solange seit w nur Anker dazukamen (v16.87: auch für Anker, Hinweis Antigravity:
    // zwei Kinder ankern im selben Takt). Doppelt zählt nichts: eine geankerte Kiste lässt sich nicht noch einmal ankern.
    const frisch=w=>Number.isInteger(w)&&w>=0&&w<=n&&L.ev.slice(w).every(e=>e.a!=null);
    for(const jid of lg.ids){
      if(jid===myJid||jid==='bot')continue;const g=players[jid];
      if(!g||g.id!=='waage'||g.gen!==L.gen)continue;
      if(g.an&&frisch(g.an.n)&&this.annehmenAnker(jid,g.an.i))return;
      if(g.zug&&g.zug.p!=null&&frisch(g.zug.n)&&lg.ids[lg.turnIdx]===jid&&this.annehmen(jid,g.zug.p))return;
    }
    // Die Werft wirft ab für: wer den Raum verlassen hat, ein Gerät mit alter Fassung (ohne fr) und, als Rückhalt zum
    // Zeitlimit des Geräts, ein Gerät, das nach WG_FRIST_HOST still blieb; jeweils sobald die Anzeige ruht
    if(lg.status!=='spiel')return;
    const wer=lg.ids[lg.turnIdx];if(wer===myJid||wer==='bot')return;
    const g=players[wer],weg=!roster.some(([j])=>j===wer),alt=!!(g&&g.id==='waage'&&!g.fr);
    const stumm=this.fristAktiv()&&this.zugBereit&&this.kranTicks()>=WG_FRIST_HOST;
    if(!(weg||alt||stumm)||!this.ruhtAnzeige()){this.werftWarte=0;this.werftP=-1;return;}
    if(!this.werftWarte){this.werftWarte=performance.now()+1500;this.werftP=-1;return;}
    if(performance.now()<this.werftWarte)return;
    if(!(this.werftP>=0))this.werftP=waageBotZug(lg,wer,{waageFehler:0},null,this.kranTicks());
    if(this.kranTicks()<this.werftP)return;            // wirft, wenn der Kran dort ist (kein Sprung des Krans)
    const p=this.werftP;this.werftWarte=0;this.werftP=-1;this.annehmen(wer,p);
  },

  /* Eingaben: nur Abwurf (Knopf, Leertaste, Eingabe) und Antippen einer Kiste (Anker) */
  sendeWunsch(){publishG({id:'waage',gen:this.leiter().gen,fr:2,...this.wunsch});},
  abwurf(pFest){                                       // pFest: Abwurfstelle des Zeitlimits (fristPruefen), sonst jetzt
    if(!this.kannAbwurf())return;
    const p=pFest!=null?pFest:this.kranTicks(),n=this.ev().length;
    this.gesendet=n;this.kranHalt=p;
    if(isHost)this.annehmen(myJid,p);
    else{this.wunsch.zug={n,p};this.sendeWunsch();this.werfeVorweg(p);}
  },
  // Gast: Der Abwurf ist auf jedem Gerät dieselbe Rechnung, darum fällt die eigene Kiste sofort und wartet nicht auf die
  // Antwort des Gastgebers (im ruhigen Weg Sekunden). Nach der Ruhe gilt seine Lage (vorwegAbgleich).
  werfeVorweg(p){
    this.vorWinkel=this.st.winkel;
    if(!waageAbwurf(this.st,myJid,p))return;
    this.vorweg=true;this.vorwegSeit=0;this.loslassen();
  },
  vorwegAbgleich(){                                    // jede Ruhelage nach meiner Nummer enthält meinen Abwurf
    const L=this.leiter(),R=L&&L.ruhe;
    if(!R||R.n<=this.angewandt){if(!this.vorwegSeit)this.vorwegSeit=performance.now();return;}
    this.vorweg=false;waageEntpack(this.st,R);this.angewandt=R.n;this.ruheErreicht();
  },
  // Der Kran lässt los: gilt für eigene und fremde Abwürfe
  loslassen(){
    this.kranHalt=null;this.zugBereit=false;this.acc=0;this.geist=null;this.fristP=-1;this.ruf=null;this.ankerWunsch=-1;
    this.wurfT=performance.now();this.losDreh=this.pendel.a;
    Klang.fein('haken',{vol:0.55,pan:this.seite(this.kranPx),sonst:()=>Klang.zug()});this.updateHud();
  },
  // ── Gefühl (Runde 2): liest den Stand nur, verändert ihn nie ──
  seite(x){return Math.max(-0.8,Math.min(0.8,(x-WG_W/2)/WG_W*1.6));},
  neuesDeck(){this.frei=null;this.druck.length=0;this.nass.length=0;this.hub.y=this.hub.v=0;this.knarzStufe=0;this.auslaufT=0;WgSee.leeren();},
  welt(x,y){                                           // Punkt im Schiffsrahmen (y über Deck) im Feld
    const th=this.visWinkel*Math.PI/180,c=Math.cos(th),s=Math.sin(th),ly=-WG_DECK_Y-y;
    return{x:WG_W/2+this.schiffX+x*c-ly*s,y:WG_PIVOT_Y+this.hub.y+x*s+ly*c};
  },
  // Kiste i setzt mit Tempo k auf (1 = aus voller Höhe): Schlag, Staub zu beiden Seiten, Schiff taucht ein, Wasser weicht aus
  aufprall(i,k){
    const b=this.st.kisten[i],j=performance.now(),P=this.welt(b.x,b.y),D=waageStage(this.st.level,this.st.rg).deckHalb,schwer=b.typ!=='norm';k=Math.min(1.1,k);
    this.druck[i]={t:j,k:k*(schwer?1.25:1)};
    Klang.fein(schwer&&k>0.7?'wucht':'setz',{vol:0.35+0.5*k,hoehe:(schwer?0.96:b.g>1?0.95:1.12)*(b.y>1?1.07:1),pan:this.seite(P.x),ab:70,sonst:()=>Klang.container()});
    const n=Math.round((schwer?5:3)*k)+1,o={r:schwer?4.2:3,breit:5,leben:26,vy:-0.25};
    if(P.y<WG_WASSER_Y+4)for(const s of[-1,1])Saft.staub(P.x+s*b.w*0.46,P.y-2,'#d9e2f0',n,{...o,vx:s*(1+k*1.3)});
    if(schwer||b.g>1)Saft.funken(P.x,P.y-1,'#fff3c4',Math.round(5*k),2.4,12);
    Saft.stoss(0,k*(1+b.g*(schwer?2:1.1)));
    this.hub.v+=k*(0.35+b.g*(schwer?0.62:0.36));
    WgSee.stoss(P.x,-k*b.g*0.7,50);for(const s of[-1,1])WgSee.stoss(WG_W/2+this.schiffX+s*D*0.96,k*(0.7+b.g*0.75),24);
  },
  // Vor und nach einem Physik-Tick vergleichen: Was ist gelandet, was rutscht?
  spueren(vor,vx){
    const K=this.st.kisten,j=performance.now(),M=waageStage(this.st.level,this.st.rg).mitte;
    for(let i=0;i<K.length;i++){
      const b=K[i];
      if(M&&wgDach(M,b.x,b.w)>=0&&vor[i]<-70&&!b.flug&&b.y>M.h-14){this.dachRuck=j;this.dachDir=Math.sign(b.x)||1;if(!this.dachT)this.dachT=j;}
      if(M&&Math.abs(vx[i])>45&&b.vx*vx[i]<0&&Math.abs(Math.abs(b.x)-M.s-b.w/2)<4){   // prallt an der Wand ab
        const P=this.welt(b.x-Math.sign(b.x)*b.w/2,b.y+b.h/2);this.dachRuck=j;this.dachDir=-Math.sign(b.x);
        Klang.fein('setz',{vol:Math.min(0.6,Math.abs(vx[i])/400),hoehe:0.86,pan:this.seite(P.x),ab:120,sonst:()=>Klang.container()});Saft.staub(P.x,P.y,'#d9e2f0',3,{r:2.6,leben:20});}
      if(vor[i]<-70&&!b.flug){this.aufprall(i,-vor[i]/600);continue;}
      if(!this.frei&&b.flug&&b.y<-3&&Math.abs(b.x)-b.w/2>waageStage(this.st.level,this.st.rg).deckHalb-6){   // fällt neben dem Deck: im Bild löst sie sich vom Schiff
        const P=this.welt(b.x,b.y);this.frei={i,x:P.x,y:P.y,vx:Math.max(-2.5,Math.min(2.5,b.vx/60)),vy:Math.max(1,-b.vy/60),w:this.visWinkel*Math.PI/180,nass:false};}
      const v=Math.abs(b.vist||0);if(b.flug||b.anker!=null||v<34)continue;
      const P=this.welt(b.x,b.y);
      if(j-this.rutschT>330){this.rutschT=j;Klang.fein('rutsch',{vol:Math.min(0.6,0.12+v/420),hoehe:Math.min(1.25,0.85+v/700),streu:0.08,pan:this.seite(P.x)});}
      if(P.y<WG_WASSER_Y+4&&this.st.sim&&this.st.sim.t%4===0)Saft.staub(P.x-Math.sign(b.vist)*b.w*0.5,P.y-1,'#cdd8ea',1,{r:2.2,leben:18,breit:3,vy:-0.2});
    }
  },
  platsch(x,k){                                        // etwas fällt ins Wasser
    Klang.fein('platsch',{vol:0.45+0.4*k,hoehe:1.15-0.25*k,pan:this.seite(x),ab:140,sonst:()=>Klang.platsch()});
    this.spritzer(x,Math.round(10+20*k));WgSee.stoss(x,-7*k,26);WgSee.stoss(x-34,4*k,14);WgSee.stoss(x+34,4*k,14);
  },
  treiben(f){                                          // Kiste über Bord: fällt, taucht ein, kommt hoch, treibt davon
    const F=this.frei,b=F&&this.st.kisten[F.i];if(!b)return;const m=Math.min(3,f),ruhe=WG_WASSER_Y+b.h*0.45;
    if(!F.nass){F.vy+=0.28*m;F.y+=F.vy*m;F.x+=F.vx*m;F.x=Math.max(24,Math.min(WG_W-24,F.x));
      if(F.y>WG_WASSER_Y+2){F.nass=true;F.vy=Math.min(5,F.vy);this.platsch(F.x,1);Saft.stoss(0,3);}}
    else{F.vy+=(ruhe-F.y)*0.02*m;F.vy*=Math.pow(0.93,m);F.y+=F.vy*m;F.x=Math.max(40,Math.min(WG_W-40,F.x+Math.sign(b.x)*0.15*m));F.w+=((b.x>0?1:-1)*0.22-F.w)*0.06*m;}
  },
  bewegen(f,alt){                                      // je Bild: Pendel, Tauchen, Wasser, Ächzen, Schaum
    const st=this.st,cfg=waageStage(st.level,st.rg),D=cfg.deckHalb,mitte=WG_W/2+this.schiffX;
    if(!SAFT_RUHIG){
      const G=this.pendel,vx=Math.max(-6,Math.min(6,(this.kranPx-G.x)/f)),m=Math.min(3,f);G.v+=(vx-G.vx)*0.0085;G.vx=vx;G.x=this.kranPx;
      G.v-=G.a*0.030*m;G.v*=Math.pow(0.955,m);G.a=Math.max(-0.085,Math.min(0.085,G.a+G.v*m));
      const H=this.hub,q=Math.min(3,f);H.v-=H.y*0.045*q;H.v*=Math.pow(0.90,q);H.y=Math.max(-4,Math.min(8,H.y+H.v*q));
    }
    const dw=this.visWinkel-alt;if(Math.abs(dw)>0.02&&Math.abs(this.schiffX)<400)for(const s of[-1,1])WgSee.stoss(mitte+s*D*0.9,s*Math.max(-3,Math.min(3,dw))*0.55,22);
    this.treiben(f);WgSee.schritt(f);
    // Ächzen: einmal je Schwelle, solange die Kisten wirken; zurück erst, wenn das Schiff sich wieder aufgerichtet hat
    const a=Math.abs(this.visWinkel)/cfg.maxKipp,stufe=a>0.82?3:a>0.6?2:a>0.42?1:0;
    if(st.status==='spiel'&&!this.auslauf&&!this.einfahrt){
      if(stufe>this.knarzStufe){this.knarzStufe=stufe;Klang.fein('knarz',{vol:0.3+stufe*0.17,hoehe:1.12-stufe*0.07,pan:this.seite(mitte+Math.sign(this.visWinkel)*D*0.7),ab:500});}
      else if(a<0.3)this.knarzStufe=0;
    }
    if(!SAFT_RUHIG&&(this.auslauf||this.einfahrt)&&Math.abs(this.schiffX)>14&&Math.abs(this.schiffX)<620&&Math.random()<0.6*f){   // Bugwelle und Kielwasser
      const bug=mitte+D-22;if(bug<WG_W+10){this.gischt.push({x:bug,y:WG_WASSER_Y,vx:1+Math.random()*2,vy:-1.2-Math.random()*2.2,r:1.4+Math.random()*2});WgSee.stoss(bug+8,1.1*f,16);}
      Saft.staub(mitte-D+18-Math.random()*20,WG_WASSER_Y+3,'#e8f6ff',1,{r:3.4,leben:46,vy:-0.05,vx:-0.6});
    }
    if(this.over&&st.status==='gekippt'&&this.sinkT>0.5&&this.sinkT<4&&Math.random()<0.35*f){   // Luftblasen, wo das Schiff sinkt
      const x=mitte+(st.winkel>0?1:-1)*D*(0.1+Math.random()*0.6);Saft.staub(x,WG_WASSER_Y+2,'#dff2ff',1,{r:2.6,leben:24,vy:-0.3});WgSee.stoss(x,0.9,12);}
    if(this.salut>0&&this.over){                       // Sieg: drei Leuchtkugeln über dem Hafen
      const s=this.sinkT,n=s>0.62?3:s>0.34?2:s>0.06?1:0;
      if(n>3-this.salut){this.salut--;const x=[190,455,320][n-1],y=[140,120,98][n-1],c=['#ffd166','#7fd8ff','#9be28f'][n-1];
        Saft.ring(x,y,c,64,30,5);Saft.funken(x,y,c,26,4.6,44);Saft.funken(x,y,'#fff',8,2.4,26);WgSee.stoss(x,2.2,40);Klang.fein('glocke',{vol:0.6,hoehe:[1,1.26,1.5][n-1],streu:0,pan:this.seite(x),ab:0,sonst:()=>Klang.punkt()});}
    }
  },
  dranMelden(){                                        // du bist dran: Ton und Ring am Kran, wenn noch jemand mitspielt
    const st=this.st;if(st.ids.length<2||st.ids[st.turnIdx]!==myJid)return;
    this.dranT=performance.now();Klang.fein('glocke',{vol:0.5,streu:0.01,sonst:()=>Klang.zug()});
  },
  ankerTipp(i){
    if(!this.ruhtAnzeige())return;
    if(!waageKannAnkern(this.st,myJid,i)){Klang.daneben();return;}
    const n=this.ev().length;
    if(isHost)this.annehmenAnker(myJid,i);
    else{this.wunsch.an={n,i};this.ankerWunsch=i;this.sendeWunsch();}   // blinkt, bis der Gastgeber antwortet
  },
  // Kiste unter dem Finger (Feldkoordinaten) oder -1; die Trefferfläche ist mindestens 44 CSS-Pixel groß
  kisteBei(fx,fy,massstab){
    const st=this.st;if(!st)return -1;
    const th=this.visWinkel*Math.PI/180,c=Math.cos(th),s=Math.sin(th);
    const dx=fx-(WG_W/2+this.schiffX),dy=fy-WG_PIVOT_Y,lx=dx*c+dy*s,ly=-dx*s+dy*c;
    let best=-1,bd=1e9;
    st.kisten.forEach((b,i)=>{
      if(b.y<-20)return;
      const pad=Math.max(3,(44/(massstab||1)-Math.min(b.w,b.h))/2);
      const x0=b.x-b.w/2-pad,x1=b.x+b.w/2+pad,y1=-WG_DECK_Y-b.y+pad,y0=-WG_DECK_Y-b.y-b.h-pad;
      if(lx<x0||lx>x1||ly<y0||ly>y1)return;
      const d=Math.abs(lx-b.x)+Math.abs(ly-(-WG_DECK_Y-b.y-b.h/2));if(d<bd){bd=d;best=i;}});
    return best;
  },
  bindInputs(){
    this.bindKeys();                                   // fein A11: Tasten bei jedem Start neu, destroy() meldet sie ab
    const cv=$('wg-cv');if(!cv||cv.dataset.bound)return;
    cv.dataset.bound='1';
    cv.addEventListener('pointerdown',e=>{             // Tippen ins Feld bewegt den Kran nie; es ankert nur eine getroffene Kiste
      const r=cv.getBoundingClientRect(),m=r.width/WG_W;
      const i=this.kisteBei((e.clientX-r.left)/m,(e.clientY-r.top)/m,m);
      if(i>=0)this.ankerTipp(i);
    });
    const ab=$('wg-abwurf');
    if(ab&&ab.addEventListener)ab.addEventListener('pointerdown',e=>{e.preventDefault();this.abwurf();});
    const av=$('wg-anker');
    if(av&&av.addEventListener)av.addEventListener('pointerdown',()=>{this.ankerZeig=performance.now();});   // zeigt, welche Kisten sich ankern lassen
  },
  bindKeys(){
    if(this._onKey)return;
    this._onKey=e=>{
      if(game!==gWaage)return;
      if(e.key===' '||e.key==='Enter'){if(this.kannAbwurf()){this.abwurf();e.preventDefault();}}
    };
    window.addEventListener('keydown',this._onKey);
  },
  hinweis(){const g=$('g-waage'),h=g&&g.querySelector&&g.querySelector('.hint');if(!h)return;
    const pc=typeof matchMedia==='function'&&matchMedia('(hover: hover) and (pointer: fine)').matches;
    h.textContent=pc?'Leertaste: Abwurf':'';},

  /* Anzeige: Einträge der Reihe nach, Abwürfe mit eigenem Physiklauf, danach Einrasten auf die Ruhelage */
  nachspielen(){
    const st=this.st,L=this.leiter();if(!st||!L||this.over||this.auslauf||this.einfahrt||st.sim)return;
    if(this.vorweg){this.vorwegAbgleich();return;}
    if(st.status==='schiff_voll'){this.starteAuslauf();return;}
    if(st.status!=='spiel')return;
    const E=this.liste(L)||[];if(this.angewandt>=E.length)return;
    const e=E[this.angewandt],R=L.ruhe;
    if(e.a!=null){                                     // Anker: sofort, der Gastgeber hat Vorrat und Zustand geprüft
      const b=st.kisten[e.a];
      if(this.ankerWunsch===e.a)this.ankerWunsch=-1;
      if(b&&b.anker==null){waageAnkerSetzen(st,e.w,e.a);const P=this.welt(b.x-b.w/2+4,b.y+b.h-3);
        Klang.fein('anker',{vol:0.75,pan:this.seite(P.x),sonst:()=>Klang.tipp()});this.druck[e.a]={t:performance.now(),k:0.7};
        Saft.ring(P.x,P.y,colorOf(e.w),34,20,4);Saft.funken(P.x,P.y,'#f4f8ff',8,2.4,16);this.hub.v+=0.35;}
      this.angewandt++;this.updateHud();return;
    }
    const weitere=E.slice(this.angewandt+1).some(x=>x.p!=null);
    if(weitere&&R&&R.n>this.angewandt+1){              // mehrere Abwürfe liegen an: zur letzten Ruhelage springen
      waageEntpack(st,R);this.angewandt=R.n;this.ruheErreicht();return;}
    if(e.w===myJid){this.kranHalt=null;}
    this.vorWinkel=st.winkel;
    const kr=waageAbwurf(st,e.w,e.p);
    if(!kr){if(R&&R.n>this.angewandt){waageEntpack(st,R);this.angewandt=R.n;this.ruheErreicht();}return;}
    this.gesendet=-1;this.loslassen();
    // v16.87 (Prüfer 13): Steht der Kran dieser Anzeige woanders (fremder Abwurf, eigene Uhr), gleitet er hin, statt zu
    // springen; die Kiste hängt so lange unter ihm, die Physik beginnt danach (alle Geräte rechnen dieselbe Bahn)
    const ziel=WG_W/2+kr.x;
    if(Math.abs(ziel-this.kranPx)>0.5){this.gleit={von:this.kranPx,nach:ziel,t0:performance.now()};this.acc=-WG_GLEIT_MS;}
    else{this.kranPx=ziel;this.gleit=null;}
    this.updateHud();
  },
  zugFertig(){
    if(this.vorweg){this.vorwegAbgleich();return;}
    this.angewandt++;
    const L=this.leiter(),R=L&&L.ruhe;
    if(this.einrasten&&R&&R.n===this.angewandt)waageEntpack(this.st,R);
    this.ruheErreicht();
  },
  ruheErreicht(){
    const st=this.st;this.kranHalt=null;this.gesendet=-1;
    if(st.status==='gekippt'||st.status==='ueberbord'){this.verloren();return;}
    if(st.status==='gewonnen'){this.gewonnen();return;}
    if(this.vorWinkel!=null){const u=waageUrteil(this.vorWinkel,st.winkel,waageStage(st.level,st.rg).maxKipp,st.kisten.length);this.vorWinkel=null;
      if(u&&st.status==='spiel'){this.ruf={u,t:performance.now()};
        if(u==='gefahr')Klang.fein('knarz',{vol:0.75,hoehe:0.9,ab:500,sonst:()=>Klang.ton(150,0.4,'triangle',0.1,105)});
        else{                                          // „Im Lot“ steigt mit jeder Kiste der Serie, „Gerettet“ ist ein Doppelklang
          const o={vol:0.6,streu:0,ab:0,sonst:()=>Klang.richtig()};
          if(u==='rettung'){Klang.fein('lot',{...o,vol:0.7});Klang.fein('lot',{...o,vol:0.7,hoehe:1.335,start:0.13,sonst:null});BotFig.reagiere('jubel',1200);Saft.ring(WG_W/2,WG_PIVOT_Y-30,'#ffd166',150,34,5);}
          else{Klang.fein('lot',{...o,hoehe:[1,1.122,1.26,1.335,1.5][Math.min(4,this.serie)]});this.serie++;}
        }
      }
      if(u!=='lot')this.serie=0;}
    if(st.status==='schiff_voll'){this.starteAuslauf();return;}
    this.zugStart=performance.now();this.zugBereit=true;this.dranMelden();this.updateHud();
  },
  starteAuslauf(){
    if(this.auslauf)return;
    const st=this.st;this.auslauf=true;this.zugBereit=false;
    this.auslaufT=0;Klang.fein('horn',{vol:0.9,streu:0,sonst:()=>Klang.horn()});for(const s of[-1,1]){const P=this.welt(s*waageStage(st.level,st.rg).deckHalb*0.92,2);Saft.funken(P.x,P.y,'#3ddc97',12,3.4,30);}BotFig.reagiere('jubel',1600);
    const nx=waageStage(st.level+1,st.rg);
    toast(`🚢 Schiff ${st.level} voll! Nächstes: ${nx.name} …`);
    this.updateHud();
    setTimeout(()=>{
      if(game!==gWaage||this.over||this.st!==st)return;
      waageNaechstesSchiff(st);this.neuesDeck();this.visWinkel=0;this.schiffX=-WG_W*0.8;this.auslauf=false;
      this.einfahrt=true;                              // der Zug beginnt erst, wenn das neue Schiff unter dem Kran liegt (schrittAnim)
    },1350);
  },
  verloren(still){
    if(this.over)return;
    const st=this.st;this.over=true;this.zugBereit=false;this.sinkT=0;this.ruf=null;this.vorWinkel=null;
    if(still);else if(st.status==='ueberbord'){const b=st.kisten[st.verlorenIdx];this.welle=2.5;if(b&&!this.frei){const P=this.welt(b.x,b.y);this.frei={i:st.verlorenIdx,x:P.x,y:P.y,vx:0,vy:2,w:0,nass:false};}}   // das Platschen kommt aus treiben()
    else{Klang.fein('knarz',{vol:1,hoehe:0.72,streu:0,ab:0,sonst:()=>Klang.kippen()});Saft.schuettel(6);this.welle=3.5;this.nass.length=0;}
    if(!still)BotFig.pech(st.ids[(st.turnIdx+st.ids.length-1)%st.ids.length]);   // wer zuletzt abgeworfen hat
    this.updateHud();
    const titel=st.status==='ueberbord'?'🌊 Eine Kiste ist über Bord!':'✨ Fast! Das Schiff ist gekentert!';
    setTimeout(()=>{
      if(game!==gWaage||this.st!==st)return;
      const n=st.gesamtVerladen-1;
      if((typeof soloAllein!=='undefined'&&soloAllein)){
        const b=alleinBestmarke('fracht',n,wgKisten);
        showOverlay(titel,'Du hast '+wgKisten(n)+' sicher verladen (Schiff '+st.level+'\u00A0von\u00A0'+WG_STAGES.length+'). '+b.text,'🔁 Noch mal');
        return;}
      showOverlay(titel,`Zusammen ${wgKisten(n)} sicher verladen (Schiff ${st.level} von ${WG_STAGES.length}). Es geht von vorn los.`,'🔁 Nochmal zusammen!');
    },still?300:1600);
  },
  gewonnen(still){
    if(this.over)return;
    const st=this.st;this.over=true;this.zugBereit=false;
    if(!still){Klang.fein('horn',{vol:0.8,hoehe:1.12,streu:0,sonst:()=>Klang.punkt()});this.salut=3;}BotFig.reagiere('jubel',2200);this.updateHud();
    setTimeout(()=>{
      if(game!==gWaage||this.st!==st)return;
      const n=st.gesamtVerladen;
      if((typeof soloAllein!=='undefined'&&soloAllein)){
        const b=alleinBestmarke('fracht',n,wgKisten);
        showOverlay(`🏆 Alle ${WG_STAGES.length} Schiffe sicher im Hafen!`,`Du hast ${wgKisten(n)} sicher verladen! `+b.text,'🔁 Noch mal');
        return;}
      showOverlay(`🏆 Alle ${WG_STAGES.length} Schiffe sicher im Hafen!`,`Zusammen ${wgKisten(n)} sicher verladen!`,'🔁 Nochmal zusammen!');
    },900);
  },

  // Die eine Zeile über dem Feld
  satz(){
    const st=this.st,n=st.ids.length,wer=st.ids[st.turnIdx],cfg=waageStage(st.level,st.rg);
    if(this.over)return '';
    if(this.auslauf)return cfg.name+' sticht in See!';
    if(this.vorweg&&!st.sim)return this.vorwegSeit&&performance.now()-this.vorwegSeit>3000?'Warte auf den Raum …':'';
    if(this.dachT&&performance.now()-this.dachT<3500)return 'Vom Deckshaus rutscht jede Kiste ab.';
    if(st.sim)return '';
    if(this.ankerHilfe())return (wer===myJid&&n>1?'Du bist dran. ':'')+'Kiste antippen: Der Anker hält sie.';
    if(wer===myJid)return n>1?(this.fristRest()!=null?'Du bist dran. Gleich hilft die Werft.':'Du bist dran.'):'';
    return nameOf(wer)+' ist dran.'+(n>2&&st.ids[(st.turnIdx+1)%n]===myJid?' Danach du.':'');
  },
  // Anker erklären: nach dem Tipp auf den Vorrat und einmal je Sitzung für 8 s, wenn Schiff 2 zum ersten Mal schräg liegt
  ankerHilfe(){
    const st=this.st;if(!st.ids.includes(myJid)||(st.anker[myJid]||0)>=WG_ANKER||!st.kisten.length||!this.ruhtAnzeige())return false;
    if(this.ankerZeig&&performance.now()-this.ankerZeig<3000)return true;
    if(this.hilfeT)return performance.now()-this.hilfeT<8000&&st.level===2&&!st.anker[myJid];
    if(st.level!==2||st.kisten.length<3||st.anker[myJid]||Math.abs(st.winkel)<3||this.fristRest()!=null)return false;
    this.hilfeT=performance.now();return true;
  },

  updateHud(){
    if(!this.st)return;
    const st=this.st,cfg=waageStage(st.level,st.rg),wer=st.ids[st.turnIdx];
    // fein C3: Neigung färbt sich wie die Libelle (Anteil an maxKipp: unter 55 % Mint, bis 82 % Gold, darüber warmes Orange, nie Rot)
    const kq=Math.abs(st.winkel)/(cfg.maxKipp||22),kf=kq<0.55?'#3ddc97':(kq<0.82?'#ffd166':'#ff8a5f');
    const h=
      `<span class="lf-pill">🚢 <b>${cfg.name}</b>,&nbsp;Schiff ${st.level}&nbsp;von&nbsp;${WG_STAGES.length}</span>`+
      `<span class="lf-pill">📦 <b>${st.verladen}</b>/${cfg.anzahl}</span>`+
      `<span class="lf-pill" id="wg-neigung" style="border-color:${kf};color:${kf}">⚖️ <b>${Math.round(Math.abs(st.winkel))}°</b></span>`;
    if(h!==this.hudAlt){this.hudAlt=h;$('wg-stand').innerHTML=h;}   // läuft je Bild: nur schreiben, was sich ändert
    const info=$('wg-info'),satz=this.satz();
    if(info.textContent!==satz)info.textContent=satz;
    const ab=$('wg-abwurf');
    if(ab){const an=this.kannAbwurf();ab.disabled=!an;ab.classList.toggle('an',an);}
    const av=$('wg-anker');
    if(av){av.style.visibility=st.ids.includes(myJid)?'visible':'hidden';const frei=WG_ANKER-(st.anker[myJid]||0),h='<span>⚓</span>'.repeat(Math.max(0,frei))+'<span class="weg">⚓</span>'.repeat(Math.max(0,WG_ANKER-frei));
      if(av.innerHTML!==h)av.innerHTML=h;}
  },

  schrittAnim(ts){
    if(!this.st)return;
    let dt=this.lastTs?ts-this.lastTs:WG_TICK_MS;this.lastTs=ts;if(!(dt>0))dt=WG_TICK_MS;if(dt>100)dt=100;
    this.fristPruefen();
    this.nachspielen();
    const st=this.st,cfg=waageStage(st.level,st.rg);
    if(this.gleit){                                    // Kran gleitet zur Abwurfstelle (sanft an- und auslaufend)
      const G=this.gleit,q=Math.min(1,(performance.now()-G.t0)/WG_GLEIT_MS),e=q*q*(3-2*q);
      this.kranPx=G.von+(G.nach-G.von)*e;if(q>=1)this.gleit=null;
    }
    if(st.sim){
      this.acc+=dt;let n=0;
      while(this.acc>=WG_TICK_MS&&n<6&&st.sim){
        this.acc-=WG_TICK_MS;n++;
        const vor=st.kisten.map(b=>b.flug?b.vy:0),vx=st.kisten.map(b=>b.vx),r=waageSchritt(st);
        if(r!=='verloren')this.spueren(vor,vx);
        if(r!=='lauf'){this.zugFertig();break;}
      }
      this.updateHud();
    }
    // Nach dem Abwurf fährt der Kran an das Schienenende, an dem der nächste Zug beginnt (bis v16.98 sprang er dorthin)
    if(!this.zugBereit&&!this.gleit&&!this.over&&this.kranHalt==null&&performance.now()-this.wurfT>WG_RUECK_MS){
      const start=WG_W/2+waageKran({level:st.status==='schiff_voll'||this.auslauf?st.level+1:st.level,drops:st.drops},0).x,d=start-this.kranPx,m=WG_RUECK_V*dt;
      this.kranPx+=Math.abs(d)<=m?d:(d>0?m:-m);
    }
    if(!st.sim&&this.zugBereit&&!this.over&&!this.auslauf){
      const kr=waageKran(st,this.kranTicks());this.kranPx=WG_W/2+kr.x;
      this.geist=(cfg.geist&&this.kannAbwurf())?this.geistLage():null;
    }else this.geist=null;
    const f=dt/WG_TICK_MS;                             // gleiche Fahrt bei 30, 60 und 120 Bildern je Sekunde
    if(this.auslauf){this.auslaufT+=dt/1350;this.schiffX=700*Math.pow(this.auslaufT,2.1);}   // legt schwer ab, ist nach 1,35 s aus dem Bild
    else this.schiffX*=Math.pow(0.88,f);
    if(this.einfahrt&&Math.abs(this.schiffX)<2){this.schiffX=0;this.einfahrt=false;this.ruheErreicht();}
    const pause=(!st.sim&&this.zugBereit)?this.kranTicks():0;
    let ziel=st.winkel+wgWelle(st.tk+pause,cfg.duenung);
    if(st.status==='gekippt')ziel=st.winkel>0?38:-38;  // legt sich sichtbar ganz über
    const altWinkel=this.visWinkel;
    this.visWinkel+=(ziel-this.visWinkel)*(1-Math.pow(st.status==='gekippt'?0.94:0.5,f));
    if(this.over)this.sinkT+=dt/1000;
    this.bewegen(f,altWinkel);
    this.welle*=Math.pow(0.95,f);
    for(let i=this.gischt.length-1;i>=0;i--){const g=this.gischt[i];g.x+=g.vx*f;g.y+=g.vy*f;g.vy+=0.22*f;if(g.y>WG_WASSER_Y+8&&g.vy>0)this.gischt.splice(i,1);}
    if(this.gischt.length>70)this.gischt.splice(0,this.gischt.length-70);
  },
  // Schiff 1: wo landet die Kiste, wenn jetzt abgeworfen wird? (Probe am Klon bis zur Landung)
  geistLage(){
    const c=waageKlon(this.st);if(!waageAbwurf(c,myJid,this.kranTicks()))return null;
    const k=c.kisten[c.kisten.length-1];
    for(let i=0;i<90&&c.sim&&k.flug;i++)if(waageSchritt(c)!=='lauf')break;
    return k.flug?null:{x:k.x,y:k.y,w:k.w,h:k.h,g:k.g,typ:k.typ};
  },

  spritzer(x,n){                                       // Wasser spritzt hoch und fällt zurück
    if(SAFT_RUHIG||Saft.sparsam)n=Math.round(n/3);
    for(let i=0;i<n;i++)this.gischt.push({x:x+(Math.random()-0.5)*30,y:WG_WASSER_Y,vx:(Math.random()-0.5)*3.4,vy:-2-Math.random()*4.6,r:1.6+Math.random()*2.8});
  },
  zeichneKiste(ctx,cx,unten,k,alpha){WgBild.kiste(ctx,cx,unten,k,alpha,this._schrift,this._ks);},

  zeichne(ts){
    const cv=$('wg-cv');if(!cv||!this.st)return;
    const ctx=buehneScharf(cv,WG_W,WG_H),st=this.st,t=ts/1000,cfg=waageStage(st.level,st.rg),D=cfg.deckHalb,jetzt=performance.now();
    const ks=this._ks=cv.width/WG_W,schrift=this._schrift=wgSchrift(cv);
    ctx.drawImage(WgBild.hafenBild(st.level,ks),0,0,WG_W,WG_H);
    WgBild.himmel(ctx,st.level,t);
    ctx.save();Saft.ruckAnwenden(ctx);
    WgBild.wasserHinten(ctx,st.level,t);
    WgBild.libelle(ctx,this.visWinkel/cfg.maxKipp);
    const nk=st.queue[st.sim||!this.zugBereit?0:1];if(nk)WgBild.kopie(ctx,'vor'+nk.typ+nk.g+'|'+schrift.toFixed(1),WG_W-136,2,136,44,ks,x=>WgBild.vorschau(x,nk,schrift,schrift>19));
    // Laufkatze in der Farbe des Kindes am Zug, hängende Kiste, Wurfbogen
    const kx=this.kranPx,farbe=colorOf(st.ids[st.turnIdx]),rest=this.fristRest();
    if(rest!=null&&rest>0){ctx.fillStyle='#ffd166';ctx.beginPath();ctx.roundRect(kx-20,37,40*rest,5,2.5);ctx.fill();}   // Zeitlimit: Balken schwindet
    const dran=(jetzt-this.dranT)/700;                  // Ring: jetzt bist du dran
    if(this.dranT&&dran<1){ctx.globalAlpha=1-dran;ctx.strokeStyle=farbe;ctx.lineWidth=4;ctx.beginPath();ctx.arc(kx,55,20+dran*46,0,7);ctx.stroke();ctx.globalAlpha=1;}
    const haengt=!st.sim&&this.zugBereit&&!this.over&&!this.auslauf&&st.status==='spiel'&&st.queue.length;
    const seitWurf=jetzt-this.wurfT,schnapp=SAFT_RUHIG?0:7*Math.exp(-seitWurf/130)*Math.cos(seitWurf/45);
    if(haengt){
      const k0=st.queue[0],T=WG_TYPEN[k0.typ];
      if(!this.hakenT)this.hakenT=jetzt;                // neue Kiste: wird vom Kran heruntergelassen
      const an=SAFT_RUHIG?1:Math.min(1,(jetzt-this.hakenT)/240),hoch=(1-Ease.feder(an))*-13,dreh=this.pendel.a;
      if(this.kannAbwurf()){
        const B=waageBogen(st,this.kranTicks(),cfg.geist?1:0.42);
        ctx.fillStyle='rgba(244,248,255,0.6)';ctx.beginPath();for(let i=2;i<B.length;i+=2){ctx.moveTo(B[i]+2.7,B[i+1]);ctx.arc(B[i],B[i+1],2.7,0,7);}ctx.fill();
      }
      ctx.save();ctx.translate(kx,64);ctx.rotate(dreh);this.zeichneKiste(ctx,0,WG_KRAN_Y+T.h-64+hoch,{w:T.w,h:T.h,g:k0.g,typ:k0.typ},Math.min(1,an*2.5));ctx.restore();
      WgBild.katze(ctx,kx,farbe,WG_KRAN_Y-64+hoch,dreh,T.w,0,ks);
    }else{                                             // Rahmen federt leer hoch, die Klauen stehen offen
      this.hakenT=0;const gl=this.gleit&&st.sim,l=st.kisten[st.kisten.length-1],bw=l?l.w:44;
      WgBild.katze(ctx,kx,farbe,gl?WG_KRAN_Y-64:12-schnapp,this.pendel.a,seitWurf<420?bw:44+(bw-44)*Math.max(0,1-(seitWurf-420)/200),gl?0:1,ks);}
    // Frachtschiff, dreht sich um die Mitte
    ctx.save();
    const sinkt=st.status==='gekippt'&&this.over?Math.min(92,46*Math.pow(Math.max(0,this.sinkT-0.5),1.6)):0;   // läuft voll und sackt weg
    ctx.translate(WG_W/2+this.schiffX,WG_PIVOT_Y+this.hub.y+sinkt+(SAFT_RUHIG?0:Math.sin(t*1.15)*0.8));
    ctx.rotate((this.visWinkel-(this.auslauf&&!SAFT_RUHIG?2.4*Math.sin(Math.min(1,this.auslaufT*1.3)*Math.PI):0))*Math.PI/180);
    if(cfg.mitte){const w=(jetzt-this.dachRuck)/260;ctx.save();if(w<1&&!SAFT_RUHIG)ctx.rotate((this.dachDir||1)*0.03*(1-w)*Math.cos(w*9));WgBild.haus(ctx,cfg.mitte,st.level,t);ctx.restore();}
    else WgBild.mast(ctx,t);
    if(this.geist){const g=this.geist;this.zeichneKiste(ctx,g.x,-WG_DECK_Y-g.y,g,0.4);}
    const zeig=this.ruhtAnzeige()&&(st.anker[myJid]||0)<WG_ANKER&&this.ankerHilfe();
    const gleitDx=this.gleit&&st.sim?this.kranPx-this.gleit.nach:0;   // die neue Kiste hängt beim Gleiten unter dem Kran
    const kipp=st.status==='gekippt'?Math.max(0,this.sinkT-0.25):0,hang=st.winkel>0?1:-1,letzte=st.kisten.length-1;
    for(let i=0;i<=letzte;i++){
      const b=st.kisten[i];if((i===st.verlorenIdx&&st.status==='ueberbord')||(this.frei&&this.frei.i===i))continue;
      let x=b.x+(i===letzte?gleitDx:0),u=-WG_DECK_Y-b.y;
      if(kipp&&b.anker==null){                          // gekentert: was nicht geankert ist, rutscht ab und fällt ins Wasser
        x+=hang*(150+i*9)*kipp*kipp;const ueber=hang*x-D;if(ueber>0)u+=Math.min(150,ueber*1.6);
        if(!this.nass[i]){const P=this.welt(x,-WG_DECK_Y-u);if(P.y>WG_WASSER_Y+6){this.nass[i]=true;this.platsch(Math.max(20,Math.min(WG_W-20,P.x)),0.7);}}}
      const dr=this.druck[i],z=dr&&!SAFT_RUHIG?(jetzt-dr.t)/260:2;
      if(b.flug&&i===letzte&&st.sim){                  // fällt: dreht sich aus der Waagerechten in die Lage des Decks, streckt sich, Schatten auf der Landestelle
        const q=Math.min(1,Math.max(0,seitWurf-(this.gleit?WG_GLEIT_MS:0))/480),v=Math.min(1,Math.abs(b.vy)/600),s=SAFT_RUHIG?0:v*0.07,S=wgStuetze(st.kisten,i,D,b.y);
        if(S){const n=Math.max(0,1-(b.y-S.top)/190);ctx.fillStyle='rgba(4,8,20,'+(0.12+0.34*n).toFixed(2)+')';ctx.beginPath();ctx.ellipse(x,-WG_DECK_Y-S.top,b.w*(0.34+0.18*n),2.6,0,0,7);ctx.fill();}
        ctx.save();ctx.translate(x,u-b.h/2);ctx.rotate((this.losDreh-this.visWinkel*Math.PI/180)*(1-Ease.beide(q)));
        if(v>0.35&&!SAFT_RUHIG){ctx.strokeStyle='rgba(235,244,255,'+(v*0.4).toFixed(2)+')';ctx.lineWidth=1.6;ctx.beginPath();for(const m of[-0.36,0,0.36]){ctx.moveTo(b.w*m,-b.h/2-5);ctx.lineTo(b.w*m-b.vx*0.05,-b.h/2-5-22*v+Math.abs(m)*12);}ctx.stroke();}
        ctx.scale(1-s,1+s);this.zeichneKiste(ctx,0,b.h/2,b,1);ctx.restore();
      }else if(z<1){                                   // setzt auf: staucht sich und federt aus
        const q=0.13*dr.k*(1-z)*(1-z)*Math.cos(z*Math.PI*3);
        ctx.save();ctx.translate(x,u);ctx.scale(1+q*0.7,1-q);this.zeichneKiste(ctx,0,0,b,1);ctx.restore();
      }else this.zeichneKiste(ctx,x,u,b,1);
      if(b.anker!=null)WgBild.anker(ctx,x,u,b,colorOf(b.anker));
      else if(zeig||i===this.ankerWunsch){ctx.strokeStyle='#ffd166';ctx.lineWidth=2.5;ctx.globalAlpha=0.55+0.45*Math.sin(t*9);
        ctx.strokeRect(x-b.w/2-2,u-b.h-2,b.w+4,b.h+4);ctx.globalAlpha=1;}
    }
    WgBild.schiff(ctx,st.level,D);
    ctx.restore();
    if(this.frei&&st.kisten[this.frei.i]){              // über Bord (treiben)
      const F=this.frei,b=st.kisten[F.i],auf=F.nass?Math.sin(t*2.2)*2-WgSee.hoehe(F.x)*0.6:0;
      ctx.save();ctx.translate(F.x,F.y+auf);ctx.rotate(F.w+(F.nass?Math.sin(t*1.7)*0.08:0));this.zeichneKiste(ctx,0,0,b,1);ctx.restore();
    }
    WgBild.wasserVorn(ctx,st.level,t,this.welle);
    if(!Saft.sparsam){ctx.fillStyle='rgba(236,248,255,0.55)';   // Schaum, wo Bug und Heck ins Wasser tauchen
      const cw=Math.cos(this.visWinkel*Math.PI/180);for(const s of[-1,1]){const x=WG_W/2+this.schiffX+s*(D-10)*cw;if(x<-30||x>WG_W+30||this.over)continue;
        const y=WgBild.spiegelY(st.level,x,t,this.welle),w=9+Math.min(9,Math.abs(WgSee.hoehe(x))*2)+Math.sin(t*3+s)*1.5;ctx.beginPath();ctx.ellipse(x,y+1,w,2.2,0,0,7);ctx.ellipse(x-s*13,y+2.4,w*0.55,1.6,0,0,7);ctx.fill();}}
    ctx.fillStyle='#d8efff';for(const g of this.gischt){ctx.globalAlpha=0.85;ctx.beginPath();ctx.arc(g.x,g.y,g.r,0,7);ctx.fill();}ctx.globalAlpha=1;
    WgBild.regen(ctx,st.level,t);
    if(this.ruf){const a=(jetzt-this.ruf.t)/1100,R=WG_RUF[this.ruf.u];if(a>=1)this.ruf=null;
      else WgBild.ruf(ctx,WG_W/2,148-Math.min(1,a*4)*14,R[0],R[1],a<0.7?1:(1-a)/0.3,schrift,SAFT_RUHIG?1:Ease.feder(Math.min(1,a*4.5)));}
    Saft.zeichne(ctx,1,WG_W,WG_H);
    ctx.restore();
  },

  destroy(){
    cancelAnimationFrame(this.raf);this.raf=0;clearInterval(this.loop);this.loop=0;
    if(this._onKey){window.removeEventListener('keydown',this._onKey);this._onKey=null;}
  }
};

registerGame('waage',gWaage);
