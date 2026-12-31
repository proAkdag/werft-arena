/* ═ Kristallwacht · Zeichnen (Figuren und Boden: koop_figuren.js, Töne und Ereignisse: koop_klang.js, Reihenfolge in build.py JS_ORDER). Feld, Kamera, Kristall, Gegner, Helden, Effekte, Nacht (Methoden an gKoop).
   Braucht DOM und Netz. Node-Proben lesen alle Teile über _tests/_koop_quelle.js. */
const KP_FX_LANG={funkenregen:800,grossfrost:900,gewitter:600,goldglanz:750,licht:700,leuchtturm:800,frostlanze:600,kristallschild:600};   // Dauer der großen Wirkungen in ms (sonst 450)
Object.assign(gKoop,{
  // Boden und die Wirkkreise der Kristall-Ausbauten
  zeichneFeld(x,jetzt){jetzt=jetzt||0;
    const st=this.st,R=kpR(st),RW=R[2]-R[0],RH=R[3]-R[1],ph=st.ph>1?st.ph:1;
    // Tore werden nicht gezeichnet, auch nicht die möglichen Plätze (Zero 16.12.: „man weiß als spieler nie von welcher richtung die
    // gegner kommen“; 22.12. auf acht gleiche Höhlenmünder: „Nein, ganz verborgen“). Die Gegner treten aus dem dunklen Rand.
    Kf.bodenMalen(x,$('kp-cv'),this.sicht||{x:0,y:0,w:KP_W},R,ph,st.felsAlle||st.L.fels||[]);
    // Wirkkreise der Kristall-Ausbauten
    const aura=[['kaelte','#96dcff'],['quelle','#3ddc97'],['blitz','#b493ff']];
    aura.forEach(([id,f],i)=>{if(!(st.aufw&&st.aufw[id]))return;const A=KP_AUFW[id],r=Array.isArray(A.r)?A.r[Math.min(A.r.length,st.aufw[id])-1]:A.r;
      x.fillStyle=f+'0d';x.strokeStyle=f+'66';x.lineWidth=1.4;x.setLineDash([2,6]);x.lineDashOffset=this.ruhig()?0:-jetzt/(90+i*30);x.beginPath();x.arc(KP_W/2,KP_H/2,r,0,7);x.fill();x.stroke();x.setLineDash([]);x.lineDashOffset=0;});
    // Sporen in der Höhlenluft: leise, nur wenn das Gerät Luft hat
    if(!Saft.sparsam&&!this.ruhig())for(let i=0;i<14;i++){const u=(jetzt/9000+i*0.0713)%1,a=R[0]+((i*0.381)%1)*RW+Math.sin(jetzt/2300+i)*14,b=R[1]+(1-u)*RH;x.globalAlpha=0.32*Math.sin(u*3.1416);x.fillStyle=i%3?'#8fe6d2':'#d0b4ff';x.beginPath();x.arc(a,b,1.1+(i%3)*0.35,0,7);x.fill();}
    x.globalAlpha=1;
  },
  zeichne(){
    const cv=$('kp-cv'),x=cv.getContext('2d'),st=this.st;if(!st)return;
    this.schaerfe(cv,x);
    const jetzt=performance.now();
    if(!isHost){const g=1-Math.pow(0.6,Math.min(4,(jetzt-(this.bildT||jetzt-16.7))/16.67));   // gleich schnell bei 60 und 120 Bildern
      for(const j in st.w){const q=st.w[j];if(q.zx!=null){q.x+=(q.zx-q.x)*g;q.y+=(q.zy-q.y)*g;}}
      kpGleitSchritt(st.s,Math.min(1,(jetzt-(this.gleitT||0))/(this.gleitD||62)));}
    this.bildT=jetzt;
    if(st.pause>0||st.phase==='held')Kf.vorwaermen();
    x.save();Saft.ruckAnwenden(x);
    this.zeichneFeld(x,jetzt);
    this.zeichneKaufKreis(x);this.zeichneHaendler(x,jetzt);
    this.zeichneZonen(x,jetzt);this.zeichneWirkung(x,jetzt);
    kfKristall(x,st.k/st.kMax,jetzt/1000,this.ruhig(),Math.max(0,1-(jetzt-(this.kristT||-1e9))/420));
    if(this.zeichneAusbau)this.zeichneAusbau(x,jetzt);   // koop_altar_bild.js
    if(st.buff&&st.buff.kschild>0){Kf.schein(x,KP_W/2,KP_H/2-6,52,'#8fe6ff',0.45);x.strokeStyle='rgba(170,236,255,.9)';x.lineWidth=2;x.beginPath();x.arc(KP_W/2,KP_H/2-6,KP_TREFF+8+(this.ruhig()?0:Math.sin(jetzt/160)*1.5),0,7);x.stroke();
      x.lineWidth=0.8;for(let i=0;i<6;i++){const w=i*1.047+jetzt/4000;x.beginPath();x.moveTo(KP_W/2+Math.cos(w)*KP_TREFF,KP_H/2-6+Math.sin(w)*KP_TREFF);x.lineTo(KP_W/2+Math.cos(w+1.047)*KP_TREFF,KP_H/2-6+Math.sin(w+1.047)*KP_TREFF);x.stroke();}}
    this.zeichneSpott(x,jetzt);
    st.s.forEach(s=>this.zeichneRing(x,s));
    for(const j in st.w){const p=st.w[j];if(p.x==null||(st.held&&p.tot>0))continue;const H=p.held&&KP_HELDEN[p.held];
      if(j===myJid){x.strokeStyle='rgba(255,255,255,.14)';x.lineWidth=1;x.beginPath();x.arc(p.x,p.y,H?kpReichH(p):KP_REICH,0,7);x.stroke();}}
    // Figuren von hinten nach vorn: Gegner und Helden in einer Reihe
    this.treff=(this.treff||[]).filter(o=>jetzt-o.t<130);
    const reihe=this.reihe=st.s.slice();for(const j in st.w){const p=st.w[j];if(p.x!=null)reihe.push({y:p.y+2,wj:j});}
    reihe.sort((a,b)=>a.y-b.y);
    this.eis0=st.s.find(o=>kpArt(o)==='g');
    if(this.zeichneAltar)this.zeichneAltar(x,jetzt,true);
    for(const s of reihe)if(s.wj)this.zeichneHeld(x,s.wj,st.w[s.wj],jetzt);else this.zeichneGegner(x,s,jetzt);
    this.zeichnePlatzer(x,jetzt);
    this.zaps=this.zaps.filter(z=>jetzt-z.t<220);
    this.zaps.forEach(z=>this.zeichneZap(x,z,jetzt));
    this.zeichneFx(x,jetzt);
    x.globalAlpha=1;
    const d=!st.L.wild&&st.L.wellen&&st.L.wellen[Math.min(st.welle,kpWellenZahl(st.L))-1];
    // Nacht (Belagerung Welle 13–17): Sicht nur um die Helden
    if(d&&d.nacht&&st.pause<=0)this.zeichneNacht(x);
    const N=kpWellenZahl(st.L);
    const lst=$('kp-leiste'),karten=!!(lst&&lst.hidden===false);
    if(st.pause>0&&!st.probe&&st.phase!=='held'&&this.lauf&&!this.over&&!karten&&!(st.held&&!st.L.lauf&&kpLadenOffen(st)&&!this.ladenZu)){
      const V=this.sicht||{x:0,y:0,w:KP_W},k=V.w/KP_W;x.save();x.translate(V.x,V.y);x.scale(k,k);x.font='800 17px system-ui';x.textAlign='center';   // Bildschirmlage 480 × 320, auch auf der großen Karte gleich groß
      const t=d&&d.boss?(d.boss.name||'Boss')+' kommt …':'Welle '+Math.min(st.welle,N)+' kommt in '+Math.ceil(st.pause/60)+' s',b=x.measureText(t).width,rot=!!(d&&d.boss);
      x.fillStyle='rgba(12,6,30,.78)';x.strokeStyle=rot?'rgba(255,150,110,.8)':'rgba(180,147,255,.55)';x.lineWidth=1.2;x.beginPath();if(x.roundRect)x.roundRect(KP_W/2-b/2-24,20,b+42,28,14);else x.rect(KP_W/2-b/2-24,20,b+42,28);x.fill();x.stroke();
      x.fillStyle=rot?'#ffd9b8':'#f1eaff';
      if(typeof Sym!=='undefined'&&Sym.zeichne(x,rot?'krone':'welle',KP_W/2-b/2-8,34,17,x.fillStyle))x.fillText(t,KP_W/2+6,40);else x.fillText((rot?'👑 ':'🌊 ')+t,KP_W/2,40);
      // Wellen-Lehre aus den Leveldaten, nur in der Pause (mindestens 11 CSS-px)
      if(d&&d.lehre){const fs=Math.max(10,11.5/((this.massstab||1)*k));x.font='700 '+fs.toFixed(1)+'px system-ui';x.lineJoin='round';x.lineWidth=fs*0.3;x.strokeStyle='rgba(12,6,30,.85)';x.fillStyle='rgba(255,236,190,.95)';
        const zeile=(t,y)=>{x.strokeText(t,KP_W/2,y);x.fillText(t,KP_W/2,y);};zeile(d.lehre,52+fs*1.05);
        const H=kpHaendler(st);if(H&&H.lehre&&st.welle===H.ab+1&&!kpHaendlerNah(st,st.w[myJid]))zeile(H.lehre,52+fs*2.3);}
      x.restore();}
    const boss=st.s.find(s=>s.typ==='b'&&!s.klein);
    this.zeichneWege(x,jetzt,d);
    if(this.zeichneAltar)this.zeichneAltar(x,jetzt);   // koop_altar_bild.js
    this.zeichneBuehne(x,jetzt);
    Saft.zeichne(x,1,KP_W,KP_H);   // Funken liegen in Weltkoordinaten: vor dem Wechsel auf Bildschirmlage (bis v16.101 auf der großen Karte versetzt)
    if(this.vk){const kk=this.vk;x.kpK=kk;x.setTransform(kk,0,0,kk,0,0);}   // ab hier Bildschirmlage 480 × 320
    if(boss){const bw=190,q=Math.max(0,boss.hp)/boss.max,n=(d&&d.boss&&d.boss.name)||'Boss';if(!(this.bossQ>=q))this.bossQ=q;this.bossQ+=(q-this.bossQ)*0.06;   // heller Rest läuft nach
      const l=KP_W/2-bw/2,R=(w,f)=>{if(w<=0)return;x.fillStyle=f;x.beginPath();if(x.roundRect)x.roundRect(l,17,Math.max(3,w),6,3);else x.rect(l,17,w,6);x.fill();};
      x.font='800 10px system-ui';x.textAlign='center';x.lineJoin='round';x.lineWidth=3;x.strokeStyle='rgba(12,6,30,.85)';x.strokeText(n,KP_W/2,13);x.fillStyle='#ffe2a6';x.fillText(n,KP_W/2,13);
      R(bw,'rgba(12,6,30,.8)');R(bw*this.bossQ,'#fff1d0');R(bw*q,q>0.3?'#ffb23e':'#ff6f52');x.strokeStyle='rgba(255,210,130,.6)';x.lineWidth=0.8;x.beginPath();if(x.roundRect)x.roundRect(l,17,bw,6,3);else x.rect(l,17,bw,6);x.stroke();
      x.fillStyle='rgba(12,6,30,.7)';[0.25,0.5,0.75].forEach(k=>x.fillRect(l+bw*k-0.4,17,0.8,6));}else this.bossQ=null;
    this.zeichneKristallPfeil(x);if(this.zeichneProbe)this.zeichneProbe(x);
    x.restore();
    this.knoepfe();
    if(st.pause>0){this.wahlZeigen();const uz=document.querySelector('#kp-wahl .kpl-zeit');if(uz)uz.textContent=Math.ceil(st.pause/60);}
    if((this._stT=(this._stT||0)+1)%15===0)this.stand();
    this.haendlerZeigen();this.leisteZeigen();
  },
  // Vollbild (buehne2, 17.12.): Rückspeicher bis höchstens 4-fach, also 1920 × 1280 (Faktor in Viertelschritten, DPR höchstens 2;
  // Prüfer v16.76 Befund 8: iPad 1080 × 810 erreicht damit 92 % der Gerätepixel, 12,9-Zoll-iPad 72 %, bei DPR 1 rundet der Viertelschritt
  // leicht nach oben). Der Deckel schützt Speicher und Zeichenzeit am iPad 8. Gezeichnet wird weiter in Weltkoordinaten 480 × 320. shadowBlur folgt der Matrix nicht; diese Zeichenfläche skaliert ihn darum selbst,
  // sonst würde jeder Schein k-mal schmaler. massstab = CSS-Pixel je Welteinheit (Kristallzahl, Probe).
  schaerfe(cv,x){const cw=cv.clientWidth;if(!(cw>0)||typeof x.setTransform!=='function')return;
    const dpr=Math.min(2,(typeof devicePixelRatio==='number'&&devicePixelRatio)||1),k=Math.max(1,Math.min(4,Math.round(cw*dpr/KP_W*4)/4));
    if(cv.width!==Math.round(KP_W*k)){cv.width=Math.round(KP_W*k);cv.height=Math.round(KP_H*k);}
    const V=this.kamera(cw),sk=k*KP_W/V.w;this.vk=k;
    this.massstab=cw/V.w;
    if(!x.kpK){const d=Object.getOwnPropertyDescriptor(Object.getPrototypeOf(x),'shadowBlur');
      if(d&&d.set&&d.get)Object.defineProperty(x,'shadowBlur',{configurable:true,get(){return d.get.call(this)/(this.kpK||1);},set(v){d.set.call(this,v*(this.kpK||1));}});}
    x.kpK=sk;x.setTransform(sk,0,0,sk,-V.x*sk,-V.y*sk);},
  // Kamera (Stufe 5, wachsende Karte): Die ganze Welt passt hinein, solange der Held mindestens 15 CSS-px misst (Plan CP 3);
  // sonst folgt sie dem eigenen Helden in dem Ausschnitt, der ihn 15 px groß zeigt. Wechsel gleiten (etwa 1,5 s). Lernkarten: 480 × 320 fest.
  kamera(cw){const st=this.st,R=kpR(st),w0=Math.max(R[2]-R[0],(R[3]-R[1])*KP_W/KP_H),V0={x:(R[0]+R[2]-w0)/2,y:(R[1]+R[3]-w0*KP_H/KP_W)/2,w:w0};
    let T=V0;if(cw>0&&2*KP_WR*cw/w0<15){const w=Math.max(KP_W,cw*2*KP_WR/15),h=w*KP_H/KP_W,p=st&&st.w[myJid],cx=p&&p.x!=null?p.x:KP_W/2,cy=p&&p.x!=null?p.y:KP_H/2;
      T={x:Math.max(V0.x,Math.min(V0.x+w0-w,cx-w/2)),y:Math.max(V0.y,Math.min(V0.y+w0*KP_H/KP_W-h,cy-h/2)),w};}
    const v=this.sicht;if(!v||!(st.ph>1)||Math.abs(v.w-T.w)>600){this.sicht={x:T.x,y:T.y,w:T.w};return this.sicht;}
    const a=0.045;v.x+=(T.x-v.x)*a;v.y+=(T.y-v.y)*a;v.w+=(T.w-v.w)*a;return v;},
  // Weltpunkt → Anteil der Zeichenfläche (0…1), für Zeiger und Karten über dem Feld
  zuSicht(wx,wy){const V=this.sicht||{x:0,y:0,w:KP_W};return [(wx-V.x)/V.w,(wy-V.y)/(V.w*KP_H/KP_W)];},
  ausSicht(fx,fy){const V=this.sicht||{x:0,y:0,w:KP_W};return [V.x+fx*V.w,V.y+fy*V.w*KP_H/KP_W];},
  // ── Stufe 3 · Probespiel (Gewerk buehne2, 17.12.): Händler, Kaufkarte, Zange, Rückkehr, Donnerklinge am Helden ──
  // Gestaltung: _arbeit/buehne2/stufe3_gestaltung.md. Händler als Stand im Feld, solange kpHaendler(st); gestrichelter Kreis = Nähe.
  zeichneHaendler(x,jetzt){const st=this.st,M=kpMarkt(st),H=kpHaendler(st)||(M&&Object.assign({ware:KP_REZEPT_LISTE[Math.floor(jetzt/1600)%KP_REZEPT_LISTE.length]},M));if(!H)return;
    const nah=M?kpMarktNah(st,st.w[myJid]):kpHaendlerNah(st,st.w[myJid]);x.save();
    if(nah)Kf.schein(x,H.x,H.y,34,'#ffcf7a',0.45);
    x.setLineDash([3,5]);x.lineWidth=1.4;x.strokeStyle=nah?'rgba(255,216,74,.85)':'rgba(255,216,74,.28)';x.beginPath();x.arc(H.x,H.y,KP_HAENDLER_R,0,7);x.stroke();x.setLineDash([]);
    Kf.setze(x,Kf.bild('haendler',52,kfHaendler),H.x,H.y,52);
    const by=H.y-27+(this.ruhig()?0:Math.sin(jetzt/400)*1.5),n=kpKwName('laden',H.ware);
    x.fillStyle='rgba(12,6,30,.72)';x.beginPath();x.arc(H.x,by,8,0,7);x.fill();
    if(!(n&&typeof Sym!=='undefined'&&Sym.zeichne(x,n,H.x,by,11,'#ffe7a0'))){x.font='11px system-ui';x.textAlign='center';x.fillStyle='#fff';x.fillText((KP_ITEMS[H.ware]||{}).em||'',H.x,by+4);}
    x.restore();},
  // Wege: Donnerklinge am Helden, Kaufleuchten, Zange (beide Tore 2 s ab Wellenbeginn; vorher bleibt die Lage verborgen, Zero 16.12.),
  // Rückkehr (Pfeil vom eigenen Helden zum Kristall, solange er weiter als 120 weg ist; in der Welle kräftiger)
  zeichneWege(x,jetzt,d){const st=this.st;x.save();
    for(const j in st.w){const q=st.w[j];if(q.x==null||q.tot>0||!(q.items||[]).includes('donner'))continue;
      if(!(typeof Sym!=='undefined'&&Sym.zeichne(x,'kw-donner',q.x-KP_WR-3,q.y+KP_WR-1,9,'#ffe066'))){x.font='9px system-ui';x.textAlign='center';x.fillText('🌩️',q.x-KP_WR-3,q.y+KP_WR+2);}}
    this.kaeufe=(this.kaeufe||[]).filter(k=>jetzt-k.t<700);
    this.kaeufe.forEach(k=>{const q=st.w[k.j];if(!q||q.x==null)return;const a=(jetzt-k.t)/700;x.globalAlpha=1-a;x.strokeStyle='#ffd84a';x.lineWidth=3;x.beginPath();x.arc(q.x,q.y,KP_WR+6+a*20,0,7);x.stroke();});
    x.globalAlpha=1;
    if(d){const a=(jetzt-(this.welleT||-1e9))/2000;
      if((d.zange||d.muster)&&st.pause<=0&&a<1)(d.muster==='sprint'?st.tore.slice(0,1):st.tore).forEach(t=>{const P=kpTorP(st,t);if(!P)return;const w=Math.atan2(KP_H/2-P[1],KP_W/2-P[0]),q=this.ruhig()?0.95:0.8+0.2*Math.sin(jetzt/120);
        x.save();x.translate(P[0]+Math.cos(w)*24,P[1]+Math.sin(w)*24);x.rotate(w);x.globalAlpha=(1-a*a)*q;x.fillStyle='#ffe7a0';x.strokeStyle='rgba(7,11,24,.85)';x.lineWidth=1.8;
        x.beginPath();x.moveTo(15,0);x.lineTo(-8,-11);x.lineTo(-3,0);x.lineTo(-8,11);x.closePath();x.fill();x.stroke();x.restore();});
      const p=st.w[myJid];
      if(d.rueck&&p&&p.x!=null&&!(p.tot>0)){const dx=KP_W/2-p.x,dy=KP_H/2-p.y,l=Math.hypot(dx,dy);
        if(l>120){const w=Math.atan2(dy,dx),inW=st.pause<=0,r0=KP_WR+8,r1=r0+(inW?26:18);
          x.globalAlpha=inW?(this.ruhig()?0.95:0.7+0.3*Math.sin(jetzt/150)):0.55;x.strokeStyle='#d4c4ff';x.fillStyle='#d4c4ff';x.lineWidth=inW?3.5:2.5;x.lineCap='round';
          x.beginPath();x.moveTo(p.x+Math.cos(w)*r0,p.y+Math.sin(w)*r0);x.lineTo(p.x+Math.cos(w)*r1,p.y+Math.sin(w)*r1);x.stroke();
          x.save();x.translate(p.x+Math.cos(w)*r1,p.y+Math.sin(w)*r1);x.rotate(w);x.beginPath();x.moveTo(7,0);x.lineTo(-3,-6);x.lineTo(-3,6);x.closePath();x.fill();x.restore();}}}
    x.restore();},
  // Kaufkreis um den Kristall (gestrichelt wie beim Händler); heller, solange der eigene Held darin steht
  zeichneKaufKreis(x){const st=this.st;if(!st||!st.L.lauf||st.phase!=='spiel'||this.over||!(st.k>0))return;const nah=this._kaufNah,f=nah?'rgba(255,216,74,.8)':'rgba(255,216,74,.3)';
    x.save();x.setLineDash([3,5]);x.lineWidth=1.2;x.strokeStyle=f;x.beginPath();x.arc(KP_W/2,KP_H/2,KP_KAUF_R,0,7);x.stroke();x.setLineDash([]);
    if(typeof Sym!=='undefined'){x.fillStyle='rgba(7,11,24,.8)';x.beginPath();x.arc(KP_W/2,KP_H/2-KP_KAUF_R,7,0,7);x.fill();Sym.zeichne(x,'laden',KP_W/2,KP_H/2-KP_KAUF_R,9,f);}
    x.restore();},
  // ── CP 0 · Bühne (Gewerk buehne, 17.12.) ──
  // Ruhig nach Systemwunsch (prefers-reduced-motion): kein Wachsen, kein Pulsieren, nur ein stehendes Leuchten
  ruhig(){const t=performance.now();if(!(t-this._ruhT<1000)){this._ruhT=t;this._ruh=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;}return this._ruh;},   // einmal je Sekunde gefragt, nicht je Gegner
  // Stufenaufstieg: jeder Held bekommt den Lichtimpuls, die eigene Meldung sammelt alle Stufen eines Zugs (300 ms)
  stufeAuf(j,stufe){const t=performance.now();(this.stufen=this.stufen||{})[j]={t,s:stufe,m:stufe===6||stufe===KP_STUFE_MAX};
    if(j!==myJid)return;(this.stufeBund=this.stufeBund||[]).push(stufe);
    if(!this.stufeUhr)this.stufeUhr=setTimeout(()=>{this.stufeUhr=0;const b=this.stufeBund||[];this.stufeBund=[];if(!b.length||game!==gKoop)return;
      const M=kpStufenText(b),st=this.st,lern=!!(st&&[0,1,2].some(f=>kpLernbar(st,myJid,f)));
      if(this.stufen[myJid])this.stufen[myJid].m=M.markant;
      if(M.markant&&Klang.stufeGross)Klang.stufeGross();else if(Klang.stufe)Klang.stufe();else Klang.punkt();
      {const q=st&&st.w[myJid];if(q&&q.x!=null)Saft.text(q.x,q.y-30,'Stufe '+b[b.length-1],'#ffe27a',M.markant?17:13);}   // Toene Tafel 66 (klang.js v16.68)
      toast(M.text+(lern?' Tippe ＋ zum Lernen.':''));},300);},
  zeichneBuehne(x,jetzt){
    const st=this.st,ruhig=this.ruhig();x.save();
    // Kristallzustand an der Mitte: feiner Ring, so weit gefüllt, wie der Kristall noch Leben hat
    const kq=Math.max(0,Math.min(1,st.k/st.kMax));
    x.lineWidth=2.5;x.lineCap='round';x.strokeStyle='rgba(180,147,255,.16)';x.beginPath();x.arc(KP_W/2,KP_H/2,KP_KR+14,0,7);x.stroke();
    if(kq>0){x.strokeStyle=kq>=1?'rgba(196,170,255,.4)':kq>0.5?'rgba(196,170,255,.85)':kq>0.25?'rgba(255,216,74,.85)':'rgba(255,138,106,.9)';   // heil: leise
      x.beginPath();x.arc(KP_W/2,KP_H/2,KP_KR+14,-Math.PI/2,-Math.PI/2+kq*Math.PI*2);x.stroke();}
    // Kristallzahl am Kristall (buehne2): nur die Zahl der Leben, den Anteil zeigt der Ring. Nie „von“: so sieht sie nie aus
    // wie die Welle (Pille oben links mit dem Wort „Welle“). Schrift mindestens 12,5 CSS-px, auch hochkant (Feld 346 px).
    // In der Heldenwahl nicht: sie schiene durch die Wahl-Ebene mitten in deren Text.
    if(st.phase!=='held'){const m=this.massstab||1,fs=Math.max(10,12.5/m),t=String(Math.max(0,Math.ceil(st.k))),ky=KP_H/2+KP_KR+14+fs*0.95+3;
      x.font='800 '+fs.toFixed(1)+'px system-ui';x.textAlign='center';x.lineJoin='round';x.lineWidth=fs*0.3;x.strokeStyle='rgba(7,11,24,.85)';
      x.strokeText(t,KP_W/2,ky);x.fillStyle=kq>0.5?'#e6dcff':kq>0.25?'#ffd84a':'#ff8a6a';x.fillText(t,KP_W/2,ky);
      this.kzEtikett={t,x:KP_W/2,y:ky,fs,b:x.measureText(t).width};}
    for(const j in st.w){const p=st.w[j];if(p.x==null)continue;
      // erschöpft: Rückkehr als sich schließender Ring um die Stelle, an der er fiel (Zahl steht schon in der Mitte)
      if(st.held&&p.tot>0){const ganz=20*60,q=Math.max(0,Math.min(1,1-p.tot/ganz));
        x.strokeStyle='rgba(255,255,255,.55)';x.lineWidth=2;x.beginPath();x.arc(p.x,p.y,KP_WR+5,-Math.PI/2,-Math.PI/2+q*Math.PI*2);x.stroke();continue;}
      // Stufenimpuls: goldener Lichtkreis, markant bei Stufe 6 und 15 (größer, länger, zweiter Ring)
      const S=this.stufen&&this.stufen[j];
      if(S){const dauer=S.m?1400:800,a=(jetzt-S.t)/dauer;
        if(a>=1)delete this.stufen[j];
        else{const r=ruhig?KP_WR+9:KP_WR+6+a*(S.m?34:22),al=ruhig?0.8*(a<0.85?1:(1-a)/0.15):1-a;
          x.globalAlpha=Math.max(0,al);x.strokeStyle='#ffd84a';x.lineWidth=S.m?4:3;Kf.schein(x,p.x,p.y,r+14,'#ffd84a',0.5);if(!ruhig){const h=46*Math.sin(Math.min(1,a*1.4)*3.1416);const g=x.createLinearGradient(0,p.y-h-6,0,p.y+8);g.addColorStop(0,'rgba(255,226,120,0)');g.addColorStop(1,'rgba(255,226,120,.6)');x.fillStyle=g;x.fillRect(p.x-9,p.y-h-6,18,h+14);}
          x.beginPath();x.arc(p.x,p.y,r,0,7);x.stroke();
          if(S.m&&!ruhig&&a>0.2){x.lineWidth=2;x.beginPath();x.arc(p.x,p.y,KP_WR+6+(a-0.2)*30,0,7);x.stroke();}
          x.globalAlpha=1;}}}
    this.zeichneHeil(x,jetzt);
    // Erfahrung: nur am eigenen Helden und nur kurz nach einem Gewinn ein dünner Bogen bis zur nächsten Stufe
    const ich=st.w[myJid];
    if(ich&&ich.held&&ich.x!=null&&!(ich.tot>0)&&ich.stufe<KP_STUFE_MAX){const xp=ich.xp||0;
      if(this.xpAlt==null||xp<this.xpAlt)this.xpAlt=xp;
      if(xp>this.xpAlt){this.xpAlt=xp;this.xpT=jetzt;}
      const a=(jetzt-(this.xpT||-1e9))/700;
      if(a<1){const von=kpXpFuer(ich.stufe),bis=kpXpFuer(ich.stufe+1),q=Math.max(0,Math.min(1,(xp-von)/Math.max(1,bis-von)));
        x.globalAlpha=0.7*(1-a);x.strokeStyle='#ffe7a0';x.lineWidth=2;x.beginPath();x.arc(ich.x,ich.y,KP_WR+11,-Math.PI/2,-Math.PI/2+q*Math.PI*2);x.stroke();x.globalAlpha=1;}}
    // Erschöpfter Partner: kleiner Pfeil am eigenen Helden zeigt, wo er liegt (Rückkehrring und Sekunden stehen an seiner Stelle)
    if(ich&&ich.x!=null&&!(ich.tot>0))for(const j in st.w){const q=st.w[j];if(j===myJid||!st.held||!(q.tot>0)||q.x==null)continue;
      const w=Math.atan2(q.y-ich.y,q.x-ich.x),r=KP_WR+16,px=ich.x+Math.cos(w)*r,py=ich.y+Math.sin(w)*r;
      x.save();x.translate(px,py);x.rotate(w);x.globalAlpha=0.75;x.fillStyle=colorOf(j);x.strokeStyle='rgba(7,11,24,.8)';x.lineWidth=1;
      x.beginPath();x.moveTo(5,0);x.lineTo(-3,-4);x.lineTo(-1,0);x.lineTo(-3,4);x.closePath();x.fill();x.stroke();x.restore();}
    x.restore();},
  // ── CP 1 · Bühne (Gewerk buehne, 17.12., Bestellung B2 von kampf) ──
  // Schildschleimi: geschlossen ein kräftiger heller Bogen (±KP_SCHILD_WINKEL um s.blick) mit dunklem Rand, auch in Graustufen klar;
  // offen (nach dem Hieb, s.offen) kein Bogen mehr, dafür ein goldener Schein am Körper und ein gestrichelter Kreis: jetzt trifft alles voll.
  zeichneSchild(x,s){const W=typeof KP_SCHILD_WINKEL==='number'?KP_SCHILD_WINKEL:1.05,R=15;x.save();x.lineCap='round';
    if(s.offen>0){Kf.schein(x,s.x,s.y,24,'#ffd84a',0.7);x.strokeStyle='rgba(255,236,170,.85)';x.lineWidth=1.3;x.setLineDash([3,4]);x.beginPath();x.arc(s.x,s.y,R,0,7);x.stroke();x.setLineDash([]);}
    else{x.translate(s.x,s.y);x.rotate(s.blick);Kf.setze(x,Kf.bild('schild',46,x=>{                                  // gewölbte Stahlplatte über den ganzen geschützten Winkel
        const platte=(r0,r1,f)=>{x.fillStyle=f;x.beginPath();x.arc(0,0,r1,-W,W);x.arc(0,0,r0,W,-W,true);x.closePath();x.fill();};
        platte(R-3.6,R+3.8,'#120a2a');platte(R-2.6,R+2.8,'#8f9cc4');platte(R+0.4,R+2.8,'#e6edff');
        x.strokeStyle='#120a2a';x.lineWidth=0.9;[-W/3,W/3].forEach(w=>{x.beginPath();x.moveTo(Math.cos(w)*(R-2.6),Math.sin(w)*(R-2.6));x.lineTo(Math.cos(w)*(R+2.8),Math.sin(w)*(R+2.8));x.stroke();});
        x.fillStyle='#ffd86a';x.beginPath();x.arc(R+2.4,0,2.8,0,7);x.fill();x.stroke();}),0,0,46);}
    x.restore();},
  // Weiche Rückseite: glühender Fleck gegenüber dem Schild (dort trifft jeder Hieb voll)
  zeichneRuecken(x,s,jetzt){if(s.offen>0)return;const a=s.x-Math.cos(s.blick)*9.5,b=s.y+2-Math.sin(s.blick)*8.5,q=this.ruhig()?0.8:0.65+0.35*Math.sin(jetzt/170);
x.globalAlpha=q;Kf.setze(x,Kf.bild('ruecken',24,x=>{Kf.schein(x,0,0,11,'#ff5a4a',0.8);x.fillStyle='#ff8a5c';x.strokeStyle='#5a1022';x.lineWidth=1;x.beginPath();x.arc(0,0,3.6,0,7);x.fill();x.stroke();x.fillStyle='#ffe0b0';x.beginPath();x.arc(0,0,1.5,0,7);x.fill();}),a,b,24);x.globalAlpha=1;},
  // Spott: gestrichelte Linie vom gebundenen Gegner zum Helden, kleines Ausrufezeichen über dem Gegner; beim Ereignis ein Ring
  spottFarbe(){return (KP_HELDEN.schild&&KP_HELDEN.schild.farbe)||'#b8c4ff';},
  zeichneSpott(x,jetzt){const st=this.st,f=this.spottFarbe();x.save();
    st.s.forEach(s=>{const p=s.spJ!=null&&st.w[s.spJ];if(!p||p.x==null)return;
      x.strokeStyle=f;x.globalAlpha=0.75;x.lineWidth=2;x.setLineDash([4,4]);x.beginPath();x.moveTo(s.x,s.y);x.lineTo(p.x,p.y);x.stroke();x.setLineDash([]);
      x.globalAlpha=1;x.lineWidth=2.5;x.lineCap='round';x.beginPath();x.moveTo(s.x,s.y-27);x.lineTo(s.x,s.y-21);x.stroke();
      x.fillStyle=f;x.beginPath();x.arc(s.x,s.y-17.5,1.6,0,7);x.fill();});
    this.spottFx=(this.spottFx||[]).filter(o=>jetzt-o.t<380);
    this.spottFx.forEach(o=>{const a=(jetzt-o.t)/380;x.globalAlpha=1-a;x.strokeStyle=f;x.lineWidth=3;x.beginPath();x.arc(o.x,o.y,10+a*18,0,7);x.stroke();});
    x.restore();},
  // Grundtreffer je Held (Merkmale aus KP_HELDEN[h].a): Fläche, Sprungkette, kurzer Schlag, weiter Frostschuss, Heilimpuls
  zeichneZap(x,z,jetzt){const st=this.st,p=st.w[z.j];if(!p||p.x==null)return;const H=p.held&&KP_HELDEN[p.held],G=(H&&H.a)||{},t=Math.max(0,Math.min(1,(jetzt-z.t)/220)),a=1-t;if(a<=0)return;
    const oy=p.y-3,dx=z.x-p.x,dy=z.y-oy,l=Math.hypot(dx,dy)||1,w=Math.atan2(dy,dx);
    x.save();x.globalAlpha=Math.min(1,a*1.5);x.lineCap='round';x.lineJoin='round';
    const linie=(ax,ay,bx,by,d,c)=>{x.strokeStyle=c;x.lineWidth=d;x.beginPath();x.moveTo(ax,ay);x.lineTo(bx,by);x.stroke();};
    const stern=(r,n,c,d)=>{x.fillStyle=c;x.beginPath();for(let i=0;i<n*2;i++){const v=i/n*3.1416+z.x,q=i%2?r*0.42:r;x[i?'lineTo':'moveTo'](z.x+Math.cos(v)*q,z.y+Math.sin(v)*q);}x.closePath();x.fill();if(d){x.strokeStyle=d;x.lineWidth=1;x.stroke();}};
    if(G.flaeche){const n=z.n>0&&z.h,r=(G.flaeche.r||30);                                                    // Hammerschlag: Glutstern, Druckwelle bis zum Flächenradius
      if(n){stern(7*(0.6+t*0.6),5,'#ffc070');}
      else{Kf.schein(x,z.x,z.y,19,'#ff8a2a',0.9);linie(p.x+dx/l*9,oy+dy/l*9,z.x,z.y,3.4*a,'rgba(255,180,90,.8)');stern(13*(0.55+t*0.6),7,'#fff0b0','#ff8a2a');x.strokeStyle='#ffc078';x.lineWidth=3*a;x.beginPath();x.arc(z.x,z.y,r*(0.35+0.65*Ease.raus(t)),0,7);x.stroke();}}
    else if(G.sprung){const v=z.n>0&&z.v,ax=v?v.x:p.x+dx/l*9,ay=v?v.y:oy+dy/l*9,ex=z.x-ax,ey=z.y-ay,d=Math.hypot(ex,ey)||1;this.blitzLinie(x,ax,ay,z.x,z.y,-ey/d,ex/d,jetzt,z.n?1.5:2.2,'#ffe066');Kf.schein(x,z.x,z.y,15,'#ffe066',0.8);stern(6,4,'#fffbe0');}
    else if(G.spott){Kf.schein(x,z.x,z.y,18,'#b8c4ff',0.7);x.translate(z.x,z.y);x.rotate(w);const q=-1.25+t*2.5;                    // Schwerthieb: Sichel fährt über das Ziel
      x.fillStyle='#f4f7ff';x.beginPath();x.arc(-6,0,17,q-0.75,q+0.55);x.arc(-9,0,14.4,q+0.45,q-0.6,true);x.closePath();x.fill();}
    else if(G.lang){const q=Math.min(1,t*2.2),ax=p.x+dx*q,ay=oy+dy*q;                                          // Eisbolzen fliegt, dann Splitterkranz
      if(q<1){linie(ax-dx/l*16,ay-dy/l*16,ax,ay,3,'rgba(170,228,255,.55)');Kf.schein(x,ax,ay,12,'#9fe4ff',0.9);x.translate(ax,ay);x.rotate(w);x.fillStyle='#f0fcff';x.beginPath();x.moveTo(8,0);x.lineTo(-3,-3);x.lineTo(-6,0);x.lineTo(-3,3);x.fill();}
      else{Kf.schein(x,z.x,z.y,18,'#9fe4ff',0.8);for(let i=0;i<6;i++){const v=i*1.047+0.3;linie(z.x+Math.cos(v)*3,z.y+Math.sin(v)*3,z.x+Math.cos(v)*(6+6*t),z.y+Math.sin(v)*(6+6*t),1.7,'#e8f9ff');}}}
    else if(G.heil){const q=Math.min(1,t*2),ax=p.x+dx*q,ay=oy+dy*q-Math.sin(q*3.14)*12;if(q<1){Kf.schein(x,ax,ay,13,'#ffd9a0',1);x.fillStyle='#fff6e0';x.beginPath();x.arc(ax,ay,2.6,0,7);x.fill();}
      else{Kf.schein(x,z.x,z.y,20,'#ffc6ea',0.8);stern(8*(0.6+t*0.5),4,'#fff1fa');}}
    else{linie(p.x,oy,z.x,z.y,2.5,H?H.farbe:colorOf(z.j));Bild.zeichne(x,'kp_zap',z.x,z.y,20,20);}
    x.restore();},
  // Gezackter Blitz, zittert je Bild (im Ruhe-Modus fest)
  blitzLinie(x,ax,ay,bx,by,nx,ny,jetzt,d,f){const k=this.ruhig()?1:Math.floor(jetzt/45),P=[[ax,ay]];for(let i=1;i<6;i++){const t=i/6,o=(((k*7+i*13)%9)-4)*1.5;P.push([ax+(bx-ax)*t+nx*o,ay+(by-ay)*t+ny*o]);}P.push([bx,by]);
    [[d*3,f+'55'],[d,f],[d*0.45,'#ffffff']].forEach(([b,c])=>{x.strokeStyle=c;x.lineWidth=b;x.beginPath();P.forEach((q,i)=>i?x.lineTo(q[0],q[1]):x.moveTo(q[0],q[1]));x.stroke();});},
  // Heilung: grünes Plus steigt über dem geheilten Helden auf (auch Selbstheilung)
  zeichneHeil(x,jetzt){const st=this.st;this.heile=(this.heile||[]).filter(h=>jetzt-h.t<700);
    this.heile.forEach(h=>{const q=st.w[h.an];if(!q||q.x==null)return;const a=(jetzt-h.t)/700,y=q.y-KP_WR-16-a*10,c=4;
      x.save();x.globalAlpha=1-a*a;x.strokeStyle='rgba(7,11,24,.8)';x.lineWidth=5;x.lineCap='round';
      x.beginPath();x.moveTo(q.x-c,y);x.lineTo(q.x+c,y);x.moveTo(q.x,y-c);x.lineTo(q.x,y+c);x.stroke();
      x.strokeStyle='#3ddc97';x.lineWidth=2.6;x.beginPath();x.moveTo(q.x-c,y);x.lineTo(q.x+c,y);x.moveTo(q.x,y-c);x.lineTo(q.x,y+c);x.stroke();x.restore();});},
  // Ring des Ausholens (Z67): füllt sich ruhig im Uhrzeigersinn; ab zwei Dritteln zeigt ein dünner Kreis die Reichweite des Hiebs
  zeichneRing(x,s){const q=kpSwingQ(s);if(!(q>0.05)||s.k==='n')return;const boss=s.typ==='b',r=kpHiebWeite(s)-KP_WR,W=boss?(s.klein?24:32):kpHiebTyp(s).r+5;
    x.save();x.globalAlpha=0.25+0.75*q;x.fillStyle='rgba(255,120,70,'+(boss?0.2:0.16)+')';x.beginPath();x.arc(s.x,s.y,r*Math.min(1,q*1.02),0,7);x.fill();                       // Gefahr wächst von innen bis zur Reichweite
    x.strokeStyle='rgba(255,196,150,.9)';x.lineWidth=boss?3:1.8;x.lineCap='round';x.beginPath();x.arc(s.x,s.y,W,-Math.PI/2,-Math.PI/2+q*Math.PI*2);x.stroke();
    if(q>0.5){x.globalAlpha=Math.min(1,(q-0.5)*2.4)*0.9;x.lineWidth=boss?1.8:1.1;x.setLineDash(boss?[6,5]:[3,4]);x.beginPath();x.arc(s.x,s.y,r,0,7);x.stroke();}
    x.restore();},
  // Liegt der Kristall außerhalb der Sicht (Folgekamera), zeigt ein goldener Pfeil am Rand zu ihm (Plan CP 3)
  zeichneKristallPfeil(x){const [fx,fy]=this.zuSicht(KP_W/2,KP_H/2);if(fx>0.04&&fx<0.96&&fy>0.06&&fy<0.94)return;
    const sx=Math.max(0.05,Math.min(0.95,fx))*KP_W,sy=Math.max(0.08,Math.min(0.92,fy))*KP_H,w=Math.atan2(fy*KP_H-sy,fx*KP_W-sx);
    x.save();x.translate(sx,sy);x.rotate(w);x.fillStyle='#ffd84a';x.strokeStyle='rgba(7,11,24,.85)';x.lineWidth=1.8;
    x.beginPath();x.moveTo(12,0);x.lineTo(-7,-9);x.lineTo(-3,0);x.lineTo(-7,9);x.closePath();x.fill();x.stroke();x.restore();},
  zeichneNacht(x){
    const st=this.st,r=kpR(st),R=[r[0]-24,r[1]-24],NW=r[2]-r[0]+48,NH=r[3]-r[1]+48;if(!this.nebel)this.nebel=document.createElement('canvas');
    if(this.nebel.width!==NW/2||this.nebel.height!==NH/2){this.nebel.width=NW/2;this.nebel.height=NH/2;}   // halbe Auflösung: der Nebel ist weich
    const n=this.nebel.getContext('2d');n.setTransform(1,0,0,1,0,0);n.globalCompositeOperation='source-over';n.clearRect(0,0,NW/2,NH/2);n.fillStyle='rgba(4,6,16,.78)';n.fillRect(0,0,NW/2,NH/2);
    n.setTransform(0.5,0,0,0.5,-R[0]/2,-R[1]/2);   // Löcher in Weltkoordinaten
    n.globalCompositeOperation='destination-out';
    const loch=(px,py,r)=>{const g=n.createRadialGradient(px,py,r*0.55,px,py,r);g.addColorStop(0,'rgba(0,0,0,1)');g.addColorStop(1,'rgba(0,0,0,0)');n.fillStyle=g;n.beginPath();n.arc(px,py,r,0,7);n.fill();};
    for(const j in st.w){const p=st.w[j];if(p.x!=null&&!(p.tot>0))loch(p.x,p.y,150);}
    loch(KP_W/2,KP_H/2,60);
    x.drawImage(this.nebel,R[0],R[1],NW,NH);
  },
  zeichneFx(x,jetzt){
    const st=this.st,dauer=e=>e[0]==='fx'&&KP_FX_LANG[e[2]]||450,cx=KP_W/2,cy=KP_H/2;this.fx=this.fx.filter(f=>jetzt-f.t<dauer(f.e));
    this.fx.forEach(({e,t:t0})=>{const t=Math.max(0,(jetzt-t0)/dauer(e)),a=1-t,p=st.w[e[1]],H=p&&p.held&&KP_HELDEN[p.held],farbe=H?H.farbe:'#ffffff',raus=Ease.raus(t);
      x.save();x.globalAlpha=Math.max(0,Math.min(1,a*1.4));x.lineCap='round';x.lineJoin='round';
      const welle=(a0,b0,r,f,d)=>{x.strokeStyle=f;x.lineWidth=Math.max(0.6,d*a);x.beginPath();x.arc(a0,b0,Math.max(0.1,r*raus),0,7);x.stroke();};
      if(e[0]==='blitz'){this.blitzLinie(x,e[2]+10,e[3]-120,e[2],e[3],1,0,jetzt,2.4,'#fff08a');Kf.schein(x,e[2],e[3],30,'#fff08a',0.9);welle(e[2],e[3]+4,18,'#fff6c0',2);}
      else if(e[0]==='kblitz'){const dx=e[1]-cx,dy=e[2]-cy+34,d=Math.hypot(dx,dy)||1;this.blitzLinie(x,cx,cy-34,e[1],e[2],-dy/d,dx/d,jetzt,2,'#d0a8ff');Kf.schein(x,e[1],e[2],20,'#c79bff',0.9);}
      else if(e[0]==='gheil'){x.fillStyle='rgba(125,255,176,.12)';x.beginPath();x.arc(e[1],e[2],e[3]*raus,0,7);x.fill();welle(e[1],e[2],e[3],'#7dffb0',3);}
      else if(e[0]==='trommel'){welle(e[1],e[2],e[3],'#ffb35c',4);}
      else if(e[0]==='spuck'){const q=Math.min(1,t*1.3),ax=e[1]+(e[3]-e[1])*q,ay=e[2]+(e[4]-e[2])*q-Math.sin(q*3.1416)*26;if(q<1){x.fillStyle='rgba(6,3,20,.4)';x.beginPath();x.ellipse(e[1]+(e[3]-e[1])*q,e[2]+(e[4]-e[2])*q,5,2.4,0,0,7);x.fill();Kf.schein(x,ax,ay,12,'#c8f060',0.6);x.fillStyle='#b8dc2c';x.strokeStyle='#4d6a08';x.lineWidth=1;x.beginPath();x.arc(ax,ay,4.6,0,7);x.fill();x.stroke();}
        else{x.fillStyle='#b8dc2c';for(let i=0;i<7;i++){const v=i*0.9;x.beginPath();x.arc(e[3]+Math.cos(v)*14*raus,e[4]+Math.sin(v)*9*raus,2.6*a+0.8,0,7);x.fill();}}}
      else if(e[0]==='weicht'){for(let i=0;i<3;i++){x.globalAlpha=a*(0.18+i*0.14);const q=i/3;Kf.male(x,Kf.gegner('a'),3,e[1]+(e[3]-e[1])*q,e[2]+(e[4]-e[2])*q-Math.sin(q*3.14)*8,1);}}
      else if(e[0]==='wurf'){welle(e[1],e[2],30,'#8fe05a',4);}
      else if(e[0]==='fx'){const id=e[2],X=e[3],Y=e[4];
        if(id==='funkenwurf'){const r=e[5];Kf.schein(x,X,Y,r*1.5,'#ff8a2a',0.95);x.fillStyle='rgba(255,214,120,'+(0.75*a).toFixed(2)+')';x.beginPath();x.arc(X,Y,r*(0.4+0.6*raus),0,7);x.fill();welle(X,Y,r*1.12,'#ff7a2a',6);}
        else if(id==='funkenregen'){const r=e[5];Kf.schein(x,X,Y,r*1.25,'#ff6a1e',0.8);welle(X,Y,r,'#ffb45c',7);welle(X,Y,r*0.6,'#fff0b0',4);for(let i=0;i<16;i++){const v=i*2.4,q=r*(0.2+((i*0.37)%0.8)),f=(t*2+i*0.13)%1,ax=X+Math.cos(v)*q,ay=Y+Math.sin(v)*q;x.strokeStyle=i%2?'#ffd27a':'#ff8a3c';x.lineWidth=2.2;x.beginPath();x.moveTo(ax+10*(1-f),ay-60*(1-f));x.lineTo(ax+16*(1-f),ay-78*(1-f));x.stroke();}}
        else if(id==='gluehen'){Kf.schein(x,X,Y,38,'#ff7a1e',0.9);welle(X,Y,26,'#ffc070',4);}
        else if(id==='frostlanze'){const ax=e[5],ay=e[6],dx=X-ax,dy=Y-ay,l=Math.hypot(dx,dy)||1,q=Math.min(1,t*3);x.strokeStyle='rgba(150,222,255,.45)';x.lineWidth=16*a;x.beginPath();x.moveTo(ax,ay);x.lineTo(ax+dx*q,ay+dy*q);x.stroke();
          for(let i=1;i<=9;i++){const k=i/9;if(k>q)break;const h=(9+(i%3)*5)*Math.min(1,a*2),s=(i%2?1:-1)*3,mx=ax+dx*k-dy/l*s,my=ay+dy*k+dx/l*s;x.fillStyle=i%2?'#e8faff':'#9fe0ff';x.strokeStyle='#2f78b0';x.lineWidth=0.8;x.beginPath();x.moveTo(mx-3.4,my+3);x.lineTo(mx+(i%2?1.5:-1.5),my-h);x.lineTo(mx+3.4,my+3);x.closePath();x.fill();x.stroke();}}
        else if(id==='kettenblitz'){const P=e[3];for(let i=1;i<P.length;i++){const dx=P[i][0]-P[i-1][0],dy=P[i][1]-P[i-1][1],d=Math.hypot(dx,dy)||1;this.blitzLinie(x,P[i-1][0],P[i-1][1],P[i][0],P[i][1],-dy/d,dx/d,jetzt+i*60,2.8,'#ffe066');Kf.schein(x,P[i][0],P[i][1],20,'#ffe066',0.8);}}
        else if(id==='sprung'){for(let i=0;i<4;i++){x.globalAlpha=a*(0.15+i*0.13);const q=i/4;Kf.male(x,Kf.held(p&&p.held||'kette',colorOf(e[1])),1,e[5]+(X-e[5])*q,e[6]+(Y-e[6])*q-Math.sin(q*3.14)*18,1,X<e[5]);}x.globalAlpha=a;welle(X,Y+6,22,'#ffe9a0',4);}
        else if(id==='grossfrost'){const R=kpR(st),r=Math.hypot(R[2]-R[0],R[3]-R[1])*0.6;x.fillStyle='rgba(180,232,255,'+(0.26*a).toFixed(3)+')';x.fillRect(R[0]-24,R[1]-24,R[2]-R[0]+48,R[3]-R[1]+48);welle(X,Y,r,'#e6f8ff',14);welle(X,Y,r*0.8,'#9fdcff',6);
          for(let i=0;i<14;i++){const v=i*2.4,q=r*(0.12+((i*0.29)%0.75)),ax=X+Math.cos(v)*q,ay=Y+Math.sin(v)*q+t*18;x.strokeStyle='#f4fcff';x.lineWidth=1.4;for(let k=0;k<3;k++){const w=k*1.047+t*2;x.beginPath();x.moveTo(ax-Math.cos(w)*6,ay-Math.sin(w)*6);x.lineTo(ax+Math.cos(w)*6,ay+Math.sin(w)*6);x.stroke();}}}
        else if(id==='eisfeld'){welle(X,Y,e[5],'#d8f4ff',5);}
        else if(id==='gewitter'){Kf.schein(x,X,Y,50,'#fff08a',0.8);welle(X,Y,46,'#ffe066',5);}
        else if(id==='schildstoss'){for(let i=0;i<3;i++)welle(X,Y,e[5]*(1.15-i*0.24),i?'#b8c4ff':'#ffffff',6-i*1.5);}
        else if(id==='bollwerk'){welle(X,Y,e[5]*1.05,'#dfe4ff',8);}
        else if(id==='kristallschild'){Kf.schein(x,cx,cy,80,'#8fe6ff',0.9);welle(cx,cy,62,'#d8f6ff',6);}
        else if(id==='licht'){const r=e[5];Kf.schein(x,X,Y,r*1.1,'#ffe9a0',0.75);welle(X,Y,r,'#fff3c8',4);for(let i=0;i<9;i++){const v=i*2.4,q=r*((i*0.31)%0.85),ax=X+Math.cos(v)*q,ay=Y+Math.sin(v)*q*0.8-raus*24;x.fillStyle='#fff7d8';x.beginPath();x.arc(ax,ay,2.2*a+0.4,0,7);x.fill();}}
        else if(id==='goldglanz'){Kf.schein(x,X,Y,46,'#ffd84a',0.9);for(let i=0;i<9;i++){const v=i*0.698,q=30*raus,ax=X+Math.cos(v)*q,ay=Y+Math.sin(v)*q*0.6-Math.sin(t*3.14)*22;x.fillStyle='#ffd84a';x.strokeStyle='#8a5a10';x.lineWidth=0.8;x.beginPath();x.ellipse(ax,ay,3.4*Math.abs(Math.cos(t*9+i))+0.6,3.6,0,0,7);x.fill();x.stroke();}}
        else if(id==='leuchtturm'){Kf.schein(x,X,Y,70,'#ffe9a0',0.8);welle(X,Y,e[5],'#ffe9a0',6);}
        else{x.fillStyle=farbe;welle(X,Y,e[5]||30,farbe,4);}}
      x.restore();});
  },
  // Liegende Wirkungen am Boden: Eisfeld, Bollwerk, Landestelle des Spuckers
  zeichneZonen(x,jetzt){const ruhig=this.ruhig();this.st.zonen.forEach(z=>{const [art,a,b,r]=z;
    if(art==='spuck'){const q=ruhig?0.8:0.6+0.4*Math.sin(jetzt/70);x.save();x.fillStyle='rgba(170,220,40,.24)';x.beginPath();x.arc(a,b,r,0,7);x.fill();x.strokeStyle='#d2f060';x.globalAlpha=q;x.lineWidth=2.2;x.beginPath();x.arc(a,b,r,0,7);x.stroke();x.lineWidth=1.4;x.beginPath();x.moveTo(a-5,b);x.lineTo(a+5,b);x.moveTo(a,b-5);x.lineTo(a,b+5);x.stroke();x.restore();return;}
    if(art==='eis')Kf.setze(x,Kf.bild('eisfeld'+r,2*r+12,x=>{const zf=kfZufall(91);x.beginPath();for(let i=0;i<=22;i++){const w=i/22*6.283,q=r*(0.95+(i%2)*0.06);x[i?'lineTo':'moveTo'](Math.cos(w)*q,Math.sin(w)*q);}x.closePath();const g=x.createRadialGradient(0,0,r*0.1,0,0,r);g.addColorStop(0,'rgba(214,244,255,.5)');g.addColorStop(1,'rgba(110,190,240,.34)');x.fillStyle=g;x.fill();x.strokeStyle='rgba(226,248,255,.85)';x.lineWidth=1.6;x.stroke();
        x.strokeStyle='rgba(255,255,255,.4)';x.lineWidth=0.8;for(let i=0;i<7;i++){let a=(zf()-0.5)*r,b=(zf()-0.5)*r;x.beginPath();x.moveTo(a,b);for(let k=0;k<3;k++){a+=(zf()-0.5)*r*0.5;b+=(zf()-0.5)*r*0.5;x.lineTo(a,b);}x.stroke();}
        for(let i=0;i<9;i++){const w=i*0.698,a=Math.cos(w)*r*0.86,b=Math.sin(w)*r*0.86,h=6+(i%3)*3;x.fillStyle=i%2?'#e8faff':'#a6e0ff';x.beginPath();x.moveTo(a-2.6,b+2);x.lineTo(a,b-h);x.lineTo(a+2.6,b+2);x.fill();}}),a,b,2*r+12);
    else Kf.setze(x,Kf.bild('bollwerk'+r,2*r+24,x=>{x.fillStyle='rgba(150,164,240,.13)';x.beginPath();x.arc(0,0,r,0,7);x.fill();const n=Math.round(r*0.34);for(let i=0;i<n;i++){const w=-1.571+i/n*6.283,a=Math.cos(w)*r,b=Math.sin(w)*r;x.save();x.translate(a,b);kfForm(x,kfPoly([-5,4],[-5.4,-6],[-2,-9-(i%2)*2],[3,-8],[5.4,-5],[5,4]),'#9aa4d6',{lw:0.7});x.restore();}}),a,b,2*r+24);});
    if(this.st.buff&&this.st.buff.leucht>0){const st=this.st;for(const j in st.w){const p=st.w[j];if(p.held==='laterne'&&!(p.tot>0)&&p.x!=null){x.save();x.translate(p.x,p.y);x.rotate(ruhig?0.6:jetzt/900);x.fillStyle='rgba(255,233,160,.16)';[0,3.1416].forEach(w=>{x.beginPath();x.moveTo(0,0);x.arc(0,0,120,w-0.22,w+0.22);x.closePath();x.fill();});x.restore();}if(p.x!=null&&!(p.tot>0))Kf.schein(x,p.x,p.y,26,'#ffe9a0',0.45);}}},
  // Wirkkreise der Gegner: h Schutz, y Heilung, d Trommler (Schläge laufen nach außen), w Hexer (drehende Runen, bremst Helden)
  zeichneWirkung(x,jetzt){const ruhig=this.ruhig();for(const s of this.st.s){const a=s.k;if(a!=='h'&&a!=='y'&&a!=='d'&&a!=='w')continue;const T=KP_HTYPEN[a];if(!T)continue;
    if(a==='h'){const r=T.schutz;Kf.setze(x,Kf.bild('kreish'+r,2*r+4,x=>{x.fillStyle='rgba(110,170,255,.1)';x.strokeStyle='rgba(140,196,255,.38)';x.lineWidth=1;x.beginPath();x.arc(0,0,r,0,7);x.fill();x.stroke();}),s.x,s.y,2*r+4);}
    else if(a==='y'){const r=T.heilR;Kf.setze(x,Kf.bild('kreisy'+r,2*r+4,x=>{x.strokeStyle='rgba(125,255,176,.3)';x.lineWidth=1;x.setLineDash([2,5]);x.beginPath();x.arc(0,0,r,0,7);x.stroke();}),s.x,s.y,2*r+4);}
    else if(a==='d'){const r=T.trommel,q=ruhig?0.7:(jetzt/620)%1;x.fillStyle='rgba(255,150,60,.09)';x.strokeStyle='rgba(255,170,90,.5)';x.lineWidth=1.2;x.beginPath();x.arc(s.x,s.y,r,0,7);x.fill();x.stroke();
      [q,(q+0.5)%1].forEach((k,i)=>{x.globalAlpha=(1-k)*(i?0.5:0.9);x.strokeStyle='#ffb35c';x.lineWidth=i?1.6:3;x.beginPath();x.arc(s.x,s.y+4,8+k*(r-8),0,7);x.stroke();});x.globalAlpha=1;}
    else{const r=T.fluch;x.save();x.translate(s.x,s.y);x.fillStyle='rgba(150,70,240,.17)';x.beginPath();x.arc(0,0,r,0,7);x.fill();if(!ruhig)x.rotate(jetzt/2600);const c=Kf.bild('hexkreis'+r,2*r+10,x=>{x.strokeStyle='#c08aff';x.lineWidth=2;x.beginPath();x.arc(0,0,r-1,0,7);x.stroke();x.lineWidth=1;x.beginPath();x.arc(0,0,r-10,0,7);x.stroke();
        x.lineWidth=1.3;x.strokeStyle='#7dffcf';for(let i=0;i<10;i++){x.save();x.rotate(i*0.628);x.translate(0,-(r-5.5));x.beginPath();[[[-2.4,2.4],[0,-2.6],[2.4,2.4]],[[-2,-2.4],[2,-2.4],[-2,2.4],[2,2.4]],[[0,-2.8],[0,2.8],[2.4,0]]][i%3].forEach(([a,b],q)=>q?x.lineTo(a,b):x.moveTo(a,b));x.stroke();x.restore();}});Kf.setze(x,c,0,0,2*r+10);x.restore();}}
    // Wer im Hexenkreis steht, trägt sein Zeichen: langsamere Angriffe
    const W=KP_HTYPEN.w;if(W)for(const j in this.st.w){const p=this.st.w[j];if(p.x==null||p.tot>0)continue;if(this.st.s.some(s=>s.k==='w'&&Math.hypot(s.x-p.x,s.y-p.y)<W.fluch)){Kf.schein(x,p.x,p.y+4,22,'#a050ff',0.8);}}},
  // Geplatzte Gegner: Tropfen in der Farbe der Art, flache Pfütze
  zeichnePlatzer(x,jetzt){this.platzer=(this.platzer||[]).filter(o=>jetzt-o.t<380);this.platzer.forEach(o=>{const t=(jetzt-o.t)/380,r=Ease.raus(t);x.globalAlpha=1-t*t;x.fillStyle=o.f;const g=o.g||1;x.beginPath();x.ellipse(o.x,o.y+7*g,(7+7*r)*g,(3+2.6*r)*g,0,0,7);x.fill();
      for(let i=0;i<6;i++){const w=i*1.047+o.x,q=(6+15*r)*g;x.beginPath();x.arc(o.x+Math.cos(w)*q,o.y+Math.sin(w)*q*0.7-Math.sin(t*3.14)*9*g,(3.1*(1-t)+0.5)*g,0,7);x.fill();}});
    this.muenzen=(this.muenzen||[]).filter(o=>jetzt-o.t<460);this.muenzen.forEach(o=>{const p=this.st.w[o.j];if(!p||p.x==null)return;const t=(jetzt-o.t)/460,q=t*t,a=o.x+(p.x-o.x)*q,b=o.y+(p.y-6-o.y)*q-Math.sin(t*3.14)*16;x.globalAlpha=1;x.fillStyle='#ffd84a';x.strokeStyle='#7a4c08';x.lineWidth=0.8;x.beginPath();x.ellipse(a,b,2.7*Math.abs(Math.cos(t*10))+0.5,2.8,0,0,7);x.fill();x.stroke();});
    x.globalAlpha=1;},
  // Held: Fußring in Spielerfarbe, darüber die Figur; Schritt aus der Bewegung, Hieb aus dem letzten Treffer
  zeichneHeld(x,j,p,jetzt){const st=this.st,f=colorOf(j),H=p.held&&KP_HELDEN[p.held],ich=j===myJid;x.globalAlpha=1;
    if(st.held&&p.tot>0){x.globalAlpha=0.5;x.save();x.translate(p.x,p.y+4);x.rotate(-1.45);Kf.male(x,Kf.held(p.held||'schmied',f),7,0,-4,0.9);x.restore();x.globalAlpha=1;       // erschöpft: liegt, Sekunden darüber
      const t=String(Math.ceil(p.tot/60));x.font='800 13px system-ui';x.textAlign='center';x.lineJoin='round';x.lineWidth=3.4;x.strokeStyle='rgba(12,6,30,.9)';x.strokeText(t,p.x,p.y+4);x.fillStyle='#fff';x.fillText(t,p.x,p.y+4);return;}
    const G=(this.gang=this.gang||{}),g=G[j]||(G[j]={x:p.x,y:p.y,t:0,li:false});
    const d=Math.hypot(p.x-g.x,p.y-g.y);if(d>0.12){g.t=jetzt;if(Math.abs(p.x-g.x)>0.08)g.li=p.x<g.x;}g.x=p.x;g.y=p.y;
    let z=null;for(const o of this.zaps)if(o.j===j&&!(o.n>0))z=o;if(z)g.li=z.x<p.x;
    const nr=z?4+Math.max(0,Math.min(2,Math.floor((jetzt-z.t)/70))):jetzt-g.t<120?Math.floor(jetzt/95)%4:Math.floor(jetzt/160)%19===0?7:0;
    if(p.glueh>0){Kf.schein(x,p.x,p.y,30,'#ff7a1e',0.8);if(!this.ruhig())for(let i=0;i<5;i++){const u=(jetzt/420+i*0.21)%1;x.globalAlpha=1-u;x.fillStyle=i%2?'#ffd27a':'#ff8a3c';x.beginPath();x.arc(p.x+Math.sin(i*2.4)*10,p.y+6-u*26,2.4*(1-u)+0.5,0,7);x.fill();}x.globalAlpha=1;}
    if(ich)Kf.schein(x,p.x,p.y+4,24,'#ffffff',0.5);
    x.lineWidth=ich?2.6:1.8;x.strokeStyle=f;x.fillStyle=ich?'rgba(255,255,255,.26)':'rgba(10,6,30,.3)';x.beginPath();x.ellipse(p.x,p.y+8,KP_WR+2,(KP_WR+2)*0.52,0,0,7);x.fill();x.stroke();
    let hb=null;for(const h of this.hiebe||[])if(h.j===j&&jetzt-h.t<600)hb=h;const a=hb?jetzt-hb.t:1e9,st0=a<160&&!this.ruhig()?1-a/160:0;
    if(a>=160&&a<600&&Math.floor(a/90)%2)x.globalAlpha=0.6;                                              // Schonzeit: blinkt
    const c=Kf.held(p.held||'schmied',f);Kf.male(x,c,nr,p.x,p.y,1,g.li,1+st0*0.22,1-st0*0.2);
    if(a<160){x.save();x.globalCompositeOperation='lighter';x.globalAlpha=0.85*(1-a/160);Kf.male(x,c,nr,p.x,p.y,1,g.li,1+st0*0.22,1-st0*0.2);x.restore();}
    x.globalAlpha=1;
    if(H){const lm=p.lpm||kpLpMax(p),q=Math.max(0,Math.min(1,p.lp/lm)),y=p.y-28;x.fillStyle='rgba(12,6,30,.85)';x.fillRect(p.x-13,y-1,26,5);x.fillStyle=q>0.5?'#3ddc97':q>0.25?'#ffd84a':'#ff7a5a';x.fillRect(p.x-12,y,24*q,3);
      x.fillStyle='rgba(12,6,30,.9)';x.beginPath();x.arc(p.x+16.5,y+1.5,5,0,7);x.fill();x.fillStyle='#ffe7a0';x.font='800 7.5px system-ui';x.textAlign='center';x.fillText(p.stufe,p.x+16.5,y+4.2);}
    if(p.krone&&this.krone)this.krone(x,p.x,p.y-37,6);
    if(ich){const ay=p.y-35-(p.krone?10:0);x.fillStyle='#fff';x.beginPath();x.moveTo(p.x,ay+3);x.lineTo(p.x-5,ay-3);x.lineTo(p.x+5,ay-3);x.fill();   // „Du“-Pfeil
      x.font='800 9px system-ui';x.textAlign='center';x.lineJoin='round';x.lineWidth=2.6;x.strokeStyle='rgba(12,6,30,.8)';x.strokeText('Du',p.x,ay-5);x.fillText('Du',p.x,ay-5);}},
  bossArt(){const st=this.st,L=st.L,d=L.wellen&&L.wellen[Math.min(st.welle,L.wellen.length)-1],n=d&&d.boss&&d.boss.name;return /Spalter/.test(n)?'mutter':/Schatten/.test(n)?'schatten':'glibber';},
  zeichneGegner(x,s,jetzt){
    if(this.zeichnePruefer&&this.zeichnePruefer(x,s))return;   // koop_altar_bild.js
    const a=kpArt(s),boss=s.typ==='b',nr=Math.floor(jetzt/(a==='f'||a==='a'?60:a==='d'?78:110)+s.x*0.1);let li=s.x>KP_W/2,tr=0;
    if(this.treff.length)for(const o of this.treff)if(Math.abs(o.x-s.x)<8&&Math.abs(o.y-s.y)<8)tr=Math.max(tr,1-(jetzt-o.t)/130);
    const balken=(b,y,f)=>{const q=Math.max(0,s.hp)/s.max;x.fillStyle='rgba(12,6,30,.8)';x.fillRect(s.x-b/2-0.8,y-0.8,b+1.6,4.4);x.fillStyle=f;x.fillRect(s.x-b/2,y,b*q,2.8);};
    let c,g=1,y=s.y;
    if(boss){c=Kf.boss(this.bossArt());g=s.klein?0.62:1;y=s.y-6*g;li=false;}
    else if(a==='g'){c=Kf.gegner(this.eis0===s?'gkopf':'g');g=1.1;li=false;}
    else{c=Kf.gegner(a);
      if(a==='x'){let hz=null,bd=KP_HTYPEN.x.ziel;for(const j in this.st.w){const p=this.st.w[j];if(p.x==null||p.tot>0||!p.held)continue;const d=Math.hypot(p.x-s.x,p.y-s.y);if(d<bd){bd=d;hz=p;}}   // Spucker: Rüssel zum Ziel, Strich zeigt die Bahn
        const dK=Math.hypot(s.x-KP_W/2,s.y-KP_H/2),Z=hz||(dK<=KP_HTYPEN.x.fern+3?{x:KP_W/2,y:KP_H/2}:null);if(hz)li=hz.x<s.x;
        if(Z){x.save();x.globalAlpha=hz?0.4:this.ruhig()?0.7:0.45+0.25*Math.sin(jetzt/180);x.strokeStyle='#d2f060';x.lineWidth=1.5;x.setLineDash([3,6]);x.beginPath();x.moveTo(s.x,s.y);x.lineTo(Z.x,Z.y);x.stroke();x.restore();}}}
    // Auftritt: am Rand treten sie aus dem Dunkel (nur aus der Lage gerechnet, damit es beim Gast gleich aussieht)
    const R=kpR(this.st),rand=Math.min(s.x-R[0],R[2]-s.x,s.y-R[1],R[3]-s.y),al=boss?1:Math.max(0.3,Math.min(1,(rand+4)/20)),sq=this.ruhig()?0:tr;
    if(al<1)x.globalAlpha=al;
    const schild=s.blick!=null,vorn=schild&&Math.sin(s.blick)>-0.25;if(schild){if(!vorn)this.zeichneSchild(x,s);else this.zeichneRuecken(x,s,jetzt);}
    if(sq>0)Kf.male(x,c,nr,s.x,y,g,li,1+sq*0.2,1-sq*0.18);else Kf.male(x,c,nr,s.x,y,g,li);
    if(tr>0){x.save();x.globalCompositeOperation='lighter';x.globalAlpha=tr*0.85;Kf.male(x,c,nr,s.x,y,g,li,1+sq*0.2,1-sq*0.18);x.restore();}
    if(schild){if(vorn)this.zeichneSchild(x,s);else this.zeichneRuecken(x,s,jetzt);}
    if(s.eis>0)Kf.setze(x,Kf.bild('eisblock',36,x=>{x.fillStyle='rgba(176,228,255,.55)';x.strokeStyle='rgba(240,252,255,.95)';x.lineWidth=1.2;x.beginPath();[[-12,8],[-13,-4],[-6,-13],[5,-14],[13,-5],[12,9],[2,12]].forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b));x.closePath();x.fill();x.stroke();x.fillStyle='rgba(255,255,255,.65)';x.beginPath();x.moveTo(-9,-3);x.lineTo(-4,-10);x.lineTo(-2,-9);x.lineTo(-7,1);x.fill();}),s.x,s.y,boss?86*g:36);
    else if(s.frost>0){x.strokeStyle='rgba(190,234,255,.95)';x.lineWidth=1.5;for(let i=0;i<3;i++){const v=i*2.09+s.x,q=boss?26:10;x.beginPath();x.moveTo(s.x+Math.cos(v)*q-2.4,s.y+Math.sin(v)*q);x.lineTo(s.x+Math.cos(v)*q+2.4,s.y+Math.sin(v)*q);x.moveTo(s.x+Math.cos(v)*q,s.y+Math.sin(v)*q-2.4);x.lineTo(s.x+Math.cos(v)*q,s.y+Math.sin(v)*q+2.4);x.stroke();}}
    if(boss?s.klein:s.max>4&&s.hp<s.max)balken(boss?40:a==='g'?20:18,s.y+(boss?18:12),boss||a==='g'?'#ffb23e':'#ff8f6a');
    x.globalAlpha=1;
  },
});
