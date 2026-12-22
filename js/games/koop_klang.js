/* ═ Kristallwacht · Klang und Wirkung der Ereignisse (22.12.2026). Hört am Ereignisstrom von koop.js mit, beim Gastgeber wie beim Gast.
   Nur Darstellung: ändert keinen Spielstand, sendet nichts. Töne: assets/klang/koop/, Bauskript _werkzeug/toene/koop.py. */
const KP_TON={                                            // Fähigkeit → Ton, Tonhöhe (tiefer = größer), Lautstärke
  funkenwurf:['feuer',1.1,0.75],gluehen:['feuer',1.45,0.5],funkenregen:['feuer',0.78,1],frostlanze:['eis',1.15,0.75],eisfeld:['eis',0.95,0.6],grossfrost:['eis',0.72,1],
  kettenblitz:['blitz',1.1,0.75],sprung:['wurf',1,0.6],gewitter:['blitz',0.75,1],schildstoss:['schild',1.12,0.75],kristallschild:['schild',1.4,0.65],bollwerk:['schild',0.75,1],
  licht:['licht',1.12,0.7],goldglanz:['licht',1.33,0.7],leuchtturm:['licht',0.84,1]};
const KP_SCHLAG={schmied:0.82,eis:1.45,kette:1.22,schild:0.98,laterne:1.62};   // Grundangriff: ein Ton, je Held eine Höhe
const KF_FARBE={s1:'#4fe39b',s2:'#25b3a0',s3:'#36a356',f:'#ffd52e',p:'#a9acc4',t:'#e86ad2',h:'#4e86ff',j:'#ff5636',a:'#48e0df',r:'#9a93c9',x:'#c3e02f',y:'#ff7f9d',d:'#ff9140',w:'#8a4ae0',g:'#8fd6ff',b:'#7ad04a',c:'#4a2a90',u:'#9a5f4e',n:'#8a6a44'};
// Ereignisse, die hier einen eigenen Ton haben oder still sein sollen. Kommt ein unbekanntes dazu, klingt es weiter wie in koop.js.
const KP_EIGEN=new Set(('zap weg hieb kristall fx blitz kblitz spuck gheil heil teilt welle boss geschafft tor aufw staerke kauf gibt haendler schutz trank faellt zurueck verloren gewonnen '+
  'altar spiegel krone probe pfall nest eiswelle wuerfel stufe kraft faeh helden weicht wurf spott schild').split(' '));
