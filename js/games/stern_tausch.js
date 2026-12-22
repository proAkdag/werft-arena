/* ═ stern.js · Rollentausch (22.12.2026, Zero: „Rollentausch als Schalter vor dem Start“)
   Zur Halbzeit wechseln die Plätze: Aus ↔ wird ↕, zu viert wird aus links hoch. Drei Sekunden lang fliegt das Schiff von allein geradeaus,
   die neuen Knöpfe leuchten. Röhre: Hinter dem mittleren Tor ist die Strecke dafür leer (sfStrecke mit L.tausch) · Raum: wenn der halbe
   Auftrag erfüllt ist, steht das Schiff still und nichts trifft es · Endlosflug: nach je zehn Toren.
   Im Zustand: tn = so oft wurde getauscht · tb = bis zu dieser Levelzeit fliegt es von allein. Beides reist im Schnappschuss. */
const SF_TAUSCH=190,SF_TAUSCH_LUECKE=3.3,SF_TAUSCH_E=10;   // Frames von allein, leere Strecke in s, Endlosflug: alle so viele Tore
const sfTauschLevel=L=>Object.assign({},L,{tausch:true},L.T2?{T2:L.T2+3,T3:L.T3+3}:{});   // die Pause kostet keinen Stern
const sfPause=st=>!!st.tb&&st.f<st.tb;
function sfTauschPlatz(i,n,tn){return n<2?i:(i+(n===4?2:1)*(tn||0))%n;}
function sfTauschStrecke(S,L){                           // hinter dem mittleren Tor alles um die Lücke verschieben
  const t=Math.floor(L.tore/2)-1,ab=S.tore[t].s,weg=SF_TAUSCH_LUECKE*L.tempo*180,mit=l=>l.map(o=>o.s>ab?Object.assign({},o,{s:o.s+weg}):o);
  return Object.assign({},S,{tore:mit(S.tore),ringe:mit(S.ringe),ast:mit(S.ast),kap:mit(S.kap),loch:mit(S.loch),ziel:S.ziel+weg,tt:t});
}
function sfSchrittT(st,L,k,dt,rnd){                      // wie sfSchritt, dazu der Tausch
  if(!L.tausch)return sfSchritt(st,L,k,dt,rnd);
  const ruhe=sfPause(st),x=st.sx,y=st.sy,ev=sfSchritt(st,L,ruhe?{dx:0,dy:0}:k,dt,rnd);
  if(ruhe&&st.typ==='M'&&!st.neu){st.sx=x;st.sy=y;}
  if(st.ende)return ev;
  let jetzt=false;
  if(st.typ==='P')jetzt=!st.tn&&st.ti>sfStrecke(L).tt;
  else if(st.typ==='M'){const A=sfAuftrag(st,L);jetzt=!st.tn&&A.n*2>=A.ges;}
  else if(st.tore>=SF_TAUSCH_E*((st.tn||0)+1)){jetzt=true;for(const g of st.gates)g.z+=SF_TAUSCH*st.spd*3;}
  if(jetzt){st.tn=(st.tn||0)+1;st.tb=st.f+SF_TAUSCH;if(st.typ==='M')st.unv=Math.max(st.unv,st.tb+20);ev.push(['tausch']);}
  return ev;
}
const SF_TAUSCHEN={
  tauschAn:false,ts:false,tnAlt:0,
  tauschGeht(){const n=this.crew(myJid).length;return n>=2&&n<=4;},
  tauschTippen(){                                       // Schalter beim Gastgeber
    if(!isHost||this.flying||this.zaehlt)return;
    const alt=!this.tauschAn&&!soloMode?geraeteZuAlt(16101):[];if(alt.length){toast('Dafür '+(alt.length>1?'müssen ':'muss ')+alt.join(', ')+' erst die Arena aktualisieren.',9000);return;}
    this.tauschAn=!this.tauschAn;Klang.tipp();this.tauschSetzen(this.tauschAn);this.melden();},
  tauschSetzen(an){                                     // alle: dasselbe Level mit oder ohne Tausch neu aufbauen
    if(this.ts===!!an)return;this.ts=!!an;if(this.wf)this.wfSetzen(this.wf);else this.levelSetzen(this.lvI);
    this.fx=null;this.tauschZeigen();if(!this.myRdy&&!this.flying)$('stern-role').innerHTML=this.auftrag()+this.roleLabel(this.roleOf(myJid));this.score();},
  tauschZeigen(){
    const b=$('stern-tausch');if(!b)return;b.style.display=isHost&&!this.myRdy&&!this.flying&&!this.ended&&this.tauschGeht()?'':'none';
    b.setAttribute('aria-checked',this.ts?'true':'false');b.classList.toggle('an',this.ts);},
  tauschTakt(s){                                        // je Bild: neuer Platz, neue Knöpfe
    const tn=s.tn||0;if(tn===this.tnAlt)return;const mehr=tn>this.tnAlt;this.tnAlt=tn;this.farben=null;
    const r=this.roleOf(myJid);if(r!==this.rolle)this.buildCtl(r);if(!mehr||!this.flying)return;
    this.pauseWar=true;this.rufe=[];$('g-stern').classList.toggle('tausch',true);Klang.probe('halbzeit')||Klang.punkt();},
  tauschWort(){return {X:'links und rechts',Y:'hoch und runter',LEFT:'nur links',RIGHT:'nur rechts',UP:'nur hoch',DOWN:'nur runter'}[this.rolle]||'';},
  tauschBild(ctx,s){                                    // über dem Feld: was sich ändert, und drei Schläge Zeit
    if(!this.pauseWar)return;
    if(!sfPause(s)||this.ended){this.pauseWar=false;$('g-stern').classList.toggle('tausch',false);if(!this.ended){this.ruf('Los!','#7be0a8');this.eile=Math.max(this.eile,1.6);Klang.fein('start',{vol:0.6,sonst:()=>{}});}return;}
    const rest=(s.tb-s.f)/60,z=Math.ceil(rest),q=rest-Math.floor(rest),w=this.tauschWort(),tief=s.typ!=='M'&&this.dispY<150?166:0,   // fliegt das Schiff oben, steht der Text unten
      satz=(t,y,g,f)=>{ctx.font='900 '+g+'px system-ui';ctx.strokeText(t,160,y+tief);ctx.fillStyle=f;ctx.fillText(t,160,y+tief);};
    ctx.save();ctx.textAlign='center';ctx.lineJoin='round';ctx.strokeStyle='rgba(5,7,15,.88)';ctx.lineWidth=5;
    satz('Plätze tauschen!',60,24,'#ffb347');if(w)satz('Du lenkst jetzt '+w,86,17,'#ffffff');
    if(z<=3){ctx.globalAlpha=SAFT_RUHIG?1:0.4+0.6*q;satz(String(Math.max(1,z)),124,32,'#ffb347');}
    ctx.restore();}
};
