/* ═ waage.js · Teil 1 von 2 aus waage.js (Z109): Reiner Kern: Fracht, Waage, Physik
   Nur verschoben, nicht geändert; Reihenfolge in build.py JS_ORDER. */
/* ════════════ SPIEL · FRACHTSCHIFF (Fracht-Waage) · gemeinsam · 1–4 · ruhiger Weg reicht ═════════
   v16.86 (Zero 17.12., Akte Z84/Z85, Gewerk fracht): Der Kran fährt von selbst über dem Schiff hin und her,
   das Kind am Zug bestimmt nur den Abwurf. Kein Raster: Kisten fallen mit dem Schwung des Krans, landen,
   rutschen, stapeln sich und rutschen weiter, wenn das Schiff sich neigt. Eine Kiste über Bord oder ein
   gekentertes Schiff heißt: ganz von vorn. Jedes Kind kann je Schiff zwei liegende Kisten ankern.
   Vorgänger (Platzwahl im Raster, Antigravity-Prototyp v2, v16.29) liegt in der Versionsgeschichte.

   Physik: Kisten sind achsparallele Rechtecke im Schiffsrahmen (x längs Deck, y Höhe über Deck, Einheit
   Feldpixel). Sie rechnet nur zugweise, vom Abwurf bis zur Ruhe, in festen Ticks von 1/60 s, und nur mit
   + − × ÷ und Math.floor/round/abs (Sinus als Polynom, Dünung als Parabelwelle). So ist sie auf jedem
   Browser bitgleich. Zusätzlich veröffentlicht der Gastgeber nach jeder Ruhe die gerundeten Lagen
   (L.ruhe); alle Geräte rasten darauf ein, wer neu kommt, baut daraus auf.
   Netz: L = {id:'waage',gen,seed,ids,fr:2,ev:[…],ruhe}. ev-Einträge: {w,p} Abwurf (p = Kran-Ticks seit
   Zugbeginn) oder {w,a} Anker (Index der Kiste). Gäste senden Wünsche {zug:{n,p}} bzw. {an:{n,i}} mit
   n = Länge von ev; der Gastgeber prüft sie an seinem Logik-Zustand (Zug, Vorrat) und hängt sie an.
   v16.87 (Prüfer zu v16.86, Auftrag fracht2): Ein Gast erkennt einen Gastgeber mit älterer Arena (Zustand ohne fr)
   und zeigt einen Satz statt des Feldes. Anker zweier Kinder im selben Takt gelten beide. Wer am Zug ist und 20 s
   nicht abwirft, für den wirft sein eigenes Gerät (die letzten 5 s als schwindender Balken angekündigt); der
   Gastgeber wirft erst nach 40 s für ein stummes Gerät. Bei fremden Abwürfen gleitet der Kran zur Abwurfstelle. */
