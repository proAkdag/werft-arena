/* ═ schaetz.js · Bild: Punktbild als Glasperlen, Blende, Raketenflug, Zählung in der Auflösung (Runde 2, 22.12.2026)
   Reines Zeichnen, keine Regeln, nichts davon geht ins Netz. gSchaetz übernimmt alles mit ...SCH_BILD. Der Grund der Leinwand ist
   CSS (g_schaetz.css). Während das Punktbild steht, bewegt sich nichts außer treibenden Punkten, und solange eine Stoppuhr läuft,
   gibt es weder Puls noch Ton: Beides wäre eine Zählhilfe. */
const SCH_FARBEN=['#5aa7ff','#ff8a5f','#3ddc97','#ffd166','#b493ff'],SCH_BLENDE=620,SCH_ZAEHL=900;   // Blende öffnet so lange vor dem Bild · Zählung bis zur richtigen Zahl (ms)
const schPerlen={};
function schPerle(f){                                   // eine Glasperle, einmal gemalt (Licht von oben links)
  if(f in schPerlen)return schPerlen[f];
  const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext&&c.getContext('2d');if(!x)return schPerlen[f]=null;
  x.fillStyle=f;x.beginPath();x.arc(32,32,31.5,0,7);x.fill();
  let g=x.createRadialGradient(24,22,4,32,32,32);g.addColorStop(0,'rgba(255,255,255,.55)');g.addColorStop(0.4,'rgba(255,255,255,0)');g.addColorStop(0.75,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.34)');
  x.fillStyle=g;x.beginPath();x.arc(32,32,31.5,0,7);x.fill();return schPerlen[f]=c;
}
const SCH_BILD={
  // Lage der Punkte aus dem Seed: keiner verdeckt einen anderen, darum ist „genau“ möglich. Sternbild: L.ziel Sterne, dazu Punkte als Ablenkung.
  lage(L){
    const W=420,H=300,rnd=schRng(L.seed+7),n=L.ziel+(L.art==='stern'?Math.round(L.ziel*(0.5+rnd()*0.6)):0),l=[];
    for(let i=0;i<n;i++){const r=4+rnd()*5;let x,y,k=0;
      do{x=14+rnd()*(W-28);y=14+rnd()*(H-28);}while(l.some(q=>Math.hypot(q.x-x,q.y-y)<q.r+r+2)&&++k<200);
      const w=rnd()*6.283,v=18+rnd()*30;l.push({x,y,r,f:Math.floor(rnd()*5),stern:i<L.ziel,vx:Math.cos(w)*v,vy:Math.sin(w)*v});}
    return l;
  },
  // t: Sekunden seit dem Aufblitzen (treibende Punkte). hell: nur in der Auflösung, so viele sind schon gezählt (von links nach rechts).
  punkte(L,t,hell){
    const W=420,H=300,x=buehneScharf($('sch2-cv'),W,H);
    if(this._lageS!==L.seed){this._lageS=L.seed;this._lage=this.lage(L);this._reihe=this._lage.filter(q=>q.stern).sort((a,b)=>a.x-b.x);this._reihe.forEach((q,i)=>{q.nr=i;});}
    const sp=(p,v,a,b)=>{let m=(p+v*t-a)%(2*(b-a));if(m<0)m+=2*(b-a);return a+(m<b-a?m:2*(b-a)-m);};   // pendelt zwischen den Wänden
    x.clearRect(0,0,W,H);
    for(const q of this._lage){
      const px=L.art==='treib'?sp(q.x,q.vx,14,W-14):q.x,py=L.art==='treib'?sp(q.y,q.vy,14,H-14):q.y,an=hell===undefined||q.stern&&q.nr<hell,neu=hell!==undefined&&an&&hell<L.ziel&&hell-q.nr<4;
      x.globalAlpha=an?1:0.2;
      if(L.art==='stern'){x.fillStyle=q.stern?'#ffd166':'#4b6fa8';x.beginPath();
        if(q.stern)for(let k=0;k<10;k++){const w=k*0.6283-1.571,R=(q.r+2)*(k%2?0.45:1);k?x.lineTo(px+Math.cos(w)*R,py+Math.sin(w)*R):x.moveTo(px+Math.cos(w)*R,py+Math.sin(w)*R);}
        else x.arc(px,py,q.r*0.8,0,7);
        x.closePath();x.fill();}
      else{const p=schPerle(SCH_FARBEN[q.f]);if(p)x.drawImage(p,px-q.r,py-q.r,2*q.r,2*q.r);else{x.fillStyle=SCH_FARBEN[q.f];x.beginPath();x.arc(px,py,q.r,0,7);x.fill();}}
      if(neu){x.strokeStyle='#fff3c4';x.lineWidth=1.6;x.beginPath();x.arc(px,py,q.r+3+(hell-q.nr),0,7);x.stroke();}
    }
    x.globalAlpha=1;
  },
  // Blende aus acht Lamellen: q = 0 zu … 1 offen. Sie öffnet auf ein leeres Bild, die Punkte kommen erst danach alle zugleich.
  blende(q){
    const W=420,H=300,x=buehneScharf($('sch2-cv'),W,H),R=6+q*262;x.clearRect(0,0,W,H);if(q>=1)return;
    x.fillStyle='#2b2419';x.beginPath();x.rect(0,0,W,H);x.arc(W/2,H/2,R,0,6.2832,true);x.fill();
    for(let i=0;i<8;i++){const w=i*0.7854+q*1.1,a=W/2+Math.cos(w)*R,b=H/2+Math.sin(w)*R,c=-Math.sin(w)*330+Math.cos(w)*90,d=Math.cos(w)*330+Math.sin(w)*90;
      x.strokeStyle='#0d0a06';x.lineWidth=4;x.beginPath();x.moveTo(a,b);x.lineTo(a+c,b+d);x.stroke();x.strokeStyle='#a98445';x.lineWidth=1.2;x.beginPath();x.moveTo(a,b-2);x.lineTo(a+c,b+d-2);x.stroke();}
    x.strokeStyle='#d8b169';x.lineWidth=2.5;x.beginPath();x.arc(W/2,H/2,R,0,7);x.stroke();
  },
  /* Rakete auf dem Weg zum Ziel, q = Anteil der Strecke. Ab 40 % verdeckt die Wolke alles bis zum Ziel.
     tipps nur in der Auflösung: Die Wolke ist durchsichtig, die Rakete fliegt die Strecke vor, und jeder Tipp steht als Nadel, wo die Rakete da war. */
  flug(L,q,tipps,k){
    const W=420,H=130,x=buehneScharf($('sch2-cv'),W,H),X=v=>34+v*(W-74),y=H/2;
    x.clearRect(0,0,W,H);
    const rnd=schRng(L.seed+7);x.fillStyle='#8fa3c8';for(let i=0;i<40;i++)x.fillRect(rnd()*W,rnd()*H,1.2,1.2);
    x.strokeStyle='rgba(125,141,176,.5)';x.lineWidth=1.5;x.setLineDash([5,6]);x.beginPath();x.moveTo(X(0),y);x.lineTo(X(1),y);x.stroke();x.setLineDash([]);
    if(tipps){x.strokeStyle='#7fd8ff';x.lineWidth=2.5;x.beginPath();x.moveTo(X(0),y);x.lineTo(X(q),y);x.stroke();}
    x.strokeStyle='#2f7a58';x.lineWidth=5;x.beginPath();x.moveTo(X(1),y-36);x.lineTo(X(1),y+36);x.stroke();x.strokeStyle='#b9f5d6';x.lineWidth=1.6;x.beginPath();x.moveTo(X(1)-1,y-36);x.lineTo(X(1)-1,y+36);x.stroke();
    x.fillStyle='#7be0a8';x.beginPath();x.moveTo(X(1)+1,y-36);x.lineTo(X(1)+24,y-27);x.lineTo(X(1)+1,y-18);x.fill();
    const rakete=()=>{const px=X(q);
      if(q>0&&!(tipps&&q>=1)){for(const [b,l,f] of [[5,14,'#ff9a3c'],[2.5,8,'#fff3c4']]){x.fillStyle=f;x.beginPath();x.moveTo(px-14,y-b);x.lineTo(px-14-l-Math.random()*6,y);x.lineTo(px-14,y+b);x.fill();}}
      if(Bild.zeichne(x,'st_schiff',px,y,42,42,0,'#5aa7ff'))return;
      x.fillStyle='#cfe0ff';x.beginPath();x.moveTo(px+16,y);x.lineTo(px-4,y-9);x.lineTo(px-14,y-12);x.lineTo(px-11,y);x.lineTo(px-14,y+12);x.lineTo(px-4,y+9);x.closePath();x.fill();
      x.fillStyle='#5aa7ff';x.beginPath();x.arc(px+1,y,3.6,0,7);x.fill();};
    if(!tipps&&q<0.55)rakete();
    x.globalAlpha=tipps?0.16:1;
    const w=[[.47,0,24],[.53,-12,26],[.55,14,24],[.63,-16,30],[.66,12,30],[.75,-14,30],[.77,13,28],[.85,-8,24],[.86,10,20]];
    for(const [f,dx,dy,g] of [['#22304f',1,3,1],['#3d5079',0,0,0.96],['#5a70a3',-4,-5,0.66]]){x.fillStyle=f;for(const [a,b,R] of w){x.beginPath();x.arc(X(a)+dx,y+b+dy,R*g,0,7);x.fill();}}   // unten Schatten, oben Licht
    x.globalAlpha=1;if(!tipps)return;
    if(k>0)tipps.forEach((p,i)=>{const px=X(Math.min(1.09,p.tipp/L.ziel)),h=(i%2?1:-1),ya=y+h*(46-10*k);x.globalAlpha=k;x.strokeStyle=p.f;x.lineWidth=2;x.beginPath();x.moveTo(px,y);x.lineTo(px,ya);x.stroke();x.fillStyle=p.f;x.beginPath();x.arc(px,ya,6,0,7);x.fill();x.strokeStyle='#ffffff';x.lineWidth=1.2;x.stroke();});
    x.globalAlpha=1;rakete();
  },
  /* Zählung bis zur richtigen Zahl: erst schnell, am Ende zögernd. Zahl, Bild und Zählwerk laufen zusammen; danach steht immer der
     richtige Wert da. Ohne Bewegung (prefers-reduced-motion) steht alles sofort. mit: das Bild wird dazu gezeigt. */
  zaehlung(L,einheit,mit,da){
    const el=$('sch2-zahl'),E=(L.erg||[]).map(p=>({tipp:p.tipp,m:p.m,f:colorOf(p.j)})),t0=performance.now();let vor=-1;
    const mal=()=>{if(!da())return;
      const t=SAFT_RUHIG?1:Math.min(1,(performance.now()-t0)/SCH_ZAEHL),q=1-Math.pow(1-t,2.2),n=Math.min(L.ziel,Math.floor(L.ziel*q+1e-6)),k=SAFT_RUHIG?1:Math.max(0,Math.min(1,(performance.now()-t0-SCH_ZAEHL)/220));
      if(n!==vor){vor=n;if(el)el.textContent=n+einheit;if(n>0&&n<L.ziel)Klang.fein('zaehler',{vol:0.5,hoehe:0.8+0.8*n/L.ziel,streu:0,ab:160,sonst:()=>{}});}
      if(mit){if(L.typ==='hand')this.handBild(L,E,k);else if(L.typ==='punkte')this.punkte(L,0,n);else this.flug(L,q,E,k);}
      if(t<1||mit&&k<1&&L.typ!=='punkte')this.bild=requestAnimationFrame(mal);};
    mal();
  }
};
