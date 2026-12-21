/* ═ Kristallwacht · Zeichnen (Datei 8 von 8, Reihenfolge in build.py JS_ORDER). Feld, Kamera, Kristall, Gegner, Helden, Effekte, Nacht (Methoden an gKoop).
   Braucht DOM und Netz. Node-Proben lesen alle Teile über _tests/_koop_quelle.js. */
Object.assign(gKoop,{
  // Phase 3: freies Feld. Felsen, Tore (offen leuchtend, zu als dunkler Bogen) und die Wirkkreise der Kristall-Aufwertungen
  zeichneFeld(x){
    const st=this.st,L=st.L;
    x.save();
    (st.felsAlle||L.fels||[]).forEach(([fx,fy,fb,fh])=>{x.fillStyle='#2a2540';x.strokeStyle='rgba(170,160,210,.45)';x.lineWidth=2;
      x.beginPath();if(x.roundRect)x.roundRect(fx+1,fy+1,fb-2,fh-2,6);else x.rect(fx+1,fy+1,fb-2,fh-2);x.fill();x.stroke();
      // B2: Facetten, damit Felsen nicht wie Tasten wirken (Licht oben links, Schatten unten rechts, ein Riss)
      x.fillStyle='rgba(255,255,255,.10)';x.beginPath();x.moveTo(fx+3,fy+3);x.lineTo(fx+fb*0.7,fy+3);x.lineTo(fx+fb*0.35,fy+fh*0.55);x.lineTo(fx+3,fy+fh*0.6);x.fill();
      x.fillStyle='rgba(0,0,0,.28)';x.beginPath();x.moveTo(fx+fb-3,fy+fh*0.3);x.lineTo(fx+fb-3,fy+fh-3);x.lineTo(fx+fb*0.3,fy+fh-3);x.lineTo(fx+fb*0.6,fy+fh*0.6);x.fill();
      x.strokeStyle='rgba(20,16,36,.7)';x.lineWidth=1.2;x.beginPath();x.moveTo(fx+fb*0.35,fy+fh*0.55);x.lineTo(fx+fb*0.6,fy+fh*0.6);x.lineTo(fx+fb*0.72,fy+fh*0.85);x.stroke();});
    // Tore werden nicht gezeichnet (Zero 16.12.: „die position der tore wird nicht angezeigt, man weiß als spieler nie
    // von welcher richtung die gegner kommen“). Die Gegner erscheinen einfach am Rand.
    const aura=[['kaelte','rgba(150,220,255,'],['quelle','rgba(61,220,151,'],['blitz','rgba(180,147,255,']];
    aura.forEach(([id,f])=>{if(!(st.aufw&&st.aufw[id]))return;const A=KP_AUFW[id],r=Array.isArray(A.r)?A.r[Math.min(A.r.length,st.aufw[id])-1]:A.r;
      x.fillStyle=f+'.05)';x.strokeStyle=f+'.4)';x.lineWidth=1.5;x.setLineDash([2,6]);x.beginPath();x.arc(KP_W/2,KP_H/2,r,0,7);x.fill();x.stroke();x.setLineDash([]);});
    x.restore();
  },
  zeichne(){
    const cv=$('kp-cv'),x=cv.getContext('2d'),st=this.st;if(!st)return;
    this.schaerfe(cv,x);
    if(!isHost)for(const j in st.w){const q=st.w[j];if(q.zx!=null){q.x+=(q.zx-q.x)*0.4;q.y+=(q.zy-q.y)*0.4;}}
    x.save();Saft.ruckAnwenden(x);
    const g=x.createRadialGradient(KP_W/2,KP_H/2,10,KP_W/2,KP_H/2,300*Math.max(1,(kpR(st)[2]-kpR(st)[0])/KP_W));   // Schein wächst mit dem Feldg.addColorStop(0,'#1a1440');g.addColorStop(1,'#070b18');
    const R=kpR(st),RW=R[2]-R[0],RH=R[3]-R[1];
    if(st.ph>1){x.fillStyle='#05070f';x.fillRect(R[0]-400,R[1]-400,RW+800,RH+800);}   // außerhalb des Feldes (Rand der Sicht)
    x.fillStyle=g;x.fillRect(R[0]-(st.ph>1?0:20),R[1]-(st.ph>1?0:20),RW+(st.ph>1?0:40),RH+(st.ph>1?0:40));
    x.save();x.translate(R[0],R[1]);Bild.flaeche(x,'kp_boden',RW,RH);x.restore();
    if(st.ph>1){x.strokeStyle='rgba(170,160,210,.35)';x.lineWidth=3;x.strokeRect(R[0]+1.5,R[1]+1.5,RW-3,RH-3);}   // Feldrand
    if(!st.L.wild&&st.L.farbe){x.globalAlpha=0.18;x.fillStyle=st.L.farbe;x.fillRect(R[0],R[1],RW,RH);x.globalAlpha=1;}   // Kapitel-Tönung (Platzhalter, Phase 4)
    this.zeichneFeld(x);
    this.zeichneKaufKreis(x);this.zeichneHaendler(x,performance.now());
    const jetzt=performance.now();
    // Zonen: Eisfeld, Bollwerk
    st.zonen.forEach(z=>{if(z[0]==='spuck'){x.fillStyle='rgba(181,232,106,.22)';x.strokeStyle='#c8f060';x.lineWidth=2;x.setLineDash([3,3]);   // Warnkreis des Spuckers
        x.beginPath();x.arc(z[1],z[2],z[3],0,7);x.fill();x.stroke();x.setLineDash([]);return;}
      x.fillStyle=z[0]==='eis'?'rgba(150,220,255,.18)':'rgba(184,196,255,.2)';x.strokeStyle=z[0]==='eis'?'rgba(190,235,255,.7)':'rgba(220,225,255,.8)';
      x.lineWidth=2;x.setLineDash(z[0]==='halt'?[6,4]:[]);x.beginPath();x.arc(z[1],z[2],z[3],0,7);x.fill();x.stroke();x.setLineDash([]);});
    const kq=st.k/st.kMax,puls=1+Math.sin(jetzt/300)*0.06,kr=KP_KR*puls*(0.6+0.4*kq);
    const kb=kr*2.3,bildNr=Math.floor(jetzt/90);   // Blender-Bildfolge: 24 Bilder, ~11 je Sekunde
    if(!Bild.bogen(x,kq<=0.5&&Bild.da('kp_kristall_riss_bogen')?'kp_kristall_riss_bogen':'kp_kristall_bogen',KP_W/2,KP_H/2-kr*0.15,kb,kb,bildNr,6,24))
    Saft.leucht(x,'#b493ff',24,()=>{x.fillStyle='#b493ff';x.beginPath();
      x.moveTo(KP_W/2,KP_H/2-kr);x.lineTo(KP_W/2+kr*0.7,KP_H/2);x.lineTo(KP_W/2,KP_H/2+kr);x.lineTo(KP_W/2-kr*0.7,KP_H/2);x.closePath();x.fill();});
    if(st.buff&&st.buff.kschild>0){x.strokeStyle='rgba(150,230,255,.85)';x.lineWidth=3;x.beginPath();x.arc(KP_W/2,KP_H/2,KP_TREFF+4+Math.sin(jetzt/120)*2,0,7);x.stroke();}
    this.zeichneSpott(x,jetzt);
    st.s.forEach(s=>{this.zeichneGegner(x,s);this.zeichneRing(x,s);});
    this.zaps=this.zaps.filter(z=>jetzt-z.t<220);
    this.zaps.forEach(z=>this.zeichneZap(x,z,jetzt));
    this.zeichneFx(x,jetzt);
    for(const j in st.w){x.globalAlpha=1;const p=st.w[j];if(p.x==null)continue;const f=colorOf(j),H=p.held&&KP_HELDEN[p.held];
      if(st.held&&p.tot>0){x.globalAlpha=0.35;x.fillStyle=f;x.beginPath();x.arc(p.x,p.y,KP_WR,0,7);x.fill();x.globalAlpha=1;
        x.fillStyle='#fff';x.font='800 11px system-ui';x.textAlign='center';
        if(typeof Sym!=='undefined'&&Sym.zeichne(x,'pause',p.x-6,p.y,11,'#fff'))x.fillText(String(Math.ceil(p.tot/60)),p.x+5,p.y+4);else x.fillText('💫 '+Math.ceil(p.tot/60),p.x,p.y+4);continue;}
      if(j===myJid){x.strokeStyle='rgba(255,255,255,.16)';x.lineWidth=1;x.beginPath();x.arc(p.x,p.y,H?kpReichH(p):KP_REICH,0,7);x.stroke();}
      {const hb=(this.hiebe||[]).filter(h=>h.j===j&&jetzt-h.t<600).pop();if(hb){const a=jetzt-hb.t;
        if(a<350){x.fillStyle='rgba(255,255,255,'+(0.75*(1-a/350)).toFixed(2)+')';x.beginPath();x.arc(p.x,p.y,KP_WR+6,0,7);x.fill();}
        else if(Math.floor(a/90)%2)x.globalAlpha=0.55;}}
      if(p.glueh>0){x.fillStyle='rgba(255,140,40,.25)';x.beginPath();x.arc(p.x,p.y,KP_WR+7,0,7);x.fill();}
      if(j===myJid){x.save();x.shadowColor='#ffffff';x.shadowBlur=16;x.fillStyle='rgba(255,255,255,.22)';x.beginPath();x.arc(p.x,p.y,KP_WR+8,0,7);x.fill();x.restore();}   // B2: eigener Held mit Schein
      if(!Bild.zeichne(x,'kp_waechter',p.x,p.y,KP_WR*2.4,KP_WR*2.4,0,f))Saft.leucht(x,f,14,()=>{x.fillStyle=f;x.beginPath();x.arc(p.x,p.y,KP_WR,0,7);x.fill();});
      if(H){x.strokeStyle=H.farbe;x.lineWidth=2;x.beginPath();x.arc(p.x,p.y,KP_WR+3,0,7);x.stroke();
        x.font='13px system-ui';x.textAlign='center';{const n=kpKwName('held',p.held);if(!(n&&typeof Sym!=='undefined'&&Sym.zeichne(x,n,p.x,p.y,13,'#fff',2.2)))x.fillText(H.em,p.x,p.y+5);}
        const lm=p.lpm||kpLpMax(p),q=Math.max(0,Math.min(1,p.lp/lm));x.fillStyle='rgba(0,0,0,.55)';x.fillRect(p.x-12,p.y-KP_WR-8,24,4);
        x.fillStyle=q>0.5?'#3ddc97':q>0.25?'#ffd84a':'#ff8a6a';x.fillRect(p.x-12,p.y-KP_WR-8,24*q,4);
        x.fillStyle='#fff';x.font='700 8px system-ui';x.fillText(p.stufe,p.x+KP_WR+4,p.y-KP_WR+2);}
      if(j===myJid){const ay=p.y-KP_WR-11;x.fillStyle='#fff';x.beginPath();x.moveTo(p.x,ay+3);x.lineTo(p.x-5,ay-3);x.lineTo(p.x+5,ay-3);x.fill();   // B2: „Du“-Pfeil
        x.font='800 9px system-ui';x.textAlign='center';x.fillText('Du',p.x,ay-5);}}
    x.globalAlpha=1;
    // Nacht (Belagerung Welle 13–17): Sicht nur um die Helden
    const d=!st.L.wild&&st.L.wellen&&st.L.wellen[Math.min(st.welle,kpWellenZahl(st.L))-1];
    if(d&&d.nacht&&st.pause<=0)this.zeichneNacht(x);
    const N=kpWellenZahl(st.L);
    if(st.pause>0&&st.phase!=='held'&&this.lauf&&!this.over&&!(st.held&&!st.L.lauf&&kpLadenOffen(st)&&!this.ladenZu)){
      x.fillStyle='rgba(255,255,255,.8)';x.font='800 18px system-ui';x.textAlign='center';
      {const t=d&&d.boss?(d.boss.name||'Boss')+' kommt …':'Welle '+Math.min(st.welle,N)+' kommt in '+Math.ceil(st.pause/60)+' s',b=x.measureText(t).width;
        if(typeof Sym!=='undefined'&&Sym.zeichne(x,d&&d.boss?'krone':'welle',KP_W/2-b/2-4,34,18,x.fillStyle))x.fillText(t,KP_W/2+8,40);
        else x.fillText((d&&d.boss?'👑 ':'🌊 ')+t,KP_W/2,40);}
      // Stufe 3: Wellen-Lehre aus den Leveldaten, nur in der Pause, klein unter der Ansage (mindestens 11 CSS-px)
      if(d&&d.lehre){const fs=Math.max(10,11.5/(this.massstab||1));x.font='700 '+fs.toFixed(1)+'px system-ui';x.fillStyle='rgba(255,236,190,.92)';x.fillText(d.lehre,KP_W/2,44+fs*1.05);
        // Prüfer v16.78 Befund 10: in der Pause, in der der Händler kommt, sein Satz darunter (nicht, wenn die Kaufkarte schon offen ist)
        const H=kpHaendler(st);if(H&&H.lehre&&st.welle===H.ab+1&&!kpHaendlerNah(st,st.w[myJid]))x.fillText(H.lehre,KP_W/2,44+fs*2.3);}}
    const boss=st.s.find(s=>s.typ==='b'&&!s.klein);
    this.zeichneWege(x,jetzt,d);
    this.zeichneBuehne(x,jetzt);
    if(this.vk){const kk=this.vk;x.kpK=kk;x.setTransform(kk,0,0,kk,0,0);}   // ab hier Bildschirmlage 480 × 320
    if(boss){const bw=200;x.fillStyle='rgba(0,0,0,.55)';x.fillRect(KP_W/2-bw/2,8,bw,7);x.fillStyle='#ffd84a';x.fillRect(KP_W/2-bw/2,8,bw*Math.max(0,boss.hp)/boss.max,7);}
    this.zeichneKristallPfeil(x);
    Saft.zeichne(x,1,KP_W,KP_H);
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
    x.setLineDash([3,5]);x.lineWidth=1.5;x.strokeStyle=nah?'rgba(255,216,74,.8)':'rgba(255,216,74,.35)';x.beginPath();x.arc(H.x,H.y,KP_HAENDLER_R,0,7);x.stroke();x.setLineDash([]);
    x.fillStyle='rgba(0,0,0,.35)';x.beginPath();x.ellipse(H.x,H.y+10,15,4,0,0,7);x.fill();
    x.fillStyle='#5c3a1b';[-1,1].forEach(k=>x.fillRect(H.x+k*10-1,H.y-11,2,11));
    x.fillStyle='#7a4f26';x.strokeStyle='#e0b070';x.lineWidth=1.2;x.beginPath();if(x.roundRect)x.roundRect(H.x-12,H.y-1,24,10,2);else x.rect(H.x-12,H.y-1,24,10);x.fill();x.stroke();
    for(let i=0;i<4;i++){x.fillStyle=i%2?'#f2e3c2':'#d9a441';x.beginPath();x.moveTo(H.x-14+i*7,H.y-11);x.lineTo(H.x-7+i*7,H.y-11);x.lineTo(H.x-8+i*7,H.y-5);x.lineTo(H.x-13+i*7,H.y-5);x.closePath();x.fill();}
    const by=H.y-20+(this.ruhig()?0:Math.sin(jetzt/400)*1.5),n=kpKwName('laden',H.ware);
    if(!(n&&typeof Sym!=='undefined'&&Sym.zeichne(x,n,H.x,by,12,'#bfe3ff'))){x.font='12px system-ui';x.textAlign='center';x.fillText((KP_ITEMS[H.ware]||{}).em||'',H.x,by+4);}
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
  ruhig(){return typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;},
  // Stufenaufstieg: jeder Held bekommt den Lichtimpuls, die eigene Meldung sammelt alle Stufen eines Zugs (300 ms)
  stufeAuf(j,stufe){const t=performance.now();(this.stufen=this.stufen||{})[j]={t,s:stufe,m:stufe===6||stufe===KP_STUFE_MAX};
    if(j!==myJid)return;(this.stufeBund=this.stufeBund||[]).push(stufe);
    if(!this.stufeUhr)this.stufeUhr=setTimeout(()=>{this.stufeUhr=0;const b=this.stufeBund||[];this.stufeBund=[];if(!b.length||game!==gKoop)return;
      const M=kpStufenText(b),st=this.st,lern=!!(st&&[0,1,2].some(f=>kpLernbar(st,myJid,f)));
      if(this.stufen[myJid])this.stufen[myJid].m=M.markant;
      if(M.markant&&Klang.stufeGross)Klang.stufeGross();else if(Klang.stufe)Klang.stufe();else Klang.punkt();   // Toene Tafel 66 (klang.js v16.68)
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
          x.globalAlpha=Math.max(0,al);x.strokeStyle='#ffd84a';x.lineWidth=S.m?4:3;x.shadowColor='#ffd84a';x.shadowBlur=ruhig?8:14;
          x.beginPath();x.arc(p.x,p.y,r,0,7);x.stroke();
          if(S.m&&!ruhig&&a>0.2){x.lineWidth=2;x.beginPath();x.arc(p.x,p.y,KP_WR+6+(a-0.2)*30,0,7);x.stroke();}
          x.shadowBlur=0;x.globalAlpha=1;}}}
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
  zeichneSchild(x,s){const W=typeof KP_SCHILD_WINKEL==='number'?KP_SCHILD_WINKEL:1.05,R=16;x.save();x.lineCap='round';
    if(s.offen>0){x.fillStyle='rgba(255,216,74,.24)';x.beginPath();x.arc(s.x,s.y,R-2,0,7);x.fill();
      x.strokeStyle='rgba(255,236,170,.8)';x.lineWidth=1.5;x.setLineDash([3,4]);x.beginPath();x.arc(s.x,s.y,R,0,7);x.stroke();x.setLineDash([]);}
    else{const b=s.blick;x.strokeStyle='rgba(10,14,28,.85)';x.lineWidth=8;x.beginPath();x.arc(s.x,s.y,R,b-W,b+W);x.stroke();
      x.strokeStyle='#e3ecff';x.lineWidth=4.5;x.beginPath();x.arc(s.x,s.y,R,b-W,b+W);x.stroke();
      x.fillStyle='#e3ecff';x.beginPath();x.arc(s.x+Math.cos(b)*(R+3),s.y+Math.sin(b)*(R+3),2.2,0,7);x.fill();}   // Buckel vorn
    x.restore();},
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
  zeichneZap(x,z,jetzt){const st=this.st,p=st.w[z.j];if(!p||p.x==null)return;const H=p.held&&KP_HELDEN[p.held],G=(H&&H.a)||{},a=1-(jetzt-z.t)/220;if(a<=0)return;
    x.save();x.globalAlpha=Math.max(0,a);x.lineCap='round';
    const linie=(ax,ay,bx,by,w,c)=>{x.strokeStyle=c;x.lineWidth=w;x.beginPath();x.moveTo(ax,ay);x.lineTo(bx,by);x.stroke();};
    if(G.flaeche){const h=z.n>0&&z.h;
      if(h){linie(h.x,h.y,z.x,z.y,1.5,'rgba(255,170,90,.8)');x.fillStyle='rgba(255,154,60,.45)';x.beginPath();x.arc(z.x,z.y,6+(1-a)*4,0,7);x.fill();}
      else{linie(p.x,p.y,z.x,z.y,4,'#ff9a3c');x.fillStyle='rgba(255,154,60,.35)';x.strokeStyle='#ffc078';x.lineWidth=2;
        x.beginPath();x.arc(z.x,z.y,10+(1-a)*(G.flaeche.r||30)*0.6,0,7);x.fill();x.stroke();}}
    else if(G.sprung){const v=z.n>0&&z.v,ax=v?v.x:p.x,ay=v?v.y:p.y,dx=z.x-ax,dy=z.y-ay,d=Math.hypot(dx,dy)||1,nx=-dy/d,ny=dx/d;
      x.strokeStyle='#ffe066';x.lineWidth=z.n?1.8:2.6;x.beginPath();x.moveTo(ax,ay);
      [0.25,0.5,0.75].forEach((t,i)=>x.lineTo(ax+dx*t+nx*(i%2?-4:4),ay+dy*t+ny*(i%2?-4:4)));x.lineTo(z.x,z.y);x.stroke();
      x.fillStyle='#fff6c0';x.beginPath();x.arc(z.x,z.y,2.5,0,7);x.fill();}
    else if(G.spott){const w=Math.atan2(z.y-p.y,z.x-p.x);linie(p.x,p.y,z.x,z.y,2,'rgba(220,228,255,.7)');
      x.strokeStyle='#e3ecff';x.lineWidth=3.5;x.beginPath();x.arc(z.x,z.y,11,w+Math.PI-0.9,w+Math.PI+0.9);x.stroke();}   // kurzer Schlag: Sichel vor dem Ziel
    else if(G.lang){linie(p.x,p.y,z.x,z.y,1.6,'#cfefff');x.strokeStyle='#e8f8ff';x.lineWidth=1.6;
      for(let i=0;i<3;i++){const w=i*Math.PI/3;x.beginPath();x.moveTo(z.x-Math.cos(w)*6,z.y-Math.sin(w)*6);x.lineTo(z.x+Math.cos(w)*6,z.y+Math.sin(w)*6);x.stroke();}}
    else if(G.heil){linie(p.x,p.y,z.x,z.y,2,'rgba(255,210,240,.75)');x.strokeStyle='#ffd2f0';x.lineWidth=2;x.beginPath();x.arc(z.x,z.y,5+(1-a)*9,0,7);x.stroke();}
    else{linie(p.x,p.y,z.x,z.y,2.5,H?H.farbe:colorOf(z.j));Bild.zeichne(x,'kp_zap',z.x,z.y,20,20);}
    x.restore();},
  // Heilung: grünes Plus steigt über dem geheilten Helden auf (auch Selbstheilung)
  zeichneHeil(x,jetzt){const st=this.st;this.heile=(this.heile||[]).filter(h=>jetzt-h.t<700);
    this.heile.forEach(h=>{const q=st.w[h.an];if(!q||q.x==null)return;const a=(jetzt-h.t)/700,y=q.y-KP_WR-16-a*10,c=4;
      x.save();x.globalAlpha=1-a*a;x.strokeStyle='rgba(7,11,24,.8)';x.lineWidth=5;x.lineCap='round';
      x.beginPath();x.moveTo(q.x-c,y);x.lineTo(q.x+c,y);x.moveTo(q.x,y-c);x.lineTo(q.x,y+c);x.stroke();
      x.strokeStyle='#3ddc97';x.lineWidth=2.6;x.beginPath();x.moveTo(q.x-c,y);x.lineTo(q.x+c,y);x.moveTo(q.x,y-c);x.lineTo(q.x,y+c);x.stroke();x.restore();});},
  // Ring des Ausholens (Z67): füllt sich ruhig im Uhrzeigersinn; ab zwei Dritteln zeigt ein dünner Kreis die Reichweite des Hiebs
  zeichneRing(x,s){const q=kpSwingQ(s);if(!(q>0.05))return;const boss=s.typ==='b',T=kpHiebTyp(s),rr=boss?(s.klein?24:32):T.r+5;
    x.save();x.strokeStyle='rgba(255,236,190,'+(0.3+0.6*q).toFixed(2)+')';x.lineWidth=boss?4:2.5;x.lineCap='round';
    x.beginPath();x.arc(s.x,s.y,rr,-Math.PI/2,-Math.PI/2+q*Math.PI*2);x.stroke();
    if(q>0.66){x.globalAlpha=Math.min(1,(q-0.66)*3)*0.85;x.lineWidth=boss?2:1.5;x.setLineDash(boss?[6,5]:[3,4]);x.beginPath();x.arc(s.x,s.y,kpHiebWeite(s)-KP_WR,0,7);x.stroke();}
    x.restore();},
  // Liegt der Kristall außerhalb der Sicht (Folgekamera), zeigt ein goldener Pfeil am Rand zu ihm (Plan CP 3)
  zeichneKristallPfeil(x){const [fx,fy]=this.zuSicht(KP_W/2,KP_H/2);if(fx>0.04&&fx<0.96&&fy>0.06&&fy<0.94)return;
    const sx=Math.max(0.05,Math.min(0.95,fx))*KP_W,sy=Math.max(0.08,Math.min(0.92,fy))*KP_H,w=Math.atan2(fy*KP_H-sy,fx*KP_W-sx);
    x.save();x.translate(sx,sy);x.rotate(w);x.fillStyle='#ffd84a';x.strokeStyle='rgba(7,11,24,.85)';x.lineWidth=1.8;
    x.beginPath();x.moveTo(12,0);x.lineTo(-7,-9);x.lineTo(-3,0);x.lineTo(-7,9);x.closePath();x.fill();x.stroke();x.restore();},
  zeichneNacht(x){
    const st=this.st,R=kpR(st),NW=R[2]-R[0],NH=R[3]-R[1];if(!this.nebel)this.nebel=document.createElement('canvas');
    if(this.nebel.width!==NW||this.nebel.height!==NH){this.nebel.width=NW;this.nebel.height=NH;}
    const n=this.nebel.getContext('2d');n.setTransform(1,0,0,1,0,0);n.globalCompositeOperation='source-over';n.clearRect(0,0,NW,NH);n.fillStyle='rgba(4,6,16,.78)';n.fillRect(0,0,NW,NH);
    n.setTransform(1,0,0,1,-R[0],-R[1]);   // Löcher in Weltkoordinaten
    n.globalCompositeOperation='destination-out';
    const loch=(px,py,r)=>{const g=n.createRadialGradient(px,py,r*0.55,px,py,r);g.addColorStop(0,'rgba(0,0,0,1)');g.addColorStop(1,'rgba(0,0,0,0)');n.fillStyle=g;n.beginPath();n.arc(px,py,r,0,7);n.fill();};
    for(const j in st.w){const p=st.w[j];if(p.x!=null&&!(p.tot>0))loch(p.x,p.y,150);}
    loch(KP_W/2,KP_H/2,60);
    x.drawImage(this.nebel,R[0],R[1]);
  },
  zeichneFx(x,jetzt){
    const st=this.st;this.fx=this.fx.filter(f=>jetzt-f.t<450);
    this.fx.forEach(({e,t})=>{const a=1-(jetzt-t)/450,p=st.w[e[1]],H=p&&p.held&&KP_HELDEN[p.held],farbe=H?H.farbe:'#fff';
      x.save();x.globalAlpha=Math.max(0,a);x.strokeStyle=farbe;x.fillStyle=farbe;x.lineWidth=3;
      if(e[0]==='blitz'&&p){x.strokeStyle='#fff6a0';x.beginPath();x.moveTo(e[2],e[3]-40);x.lineTo(e[2]+5,e[3]-20);x.lineTo(e[2]-4,e[3]-12);x.lineTo(e[2],e[3]);x.stroke();}
      else if(e[0]==='kblitz'){x.strokeStyle='#d9c2ff';x.lineWidth=2.5;x.beginPath();x.moveTo(KP_W/2,KP_H/2);x.lineTo((KP_W/2+e[1])/2+6,(KP_H/2+e[2])/2-6);x.lineTo(e[1],e[2]);x.stroke();}
      else if(e[0]==='gheil'){x.strokeStyle='#7dffb0';x.lineWidth=2.5;x.beginPath();x.arc(e[1],e[2],e[3],0,7);x.stroke();}   // Heiler: grüner Ring
      else if(e[0]==='spuck'){x.fillStyle='#b5e86a';x.strokeStyle='#b5e86a';x.lineWidth=3;x.beginPath();x.moveTo(e[1],e[2]);x.lineTo(e[3],e[4]);x.stroke();x.beginPath();x.arc(e[3],e[4],5,0,7);x.fill();}
      else if(e[0]==='weicht'){x.strokeStyle='#9ff3ea';x.lineWidth=2;x.setLineDash([3,4]);x.beginPath();x.moveTo(e[1],e[2]);x.lineTo(e[3],e[4]);x.stroke();x.setLineDash([]);}
      else if(e[0]==='wurf'){x.strokeStyle='#3ddc97';x.beginPath();x.arc(e[1],e[2],12*(2-a),0,7);x.stroke();}
      else if(e[0]==='fx'){const id=e[2];
        if(id==='frostlanze'){x.strokeStyle='#bfeaff';x.lineWidth=8*a+2;x.beginPath();x.moveTo(e[5],e[6]);x.lineTo(e[3],e[4]);x.stroke();}
        else if(id==='kettenblitz'){x.strokeStyle='#fff6a0';x.beginPath();e[3].forEach(([px,py],i)=>i?x.lineTo(px,py):x.moveTo(px,py));x.stroke();}
        else if(id==='sprung'){x.setLineDash([4,6]);x.beginPath();x.moveTo(e[5],e[6]);x.lineTo(e[3],e[4]);x.stroke();x.setLineDash([]);}
        else if(id==='grossfrost'){const R=kpR(st);x.fillStyle='rgba(190,235,255,.35)';x.fillRect(R[0],R[1],R[2]-R[0],R[3]-R[1]);}
        else if(id==='licht'){x.fillStyle='rgba(255,240,170,.25)';x.beginPath();x.arc(e[3],e[4],e[5],0,7);x.fill();}
        else{const r=(e[5]||30)*(1.15-a*0.15);x.beginPath();x.arc(e[3],e[4],r,0,7);x.stroke();
          if(id==='funkenwurf'||id==='funkenregen'){x.globalAlpha*=0.35;x.fill();}}}
      x.restore();});
  },
  zeichneGegner(x,s){
    const jetzt=performance.now(),a=kpArt(s);
    if(s.typ==='b'){                                  // Boss: großer Schleimi + Krone (Platzhalter bis zur Blender-Folge, Phase 4)
      const sg=s.klein?54:78;if(!Bild.bogen(x,'kp_schleimi3_bogen',s.x,s.y-sg*0.2,sg,sg,Math.floor(jetzt/110),6,12)){
        x.fillStyle='#2f8f5a';x.beginPath();x.ellipse(s.x,s.y,sg/3,sg/3.7,0,0,7);x.fill();}
      Saft.leucht(x,'#ffd84a',10,()=>{x.font=(s.klein?'14px':'18px')+' system-ui';x.textAlign='center';x.fillText('👑',s.x,s.y-sg*0.52);});
      const bw=s.klein?44:70;x.fillStyle='rgba(0,0,0,.5)';x.fillRect(s.x-bw/2,s.y+sg/3.5,bw,5);x.fillStyle='#ffd84a';x.fillRect(s.x-bw/2,s.y+sg/3.5,bw*Math.max(0,s.hp)/s.max,5);
    }else if(a==='g'){                                // Glied des Eiswurms
      x.fillStyle='#9fd6ff';x.beginPath();x.arc(s.x,s.y,10,0,7);x.fill();x.strokeStyle='#2a5f8a';x.lineWidth=2;x.stroke();
      x.fillStyle='rgba(0,0,0,.5)';x.fillRect(s.x-10,s.y+12,20,3);x.fillStyle='#ffd84a';x.fillRect(s.x-10,s.y+12,20*Math.max(0,s.hp)/s.max,3);
    }else{
      const gr={s1:1,s2:2,s3:3,f:1,p:3,t:2,h:2,j:2,a:2,x:2,y:2}[a]||1,kl=a==='f'?0.75:1,sb='kp_schleimi'+gr+'_bogen',sg=(9+gr*2)*3.2*kl;
      if(a==='f'){x.strokeStyle='rgba(255,240,140,.5)';x.lineWidth=2;for(let i=-1;i<=1;i++){x.beginPath();x.moveTo(s.x-12,s.y+i*4);x.lineTo(s.x-20,s.y+i*4);x.stroke();}}
      let ok=false;if(Bild.da(sb)){x.globalAlpha=s.hp<s.max?0.8:1;ok=Bild.bogen(x,sb,s.x,s.y-sg*0.18,sg,sg,Math.floor(jetzt/(a==='f'?50:85)+s.x*0.1),6,12);x.globalAlpha=1;}
      if(!ok){x.fillStyle=a==='a'?'#5fd0c8':a==='j'?'#ff7a59':a==='f'?'#e8d44a':a==='p'?'#7d8a7a':a==='t'?'#c06bd6':a==='h'?'#5b8ad6':a==='x'?'#9bd24a':a==='y'?'#7de0a8':gr>1?'#3aa86b':'#3ddc97';x.beginPath();x.ellipse(s.x,s.y,(9+gr*2)*kl,(7+gr*2)*kl,0,0,7);x.fill();
        x.fillStyle='#0b101c';x.beginPath();x.arc(s.x-3,s.y-1,1.6,0,7);x.arc(s.x+3,s.y-1,1.6,0,7);x.fill();}
      if(a==='p'){x.strokeStyle='#c9d1c4';x.lineWidth=3;x.beginPath();x.arc(s.x,s.y,14,Math.PI*1.1,Math.PI*1.9);x.stroke();}   // Panzerschale
      if(a==='t'){x.strokeStyle='#e9b6ff';x.lineWidth=1.5;x.beginPath();x.moveTo(s.x,s.y-10);x.lineTo(s.x,s.y+10);x.stroke();}  // Teiler: Naht
      if(a==='h'){x.strokeStyle='rgba(140,180,255,.45)';x.lineWidth=1;x.beginPath();x.arc(s.x,s.y,KP_HTYPEN.h.schutz,0,7);x.stroke();
        x.font='10px system-ui';x.textAlign='center';if(!(typeof Sym!=='undefined'&&Sym.zeichne(x,'schild',s.x,s.y-16,10,'#bfeaff')))x.fillText('🛡️',s.x,s.y-12);}
      if(a==='f'){x.strokeStyle='#ffe066';x.lineWidth=1.5;x.beginPath();x.arc(s.x,s.y,sg*0.32,0,7);x.stroke();}
      if(a==='a'){x.strokeStyle='#9ff3ea';x.lineWidth=2;x.beginPath();x.arc(s.x,s.y,12,Math.PI*0.15,Math.PI*0.85);x.stroke();   // Ausweicher: türkiser Bogen, zwei Winkel
        [-4,4].forEach(k=>{x.beginPath();x.moveTo(s.x+k-3,s.y-16);x.lineTo(s.x+k,s.y-13);x.lineTo(s.x+k+3,s.y-16);x.stroke();});}
      if(a==='y'){x.fillStyle='#ffffff';x.strokeStyle='#1f7a4a';x.lineWidth=1.5;x.beginPath();   // Heiler: weißes Kreuz über dem Kopf
        x.rect(s.x-2,s.y-21,4,11);x.rect(s.x-5.5,s.y-17.5,11,4);x.fill();x.stroke();x.strokeStyle='rgba(125,255,176,.45)';x.beginPath();x.arc(s.x,s.y,KP_HTYPEN.y.heilR,0,7);x.stroke();}
      if(a==='x'){const dK=Math.hypot(s.x-KP_W/2,s.y-KP_H/2),w=Math.atan2(KP_H/2-s.y,KP_W/2-s.x);   // Spucker: Maul zum Kristall; steht er, zeigt ein Strich die Bahn
        x.strokeStyle='#c8f060';x.lineWidth=2.5;x.beginPath();x.arc(s.x,s.y,14,0,7);x.stroke();x.fillStyle='#e6ffb0';x.beginPath();x.arc(s.x+Math.cos(w)*10,s.y+Math.sin(w)*10,4,0,7);x.fill();
        let hz=null,bd=KP_HTYPEN.x.ziel;for(const j in this.st.w){const p=this.st.w[j];if(p.x==null||p.tot>0||!p.held)continue;const d=Math.hypot(p.x-s.x,p.y-s.y);if(d<bd){bd=d;hz=p;}}
        if(hz){x.save();x.globalAlpha=0.55;x.strokeStyle='#c8f060';x.lineWidth=1.5;x.setLineDash([3,6]);x.beginPath();x.moveTo(s.x,s.y);x.lineTo(hz.x,hz.y);x.stroke();x.restore();}   // zielt auf einen Helden
        else if(dK<=KP_HTYPEN.x.fern+3){x.save();x.globalAlpha=this.ruhig()?0.8:0.55+0.25*Math.sin(jetzt/180);x.strokeStyle='#c8f060';x.lineWidth=2;x.setLineDash([5,5]);
          x.beginPath();x.moveTo(s.x+Math.cos(w)*12,s.y+Math.sin(w)*12);x.lineTo(KP_W/2-Math.cos(w)*KP_KR,KP_H/2-Math.sin(w)*KP_KR);x.stroke();x.restore();}}
      if(a==='j'){x.strokeStyle='#ff7a59';x.lineWidth=2;x.beginPath();x.arc(s.x,s.y,13,0,7);x.stroke();   // Jäger: orange Ring mit zwei Zacken
        x.fillStyle='#ff7a59';[-1,1].forEach(k=>{x.beginPath();x.moveTo(s.x+k*5,s.y-12);x.lineTo(s.x+k*9,s.y-19);x.lineTo(s.x+k*10,s.y-10);x.fill();});}
      if(s.max>4&&s.hp<s.max){x.fillStyle='rgba(0,0,0,.5)';x.fillRect(s.x-9,s.y+11,18,3);x.fillStyle='#3ddc97';x.fillRect(s.x-9,s.y+11,18*Math.max(0,s.hp)/s.max,3);}
    }
    if(s.eis>0){x.fillStyle='rgba(190,235,255,.45)';x.beginPath();x.arc(s.x,s.y,s.typ==='b'?30:12,0,7);x.fill();}
    else if(s.frost>0){x.strokeStyle='rgba(170,225,255,.9)';x.lineWidth=2;x.beginPath();x.arc(s.x,s.y,s.typ==='b'?30:13,0,7);x.stroke();}
    if(s.blick!=null)this.zeichneSchild(x,s);
  },
});