const WG_W=640,WG_H=360;
const WG_G=1000,WG_DT=1/60,WG_ARM=50,WG_PIVOT_Y=276,WG_DECK_Y=10,WG_KRAN_Y=78;
// Reibung: auf dem Deck höher als auf Kisten (Kisten auf voller Ladefläche rutschen weiter); Haften bis etwa 21° bzw. 17°.
// WG_STOSS: Anteil der Gleitreibung, der im Aufprall den Schwung bremst.
const WG_MU={deck:{s:0.38,k:0.30},kiste:{s:0.30,k:0.18}},WG_STOSS=0.35;
const WG_RUHE_TICKS=12,WG_MAX_TICKS=600,WG_Q=16,WG_ANKER=2;
// Zeitlimit je Zug in Kran-Ticks (nur mit mindestens zwei Kindern im Spiel): Ankündigung ab WG_FRIST-WG_HINWEIS,
// das eigene Gerät wirft ab WG_FRIST, der Gastgeber für ein stummes Gerät ab WG_FRIST_HOST. WG_GLEIT_MS: Kran gleitet.
const WG_FRIST=20*60,WG_HINWEIS=5*60,WG_FRIST_HOST=40*60,WG_GLEIT_MS=180;
const WG_TYPEN={norm:{w:44,h:24},breit:{w:88,h:24},hoch:{w:44,h:48}};
const WG_TYP_LISTE=['norm','breit','hoch'];
// tempo: Kran in Feldpixeln je Sekunde · deckHalb: halbe Decklänge · gradProM: Grad je Gewicht×Armlänge (50 px)
const WG_STAGES=[
  {nr:1,name:'Küstenschiff',  anzahl:6, duenung:0.4,maxG:3,breit:0,hoch:0,deckHalb:220,tempo:110,gradProM:1.6,maxKipp:22,geist:true},
  {nr:2,name:'Linienfrachter',anzahl:8, duenung:1.0,maxG:3,breit:2,hoch:0,deckHalb:248,tempo:140,gradProM:1.5,maxKipp:22},
  {nr:3,name:'Hochsee-Kahn',  anzahl:9, duenung:1.7,maxG:3,breit:1,hoch:2,deckHalb:248,tempo:170,gradProM:1.5,maxKipp:22},
  {nr:4,name:'Groß-Frachter', anzahl:10,duenung:2.0,maxG:3,breit:2,hoch:2,deckHalb:267,tempo:200,gradProM:1.4,maxKipp:22},
  {nr:5,name:'Werft-Riese',   anzahl:12,duenung:2.6,maxG:3,breit:3,hoch:2,deckHalb:267,tempo:230,gradProM:1.4,maxKipp:22}
];
// Regel 3 (v16.101, Zero 22.12.: „es ist noch zu einfach, in die Mitte sollen keine Kisten gelegt werden können“): In der Mitte steht das
// Deckshaus. mitte: s halbe Breite, h Höhe des Firsts über Deck, k Dachneigung. Was darauf fällt, rutscht mit WG_DACH_V zur Seite ab, an der
// Wand prallt es ab. Dazu zählt der Zufall ganz: Regel 2 zog nur aus der unteren Hälfte, darum gab es nie Gewicht 3.
// Regel 2 (bis v16.100) bleibt für Räume mit einem älteren Gerät: st.rg fehlt, alles rechnet wie bisher.
const WG_REGEL=3,WG_REGEL_AB=16101,WG_DACH_V=90;
// gradProM ist kleiner als in Regel 2, weil jede Kiste jetzt weiter außen liegt und schwerer sein kann; eingestellt mit _tests/waage_mensch_sim.js
const WG_STAGES3=WG_STAGES.map((s,i)=>({...s,gradProM:[1.2,1.1,1.1,1.0,1.0][i],mitte:{s:26,h:66,k:0.5}}));
// Dachhöhe unter einer Kiste der Breite w bei x (Kante, die dem First am nächsten ist), sonst -1
function wgDach(M,x,w){const a=Math.max(0,Math.abs(x)-w/2);return a<M.s-0.5?M.h-M.k*a:-1;}
function wgRng3(seed){let s=(seed*2654435761>>>0)||1;return()=>{s^=s<<13;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296;};}

function wgRng(seed){let s=seed>>>0||1;return()=>{s^=s<<13;s>>>=0;s^=s>>17;s>>>=0;return s/4294967296;};}
function waageStage(level,rg){return (rg===3?WG_STAGES3:WG_STAGES)[Math.max(0,Math.min(WG_STAGES.length-1,(level||1)-1))];}
// Winkel in Grad; Taylor-Polynom, für |Winkel| < 60° genauer als 1e-6. Nur Grundrechenarten (bitgleich je Browser).
function wgSin(deg){const r=deg*0.017453292519943295,r2=r*r;return r*(1-r2/6*(1-r2/20*(1-r2/42*(1-r2/72))));}
function wgCos(deg){const r=deg*0.017453292519943295,r2=r*r;return 1-r2/2*(1-r2/12*(1-r2/30*(1-r2/56)));}
// Dünung: glatte Welle aus Parabelbögen, Periode 240 Ticks (4 s)
function wgWelle(tk,amp){const q=tk/240,u=q-Math.floor(q),v=u<0.5?u*2:(u-0.5)*2,h=4*v*(1-v);return amp*(u<0.5?h:-h);}

