/* ════════════════ SPIEL 4 · PONG (nur 2 · Realtime) ═════════ */
const PONG_GOAL=5;
/* v16.65 FELDER (Liste S11, Codex P2): Im Raum wählt der Host das Feld über die Levelwahl (Muster Panzer-/Schlangen-
   Arenen), im Solo sind es kleine Level mit Sternen. Jedes Feld ist spiegelgleich (links = rechts): Das Duell bleibt fair.
   b: Blöcke [x,y,breite,höhe], der Ball prallt ab · t: offene Torbreite in px, der Rest der Torlinie ist Bande.
   Die Bot-Liga zählt nur „Klassisch“ (solo.js soloWatch), wie bei Panzer nur die Arenen. Messung: _tests/pong_sim.js. */
const PONG_LEVEL=[
  {id:'P1',name:'Klassisch',text:'Das freie Feld',kapitel:'Felder'},
  {id:'P2',name:'Zwei Pfeiler',text:'Der Ball prallt an Pfeilern ab',kapitel:'Felder',b:[[222,55,16,60],[222,185,16,60]]},
  {id:'P3',name:'Enge Tore',text:'Neben dem Tor prallt der Ball ab',kapitel:'Felder',t:150},
  {id:'P4',name:'Rekord zu zweit',ab:16101,text:'Haltet den Ball gemeinsam',kapitel:'Gemeinsam',rek:1,ohneSterne:true,rekord:'schlaege',rekordText:n=>'Rekord '+n+(n===1?' Schlag':' Schläge')},
];
/* REKORD ZU ZWEIT (Runde 2 Teil C, Zero 22.12.: gewählt „Rekord zu zweit“): Beide halten den Ball miteinander im Spiel. Jeder Schlag zählt für beide,
   alle zehn Schläge wird es schneller, drei Herzen gehören beiden. Im Stand: n Schläge · le Herzen · rb Rekord vor dieser Partie.
   Ein verlorenes Herz nimmt zwei Tempostufen zurück: Sonst fallen die anderen gleich hinterher (Messung _tests/pong_balance.js, NUR=rekord). */
const PONG_HERZ=3,PONG_REK_AB=PONG_LEVEL.find(l=>l.rek).ab;                   // ab dieser Fassung (Haupt*1000+Neben) kennt ein Gerät den Modus
const pongRekTempo=(n,le)=>Math.min(12,4.8*Math.pow(1.12,Math.max(0,Math.floor(n/10)-2*(PONG_HERZ-le))));
// Sterne aus Sicht des Kindes: Sieg 1, knapper Gegner 2, deutlich 3; verloren 0
function pongSterne(ich,du){return ich>=PONG_GOAL?(du<=1?3:du<=3?2:1):0;}
/* Schlag (Nacht 22.12.): Die Trefferstelle bestimmt den Winkel, die Mitte spielt flach, der Rand steil. Jeder Schlag macht den
   Ball schneller. Vorher addierte sich nur wenig Schräge auf den ankommenden Ball: Dieselbe Trefferstelle gab jedes Mal
   einen anderen Winkel, zielen ging nicht. */
const PONG_V0=4,PONG_VP=0.25,PONG_TEMPO=1.07,PONG_VMAX=14,PONG_WINKEL=0.84,PONG_WMAX=0.94;
function pongSchlag(b,y,PH,richtung){
  const q=Math.max(-1,Math.min(1,(b.by-(y+PH/2))/(PH/2+6))),v=Math.min(PONG_VMAX,Math.hypot(b.vx,b.vy)*PONG_TEMPO);
  const w=Math.max(-PONG_WMAX,Math.min(PONG_WMAX,q*PONG_WINKEL+Math.atan2(b.vy,Math.abs(b.vx))*0.2));
  b.vx=richtung*v*Math.cos(w);b.vy=v*Math.sin(w);
}
/* Ballbahn über dt Bilder (rein, ohne DOM): Der Chef rechnet damit das Spiel, der Gast die Anzeige zwischen zwei Paketen.
   b={bx,by,vx,vy}, L=Feld, hy/jy=Oberkante der Schläger. Rückgabe 'h'/'j' = Punkt links/rechts, sonst ''. */
function pongBahn(b,dt,L,hy,jy,PH,W,H,R){
  // Teilschritte halten den Ball auch bei großem dt aus Schlägern (Fenster 17 px), Pfeilern und Banden heraus
  const n=Math.max(1,Math.ceil(Math.max(Math.abs(b.vx),Math.abs(b.vy))*dt/6)),d=dt/n;
  for(let k=0;k<n;k++){
    const px=b.bx;
    b.bx+=b.vx*d;b.by+=b.vy*d;
    if(b.by<R){b.by=R;b.vy=Math.abs(b.vy);}
    if(b.by>H-R){b.by=H-R;b.vy=-Math.abs(b.vy);}
    if(L.b)for(const [x,y,br,h] of L.b){                 // Pfeiler: von der Seite → vx kippt, von oben/unten → vy kippt
      if(b.bx+R>x&&b.bx-R<x+br&&b.by+R>y&&b.by-R<y+h){
        if(px+R<=x||px-R>=x+br){b.vx=-b.vx;b.bx=b.vx<0?x-R:x+br+R;}
        else{b.vy=-b.vy;b.by=b.vy<0?y-R:y+h+R;}}
    }
    if(L.t&&Math.abs(b.by-H/2)>L.t/2){                   // Bande neben dem engen Tor
      // Die Bande spielt den Ball auf das Gegentor: Sonst läuft er als Billardbahn zwischen den Banden, keiner trifft,
      // keiner punktet (Sim: Partien über 20 min). Über Kreuz, von der oberen Bande in die untere Torhälfte und umgekehrt.
      const links=b.bx-R<4&&b.vx<0;
      if(links||(b.bx+R>W-4&&b.vx>0)){
        b.bx=links?4+R:W-4-R;b.vx=-b.vx;
        b.vy=(H/2-Math.sign(b.by-H/2)*(L.t/2-15)-b.by)*Math.abs(b.vx)/(W-2*R-8);}
    }
    const war=b.vx;
    if(b.vx<0&&b.bx-R<28&&b.bx>18&&b.by>hy-6&&b.by<hy+PH+6)pongSchlag(b,hy,PH,1);
    else if(b.vx>0&&b.bx+R>432&&b.bx<442&&b.by>jy-6&&b.by<jy+PH+6)pongSchlag(b,jy,PH,-1);
    if(L.rek&&war*b.vx<0){b.n=(b.n|0)+1;const k=pongRekTempo(b.n,b.le)/Math.hypot(b.vx,b.vy);b.vx*=k;b.vy*=k;}   // Tempo nach Stufe, nicht je Schlag
    if(b.bx<-10)return 'j';
    if(b.bx>W+10)return 'h';
  }
  return '';
}
/* Bots (Nacht 22.12.): Jeder schätzt, wo der Ball ankommt, und irrt sich dabei. Vorher zogen alle nur träge hinterher, und
   selbst Omega verlor im Kind-Modell fast jede Partie. r: Bilder bis zur Reaktion · e: Fehler in px, wächst mit dem Balltempo ·
   v: px je Bild · z: zielt um diesen Anteil des Schlägers neben die Mitte. Messung: _tests/pong_balance.js */
const PONG_BOT={1:{r:22,e:27,v:4.2,z:.1},2:{r:20,e:20,v:4.6,z:.2},3:{r:9,e:18,v:9,z:.5},4:{r:13,e:15,v:7,z:.3},5:{r:10,e:12,v:9,z:.6}};
/* Zustand der Darstellung (reist nie im Paket). bw: Schläge im Ballwechsel · hitze: 0…1, folgt bw weich · stoss, biege: Rückstoß und
   Delle je Schläger · neu: Zeitpunkt des neuen Balls · tor, rand: letzter Einschlag für das Leuchten der Kante · ph: gezeichnete Schlägerlänge */