const kpPan=(k,x)=>Math.max(-0.7,Math.min(0.7,(k.zuSicht(x,0)[0]-0.5)*1.4));
function kpWirkung(k,ev){const st=k.st;if(!st||typeof Klang==='undefined'||typeof Klang.fein!=='function')return;const t=performance.now();
  const ton=(n,o,x)=>Klang.fein(n,Object.assign({pan:x==null?0:kpPan(k,x)},o)),regung=(el,a)=>{if(typeof Regung!=='undefined')Regung.los(el,a);};
  for(const e of ev){const art=e[0],ich=e[1]===myJid;
    if(art==='zap'){(k.treff=k.treff||[]).push({x:e[2],y:e[3],t});if(ich&&!(e[4]>0)){const p=st.w[myJid];ton('schlag',{vol:0.32,hoehe:KP_SCHLAG[p&&p.held]||1,ab:150},e[2]);}}
    else if(art==='weg'){let s=null,b=14;for(const o of k.reihe||[])if(!o.wj){const d=Math.hypot(o.x-e[2],o.y-e[3])+(o.hp>0?3:0);if(d<b){b=d;s=o;}}   // welche Art hier zuletzt stand
      const a=s?kpArt(s):e[4]==='s'?'s1':e[4],boss=e[4]==='b',g=boss?(s&&s.klein?1.7:3.2):a==='s3'||a==='p'?1.3:a==='s1'||a==='f'?0.85:1;
      const P=k.platzer=k.platzer||[];if(P.length<(Saft.sparsam?10:28))P.push({x:e[2],y:e[3],t,g,f:boss?{glibber:'#63c93b',mutter:'#c23bd1',schatten:'#5b34a8'}[k.bossArt()]:KF_FARBE[a]||'#4fe39b'});
      if(ich||boss)ton('platz',{vol:boss?1:0.42,hoehe:boss?0.5:1.25/Math.sqrt(g),ab:110},e[2]);
      if(boss){Saft.ring(e[2],e[3],'#ffe7a0',90,34,7);Saft.splitter(e[2],e[3],['#ffcf3a','#fff1b0'],14,{tempo:4,g:0.12,gross:5});}
      if(ich&&(k.muenzen=k.muenzen||[]).length<14)k.muenzen.push({x:e[2],y:e[3],j:e[1],t});}
    else if(art==='hieb'){if(ich){const p=st.w[myJid];ton('getroffen',{vol:0.8,ab:180});if(p&&p.x!=null){const d=Math.hypot(p.x-e[2],p.y-e[3])||1;Saft.stoss((p.x-e[2])/d*4,(p.y-e[3])/d*4);}}}
    else if(art==='kristall'){k.kristT=t;ton('kristall',{vol:e[3]>1?1:0.75,hoehe:e[3]>1?0.86:1,ab:300},e[1]);Saft.splitter(KP_W/2,KP_H/2-12,['#c79bff','#f3e6ff'],7,{tempo:2.6,g:0.12,gross:4,leben:30});}
    else if(art==='fx'){const T=KP_TON[e[2]];if(T)ton(T[0],{vol:T[2]*(ich?1:0.4),hoehe:T[1],ab:90},Array.isArray(e[3])?null:e[3]);
      if(e[2]==='funkenwurf')Saft.splitter(e[3],e[4],['#ffd27a','#ff8a3c','#fff0b0'],12,{tempo:3.2,g:0.1,gross:3.4,leben:26});
      if(ich){const p=st.w[myJid],F=p&&p.held&&KP_HELDEN[p.held],i=F?F.f.findIndex(f=>f.id===e[2]):-1;if(i>=0)regung($('kp-f'+(i+1)),'druck');if(i===2)Saft.schuettel(5);}}
    else if(art==='blitz')ton('blitz',{vol:ich?0.3:0.1,hoehe:0.95,ab:450},e[2]);      // Gewitter schlägt zweimal je Sekunde
    // kblitz (Kristallblitz) bleibt still: er käme jede Sekunde auf jedem Gerät
    else if(art==='spuck')ton('spuck',{vol:0.3,ab:320},e[1]);
    else if(art==='heil'){if(e[2]===myJid)ton('licht',{vol:0.2,hoehe:1.6,ab:500});}
    else if(art==='teilt'){ton('platz',{vol:0.9,hoehe:0.6,ab:0},e[1]);Saft.ring(e[1],e[2],'#ffb3f0',70,28,6);}
    else if(art==='welle')ton('welle',{vol:0.8,streu:0});
    else if(art==='boss')ton('boss',{streu:0});
    else if(art==='geschafft'){ton('geschafft',{vol:0.8,streu:0});Saft.ring(KP_W/2,KP_H/2,'#d9b8ff',150,46,5);}
    else if(art==='tor')ton('tor_auf',{vol:0.8});
    else if(art==='aufw'){ton('kauf',{vol:0.8,hoehe:0.85});Saft.ring(KP_W/2,KP_H/2,'#c79bff',90,40,6);}
    else if(art==='staerke'||art==='kauf'){if(ich)ton('kauf',{vol:0.7});if(art==='staerke'){(k.kaeufe=k.kaeufe||[]).push({j:e[1],t});if(ich)regung(document.querySelector('#kp-stand .kpk-gold'),'puls');}}
    else if(art==='gibt'){if(e[2]===myJid)ton('kauf',{vol:0.7,hoehe:1.15});}
    else if(art==='haendler'){if(e[1])ton('kauf',{vol:0.6});}
    else if(art==='schutz'){Saft.ring(e[2],e[3],'#ffe7a0',44,30,5);if(ich)ton('licht',{vol:0.8});}
    else if(art==='trank'){const p=st.w[e[1]];if(p&&p.x!=null)Saft.ring(p.x,p.y,'#7dffb0',26,24,4);if(ich)ton('licht',{vol:0.45,hoehe:1.45});}
    else if(art==='faellt'){Saft.staub(e[2],e[3]+6,'#6a5a90',5,{r:4});if(ich)ton('getroffen',{vol:0.9,hoehe:0.62,ab:0});}
    else if(art==='zurueck'){const p=st.w[e[1]];if(p&&p.x!=null)Saft.ring(p.x,p.y,colorOf(e[1]),34,28,4);if(ich)ton('licht',{vol:0.5});}
    // Prüfungen (koop_altar.js)
    else if(art==='altar')ton('licht',{vol:0.7,hoehe:0.9});
    else if(art==='spiegel'){if(e[2]==='da')ton('welle',{vol:ich?0.9:0.4,hoehe:1.15});}
    else if(art==='krone'){ton('geschafft',{vol:ich?1:0.5,hoehe:1.12,streu:0});const p=st.w[e[1]];if(p&&p.x!=null)Saft.ring(p.x,p.y,'#ffd84a',60,40,6);}
    else if(art==='probe'){if(e[1]===1)ton('boss',{hoehe:0.85,streu:0});else ton('geschafft',{vol:0.9,streu:0});}
    else if(art==='nest'){if(e[1]===1)ton('spuck',{vol:0.6,hoehe:0.7});else if(e[1]===2){ton('platz',{vol:0.9,hoehe:0.65,ab:0},e[2]);Saft.ring(e[2],e[3],'#ff8f78',60,30,6);}
      else{ton('geschafft',{vol:0.8,hoehe:1.06,streu:0});Saft.splitter(e[2],e[3],['#6b5136','#b9e88f','#ff8f78'],16,{tempo:3.6,g:0.12,gross:5});}}
    else if(art==='eiswelle')ton('eis',{vol:0.18,hoehe:0.9,ab:2500},e[1]);                    // wiederholt sich von selbst: leise und selten
    else if(art==='wuerfel'){if(ich)ton('kauf',{vol:0.5,hoehe:1.2});}
    else if(art==='pfall'){Saft.staub(e[2],e[3]+6,'#6a5a90',5,{r:4});if(ich)ton('getroffen',{vol:0.8,hoehe:0.7,ab:0});}
    else if(art==='verloren'){k.kristT=t;ton('kristall',{hoehe:0.6,ab:0});Saft.splitter(KP_W/2,KP_H/2-12,['#c79bff','#8a4fe0','#f3e6ff'],40,{tempo:6,g:0.14,gross:8,leben:60});Saft.ring(KP_W/2,KP_H/2,'#c79bff',200,50,8);}
    else if(art==='gewonnen'){for(let i=0;i<3;i++)Saft.ring(KP_W/2,KP_H/2,i%2?'#ffe7a0':'#d9b8ff',130+i*70,44+i*12,8-i*2);}
  }}
{ // koop.js gehört einem anderen Schreiber: hier nur drumherum gelegt, nichts ersetzt.
  const um=(n,f)=>{const alt=gKoop[n];if(typeof alt==='function')gKoop[n]=function(...a){return f.call(this,alt.bind(this),...a);};};
  // Solange koop.js bei Ereignissen noch die gemeinsamen Töne ruft, schweigen sie hier (sonst klingt jedes Ereignis doppelt).
  um('ereignisse',function(alt,ev){const p=typeof Klang!=='undefined'&&typeof Klang.fein==='function'?Klang.probe:null;if(p&&ev&&ev.every(e=>KP_EIGEN.has(e[0])))Klang.probe=()=>true;try{alt(ev);}finally{if(p)Klang.probe=p;}
    try{kpWirkung(this,ev||[]);}catch(e){if(!this.wFehler){this.wFehler=1;clog('koop wirkung:',e.message);}}});
  um('init',function(alt){this.platzer=[];this.muenzen=[];this.treff=[];this.gang={};this.reihe=[];this.kristT=null;this.bossQ=null;this._cdAlt=null;alt();this.portraits();});
  um('destroy',function(alt){alt();Kf.leeren();});
  // Heldenwahl und Karten bewegen sich nur beim Aufgehen, nie beim Neubau durch neue Zahlen
  um('wahlZeigen',function(alt){const el=$('kp-wahl'),zu=!el||el.hidden;alt();if(el&&zu&&el.hidden===false&&typeof Regung!=='undefined'&&el.querySelectorAll)Regung.reihe(el.querySelectorAll('.kpw-karte'),'einflug',55);});
  um('leisteZeigen',function(alt){const el=$('kp-leiste'),zu=!el||el.hidden;alt();if(el&&zu&&el.hidden===false&&typeof Regung!=='undefined')Regung.los(el,'hell',{dauer:220});});   // nur Helligkeit: unter einem Finger darf sich keine Karte bewegen
  // Fähigkeit wieder bereit: der Knopf leuchtet einmal auf; dazu die Farbe des Helden für Knöpfe und Ränder
  um('knoepfe',function(alt){alt();const p=this.st&&this.st.w[myJid];if(!p||!p.held||!p.cd)return;const b=$('g-koop');if(b&&b.dataset&&b.dataset.held!==p.held)b.dataset.held=p.held;
    const v=this._cdAlt;if(v&&typeof Regung!=='undefined')p.cd.forEach((c,i)=>{if(v[i]>0&&!(c>0)&&p.rang[i]>0)Regung.los($('kp-f'+(i+1)),'hell');});this._cdAlt=p.cd.slice();});
}
// Heldenbilder für die Wahl: je Held ein Streifen aus vier Bildern in der eigenen Farbe, nacheinander während des Countdowns gemalt
gKoop.portraits=function(){const b=typeof document!=='undefined'&&$('g-koop'),f=colorOf(myJid);if(!b||!b.style||typeof b.style.setProperty!=='function'||this._portF===f||!kfLeinwand(8,8))return;
  const L=KP_HELDEN_LISTE.slice(),z=200;this._portF=f;
  const naechster=()=>{const h=L.shift();if(!h)return;const c=kfLeinwand(z*4,z),x=c.getContext('2d');if(typeof c.toDataURL!=='function')return;
    [[0,0],[1,0],[0,0.34],[0,0.8]].forEach(([s,q],i)=>{x.setTransform(5.6,0,0,5.6,(i+0.46)*z,z*0.68);kfHeld(x,h,f,s,q,false);});b.style.setProperty('--kph-'+h,'url('+c.toDataURL()+')');setTimeout(naechster,40);};naechster();};