function waageKistenListe(level,seed,rg){
  const cfg=waageStage(level,rg),rnd=(rg===3?wgRng3:wgRng)(seed+level*173),rollen=Array(cfg.anzahl).fill('norm');
  let pos=1;for(let i=0;i<cfg.breit&&pos<cfg.anzahl-1;i++,pos+=2)rollen[pos]='breit';
  pos=2;for(let i=0;i<cfg.hoch&&pos<cfg.anzahl;i++,pos+=2){if(rollen[pos]==='norm')rollen[pos]='hoch';else if(pos+1<cfg.anzahl)rollen[pos+1]='hoch';}
  return rollen.map(typ=>({typ,g:typ==='norm'?1+Math.floor(rnd()*cfg.maxG):2+Math.floor(rnd()*2),
    span:typ==='breit'?2:1,hoch:typ==='hoch'?2:1}));  // span/hoch: nur für die Vorschau-Form
}

function waageNeu(ids,seed,startLevel,rg){
  const s=seed||Math.floor(Math.random()*1e9);
  const lvl=Math.max(1,Math.min(WG_STAGES.length,startLevel||1));
  return{seed:s,...(rg===3?{rg:3}:{}),ids:ids.slice(),level:lvl,turnIdx:0,drops:0,
    kisten:[],queue:waageKistenListe(lvl,s,rg),anker:{},
    verladen:0,gesamtVerladen:0,winkel:0,omega:0,tk:0,sim:null,verlorenIdx:-1,
    status:'spiel'};                                    // 'spiel' | 'schiff_voll' | 'gewonnen' | 'gekippt' | 'ueberbord'
}
function waageKlon(st){return{...st,ids:st.ids.slice(),queue:st.queue.slice(),kisten:st.kisten.map(b=>({...b})),anker:{...st.anker},sim:st.sim?{...st.sim}:null};}

// Kran: reine Funktion der Ticks seit Zugbeginn. Fährt von einem Ende zum anderen und zurück, wendet an den Enden;
// jeder zweite Zug beginnt auf der anderen Seite. x relativ zur Schiffsmitte (Feldpixel), vx in px/s.
function waageKranR(level,rg){return waageStage(level,rg).deckHalb-12;}
function waageKran(st,p){
  const cfg=waageStage(st.level,st.rg),R=waageKranR(st.level,st.rg),per=4*R;
  let d=p*cfg.tempo*WG_DT;d=d-Math.floor(d/per)*per;
  let x,vx;if(d<2*R){x=-R+d;vx=cfg.tempo;}else{x=R-(d-2*R);vx=-cfg.tempo;}
  if(st.drops%2===1){x=-x;vx=-vx;}
  return{x,vx};
}
function waageKranTicks(level,rg){const cfg=waageStage(level,rg);return Math.ceil(4*waageKranR(level,rg)/(cfg.tempo*WG_DT));}
function waageGesamtWinkel(st){return st.winkel+wgWelle(st.tk,waageStage(st.level,st.rg).duenung);}

// Höchste tragende Fläche unter Kiste i, deren Oberkante nicht über yMax liegt: Deck oder Kisten.
// Liefert Oberkante, die Spanne aller Flächen auf dieser Höhe und deren mittlere Geschwindigkeit, sonst null.
function wgStuetze(K,i,D,yMax,M){
  const b=K[i];let top=null,l=0,r=0,vs=0,nv=0,dach=false;
  if(b.x+b.w/2>-D+0.5&&b.x-b.w/2<D-0.5){top=0;l=-D;r=D;vs=0;nv=1;}
  for(let j=0;j<K.length;j++){
    if(j===i)continue;const o=K[j];if(o.flug)continue;
    const t=o.y+o.h;if(t>yMax+0.01)continue;          // nur Flächen unter der Unterkante (sonst hebt die Suche eine fallende Kiste zurück)
    if((b.w+o.w)/2-Math.abs(b.x-o.x)<=0.5)continue;
    if(top===null||t>top+0.01){top=t;l=o.x-o.w/2;r=o.x+o.w/2;vs=o.vist||0;nv=1;}
    else if(t>=top-0.01){if(o.x-o.w/2<l)l=o.x-o.w/2;if(o.x+o.w/2>r)r=o.x+o.w/2;vs+=o.vist||0;nv++;}
  }
  if(M){const h=wgDach(M,b.x,b.w);if(h>=0&&h<=yMax+0.01&&(top===null||h>top+0.01)){top=h;l=0;r=-0.01;vs=0;nv=1;dach=true;}}   // First: rechts oder links hinunter, nie liegen bleiben
  return top===null?null:{top,l,r,v:vs/nv,dach};
}

