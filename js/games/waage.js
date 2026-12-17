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

function wgRng(seed){let s=seed>>>0||1;return()=>{s^=s<<13;s>>>=0;s^=s>>17;s>>>=0;return s/4294967296;};}
function waageStage(level){return WG_STAGES[Math.max(0,Math.min(WG_STAGES.length-1,(level||1)-1))];}
// Winkel in Grad; Taylor-Polynom, für |Winkel| < 60° genauer als 1e-6. Nur Grundrechenarten (bitgleich je Browser).
function wgSin(deg){const r=deg*0.017453292519943295,r2=r*r;return r*(1-r2/6*(1-r2/20*(1-r2/42*(1-r2/72))));}
function wgCos(deg){const r=deg*0.017453292519943295,r2=r*r;return 1-r2/2*(1-r2/12*(1-r2/30*(1-r2/56)));}
// Dünung: glatte Welle aus Parabelbögen, Periode 240 Ticks (4 s)
function wgWelle(tk,amp){const q=tk/240,u=q-Math.floor(q),v=u<0.5?u*2:(u-0.5)*2,h=4*v*(1-v);return amp*(u<0.5?h:-h);}

function waageKistenListe(level,seed){
  const cfg=waageStage(level),rnd=wgRng(seed+level*173),rollen=Array(cfg.anzahl).fill('norm');
  let pos=1;for(let i=0;i<cfg.breit&&pos<cfg.anzahl-1;i++,pos+=2)rollen[pos]='breit';
  pos=2;for(let i=0;i<cfg.hoch&&pos<cfg.anzahl;i++,pos+=2){if(rollen[pos]==='norm')rollen[pos]='hoch';else if(pos+1<cfg.anzahl)rollen[pos+1]='hoch';}
  return rollen.map(typ=>({typ,g:typ==='norm'?1+Math.floor(rnd()*cfg.maxG):2+Math.floor(rnd()*2),
    span:typ==='breit'?2:1,hoch:typ==='hoch'?2:1}));  // span/hoch: nur für die Vorschau-Form
}

function waageNeu(ids,seed,startLevel){
  const s=seed||Math.floor(Math.random()*1e9);
  const lvl=Math.max(1,Math.min(WG_STAGES.length,startLevel||1));
  return{seed:s,ids:ids.slice(),level:lvl,turnIdx:0,drops:0,
    kisten:[],queue:waageKistenListe(lvl,s),anker:{},
    verladen:0,gesamtVerladen:0,winkel:0,omega:0,tk:0,sim:null,verlorenIdx:-1,
    status:'spiel'};                                    // 'spiel' | 'schiff_voll' | 'gewonnen' | 'gekippt' | 'ueberbord'
}
function waageKlon(st){return{...st,ids:st.ids.slice(),queue:st.queue.slice(),kisten:st.kisten.map(b=>({...b})),anker:{...st.anker},sim:st.sim?{...st.sim}:null};}

// Kran: reine Funktion der Ticks seit Zugbeginn. Fährt von einem Ende zum anderen und zurück, wendet an den Enden;
// jeder zweite Zug beginnt auf der anderen Seite. x relativ zur Schiffsmitte (Feldpixel), vx in px/s.
function waageKranR(level){return waageStage(level).deckHalb-12;}
function waageKran(st,p){
  const cfg=waageStage(st.level),R=waageKranR(st.level),per=4*R;
  let d=p*cfg.tempo*WG_DT;d=d-Math.floor(d/per)*per;
  let x,vx;if(d<2*R){x=-R+d;vx=cfg.tempo;}else{x=R-(d-2*R);vx=-cfg.tempo;}
  if(st.drops%2===1){x=-x;vx=-vx;}
  return{x,vx};
}
function waageKranTicks(level){const cfg=waageStage(level);return Math.ceil(4*waageKranR(level)/(cfg.tempo*WG_DT));}
function waageGesamtWinkel(st){return st.winkel+wgWelle(st.tk,waageStage(st.level).duenung);}

