/* ═ flotte.js · Bild und Klang: lebendes Meer, Radar, Geschoss, Einschlag, Versenken (Runde 2, 22.12.2026)
   Nur Darstellung, keine Regeln, nichts davon geht ins Netz. Hängt sich nach flotte.js an gFlotte. Fehlt dieser Teil (Node-Proben),
   spielt flotte.js ohne ihn. Das Wasser liegt als zwei bewegte Ebenen unter den Brettern (CSS, kostet das Spiel keine Rechenzeit),
   Geschosse und Einschläge zeichnet eine Leinwand über dem Spiel, die nur läuft, solange sich etwas bewegt. */
const FL_FLUG=460;                                       // ms vom Abschuss bis zum Einschlag
const flWolken={};
function flWolke(f){if(flWolken[f])return flWolken[f];const c=document.createElement('canvas');c.width=c.height=48;const x=c.getContext('2d'),n=parseInt(f.slice(1),16),z=(n>>16)+','+(n>>8&255)+','+(n&255);
  for(const [a,b,r] of [[24,24,22],[17,20,14],[31,27,15],[24,16,13]]){const g=x.createRadialGradient(a,b,0,a,b,r);g.addColorStop(0,'rgba('+z+',.42)');g.addColorStop(0.55,'rgba('+z+',.2)');g.addColorStop(1,'rgba('+z+',0)');x.fillStyle=g;x.fillRect(0,0,48,48);}
  return flWolken[f]=c;}
// Lichtnetz im Wasser: helle Linien zwischen zufälligen Zellen, an den Rändern nahtlos
function flLichtnetz(){const N=160,c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d');if(!x||!x.createImageData)return '';
  let s=11;const zf=()=>(s=(s*16807)%2147483647)/2147483647,P=Array.from({length:20},()=>[zf()*N,zf()*N]),d=x.createImageData(N,N);
  for(let y=0;y<N;y++)for(let i=0;i<N;i++){let a=1e9,b=1e9;const wx=i+5*Math.sin(y*Math.PI*4/N),wy=y+5*Math.sin(i*Math.PI*4/N);
    for(const [px,py] of P){let dx=Math.abs(wx-px)%N,dy=Math.abs(wy-py)%N;if(dx>N/2)dx=N-dx;if(dy>N/2)dy=N-dy;const e=Math.hypot(dx,dy);if(e<a){b=a;a=e;}else if(e<b)b=e;}
    const v=Math.pow(Math.max(0,1-(b-a)/9),2.2),k=(y*N+i)*4;d.data[k]=205;d.data[k+1]=240;d.data[k+2]=255;d.data[k+3]=Math.round(v*235);}
  x.putImageData(d,0,0);return c.toDataURL();}

