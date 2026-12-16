/* ════════════ SPIEL · SCHLANGEN-ARENA (2–8 · braucht Blitz) ══════════════════
   v16.16 (Zero 13.12.: „arbeite durch“, PLAN_ARENA_V16 Teil 3, Echtzeit-Gruppe).
   Raster 32×24, der Host rechnet alle 110 ms einen Schritt (snSchritt, rein und
   testbar), alle anderen schicken nur ihre Richtung ({t:'sd',d}). Zustand an
   alle ({t:'ss'}). Niemand scheidet aus: wer verunglückt, zerfällt zu Futter
   und kommt nach 3 s mit einer kleinen Schlange zurück. Gezählt werden
   gefressene Äpfel in 90 s. */
// v16.61: Joypad über einen Alias, damit Suiten diese Datei auch ohne js/fx/joypad.js laden (stille Attrappe)
const snJp=typeof Joypad!=='undefined'?Joypad:{an:()=>false,ein(){},aus(){},stick:()=>({reset(){}}),kreuz:()=>({}),wischen(){},beiWechsel(){}};
const SN_C=32,SN_R=24,SN_TAKT=110,SN_ZEIT=90000,SN_ZURUECK=3000,SN_FUTTER=5;
const SN_DIR=[[0,-1],[1,0],[0,1],[-1,0]];
function snFrei(st,belegt,i){return i>=0&&i<SN_C*SN_R&&!belegt.has(i);}
// Startplatz: 3 freie Felder in einer Reihe, weit weg von anderen Köpfen
function snSpawn(st,rnd){
  rnd=rnd||Math.random;
  const belegt=new Set();Object.values(st.sn).forEach(k=>k.forEach(i=>belegt.add(i)));
  let best=null,bestW=-1;
  for(let v=0;v<60;v++){
    const d=Math.floor(rnd()*4),c=3+Math.floor(rnd()*(SN_C-6)),r=3+Math.floor(rnd()*(SN_R-6));
    const [dx,dy]=SN_DIR[d],k=[0,1,2].map(n=>(r-dy*n)*SN_C+(c-dx*n));
    if(!k.every(i=>snFrei(st,belegt,i))||belegt.has((r+dy)*SN_C+c+dx))continue;
    let w=99;Object.values(st.sn).forEach(o=>{if(!o.length)return;const h=o[0];w=Math.min(w,Math.abs(h%SN_C-c)+Math.abs(Math.floor(h/SN_C)-r));});
    if(w>bestW){bestW=w;best={k,d};}
  }
  return best;
}
function snFutterNeu(st,rnd){
  rnd=rnd||Math.random;
  const belegt=new Set(st.f);Object.values(st.sn).forEach(k=>k.forEach(i=>belegt.add(i)));
  for(let v=0;v<200&&st.f.length<SN_FUTTER+Math.ceil(Object.keys(st.sn).length/2);v++){
    const i=Math.floor(rnd()*SN_C*SN_R);if(!belegt.has(i)){st.f.push(i);belegt.add(i);}
  }
}
// Ein Schritt. st={sn:{jid:[kopf,…]},dir:{jid:d},tot:{jid:msBisZurueck},f:[…],pk:{jid:n}}
function snSchritt(st,wunsch,dt,rnd){
  const ev=[],ids=Object.keys(st.sn);
  ids.forEach(j=>{const w=wunsch[j];if(w!=null&&(w+2)%4!==st.dir[j]&&st.sn[j].length)st.dir[j]=w;});
  const neu={},waechst={};
  ids.forEach(j=>{const k=st.sn[j];if(!k.length)return;
    const h=k[0],c=h%SN_C,r=Math.floor(h/SN_C),[dx,dy]=SN_DIR[st.dir[j]];
    const nc=c+dx,nr=r+dy;neu[j]=(nc<0||nc>=SN_C||nr<0||nr>=SN_R)?-1:nr*SN_C+nc;
    waechst[j]=neu[j]>=0&&st.f.includes(neu[j]);});
  const belegt=new Map();
  ids.forEach(j=>{const k=st.sn[j];k.forEach((i,n)=>{if(n===k.length-1&&!waechst[j])return;belegt.set(i,(belegt.get(i)||0)+1);});});
  const kopfZahl=new Map();Object.values(neu).forEach(i=>kopfZahl.set(i,(kopfZahl.get(i)||0)+1));
  const sterben=ids.filter(j=>j in neu&&(neu[j]<0||belegt.has(neu[j])||kopfZahl.get(neu[j])>1));
  ids.forEach(j=>{if(!(j in neu)||sterben.includes(j))return;
    const k=st.sn[j];k.unshift(neu[j]);
    if(waechst[j]){st.f.splice(st.f.indexOf(neu[j]),1);st.pk[j]=(st.pk[j]||0)+1;ev.push(['iss',j,neu[j]]);}
    else k.pop();});
  sterben.forEach(j=>{const k=st.sn[j];ev.push(['tot',j,k[0]]);
    k.forEach((i,n)=>{if(n%2===0&&!st.f.includes(i))st.f.push(i);});   // zerfällt zu Futter
    st.sn[j]=[];st.tot[j]=SN_ZURUECK;});
  ids.forEach(j=>{if(st.sn[j].length||!(st.tot[j]>0)||sterben.includes(j))return;   // Uhr läuft erst ab dem nächsten Schritt
    st.tot[j]-=dt;if(st.tot[j]<=0){const p=snSpawn(st,rnd);if(p){st.sn[j]=p.k;st.dir[j]=p.d;st.tot[j]=0;ev.push(['da',j]);}else st.tot[j]=200;}});
  snFutterNeu(st,rnd);
  return ev;
}
const gSchlange={
  title:'🐍 Schlangen-Arena',
  st:null,wunsch:{},meinD:null,raf:0,takt:0,lauf:false,over:false,start:0,ende:0,
  init(){
    const ids=orderIds();
    this.st={sn:{},dir:{},tot:{},f:[],pk:{}};this.wunsch={};this.meinD=null;this.over=false;this.lauf=false;this.fx={};Saft.reset();
    if(isHost){ids.forEach(j=>{this.st.sn[j]=[];this.st.tot[j]=0;this.st.pk[j]=0;});
      ids.forEach(j=>{const p=snSpawn(this.st);if(p){this.st.sn[j]=p.k;this.st.dir[j]=p.d;}});snFutterNeu(this.st);this.senden(null,true);}
    if(this.raf)cancelAnimationFrame(this.raf);
    const loop=()=>{this.zeichne();this.raf=requestAnimationFrame(loop);};this.raf=requestAnimationFrame(loop);
    clearInterval(this.takt);
    runCountdown(()=>{if(game!==gSchlange)return;this.lauf=true;this.start=now();this.ende=this.start+SN_ZEIT;
      if(isHost)this.takt=setInterval(()=>this.schritt(),SN_TAKT);});
    this.punkte();this.hinweis();
  },
  senden(rest,sicher){(sicher?rtSend:rtSendSchnell)({t:'ss',s:{sn:this.st.sn,f:this.st.f,pk:this.st.pk,tot:this.st.tot,dir:this.st.dir},r:rest==null?SN_ZEIT:rest});},   // v16.44: laufender Takt schnell
  schritt(){
    if(!this.lauf||this.over)return;
    orderIds().forEach(j=>{if(!(j in this.st.sn)){this.st.sn[j]=[];this.st.tot[j]=1;this.st.pk[j]=0;}});   // spät Hinzugekommene
    Object.keys(this.st.sn).forEach(j=>{if(!orderIds().includes(j)){delete this.st.sn[j];delete this.st.dir[j];}});
    if(this.meinD!=null)this.wunsch[myJid]=this.meinD;
    const ev=snSchritt(this.st,this.wunsch,SN_TAKT);this.wunsch={};
    this.ereignisse(ev);
    const rest=Math.max(0,this.ende-now());
    this.senden(rest);
    if(rest<=0)this.fertig();
  },
  richtung(d){
    if(!this.lauf||this.over)return;
    this.meinD=d;this.knopfLicht(d);
    if(!isHost)rtSend({t:'sd',d});
  },
  // fein B9 (Betatest 2A): der gedrückte Richtungsknopf leuchtet kurz gold auf, auch bei Taste und Wischen
  knopfLicht(d){
    const b=document.querySelector&&document.querySelector('#sn-pad [data-d="'+d+'"]');
    if(!b||!b.animate)return;
    b.animate([{background:'rgba(255,209,102,.55)',borderColor:'#ffd166'},{background:'#0b101c'}],{duration:SAFT_RUHIG?120:260,easing:'ease-out'});
  },
  hinweis(){const g=$('g-schlange'),h=g&&g.querySelector&&g.querySelector('.hint');if(!h)return;
    h.textContent=(snJp.an()?'Wische auf dem Feld oder lenke mit dem Steuerkreuz.':'Pfeiltasten oder W A S D lenken.')   // v16.61: Kreuz nur bei Berührung
      +' Friss Äpfel! Wer anstößt, kommt nach 3 Sekunden zurück.';},
  onRt(from,d){
    if(d.t==='sd'&&isHost){this.wunsch[from]=d.d;return;}
    if(d.t==='ss'&&!isHost){
      const alt=this.st;this.st=d.s;this.rest=d.r;
      // Ereignisse aus dem Unterschied (Ton/Funken auch beim Gast)
      const ev=[];Object.keys(d.s.pk).forEach(j=>{if((d.s.pk[j]||0)>((alt.pk||{})[j]||0))ev.push(['iss',j,d.s.sn[j]&&d.s.sn[j][0]]);});
      Object.keys(d.s.sn).forEach(j=>{if(alt.sn&&alt.sn[j]&&alt.sn[j].length&&!d.s.sn[j].length)ev.push(['tot',j,alt.sn[j][0]]);});
      this.ereignisse(ev);
      if(!this.lauf&&d.r<SN_ZEIT){this.lauf=true;}
      if(d.r<=0)this.fertig();
      return;
    }
    if(d.t==='sw'&&!isHost){this.st.pk=d.pk;this.fertig();}
  },
  ereignisse(ev){
    let neuPkt=false;
    ev.forEach(([art,j,i])=>{
      const x=(i%SN_C+.5)*15,y=(Math.floor(i/SN_C)+.5)*15;
      if(art==='iss'){neuPkt=true;if(j===myJid)Klang.punkt();BotFig.punkt(j);Saft.funken(x,y,'#ff6b6b',8,1.6,16);}
      if(art==='tot'&&i!=null){Klang.crash();BotFig.pech(j);Saft.funken(x,y,colorOf(j),22,2.6,30);Saft.schuettel(j===myJid?6:2.5);}
    });
    if(neuPkt)this.punkte();
  },
  punkte(){
    const pk=this.st.pk||{};
    $('sn-stand').innerHTML=orderIds().map(j=>({j,p:pk[j]||0})).sort((a,b)=>b.p-a.p)
      .map(x=>'<div class="chip"><span class="cd" style="background:'+colorOf(x.j)+'"></span>'+(x.j===myJid?'Du':esc(nameOf(x.j)))+' '+x.p+'</div>').join('');
  },
  fertig(){
    if(this.over)return;this.over=true;this.lauf=false;clearInterval(this.takt);
    if(isHost)rtSend({t:'sw',pk:this.st.pk});
    this.punkte();
    const st=orderIds().map(j=>({j,p:this.st.pk[j]||0})).sort((a,b)=>b.p-a.p);
    if((typeof soloAllein!=='undefined'&&soloAllein)){                          // v16.55: allein zählt die Bestmarke
      const p=st[0]?st[0].p:0,f=n=>n+(n===1?' Apfel':' Äpfel'),b=alleinBestmarke('aepfel',p,f);
      setTimeout(()=>{if(game===gSchlange)showOverlay(b.neu&&b.alt>0?'🎉 Neue Bestmarke!':'🐍 '+f(p)+' gefressen!',(b.neu&&b.alt>0?f(p)+'. ':'')+b.text);},700);
      return;}
    // Codex P0 (16.12.): Gleichstand an der Spitze ist Gleichstand, nie ein Sieger nach der Reihenfolge der Plätze (ergebnisRang, ui.js)
    setTimeout(()=>{if(game===gSchlange)ergebnisRang(st,'Du hast am meisten gefressen!',n=>n+' hat am meisten gefressen!',
      st.map(x=>(x.j===myJid?'Du':nameOf(x.j))+': '+x.p).join(', '));},700);
  },
  zeichne(){
    const cv=$('sn-cv'),x=cv.getContext('2d'),W=SN_C*15,H=SN_R*15,st=this.st;
    x.save();Saft.ruckAnwenden(x);
    x.fillStyle='#08101c';x.fillRect(-20,-20,W+40,H+40);
    if(!Bild.flaeche(x,'sn_boden',W,H)){
      x.fillStyle='rgba(90,167,255,.06)';
      for(let r=0;r<SN_R;r++)for(let c=(r%2);c<SN_C;c+=2)x.fillRect(c*15,r*15,15,15);
    }
    (st.f||[]).forEach(i=>{const cx=(i%SN_C+.5)*15,cy=(Math.floor(i/SN_C)+.5)*15;
      if(Bild.zeichne(x,'sn_apfel',cx,cy,15,15))return;
      Saft.leucht(x,'#ff6b6b',10,()=>{x.fillStyle='#ff6b6b';x.beginPath();x.arc(cx,cy,5,0,7);x.fill();});
      x.fillStyle='#3ddc97';x.fillRect(cx-1,cy-8,2,4);});
    Object.keys(st.sn||{}).forEach(j=>{const k=st.sn[j];if(!k||!k.length)return;const f=colorOf(j);
      if(Bild.da('sn_kopf')&&Bild.da('sn_glied')){                // Bild-Schlange: Glieder, Schwanz und Kopf gedreht
        const mitte=i=>[(i%SN_C+.5)*15,(Math.floor(i/SN_C)+.5)*15];
        for(let n=k.length-1;n>=0;n--){const [cx,cy]=mitte(k[n]),v=n>0?mitte(k[n-1]):null;
          const w=n===0?[0,-Math.PI/2,0,Math.PI/2,Math.PI][((st.dir||{})[j]||0)===0?1:((st.dir||{})[j]===1?0:((st.dir||{})[j]===2?3:4))]:Math.atan2(v[1]-cy,v[0]-cx);
          const name=n===0?'sn_kopf':(n===k.length-1&&Bild.da('sn_schwanz')?'sn_schwanz':'sn_glied');
          Bild.zeichne(x,name,cx,cy,n===0?17:15,n===0?17:15,name==='sn_schwanz'?w+Math.PI:w,f);}
        if(j===myJid){const h=k[0];x.strokeStyle='rgba(255,255,255,.7)';x.lineWidth=1.5;x.strokeRect(h%SN_C*15,Math.floor(h/SN_C)*15,15,15);}
        return;
      }
      x.globalAlpha=1;
      k.forEach((i,n)=>{const cx=i%SN_C*15,cy=Math.floor(i/SN_C)*15;x.fillStyle=f;x.globalAlpha=n?Math.max(.45,1-n*.03):1;
        x.beginPath();x.roundRect?x.roundRect(cx+1,cy+1,13,13,4):x.rect(cx+1,cy+1,13,13);x.fill();});
      x.globalAlpha=1;
      const h=k[0],hx=(h%SN_C+.5)*15,hy=(Math.floor(h/SN_C)+.5)*15,d=SN_DIR[(st.dir||{})[j]||0];
      x.fillStyle='#fff';[[-1],[1]].forEach(([s])=>{x.beginPath();x.arc(hx+d[0]*3+d[1]*s*3,hy+d[1]*3-d[0]*s*3,2.2,0,7);x.fill();});
      if(j===myJid){x.strokeStyle='#fff';x.lineWidth=2;x.strokeRect(h%SN_C*15,Math.floor(h/SN_C)*15,15,15);}
    });
    if(this.lauf&&!this.over){const rest=isHost?Math.max(0,this.ende-now()):(this.rest||0);
      x.fillStyle='rgba(255,255,255,.6)';x.font='700 13px system-ui';x.textAlign='right';x.fillText(Math.ceil(rest/1000)+' s',W-8,16);}
    if((st.tot||{})[myJid]>0&&this.lauf){                // fein B9: sichtbarer Countdown 3, 2, 1 bis zum Wiedererscheinen
      const sek=Math.max(1,Math.ceil(st.tot[myJid]/1000));
      x.fillStyle='rgba(255,255,255,.8)';x.font='800 18px system-ui';x.textAlign='center';
      x.fillText('Gleich bist du wieder da!',W/2,H/2-34);
      x.fillStyle='#ffd166';x.font='900 56px system-ui';x.fillText(String(sek),W/2,H/2+30);}
    Saft.zeichne(x,1,W,H);
    x.restore();
  },
  onLeave(){this.punkte();},
  destroy(){if(this.raf)cancelAnimationFrame(this.raf);this.raf=0;clearInterval(this.takt);this.takt=0;}
};
addEventListener('keydown',e=>{
  if(gameId!=='schlange')return;
  const k=String(e.key||''),m={ArrowUp:0,ArrowRight:1,ArrowDown:2,ArrowLeft:3,w:0,d:1,s:2,a:3}[k.length===1?k.toLowerCase():k];   // v16.61: auch mit Feststelltaste
  if(m!==undefined){gSchlange.richtung(m);e.preventDefault();}
});
(function(){                                          // v16.61 Joypad: Wischen ohne Abheben, Steuerkreuz statt Knopfreihe
  const cv=$('sn-cv'),pad=$('sn-pad');
  if(typeof Joypad==='undefined'||!cv||typeof cv.addEventListener!=='function')return;
  snJp.wischen(cv,{schwelle:16,aktiv:()=>gameId==='schlange',onDir:d=>gSchlange.richtung(d)});
  if(pad&&pad.classList&&typeof pad.classList.add==='function')snJp.kreuz(pad,{onDir:d=>{if(gameId==='schlange')gSchlange.richtung(d);}});
  snJp.beiWechsel(()=>{if(game===gSchlange)gSchlange.hinweis();});
})();

registerGame('schlange',gSchlange);