// Abwurf von Kind wer nach p Kran-Ticks. Prüft nur Zug und Zustand; liefert {x,vx} des Krans oder null.
function waageAbwurf(st,wer,p){
  if(st.status!=='spiel'||st.sim||!st.queue.length||st.ids[st.turnIdx]!==wer)return null;
  p=Math.floor(+p);if(!(p>=0&&p<=1e9))return null;
  const k=st.queue.shift(),T=WG_TYPEN[k.typ],kr=waageKran(st,p);
  st.tk+=p;                                            // die Dünung lief während der Pause weiter
  const tot=waageGesamtWinkel(st),sn=wgSin(tot),cs=wgCos(tot);
  const yw=WG_PIVOT_Y-(WG_KRAN_Y+T.h);                 // Unterkante der hängenden Kiste über dem Drehpunkt
  st.kisten.push({x:kr.x*cs-yw*sn,y:kr.x*sn+yw*cs-WG_DECK_Y,w:T.w,h:T.h,g:k.g,typ:k.typ,anker:null,wer,
    vx:kr.vx*cs,vy:kr.vx*sn,flug:true});
  st.drops++;st.verladen++;st.gesamtVerladen++;
  st.turnIdx=(st.turnIdx+1)%st.ids.length;
  st.sim={t:0,ruhig:0};
  return kr;
}