Object.assign(gFlotte,{
  tief:false,flug:[],gesehen:null,W:null,
  bildNeu(){                                             // neue Partie oder Spielende: nichts Altes fliegt weiter
    this.flug.forEach(f=>clearTimeout(f.t));this.flug=[];this.gesehen=null;this.reihe={};this.mass={};if(this.W)this.W.L.length=0;this._dranTon=undefined;
    if(!this.tief)this.wasser();},
  wasser(){const g=$('g-flotte');if(typeof Image==='undefined'||!g||!g.style||!g.style.setProperty)return;
    const u=flLichtnetz();if(!u)return;g.style.setProperty('--fl-licht','url('+u+')');
    for(const id of ['fl-meer','fl-ziel']){const r=$(id).parentNode;if(!r||!r.dataset||!r.dataset.flrand)return;
      const t=document.createElement('div');t.className='fltief'+(id==='fl-ziel'?' flfremd':'');t.setAttribute('aria-hidden','true');t.innerHTML='<i></i><i></i>'+(id==='fl-ziel'?'<b></b>':'');r.insertBefore(t,r.firstChild);}
    const c=document.createElement('canvas');c.id='fl-wirk';c.setAttribute('aria-hidden','true');g.appendChild(c);
    g.classList.add('fl-nass');this.tief=true;this.W={c,x:c.getContext('2d'),L:[],an:0,l:0};},
  // Mitte eines Feldes. Die Lage der Bretter wird höchstens alle 1,5 s gemessen: Messen mitten im Umbau erzwingt sonst jedes Mal ein Layout
  mitte(id,i){const t=performance.now(),M=this.mass=this.mass||{};let m=M[id];
    if(!m||!(m.w>0)||innerWidth<=640||t-m.t>1500||m.b!==innerWidth||m.h!==innerHeight){const z=$(id)&&$(id).children;if(!z||!z[63]||!z[0].getBoundingClientRect)return null;const a=z[0].getBoundingClientRect(),e=z[63].getBoundingClientRect();
      m=M[id]={t,b:innerWidth,h:innerHeight,x:a.left,y:a.top,w:(e.right-a.left)/8,g:(e.bottom-a.top)/8};}
    return m.w>0?{x:m.x+(i%8+0.5)*m.w,y:m.y+((i>>3)+0.5)*m.g,b:m.w}:null;},
  pan(p){return p&&typeof innerWidth==='number'?Math.max(-0.6,Math.min(0.6,(p.x/innerWidth-0.5)*1.3)):0;},
  /* Neue Schüsse starten einen Flug; Antworten auf Schüsse, die noch fliegen, werden aus der Sicht x herausgeschnitten.
     Gibt zurück, ob noch etwas fliegt. Der erste Blick auf eine Partie setzt nur den Stand: Altes fliegt nicht noch einmal. */
  fluege(x,r){
    if(!this.tief||!this.los){this.gesehen=null;return false;}
    const n={A:x.sA.length,B:x.sB.length},alt=this.gesehen;this.gesehen=n;
    if(alt)for(const s of ['A','B'])if(n[s]>alt[s]){const k=n[s]-1,S=s==='A'?x.sA:x.sB;this.starte(s,k,S[k].i,r);}
    const t=performance.now();this.flug=this.flug.filter(f=>f.bis>t);
    for(const f of this.flug){const q=f.s==='A'?'aB':'aA';if(x[q].length>f.k)x[q]=x[q].slice(0,f.k);}
    return this.flug.length>0;},
  brettVon(s,r){return (r==='B')===(s==='A')?'fl-meer':'fl-ziel';},
  starte(s,k,i,r){
    const id=this.brettVon(s,r),z=this.mitte(id,i),t=performance.now(),mein=s===r;
    if(this.flug.length>3||!z||document.hidden)return;     // Brett nicht zu sehen (Handy): ohne Flug
    // Woher: eigene Schüsse aus einem eigenen Schiff, das noch schwimmt. Fremde kommen von außen, nie von einem Ort, der etwas verrät.
    let von=null;if(mein&&this.flotte){const weg=new Set(flSchiffeVon(this.a).flat()),L=this.flotte.filter(q=>!weg.has(q[0])),q=L[k%Math.max(1,L.length)];if(q)von=this.mitte('fl-meer',q[Math.floor(q.length/2)]);}
    const start=!!von;if(!von){const b=$(id).getBoundingClientRect(),hoch=innerHeight>innerWidth;von=hoch?{x:b.left+b.width/2,y:id==='fl-meer'?b.top-20:b.bottom+30,b:z.b}:{x:id==='fl-meer'?b.left-30:b.right+30,y:b.top+b.height*0.35,b:z.b};}
    const d=SAFT_RUHIG?120:FL_FLUG;this.flug.push({s,k,bis:t+d-4,t:setTimeout(()=>{if(game===gFlotte)this.render();},d)});
    Klang.fein('abschuss',{vol:mein?0.6:0.4,pan:this.pan(von),hoehe:mein?1:0.9,sonst:()=>{if(mein)Klang.tipp();}});
    if(SAFT_RUHIG)return;
    this.geschoss(von.x,von.y,z.x,z.y,z.b,d);
    if(start){const w=Math.atan2(z.y-von.y,z.x-von.x),b=z.b,wolke=(r,f,dx,dy,ms,nach)=>Regung.stueck('width:'+2*r+'px;height:'+2*r+'px;border-radius:50%;opacity:0;background:radial-gradient(closest-side,'+f+',transparent)',   // Mündungsfeuer, aus demselben Grund nicht auf der Leinwand
        [{transform:'translate('+(von.x-r)+'px,'+(von.y-r)+'px) scale(.45)',opacity:1},{transform:'translate('+(von.x-r+dx)+'px,'+(von.y-r+dy)+'px) scale(1.25)',opacity:0}],{duration:ms,delay:nach,easing:'ease-out',fill:'none'});
      wolke(b*0.5,'#fffce8,rgba(255,196,92,.85) 40%',0,0,170,0);wolke(b*0.42,'rgba(232,238,248,.8)',Math.cos(w)*30,-20,600,20);}},
  // Das Geschoss fliegt als eigenes kleines Bild, das der Browser allein bewegt: Schatten, Rauch dahinter, Kugel. Als Teil der
  // Leinwand spannte es sie jedes Mal über beide Meere, das kostete beim schnellen Feuern Bilder.
  geschoss(x0,y0,x1,y1,g,d){const bogen=Math.min(130,Math.hypot(x1-x0,y1-y0)*0.26),R=g*0.26,mal=(css,hoch,gr,nach,o)=>{const F=[];
      for(let k=0;k<=8;k++){const q=k/8,h=4*q*(1-q);F.push({transform:'translate('+(x0+(x1-x0)*q-R)+'px,'+(y0+(y1-y0)*q-hoch*bogen*h-R)+'px) scale('+gr*(0.5+0.5*h)+')',opacity:o});}
      Regung.stueck('width:'+2*R+'px;height:'+2*R+'px;border-radius:50%;opacity:0;'+css,F,{duration:d,delay:nach,fill:'none'});};
    mal('background:radial-gradient(closest-side,rgba(3,16,31,.75),transparent)',0,1.2,0,0.6);
    mal('background:radial-gradient(closest-side,rgba(223,232,244,.7),transparent)',1,1.1,45,0.6);
    mal('background:radial-gradient(circle at 34% 30%,#fff3c9,#e8b65a 38%,#4a3414)',1,1,0,1);},
  // Ein Schuss kommt an. art w Wasser · t Treffer · v versenkt; an = Antworten des Schützen bis hierher
  einschlag(art,id,i,fremd,an){
    const z=i==null?null:this.mitte(id,i),pan=this.pan(z),R=this.reihe;
    if(art==='w'){R[id]=0;Klang.fein('platsch',{vol:0.6,pan,sonst:()=>Klang.wand()});if(z)this.saeule(z);return;}
    const n=R[id]=(R[id]||0)+1;
    if(art==='t'){Klang.fein(fremd?'getroffen':'treffer',{vol:fremd?0.7:0.85,pan,streu:0,hoehe:fremd?1:Math.pow(2,[0,0,2,4,5,7][Math.min(5,n)]/12),sonst:()=>Klang.treffer(780)});   // eigene Trefferserie steigt an
      if(z)this.brand(z,1);return;}
    Klang.fein(fremd?'verloren':'versenkt',{vol:fremd?0.75:1,pan,streu:0,sonst:()=>{Klang.crash();if(!fremd)Klang.punkt();}});
    const teil=String(an[an.length-1]).slice(1).split('.').map(Number),P=teil.map(q=>this.mitte(id,q)).filter(Boolean);if(!P.length)return;
    P.forEach((p,k)=>this.dazu({a:'spaeter',d:k*95+1,fn:()=>this.brand(p,1.25)}));              // Explosionen laufen am Rumpf entlang
    const m={x:P.reduce((a,p)=>a+p.x,0)/P.length,y:P.reduce((a,p)=>a+p.y,0)/P.length},b=P[0].b;
    this.dazu({a:'spaeter',d:P.length*95+60,fn:()=>{this.dazu({a:'ring',x:m.x,y:m.y,r:b*(P.length*0.5+1.4),dick:5,f:'#e9f7ff',d:900});this.dazu({a:'ring',x:m.x,y:m.y,r:b*(P.length*0.5+0.5),dick:3,f:'#bfe6ff',d:1200});
      for(let k=0;k<(SAFT_RUHIG?0:14);k++){const p=P[k%P.length];this.dazu({a:'blase',x:p.x+(Math.random()-0.5)*b*0.7,y:p.y+(Math.random()-0.5)*b*0.5,r:1.6+Math.random()*3.4,d:500+Math.random()*900,nach:Math.random()*700});}}});},
  saeule(z){const b=z.b;                                  // Wassersäule: Strahl hoch, Tropfen, zwei Ringe auf dem Wasser
    this.dazu({a:'ring',x:z.x,y:z.y,r:b*0.75,dick:4,f:'#f2fbff',d:620});this.dazu({a:'ring',x:z.x,y:z.y,r:b*1.25,dick:2,f:'#bfe6ff',d:980});if(SAFT_RUHIG)return;
    this.dazu({a:'strahl',x:z.x,y:z.y+b*0.12,b:b*0.5,h:b*1.5,d:560});
    for(let k=0;k<14;k++){const w=-Math.PI/2+(Math.random()-0.5)*1.5,v=b*(0.045+Math.random()*0.075);this.dazu({a:'tropfen',x:z.x,y:z.y-b*0.2,vx:Math.cos(w)*v,vy:Math.sin(w)*v*1.5,g:b*0.0062,r:1.4+Math.random()*2.6,d:520+Math.random()*260});}},
  brand(z,k){const b=z.b*k;this.dazu({a:'blitz',x:z.x,y:z.y,r:b*1.05,d:300});this.dazu({a:'ring',x:z.x,y:z.y,r:b*1.15,dick:4,f:'#ffe2a0',d:420});if(SAFT_RUHIG)return;
    for(let i=0;i<8;i++){const w=Math.random()*7,v=b*(0.07+Math.random()*0.1);this.dazu({a:'stueck',x:z.x,y:z.y,vx:Math.cos(w)*v,vy:Math.sin(w)*v-b*0.05,g:b*0.0055,w,dw:(Math.random()-0.5)*0.5,r:2.5+Math.random()*4,f:['#8ea0b8','#ffb35c','#5b6a80','#ffe08a'][i%4],d:520+Math.random()*320});}
    this.rauch(z.x,z.y-4,'#3a4254',2,{vx:0.25,vy:-0.9,r:b*0.27,d:1000,breit:b*0.4});this.rauch(z.x,z.y,'#ffb76a',1,{vx:0,vy:-0.4,r:b*0.2,d:380,breit:b*0.3});},
  rauch(x,y,f,n,o){for(let i=0;i<n;i++)this.dazu({a:'rauch',x:x+(Math.random()-0.5)*o.breit,y:y+(Math.random()-0.5)*o.breit*0.5,vx:o.vx*(0.6+Math.random()*0.8)+(Math.random()-0.5)*0.4,vy:o.vy*(0.6+Math.random()*0.8),
    r:o.r*(0.8+Math.random()*0.7),w:Math.random()*6,f,d:o.d*(0.7+Math.random()*0.6)});},
  losKlang(){this.mass={};Klang.fein('horn',{vol:0.8,streu:0,sonst:()=>Klang.countdown(true)});},
  // Schiffe abgesetzt (Ziehen, Drehen, neu verteilt): Felder plumpsen ins Wasser
  gesetzt(F){if(!this.tief)return;const viele=F.length>4;Klang.fein('setzen',{vol:0.6,hoehe:viele?0.9:1.18-F.length*0.07,sonst:()=>Klang.zug()});
    Regung.reihe(F.map(i=>$('fl-meer').children[i]),'plopp',viele?14:18);const p=this.mitte('fl-meer',F[Math.floor(F.length/2)]);if(p&&!viele)this.dazu({a:'ring',x:p.x,y:p.y,r:p.b*(F.length*0.5+0.6),dick:3,f:'#d8f2ff',d:560});},
  // Leiser Ortungston, wenn die Reihe an dieses Kind kommt (aus render, einmal je Wechsel)
  amZug(an){if(an===this._dranTon)return;const neu=an&&this._dranTon===false;this._dranTon=an;if(neu)Klang.fein('ortung',{vol:0.4,pan:0.25,streu:0,start:0.3});},   // nach dem Einschlag, nicht darüber
  dazu(o){const W=this.W;if(!W)return;o.t=performance.now()+(o.nach||0);W.L.push(o);if(W.L.length>190)W.L.splice(0,W.L.length-190);if(!W.an){W.l=W.t0=performance.now();W.an=requestAnimationFrame(()=>this.wirkZeichnen());}},
  wirkZeichnen(){
    const W=this.W,x=W.x,c=W.c,t=performance.now(),wieder=()=>{W.an=requestAnimationFrame(()=>this.wirkZeichnen());};
    // Kommt das Gerät nicht nach, zeichnet die Wirkung nur jedes zweite Bild: Spiel und Finger gehen vor
    W.last=(W.last||16)*0.85+Math.min(60,t-(W.t0||t-16))*0.15;W.t0=t;if(W.last>19&&t-W.l<30){wieder();return;}
    const dt=Math.min(4,(t-W.l)/16.67);W.l=t;W.an=0;
    if(game!==gFlotte)W.L.length=0;
    if(!W.L.length){c.width=c.height=1;W.R=null;c.style.width=c.style.height='1px';return;}   // Ruhe: keine Fläche, keine Kosten
    this.ausschnitt(W);const k=W.k;x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,c.width,c.height);x.setTransform(k,0,0,k,-W.R[0]*k,-W.R[1]*k);
    const L=W.L;W.L=[];
    for(const p of L){const q=(t-p.t)/p.d;if(q<0){W.L.push(p);continue;}if(q>=1){if(p.a==='spaeter')p.fn();continue;}
      W.L.push(p);if(p.a==='spaeter')continue;this.malen(x,p,q,dt);}
    x.globalAlpha=1;if(!W.an)wieder();
  },
  // Die Leinwand ist nur so groß wie das, was sich bewegt: Ein Bild über den ganzen Schirm kostete auf langsamen Geräten mehr als alles andere
  ausschnitt(W){let l=1e9,o=1e9,r=-1e9,u=-1e9;const nimm=(a,b,c,d)=>{if(a<l)l=a;if(b<o)o=b;if(c>r)r=c;if(d>u)u=d;};
    for(const p of W.L){if(p.a==='spaeter')continue;const m=p.a==='strahl'?p.h*1.2:p.a==='ring'||p.a==='blitz'?p.r+6:p.a==='rauch'?p.r*2.9+4:p.a==='blase'?12:16;nimm(p.x-m,p.y-m,p.x+m,p.y+m);}
    const R=W.R;if(l>r&&R)return;const q=32,n=[Math.max(0,Math.floor(l/q)*q),Math.max(0,Math.floor(o/q)*q),Math.min(innerWidth,Math.ceil(r/q)*q),Math.min(innerHeight,Math.ceil(u/q)*q)];if(n[2]<=n[0]||n[3]<=n[1]){n[0]=n[1]=0;n[2]=n[3]=q;}
    const fl=z=>(z[2]-z[0])*(z[3]-z[1]);
    if(R&&n[0]>=R[0]&&n[1]>=R[1]&&n[2]<=R[2]&&n[3]<=R[3]&&fl(n)>fl(R)*0.6)return;                 // passt noch und ist nicht viel zu groß
    if(R&&fl(n)>fl(R)*0.6){n[0]=Math.min(n[0],R[0]);n[1]=Math.min(n[1],R[1]);n[2]=Math.max(n[2],R[2]);n[3]=Math.max(n[3],R[3]);}
    const k=W.k=Math.min(1.25,window.devicePixelRatio||1),c=W.c;W.R=n;c.width=Math.round((n[2]-n[0])*k);c.height=Math.round((n[3]-n[1])*k);
    c.style.left=n[0]+'px';c.style.top=n[1]+'px';c.style.width=n[2]-n[0]+'px';c.style.height=n[3]-n[1]+'px';},
  malen(x,p,q,dt){
    if(p.a==='ring'){x.globalAlpha=(1-q)*0.9;x.strokeStyle=p.f;x.lineWidth=Math.max(0.6,p.dick*(1-q));x.beginPath();x.ellipse(p.x,p.y,Math.max(0.1,p.r*Ease.raus(q)),Math.max(0.1,p.r*0.8*Ease.raus(q)),0,0,7);x.stroke();}
    else if(p.a==='blitz'){const r=p.r*(0.55+0.45*Ease.raus(q)),a=1-q,g=x.createRadialGradient(p.x,p.y,0,p.x,p.y,r);g.addColorStop(0,'rgba(255,252,232,'+a+')');g.addColorStop(0.35,'rgba(255,196,92,'+0.85*a+')');g.addColorStop(1,'rgba(255,110,40,0)');x.globalAlpha=1;x.fillStyle=g;x.fillRect(p.x-r,p.y-r,2*r,2*r);}
    else if(p.a==='strahl'){const H=p.h*(q<0.35?Ease.raus(q/0.35):1-Ease.rein((q-0.35)/0.65)),B=p.b*(1-0.35*q),a=q<0.6?0.92:0.92*(1-(q-0.6)/0.4);if(H<1)return;
      const g=x.createLinearGradient(0,p.y-H,0,p.y);g.addColorStop(0,'rgba(255,255,255,.95)');g.addColorStop(0.5,'rgba(196,233,255,.85)');g.addColorStop(1,'rgba(120,190,235,.55)');x.globalAlpha=a;x.fillStyle=g;
      x.beginPath();x.moveTo(p.x-B/2,p.y);x.quadraticCurveTo(p.x-B*0.16,p.y-H*0.45,p.x-B*0.26,p.y-H*0.9);x.quadraticCurveTo(p.x,p.y-H*1.14,p.x+B*0.26,p.y-H*0.9);x.quadraticCurveTo(p.x+B*0.16,p.y-H*0.45,p.x+B/2,p.y);x.fill();
      x.fillStyle='rgba(255,255,255,.75)';x.beginPath();x.ellipse(p.x,p.y,B*0.62,B*0.24,0,0,7);x.fill();}
    else if(p.a==='rauch'){const ab=Math.pow(0.97,dt);p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=ab;p.vy*=ab;const r=p.r*(1+q*1.9);x.save();x.translate(p.x,p.y);x.rotate(p.w+q);x.globalAlpha=Math.min(1,(1-q)*1.5);x.drawImage(flWolke(p.f),-r,-r,2*r,2*r);x.restore();}
    else if(p.a==='blase'){x.globalAlpha=(1-q)*0.85;x.strokeStyle='#e9f7ff';x.lineWidth=1.3;x.beginPath();x.arc(p.x,p.y-q*8,p.r*(0.5+q*0.7),0,7);x.stroke();}
    else{if(p.a==='stueck'){const ab=Math.pow(0.93,dt);p.vx*=ab;p.vy*=ab;}                      // Trümmer bremsen: Sie bleiben am Feld, und die Leinwand bleibt klein
      p.vy+=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;x.globalAlpha=Math.min(1,(1-q)*2);
      if(p.a==='tropfen'){x.fillStyle='#e6f6ff';x.beginPath();x.arc(p.x,p.y,p.r*(1-q*0.4),0,7);x.fill();}
      else{p.w+=p.dw*dt;x.save();x.translate(p.x,p.y);x.rotate(p.w);x.fillStyle=p.f;x.fillRect(-p.r,-p.r*0.5,2*p.r,p.r);x.restore();}}
  }
});