const pongFx=()=>({spur:[],vx:0,score:'',t:0,tt:0,wer:-1,letzter:-1,bw:0,stoss:[0,0],biege:[35,35],pop:0,zahl:0,zahlT:0,bwT:0,hitze:0,sv:0,neu:-1e4,
  tor:null,rand:[],ph:70,puls:0});
// Tonhöhe des Schlags: eine Dur-Pentatonik, je zwei Schläge eine Stufe höher, nach einer Oktave ist Schluss
const PONG_LEITER=[0,2,4,7,9,12],pongTon=bw=>Math.pow(2,PONG_LEITER[Math.min(5,bw>>1)]/12);
const PONG_UEBER=20;
const pongText=(n)=>n&&n.length>14?n.slice(0,13)+'…':n;
const gPong={
  buehne:'feld',title:'🏓 Pong',
  level:PONG_LEVEL,levelFrei(){return true;},         // v16.65: alle Felder offen, der Host wählt
  lv:0,
  L(){return PONG_LEVEL[this.lv]||PONG_LEVEL[0];},
  rek(){return !!this.L().rek;},
  anfang(){const s=this.st;return s.sh+s.sj===0&&(!this.rek()||s.le===PONG_HERZ);},   // vor dem ersten Ballwechsel
  W:460,H:300,PH:70,PW:10,R:7,
  st:null,myY:115,raf:0,lastPub:0,lastFrame:0,keys:{},over:false,
  net:null,dispB:null,hq:[],hb:{bx:0,by:0,vx:0,vy:0},wy:115,gy:115,alt:false,start:0,finger:null,                           // v14.1 F1/F2: Extrapolations-Basis · Anzeige-Ball · Host-Eingabe-Queue
  amL(){return myJid===duellIds()[0];},              // v16.9: links spielt der Chef des Duells (Zuschauer: weder links noch rechts)
  spielt(){return imDuell();},
  init(){
    this.lv=Math.max(0,Math.min(PONG_LEVEL.length-1,(typeof levelWahl==='function'?levelWahl():0)|0));
    this.st={bx:230,by:150,hy:115,jy:115,sh:0,sj:0,vx:0,vy:0,serve:60,n:0,le:PONG_HERZ,rb:0};
    if(this.alteGeraete())return;
    this.st.rb=this.rekordLesen();
    this.myY=115;this.over=false;this.lastFrame=0;this.keys={};
    this.net=null;this.dispB=null;this.hq=[];this._ex=null;this._ey=null;
    this.ids=duellIds();this.wy=this.gy=115;this.alt=false;this.start=performance.now();this.finger=null;this.botM={};this.hb.vx=0;
    this.fx=pongFx();Saft.reset();   // v16.2
    if(istChef()){this.serve(Math.random()<0.5?1:-1);this.st.serve=150;}   // erster Aufschlag: 3, 2, 1
    this.score();this.hinweis();
    if(this.raf)cancelAnimationFrame(this.raf);
    const loop=()=>{this.tick();this.raf=requestAnimationFrame(loop);};this.raf=requestAnimationFrame(loop);
  },
  /* Rekord: im Solo wie die Levelwahl ihn zeigt, im Raum je Paar, solange die Seite offen ist (im Raum speichert die Arena nichts dauerhaft) */
  heute:{},paarKey(){return duellIds().slice().sort().join();},
  rekordLesen(){return !this.rek()?0:soloMode?kampagneRekordLesen('schlaege','pong'):(this.heute[this.paarKey()]|0);},
  // Alte Geräte (vor v16.101): Der Gastgeber sieht ihre Fassung und startet den Modus nicht. Im Paarbetrieb prüft er nicht, dort siehe altesPaar().
  alteGeraete(){
    if(!this.rek()||!isHost||soloMode||paarAktiv())return false;
    const kann=v=>{const m=/(\d+)\.(\d+)/.exec(v||'');return v===APP_VERSION||(!!m&&+m[1]*1000+ +m[2]>=PONG_REK_AB);};
    const alt=Object.keys(peers).filter(j=>['p2p','poll'].includes(peers[j].mode)&&!kann(peers[j]._verV)).map(j=>nameOf(j));
    if(!alt.length)return false;
    if(this.raf)cancelAnimationFrame(this.raf);this.raf=0;
    toast('Für „Rekord zu zweit“ '+(alt.length>1?'müssen ':'muss ')+paarNamenListe(alt)+' erst die Arena aktualisieren.',9000);
    setTimeout(()=>{if(game===gPong&&!this.raf)publishCtrl({c:'menu'});},0);return true;},
  altesPaar(jid){this.lv=0;Object.assign(this.st,{n:0,le:PONG_HERZ});this.serve(1);this.st.serve=150;this.score();this.hinweis();
    toast(nameOf(jid)+' hat eine ältere Arena. Ihr spielt klassisch gegeneinander.',9000);},
  // fein B8: Hinweis je Gerät (Muster panzer.hinweis); die Maus zieht nur mit gedrückter Taste
  hinweis(){const g=$('g-pong'),h=g&&g.querySelector&&g.querySelector('.hint');if(!h)return;
    const pc=typeof matchMedia==='function'&&matchMedia('(hover: hover) and (pointer: fine)').matches;
    h.textContent=(this.rek()?'Spielt zusammen: Haltet den Ball im Spiel! ':'')+(pc?'Maus oder Tasten ↑ ↓ bewegen deinen Schläger.'
      :'Dein Schläger folgt deinem Finger.')+(this.rek()?'':' Der Rand schlägt steil.');},
  ph(){const p=this.st?(this.st.sh+this.st.sj):0;return Math.max(34,this.PH-5*p);},
  serve(dir){
    const s=this.st;s.bx=230;s.by=150;
    const sp=this.rek()?pongRekTempo(s.n,s.le):PONG_V0+PONG_VP*(s.sh+s.sj);
    const ang=(Math.random()*0.6-0.3);
    s.vx=dir*sp*Math.cos(ang);s.vy=sp*Math.sin(ang)+(Math.random()<.5?-1:1)*1.2;
    s.serve=70;
  },
  tick(){
    const t=performance.now();
    const dt=this.lastFrame?Math.min(3,(t-this.lastFrame)/16.67):1;this.lastFrame=t;
    const s=this.st;
    let dy=0;
    if(this.keys.arrowup||this.keys.w)dy=-6*dt;
    if(this.keys.arrowdown||this.keys.s)dy=6*dt;
    if(dy)this.myY=Math.max(0,Math.min(this.H-this.ph(),this.myY+dy));
    const chef=istChef(),geg=duellGegner(myJid);
    if(chef||this.spielt()){
      // v14.1 F2 (Plan Teil C): Eingabe-SYMMETRIE — das eigene Paddel wirkt erst
      // nach der halben gemessenen Peer-RTT. Host und Gast fühlen dieselbe
      // Verzögerung; bei ungemessener RTT (0) verhält es sich exakt wie vorher.
      // Der Gast merkt sich dasselbe für seine Vorausrechnung (wy): So steht sein Schläger gerade beim Chef.
      const d2=chef?Math.min(60,((geg&&peers[geg]&&peers[geg].rtt)||0)/2):Math.min(200,(rttMs||0)/2);
      // Fälligkeiten monoton halten — sinkt die RTT, darf ein neuer Eintrag die
      // älteren nicht überholen (FIFO-Kopf würde sonst blockieren).
      const at=Math.max(t+d2,this.hq.length?this.hq[this.hq.length-1].at:0);
      this.hq.push({at,y:this.myY});
      while(this.hq.length&&this.hq[0].at<=t){this.wy=this.hq.shift().y;if(chef)s.hy=this.wy;}
      if(this.hq.length>120)this.hq.splice(0,this.hq.length-120);
    }
    if(chef&&geg==='bot'&&!this.over)s.jy=this.botZug(s,soloStufe,dt,this.botM,s.jy);
    if(chef&&!this.over){
      if(s.serve>0)s.serve-=dt;
      else{
        const pkt=this.schritt(dt);
        if(pkt&&this.rek()){s.le--;this.score();if(s.le<=0)this.finish();else{this.serve(pkt==='j'?1:-1);s.serve=100;}}   // zuerst zu dem, der getroffen hatte: Der andere atmet durch
        else if(pkt==='j'){s.sj++;this.score();if(s.sj>=PONG_GOAL)this.finish();else this.serve(1);}
        else if(pkt==='h'){s.sh++;this.score();if(s.sh>=PONG_GOAL)this.finish();else this.serve(-1);}
      }
    }
    // v14.1 F1 (Plan Teil C): dead reckoning — der Gast rechnet den Ball mit der
    // mitgereisten Geschwindigkeit LOKAL weiter, statt ihn RTT/2 alt anzuzeigen;
    // Korrekturen kommen weich (Lerp), Punkt/Aufschlag setzen hart neu.
    if(!istChef()&&this.net&&!this.over&&s.serve<=0){
      // Transit kompensieren: der Snapshot ist beim Eintreffen schon RTT/2 alt —
      // die eigene RTT-Messung (F0, rttMs) liefert die Schätzung ohne Uhren-Abgleich.
      // Nacht 22.12.: dieselbe Bahn wie beim Chef (pongBahn), also auch Pfeiler, Banden und Schläger. Vorher flog der Ball
      // beim Gast durch Pfeiler. Rechnet beim Chef noch die alte Fassung (kein f im Paket), endet das Raten vor dem Schläger:
      // Sie schlägt anders ab.
      const n=this.net,b=this.hb,age=Math.min(30,(t-n.at+(rttMs||0)/2)/16.67),sp=this.spielt(),weg=this.alt?-999:0;
      b.bx=n.bx;b.by=n.by;b.vx=n.vx;b.vy=n.vy;b.n=n.n;b.le=s.le;
      pongBahn(b,age,this.L(),weg||s.hy,weg||(sp?this.wy:s.jy),this.ph(),this.W,this.H,this.R);
      const ex=this.alt?Math.max(35,Math.min(425,b.bx)):b.bx,ey=b.by;
      if(this.dispB&&Math.hypot(ex-this.dispB.x,ey-this.dispB.y)>45)this.dispB=null;   // falsch geraten: hart neu aufsetzen
      // Feed-Forward: das ZIEL bewegt sich jeden Frame — sein Delta fährt der
      // Anzeigeball 1:1 mit (sonst schleppt der Lerp im Gleitflug konstant
      // ~2 Frames nach); der Lerp gleicht nur noch Snapshot-Korrekturen aus.
      if(!this.dispB)this.dispB={x:ex,y:ey};
      else{
        this.dispB.x+=(ex-(this._ex??ex))+(ex-this.dispB.x)*0.35;
        this.dispB.y+=(ey-(this._ey??ey))+(ey-this.dispB.y)*0.35;
      }
      const bl=this.L().b;                               // das weiche Nachziehen kürzt Ecken ab: nie durch einen Pfeiler
      if(bl)for(const [x,y,br,h] of bl)if(this.dispB.x>x-3&&this.dispB.x<x+br+3&&this.dispB.y>y-3&&this.dispB.y<y+h+3){this.dispB.x=ex;this.dispB.y=ey;}
      this._ex=ex;this._ey=ey;
      s.bx=this.dispB.x;s.by=this.dispB.y;
    }
    const iv=istChef()?33:40;
    if(this.spielt()&&t-this.lastPub>=iv){   // v16.9: Zuschauer senden nichts
      this.lastPub=Math.max(this.lastPub+iv,t-iv);   // v16.44 T1: Soll-Raster statt '>33' (24,8/s)
      if(istChef())rtSendSchnell({t:'ps',s:{bx:s.bx,by:s.by,vx:s.vx,vy:s.vy,hy:s.hy,jy:s.jy,sh:s.sh,sj:s.sj,sv:s.serve>0?Math.max(1,Math.ceil(s.serve)):0,lv:this.lv,f:1,gn:spielGen(),n:s.n,le:s.le,rb:s.rb}});   // sv: die alte Fassung liest nur „größer null“
      else rtSendSchnell({t:'py',y:this.myY,k:1});
    }
    this.draw(dt);
  },
  // Ballphysik eines Takts (nur Chef; die Proben messen sie ohne DOM). Rückgabe 'h'/'j' = Punkt links/rechts.
  schritt(dt){const s=this.st;return pongBahn(s,dt,this.L(),s.hy,s.jy,this.ph(),this.W,this.H,this.R);},
  // Ein Bild des Bots nr (rechts): neue Oberkante seines Schlägers. m merkt sich die Schätzung für diesen Anflug.
  botZug(s,nr,dt,m,y){
    const B=PONG_BOT[nr]||PONG_BOT[2],PH=this.ph(),H=this.H,R=this.R,zu=s.serve<=0&&s.vx>0;
    if(zu&&!m.zu){m.warte=B.r;m.e=(Math.random()+Math.random()+Math.random()-1.5)*2*B.e*Math.hypot(s.vx,s.vy)/6;m.z=(Math.random()-.5)*B.z*PH;}
    m.zu=zu;
    let ziel=H/2,v=1.6;                                  // Ball fliegt weg: ruhig zur Mitte
    if(zu&&(m.warte-=dt)<=0){
      const sp=H-2*R;let k=Math.abs(s.by+s.vy*Math.max(0,425-s.bx)/Math.max(1,s.vx)-R)%(2*sp);if(k>sp)k=2*sp-k;
      ziel=R+k+m.e+m.z;v=B.v;}
    const d=ziel-PH/2-y;return Math.max(0,Math.min(H-PH,y+Math.max(-v*dt,Math.min(v*dt,d))));
  },
  // Paket aus einer anderen Partie (Rückspiel hat hier schon begonnen, der Chef sendet noch den alten Endstand)?
  // Nur kurz nach dem Start: Danach gilt der Chef immer, damit keine falsche Nummer das Spiel anhält.
  fremd(gn){return gn!=null&&gn!==spielGen()&&performance.now()-this.start<4000;},
  onRt(from,d){
    const s=this.st;if(!s)return;
    if(d.t==='py'){
      if(!istChef()||from!==duellGegner(myJid)||from==='bot')return;   // v16.9: nur der Chef nimmt das Gegner-Paddel · den Bot rechnet tick selbst
      if(this.rek()&&!d.k)this.altesPaar(from);        // k: kennt „Rekord zu zweit“
      s.jy=d.y;return;}
    if(d.t==='ps'&&!istChef()){
      if(this.fremd(d.s.gn))return;
      this.alt=!d.s.f;
      if(!this.spielt())s.jy=d.s.jy;                  // v16.9: Zuschauer sehen auch das rechte Paddel
      if(d.s.lv!=null&&d.s.lv!==this.lv){
        if(this.rek()&&d.s.le==null&&this.spielt())toast(nameOf(from)+' hat eine ältere Arena. Ihr spielt gegeneinander.',9000);   // Paarbetrieb, das alte Gerät rechnet: Es nimmt sein letztes Feld
        this.lv=d.s.lv|0;this.score();this.hinweis();}   // v16.65: Feld des Hosts gilt
      const le=d.s.le==null?PONG_HERZ:d.s.le,sc=(s.sh!==d.s.sh||s.sj!==d.s.sj||s.le!==le||s.rb!==(d.s.rb|0));
      s.n=d.s.n|0;s.le=le;s.rb=d.s.rb|0;
      s.bx=d.s.bx;s.by=d.s.by;s.hy=d.s.hy;s.sh=d.s.sh;s.sj=d.s.sj;
      s.serve=d.s.sv?(this.alt?30:d.s.sv):0;
      // v14.1 F1: Snapshot + Ball-v als Extrapolations-Basis merken.
      // Ein vx-Vorzeichenwechsel = Paddel-Treffer: EREIGNIS, hart übernehmen —
      // sonst zieht der Lerp den Ball sichtbar durchs Paddel (nur Wand-Bounces
      // simuliert der Gast selbst, die bleiben weich).
      // Nacht 22.12.: Das gilt nur noch bei einem Chef mit alter Fassung; sonst rechnet der Gast den Schlag selbst voraus.
      const flip=this.alt&&this.net&&(Math.sign(this.net.vx)!==Math.sign(d.s.vx||0)
        ||(this.L().b&&Math.sign(this.net.vy)!==Math.sign(d.s.vy||0)));   // v16.65: Abprall am Pfeiler auch hart übernehmen
      this.net={bx:d.s.bx,by:d.s.by,vx:d.s.vx||0,vy:d.s.vy||0,n:d.s.n|0,at:performance.now()};
      if(sc||d.s.sv||flip)this.dispB=null;             // Punkt/Aufschlag/Treffer: hart neu aufsetzen
      if(sc)this.score();
      if(s.sh>=PONG_GOAL||s.sj>=PONG_GOAL||(this.rek()&&s.le<=0))this.finish();
      return;
    }
    // v13.4 (Codex 2.1): pw trägt den Endstand — er kommt sonst VOR dem letzten
    // periodischen ps an und der Joiner kürte mit altem Stand den falschen Sieger.
    if(d.t==='pw'){if(d.s&&this.fremd(d.s.gn))return;if(d.s){s.sh=d.s.sh;s.sj=d.s.sj;if(d.s.le!=null){s.n=d.s.n|0;s.le=d.s.le;s.rb=d.s.rb|0;}this.score();}this.finish();}
  },
  score(){
    duellFarbenSetzen($('g-pong'));
    if(this.rek()){const s=this.st;$('pong-score').innerHTML='<span class="pgherzen" role="img" aria-label="'+s.le+' von '+PONG_HERZ+' Herzen">'+[1,2,3].map(i=>'<i class="'+(i<=s.le?'da':'')+'">♥</i>').join('')+'</span>'
      +(s.rb?'<span class="pgrek">Rekord '+s.rb+'</span>':'');return;}
    $('pong-score').innerHTML='<span style="color:var(--a)">'+this.st.sh
      +'</span> : <span style="color:var(--b)">'+this.st.sj+'</span>';
  },
  finish(){
    if(this.over)return;this.over=true;
    if(istChef())rtSend({t:'pw',s:{sh:this.st.sh,sj:this.st.sj,gn:spielGen(),n:this.st.n,le:this.st.le,rb:this.st.rb}});   // v13.4: Endstand mitsenden
    if(this.rek()){this.rekordEnde();return;}
    const sj=this.st.sh>=PONG_GOAL?duellIds()[0]:duellIds()[1];duellEnde(sj);   // v16.9
    const iWin=sj===myJid;
    const opp=sj;
    const L=this.amL(),ich=L?this.st.sh:this.st.sj,du=L?this.st.sj:this.st.sh;
    if(this.spielt()&&typeof kampagneErgebnis==='function')kampagneErgebnis(pongSterne(ich,du));   // v16.65: Sterne (nur Solo gespeichert)
    setTimeout(()=>{if(game===gPong)showOverlay(iWin?'🏆 Du gewinnst!':'✨ '+nameOf(opp)+' gewinnt!',
      this.st.sh+' : '+this.st.sj,null,{stand:duellIds().slice(0,2).map((j,i)=>({j,p:i?this.st.sj:this.st.sh}))});},900);   // der letzte Punkt darf kurz stehen
  },
  rekordEnde(){
    const n=this.st.n,alt=this.st.rb,neu=n>alt,k=this.paarKey(),z=x=>x+(x===1?' Schlag':' Schläge');
    duellEnde(null);                                   // kein Sieger, kein Verlierer
    if(soloMode)kampagneRekord('schlaege',n);else this.heute[k]=Math.max(n,alt);
    setTimeout(()=>{if(game!==gPong||!this.over)return;
      if(neu)showOverlay('⭐ '+(alt?'Neuer Rekord: ':'Euer erster Rekord: ')+z(n)+'!',alt?'Vorher waren es '+alt+'.':'Schafft ihr beim nächsten Mal mehr?','🔁 Noch mal',{art:'bestmarke'});
      else showOverlay('💫 '+z(n)+' zusammen!','Euer Rekord: '+z(alt)+'.','🔁 Noch mal',{art:'ende'});},900);
  },
  // Darstellung: Funken, Ton und Texte entstehen auf jedem Gerät aus der Ballbahn (Richtungswechsel, neuer Stand),
  // damit Chef, Gast und Zuschauer dasselbe sehen. Leuchten sind zwei blasse Lagen statt shadowBlur (iPad 8).
  fx:pongFx(),botM:{},
  // Seite eines Tons: links klingt links, aber nie nur auf einem Ohr
  pan(x){return (x/this.W*2-1)*0.55;},
  ereignisse(s,dt){
    const f=this.fx,W=this.W,H=this.H,R=this.R,dx=istChef()?s.vx:(this.net?(this.alt?this.net.vx:this.hb.vx):0),jetzt=performance.now();
    const rek=this.rek(),key=rek?'L'+s.le:s.sh+':'+s.sj;
    if(rek)this.rekordFx(s,f,key,jetzt);
    else if(f.score&&key!==f.score){                         // Punkt!
      const w=s.sh>+f.score.split(':')[0]?0:1,c=duellFarbe(w),z=w?1:-1,x=w?4:W-4,y=Math.max(16,Math.min(H-16,this.dispB?this.dispB.y:(f.by||s.by))),e=this.over;
      Saft.splitter(x,y,[c,'#ffffff','#ffd166'],e?34:18,{winkel:w?0:Math.PI,streu:2.2,tempo:e?9:6.5,g:0.1,leben:e?60:38,gross:e?7:5});
      Saft.ring(x,y,c,e?190:95,e?46:26,e?9:6);Saft.ring(x,y,'#ffffff',e?120:52,e?30:16,4);if(e)Saft.ring(x,y,'#ffd166',300,64,6);
      Saft.stoss(z*(e?-13:-8),0);Saft.schuettel(e?6:2.5);
      const pan=this.pan(x),mein=!this.spielt()||this.amL()===(w===0);   // der Punkt des anderen klingt tiefer und leiser, nie wie ein Tadel
      if(e)Klang.fein('schlusspunkt',{pan:pan*0.5,streu:0,sonst:()=>Klang.punkt()});
      else Klang.fein('tor',{vol:mein?0.9:0.65,hoehe:mein?1:0.84,streu:0,pan,sonst:()=>Klang.punkt()});
      if(!e&&Math.max(s.sh,s.sj)===PONG_GOAL-1)Klang.fein('matchball',{vol:0.7,start:0.5,streu:0});
      f.wer=w;f.pop=1;f.neu=jetzt;f.tor={x,y,c,a:1};
    }
    f.score=key;f.by=s.by;
    if(s.serve>0){
      f.bw=0;f.letzter=-1;f.vx=0;f.spur.length=0;
      if(!this.alt&&this.anfang()){const z=Math.max(1,Math.min(3,Math.ceil(s.serve/50)));   // 3, 2, 1 hörbar
        if(z!==f.zahl){f.zahl=z;f.zahlT=jetzt;Klang.countdown(false);}}
    }else{
      if(f.zahl>0){f.zahl=0;Klang.countdown(true);}
      else if(f.sv>0&&!this.over)Klang.fein('aufschlag',{vol:0.6,pan:this.pan(dx<0?120:340)});
      const PHe=this.ph(),sp=this.spielt(),li=sp&&this.amL()?this.myY:s.hy,re=sp&&!this.amL()?this.myY:s.jy;   // wie gezeichnet
      if(f.vx&&dx&&Math.sign(dx)!==Math.sign(f.vx)){
        const w=dx>0?0:1,y=w?re:li;
        if((w?s.bx>W-70:s.bx<70)&&s.by>y-14&&s.by<y+PHe+14){if(f.tt<=0)this.schlag(s,w,y,PHe,jetzt);}
        else if(f.t<=0)this.abprall(s.bx,s.by,'#c9c0ff');   // Pfeiler oder Bande
      }
      f.vx=dx;
      if((s.by<=R+1.5||s.by>=H-R-1.5)&&f.t<=0){this.abprall(s.bx,s.by<H/2?0:H,'#dfe8ff');
        f.rand.push({x:s.bx,y:s.by<H/2?0:H,a:1});if(f.rand.length>4)f.rand.shift();}
    }
    f.sv=s.serve;
    f.t=Math.max(0,f.t-dt);f.tt=Math.max(0,f.tt-dt);f.pop*=Math.pow(0.955,dt);
    f.stoss[0]*=Math.pow(0.84,dt);f.stoss[1]*=Math.pow(0.84,dt);
    f.hitze+=(Math.min(1,f.bw/14)-f.hitze)*Math.min(1,0.06*dt);f.puls*=Math.pow(0.9,dt);
    f.ph+=(this.ph()-f.ph)*Math.min(1,0.14*dt);          // der Schläger schrumpft sichtbar statt zu springen
    if(f.tor&&(f.tor.a-=0.028*dt)<=0)f.tor=null;
    f.rand=f.rand.filter(r=>(r.a-=0.06*dt)>0);
  },
  schlaege(){const s=this.st;return istChef()||s.serve>0||!this.net?s.n:Math.max(s.n,this.hb.n|0);},   // der Gast zählt mit, sobald er den Schlag sieht
  // Rekord zu zweit: Herz weg (weich, niemand wird getadelt), neue Stufe, Rekord überholt
  rekordFx(s,f,key,jetzt){
    const W=this.W,H=this.H,n=this.schlaege();
    if(f.score&&key!==f.score&&f.score[0]==='L'&&s.le<+f.score.slice(1)){
      const x=f.vx>0?W-4:4,y=Math.max(16,Math.min(H-16,f.by||s.by)),e=this.over;
      Saft.splitter(x,y,['#8fa6e8','#dfe8ff'],14,{winkel:x>9?Math.PI:0,streu:2,tempo:4.5,g:0.12,leben:34,gross:5});Saft.ring(x,y,'#9db2f2',e?160:80,e?40:24,5);Saft.stoss(x>9?5:-5,0);
      Klang.fein(e?'schlusspunkt':'tor',{vol:e?0.8:0.6,hoehe:e?1:0.84,streu:0,pan:this.pan(x)*0.6,sonst:()=>Klang.wand()});
      f.neu=jetzt;f.tor={x,y,c:'#9db2f2',a:0.8};f.stufe=null;}
    const st=Math.floor(n/10);
    if(f.stufe==null||st<f.stufe)f.stufe=st;
    else if(st>f.stufe){f.stufe=st;f.stufeT=jetzt;Klang.fein('serie',{vol:0.6,hoehe:Math.pow(2,Math.min(6,st-1)*2/12),streu:0,start:0.09});Saft.ring(W/2,H/2,'#ffd166',110,32,4);}
    if(s.rb&&n>s.rb&&!f.rekord&&!this.over){f.rekord=true;f.rekordT=jetzt;Klang.fein('matchball',{vol:0.75,start:0.15,streu:0});
      for(const x of [W*0.3,W*0.7])Saft.splitter(x,H/2,['#ffd166','#fff3c4','#ffffff'],16,{winkel:-Math.PI/2,streu:2.4,tempo:6,g:0.12,leben:52,gross:5});Saft.ring(W/2,H/2,'#ffd166',150,44,6);}
  },
  // Treffer am Schläger w (Oberkante y): je länger der Ballwechsel, desto höher, heller und kräftiger. Am Rand klingt und sprüht er anders.
  schlag(s,w,y,PH,jetzt){
    const f=this.fx,q=(s.by-(y+PH/2))/(PH/2+6),kante=Math.abs(q)>0.62,k=Math.min(1,f.bw/12),c=duellFarbe(w),z=w?-1:1,x=w?432:28;
    const mein=!this.spielt()||this.amL()===(w===0),o={vol:(mein?0.78:0.55)+0.2*k,pan:this.pan(x),streu:0.008,ab:90,sonst:()=>Klang.treffer(520+f.bw*14)};
    if(kante)Klang.fein('kante',Object.assign(o,{hoehe:Math.sqrt(pongTon(f.bw))}));else Klang.fein('schlag',Object.assign(o,{hoehe:pongTon(f.bw)}));
    const win=(w?Math.PI:0)+(w?-1:1)*q*0.84;             // Funken fliegen dem Ball nach
    Saft.splitter(x,s.by,k>0.6?[c,'#ffd166','#ffffff']:[c,'#ffffff'],Math.round((kante?11:6)+8*k),{winkel:win,streu:kante?0.7:1.5,tempo:(kante?6.5:4)+3*k,g:0.03,leben:kante?24:18,gross:3.2+1.6*k});
    Saft.ring(x,s.by,kante?'#ffffff':c,(kante?20:28)+22*k,14+6*k,2.5+2*k);
    Saft.stoss(-z*(1.5+3.5*k),kante?q*1.5:0);Saft.anstoss('pongball',0.34);
    f.stoss[w]=1;f.biege[w]=Math.max(6,Math.min(PH-6,s.by-y));f.letzter=w;f.bw++;f.tt=12;f.bwT=jetzt;f.puls=1;
    if(f.bw%10===0&&!this.rek()){Klang.fein('serie',{vol:0.6,hoehe:Math.pow(2,Math.min(2,f.bw/10-1)*2/12),streu:0,start:0.09});Saft.ring(this.W/2,26,'#ffd166',90,30,4);}
  },
  abprall(x,y,farbe){
    Saft.funken(x,y,farbe,5,2,16);this.fx.t=8;
    Klang.fein('wand',{vol:0.7,hoehe:1+0.15*this.fx.hitze,pan:this.pan(x),sonst:()=>Klang.wand()});
  },
  eck(ctx,x,y,b,h,r){ctx.beginPath();if(ctx.roundRect)ctx.roundRect(x,y,b,h,r);else ctx.rect(x,y,b,h);},
  // Alles, was während der Partie stillsteht: Boden, Licht von links oben, Gitter, Seitenfarben, Mittellinie, Pfeiler, Banden.
  // Gezeichnet wird PONG_UEBER Punkte über das Feld hinaus: Beim Stoß wandert das Bild, am Rand darf nichts aufblitzen.
  halle(ctx){
    const W=this.W,H=this.H,Lv=this.L(),A=duellFarbe(0),B=duellFarbe(1),U=PONG_UEBER;
    let g=ctx.createLinearGradient(0,0,W*0.55,H);g.addColorStop(0,'#172449');g.addColorStop(0.45,'#101937');g.addColorStop(1,'#0c0f26');
    ctx.fillStyle=g;ctx.fillRect(-U,-U,W+2*U,H+2*U);
    ctx.strokeStyle='rgba(150,170,245,.07)';ctx.lineWidth=1;ctx.beginPath();
    for(let x=W/2%23-23;x<=W+U;x+=23){ctx.moveTo(x,-U);ctx.lineTo(x,H+U);}
    for(let y=H/2%23-23;y<=H+U;y+=23){ctx.moveTo(-U,y);ctx.lineTo(W+U,y);}
    ctx.stroke();
    // Lampe links oben und ihr Widerschein: zwei schräge Lichtbahnen auf dem polierten Boden
    g=ctx.createRadialGradient(110,-30,10,110,-30,330);g.addColorStop(0,'rgba(190,210,255,.17)');g.addColorStop(1,'rgba(190,210,255,0)');
    ctx.fillStyle=g;ctx.fillRect(-U,-U,W+2*U,H+2*U);
    for(const [x,b,a] of [[96,46,.045],[176,18,.04],[330,60,.022]]){ctx.fillStyle='rgba(210,225,255,'+a+')';ctx.beginPath();
      ctx.moveTo(x,-U);ctx.lineTo(x+b,-U);ctx.lineTo(x+b-120,H+U);ctx.lineTo(x-120,H+U);ctx.fill();}
    [[0,A],[W,B]].forEach(([x,c])=>{                      // jede Seite trägt die Farbe ihres Spielers, die Torlinie leuchtet
      const z=x?-1:1;ctx.globalAlpha=0.2;g=ctx.createLinearGradient(x-z*U,0,x+z*140,0);g.addColorStop(0,c);g.addColorStop(1,'rgba(12,16,40,0)');
      ctx.fillStyle=g;ctx.fillRect(x?W-140:-U,-U,140+U,H+2*U);
      ctx.globalAlpha=0.5;ctx.fillStyle=c;ctx.fillRect(x?W-1.5:-1.5,-U,3,H+2*U);});
    ctx.globalAlpha=1;
    ctx.fillStyle='rgba(225,235,255,.20)';ctx.fillRect(-U,-U,W+2*U,U+1.2);ctx.fillStyle='rgba(225,235,255,.10)';ctx.fillRect(-U,H-1.2,W+2*U,U+1.2);
    ctx.lineWidth=2;ctx.strokeStyle='rgba(180,195,235,.16)';ctx.beginPath();ctx.arc(W/2,H/2,28,0,7);ctx.stroke();
    ctx.setLineDash([8,10]);ctx.beginPath();ctx.moveTo(W/2,5);ctx.lineTo(W/2,H);
    ctx.strokeStyle='rgba(125,141,176,.14)';ctx.lineWidth=8;ctx.stroke();ctx.strokeStyle='rgba(185,200,238,.5)';ctx.lineWidth=2;ctx.stroke();ctx.setLineDash([]);
    (Lv.b||[]).forEach(([x,y,b,h])=>{                     // Pfeiler: Schatten nach rechts unten, Körper mit Lichtkante
      ctx.fillStyle='rgba(3,5,16,.42)';this.eck(ctx,x+6,y+8,b,h,5);ctx.fill();
      for(const [r,a] of [[7,.10],[3,.16]]){ctx.fillStyle='rgba(154,140,255,'+a+')';this.eck(ctx,x-r,y-r,b+2*r,h+2*r,5+r);ctx.fill();}
      g=ctx.createLinearGradient(x,y,x+b,y+h*0.5);g.addColorStop(0,'#c9c0ff');g.addColorStop(0.35,'#9a8cff');g.addColorStop(1,'#5b4dc4');
      ctx.fillStyle=g;this.eck(ctx,x,y,b,h,5);ctx.fill();ctx.fillStyle='rgba(255,255,255,.55)';this.eck(ctx,x+2.5,y+4,2.5,h-8,1.2);ctx.fill();});
    if(Lv.t){const o=H/2-Lv.t/2,u=H/2+Lv.t/2;ctx.lineCap='round';
      for(const [b,f,v] of [[16,'rgba(154,140,255,.12)',0],[10,'rgba(154,140,255,.2)',0],[6,'#8374ec',0],[1.8,'rgba(255,255,255,.6)',-1.2]]){ctx.lineWidth=b;ctx.strokeStyle=f;
        ctx.beginPath();for(const x of [3,W-3]){ctx.moveTo(x+v,3);ctx.lineTo(x+v,o);ctx.moveTo(x+v,u);ctx.lineTo(x+v,H-3);}ctx.stroke();}
      ctx.lineCap='butt';}
  },
  bild:null,
  hintergrund(ctx,cv){                                   // Halle einmal vorzeichnen, je Bild nur kopieren
    const k=cv.width+'|'+cv.height+'|'+this.lv+'|'+duellFarbe(0)+duellFarbe(1),U=PONG_UEBER;let b=this.bild;
    if(!b||b.k!==k){const c=document.createElement('canvas');
      if(typeof c.getContext!=='function'){this.halle(ctx);return;}   // Node-Attrappe
      const sx=cv.width/this.W,sy=cv.height/this.H,ux=Math.ceil(U*sx),uy=Math.ceil(U*sy);
      c.width=cv.width+2*ux;c.height=cv.height+2*uy;const x=c.getContext('2d');x.setTransform(sx,0,0,sy,ux,uy);
      this.halle(x);b=this.bild={k,c,ux,uy};}
    // Auf ganze Bildpunkte gesetzt und ohne Skalieren kopiert: sonst filtert der Browser das ganze Bild neu (vierfache Kosten)
    const m=ctx.getTransform();if(typeof m.e!=='number')return;   // Node-Attrappe
    ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(b.c,Math.round(m.e)-b.ux,Math.round(m.f)-b.uy);ctx.setTransform(m);
  },
  // Staub im Lampenlicht: treibt ruhig, wird mit dem Ballwechsel schneller. Lebt, ohne vom Ball abzulenken.
  staub:Array.from({length:16},(_,i)=>({x:(i*173)%460,y:(i*97)%300,r:0.7+(i%4)*0.4,v:0.08+(i%5)*0.035})),
  leben(ctx,dt){
    const f=this.fx,W=this.W,H=this.H;ctx.fillStyle='#cfdcff';
    for(const p of this.staub){if(!SAFT_RUHIG){p.x+=p.v*(1+5*f.hitze)*dt;p.y-=p.v*0.6*dt;if(p.x>W+4)p.x=-4;if(p.y<-4)p.y=H+4;}
      ctx.globalAlpha=0.10+0.12*(1-p.y/H);ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,7);ctx.fill();}
    if(f.hitze>0.02){                                    // langer Ballwechsel: die Mitte beginnt zu glühen und pocht bei jedem Schlag
      ctx.fillStyle='#ffb84d';for(const [b,a] of [[22,0.07],[10,0.12],[3,0.5]]){ctx.globalAlpha=a*f.hitze*(0.6+0.4*f.puls);ctx.fillRect(W/2-b/2,0,b,H);}}
    for(const r of f.rand){ctx.fillStyle='#eaf1ff';const o=r.y?-1:1;     // Bande leuchtet dort, wo der Ball sie traf
      for(const [b,h,a] of [[46,3,0.5],[22,6,0.35]]){ctx.globalAlpha=a*r.a;ctx.fillRect(r.x-b/2,o>0?0:H-h,b,h);}}
    const t=f.tor;if(t){const z=t.x<W/2?1:-1,weg=Ease.raus(1-t.a);        // Punkt: Licht läuft vom Tor in das Feld
      ctx.fillStyle=t.c;ctx.globalAlpha=0.9*t.a;ctx.fillRect(z>0?-2:W-4,-16,6,H+32);
      // schmales Band statt ganzer Fläche: großflächiges Mischen ist das Teuerste an einem Bild
      const b=105,x=(z>0?0:W)+z*(SAFT_RUHIG?b:b+W*0.8*weg),g=ctx.createLinearGradient(x,0,x-z*b,0);
      g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(0.25,t.c);g.addColorStop(1,'rgba(255,255,255,0)');
      ctx.globalAlpha=0.42*t.a;ctx.fillStyle=g;ctx.fillRect(Math.min(x,x-z*b),-16,b,H+32);}
    ctx.globalAlpha=1;
  },
  schrift(ctx,text,x,y,px,farbe,aus){ctx.font='900 '+px+'px system-ui';ctx.textAlign=aus||'center';ctx.lineJoin='round';
    ctx.lineWidth=5;ctx.strokeStyle='rgba(11,16,28,.85)';ctx.strokeText(text,x,y);ctx.fillStyle=farbe;ctx.fillText(text,x,y);ctx.textAlign='left';},
  // Schläger: federnder Stab mit Licht von links oben. Ein Treffer (st 1 → 0) biegt ihn an der Trefferstelle und schiebt ihn zurück,
  // nah steigt, wenn der Ball kommt.
  schlaeger(ctx,w,y,PH,farbe,st,nah){
    const innen=w?-1:1,B=this.PW,ruhig=SAFT_RUHIG?0:1,x=(w?437:23)-innen*3.5*st*ruhig,o=y+B/2,u=y+PH-B/2,m=y+Math.max(B,Math.min(PH-B,this.fx.biege[w])),bg=-innen*9*st*ruhig;
    const stab=(vx,vy,b,f,a)=>{ctx.globalAlpha=a;ctx.strokeStyle=f;ctx.lineWidth=b;ctx.beginPath();ctx.moveTo(x+vx,o+vy);ctx.quadraticCurveTo(x+vx+bg,m+vy,x+vx,u+vy);ctx.stroke();};
    ctx.lineCap='round';
    stab(5,8,B,'#02040e',0.4);
    stab(0,0,B+14,farbe,0.10+0.10*nah+0.22*st);stab(0,0,B+6,farbe,0.18+0.14*nah+0.22*st);
    stab(0,0,B,farbe,1);
    stab(2.6,0,B-6,'#060a1c',0.26);                       // Schattenseite
    stab(-2.4,-0.5,2.2,'#ffffff',0.6);                    // Lichtkante
    if(st>0.05)stab(0,0,B-2,'#ffffff',0.75*st);
    ctx.lineCap='butt';ctx.globalAlpha=1;
  },
  // Schweif als Band: am Ball breit und hell, am Ende spitz. Ab etwa acht Schlägen mischt sich Gold hinein.
  schweif(ctx,sp,c,heiss){
    const n=sp.length/2;if(n<2)return;
    const x1=sp[2*n-2],y1=sp[2*n-1];
    for(const [breit,a,f] of [[1.25,0.28,c],[0.75,0.5,heiss>0.5?'#ffd166':c],[0.32,0.75*heiss,'#ffffff']]){
      if(a<0.03)continue;ctx.globalAlpha=a;ctx.fillStyle=f;ctx.beginPath();const zur=[];
      for(let i=0;i<n;i++){
        const j=Math.min(n-1,i+1),h=Math.max(0,i-1),dx=sp[2*j]-sp[2*h],dy=sp[2*j+1]-sp[2*h+1],l=Math.hypot(dx,dy)||1,b=this.R*breit*Math.pow(i/(n-1),0.8);
        const x=sp[2*i],y=sp[2*i+1];ctx.lineTo(x-dy/l*b,y+dx/l*b);zur.push(x+dy/l*b,y-dx/l*b);}
      for(let i=n-1;i>=0;i--)ctx.lineTo(zur[2*i],zur[2*i+1]);
      ctx.fill();ctx.beginPath();ctx.arc(x1,y1,this.R*breit,0,7);ctx.fill();}
    ctx.globalAlpha=1;
  },
  ball(ctx,x,y,vx,vy,c,gross,warte){
    const R=this.R*gross;if(R<0.5)return;
    const f=this.fx,puls=warte?0.75+0.25*Math.sin(performance.now()/160):1;
    ctx.globalAlpha=0.35*Math.min(1,gross);ctx.fillStyle='#02040e';ctx.beginPath();ctx.ellipse(x+5,y+8,R*1.02,R*0.86,0,0,7);ctx.fill();
    ctx.fillStyle=f.hitze>0.55?'#ffd166':c;ctx.globalAlpha=(0.16+0.12*f.hitze)*puls;ctx.beginPath();ctx.arc(x,y,R+8+4*f.hitze,0,7);ctx.fill();
    ctx.globalAlpha=0.34*puls;ctx.beginPath();ctx.arc(x,y,R+3,0,7);ctx.fill();ctx.globalAlpha=1;
    // Strecken in Flugrichtung, Stauchen beim Treffer. Das Licht bleibt links oben, auch wenn der Ball sich dreht.
    const w=Math.atan2(vy,vx),st=SAFT_RUHIG||warte?0:Math.min(0.2,Math.hypot(vx,vy)/60)-Saft.feder('pongball',240);
    ctx.save();ctx.translate(x,y);ctx.rotate(w);ctx.scale(1+st,1-st*0.8);ctx.rotate(-w);
    const k=this.kugelBild();if(k)ctx.drawImage(k,-R*64/60,-R*64/60,R*128/60,R*128/60);else this.kugel(ctx,R);ctx.restore();
  },
  // Die Kugel einmal vorzeichnen (128 px, Radius 60), je Bild nur kopieren. Ihr Verlauf, in jedem Bild neu angelegt, war auf dem iPad 8 die ganze
  // Bremse: zu zweit 37 Bilder/s, ohne Ball 60 (gemessen 31.12.: _arbeit/ipad_2026-12-31/berichte/2026-12-31_2306.jsonl)
  kugel(ctx,R){const g=ctx.createRadialGradient(-R*0.35,-R*0.4,R*0.1,0,0,R);g.addColorStop(0,'#ffffff');g.addColorStop(0.55,'#f3f6ff');g.addColorStop(1,'#aebbe0');
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,R,0,7);ctx.fill();},
  _kugel:null,
  kugelBild(){if(this._kugel)return this._kugel;const c=document.createElement('canvas');if(typeof c.getContext!=='function')return null;   // Node-Attrappe
    c.width=c.height=128;const x=c.getContext('2d');x.translate(64,64);this.kugel(x,60);return this._kugel=c;},
  draw(dt){
    dt=dt||1;
    const cv=$('pong-cv'),s=this.st,W=this.W,H=this.H,ctx=buehneScharf(cv,W,H),f=this.fx,jetzt=performance.now();
    this.ereignisse(s,dt);
    ctx.fillStyle='#0c1026';ctx.fillRect(0,0,W,H);
    ctx.save();Saft.ruckAnwenden(ctx);
    this.hintergrund(ctx,cv);this.leben(ctx,dt);
    const FA=duellFarbe(0),FB=duellFarbe(1),L=this.amL(),PH=f.ph,zu=!this.spielt();
    // Stand groß im Feld: auch aus dem Augenwinkel zu lesen
    ctx.textAlign='center';ctx.textBaseline='middle';
    const pt=Math.min(1,(jetzt-f.neu)/420),pk=SAFT_RUHIG?1:0.55+0.45*Ease.feder(pt);
    if(this.rek()&&this.schlaege()){const n=this.schlaege(),k=SAFT_RUHIG?1:1+0.16*f.puls,g=s.rb&&n>s.rb;ctx.globalAlpha=this.over?0.9:0.22+0.3*f.puls;ctx.fillStyle=g||f.hitze>0.6?'#ffd166':'#cfdcff';
      ctx.font='900 112px system-ui';ctx.save();ctx.translate(W/2,H/2+5);ctx.scale(k,k);ctx.fillText(n,0,0);ctx.restore();}
    else if(!this.rek())[[s.sh,FA,W/2-62,0],[s.sj,FB,W/2+62,1]].forEach(([n,c,x,w])=>{const p=f.wer===w?(this.over?Math.max(0.8,f.pop):f.pop):0;
      ctx.globalAlpha=0.2+0.7*p;ctx.fillStyle=c;ctx.font='900 96px system-ui';
      ctx.save();ctx.translate(x,H/2+5);if(f.wer===w){const k=pk*(1+0.35*p);ctx.scale(k,k);}ctx.fillText(n,0,0);ctx.restore();});
    ctx.globalAlpha=1;ctx.textBaseline='alphabetic';ctx.textAlign='left';
    // Schläger: eigener sofort am Finger, der andere weich zwischen den Paketen
    const ziel=L||zu?s.jy:s.hy;this.gy+=(ziel-this.gy)*Math.min(1,0.55*dt);
    const yA=zu?s.hy:(L?this.myY:this.gy),yB=zu?this.gy:(L?this.gy:this.myY);
    const dx=istChef()?s.vx:(this.net?this.net.vx:0),dy=istChef()?s.vy:(this.net?(this.alt?this.net.vy:this.hb.vy):0),flug=s.serve<=0&&!this.over;
    const nah=w=>flug&&(w?dx>0:dx<0)?Math.max(0,1-Math.abs(s.bx-(w?432:28))/130):0;
    const c=f.letzter<0?'#bcd4ff':f.letzter?FB:FA,sp=f.spur;
    if(flug){if(sp.length&&Math.hypot(s.bx-sp[sp.length-2],s.by-sp[sp.length-1])>60)sp.length=0;   // Netzkorrektur: kein Strich quer durch das Feld
      sp.push(s.bx,s.by);const n=2*(8+Math.min(10,f.bw));while(sp.length>n)sp.splice(0,2);}
    else if(this.over&&sp.length)sp.splice(0,2);
    this.schweif(ctx,sp,c,f.hitze);
    this.schlaeger(ctx,0,yA,PH,FA,f.stoss[0],nah(0));this.schlaeger(ctx,1,yB,PH,FB,f.stoss[1],nah(1));
    if(flug)this.ball(ctx,s.bx,s.by,dx,dy,c,1,false);
    else if(!this.over){
      // Neuer Ball: er taucht auf, statt zu springen, und holt vor dem Aufschlag kurz aus
      const alter=(jetzt-f.neu)/360,gross=SAFT_RUHIG?1:Ease.feder(Math.min(1,alter)),z=dx<0?-1:1,v=s.serve,aus=SAFT_RUHIG||v>22?0:-z*9*(v>6?Ease.beide((22-v)/16):v/6);
      this.ball(ctx,s.bx+aus,s.by,1,0,c,gross,true);
      if(dx){ctx.fillStyle=z<0?FA:FB;                     // Pfeile: zu wem fliegt der Aufschlag?
        for(let i=0;i<3;i++){const x=s.bx+z*(24+i*13);ctx.globalAlpha=0.25+0.75*Math.max(0,Math.sin(jetzt/130-i*0.9));
          ctx.beginPath();ctx.moveTo(x,s.by-8);ctx.lineTo(x+z*9,s.by);ctx.lineTo(x,s.by+8);ctx.fill();}
        ctx.globalAlpha=1;}
    }
    Saft.zeichne(ctx,dt,W,H);
    this.texte(ctx,s,yA,yB,PH,jetzt);
    ctx.restore();
  },
  texte(ctx,s,yA,yB,PH,jetzt){
    const f=this.fx,W=this.W,FA=duellFarbe(0),FB=duellFarbe(1),ids=duellIds(),L=this.amL(),da=this.spielt();
    if(this.over)return;
    const auf=(t,d,von)=>SAFT_RUHIG?1:von+(1-von)*Ease.feder(Math.min(1,(jetzt-t)/d));   // Schrift federt auf ihre Größe
    if(this.rek()){this.rekordTexte(ctx,s,yA,yB,PH,jetzt,auf);return;}
    if(s.serve>0){
      if(s.sh+s.sj===0){
        if(this.alt)this.schrift(ctx,'Gleich geht es los!',W/2,50,22,'#eef2fa');
        else this.schrift(ctx,String(Math.max(1,Math.min(3,Math.ceil(s.serve/50)))),W/2,82,Math.round(64*auf(f.zahlT,300,1.5)),'#ffd166');
        if(da)this.schrift(ctx,typeof HAELFTE!=='undefined'&&HAELFTE?myName:'Du',L?38:W-38,(L?yA:yB)+PH/2+8,24,L?FA:FB,L?'left':'right');   // welcher Schläger ist meiner?
      }else{
        const w=f.wer;
        if(w>=0)this.schrift(ctx,da&&ids[w]===myJid?'Dein Punkt!':'Punkt für '+pongText(nameOf(ids[w])),W/2,50,Math.round(24*auf(f.neu,320,0.5)),w?FB:FA);
        const g=PONG_GOAL-1;if(jetzt<f.neu+350)return;
        if(s.sh===g||s.sj===g)this.schrift(ctx,s.sh===s.sj?'Der nächste Punkt entscheidet!':'Matchball!',W/2,82,Math.round(22*auf(f.neu+400,360,0.4)),'#ffd166');
      }
    }else if(f.bw>=8)this.schrift(ctx,'Ballwechsel '+f.bw,W/2,30,Math.round((19+4*f.hitze)*auf(f.bwT,260,f.bw%10?1.18:1.6)),'#ffd166');
  },
  rekordTexte(ctx,s,yA,yB,PH,jetzt,auf){
    const f=this.fx,W=this.W,H=this.H,L=this.amL();
    if(s.serve>0){
      if(this.anfang()){
        this.schrift(ctx,String(Math.max(1,Math.min(3,Math.ceil(s.serve/50)))),W/2,82,Math.round(64*auf(f.zahlT,300,1.5)),'#ffd166');
        if(this.spielt())this.schrift(ctx,typeof HAELFTE!=='undefined'&&HAELFTE?myName:'Du',L?38:W-38,(L?yA:yB)+PH/2+8,24,L?duellFarbe(0):duellFarbe(1),L?'left':'right');
      }else this.schrift(ctx,s.le===1?'Das letzte Herz!':'Noch '+s.le+' Herzen',W/2,50,Math.round(24*auf(f.neu,320,0.5)),s.le===1?'#ffd166':'#dfe8ff');
    }else if(f.rekordT&&jetzt-f.rekordT<1500)this.schrift(ctx,'Neuer Rekord!',W/2,44,Math.round(26*auf(f.rekordT,320,0.4)),'#ffd166');
    else if(f.stufeT&&jetzt-f.stufeT<1100)this.schrift(ctx,'Schneller!',W/2,44,Math.round(24*auf(f.stufeT,300,0.5)),'#ffd166');
  },
  onLeave(jid){if(jid!=null&&!this.ids.includes(jid))return;   // nur ein Zuschauer ging: die Partie läuft weiter
    showOverlay('✨ Spiel beendet',this.rek()?'Dein Mitspieler hat den Raum verlassen.':'Dein Gegner hat den Raum verlassen.');},
  destroy(){if(this.raf)cancelAnimationFrame(this.raf);this.raf=0;}
};
addEventListener('keydown',e=>{if(gameId==='pong'&&gPong.spielt()){gPong.keys[String(e.key).toLowerCase()]=true;
  if(['ArrowUp','ArrowDown'].includes(e.key))e.preventDefault();}});
addEventListener('keyup',e=>{if(gameId==='pong')gPong.keys[String(e.key).toLowerCase()]=false;});
addEventListener('blur',()=>{gPong.keys={};});           // Fenster gewechselt: keine Taste bleibt hängen
(function(){
  const cv=$('pong-cv');
  const mv=e=>{if(gameId!=='pong'||!gPong.spielt())return;
    const r=cv.getBoundingClientRect();
    const y=(e.clientY-r.top)*(gPong.H/r.height);
    gPong.myY=Math.max(0,Math.min(gPong.H-gPong.ph(),y-gPong.ph()/2));
    e.preventDefault();};
  // Der zuletzt aufgesetzte Finger führt. Ein Handballen oder zweiter Finger, der liegen bleibt, reißt den Schläger nicht mehr hin und her.
  cv.addEventListener('pointerdown',e=>{gPong.finger=e.pointerId;mv(e);});
  cv.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'||e.pointerId===gPong.finger)mv(e);});
})();

registerGame('pong',gPong);