// Ein Tick der Physik. Liefert 'lauf', 'ruhe' oder 'verloren'.
function waageSchritt(st){
  if(!st.sim)return 'ruhe';
  const cfg=waageStage(st.level,st.rg),D=cfg.deckHalb,K=st.kisten,M=cfg.mitte;
  st.tk++;st.sim.t++;
  const tot=waageGesamtWinkel(st),sn=wgSin(tot),cs=wgCos(tot),gx=WG_G*sn,gy=WG_G*cs,dt=WG_DT;
  const ord=K.map((_,i)=>i).sort((a,b)=>(K[a].y-K[b].y)||(a-b));
  let still=true;
  for(const i of ord){
    const b=K[i];
    if(b.anker!=null){b.vx=0;b.vy=0;b.vist=0;b.flug=false;continue;}
    const xAlt=b.x,yAlt=b.y,sup=wgStuetze(K,i,D,yAlt,M);
    if(sup&&b.vy<=0&&yAlt-sup.top<0.5){                // liegt auf
      b.y=sup.top;b.vy=0;b.flug=false;
      if(sup.dach){                                    // vom First hinunter; steht dort ein höherer Stapel im Weg, nach zehn Ticks zur anderen Seite
        if(!b.ds)b.ds=b.x<0?-1:1;
        b.dn=Math.abs(b.vist||0)<3?(b.dn||0)+1:0;
        if(b.dn>10&&!b.dw&&Math.abs(b.x)<b.w/2){b.ds=-b.ds;b.dw=1;b.dn=0;}
        b.vx=b.ds*WG_DACH_V;
      }else if(b.x<sup.l||b.x>sup.r){                        // Schwerpunkt über der Kante: rutscht ruhig seitlich ab (40 px/s); ein Beschleunigen
        b.vx=(b.x<sup.l?-1:1)*40;                      // ließ Kisten über einer Lücke um 20 px hin und her wippen (Prüferbefund M1)
      }else{
        const rel=b.vx-sup.v;
        const mu=sup.top===0?WG_MU.deck:WG_MU.kiste;
        if(Math.abs(rel)<1&&Math.abs(gx)<=mu.s*gy)b.vx=sup.v;   // Haftreibung hält
        else{
          const r=rel!==0?(rel>0?1:-1):(gx>0?1:-1);
          let nr=rel+(gx-r*mu.k*gy)*dt;
          if(rel!==0&&(nr>0)!==(rel>0)&&Math.abs(gx)<=mu.s*gy)nr=0;
          b.vx=sup.v+nr;
        }
      }
    }else{b.vx+=gx*dt;b.vy-=gy*dt;b.flug=true;}
    b.x+=b.vx*dt;b.y+=b.vy*dt;
    if(b.vy<0){                                        // Landung auf der höchsten Fläche, über der sie war
      const s2=wgStuetze(K,i,D,yAlt,M);
      if(s2&&b.y<=s2.top){
        b.y=s2.top;
        st.omega+=(b.x/WG_ARM)*b.g*(-b.vy/600)*0.05;   // der Aufschlag schaukelt das Schiff
        const rel=b.vx-s2.v,dv=WG_STOSS*(s2.top===0?WG_MU.deck.k:WG_MU.kiste.k)*(-b.vy);   // Reibung im Aufprall bremst
        b.vx=s2.v+(Math.abs(rel)<=dv?0:rel-(rel>0?dv:-dv));
        b.vy=0;b.flug=false;
      }
    }
    for(let j=0;j<K.length;j++){                       // seitlich: keine Überlappung, Stoß teilt den Schwung
      if(j===i)continue;const o=K[j];
      if(!(b.y<o.y+o.h-0.5&&o.y<b.y+b.h-0.5))continue;
      const pen=(b.w+o.w)/2-Math.abs(b.x-o.x);if(pen<=0)continue;
      const dir=b.x<o.x||(b.x===o.x&&i<j)?-1:1;
      b.x=o.x+dir*((b.w+o.w)/2);
      if((b.vx-o.vx)*dir<0){
        if(o.anker!=null)b.vx=0;
        else{const v=(b.g*b.vx+o.g*o.vx)/(b.g+o.g);b.vx=v;o.vx=v;}
      }
    }
    if(M){                                             // Wand des Deckshauses
      const h=wgDach(M,b.x,b.w);
      if(h>=0&&b.y<h-1){const dir=b.x<0?-1:1;b.x=dir*(M.s+b.w/2);if(b.vx*dir<0)b.vx*=-0.3;}
    }
    if(b.y<-30){st.status='ueberbord';st.verlorenIdx=i;waageRuhe(st);return 'verloren';}
    b.vist=(b.x-xAlt)/dt;                             // tatsächliche Bewegung: trägt, was obenauf liegt
    if(b.flug||Math.abs(b.x-xAlt)>=0.05)still=false;   // still heißt: unter 3 px/s Lageänderung (eine eingeklemmte oder lehnende Kiste zittert sonst ewig)
  }
  // Schiff: Moment der liegenden Kisten (höher liegende hebeln mehr), Feder mit Dämpfung zum Zielwinkel
  let m=0;
  for(const b of K){if(b.flug)continue;const cy=(b.y+b.h/2)/24;m+=b.g*(b.x/WG_ARM)*(1+(cy>0.5?(cy-0.5)*0.16:0));}
  const ziel=m*cfg.gradProM;
  st.omega+=(ziel-st.winkel)*0.075;st.omega*=0.84;st.winkel+=st.omega;
  if(Math.abs(waageGesamtWinkel(st))>cfg.maxKipp){st.status='gekippt';waageRuhe(st);return 'verloren';}
  if(still&&Math.abs(st.omega)<0.01&&Math.abs(ziel-st.winkel)<0.05)st.sim.ruhig++;else st.sim.ruhig=0;
  // Wippe: eine Kiste mit dem Schwerpunkt genau über Lücke oder Kante pendelt um wenige Pixel; liegt nach 30 Ticks
  // keine Kiste mehr als 1,5 px von ihrer Lage 30 Ticks zuvor und fliegt keine, gilt das als Ruhe (Prüferbefund M1)
  if(st.sim.t%30===0){
    const R=st.sim.ref;let ruhe=!!R&&R.length===K.length;
    if(ruhe)for(let i=0;i<K.length;i++){const b=K[i];if(b.flug||Math.abs(b.x-R[i][0])>=1.5||Math.abs(b.y-R[i][1])>=0.5){ruhe=false;break;}}
    if(ruhe&&Math.abs(st.omega)<0.05){waageRuhe(st);return 'ruhe';}
    st.sim.ref=K.map(b=>[b.x,b.y]);
  }
  if(st.sim.ruhig>=WG_RUHE_TICKS||st.sim.t>=WG_MAX_TICKS){waageRuhe(st);return 'ruhe';}
  return 'lauf';
}
// Ruhe: Lagen auf 1/16 px runden, Bewegung null, Ende des Schiffs feststellen
function waageRuhe(st){
  const K=st.kisten,M=waageStage(st.level,st.rg).mitte;
  for(const b of K){b.x=Math.round(b.x*WG_Q)/WG_Q;b.y=Math.round(b.y*WG_Q)/WG_Q;b.vx=0;b.vy=0;b.vist=0;b.flug=false;delete b.ds;delete b.dn;delete b.dw;}
  // Rundungsreste: seitlich überlappende Nachbarn auf dem 1/16-Raster auseinanderschieben (die freie, spätere Kiste weicht)
  for(let pass=0;pass<4;pass++){let fix=false;
    for(let i=0;i<K.length;i++)for(let j=i+1;j<K.length;j++){
      const a=K[i],b=K[j];
      if(!(a.y<b.y+b.h&&b.y<a.y+a.h))continue;
      const pen=(a.w+b.w)/2-Math.abs(a.x-b.x);if(pen<=0)continue;
      const m=b.anker==null?b:a,o=m===b?a:b,d=m.x<o.x||(m.x===o.x&&m===a)?-1:1;
      m.x=o.x+d*(Math.ceil(((a.w+b.w)/2)*WG_Q)/WG_Q);fix=true;}
    if(M)for(const b of K){const h=wgDach(M,b.x,b.w);if(h>=0&&b.anker==null&&b.y<h-1&&Math.abs(b.x)<M.s+b.w/2-1/WG_Q){b.x=(b.x<0?-1:1)*(M.s+b.w/2);fix=true;}}
    if(!fix)break;}
  st.winkel=Math.round(st.winkel*1000)/1000;st.omega=0;st.sim=null;
  if(st.status==='spiel'&&!st.queue.length)st.status=st.level>=WG_STAGES.length?'gewonnen':'schiff_voll';
}
function waageBisRuhe(st){let r='lauf';for(let i=0;i<WG_MAX_TICKS+5&&st.sim;i++)r=waageSchritt(st);return st.sim?'lauf':r;}

