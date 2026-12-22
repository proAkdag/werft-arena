/* ════════════════ SPIEL 4 · PONG (nur 2 · Realtime) ═════════ */
const PONG_GOAL=5;
/* v16.65 FELDER (Liste S11, Codex P2): Im Raum wählt der Host das Feld über die Levelwahl (Muster Panzer-/Schlangen-
   Arenen), im Solo sind es kleine Level mit Sternen. Jedes Feld ist spiegelgleich (links = rechts): Das Duell bleibt fair.
   b: Blöcke [x,y,breite,höhe], der Ball prallt ab · t: offene Torbreite in px, der Rest der Torlinie ist Bande.
   Die Bot-Liga zählt nur „Klassisch“ (solo.js soloWatch), wie bei Panzer nur die Arenen. Messung: _tests/pong_sim.js. */
const PONG_LEVEL=[
  {id:'P1',name:'Klassisch',kapitel:'Felder'},
  {id:'P2',name:'Zwei Pfeiler',kapitel:'Felder',b:[[222,55,16,60],[222,185,16,60]]},
  {id:'P3',name:'Enge Tore',kapitel:'Felder',t:150},
];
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
    if(b.vx<0&&b.bx-R<28&&b.bx>18&&b.by>hy-6&&b.by<hy+PH+6)pongSchlag(b,hy,PH,1);
    else if(b.vx>0&&b.bx+R>432&&b.bx<442&&b.by>jy-6&&b.by<jy+PH+6)pongSchlag(b,jy,PH,-1);
    if(b.bx<-10)return 'j';
    if(b.bx>W+10)return 'h';
  }
  return '';
}
/* Bots (Nacht 22.12.): Jeder schätzt, wo der Ball ankommt, und irrt sich dabei. Vorher zogen alle nur träge hinterher, und
   selbst Omega verlor im Kind-Modell fast jede Partie. r: Bilder bis zur Reaktion · e: Fehler in px, wächst mit dem Balltempo ·
   v: px je Bild · z: zielt um diesen Anteil des Schlägers neben die Mitte. Messung: _tests/pong_balance.js */
