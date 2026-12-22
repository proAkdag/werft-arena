/* ═ stern.js · Wettflug: Ablauf, Netz und Bild. gStern übernimmt alles mit ...SF_WETTFLUG, Regeln: stern_rennen.js
   this.st bleibt überall das eigene Schiff, this.wf trägt das Rennen: sd Saat der Strecke · tm die zwei Mannschaften · schiffe ihre Zustände ·
   ich Nummer des eigenen Schiffs. Der Gastgeber lost aus und veröffentlicht {sd,tm} in seinem Zustand, daraus baut jedes Gerät dasselbe Rennen.
   Rennpakete heißen „wf“ und „we“: Ältere Geräte kennen sie nicht und überhören sie. */
const WF_TEAM=[['Team Blau','#5aa7ff'],['Team Orange','#ffb347']];
const WF_BOT={ms:300,f:[30,0.05,0.8]};                  // der Bot, der im Raum einen freien Platz füllt: so gut wie ein mittleres Kind
const wfIstBot=j=>/^b\d$/.test(j);
const SF_WETTFLUG={
  alleinLevel(i){return !(SF_WAHL[i]&&SF_WAHL[i].rennen);},
  wfAuslosen(){                                         // nur Gastgeber
    this.wfSetzen({sd:1+Math.floor(Math.random()*1e6),tm:wfMannschaften(orderIds(),Math.random)});},
  wfSetzen(w){
    this.lv=Object.assign({},this.ts?sfTauschLevel(SF_RENNEN):SF_RENNEN,{seed:w.sd});const k=w.tm.findIndex(t=>t.includes(myJid));
    this.wf={sd:w.sd,tm:w.tm,ich:Math.max(0,k),dabei:k>=0,schiffe:[wfNeu(this.lv),wfNeu(this.lv)],gx:225,gy:160,vorn:0,piloten:{},uhr:0,sieger:-1};
    this.st=this.wf.schiffe[this.wf.ich];this.dispX=this.dispY=160;this.fx=null;},
  wfGegner(){return this.wf.schiffe[1-this.wf.ich];},
  crew(jid){return this.wf?this.wf.tm.find(t=>t.includes(jid))||[]:orderIds();},   // wer im selben Schiff sitzt
  wfName(j){return j===myJid?'du':wfIstBot(j)?'ein Bot':nameOf(j);},
  wfAufstellung(){
    return this.wf.tm.map((t,k)=>'<span style="color:'+WF_TEAM[k][1]+'">'+WF_TEAM[k][0]+'</span>: '+(t.every(wfIstBot)?(t.length>1?'zwei Bots':'ein Bot'):t.map(j=>esc(this.wfName(j))).join(', '))).join('<br>')+'<br>';},
  // ── Gastgeber ──
  wfPilot(j,k,t){                                       // Bots und Plätze, deren Kind gegangen ist
    const P=this.wf.piloten,m=P[j]||(P[j]={v:0,bis:0,t:t+Math.random()*300}),b=soloMode?{ms:botP().sternMs,f:SF_FEHL_KADER[soloStufe]||SF_FEHL.mittel}:WF_BOT;
    if(t>=m.bis)m.v=0;
    if(t-m.t>=b.ms){m.t=t;let r=this.roleOf(j);if(r==='XY')r=(m.y=!m.y)?'Y':'X';
      const e=sfEntscheid(this.wf.schiffe[k],this.lv,r,b.f[0],b.f[1],Math.random,b.f[2]);m.v=e.v;m.bis=t+e.frames*16.67;m.r=r;}
    return [m.r||this.roleOf(j),m.v];},
  wfEingaben(k,t){return this.wf.tm[k].map(j=>j===myJid?[this.roleOf(j),this.myIn]:wfIstBot(j)||idxOf(j)<0?this.wfPilot(j,k,t):[this.roleOf(j),this.inputs[j]||0]);},
  wfTakt(t,dt){
    const W=this.wf;this.stille(t);
    const ein=[0,1].map(k=>this.wfEingaben(k,t));W.schiffe.forEach((s,k)=>{s.dr=sfDruck(ein[k]);});
    wfSchritt(W.schiffe,this.lv,ein.map(sfKraft),dt);
    this.dispX=this.st.sx;this.dispY=this.st.sy;W.sieger=wfSieger(W.schiffe);
    if(W.sieger>=0)this.wfEnde();},
  wfPaket(){return {t:'wf',g:this.gen,s:this.wf.schiffe.map(s=>sfSnap(s,this.lvI))};},
  // ── alle ──
  wfEmpfang(d){
    const W=this.wf,hg=players['0'];if(!W||this.ended||hg&&hg.id==='stern'&&d.g!==hg.gen)return;
    if(!this.flying){this.flying=true;this.laufKlasse(true);}
    if(!this.paketT)this.fx=null;this.paketT=performance.now();
    d.s.forEach((o,k)=>sfUebernehmen(W.schiffe[k],o));
    if(d.t==='we'){W.sieger=d.w;this.wfEnde();}},
  wfBild(dt){                                           // je Bild: Gegner weich nachführen, Führungswechsel und Kopfzeile
    if(!this.flying)return;                             // vor dem Start steht es daneben, damit man beide sieht
    const W=this.wf,g=this.wfGegner(),z=Math.min(1,(this.st.f<60?0.1:isHost?1:0.3)*dt);W.gx+=(g.sx-W.gx)*z;W.gy+=(g.sy-W.gy)*z;
    if(this.ended)return;
    const d=wfVorsprung(this.st,g,this.lv),v=d>0.12?1:d<-0.12?-1:0;
    if(v&&v!==W.vorn){if(W.vorn&&this.st.f>120){if(v>0){this.ruf(this.crew(myJid).length>1?'Ihr seid vorn!':'Du bist vorn!','#7be0a8');Klang.fein('haken',{vol:0.6,hoehe:1.2,streu:0,sonst:()=>{}});}else this.ruf('Überholt!',WF_TEAM[1-W.ich][1]);}W.vorn=v;}
    if((W.uhr+=dt)>15){W.uhr=0;this.score();}},
  wfKopf(){
    const s=this.st,d=wfVorsprung(s,this.wfGegner(),this.lv),z=Math.abs(d).toFixed(1).replace('.',',');
    $('stern-tore').innerHTML='Tor '+s.ti+'/'+this.lv.tore+'   '+sfSym('ring')+s.ringe;
    $('stern-sh').innerHTML='<b class="wfstand'+(z==='0,0'?'':d>0?' vor':' nach')+'">'+(z==='0,0'?'gleichauf':z+' s '+(d>0?'vorn':'zurück'))+'</b>';},
  wfEnde(){
    if(this.ended)return;this.ended=true;const W=this.wf,w=W.sieger;
    if(isHost){const o=this.wfPaket();o.t='we';o.w=w;rtSend(o);}
    this.wfKopf();const mein=W.dabei&&w===W.ich,d=Math.abs(wfVorsprung(W.schiffe[0],W.schiffe[1],this.lv)).toFixed(1).replace('.',','),allein=this.crew(myJid).length===1;
    if(w!==2&&w!==W.ich){this.ruf(WF_TEAM[w][0]+' ist im Ziel!',WF_TEAM[w][1]);this.vorbei.push({a:'ziel',z:20,ok:true});}
    const satz=k=>{const s=W.schiffe[k];return WF_TEAM[k][0]+': '+s.ringe+(s.ringe===1?' Ring, ':' Ringe, ')+(s.treffer===1?'1 Fehler':s.treffer+' Fehler');},lauf=this.lauf;
    setTimeout(()=>{if(game!==gStern||lauf!==this.lauf)return;
      kampagneErgebnis(0);
      const unter=(w===2?'':'Vorsprung: '+d+' s. ')+satz(0)+'. '+satz(1)+'.';
      if(w===2)showOverlay('🤝 Gleichzeitig im Ziel!',unter,null,{art:'gleich',gewinner:[]});
      else showOverlay((mein?'🏆 ':'✨ ')+(mein?(allein?'Du gewinnst':'Ihr gewinnt')+' den Wettflug!':WF_TEAM[w][0]+' gewinnt!'),unter,null,{art:mein?'sieg':'andere',gewinner:mein?[myJid]:W.tm[w]});},1500);},
  // Das andere Schiff: halb durchsichtig, mit Licht in der Farbe seiner Mannschaft
  wfSchiff(ctx,z){
    const W=this.wf,F=this.F,sc=F/(F+z),x=this.punkt(W.gx,sc,0),y=this.punkt(W.gy,sc,1),f=WF_TEAM[1-W.ich][1],a=z<0?Math.max(0,1+z/150)*0.45:Math.min(1,sc*2)*0.62;if(a<=0.02)return;
    this.schein(ctx,f,x,y+12*sc,24*sc,a);
    ctx.save();ctx.globalAlpha=a;ctx.translate(x,y);ctx.scale(sc,sc);
    ctx.strokeStyle=f;ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,25,0,6.283);ctx.stroke();
    if(!Bild.zeichne(ctx,'st_schiff',0,-5,42,42,-Math.PI/2,f)){ctx.fillStyle=f;ctx.beginPath();ctx.moveTo(0,-13);ctx.lineTo(15,7);ctx.lineTo(-15,7);ctx.closePath();ctx.fill();}
    ctx.restore();ctx.globalAlpha=1;},
  wfRing(ctx,x,y){ctx.globalAlpha=0.55;ctx.strokeStyle=WF_TEAM[this.wf.ich][1];ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(x,y,25,0,6.283);ctx.stroke();ctx.globalAlpha=1;},   // eigene Teamfarbe
  wfBalken(ctx,S){                                      // zwei Spuren untereinander, oben das eigene Schiff
    [this.wf.ich,1-this.wf.ich].forEach((k,n)=>{const y=5+n*8,q=Math.min(1,this.wf.schiffe[k].s/S.ziel),x=40+240*q,f=WF_TEAM[k][1];
      ctx.fillStyle='rgba(255,255,255,.15)';ctx.fillRect(40,y-1.5,240,3);ctx.fillStyle=f;ctx.fillRect(40,y-1.5,240*q,3);
      ctx.strokeStyle=n?'rgba(5,9,22,.8)':'#ffffff';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x+6,y);ctx.lineTo(x-4,y-4);ctx.lineTo(x-4,y+4);ctx.closePath();ctx.fill();ctx.stroke();});}
};