// Ankern: nur in Ruhe, eine liegende Kiste ohne Anker, höchstens WG_ANKER je Kind und Schiff
function waageKannAnkern(st,wer,i){
  if(st.status!=='spiel'||st.sim||!st.ids.includes(wer)||!Number.isInteger(i)||i<0||i>=st.kisten.length)return false;
  const b=st.kisten[i];if(!b||b.anker!=null)return false;
  return (st.anker[wer]||0)<WG_ANKER;
}
function waageAnkerSetzen(st,wer,i){st.kisten[i].anker=wer;st.anker[wer]=(st.anker[wer]||0)+1;}   // ohne Prüfung
function waageAnkern(st,wer,i){if(!waageKannAnkern(st,wer,i))return false;waageAnkerSetzen(st,wer,i);return true;}
function waageNaechstesSchiff(st){
  st.level=Math.min(WG_STAGES.length,st.level+1);
  st.kisten=[];st.queue=waageKistenListe(st.level,st.seed,st.rg);st.anker={};
  st.verladen=0;st.winkel=0;st.omega=0;st.tk=0;st.sim=null;st.verlorenIdx=-1;st.status='spiel';
}
// Ruhelage kompakt (nur ganze Zahlen und Kennungen) und zurück
function waagePack(st,n){
  return{n,l:st.level,t:st.turnIdx,d:st.drops,v:st.verladen,gv:st.gesamtVerladen,s:st.status,
    w:Math.round(st.winkel*1000),k:st.tk,vi:st.verlorenIdx,an:{...st.anker},
    b:st.kisten.map(b=>[Math.round(b.x*WG_Q),Math.round(b.y*WG_Q),WG_TYP_LISTE.indexOf(b.typ),b.g,
      b.anker==null?-1:st.ids.indexOf(b.anker),st.ids.indexOf(b.wer)])};
}
function waageEntpack(st,P){
  st.level=P.l;st.turnIdx=P.t;st.drops=P.d;st.verladen=P.v;st.gesamtVerladen=P.gv;st.status=P.s;
  st.winkel=P.w/1000;st.omega=0;st.tk=P.k;st.verlorenIdx=P.vi;st.anker={...(P.an||{})};st.sim=null;
  st.queue=waageKistenListe(P.l,st.seed,st.rg).slice(P.v);
  st.kisten=(P.b||[]).map(a=>{const typ=WG_TYP_LISTE[a[2]]||'norm',T=WG_TYPEN[typ];
    return{x:a[0]/WG_Q,y:a[1]/WG_Q,w:T.w,h:T.h,g:a[3],typ,anker:a[4]<0?null:st.ids[a[4]],wer:st.ids[a[5]]||null,vx:0,vy:0,flug:false};});
}

