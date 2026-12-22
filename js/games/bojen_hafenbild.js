/* ═ Bojen-Wurf · „Hafen verteidigen“: Anzeige, Boote und Lichterkette. Ablauf der Runde: bojen_modi.js, Regeln: bojen_hafen.js */
Object.assign(gBojen,{
  // ── Anzeige: kein Vergleich zwischen den Kindern, nur gemeinsame Zahlen ──
  hudH(){
    const st=this.st,setz=(id,feld,v)=>{if(this.hud[id]!==v){this.hud[id]=v;$(id)[feld]=v;}},da=(this.leiter()||{}).da||[],ruhe=this.flugZ||this.over;
    const lampen=st.lampen;
    setz('bj-stand','innerHTML','<span class="lf-pill bj-lampen" aria-label="'+lampen+' von '+BH_LAMPEN+' Lampen leuchten">'+Array.from({length:BH_LAMPEN},(_,i)=>'<i'+(i<lampen?' class="an"':'')+'></i>').join('')+'</span>'+
      st.ids.map(j=>'<span class="lf-pill'+(j===myJid?' bj-dran':'')+(roster.some(x=>x[0]===j)?'':' bj-fort')+'"><span class="cd" style="background:'+this.farbe(j)+'"></span><span class="nmk">'+esc(j===myJid?'Du':this.name(j))+'</span>'+
        (!ruhe&&(da.includes(j)||j===myJid&&this.gespannt)?' <i class="bj-ok" aria-label="hat gezielt">✓</i>':'')+'</span>').join(''));
    const kap=st.bojen.some(b=>b.boot==='kapitaen');
    setz('bj-runde','textContent',kap?'Das letzte Boot!':st.runde>=BH_LETZTE?'Endspurt':'Welle '+st.runde+' von '+BH_LETZTE);
    let info='';const rest=Math.max(0,Math.ceil(this.restZ())),fr=st.bojen.find(b=>b.boot==='frachter'&&b.hp>1),mein=st.bojen.find(b=>b.boot==='frachter'&&b.von.includes(myJid));
    if(!ruhe){
      if(this.kannZ()){
        info=(st.runde===1?'Haltet die Boote auf! Zieh zurück und lass los.':!st.bojen.length?'Alles ruhig. Wirf ruhig zur Probe!':kap&&!this.kapGesagt?'Der Kapitän kommt! Trefft ihn '+st.bojen.find(b=>b.boot==='kapitaen').hp+'-mal.':
          mein&&st.ids.length>1?'Das große Boot hast du schon getroffen. Jetzt braucht es ein anderes Kind.':fr&&st.ids.length>1?'Das große Boot braucht zwei verschiedene Kinder.':'Welches Boot nimmst du?')+(rest<=10?' Noch '+rest+' s.':'');
        if(rest<=3&&rest>0&&rest!==this.tickS){this.tickS=rest;Klang.countdown(false);}
      }else{const f=st.ids.filter(j=>!da.includes(j)&&j!==myJid&&roster.some(x=>x[0]===j)).map(j=>this.name(j));
        info=!st.ids.includes(myJid)?'Du schaust zu.':f.length===1?'Gespannt! '+f[0]+' zielt noch …':'Gespannt! Gleich fliegen alle.';}
    }
    setz('bj-info','textContent',info);
  },
  schlussH(){
    const st=this.st,n=st.versenkt,s=bojeHSterne(st),boote=n===1?'1 Boot':n+' Boote',wir=st.ids.length>1;
    if(typeof kampagneErgebnis==='function')kampagneErgebnis(s);              // vor showOverlay (Vertrag)
    if(st.win==='H')showOverlay('⚓ Hafen gerettet!',(wir?'Ihr habt ':'Du hast ')+boote+' aufgehalten. '+(st.lampen===BH_LAMPEN?'Alle Lampen leuchten!':st.lampen===1?'Eine Lampe leuchtet noch.':st.lampen+' Lampen leuchten noch.'));
    else showOverlay('🌙 Der Hafen ist dunkel',(wir?'Ihr habt ':'Du hast ')+boote+' aufgehalten und '+(wir?'seid':'bist')+' bis Welle '+Math.min(st.runde,BH_LETZTE)+' gekommen. Noch ein Versuch?');
  },
  // Nach der Runde: Wer versenkt ist, geht unter; die anderen gleiten ein Stück vor; am Kai geht eine Lampe aus
  hafenVor(alt){
    const st=this.st,t=performance.now();this.vonX={};st.bojen.forEach(b=>{const a=alt.find(q=>q.id===b.id);this.vonX[b.id]=a?a.x:b.x+110;});this.zugT=t;
    const an=alt.filter(b=>st.angelegt.includes(b.id));
    if(an.length){this.angelegt=an.map(b=>({b,t}));this.lampeT=t+650;setTimeout(()=>{if(game!==gBojen||!this.st||!this.st.hafen)return;
      Klang.fein('holz',{vol:.9,hoehe:.8,pan:-.45,sonst:()=>Klang.wand()});Klang.fein('stein',{vol:.35,hoehe:.7,start:.12,pan:-.45});Saft.stoss(-6,2);Saft.anstoss('bjSteg0',5);},650);}
    if(st.bojen.some(b=>b.boot==='kapitaen')&&!this.kapDa){this.kapDa=1;Klang.horn();}
    if(this.kapDa)this.kapGesagt=this.kapGesagt||st.runde>BH_LETZTE;
  },
  bootX(b,k){
    const x=b.x+(b.drift||0)*k,q=(performance.now()-this.zugT)/900;if(!(q<1)||!this.vonX||this.vonX[b.id]==null)return x;
    return x+(this.vonX[b.id]-b.x)*(1-Ease.beide(Math.max(0,q)));
  },
  // Rumpf, Aufbau und Segel. Der getroffene Bereich ist die Kugel aus dem Regelkern: Rumpf und Aufbau füllen sie aus
  bootBild(ctx,b,x,y,t,kipp){
    const r=b.r,A=b.boot,w=r*1.5,st=this.st;ctx.save();ctx.translate(x,y+r*.5);ctx.rotate(Math.sin(t*1.9+b.phase)*.06+(kipp||0));
    const F={ruder:['#c2553f','#8f3528'],flitzer:['#f0b429','#b97a10'],frachter:['#3f6fa8','#274a78'],kapitaen:['#4b3b6b','#2e2349']}[A];
    const rumpf=()=>{ctx.beginPath();ctx.moveTo(-w,-r*.32);ctx.lineTo(w*.92,-r*.32);ctx.quadraticCurveTo(w*.86,r*.5,w*.5,r*.55);ctx.lineTo(-w*.62,r*.55);ctx.quadraticCurveTo(-w*.9,r*.3,-w,-r*.32);ctx.closePath();};
    if(A==='flitzer'){                                   // Segelflitzer: ein großes Segel im Wind
      ctx.strokeStyle='#5b3a2c';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,-r*.3);ctx.lineTo(0,-r*2.1);ctx.stroke();
      const b1=Math.sin(t*5+b.phase)*2;ctx.fillStyle='#fff6df';ctx.beginPath();ctx.moveTo(-1.5,-r*2.05);ctx.quadraticCurveTo(-r*1.15+b1,-r*1.1,-r*1.05,-r*.45);ctx.lineTo(-1.5,-r*.45);ctx.fill();ctx.fillStyle='#e2553f';ctx.beginPath();ctx.moveTo(1.5,-r*1.8);ctx.lineTo(r*.75,-r*.5);ctx.lineTo(1.5,-r*.5);ctx.fill();
    }else if(A==='ruder'){                               // kleines Boot mit Kajüte
      ctx.fillStyle='#f3e2c6';ctx.beginPath();ctx.roundRect(-r*.55,-r*1.05,r*1.1,r*.8,3);ctx.fill();ctx.fillStyle='#8f3528';ctx.beginPath();ctx.roundRect(-r*.68,-r*1.22,r*1.36,r*.24,2);ctx.fill();ctx.fillStyle='#ffd98a';ctx.beginPath();ctx.arc(0,-r*.66,r*.2,0,7);ctx.fill();
    }else{                                               // Frachter und Kapitän: Aufbau, Schornstein, Rauch
      ctx.fillStyle='#2b2438';ctx.beginPath();ctx.roundRect(r*.1,-r*1.55,r*.34,r*.7,2);ctx.fill();ctx.fillStyle='#e2553f';ctx.fillRect(r*.1,-r*1.42,r*.34,r*.16);
      ctx.fillStyle='rgba(226,214,232,.35)';for(let i=0;i<3;i++){const q=(t*.5+i/3)%1;ctx.globalAlpha=.5*(1-q);ctx.beginPath();ctx.arc(r*.27+q*16,-r*1.6-q*20,3+q*6,0,7);ctx.fill();}ctx.globalAlpha=1;
      ctx.fillStyle='#f3e2c6';ctx.beginPath();ctx.roundRect(-r*.85,-r*1.05,r*1.5,r*.78,3);ctx.fill();ctx.fillStyle=A==='kapitaen'?'#2e2349':'#ffd98a';for(let i=0;i<3;i++){ctx.beginPath();ctx.arc(-r*.52+i*r*.42,-r*.66,r*.13,0,7);ctx.fill();}
      if(A==='kapitaen'){ctx.fillStyle='#e2553f';ctx.beginPath();ctx.moveTo(-r*.8,-r*1.05);ctx.lineTo(-r*.8,-r*1.9);ctx.quadraticCurveTo(-r*1.3,-r*1.75+Math.sin(t*4)*2,-r*1.6,-r*1.55);ctx.quadraticCurveTo(-r*1.2,-r*1.45,-r*.8,-r*1.4);ctx.fill();}
    }
    const g=ctx.createLinearGradient(0,-r*.3,0,r*.55);g.addColorStop(0,F[0]);g.addColorStop(1,F[1]);ctx.fillStyle=g;rumpf();ctx.fill();ctx.strokeStyle='rgba(20,10,24,.75)';ctx.lineWidth=1.5;ctx.stroke();
    ctx.strokeStyle='rgba(255,224,180,.7)';ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(-w*.96,-r*.27);ctx.lineTo(w*.88,-r*.27);ctx.stroke();
    // Wer schon traf, hinterlässt einen Farbklecks. Bei mehreren nötigen Treffern steht die Zahl der fehlenden auf dem Rumpf
    b.von.slice(-6).forEach((j,i)=>{ctx.fillStyle=this.farbe(j);ctx.beginPath();ctx.arc(-w*.62+i*r*.46,-r*.02,r*.24,0,7);ctx.arc(-w*.55+i*r*.46,r*.16,r*.13,0,7);ctx.fill();});
    if(b.hp>1||b.von.length){ctx.fillStyle='rgba(10,16,32,.8)';ctx.beginPath();ctx.arc(w*.62,-r*.72,r*.44,0,7);ctx.fill();ctx.fillStyle='#fff';ctx.font='900 '+Math.round(r*.6)+'px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(Math.max(1,b.hp)),w*.62,-r*.69);}
    ctx.restore();
  },
  boote(ctx,st,t){
    const F=this.flugZ,k=F?Math.max(0,...F.fl.map(f=>Math.floor(f.idx))):0;
    for(const b of st.bojen.slice().reverse()){const x=this.bootX(b,k),wa=this.gewackelt(b.id),y=b.baseY-8+Math.sin(t*2.1+b.phase)*1.6+wa*4;
      if(b.drift||performance.now()-this.zugT<900){ctx.strokeStyle='rgba(214,236,255,.5)';ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(x+b.r*1.4,BJ_WASSER-1);ctx.lineTo(x+b.r*1.4+22,BJ_WASSER-3);ctx.stroke();}   // Kielwasser
      this.bootBild(ctx,b,x,y,t,wa*.25);}
    for(const a of this.angelegt||[]){const q=(performance.now()-a.t)/650;if(q>=2.2)continue;ctx.globalAlpha=q>1.4?Math.max(0,(2.2-q)/.8):1;this.bootBild(ctx,a.b,a.b.x+(BH_KAI-14-a.b.x)*Ease.beide(Math.min(1,q)),a.b.baseY-8,t,q>1?-.06:0);ctx.globalAlpha=1;}
  },
  // Lichterkette über dem Kai: fünf Lampen, je angelegtem Boot geht eine aus
  lichterkette(ctx,st,t){
    const y0=196,y=i=>y0+Math.sin((i+.5)/BH_LAMPEN*Math.PI)*15,x=i=>12+(i+.5)*30,jetzt=performance.now(),zahl=st.lampen+(this.lampeT&&jetzt<this.lampeT?(st.angelegt||[]).length:0);
    ctx.strokeStyle='rgba(20,12,34,.9)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(8,266);ctx.lineTo(8,y0-4);ctx.quadraticCurveTo(87,y0+30,166,y0-4);ctx.lineTo(166,268);ctx.stroke();
    for(let i=0;i<BH_LAMPEN;i++){const an=i<zahl,s=SAFT_RUHIG?0:Math.sin(t*1.4+i)*.08;ctx.save();ctx.translate(x(i),y(i));ctx.rotate(s);
      if(an)this.fleck(ctx,'#ffc861',0,9,20,20,.75);ctx.fillStyle=an?'#ffe6a3':'#3a3150';ctx.strokeStyle='rgba(20,12,34,.9)';ctx.lineWidth=1.3;ctx.beginPath();ctx.roundRect(-4.5,3,9,12,4);ctx.fill();ctx.stroke();ctx.fillStyle='#2b2438';ctx.fillRect(-3,0,6,4);ctx.restore();}
  },
  roboWurf(){const st=this.st,p={klug:.5,bojeStreu:.15,bojeWind:.8},v=st.zugleich?this.botWurfZ(st,myJid,p):null;return v?{vx:v[0],vy:v[1]}:bojeBotWurf(st,st.turnIdx,p);}   // für die Raumprobe
});