const PONG_BOT={1:{r:22,e:27,v:4.2,z:.1},2:{r:20,e:20,v:4.6,z:.2},3:{r:9,e:18,v:9,z:.5},4:{r:13,e:15,v:7,z:.3},5:{r:10,e:12,v:9,z:.6}};
const pongText=(n)=>n&&n.length>14?n.slice(0,13)+'…':n;
const gPong={
  buehne:'feld',title:'🏓 Pong',
  level:PONG_LEVEL,levelFrei(){return true;},         // v16.65: alle Felder offen, der Host wählt
  lv:0,
  L(){return PONG_LEVEL[this.lv]||PONG_LEVEL[0];},
  W:460,H:300,PH:70,PW:10,R:7,
  st:null,myY:115,raf:0,lastPub:0,lastFrame:0,keys:{},over:false,
  net:null,dispB:null,hq:[],hb:{bx:0,by:0,vx:0,vy:0},wy:115,gy:115,alt:false,start:0,finger:null,                           // v14.1 F1/F2: Extrapolations-Basis · Anzeige-Ball · Host-Eingabe-Queue
  amL(){return myJid===duellIds()[0];},              // v16.9: links spielt der Chef des Duells (Zuschauer: weder links noch rechts)
  spielt(){return imDuell();},
  init(){
    this.lv=Math.max(0,Math.min(PONG_LEVEL.length-1,(typeof levelWahl==='function'?levelWahl():0)|0));
    this.st={bx:230,by:150,hy:115,jy:115,sh:0,sj:0,vx:0,vy:0,serve:60};
    this.myY=115;this.over=false;this.lastFrame=0;this.keys={};
    this.net=null;this.dispB=null;this.hq=[];this._ex=null;this._ey=null;
    this.ids=duellIds();this.wy=this.gy=115;this.alt=false;this.start=performance.now();this.finger=null;this.botM={};this.hb.vx=0;
    this.fx={spur:[],vx:0,vy:0,score:'',t:0,tt:0,wer:-1,letzter:-1,bw:0,stoss:[0,0],pop:0,zahl:0};Saft.reset();   // v16.2
    if(istChef()){this.serve(Math.random()<0.5?1:-1);this.st.serve=150;}   // erster Aufschlag: 3, 2, 1
    this.score();this.hinweis();
    if(this.raf)cancelAnimationFrame(this.raf);
    const loop=()=>{this.tick();this.raf=requestAnimationFrame(loop);};this.raf=requestAnimationFrame(loop);
  },
  // fein B8: Hinweis je Gerät (Muster panzer.hinweis); die Maus zieht nur mit gedrückter Taste
  hinweis(){const g=$('g-pong'),h=g&&g.querySelector&&g.querySelector('.hint');if(!h)return;
    const pc=typeof matchMedia==='function'&&matchMedia('(hover: hover) and (pointer: fine)').matches;
    h.textContent=(pc?'Maus oder Tasten ↑ ↓ bewegen deinen Schläger.'
      :'Dein Schläger folgt deinem Finger.')+' Der Rand schlägt steil.';},
  ph(){const p=this.st?(this.st.sh+this.st.sj):0;return Math.max(34,this.PH-5*p);},
  serve(dir){
    const s=this.st;s.bx=230;s.by=150;
    const sp=PONG_V0+PONG_VP*(s.sh+s.sj);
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
        if(pkt==='j'){s.sj++;this.score();if(s.sj>=PONG_GOAL)this.finish();else this.serve(1);}
        if(pkt==='h'){s.sh++;this.score();if(s.sh>=PONG_GOAL)this.finish();else this.serve(-1);}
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
      b.bx=n.bx;b.by=n.by;b.vx=n.vx;b.vy=n.vy;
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
      if(istChef())rtSendSchnell({t:'ps',s:{bx:s.bx,by:s.by,vx:s.vx,vy:s.vy,hy:s.hy,jy:s.jy,sh:s.sh,sj:s.sj,sv:s.serve>0?Math.max(1,Math.ceil(s.serve)):0,lv:this.lv,f:1,gn:spielGen()}});   // sv: die alte Fassung liest nur „größer null“
      else rtSendSchnell({t:'py',y:this.myY});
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
      s.jy=d.y;return;}
    if(d.t==='ps'&&!istChef()){
      if(this.fremd(d.s.gn))return;
      this.alt=!d.s.f;
      if(!this.spielt())s.jy=d.s.jy;                  // v16.9: Zuschauer sehen auch das rechte Paddel
      if(d.s.lv!=null&&d.s.lv!==this.lv)this.lv=d.s.lv|0;   // v16.65: Feld des Hosts gilt
      const sc=(s.sh!==d.s.sh||s.sj!==d.s.sj);
      s.bx=d.s.bx;s.by=d.s.by;s.hy=d.s.hy;s.sh=d.s.sh;s.sj=d.s.sj;
      s.serve=d.s.sv?(this.alt?30:d.s.sv):0;
      // v14.1 F1: Snapshot + Ball-v als Extrapolations-Basis merken.
      // Ein vx-Vorzeichenwechsel = Paddel-Treffer: EREIGNIS, hart übernehmen —
      // sonst zieht der Lerp den Ball sichtbar durchs Paddel (nur Wand-Bounces
      // simuliert der Gast selbst, die bleiben weich).
      // Nacht 22.12.: Das gilt nur noch bei einem Chef mit alter Fassung; sonst rechnet der Gast den Schlag selbst voraus.
      const flip=this.alt&&this.net&&(Math.sign(this.net.vx)!==Math.sign(d.s.vx||0)
        ||(this.L().b&&Math.sign(this.net.vy)!==Math.sign(d.s.vy||0)));   // v16.65: Abprall am Pfeiler auch hart übernehmen
      this.net={bx:d.s.bx,by:d.s.by,vx:d.s.vx||0,vy:d.s.vy||0,at:performance.now()};
      if(sc||d.s.sv||flip)this.dispB=null;             // Punkt/Aufschlag/Treffer: hart neu aufsetzen
      if(sc)this.score();
      if(s.sh>=PONG_GOAL||s.sj>=PONG_GOAL)this.finish();
      return;
    }
    // v13.4 (Codex 2.1): pw trägt den Endstand — er kommt sonst VOR dem letzten
    // periodischen ps an und der Joiner kürte mit altem Stand den falschen Sieger.
    if(d.t==='pw'){if(d.s&&this.fremd(d.s.gn))return;if(d.s){s.sh=d.s.sh;s.sj=d.s.sj;this.score();}this.finish();}
  },
  score(){
    duellFarbenSetzen($('g-pong'));
    $('pong-score').innerHTML='<span style="color:var(--a)">'+this.st.sh
      +'</span> : <span style="color:var(--b)">'+this.st.sj+'</span>';
  },
  finish(){
    if(this.over)return;this.over=true;
    if(istChef())rtSend({t:'pw',s:{sh:this.st.sh,sj:this.st.sj,gn:spielGen()}});   // v13.4: Endstand mitsenden
    const sj=this.st.sh>=PONG_GOAL?duellIds()[0]:duellIds()[1];duellEnde(sj);   // v16.9
    const iWin=sj===myJid;
    const opp=sj;
    const L=this.amL(),ich=L?this.st.sh:this.st.sj,du=L?this.st.sj:this.st.sh;
    if(this.spielt()&&typeof kampagneErgebnis==='function')kampagneErgebnis(pongSterne(ich,du));   // v16.65: Sterne (nur Solo gespeichert)
    setTimeout(()=>{if(game===gPong)showOverlay(iWin?'🏆 Du gewinnst!':'✨ '+nameOf(opp)+' gewinnt!',
      this.st.sh+' : '+this.st.sj);},900);   // der letzte Punkt darf kurz stehen
  },
  // Darstellung: Funken, Ton und Texte entstehen auf jedem Gerät aus der Ballbahn (Richtungswechsel, neuer Stand),
  // damit Chef, Gast und Zuschauer dasselbe sehen. Leuchten sind zwei blasse Lagen statt shadowBlur (iPad 8).
  fx:{spur:[],vx:0,vy:0,score:'',t:0,tt:0,wer:-1,letzter:-1,bw:0,stoss:[0,0],pop:0,zahl:0},botM:{},
  ereignisse(s,dt){
    const f=this.fx,W=this.W,dx=istChef()?s.vx:(this.net?(this.alt?this.net.vx:this.hb.vx):0);
    const key=s.sh+':'+s.sj;
    if(f.score&&key!==f.score){                         // Punkt!
      const w=s.sh>+f.score.split(':')[0]?0:1,c=duellFarbe(w);
      Saft.funken(w?14:W-14,Math.max(20,Math.min(this.H-20,this.dispB?this.dispB.y:s.by)),c,this.over?70:36,this.over?7:5,this.over?60:40);
      Saft.schuettel(this.over?11:7);Saft.blitz(c,0.18);Klang.punkt();
      f.wer=w;f.pop=1;
    }
    f.score=key;
    if(s.serve>0){
      f.bw=0;f.letzter=-1;f.vx=0;f.spur.length=0;
      if(!this.alt&&s.sh+s.sj===0){const z=Math.max(1,Math.min(3,Math.ceil(s.serve/50)));   // 3, 2, 1 hörbar
        if(z!==f.zahl){f.zahl=z;Klang.countdown(false);}}
    }else{
      if(f.zahl>0){f.zahl=0;Klang.countdown(true);}
      const PHe=this.ph(),sp=this.spielt(),li=sp&&this.amL()?this.myY:s.hy,re=sp&&!this.amL()?this.myY:s.jy;   // wie gezeichnet
      if(f.vx&&dx&&Math.sign(dx)!==Math.sign(f.vx)){
        const w=dx>0?0:1,y=w?re:li;
        if((w?s.bx>W-70:s.bx<70)&&s.by>y-14&&s.by<y+PHe+14){   // Schläger-Treffer: je länger der Ballwechsel, desto kräftiger
          if(f.tt<=0){const k=Math.min(1,f.bw/12);
            Saft.funken(s.bx,s.by,duellFarbe(w),14+Math.round(12*k),3.2+2*k);Saft.schuettel(2+3*k);Klang.treffer(520+f.bw*14);
            f.stoss[w]=1;f.letzter=w;f.bw++;f.tt=12;}
        }else if(f.t<=0){Saft.funken(s.bx,s.by,'#c9c0ff',6,2,18);Klang.wand();f.t=8;}   // Pfeiler oder Bande
      }
      f.vx=dx;
      if((s.by<=this.R+1.5||s.by>=this.H-this.R-1.5)&&f.t<=0){Saft.funken(s.bx,s.by,'#eef2fa',6,2,18);Klang.wand();f.t=8;}
    }
    f.t=Math.max(0,f.t-dt);f.tt=Math.max(0,f.tt-dt);f.pop*=Math.pow(0.93,dt);
    f.stoss[0]*=Math.pow(0.8,dt);f.stoss[1]*=Math.pow(0.8,dt);
  },
  eck(ctx,x,y,b,h,r){ctx.beginPath();if(ctx.roundRect)ctx.roundRect(x,y,b,h,r);else ctx.rect(x,y,b,h);},
  // Alles, was während der Partie stillsteht: Halle, Gitter, Seitenfarben, Mittellinie, Pfeiler, Banden
  halle(ctx){
    const W=this.W,H=this.H,Lv=this.L(),A=duellFarbe(0),B=duellFarbe(1);
    let g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#0c1430');g.addColorStop(1,'#170f2a');
    ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
    [[0,A],[W,B]].forEach(([x,c])=>{ctx.globalAlpha=0.16;g=ctx.createLinearGradient(x,0,x?W-150:150,0);   // jede Seite trägt die Farbe ihres Spielers
      g.addColorStop(0,c);g.addColorStop(1,'rgba(12,16,40,0)');ctx.fillStyle=g;ctx.fillRect(x?W-150:0,0,150,H);});
    ctx.globalAlpha=1;ctx.strokeStyle='rgba(130,150,235,.08)';ctx.lineWidth=1;ctx.beginPath();
    for(let x=W/2%23;x<=W;x+=23){ctx.moveTo(x,0);ctx.lineTo(x,H);}
    for(let y=H/2%23;y<=H;y+=23){ctx.moveTo(0,y);ctx.lineTo(W,y);}
    ctx.stroke();
    ctx.setLineDash([8,10]);ctx.beginPath();ctx.moveTo(W/2,5);ctx.lineTo(W/2,H);
    ctx.strokeStyle='rgba(125,141,176,.14)';ctx.lineWidth=8;ctx.stroke();ctx.strokeStyle='rgba(170,185,225,.5)';ctx.lineWidth=2;ctx.stroke();ctx.setLineDash([]);
    (Lv.b||[]).forEach(([x,y,b,h])=>{for(const [r,a] of [[7,.12],[3,.2],[0,1]]){
      ctx.fillStyle='rgba(154,140,255,'+a+')';this.eck(ctx,x-r,y-r,b+2*r,h+2*r,5+r);ctx.fill();}
      ctx.fillStyle='rgba(255,255,255,.35)';this.eck(ctx,x+3,y+4,3,h-8,1.5);ctx.fill();});
    if(Lv.t){const o=H/2-Lv.t/2,u=H/2+Lv.t/2;ctx.lineCap='round';
      for(const [b,a] of [[16,.12],[10,.2],[5,1]]){ctx.lineWidth=b;ctx.strokeStyle='rgba(154,140,255,'+a+')';
        ctx.beginPath();for(const x of [3,W-3]){ctx.moveTo(x,3);ctx.lineTo(x,o);ctx.moveTo(x,u);ctx.lineTo(x,H-3);}ctx.stroke();}
      ctx.lineCap='butt';}
  },
  bild:null,
  hintergrund(ctx,cv){                                   // Halle einmal vorzeichnen, je Bild nur kopieren
    const k=cv.width+'|'+cv.height+'|'+this.lv+'|'+duellFarbe(0)+duellFarbe(1);let b=this.bild;
    if(!b||b.k!==k){const c=document.createElement('canvas');
      if(typeof c.getContext!=='function'){this.halle(ctx);return;}   // Node-Attrappe
      c.width=cv.width;c.height=cv.height;const x=c.getContext('2d');x.setTransform(cv.width/this.W,0,0,cv.height/this.H,0,0);
      this.halle(x);b=this.bild={k,c};}
    ctx.drawImage(b.c,0,0,this.W,this.H);
  },
  schrift(ctx,text,x,y,px,farbe,aus){ctx.font='900 '+px+'px system-ui';ctx.textAlign=aus||'center';ctx.lineJoin='round';
    ctx.lineWidth=5;ctx.strokeStyle='rgba(11,16,28,.85)';ctx.strokeText(text,x,y);ctx.fillStyle=farbe;ctx.fillText(text,x,y);ctx.textAlign='left';},
  schlaeger(ctx,x,y,PH,farbe,st,innen){
    x-=innen*4*st;                                       // Rückstoß nach dem Treffer
    ctx.fillStyle=farbe;ctx.globalAlpha=0.12+0.2*st;this.eck(ctx,x-7,y-7,this.PW+14,PH+14,12);ctx.fill();
    ctx.globalAlpha=0.22+0.25*st;this.eck(ctx,x-3,y-3,this.PW+6,PH+6,8);ctx.fill();
    ctx.globalAlpha=1;this.eck(ctx,x,y,this.PW,PH,5);ctx.fill();
    ctx.globalAlpha=0.3+0.6*st;ctx.fillStyle='#fff';this.eck(ctx,innen>0?x+6:x+1.5,y+5,2.5,PH-10,1.2);ctx.fill();ctx.globalAlpha=1;
  },
  draw(dt){
    dt=dt||1;
    const cv=$('pong-cv'),s=this.st,W=this.W,H=this.H,ctx=buehneScharf(cv,W,H),f=this.fx,R=this.R;
    this.ereignisse(s,dt);
    ctx.fillStyle='#0c1430';ctx.fillRect(0,0,W,H);
    ctx.save();Saft.ruckAnwenden(ctx);
    this.hintergrund(ctx,cv);
    const FA=duellFarbe(0),FB=duellFarbe(1),L=this.amL(),PH=this.ph(),zu=!this.spielt();
    // Stand groß im Feld: auch aus dem Augenwinkel zu lesen
    ctx.textAlign='center';ctx.textBaseline='middle';
    [[s.sh,FA,W/2-62,0],[s.sj,FB,W/2+62,1]].forEach(([n,c,x,w])=>{const p=f.wer===w?f.pop:0;
      ctx.globalAlpha=0.17+0.6*p;ctx.fillStyle=c;ctx.font='900 '+Math.round(96+30*p)+'px system-ui';ctx.fillText(n,x,H/2+5);});
    ctx.globalAlpha=1;ctx.textBaseline='alphabetic';ctx.textAlign='left';
    // Schläger: eigener sofort am Finger, der andere weich zwischen den Paketen
    const ziel=L||zu?s.jy:s.hy;this.gy+=(ziel-this.gy)*Math.min(1,0.55*dt);
    const yA=zu?s.hy:(L?this.myY:this.gy),yB=zu?this.gy:(L?this.gy:this.myY);
    this.schlaeger(ctx,18,yA,PH,FA,f.stoss[0],1);this.schlaeger(ctx,432,yB,PH,FB,f.stoss[1],-1);
    // Ball mit Schweif: Farbe dessen, der zuletzt traf, länger mit dem Tempo
    const c=f.letzter<0?'#bcd4ff':f.letzter?FB:FA,sp=f.spur;
    if(s.serve<=0&&!this.over){sp.push(s.bx,s.by);const n=2*(8+Math.min(10,f.bw));while(sp.length>n)sp.splice(0,2);}
    ctx.fillStyle=c;
    for(let i=0;i<sp.length;i+=2){const q=(i+2)/sp.length;ctx.globalAlpha=q*0.4;ctx.beginPath();ctx.arc(sp[i],sp[i+1],R*(0.35+0.65*q),0,7);ctx.fill();}
    ctx.globalAlpha=1;
    if(!this.over||(s.bx>0&&s.bx<W)){
      const warte=s.serve>0,puls=warte?0.75+0.25*Math.sin(performance.now()/160):1;
      ctx.fillStyle=c;ctx.globalAlpha=0.18*puls;ctx.beginPath();ctx.arc(s.bx,s.by,R+8,0,7);ctx.fill();
      ctx.globalAlpha=0.35*puls;ctx.beginPath();ctx.arc(s.bx,s.by,R+3,0,7);ctx.fill();
      ctx.globalAlpha=1;ctx.fillStyle='#f7f9ff';ctx.beginPath();ctx.arc(s.bx,s.by,R,0,7);ctx.fill();
      const ri=istChef()?s.vx:(this.net?this.net.vx:0);
      if(warte&&ri){                                     // Pfeile: zu wem fliegt der Aufschlag?
        const z=ri<0?-1:1;ctx.fillStyle=z<0?FA:FB;
        for(let i=0;i<3;i++){const x=s.bx+z*(24+i*13);ctx.globalAlpha=0.25+0.75*Math.max(0,Math.sin(performance.now()/130-i*0.9));
          ctx.beginPath();ctx.moveTo(x,s.by-8);ctx.lineTo(x+z*9,s.by);ctx.lineTo(x,s.by+8);ctx.fill();}
        ctx.globalAlpha=1;}
    }
    Saft.zeichne(ctx,dt,W,H);
    this.texte(ctx,s,yA,yB,PH);
    ctx.restore();
  },
  texte(ctx,s,yA,yB,PH){
    const f=this.fx,W=this.W,FA=duellFarbe(0),FB=duellFarbe(1),ids=duellIds(),L=this.amL(),da=this.spielt();
    if(this.over)return;
    if(s.serve>0){
      if(s.sh+s.sj===0){
        if(this.alt)this.schrift(ctx,'Gleich geht es los!',W/2,50,22,'#eef2fa');
        else this.schrift(ctx,String(Math.max(1,Math.min(3,Math.ceil(s.serve/50)))),W/2,82,64,'#ffd166');
        if(da)this.schrift(ctx,'Du',L?38:W-38,(L?yA:yB)+PH/2+8,24,L?FA:FB,L?'left':'right');   // welcher Schläger ist meiner?
      }else{
        const w=f.wer;
        if(w>=0)this.schrift(ctx,da&&ids[w]===myJid?'Dein Punkt!':'Punkt für '+pongText(nameOf(ids[w])),W/2,50,24,w?FB:FA);
        const g=PONG_GOAL-1;
        if(s.sh===g||s.sj===g)this.schrift(ctx,s.sh===s.sj?'Der nächste Punkt entscheidet!':'Matchball!',W/2,82,22,'#ffd166');
      }
    }else if(f.bw>=8)this.schrift(ctx,'Ballwechsel '+f.bw,W/2,30,19,'#ffd166');
  },
  onLeave(jid){if(jid!=null&&!this.ids.includes(jid))return;   // nur ein Zuschauer ging: die Partie läuft weiter
    showOverlay('✨ Spiel beendet','Dein Gegner hat den Raum verlassen.');},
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