// Bot: probiert Abwurf-Zeitpunkte über eine Kranfahrt hin und zurück und nimmt den ruhigsten.
// ab = Kran-Ticks, die schon vergangen sind (der Bot wirft nie in die Vergangenheit).
// profil.waageFehler: Anteil der Züge, in denen er einen schlechteren Zeitpunkt nimmt; profil.zitter: Ticks Streuung;
// profil.spanne: Anteil einer Kranfahrt, der durchsucht wird (Standard 1; 0,5 ist eine Fahrt über das ganze Deck).
function waageBewerte(st,wer,p){
  const c=waageKlon(st);if(!waageAbwurf(c,wer,p))return 1e9;
  waageBisRuhe(c);
  if(c.status==='gekippt'||c.status==='ueberbord')return 1e6;
  const cfg=waageStage(c.level,c.rg);let s=Math.abs(c.winkel)/cfg.maxKipp*10;
  for(const b of c.kisten){const rand=cfg.deckHalb-(Math.abs(b.x)+b.w/2);if(rand<24)s+=(24-rand)*0.25;s+=b.y/24*0.4;}
  return s;
}
function waageBotZug(st,wer,profil,rnd,ab){
  rnd=rnd||Math.random;ab=Math.max(0,Math.floor(ab||0));profil=profil||{};
  const per=Math.ceil(waageKranTicks(st.level,st.rg)*(profil.spanne||1)),N=profil.proben||28,start=ab+8;
  const kand=[];
  for(let i=0;i<N;i++){const p=start+Math.floor(i*per/N);kand.push({p,s:waageBewerte(st,wer,p)+0.6*i/N});}   // früher ist bei Gleichstand besser
  kand.sort((a,b)=>a.s-b.s||a.p-b.p);
  let wahl=kand[0];
  const f=profil.waageFehler!=null?profil.waageFehler:0.15;
  if(kand.length>1&&rnd()<f)wahl=kand[Math.min(kand.length-1,1+Math.floor(rnd()*Math.min(6,kand.length-1)))];
  const z=profil.zitter||0;
  return Math.max(ab,wahl.p+(z?Math.round((rnd()*2-1)*z):0));
}
// Bot ankert gelegentlich: die liegende Kiste, die dem tiefen Rand am nächsten ist, wenn es eng wird
function waageBotAnker(st,wer){
  if((st.anker[wer]||0)>=WG_ANKER||st.sim||st.status!=='spiel')return -1;
  const cfg=waageStage(st.level,st.rg),wk=st.winkel;let best=-1,bs=0;
  st.kisten.forEach((b,i)=>{if(b.anker!=null)return;
    const rand=cfg.deckHalb-(Math.abs(b.x)+b.w/2),tief=(b.x>0)===(wk>0)&&Math.abs(wk)>cfg.maxKipp*0.3;
    const s=(rand<30?30-rand:0)+(tief?Math.abs(b.x)/20:0);if(s>bs){bs=s;best=i;}});
  return bs>=6?best:-1;
}
// Bot-Stärken je Kader (solo.js: Pieps, Kuno, Flinka, Robo, Omega); gemessen mit _tests/fracht_bot_lauf.js
const WG_BOT_PROFIL=[null,{waageFehler:0.6,zitter:24,anker:0.3},{waageFehler:0.15,zitter:6,anker:1},{waageFehler:0.35,zitter:14,anker:0.6},
  {waageFehler:0.08,zitter:4,anker:1},{waageFehler:0,zitter:0,anker:1}];

