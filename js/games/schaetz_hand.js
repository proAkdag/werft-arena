/* ═ schaetz.js · „Mit den Händen“ (22.12.2026, Zero): fünf Aufgaben, die der Finger löst statt der Ziffernblock.
   tank füllen und loslassen · zeiger weiterdrehen · seil in drei gleiche Stücke schneiden · strich so lang wie das Vorbild ziehen · kuchen halbieren.
   Fair auf jedem Gerät: Gemessen wird immer der Anteil am Ganzen in vollen Prozent, nie in Bildpunkten, und alle bekommen aus L.seed dieselbe Form.
   Paket: L.typ='hand', L.art, L.ziel in Prozent. Der Tipp ist die Prozentzahl, dazu m = Lage der Schnitte nur fürs Bild. */
const SCH_LEVEL=[{id:'S1',name:'Klassisch',kapitel:'Schätzen',text:'Punkte und Sekunden',ohneSterne:true},
  {id:'S2',name:'Mit den Händen',kapitel:'Schätzen',text:'Füllen, drehen, schneiden',ab:16101,ohneSterne:true}];
const SCH_HAENDE=['tank','zeiger','seil','strich','kuchen'],SCH_FRIST_HAND=25000;
const SCH_WORT={25:'ein Viertel',33:'ein Drittel',40:'zwei Fünftel',50:'die Hälfte',60:'drei Fünftel',67:'zwei Drittel',75:'drei Viertel'};
const SCH_HAND_BOT=[0,[0.17,4500],[0.10,7000],[0.13,2600],[0.07,5000],[0.035,4000]];   // Fehler als Anteil vom Ziel (höchstens das Doppelte) und Zeit je Bot
const SCH_HAND={
  level:SCH_LEVEL,levelFrei:()=>true,
  handModus:()=>typeof levelWahl==='function'&&levelWahl()===1,
  handPlan(){const l=SCH_HAENDE.slice();for(let i=l.length-1;i>0;i--){const k=Math.floor(Math.random()*(i+1));[l[i],l[k]]=[l[k],l[i]];}return l;},
  handZiel(art,rnd){const aus=l=>l[Math.floor(rnd()*l.length)];return art==='seil'?33:art==='strich'?100:art==='kuchen'?50:art==='tank'?aus([25,33,50,60,67,75]):aus([25,33,40,60,67,75]);},
  handFrage(L){const w=SCH_WORT[L.ziel];
    return {tank:'Halten füllt den Tank. Lass los, wenn er '+({25:'zu einem Viertel',33:'zu einem Drittel',50:'genau halb',60:'zu drei Fünfteln',67:'zu zwei Dritteln',75:'zu drei Vierteln'}[L.ziel])+' voll ist.',
      zeiger:'Dreh den Zeiger um <b>'+w+'</b> der Runde weiter.',seil:'Schneide das Seil in <b>drei gleich lange</b> Stücke.',
      strich:'Zieh den Strich so lang wie das <b>Vorbild</b>.',kuchen:'Teile den Kuchen in <b>zwei gleich große</b> Stücke.'}[L.art];},
  // Formen aus dem Seed, auf allen Geräten gleich. Bild 420 × 300.
  handForm(L){
    if(this._hf&&this._hf.seed===L.seed)return this._hf;
    const rnd=schRng(L.seed+11);rnd();const f={seed:L.seed};
    if(L.art==='tank')f.dauer=4.2+rnd()*1.8;             // Sekunden bis randvoll
    if(L.art==='zeiger')f.a0=rnd()*6.2832;
    if(L.art==='strich'){f.lang=110+rnd()*90;f.hoch=rnd()<0.5;}
    if(L.art==='seil'){                                  // Bogen mit zwei Wellen; p = Punkte, w = Weg bis dahin
      const a=40+rnd()*35,b=(12+rnd()*18)*(rnd()<0.5?-1:1),ph=rnd()*6.28;f.p=[];f.w=[0];
      for(let i=0;i<=240;i++){const u=i/240;f.p.push([34+352*u,155+a*Math.sin(u*4.2+ph)*Math.sin(3.1416*u)+b*Math.sin(u*9)*(1-u*0.5)]);if(i)f.w.push(f.w[i-1]+Math.hypot(f.p[i][0]-f.p[i-1][0],f.p[i][1]-f.p[i-1][1]));}
      f.start=[0.08+rnd()*0.1,0.82+rnd()*0.1];}
    if(L.art==='kuchen'){                                // Höhe je Spalte, links und rechts verschieden dick
      const g=0.35+rnd()*0.5,s=rnd()<0.5,p=rnd()*6.28;f.h=[];f.fl=[0];
      for(let i=0;i<100;i++){const u=(i+0.5)/100,q=s?u:1-u,rund=Math.pow(Math.sin(3.1416*u),0.45);f.h.push(rund*(1-g*q)*(1+0.12*Math.sin(u*7+p))*118);f.fl.push(f.fl[i]+f.h[i]);}
      f.start=s?0.78:0.22;}
    return this._hf=f;
  },
  seilPunkt(f,u){const z=u*f.w[240];let i=1;while(i<240&&f.w[i]<z)i++;const q=(z-f.w[i-1])/(f.w[i]-f.w[i-1]||1);return [f.p[i-1][0]+(f.p[i][0]-f.p[i-1][0])*q,f.p[i-1][1]+(f.p[i][1]-f.p[i-1][1])*q];},
  seilNah(f,x,y){let b=0,d=1e9;f.p.forEach((p,i)=>{const e=Math.hypot(p[0]-x,p[1]-y);if(e<d){d=e;b=i;}});return f.w[b]/f.w[240];},
  // ── Spielen ──
  handStart(L){
    const f=this.handForm(L),cv=$('sch2-cv');this.hd={art:L.art,da:false,zieh:null,q:L.art==='seil'?f.start.slice():L.art==='kuchen'?f.start:0,ende:null};
    $('sch2-frage').innerHTML=this.handFrage(L);cv.style.display='block';cv.classList.add('hand');this.handBild(L);
    const b=$('sch2-fertig');b.style.display=L.art==='tank'?'none':'block';b.disabled=true;Klang.fein('bild',{vol:0.6,streu:0,sonst:()=>Klang.tipp()});
  },
  handOrt(e){const c=$('sch2-cv'),r=c.getBoundingClientRect(),l=c.clientLeft||0;return [(e.clientX-r.left-l)/(r.width-2*l)*420,(e.clientY-r.top-l)/(r.height-2*l)*300];},
  handFinger(e,was){
    const L=this.leiter(),h=this.hd;if(!L||L.typ!=='hand'||L.phase!=='tippen'||this.meinTipp!=null||!h||this.r!==L.r)return;
    const [x,y]=this.handOrt(e),f=this.handForm(L);if(e.preventDefault)e.preventDefault();
    if(was==='ab'){
      if(h.zieh)return;                                  // ein Finger genügt
      if(e.target&&e.target.setPointerCapture)try{e.target.setPointerCapture(e.pointerId);}catch(z){}
      h.zieh={id:e.pointerId};Klang.fein('taste',{vol:0.6,streu:0.02,sonst:()=>{}});
      if(h.art==='tank'){h.zieh.t=performance.now();h.da=true;this.handFuellen(L);return;}
      if(h.art==='seil'){const p=h.q.map(u=>this.seilPunkt(f,u)),n=Math.hypot(p[0][0]-x,p[0][1]-y)<=Math.hypot(p[1][0]-x,p[1][1]-y)?0:1;h.zieh.n=n;h.zieh.dx=p[n][0]-x;h.zieh.dy=p[n][1]-y;}   // Der Griff springt nicht unter den Finger
      if(h.art==='kuchen')h.zieh.dx=60+300*h.q-x;
      if(h.art==='zeiger')h.zieh.w=Math.atan2(y-150,x-210);
      if(h.art==='strich'){const g=this.strichEnde(f,h);h.zieh.dx=h.da?g[0]-x:0;h.zieh.dy=h.da?g[1]-y:0;}
      this.handFinger(e,'zieh');return;}
    if(!h.zieh||h.zieh.id!==e.pointerId)return;
    if(was==='zieh'&&h.art!=='tank'){
      if(h.art==='seil'){h.q[h.zieh.n]=this.seilNah(f,x+h.zieh.dx,y+h.zieh.dy);h.da=true;}
      else if(h.art==='kuchen'){h.q=Math.max(0.02,Math.min(0.98,(x+h.zieh.dx-60)/300));h.da=true;}
      else if(h.art==='zeiger'){const w=Math.atan2(y-150,x-210);let d=w-h.zieh.w;d=Math.atan2(Math.sin(d),Math.cos(d));h.zieh.w=w;h.q=Math.max(0,Math.min(0.999,h.q+d/6.2832));if(h.q>0.01)h.da=true;}
      else{h.q=[Math.max(8,Math.min(412,x+h.zieh.dx)),Math.max(8,Math.min(292,y+h.zieh.dy))];h.da=true;}
      $('sch2-fertig').disabled=!h.da;this.handBild(L);}
    if(was==='weg'){h.zieh=null;
      if(h.art==='tank'){if(h.q<0.03){h.q=0;h.da=false;this.handBild(L);}else this.handFertig();}}   // ein Antippen aus Versehen zählt nicht
  },
  handFuellen(L){
    const h=this.hd,lauf=this.lauf,f=this.handForm(L),mal=()=>{if(game!==gSchaetz||this.lauf!==lauf||this.meinTipp!=null||!h.zieh)return;
      h.q=Math.min(1,(performance.now()-h.zieh.t)/1000/f.dauer);this.handBild(L);if(h.q>=1){h.zieh=null;this.handFertig();}else this.bild=requestAnimationFrame(mal);};mal();
  },
  strichStart:f=>f.hoch?[330,270]:[60,235],
  strichEnde(f,h){return Array.isArray(h.q)?h.q:this.strichStart(f);},
  handWert(L,q){                                        // Anteil am Ganzen in vollen Prozent
    const f=this.handForm(L);
    if(L.art==='seil'){const [a,b]=q.slice().sort((x,y)=>x-y);return Math.round(100*Math.max(a,b-a,1-b));}   // das längste Stück
    if(L.art==='kuchen'){const s=q*100,i=Math.min(99,Math.floor(s));return Math.round(100*(f.fl[i]+f.h[i]*(s-i))/f.fl[100]);}
    if(L.art==='strich'){const [x,y]=this.strichStart(f);return Math.round(100*Math.hypot(q[0]-x,q[1]-y)/f.lang);}
    return Math.round(100*q);
  },
  handFertig(){
    const L=this.leiter(),h=this.hd;if(!h||!h.da||!L||L.phase!=='tippen'||this.meinTipp!=null)return;
    const rund=v=>Math.round(v*1000)/1000;h.zieh=null;this.abgeben(this.handWert(L,h.q),Array.isArray(h.q)?h.q.map(rund):rund(h.q));
  },
  // Gegen Bots: eigene Fehler, denn mit dem Finger trifft man genauer als beim Punktezählen (solo.js schätzt weiter für die klassischen Aufgaben)
  handBotPlan(L){
    const [s,t]=SCH_HAND_BOT[soloStufe]||SCH_HAND_BOT[2],z=()=>(Math.random()+Math.random()+Math.random()-1.5)/1.5,f=this.handForm(L);let q;
    if(L.art==='seil')q=[1/3+z()*s*0.7,2/3+z()*s*0.7];
    else if(L.art==='strich'){const [x,y]=this.strichStart(f),l=f.lang*(1+z()*s*2);q=f.hoch?[x,Math.max(8,y-l)]:[Math.min(412,x+l),y];}
    else{q=Math.max(0.03,Math.min(0.97,L.ziel/100*(1+z()*s*2)));if(L.art==='kuchen'){const w=f.fl[100]*q;let i=0;while(f.fl[i+1]<w)i++;q=(i+(w-f.fl[i])/f.h[i])/100;}}
    return {r:L.r,t:L.t+t*(0.8+Math.random()*0.6),v:this.handWert(L,q),m:q};
  },
  // ── Bild ── E = Ergebnisse aller Kinder [{f,m}] in der Auflösung, k = wie weit sie schon da sind (0…1)
  handBild(L,E,k){
    const x=buehneScharf($('sch2-cv'),420,300),f=this.handForm(L),h=this.hd||{q:0},frei=!E,q=h.q,G='#7be0a8',gold='#ffd166';x.clearRect(0,0,420,300);x.lineCap='round';x.lineJoin='round';
    const linie=(a,b,c,d,farbe,br)=>{x.strokeStyle=farbe;x.lineWidth=br;x.beginPath();x.moveTo(a,b);x.lineTo(c,d);x.stroke();},
      punkt=(a,b,r,farbe)=>{x.fillStyle=farbe;x.beginPath();x.arc(a,b,r,0,6.2832);x.fill();x.strokeStyle='#0b101c';x.lineWidth=1.5;x.stroke();},
      alle=fn=>{if(E&&k>0){x.globalAlpha=k;E.forEach((p,i)=>{if(p.m!=null)fn(p,i);});x.globalAlpha=1;}};
    if(L.art==='tank'){
      const y=v=>268-236*v,v=frei?q:L.ziel/100;          // Glas mit Messingrand
      x.fillStyle='rgba(127,216,255,.07)';x.fillRect(130,32,160,236);
      if(v>0){const g=x.createLinearGradient(130,0,290,0);g.addColorStop(0,'#1d6fa8');g.addColorStop(0.35,'#49b6ea');g.addColorStop(1,'#175a8c');x.fillStyle=g;x.fillRect(130,y(v),160,268-y(v));
        x.strokeStyle='#bfeaff';x.lineWidth=3;x.beginPath();for(let i=0;i<=16;i++){const a=130+i*10,b=y(v)+(h.zieh&&!SAFT_RUHIG?2.5*Math.sin(i*0.9+performance.now()/90):0);i?x.lineTo(a,b):x.moveTo(a,b);}x.stroke();}
      if(h.zieh){x.fillStyle='#49b6ea';x.fillRect(204,0,12,Math.max(0,y(v)));}
      x.strokeStyle='#a98445';x.lineWidth=7;x.beginPath();x.moveTo(130,28);x.lineTo(130,268);x.lineTo(290,268);x.lineTo(290,28);x.stroke();linie(142,44,142,250,'rgba(255,255,255,.22)',4);
      if(frei&&!h.da){x.fillStyle='#dfe9ff';x.font='800 20px system-ui';x.textAlign='center';x.fillText('Hier halten',210,160);}
      if(E)linie(112,y(v),308,y(v),G,4);
      alle((p,i)=>{linie(130,y(p.m),290,y(p.m),p.f,3);punkt(i%2?320+(i>>1)*18:100-(i>>1)*18,y(p.m),8,p.f);});
    }else if(L.art==='zeiger'){
      const R=128,z=(v,l)=>[210+Math.cos(f.a0+v*6.2832)*l,150+Math.sin(f.a0+v*6.2832)*l],v=frei?q:L.ziel/100;
      x.fillStyle='#121b31';x.beginPath();x.arc(210,150,R,0,6.2832);x.fill();
      x.fillStyle=frei?'rgba(255,209,102,.2)':'rgba(123,224,168,.2)';x.beginPath();x.moveTo(210,150);x.arc(210,150,R-6,f.a0,f.a0+v*6.2832);x.closePath();x.fill();
      x.strokeStyle='#a98445';x.lineWidth=8;x.beginPath();x.arc(210,150,R,0,6.2832);x.stroke();
      const [sx,sy]=z(0,R-10),[tx,ty]=z(0,R+14);linie(sx,sy,tx,ty,'#ffffff',6);const [ox,oy]=z(0,R-14);linie(210,150,ox,oy,'rgba(255,255,255,.35)',2);
      const [zx,zy]=z(v,R-14);linie(210,150,zx,zy,frei?gold:G,frei?9:5);if(frei)punkt(zx,zy,13,gold);
      alle(p=>{const [a,b]=z(p.m,R-20);linie(210,150,a,b,p.f,3);punkt(a,b,8,p.f);});punkt(210,150,11,'#d8b169');
      if(frei&&!h.da){x.strokeStyle='#dfe9ff';x.lineWidth=3;x.beginPath();x.arc(210,150,R-42,f.a0+0.25,f.a0+1.05);x.stroke();const w=f.a0+1.05,a=210+Math.cos(w)*(R-42),b=150+Math.sin(w)*(R-42);x.fillStyle='#dfe9ff';x.beginPath();x.moveTo(a-Math.sin(w)*13,b+Math.cos(w)*13);x.lineTo(a+Math.cos(w)*8,b+Math.sin(w)*8);x.lineTo(a-Math.cos(w)*8,b-Math.sin(w)*8);x.fill();}
    }else if(L.art==='seil'){
      const weg=(br,farbe,strich)=>{x.strokeStyle=farbe;x.lineWidth=br;x.setLineDash(strich||[]);x.beginPath();f.p.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.stroke();x.setLineDash([]);};
      weg(17,'#5b4120');weg(12,'#c99b58');weg(12,'rgba(91,65,32,.55)',[3,9]);punkt(...f.p[0],10,'#8f6f3a');punkt(...f.p[240],10,'#8f6f3a');
      const quer=(u,l,farbe,br,off)=>{const [a,b]=this.seilPunkt(f,u),[c,d]=this.seilPunkt(f,Math.min(1,u+0.01)),[e,g]=this.seilPunkt(f,Math.max(0,u-0.01)),n=Math.hypot(c-e,d-g)||1,nx=-(d-g)/n,ny=(c-e)/n,s=ny<0?-1:1;linie(a-nx*l,b-ny*l,a+nx*l,b+ny*l,farbe,br);return [a-s*nx*(l+(off||0)),b-s*ny*(l+(off||0))];};
      if(frei)q.forEach(u=>{const p=quer(u,24,'#ffffff',4,12);punkt(p[0],p[1],15,gold);x.strokeStyle='#5b4120';x.lineWidth=3;x.beginPath();x.moveTo(p[0]-5,p[1]-5);x.lineTo(p[0]+5,p[1]+5);x.moveTo(p[0]+5,p[1]-5);x.lineTo(p[0]-5,p[1]+5);x.stroke();});
      else{for(const u of [1/3,2/3])quer(u,30,G,5);alle(p=>p.m.forEach(u=>{const o=quer(u,16,p.f,3,8);punkt(o[0],o[1],7,p.f);}));}
    }else if(L.art==='strich'){
      const [a,b]=this.strichStart(f),vx=f.hoch?40:388,vy=f.hoch?60:40;   // Vorbild liegt, der eigene Strich steht oder umgekehrt schräg versetzt
      x.fillStyle='#dfe9ff';x.font='800 18px system-ui';x.textAlign='left';
      if(f.hoch){linie(vx,vy,vx+f.lang,vy,gold,10);x.fillText('Vorbild',vx-4,vy-20);}else{linie(vx,vy,vx,vy+f.lang,gold,10);x.fillText('Vorbild',vx-92,vy+14);}
      if(frei){const [c,d]=this.strichEnde(f,h);linie(a,b,c,d,'#5aa7ff',10);punkt(a,b,9,'#ffffff');punkt(c,d,h.da?14:17,'#5aa7ff');if(!h.da){x.fillText('Hier ziehen',f.hoch?a-118:a+26,b+6);}}
      else{const l=(v,n)=>f.hoch?[a+n,b,a+n,b-v]:[a,b+n,a+v,b+n];linie(...l(f.lang,0),G,6);alle((p,i)=>{const v=Math.hypot(p.m[0]-a,p.m[1]-b),n=(i%2?1:-1)*(12+(i>>1)*11),s=l(v,n);linie(...s,p.f,4);punkt(s[2],s[3],6,p.f);});}
    }else{
      const X=u=>60+300*u,mal=(o,farbe)=>{x.fillStyle=farbe;x.beginPath();x.moveTo(X(0),155+o);f.h.forEach((v,i)=>x.lineTo(X((i+0.5)/100),155+o-v));x.lineTo(X(1),155+o);for(let i=99;i>=0;i--)x.lineTo(X((i+0.5)/100),155+o+f.h[i]);x.closePath();x.fill();};
      mal(12,'#5e3217');mal(0,'#e9b872');x.save();x.translate(210,155);x.scale(0.9,0.86);x.translate(-210,-155);mal(0,'#f8dcae');x.restore();
      const r=schRng(f.seed+3);for(let i=0;i<34;i++){const j=6+Math.floor(r()*88),v=(r()*2-1)*0.72;x.fillStyle=['#c2413a','#d8643f','#a83246'][i%3];x.beginPath();x.arc(X(j/100),155+f.h[j]*v,3.6,0,6.2832);x.fill();}
      if(frei){linie(X(q),14,X(q),286,'#ffffff',4);punkt(X(q),18,15,gold);punkt(X(q),282,15,gold);}
      else{let i=0;const w=f.fl[100]/2;while(f.fl[i+1]<w)i++;const m=(i+(w-f.fl[i])/f.h[i])/100;linie(X(m),12,X(m),288,G,6);alle((p,n)=>{linie(X(p.m),24,X(p.m),276,p.f,3);punkt(X(p.m),n%2?282:18,8,p.f);});}
    }
  }
};
