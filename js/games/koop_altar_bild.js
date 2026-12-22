/* ═ Kristallwacht · Zeichnen der Prüfungen (nach koop_bild.js, Reihenfolge in build.py JS_ORDER). Altar, Abbild, Riese, Krone, Nester, Ausbauten am Kristall, Eiswellen (Methoden an gKoop).
   Regeln: koop_altar.js. Braucht DOM und Netz. */
Object.assign(gKoop,{
  // Altar: goldene Platte mit Zeitring. Wartet er, wird alles nach der Nacht gezeichnet und leuchtet auch im Dunkeln.
  //   Im Kampf liegt die Platte unter den Figuren (boden=true, Aufruf vor ihnen), sonst verdeckt sie Held und Abbild; darüber bleiben Zeitring und Band.
  zeichneAltar(x,jetzt,boden){const st=this.st,A=st.al;if(boden&&!(A&&A.z===2))return;x.save();
    if(A){const an=A.z===1,p=an?0:0.5+0.5*Math.sin(jetzt/160),w=this.ruhig()?0:Math.sin(jetzt/300)*2;
      if(an||boden){Kf.schein(x,A.x,A.y,50+w,'#ffd84a',0.85);Kf.setze(x,Kf.bild('altar',2*KP_ALTAR.r+14,kfAltar),A.x,A.y,2*KP_ALTAR.r+14);
      this.krone(x,A.x,A.y+(this.ruhig()?0:Math.sin(jetzt/420)*1.4)-1,an?11:9);}
      if(boden){x.restore();return;}
      const q=Math.max(0,A.t/(an?KP_ALTAR.offen:KP_ALTAR.kampf));x.strokeStyle='#fff3c0';x.lineWidth=3;x.beginPath();x.arc(A.x,A.y,KP_ALTAR.r+6,-Math.PI/2,-Math.PI/2+Math.PI*2*q);x.stroke();
      if(an)this.randPfeil(x,A.x,A.y,'#ffd84a');
      else{const h=st.w[A.j],s=st.s.find(s=>s.k==='c');if(h&&s&&h.x!=null){x.globalAlpha=0.35+0.3*p;x.strokeStyle='#ffd84a';x.lineWidth=2;x.setLineDash([4,6]);x.beginPath();x.moveTo(h.x,h.y);x.lineTo(s.x,s.y);x.stroke();}}}
    x.restore();},
  krone(x,cx,cy,g){const z=40;Kf.setze(x,Kf.bild('krone',z,x=>kfKrone(x,0,6,1.5)),cx,cy,z*g/11.5);},
  // Liegt der Ort außerhalb der Sicht (Folgekamera am Handy), zeigt ein Pfeil am Bildrand dorthin
  randPfeil(x,ox,oy,farbe){const V=this.sicht;if(!V)return;const h=V.w*KP_H/KP_W,r=16;if(ox>V.x&&ox<V.x+V.w&&oy>V.y&&oy<V.y+h)return;
    const px=Math.max(V.x+r,Math.min(V.x+V.w-r,ox)),py=Math.max(V.y+r,Math.min(V.y+h-r,oy)),a=Math.atan2(oy-py,ox-px);
    x.save();x.translate(px,py);x.rotate(a);x.fillStyle=farbe;x.strokeStyle='rgba(7,11,24,.85)';x.lineWidth=2;x.beginPath();x.moveTo(12,0);x.lineTo(-7,-9);x.lineTo(-3,0);x.lineTo(-7,9);x.closePath();x.fill();x.stroke();x.restore();},
  // Nest: Hügel mit drei Eiern. Zu: gestrichelter Kreis „hier stehen“, der Ring füllt sich beim Davorstehen (kpSwingQ). Offen: rot, Lebensbalken.
  zeichneNest(x,s){const jetzt=performance.now(),q=kpSwingQ(s),offen=s.wach||s.hp<s.max||(this.nestOrte||[]).some(o=>o[2]===this.st.welle&&Math.hypot(o[0]-s.x,o[1]-s.y)<6),w=this.ruhig()?0:Math.sin(jetzt/350+s.x)*1.2;x.save();
    Kf.setze(x,Kf.bild(offen?'nest1':'nest0',68,x=>kfNest(x,offen)),s.x,s.y+(offen?w*0.6:0),68);
    if(!offen){x.strokeStyle='rgba(201,162,106,.55)';x.lineWidth=1.5;x.setLineDash([3,6]);x.beginPath();x.arc(s.x,s.y,KP_NEST.nah,0,7);x.stroke();x.setLineDash([]);
      if(q>0.02){x.strokeStyle='#ffd84a';x.lineWidth=4;x.beginPath();x.arc(s.x,s.y,26,-Math.PI/2,-Math.PI/2+Math.PI*2*Math.min(1,q));x.stroke();}}
    else{const h=Math.max(0,s.hp/s.max);x.fillStyle='rgba(0,0,0,.6)';x.fillRect(s.x-18,s.y-23,36,5);x.fillStyle='#ff9a8a';x.fillRect(s.x-18,s.y-23,36*h,5);}
    x.restore();},
  // Rückgabe true = gezeichnet (Abbild, Riese oder Nest)
  zeichnePruefer(x,s){const jetzt=performance.now(),st=this.st;
    if(s.k==='n'){this.zeichneNest(x,s);return true;}
    if(s.k==='c'){const j=st.al&&st.al.j,p=st.w[j],H=p&&KP_HELDEN[p.held],q=Math.max(0,s.hp/s.max);x.save();
      Kf.schein(x,s.x,s.y,34,'#8a3cff',0.75);x.fillStyle='rgba(20,8,40,.55)';x.strokeStyle='#ffd84a';x.lineWidth=2.4;x.beginPath();x.ellipse(s.x,s.y+9,KP_WR+4,(KP_WR+4)*0.52,0,0,7);x.fill();x.stroke();   // goldener Fußring: der Prüfgegner
      const nr=q<1&&(this.treff||[]).some(o=>Math.hypot(o.x-s.x,o.y-s.y)<8)?6:Math.floor(jetzt/150)%4;Kf.male(x,Kf.abbild(H?p.held:'schmied'),nr,s.x,s.y,1.15,!!p&&p.x<s.x);
      x.fillStyle='rgba(0,0,0,.6)';x.fillRect(s.x-17,s.y-KP_WR-21,34,5);x.fillStyle='#ffd84a';x.fillRect(s.x-17,s.y-KP_WR-21,34*q,5);x.restore();return true;}
    if(s.k==='u'){const h=this.ruhig()?0:Math.abs(Math.sin(jetzt/170))*5;x.save();
      x.strokeStyle='rgba(255,120,80,.9)';x.lineWidth=2.4;x.beginPath();x.arc(s.x,s.y,KP_HTYPEN.u.r+4,0,7);x.stroke();Kf.schein(x,s.x,s.y,62,'#ff5a1e',0.45);
      Kf.male(x,Kf.boss('riese'),Math.floor(jetzt/110),s.x,s.y-8-h,1.3);x.restore();return true;}
    return false;},
  // Ausbauten am Kristall (Zero 22.12., „Ausbauten, die man am Kristall sieht“): je Aufwertung eine eigene Form, je Stufe ein Stück mehr
  //   Haut = Panzerplatten im Ring, Kälte = Eiszapfen außen, Quelle = grüne Tropfen, Blitz = Funken über der Spitze, Leben = Herzen am Fuß
  zeichneAusbau(x,jetzt){const A=this.st.aufw||{},cx=KP_W/2,cy=KP_H/2,t=this.ruhig()?0:jetzt/1000,n=id=>Math.min(6,A[id]|0);x.save();
    const h=n('haut');for(let i=0;i<h;i++){const a=-Math.PI/2+(i-(h-1)/2)*Math.PI*2/Math.max(3,h);x.strokeStyle='#1a1034';x.lineWidth=6.4;x.beginPath();x.arc(cx,cy,KP_KR+7.6,a-0.4,a+0.4);x.stroke();x.strokeStyle='#cfd6ea';x.lineWidth=4;x.beginPath();x.arc(cx,cy,KP_KR+7,a-0.38,a+0.38);x.stroke();x.strokeStyle='#7f89ad';x.lineWidth=1.5;x.beginPath();x.arc(cx,cy,KP_KR+9.5,a-0.38,a+0.38);x.stroke();}
    const k=n('kaelte')*4;for(let i=0;i<k;i++){const a=i/k*Math.PI*2+0.4,r=KP_KR+14,ux=Math.cos(a),uy=Math.sin(a);x.fillStyle='#c4efff';x.strokeStyle='rgba(60,120,170,.8)';x.lineWidth=1;x.beginPath();x.moveTo(cx+ux*(r+8),cy+uy*(r+8));x.lineTo(cx+ux*r-uy*2.6,cy+uy*r+ux*2.6);x.lineTo(cx+ux*r+uy*2.6,cy+uy*r-ux*2.6);x.closePath();x.fill();x.stroke();}
    const q=n('quelle');for(let i=0;i<q;i++){const a=t*0.7+i/q*Math.PI*2,px=cx+Math.cos(a)*(KP_KR+3),py=cy+Math.sin(a)*(KP_KR+3)*0.55;x.fillStyle='#3ddc97';x.strokeStyle='rgba(0,40,25,.7)';x.lineWidth=1;x.beginPath();x.moveTo(px,py-5);x.quadraticCurveTo(px+4,py+1,px,py+3.5);x.quadraticCurveTo(px-4,py+1,px,py-5);x.fill();x.stroke();}
    const b=n('blitz');for(let i=0;i<b;i++){const px=cx+(i-(b-1)/2)*8,py=cy-KP_KR-20;x.strokeStyle='#e0c8ff';x.lineWidth=2;x.beginPath();x.moveTo(px+2,py-5);x.lineTo(px-2,py);x.lineTo(px+2,py);x.lineTo(px-2,py+5);x.stroke();}
    const l=n('leben');for(let i=0;i<l;i++){const px=cx+(i-(l-1)/2)*8,py=cy+KP_KR+4;x.fillStyle='#ff8fa8';x.beginPath();x.moveTo(px,py+3.5);x.bezierCurveTo(px-6,py-1,px-3,py-5,px,py-1.6);x.bezierCurveTo(px+3,py-5,px+6,py-1,px,py+3.5);x.fill();}
    this.eisWellen=(this.eisWellen||[]).filter(w=>jetzt-w.t<450);
    for(const w of this.eisWellen){const p=(jetzt-w.t)/450,r=w.r*(0.25+0.75*p);x.globalAlpha=1-p;x.fillStyle='rgba(170,230,255,.28)';x.strokeStyle='#d8f6ff';x.lineWidth=3;x.beginPath();x.arc(w.x,w.y,r,0,7);x.fill();x.stroke();}
    x.restore();},
  // Überlebensprobe: Restzeit und wer noch steht, oben im Bild (Bildschirmlage 480 × 320)
  zeichneProbe(x){const P=this.st.probe;if(!P)return;const da=Object.values(this.st.w).filter(p=>p.held&&!(p.tot>0)).length,alle=Object.values(this.st.w).filter(p=>p.held).length,q=Math.max(0,P.t/KP_PROBE.dauer);
    x.save();x.fillStyle='rgba(12,6,30,.82)';x.beginPath();if(x.roundRect)x.roundRect(KP_W/2-96,6,192,34,9);else x.rect(KP_W/2-96,6,192,34);x.fill();
    x.fillStyle='#ffb27a';x.fillRect(KP_W/2-86,31,172*q,4);x.fillStyle='#fff';x.font='800 13px system-ui';x.textAlign='center';x.fillText('Haltet durch! '+Math.ceil(P.t/60)+' s, '+da+' von '+alle+' stehen',KP_W/2,24);x.restore();},
});
