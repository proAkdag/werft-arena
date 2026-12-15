/* ════════════ SAFT (v16.2) · Spielgefühl für Canvas-Spiele ═══════════════
   Partikel, Bildschirmruck, Aufblitzen, Leuchten — ein gemeinsamer Werkzeug-
   kasten, damit jedes Spiel mit wenigen Zeilen Gewicht bekommt.
   prefers-reduced-motion: kein Ruck, kein Blitz, halb so viele Partikel.
   Benutzung:  Saft.reset() in init · Saft.funken(x,y,farbe) bei Ereignissen ·
   im draw: ctx.save(); Saft.ruckAnwenden(ctx); …zeichnen…; Saft.zeichne(ctx,dt); ctx.restore() */
const SAFT_RUHIG=!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
const Saft={
  teile:[],ruck:0,blitzA:0,blitzF:'#fff',
  reset(){this.teile=[];this.ruck=0;this.blitzA=0;},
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
    if(this.blitzA>0.01&&W){ctx.save();ctx.globalAlpha=this.blitzA;ctx.fillStyle=this.blitzF;ctx.fillRect(-20,-20,W+40,H+40);ctx.restore();}
    this.ruck*=Math.pow(0.85,dt);this.blitzA*=Math.pow(0.82,dt);
  },
  // Leuchtender Strich/Kreis: einmal mit Schein, einmal scharf
  leucht(ctx,farbe,staerke,fn){
    ctx.save();ctx.shadowColor=farbe;ctx.shadowBlur=staerke||14;fn();ctx.restore();
  }
};