// Höchste tragende Fläche unter Kiste i, deren Oberkante nicht über yMax liegt: Deck oder Kisten.
// Liefert Oberkante, die Spanne aller Flächen auf dieser Höhe und deren mittlere Geschwindigkeit, sonst null.
function wgStuetze(K,i,D,yMax){
  const b=K[i];let top=null,l=0,r=0,vs=0,nv=0;
  if(b.x+b.w/2>-D+0.5&&b.x-b.w/2<D-0.5){top=0;l=-D;r=D;vs=0;nv=1;}
  for(let j=0;j<K.length;j++){
    if(j===i)continue;const o=K[j];if(o.flug)continue;
    const t=o.y+o.h;if(t>yMax+0.01)continue;          // nur Flächen unter der Unterkante (sonst hebt die Suche eine fallende Kiste zurück)
    if((b.w+o.w)/2-Math.abs(b.x-o.x)<=0.5)continue;
    if(top===null||t>top+0.01){top=t;l=o.x-o.w/2;r=o.x+o.w/2;vs=o.vist||0;nv=1;}
    else if(t>=top-0.01){if(o.x-o.w/2<l)l=o.x-o.w/2;if(o.x+o.w/2>r)r=o.x+o.w/2;vs+=o.vist||0;nv++;}
  }
  return top===null?null:{top,l,r,v:vs/nv};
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
  const cfg=waageStage(st.level),D=cfg.deckHalb,K=st.kisten;
  st.tk++;st.sim.t++;
  const tot=waageGesamtWinkel(st),sn=wgSin(tot),cs=wgCos(tot),gx=WG_G*sn,gy=WG_G*cs,dt=WG_DT;
  const ord=K.map((_,i)=>i).sort((a,b)=>(K[a].y-K[b].y)||(a-b));
  let still=true;
  for(const i of ord){
    const b=K[i];
    if(b.anker!=null){b.vx=0;b.vy=0;b.vist=0;b.flug=false;continue;}
    const xAlt=b.x,yAlt=b.y,sup=wgStuetze(K,i,D,yAlt);
    if(sup&&b.vy<=0&&yAlt-sup.top<0.5){                // liegt auf
      b.y=sup.top;b.vy=0;b.flug=false;
      if(b.x<sup.l||b.x>sup.r){                        // Schwerpunkt über der Kante: rutscht ruhig seitlich ab (40 px/s); ein Beschleunigen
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
      const s2=wgStuetze(K,i,D,yAlt);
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
  const K=st.kisten;
  for(const b of K){b.x=Math.round(b.x*WG_Q)/WG_Q;b.y=Math.round(b.y*WG_Q)/WG_Q;b.vx=0;b.vy=0;b.vist=0;b.flug=false;}
  // Rundungsreste: seitlich überlappende Nachbarn auf dem 1/16-Raster auseinanderschieben (die freie, spätere Kiste weicht)
  for(let pass=0;pass<4;pass++){let fix=false;
    for(let i=0;i<K.length;i++)for(let j=i+1;j<K.length;j++){
      const a=K[i],b=K[j];
      if(!(a.y<b.y+b.h&&b.y<a.y+a.h))continue;
      const pen=(a.w+b.w)/2-Math.abs(a.x-b.x);if(pen<=0)continue;
      const m=b.anker==null?b:a,o=m===b?a:b,d=m.x<o.x||(m.x===o.x&&m===a)?-1:1;
      m.x=o.x+d*(Math.ceil(((a.w+b.w)/2)*WG_Q)/WG_Q);fix=true;}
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
  st.kisten=[];st.queue=waageKistenListe(st.level,st.seed);st.anker={};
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
  st.queue=waageKistenListe(P.l,st.seed).slice(P.v);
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
  const cfg=waageStage(c.level);let s=Math.abs(c.winkel)/cfg.maxKipp*10;
  for(const b of c.kisten){const rand=cfg.deckHalb-(Math.abs(b.x)+b.w/2);if(rand<24)s+=(24-rand)*0.25;s+=b.y/24*0.4;}
  return s;
}
function waageBotZug(st,wer,profil,rnd,ab){
  rnd=rnd||Math.random;ab=Math.max(0,Math.floor(ab||0));profil=profil||{};
  const per=Math.ceil(waageKranTicks(st.level)*(profil.spanne||1)),N=profil.proben||28,start=ab+8;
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
  const cfg=waageStage(st.level),wk=st.winkel;let best=-1,bs=0;
  st.kisten.forEach((b,i)=>{if(b.anker!=null)return;
    const rand=cfg.deckHalb-(Math.abs(b.x)+b.w/2),tief=(b.x>0)===(wk>0)&&Math.abs(wk)>cfg.maxKipp*0.3;
    const s=(rand<30?30-rand:0)+(tief?Math.abs(b.x)/20:0);if(s>bs){bs=s;best=i;}});
  return bs>=6?best:-1;
}
// Bot-Stärken je Kader (solo.js: Pieps, Kuno, Flinka, Robo, Omega); gemessen mit _tests/fracht_bot_lauf.js
const WG_BOT_PROFIL=[null,{waageFehler:0.6,zitter:24,anker:0.3},{waageFehler:0.15,zitter:6,anker:1},{waageFehler:0.35,zitter:14,anker:0.6},
  {waageFehler:0.08,zitter:4,anker:1},{waageFehler:0,zitter:0,anker:1}];

/* ── SPIEL-CONTROLLER (Netz, Anzeige mit eigenem Physiklauf, Kran, Abwurf, Ankern, Zeichnung) ── */
const WG_KISTEN_COL={1:'#3ddc97',2:'#5aa7ff',3:'#ffb454',4:'#b493ff'};
const WG_TICK_MS=1000/60;
const wgKisten=n=>n+(n===1?' Kiste':' Kisten');       // im Kindertext heißt es immer „Kiste“

const gWaage={
  title:'🚢 Frachtschiff',                             // v16.86: neuer Name (Bestmarke allein unter 'fracht', alte 'container' zählen nicht: anderes Spiel)
  st:null,raf:0,over:false,
  kranPx:WG_W/2,schiffX:0,auslauf:false,einfahrt:false,visWinkel:0,
  L:null,gen:0,logik:null,angewandt:0,gesendet:-1,loop:0,stGen:-1,
  zugStart:0,zugBereit:false,kranHalt:null,acc:0,lastTs:0,wunsch:{},werftWarte:0,werftP:-1,fristP:-1,gleit:null,altRaum:false,
  sinkY:0,ankerZeig:0,geist:null,
  einrasten:true,                                      // Prüfschalter: false nur in Gegenproben (Anzeige rastet dann nicht auf die Ruhelage des Gastgebers ein)
  leiter(){return isHost?(myG&&myG.id==='waage'?myG:null):(players['0']&&players['0'].id==='waage'?players['0']:null);},
  ev(){const L=this.leiter();return (L&&L.ev)||[];},
  init(){
    this.over=false;this.st=null;this.angewandt=0;this.gesendet=-1;this.stGen=-1;this.wunsch={};this.werftWarte=0;this.werftP=-1;
    this.fristP=-1;this.gleit=null;this.zeigeAltRaum(false);
    if(isHost){
      this.gen++;const seed=Math.floor(Math.random()*1e9);
      this.L={id:'waage',gen:this.gen,seed,ids:orderIds(),fr:2,ev:[],ruhe:null};
      this.logik=waageNeu(this.L.ids,seed,1);
      publishG({...this.L,ev:[]});
    }else publishG({id:'waage',gen:0,fr:2});
    $('wg-info').textContent='Gleich geht es los …';$('wg-stand').innerHTML='';
    this.bindInputs();this.hinweis();
    clearInterval(this.loop);this.loop=setInterval(()=>this.takt(),200);
    if(this.raf)cancelAnimationFrame(this.raf);
    const loop=(ts)=>{this.schrittAnim(ts);this.zeichne(ts);this.raf=requestAnimationFrame(loop);};
    this.raf=requestAnimationFrame(loop);
  },
  // Anzeige aus Seed und Mitspielern aufbauen; wer später kommt, steigt an der letzten Ruhelage ein
  starteAnzeige(L){
    this.st=waageNeu(L.ids,L.seed,1);this.angewandt=0;this.gesendet=-1;this.over=false;this.auslauf=false;this.einfahrt=false;
    this.schiffX=0;this.kranHalt=null;this.wunsch={};this.sinkY=0;this.visWinkel=0;this.acc=0;this.geist=null;this.fristP=-1;this.gleit=null;
    if(L.ruhe&&L.ruhe.n<=(L.ev||[]).length){waageEntpack(this.st,L.ruhe);this.angewandt=L.ruhe.n;
      if(this.st.status==='schiff_voll')waageNaechstesSchiff(this.st);}
    Saft.reset();
    if(this.st.status==='spiel'){this.zugStart=performance.now();this.zugBereit=true;}
    else{this.zugBereit=false;this.over=true;}
    this.updateHud();
  },
  takt(){
    const L=this.leiter();if(!L||!L.ids)return;
    // v16.87 (Prüfer 2): Gastgeber mit älterer Arena (Rasterspiel, Zustand ohne fr und ev): Satz statt Feld, kein Wunsch
    if(!isHost&&!(L.fr>=2&&Array.isArray(L.ev))){if(!this.altRaum){this.st=null;this.zeigeAltRaum(true);}return;}
    if(this.altRaum)this.zeigeAltRaum(false);
    if(!this.st||this.stGen!==L.gen){this.stGen=L.gen;this.starteAnzeige(L);}
    if(isHost)this.leite();
    const E=this.ev();                                 // eigener Abwurf-Wunsch überholt (ein anderes Kind hat inzwischen abgeworfen): Kran läuft weiter
    if(this.gesendet>=0&&E.length>this.gesendet&&E.slice(this.gesendet).some(e=>e.p!=null&&e.w!==myJid)){this.gesendet=-1;this.kranHalt=null;}
    this.fristPruefen();
    this.updateHud();
  },
  zeigeAltRaum(an){
    this.altRaum=an;
    const g=$('g-waage');if(g&&g.classList)g.classList.toggle('wg-alt',an);
    if(!an)return;
    $('wg-info').textContent='Der Raum hat eine ältere Arena. Bitte dort aktualisieren.';$('wg-stand').innerHTML='';
    const ab=$('wg-abwurf');if(ab){ab.disabled=true;ab.classList.toggle('an',false);}
  },
  kranTicks(){if(this.kranHalt!=null)return this.kranHalt;return this.zugBereit?Math.max(0,Math.floor((performance.now()-this.zugStart)/WG_TICK_MS)):0;},
  ruhtAnzeige(){const st=this.st;return !!st&&!st.sim&&!this.auslauf&&!this.einfahrt&&!this.over&&st.status==='spiel'&&this.angewandt===this.ev().length;},
  kannAbwurf(){return this.ruhtAnzeige()&&this.zugBereit&&this.st.ids[this.st.turnIdx]===myJid&&this.gesendet!==this.ev().length;},
  // Zeitlimit je Zug (Prüfer 14): gilt nur, wenn mindestens zwei Kinder (ohne Bot) mitspielen; allein und mit Bot wartet niemand
  fristAktiv(){const st=this.st;return !!st&&st.ids.filter(j=>j!=='bot').length>1;},
  fristRest(){                                         // Anteil der Ankündigung, der noch bleibt (1 … 0), sonst null
    if(!this.fristAktiv()||!this.kannAbwurf())return null;
    const t=this.kranTicks();return t<WG_FRIST-WG_HINWEIS?null:Math.max(0,(WG_FRIST-t)/WG_HINWEIS);
  },
  // Nach WG_FRIST wirft das eigene Gerät: an der ruhigsten Stelle der nächsten Fahrt über das Deck (wie der fehlerfreie Bot)
  fristPruefen(){
    if(!this.fristAktiv()||!this.kannAbwurf()){this.fristP=-1;return;}
    const t=this.kranTicks();if(t<WG_FRIST){this.fristP=-1;return;}
    if(!(this.fristP>=0))this.fristP=waageBotZug(this.st,myJid,{waageFehler:0,spanne:0.5,proben:16},null,t);
    if(t>=this.fristP){const p=this.fristP;this.fristP=-1;this.abwurf(p);}
  },

  /* Gastgeber: Wünsche annehmen, prüfen, anhängen */
  veroeffentliche(){publishG({...this.L,ev:this.L.ev.slice()});},
  annehmen(wer,p){
    const lg=this.logik;if(!lg||!this.L||lg.status!=='spiel'||lg.ids[lg.turnIdx]!==wer)return false;
    p=Math.floor(+p);if(!waageAbwurf(lg,wer,p))return false;
    waageBisRuhe(lg);                                  // rechnet sofort bis zur Ruhe (unabhängig von der Bildrate)
    this.L.ev.push({w:wer,p});
    this.L.ruhe=waagePack(lg,this.L.ev.length);
    if(lg.status==='schiff_voll')waageNaechstesSchiff(lg);
    this.veroeffentliche();return true;
  },
  ankerErlaubt(wer,i){return waageKannAnkern(this.logik,wer,i);},   // der Gastgeber prüft Zustand und Vorrat
  annehmenAnker(wer,i){
    const lg=this.logik;if(!lg||!this.L||!this.ankerErlaubt(wer,i))return false;
    waageAnkerSetzen(lg,wer,i);
    this.L.ev.push({w:wer,a:i});this.veroeffentliche();return true;
  },
  leite(){
    const lg=this.logik,L=this.L;if(!lg||!L)return;
    const n=L.ev.length;
    // Wunsch mit Nummer w gilt, solange seit w nur Anker dazukamen (v16.87: auch für Anker, Hinweis Antigravity:
    // zwei Kinder ankern im selben Takt). Doppelt zählt nichts: eine geankerte Kiste lässt sich nicht noch einmal ankern.
    const frisch=w=>Number.isInteger(w)&&w>=0&&w<=n&&L.ev.slice(w).every(e=>e.a!=null);
    for(const jid of lg.ids){
      if(jid===myJid||jid==='bot')continue;const g=players[jid];
      if(!g||g.id!=='waage'||g.gen!==L.gen)continue;
      if(g.an&&frisch(g.an.n)&&this.annehmenAnker(jid,g.an.i))return;
      if(g.zug&&g.zug.p!=null&&frisch(g.zug.n)&&lg.ids[lg.turnIdx]===jid&&this.annehmen(jid,g.zug.p))return;
    }
    // Die Werft wirft ab für: wer den Raum verlassen hat, ein Gerät mit alter Fassung (ohne fr) und, als Rückhalt zum
    // Zeitlimit des Geräts, ein Gerät, das nach WG_FRIST_HOST still blieb; jeweils sobald die Anzeige ruht
    if(lg.status!=='spiel')return;
    const wer=lg.ids[lg.turnIdx];if(wer===myJid||wer==='bot')return;
    const g=players[wer],weg=!roster.some(([j])=>j===wer),alt=!!(g&&g.id==='waage'&&!g.fr);
    const stumm=this.fristAktiv()&&this.zugBereit&&this.kranTicks()>=WG_FRIST_HOST;
    if(!(weg||alt||stumm)||!this.ruhtAnzeige()){this.werftWarte=0;this.werftP=-1;return;}
    if(!this.werftWarte){this.werftWarte=performance.now()+1500;this.werftP=-1;return;}
    if(performance.now()<this.werftWarte)return;
    if(!(this.werftP>=0))this.werftP=waageBotZug(lg,wer,{waageFehler:0},null,this.kranTicks());
    if(this.kranTicks()<this.werftP)return;            // wirft, wenn der Kran dort ist (kein Sprung des Krans)
    const p=this.werftP;this.werftWarte=0;this.werftP=-1;this.annehmen(wer,p);
  },

  /* Eingaben: nur Abwurf (Knopf, Leertaste, Eingabe) und Antippen einer Kiste (Anker) */
  sendeWunsch(){publishG({id:'waage',gen:this.leiter().gen,fr:2,...this.wunsch});},
  abwurf(pFest){                                       // pFest: Abwurfstelle des Zeitlimits (fristPruefen), sonst jetzt
    if(!this.kannAbwurf())return;
    const p=pFest!=null?pFest:this.kranTicks(),n=this.ev().length;
    this.gesendet=n;this.kranHalt=p;Klang.tipp();
    if(isHost)this.annehmen(myJid,p);
    else{this.wunsch.zug={n,p};this.sendeWunsch();}
  },
  ankerTipp(i){
    if(!this.ruhtAnzeige())return;
    if(!waageKannAnkern(this.st,myJid,i)){Klang.daneben();return;}
    const n=this.ev().length;
    if(isHost)this.annehmenAnker(myJid,i);
    else{this.wunsch.an={n,i};this.sendeWunsch();}
  },
  // Kiste unter dem Finger (Feldkoordinaten) oder -1; die Trefferfläche ist mindestens 44 CSS-Pixel groß
  kisteBei(fx,fy,massstab){
    const st=this.st;if(!st)return -1;
    const th=this.visWinkel*Math.PI/180,c=Math.cos(th),s=Math.sin(th);
    const dx=fx-(WG_W/2+this.schiffX),dy=fy-WG_PIVOT_Y,lx=dx*c+dy*s,ly=-dx*s+dy*c;
    let best=-1,bd=1e9;
    st.kisten.forEach((b,i)=>{
      if(b.y<-20)return;
      const pad=Math.max(3,(44/(massstab||1)-Math.min(b.w,b.h))/2);
      const x0=b.x-b.w/2-pad,x1=b.x+b.w/2+pad,y1=-WG_DECK_Y-b.y+pad,y0=-WG_DECK_Y-b.y-b.h-pad;
      if(lx<x0||lx>x1||ly<y0||ly>y1)return;
      const d=Math.abs(lx-b.x)+Math.abs(ly-(-WG_DECK_Y-b.y-b.h/2));if(d<bd){bd=d;best=i;}});
    return best;
  },
  bindInputs(){
    this.bindKeys();                                   // fein A11: Tasten bei jedem Start neu, destroy() meldet sie ab
    const cv=$('wg-cv');if(!cv||cv.dataset.bound)return;
    cv.dataset.bound='1';
    cv.addEventListener('pointerdown',e=>{             // Tippen ins Feld bewegt den Kran nie; es ankert nur eine getroffene Kiste
      const r=cv.getBoundingClientRect(),m=r.width/WG_W;
      const i=this.kisteBei((e.clientX-r.left)/m,(e.clientY-r.top)/m,m);
      if(i>=0)this.ankerTipp(i);
    });
    const ab=$('wg-abwurf');
    if(ab&&ab.addEventListener)ab.addEventListener('pointerdown',e=>{e.preventDefault();this.abwurf();});
    const av=$('wg-anker');
    if(av&&av.addEventListener)av.addEventListener('pointerdown',()=>{this.ankerZeig=performance.now();});   // zeigt, welche Kisten sich ankern lassen
  },
  bindKeys(){
    if(this._onKey)return;
    this._onKey=e=>{
      if(game!==gWaage)return;
      if(e.key===' '||e.key==='Enter'){if(this.kannAbwurf()){this.abwurf();e.preventDefault();}}
    };
    window.addEventListener('keydown',this._onKey);
  },
  hinweis(){const g=$('g-waage'),h=g&&g.querySelector&&g.querySelector('.hint');if(!h)return;
    const pc=typeof matchMedia==='function'&&matchMedia('(hover: hover) and (pointer: fine)').matches;
    h.textContent=pc?'Leertaste: Abwurf':'';},

  /* Anzeige: Einträge der Reihe nach, Abwürfe mit eigenem Physiklauf, danach Einrasten auf die Ruhelage */
  nachspielen(){
    const st=this.st,L=this.leiter();if(!st||!L||this.over||this.auslauf||this.einfahrt||st.sim)return;
    if(st.status==='schiff_voll'){this.starteAuslauf();return;}
    if(st.status!=='spiel')return;
    const E=L.ev||[];if(this.angewandt>=E.length)return;
    const e=E[this.angewandt],R=L.ruhe;
    if(e.a!=null){                                     // Anker: sofort, der Gastgeber hat Vorrat und Zustand geprüft
      const b=st.kisten[e.a];
      if(b&&b.anker==null){waageAnkerSetzen(st,e.w,e.a);Klang.tipp();
        Saft.funken(WG_W/2+this.schiffX+b.x,WG_PIVOT_Y-WG_DECK_Y-b.y-b.h/2,colorOf(e.w),12,2.6,20);}
      this.angewandt++;this.updateHud();return;
    }
    const weitere=E.slice(this.angewandt+1).some(x=>x.p!=null);
    if(weitere&&R&&R.n>this.angewandt+1){              // mehrere Abwürfe liegen an: zur letzten Ruhelage springen
      waageEntpack(st,R);this.angewandt=R.n;this.ruheErreicht();return;}
    if(e.w===myJid){this.kranHalt=null;}
    const kr=waageAbwurf(st,e.w,e.p);
    if(!kr){if(R&&R.n>this.angewandt){waageEntpack(st,R);this.angewandt=R.n;this.ruheErreicht();}return;}
    this.kranHalt=null;this.gesendet=-1;this.zugBereit=false;this.acc=0;this.geist=null;this.fristP=-1;
    // v16.87 (Prüfer 13): Steht der Kran dieser Anzeige woanders (fremder Abwurf, eigene Uhr), gleitet er hin, statt zu
    // springen; die Kiste hängt so lange unter ihm, die Physik beginnt danach (alle Geräte rechnen dieselbe Bahn)
    const ziel=WG_W/2+kr.x;
    if(Math.abs(ziel-this.kranPx)>0.5){this.gleit={von:this.kranPx,nach:ziel,t0:performance.now()};this.acc=-WG_GLEIT_MS;}
    else{this.kranPx=ziel;this.gleit=null;}
    this.updateHud();
  },
  zugFertig(){
    this.angewandt++;
    const L=this.leiter(),R=L&&L.ruhe;
    if(this.einrasten&&R&&R.n===this.angewandt)waageEntpack(this.st,R);
    this.ruheErreicht();
  },
  ruheErreicht(){
    const st=this.st;this.kranHalt=null;
    if(st.status==='gekippt'||st.status==='ueberbord'){this.verloren();return;}
    if(st.status==='gewonnen'){this.gewonnen();return;}
    if(st.status==='schiff_voll'){this.starteAuslauf();return;}
    this.zugStart=performance.now();this.zugBereit=true;this.updateHud();
  },
  starteAuslauf(){
    if(this.auslauf)return;
    const st=this.st;this.auslauf=true;this.zugBereit=false;
    Klang.horn();Saft.funken(WG_W/2,220,'#3ddc97',26,4.2,32);BotFig.reagiere('jubel',1600);
    const nx=waageStage(st.level+1);
    toast(`🚢 Schiff ${st.level} voll! Nächstes: ${nx.name} …`);
    this.updateHud();
    setTimeout(()=>{
      if(game!==gWaage||this.over||this.st!==st)return;
      waageNaechstesSchiff(st);this.visWinkel=0;this.schiffX=-WG_W*0.8;this.auslauf=false;
      this.einfahrt=true;                              // der Zug beginnt erst, wenn das neue Schiff unter dem Kran liegt (schrittAnim)
    },1350);
  },
  verloren(){
    if(this.over)return;
    const st=this.st;this.over=true;this.zugBereit=false;this.sinkY=0;
    Klang.kippen();Saft.schuettel(7);
    BotFig.pech(st.ids[(st.turnIdx+st.ids.length-1)%st.ids.length]);   // wer zuletzt abgeworfen hat
    this.updateHud();
    const titel=st.status==='ueberbord'?'🌊 Eine Kiste ist über Bord!':'✨ Fast! Das Schiff ist gekentert!';
    setTimeout(()=>{
      if(game!==gWaage||this.st!==st)return;
      const n=st.gesamtVerladen-1;
      if((typeof soloAllein!=='undefined'&&soloAllein)){
        const b=alleinBestmarke('fracht',n,wgKisten);
        showOverlay(titel,'Du hast '+wgKisten(n)+' sicher verladen (Schiff '+st.level+'\u00A0von\u00A0'+WG_STAGES.length+'). '+b.text,'🔁 Noch mal');
        return;}
      showOverlay(titel,`Zusammen ${wgKisten(n)} sicher verladen (Schiff ${st.level} von ${WG_STAGES.length}). Es geht von vorn los.`,'🔁 Nochmal zusammen!');
    },1600);
  },
  gewonnen(){
    if(this.over)return;
    const st=this.st;this.over=true;this.zugBereit=false;
    Klang.punkt();Saft.funken(WG_W/2,210,'#ffd166',38,5,38);BotFig.reagiere('jubel',2200);this.updateHud();
    setTimeout(()=>{
      if(game!==gWaage||this.st!==st)return;
      const n=st.gesamtVerladen;
      if((typeof soloAllein!=='undefined'&&soloAllein)){
        const b=alleinBestmarke('fracht',n,wgKisten);
        showOverlay(`🏆 Alle ${WG_STAGES.length} Schiffe sicher im Hafen!`,`Du hast ${wgKisten(n)} sicher verladen! `+b.text,'🔁 Noch mal');
        return;}
      showOverlay(`🏆 Alle ${WG_STAGES.length} Schiffe sicher im Hafen!`,`Zusammen ${wgKisten(n)} sicher verladen!`,'🔁 Nochmal zusammen!');
    },900);
  },

  updateHud(){
    if(!this.st)return;
    const st=this.st,cfg=waageStage(st.level),wer=st.ids[st.turnIdx];
    // fein C3: Neigung färbt sich wie die Libelle (Anteil an maxKipp: unter 55 % Mint, bis 82 % Gold, darüber warmes Orange, nie Rot)
    const kq=Math.abs(st.winkel)/(cfg.maxKipp||22),kf=kq<0.55?'#3ddc97':(kq<0.82?'#ffd166':'#ff8a5f');
    $('wg-stand').innerHTML=
      `<span class="lf-pill">🚢 <b>${cfg.name}</b>,&nbsp;Schiff ${st.level}&nbsp;von&nbsp;${WG_STAGES.length}</span>`+
      `<span class="lf-pill">📦 <b>${st.verladen}</b>/${cfg.anzahl}</span>`+
      `<span class="lf-pill" id="wg-neigung" style="border-color:${kf};color:${kf}">⚖️ <b>${Math.round(Math.abs(st.winkel))}°</b></span>`;
    const info=$('wg-info');
    if(this.over)info.textContent='';
    else if(this.auslauf)info.textContent=`${cfg.name} sticht in See!`;
    else if(st.sim)info.textContent='';
    else if(wer===myJid)info.textContent=st.ids.length>1?(this.fristRest()!=null?'Du bist dran. Gleich hilft die Werft.':'Du bist dran.'):'';
    else info.textContent=nameOf(wer)+' ist dran.';
    const ab=$('wg-abwurf');
    if(ab){const an=this.kannAbwurf();ab.disabled=!an;ab.classList.toggle('an',an);}
    const av=$('wg-anker');
    if(av){av.style.visibility=st.ids.includes(myJid)?'visible':'hidden';const frei=WG_ANKER-(st.anker[myJid]||0),h='<span>⚓</span>'.repeat(Math.max(0,frei))+'<span class="weg">⚓</span>'.repeat(Math.max(0,WG_ANKER-frei));
      if(av.innerHTML!==h)av.innerHTML=h;}
  },

  schrittAnim(ts){
    if(!this.st)return;
    let dt=this.lastTs?ts-this.lastTs:WG_TICK_MS;this.lastTs=ts;if(!(dt>0))dt=WG_TICK_MS;if(dt>100)dt=100;
    this.fristPruefen();
    this.nachspielen();
    const st=this.st,cfg=waageStage(st.level);
    if(this.gleit){                                    // Kran gleitet zur Abwurfstelle (sanft an- und auslaufend)
      const G=this.gleit,q=Math.min(1,(performance.now()-G.t0)/WG_GLEIT_MS),e=q*q*(3-2*q);
      this.kranPx=G.von+(G.nach-G.von)*e;if(q>=1)this.gleit=null;
    }
    if(st.sim){
      this.acc+=dt;let n=0;
      while(this.acc>=WG_TICK_MS&&n<6&&st.sim){
        this.acc-=WG_TICK_MS;n++;
        const neu=st.kisten[st.kisten.length-1],flogVorher=neu&&neu.flug;
        const r=waageSchritt(st);
        if(flogVorher&&neu&&!neu.flug&&r==='lauf'){Klang.container();
          Saft.funken(WG_W/2+this.schiffX+neu.x,WG_PIVOT_Y-WG_DECK_Y-neu.y,WG_KISTEN_COL[neu.g]||'#5aa7ff',12,2.8,20);}
        if(r!=='lauf'){this.zugFertig();break;}
      }
      this.updateHud();
    }
    if(!st.sim&&this.zugBereit&&!this.over&&!this.auslauf){
      const kr=waageKran(st,this.kranTicks());this.kranPx=WG_W/2+kr.x;
      this.geist=(cfg.geist&&this.kannAbwurf())?this.geistLage():null;
    }else this.geist=null;
    if(this.auslauf)this.schiffX+=8.2;else this.schiffX+=(0-this.schiffX)*0.12;
    if(this.einfahrt&&Math.abs(this.schiffX)<2){this.schiffX=0;this.einfahrt=false;this.ruheErreicht();}
    const pause=(!st.sim&&this.zugBereit)?this.kranTicks():0;
    let ziel=st.winkel+wgWelle(st.tk+pause,cfg.duenung);
    if(st.status==='gekippt')ziel=st.winkel>0?38:-38;  // legt sich sichtbar ganz über
    this.visWinkel+=(ziel-this.visWinkel)*(st.status==='gekippt'?0.06:0.5);
    if(st.status==='ueberbord')this.sinkY+=dt*0.04;
  },
  // Schiff 1: wo landet die Kiste, wenn jetzt abgeworfen wird? (Probe am Klon bis zur Landung)
  geistLage(){
    const c=waageKlon(this.st);if(!waageAbwurf(c,myJid,this.kranTicks()))return null;
    const k=c.kisten[c.kisten.length-1];
    for(let i=0;i<90&&c.sim&&k.flug;i++)if(waageSchritt(c)!=='lauf')break;
    return k.flug?null:{x:k.x,y:k.y,w:k.w,h:k.h,g:k.g,typ:k.typ};
  },

  zeichneKiste(ctx,cx,bottomY,k,alpha,ankerCol){
    const w=k.w-2,h=k.h-2;
    const col=WG_KISTEN_COL[k.g]||'#5aa7ff';
    ctx.save();if(alpha!=null)ctx.globalAlpha=alpha;
    ctx.fillStyle=col;ctx.strokeStyle=ankerCol||'#0a1322';ctx.lineWidth=ankerCol?3.5:2;
    ctx.beginPath();ctx.roundRect(cx-w/2,bottomY-h,w,h,5);ctx.fill();ctx.stroke();
    ctx.strokeStyle='rgba(255,255,255,0.22)';ctx.lineWidth=1.4;
    const nRip=k.typ==='breit'?5:3;
    for(let i=1;i<=nRip;i++){const rx=cx-w/2+(w/(nRip+1))*i;ctx.beginPath();ctx.moveTo(rx,bottomY-h+4);ctx.lineTo(rx,bottomY-4);ctx.stroke();}
    ctx.fillStyle='#09131c';ctx.font='900 13px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
    const label=k.typ==='breit'?('↔ '+k.g):(k.typ==='hoch'?('↕ '+k.g):String(k.g));
    ctx.fillText(ankerCol?'⚓ '+label:label,cx,bottomY-h/2+1);
    ctx.restore();
  },

  zeichne(ts){
    const cv=$('wg-cv');if(!cv||!this.st)return;
    const ctx=cv.getContext('2d'),st=this.st,t=ts/1000,cfg=waageStage(st.level),D=cfg.deckHalb;
    ctx.save();Saft.ruckAnwenden(ctx);
    // 1. Hafen-Hintergrund
    const bg=ctx.createLinearGradient(0,0,0,WG_H);
    bg.addColorStop(0,'#0b1122');bg.addColorStop(0.76,'#15213c');bg.addColorStop(1,'#0d2747');
    ctx.fillStyle=bg;ctx.fillRect(0,0,WG_W,WG_H);
    // 2. Libelle (Mint → Gold → warmes Orange, kein Rot)
    const lx=WG_W/2,ly=22,lw=206;
    ctx.fillStyle='rgba(15,22,38,0.82)';ctx.strokeStyle='rgba(90,167,255,0.3)';ctx.lineWidth=1.5;
    ctx.beginPath();ctx.roundRect(lx-lw/2,ly-10,lw,20,10);ctx.fill();ctx.stroke();
    ctx.fillStyle='rgba(61,220,151,0.38)';ctx.fillRect(lx-14,ly-6,28,12);
    const ratio=Math.max(-1,Math.min(1,this.visWinkel/cfg.maxKipp)),bx=lx+ratio*(lw/2-11);
    const bCol=Math.abs(ratio)<0.55?'#3ddc97':(Math.abs(ratio)<0.82?'#ffd166':'#ff8a5f');
    Saft.leucht(ctx,bCol,10,()=>{ctx.fillStyle=bCol;ctx.beginPath();ctx.arc(bx,ly,7,0,7);ctx.fill();});
    // Vorschau: nächste Kiste oben rechts (Form statt Text)
    const nkIdx=st.sim||!this.zugBereit?0:1;
    if(st.queue.length>nkIdx){
      const nk=st.queue[nkIdx];
      ctx.fillStyle='rgba(20,26,41,0.86)';ctx.strokeStyle='rgba(53,65,96,0.9)';ctx.lineWidth=1;
      ctx.beginPath();ctx.roundRect(WG_W-92,8,82,40,10);ctx.fill();ctx.stroke();
      const nCol=WG_KISTEN_COL[nk.g]||'#5aa7ff';
      ctx.fillStyle='#7d8db0';ctx.font='700 11px system-ui,sans-serif';ctx.textAlign='left';ctx.textBaseline='middle';
      ctx.fillText('DANACH',WG_W-84,20);
      ctx.fillStyle=nCol;ctx.font='800 13px system-ui,sans-serif';ctx.fillText(String(nk.g),WG_W-84,37);
      const mb=13,mh=10,sp=nk.span===2?2:1,ho=nk.hoch===2?2:1,mx=WG_W-18-sp*mb,my=43-ho*mh;
      ctx.strokeStyle='#0a1322';ctx.lineWidth=1.5;
      for(let i=0;i<sp;i++)for(let j=0;j<ho;j++){ctx.fillStyle=nCol;ctx.beginPath();ctx.roundRect(mx+i*mb,my+j*mh,mb-1,mh-1,2);ctx.fill();ctx.stroke();}
    }
    // 3. Kran-Schiene, Laufkatze, hängende Kiste
    ctx.fillStyle='#24304c';ctx.fillRect(WG_W/2-D-10,52,2*D+20,7);
    const kx=this.kranPx,aktivCol=colorOf(st.ids[st.turnIdx]);
    ctx.fillStyle=aktivCol;ctx.beginPath();ctx.roundRect(kx-20,46,40,17,6);ctx.fill();
    const rest=this.fristRest();                       // Zeitlimit: ein goldener Balken über der Laufkatze schwindet (keine Zahl)
    if(rest!=null&&rest>0){ctx.fillStyle='#ffd166';ctx.beginPath();ctx.roundRect(kx-20,38,40*rest,5,2.5);ctx.fill();}
    const haengt=!st.sim&&this.zugBereit&&!this.over&&!this.auslauf&&st.status==='spiel'&&st.queue.length;
    if(haengt){
      const k0=st.queue[0],T=WG_TYPEN[k0.typ];
      ctx.strokeStyle='#cbd5e1';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(kx,63);ctx.lineTo(kx,WG_KRAN_Y);ctx.stroke();
      this.zeichneKiste(ctx,kx,WG_KRAN_Y+T.h,{...T,g:k0.g,typ:k0.typ},1);
      if(this.kannAbwurf()){
        ctx.save();ctx.strokeStyle='rgba(90,167,255,0.22)';ctx.lineWidth=2;ctx.setLineDash([5,6]);
        ctx.beginPath();ctx.moveTo(kx,WG_KRAN_Y+T.h+2);ctx.lineTo(kx,256);ctx.stroke();ctx.restore();
      }
    }else{ctx.strokeStyle='#cbd5e1';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(kx,63);ctx.lineTo(kx,70);ctx.stroke();}
    // 4. Frachtschiff, dreht sich um die Brücke
    ctx.save();
    ctx.translate(WG_W/2+this.schiffX,WG_PIVOT_Y);
    ctx.rotate(this.visWinkel*Math.PI/180);
    ctx.fillStyle='#ffd166';ctx.fillRect(-2,-40,4,30);   // Brücke als Mast in der Mitte, unter den Kistenctx.beginPath();ctx.arc(0,-42,3.2,0,7);ctx.fill();
    if(this.geist){const g=this.geist;this.zeichneKiste(ctx,g.x,-WG_DECK_Y-g.y,g,0.28);}
    const zeig=performance.now()-this.ankerZeig<1500&&this.ruhtAnzeige()&&(st.anker[myJid]||0)<WG_ANKER;
    const gleitDx=this.gleit&&st.sim?this.kranPx-this.gleit.nach:0;   // die neue Kiste hängt beim Gleiten unter dem Kran
    st.kisten.forEach((b,i)=>{
      if(i===st.verlorenIdx&&st.status==='ueberbord')return;
      this.zeichneKiste(ctx,b.x+(i===st.kisten.length-1?gleitDx:0),-WG_DECK_Y-b.y,b,1,b.anker!=null?colorOf(b.anker):null);
      if(zeig&&b.anker==null){ctx.save();ctx.strokeStyle='#ffd166';ctx.lineWidth=2;ctx.globalAlpha=0.5+0.5*Math.sin(t*9);
        ctx.strokeRect(b.x-b.w/2-3,-WG_DECK_Y-b.y-b.h-3,b.w+6,b.h+6);ctx.restore();}
    });
    // Rumpf
    ctx.fillStyle='#1f2d47';ctx.strokeStyle='#5aa7ff';ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(-D,-10);ctx.lineTo(D,-10);ctx.lineTo(D-28,34);ctx.lineTo(-D+28,34);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle='#ff8a5f';ctx.fillRect(-D+12,-10,(D-12)*2,5);
    ctx.fillStyle='#ffd166';
    const nBul=D>=260?8:6;
    for(let i=0;i<nBul;i++){const px=-D+48+((D*2-96)/(nBul-1))*i;ctx.beginPath();ctx.arc(px,12,4,0,7);ctx.fill();}
    ctx.restore();
    // über Bord: die Kiste sinkt sichtbar ins Wasser
    if(st.status==='ueberbord'&&st.kisten[st.verlorenIdx]){
      const b=st.kisten[st.verlorenIdx],th=this.visWinkel*Math.PI/180,c=Math.cos(th),s=Math.sin(th);
      const lx2=b.x,ly2=-WG_DECK_Y-b.y,wx=WG_W/2+this.schiffX+lx2*c-ly2*s,wy=WG_PIVOT_Y+lx2*s+ly2*c+this.sinkY;
      this.zeichneKiste(ctx,wx,Math.min(wy,WG_H+40),b,Math.max(0.25,1-this.sinkY/120));
    }
    // 5. Hafenwasser
    const wat=ctx.createLinearGradient(0,288,0,WG_H);
    wat.addColorStop(0,'rgba(26,76,128,0.82)');wat.addColorStop(1,'rgba(8,20,38,0.98)');
    ctx.fillStyle=wat;ctx.fillRect(0,288,WG_W,WG_H-288);
    ctx.strokeStyle='rgba(125,211,252,0.4)';ctx.lineWidth=2;
    ctx.beginPath();
    for(let x=0;x<=WG_W;x+=16){const wy=288+Math.sin(x*0.035+t*2.4)*3;if(x===0)ctx.moveTo(x,wy);else ctx.lineTo(x,wy);}
    ctx.stroke();
    Saft.zeichne(ctx,1,WG_W,WG_H);
    ctx.restore();
  },

  destroy(){
    cancelAnimationFrame(this.raf);this.raf=0;clearInterval(this.loop);this.loop=0;
    if(this._onKey){window.removeEventListener('keydown',this._onKey);this._onKey=null;}
  }
};

registerGame('waage',gWaage);
