/* ════════════ SAFT (v16.2) · Spielgefühl für Canvas-Spiele ═══════════════
   Partikel, Bildschirmruck, Aufblitzen, Leuchten — ein gemeinsamer Werkzeug-
   kasten, damit jedes Spiel mit wenigen Zeilen Gewicht bekommt.
   prefers-reduced-motion: kein Ruck, kein Blitz, halb so viele Partikel.
   Benutzung:  Saft.reset() in init · Saft.funken(x,y,farbe) bei Ereignissen ·
   im draw: ctx.save(); Saft.ruckAnwenden(ctx); …zeichnen…; Saft.zeichne(ctx,dt); ctx.restore() */
const SAFT_RUHIG=!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
// Verläufe für jede Bewegung: t läuft 0…1
const Ease={
  raus(t){return 1-Math.pow(1-t,3);},                  // schnell los, weich ankommen
  rein(t){return t*t*t;},                              // Anlauf nehmen
  beide(t){return t<0.5?4*t*t*t:1-Math.pow(2-2*t,3)/2;},
  feder(t){return t<=0?0:t>=1?1:1+2.7*Math.pow(t-1,3)+1.7*Math.pow(t-1,2);},   // schießt etwas über das Ziel
  prall(t){const n=7.5625,d=2.75;return t<1/d?n*t*t:t<2/d?n*(t-=1.5/d)*t+0.75:t<2.5/d?n*(t-=2.25/d)*t+0.9375:n*(t-=2.625/d)*t+0.984375;}
};
const Saft={
  teile:[],ruck:0,blitzA:0,blitzF:'#fff',
  reset(){this.teile=[];this.ruck=0;this.blitzA=0;this.mehr=[];this.federn={};this.rx=this.ry=0;},
  funken(x,y,farbe,n,tempo,leben){
    n=Math.round((n||14)*(SAFT_RUHIG?0.5:1));
    for(let i=0;i<n;i++){
      const a=Math.random()*Math.PI*2,v=(tempo||3)*(0.4+Math.random());
      this.teile.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:1,dl:1/((leben||28)*(0.7+Math.random()*0.6)),
        r:1.5+Math.random()*2.2,f:farbe||'#fff'});
    }
    if(this.teile.length>400)this.teile.splice(0,this.teile.length-400);
  },
  schuettel(staerke){if(!SAFT_RUHIG)this.ruck=Math.max(this.ruck,staerke||6);},
  blitz(farbe,a){if(!SAFT_RUHIG){this.blitzF=farbe||'#fff';this.blitzA=Math.max(this.blitzA,a||0.35);}},
  ruckAnwenden(ctx){
    if(this.rx||this.ry)ctx.translate(this.rx,this.ry);
    if(this.ruck>0.3){ctx.translate((Math.random()*2-1)*this.ruck,(Math.random()*2-1)*this.ruck);}
  },
  zeichne(ctx,dt,W,H){
    dt=dt||1;
    ctx.save();ctx.globalCompositeOperation='lighter';
    for(let i=this.teile.length-1;i>=0;i--){
      const p=this.teile[i];
      p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=0.96;p.vy*=0.96;p.l-=p.dl*dt;
      if(p.l<=0){this.teile.splice(i,1);continue;}
      ctx.globalAlpha=Math.max(0,p.l);ctx.fillStyle=p.f;
      ctx.beginPath();ctx.arc(p.x,p.y,p.r*(0.5+p.l*0.5),0,7);ctx.fill();
    }
    ctx.restore();
    if(this.mehr.length)this.mehrZeichnen(ctx,dt);
    const ab=Math.pow(0.78,dt);this.rx=Math.abs(this.rx)<0.2?0:this.rx*ab;this.ry=Math.abs(this.ry)<0.2?0:this.ry*ab;
    if(this.blitzA>0.01&&W){ctx.save();ctx.globalAlpha=this.blitzA;ctx.fillStyle=this.blitzF;ctx.fillRect(-20,-20,W+40,H+40);ctx.restore();}
    this.ruck*=Math.pow(0.85,dt);this.blitzA*=Math.pow(0.82,dt);
  },
  // ── v16.100 · Mehr Gewicht. Alles nur Darstellung: Regeln, Zeiten und Netz bleiben unberührt. ──
  mehr:[],federn:{},rx:0,ry:0,
  // Sparschaltung: Schafft das Gerät im Spiel zweimal hintereinander 90 Bilder nicht mit mindestens 42 je Sekunde, wird sparsam true
  // und bleibt es, bis die Seite neu lädt. Neue Effekte werden halbiert, Spiele lassen dann Schmuck weg (if(!Saft.sparsam)…).
  sparsam:false,lauf:0,
  messen(){
    if(this.sparsam||typeof requestAnimationFrame!=='function')return;
    const nr=++this.lauf,d=[];let vor=0,zaeh=0;
    const l=t=>{if(nr!==this.lauf||this.sparsam)return;
      const x=t-vor;vor=t;if(x>0&&x<250)d.push(x);     // längere Pausen: Seite war im Hintergrund
      if(d.length>=90){d.sort((a,b)=>a-b);zaeh=d[45]>23.8?zaeh+1:0;d.length=0;if(zaeh>1){this.sparsam=true;clog('Saft','sparsam');return;}}
      requestAnimationFrame(l);};
    requestAnimationFrame(l);
  },
  menge(n){return Math.round(n*(SAFT_RUHIG||this.sparsam?0.5:1));},
  // Stoß in eine Richtung (Treffer, Rückstoß): das Bild wandert kurz mit und federt zurück
  stoss(dx,dy){if(SAFT_RUHIG)return;const k=v=>Math.max(-14,Math.min(14,v));this.rx=k(this.rx+dx);this.ry=k(this.ry+dy);},
  dazu(o){this.mehr.push(o);if(this.mehr.length>160)this.mehr.splice(0,this.mehr.length-160);},
  // Druckwelle: Ring wächst von r0 auf r und verblasst (leben in Bildern bei 60 je Sekunde)
  ring(x,y,farbe,r,leben,dick){this.dazu({a:'ring',x,y,f:farbe||'#fff',r:r||40,d:dick||4,l:1,dl:1/(leben||22)});},
  // Splitter: eckige Stücke mit Schwerkraft und Drehung. o: winkel (Mitte), streu (rad), tempo, leben, g, gross
  splitter(x,y,farbe,n,o){
    o=o||{};n=this.menge(n||10);
    for(let i=0;i<n;i++){
      const w=(o.winkel===undefined?-Math.PI/2:o.winkel)+(Math.random()-0.5)*(o.streu===undefined?Math.PI*2:o.streu),v=(o.tempo||4)*(0.4+Math.random());
      const f=Array.isArray(farbe)?farbe[i%farbe.length]:farbe;
      this.dazu({a:'stueck',x,y,vx:Math.cos(w)*v,vy:Math.sin(w)*v,g:o.g===undefined?0.18:o.g,w:Math.random()*6,dw:(Math.random()-0.5)*0.4,
        b:(o.gross||5)*(0.5+Math.random()),f:f||'#fff',l:1,dl:1/((o.leben||40)*(0.7+Math.random()*0.6))});
    }
  },
  // Rauch oder Staub: weiche Kreise, die wachsen und verblassen
  staub(x,y,farbe,n,o){
    o=o||{};n=this.menge(n||5);
    for(let i=0;i<n;i++)this.dazu({a:'staub',x:x+(Math.random()-0.5)*(o.breit||8),y,vx:(o.vx||0)+(Math.random()-0.5)*0.8,vy:(o.vy===undefined?-0.4:o.vy)+(Math.random()-0.5)*0.5,
      r:(o.r||4)*(0.6+Math.random()*0.8),f:farbe||'#cfd8e3',l:1,dl:1/((o.leben||34)*(0.7+Math.random()*0.6))});
  },
  // Schwebender Text („+1“): steigt, wächst kurz auf, verblasst
  text(x,y,t,farbe,px){this.dazu({a:'text',x,y,t:String(t),f:farbe||'#ffd166',p:px||20,l:1,dl:1/46});},
  mehrZeichnen(ctx,dt){
    ctx.save();
    for(let i=this.mehr.length-1;i>=0;i--){
      const p=this.mehr[i];p.l-=p.dl*dt;
      if(p.l<=0){this.mehr.splice(i,1);continue;}
      const q=1-p.l;ctx.globalAlpha=Math.min(1,p.l*(p.a==='staub'?0.5:p.a==='stueck'?2:1.6));
      if(p.a==='ring'){ctx.strokeStyle=p.f;ctx.lineWidth=Math.max(0.5,p.d*p.l);ctx.beginPath();ctx.arc(p.x,p.y,Math.max(0.1,p.r*Ease.raus(q)),0,7);ctx.stroke();}
      else if(p.a==='staub'){p.x+=p.vx*dt;p.y+=p.vy*dt;ctx.fillStyle=p.f;ctx.beginPath();ctx.arc(p.x,p.y,p.r*(1+q*1.8),0,7);ctx.fill();}
      else if(p.a==='stueck'){
        p.vy+=p.g*dt;p.vx*=0.985;p.x+=p.vx*dt;p.y+=p.vy*dt;p.w+=p.dw*dt;
        ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.w);ctx.fillStyle=p.f;ctx.fillRect(-p.b/2,-p.b*0.3,p.b,p.b*0.6);ctx.restore();
      }else{
        const s=SAFT_RUHIG?1:Ease.feder(Math.min(1,q*4));
        ctx.save();ctx.translate(p.x,p.y-(SAFT_RUHIG?0:30*Ease.raus(q)));ctx.scale(s,s);ctx.font='800 '+p.p+'px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
        ctx.lineWidth=p.p/6;ctx.strokeStyle='rgba(6,12,24,.75)';ctx.lineJoin='round';ctx.strokeText(p.t,0,0);ctx.fillStyle=p.f;ctx.fillText(p.t,0,0);ctx.restore();
      }
    }
    ctx.restore();
  },
  // Feder für Stauchen und Strecken: anstoßen beim Ereignis, Wert im Zeichnen lesen (0 = Ruhe, schwingt aus).
  // Beispiel: Saft.anstoss('puck',0.3); … const s=Saft.feder('puck');ctx.scale(1+s,1-s);
  anstoss(name,k){if(!SAFT_RUHIG)this.federn[name]={t:performance.now(),k:k||0.25};},
  feder(name,dauer){
    const f=this.federn[name];if(!f)return 0;const t=(performance.now()-f.t)/(dauer||320);
    if(t>=1){delete this.federn[name];return 0;}
    return f.k*(1-t)*(1-t)*Math.cos(t*Math.PI*3);
  },
  // Leuchtender Strich/Kreis: einmal mit Schein, einmal scharf
  leucht(ctx,farbe,staerke,fn){
    ctx.save();ctx.shadowColor=farbe;ctx.shadowBlur=staerke||14;fn();ctx.restore();
  }
};
