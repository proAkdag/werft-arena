/* ═ ende.js · Spielende und Moduswahl über den ganzen Schirm, Übergänge (Zero 31.12.: „Besonders wenn das Spiel zu Ende ist den Bildschirm
   gut ausnutzen, und die Unterpunkte sollten sinnvoll sein. Zusätzlich Übergangs Animation müssen überall dabei sein“)
   Ergänzt showOverlay (ui.js) und kampagneWahl (kampagne.js); Aussehen in css/ende.css. Kennungen und Auf/Zu bleiben: #overlay.active, #lvwahl per display.
   · Stand: showOverlay(…,erg) mit erg.stand=[{j,p} oder {j,t}] in Rangfolge. Zwei Zahlen → groß gegeneinander, sonst Liste.
   · Knöpfe: ein Hauptknopf, dazu nur, was gerade geht (endeKnoepfe). · Übergänge blenden nur; keine Logik wartet auf sie. */
const ENDE_MODUS={tron:'Andere Bahn',hockey:'Anderer Tisch',schlange:'Andere Arena',vier:'Anderes Brett',pong:'Anderes Feld',koop:'Andere Stufe',bojen:'Alle Buchten',stern:'Alle Flüge',panzer:'Alle Fahrten'};
const ENDE_FARBE={koop:'180,147,255',hockey:'90,167,255',schlange:'61,220,151',panzer:'214,168,96',vier:'110,140,255',bojen:'255,138,120',bombe:'255,170,90',wort:'120,200,255',leucht:'255,209,102',schaetz:'61,220,151'};
const endeFarbe=g=>{if(ENDE_FARBE[g])return ENDE_FARBE[g];const t=typeof document.querySelector==='function'&&document.querySelector('.tile[data-g="'+g+'"]');
  return (t&&typeof getComputedStyle==='function'&&getComputedStyle(t).getPropertyValue('--tgr').trim())||'90,167,255';};
const endeName=j=>j===myJid&&!(typeof HAELFTE!=='undefined'&&HAELFTE&&GETEILT[gameId]!=='split')?'Du':nameOf(j);
// Sagt der Untertitel mehr als der Stand? Namen, Werte und Platzzeichen herausnehmen; bleibt nichts übrig, steht alles schon groß da
function endeRest(sub,st){let r=String(sub||'');
  st.forEach(x=>{[nameOf(x.j),x.j===myJid?'Du':'',x.t].filter(Boolean).forEach(n=>{r=r.split(n).join(' ');});});
  if(st.every(x=>x.p!=null))r=r.replace(/\d+/g,z=>st.some(x=>String(x.p)===z)?' ':z);
  return /[\p{L}\d]/u.test(r.replace(/\d+\./g,''));}
function endeStand(erg,sub){
  const el=$('ov-stand');if(!el||!el.style)return;
  const st=((erg&&erg.stand)||[]).filter(x=>x&&x.j!=null&&nameOf(x.j)!=='?').slice(0,8);
  el.innerHTML='';el.className='ovstand';el.style.display=st.length>1?'':'none';$('ov-sub').style.display=st.length>1&&!endeRest(sub,st)?'none':'';
  if(st.length<2)return;
  const zahl=st.every(x=>x.p!=null),max=Math.max(...st.map(x=>x.p||0)),vorn=x=>zahl?x.p===max:x===st[0];
  const duell=st.length===2&&zahl;el.className='ovstand '+(duell?'duell':'liste')+(st.length>4?' viele':'');
  if(duell&&st[1].j===myJid)st.reverse();              // ich stehe links
  el.innerHTML=st.map((x,i)=>'<span class="ovs'+(vorn(x)?' vorn':'')+'" style="--f:'+colorOf(x.j)+'">'
    +(duell?'':'<i class="ovs-p">'+(zahl?1+st.filter(y=>y.p>x.p).length:i+1)+'</i>')
    +'<b class="ovs-n"'+(zahl?' data-z="'+x.p+'"':'')+'>'+esc(zahl?String(x.p):x.t)+'</b><span class="ovs-w">'+esc(endeName(x.j))+'</span></span>').join(duell?'<em aria-hidden="true">:</em>':'');
  if(typeof botMini==='function')botMini(el);
}
// Welcher Bot passt als Nächstes? Nach einem Sieg der nächste freie, nach einer Niederlage der leichtere
function endeGegner(e){
  if(!isHost||!soloMitBot()||SIEG_GEMEINSAM[gameId])return 0;
  const mehr=soloStufe+1,frei=Math.max(soloMem().liga|0,3);
  if(e.art==='sieg')return mehr<=5&&mehr<=frei?mehr:0;
  return e.art==='andere'&&e.gewinner.includes('bot')&&soloStufe>1?soloStufe-1:0;
}
function endeGegenStart(){
  const n=+$('btn-ov-gegner').dataset.stufe;if(!n||!soloMode||!gameId)return;
  soloStufe=n;roster=[['0',myName],['bot',botName()]];botMerk={};
  publishCtrl({c:'game',g:gameId,duell:null,lv:levelNr});
}
function endeKnoepfe(e){
  const modus=$('btn-ov-modus'),geg=$('btn-ov-gegner'),n=endeGegner(e),G=GAMES[gameId]||{};
  modus.style.display=isHost&&kampagneHat(gameId)&&!soloGeist?'':'none';Sym.text(modus,'🧭 '+(ENDE_MODUS[gameId]||'Andere Spielart'));
  geg.style.display=n?'':'none';if(n){geg.dataset.stufe=n;const k=BOT_KADER[n];geg.textContent=e.art==='sieg'?'Gegen '+k.emoji+' '+k.name+' spielen':'Mit '+k.emoji+' '+k.name+' üben';if(typeof botMini==='function')botMini(geg);}
  if(gameId!=='koop'&&kampagneHat(gameId)&&G.level.length<=6)$('btn-ov-weiter').style.display='none';   // Tische, Bahnen, Felder folgen nicht aufeinander: Dafür gibt es „Anderer Tisch“
  $('btn-ov-peek').style.display=G.buehne==='brett'||gameId==='malen'?'':'none';   // nur wo es etwas anzusehen gibt
}
function endeHaupt(){                                  // genau ein Knopf ist laut: der erste sichtbare
  const t=$('ov-tun');if(!t||typeof t.querySelectorAll!=='function')return;let da=false;
  t.querySelectorAll(':scope>.btn').forEach(b=>{const ja=!da&&b.style.display!=='none'&&b.id!=='btn-ov-leave';b.classList.toggle('haupt',ja);b.classList.remove('breit');if(ja)da=true;});
  const leise=[...t.querySelectorAll(':scope>.btn:not(.haupt)')].filter(b=>b.style.display!=='none'&&b.id!=='btn-ov-leave');if(leise.length%2)leise[leise.length-1].classList.add('breit');
}
function endeAuftritt(ov,e,sub,erg,neu){               // vor dem Einblenden aus showOverlay
  if(!ov||!ov.dataset||!ov.style||typeof ov.style.setProperty!=='function'||!$('ov-tun'))return;
  ov.dataset.art=e.art==='andere'&&!e.gewinner.length?'ende':e.art;ov.style.setProperty('--tgr',endeFarbe(gameId));
  const s=$('ov-sterne');if(s.style.display!=='none'&&s.innerHTML&&!s.querySelector('i'))s.innerHTML=[...s.textContent].map(z=>'<i class="'+(z==='★'?'voll':'leer')+'">'+z+'</i>').join('');
  // Ohne Figur, oder wenn das Spiel nur abbrach: das Bild des Spiels statt Leere oder Medaille
  const f=$('ov-figur'),k=Bild.src('kachel_'+gameId);if(k&&(ov.dataset.art==='ende'||f.className.trim()==='ovfigur')){f.className='ovfigur still spielbild';f.style.backgroundImage='url('+k+')';}
  endeStand(erg,sub);endeKnoepfe(e);endeHaupt();
  if(!neu)return;
  ov.dataset.frisch='1';setTimeout(()=>{delete ov.dataset.frisch;},420);   // ein Finger, der noch im Spiel tippt, trifft keinen Knopf
  if(typeof Regung==='undefined'||typeof document.querySelectorAll!=='function')return;
  Regung.reihe([...document.querySelectorAll('#ov-buehne>*')].filter(x=>x.style.display!=='none'),'einflug',80,{dauer:420});
  Regung.reihe([...document.querySelectorAll('#ov-tun>*')].filter(x=>x.style.display!=='none'),'einflug',60,{dauer:360});
  s.querySelectorAll('i').forEach((x,i)=>Regung.los(x,'plopp',{nach:480+i*190}));
  document.querySelectorAll('#ov-stand [data-z]').forEach(x=>{const z=+x.dataset.z;if(z>0)Regung.zahl(x,0,z,{dauer:700});});
}

// ── Moduswahl: Bild eines Modus. Wo es ein Feld gibt, zeigt es genau dieses Feld aus den Daten des Levels, sonst ein Symbol ──
const WAHL_SYM={koop:['kw-schild','kw-klinge','krone','kristall','duell','laden'],schaetz:['uhr','hand'],bombe:['notfall','waage'],wort:['lupe','karte'],leucht:['funkeln','verbindung'],imp:['lupe','geist']};
const WAHL_FELD={
  tron(x,L,i){const W=320;x.fillStyle='#0a1330';x.fillRect(0,0,W,W);x.strokeStyle='rgba(110,180,255,.16)';for(let q=40;q<W;q+=40){x.beginPath();x.moveTo(q,0);x.lineTo(q,W);x.moveTo(0,q);x.lineTo(W,q);x.stroke();}
    x.lineCap=x.lineJoin='round';const z=(f,P)=>{x.strokeStyle=f;x.lineWidth=9;x.beginPath();P.forEach((p,k)=>k?x.lineTo(...p):x.moveTo(...p));x.stroke();x.fillStyle='#fff';x.beginPath();x.arc(...P[P.length-1],8,0,7);x.fill();};
    const r=i===2?46:0;if(r)for(const [a,b] of [[23,.35],[46,1]]){x.strokeStyle='rgba(82,219,238,'+b+')';x.lineWidth=7;x.strokeRect(a,a,W-2*a,W-2*a);}
    z('#5aa7ff',[[36+r,100],[150,100],[150,190],[210,190]]);z('#ff8a5f',[[284-r,238],[96,238],[96,150]]);
    x.strokeStyle='rgba(82,219,238,'+(r?.25:1)+')';x.lineWidth=12;x.strokeRect(0,0,W,W);
    if(i===1){x.strokeStyle='#ffd166';x.lineWidth=16;x.lineCap='butt';for(const [a,b,c,d] of [[120,0,200,0],[120,W,200,W],[0,120,0,200],[W,120,W,200]]){x.beginPath();x.moveTo(a,b);x.lineTo(c,d);x.stroke();}}},
  hockey(x,L){const W=480,H=300;x.fillStyle='#10304a';x.fillRect(0,0,W,H);x.strokeStyle='rgba(223,243,255,.55)';x.lineWidth=5;x.beginPath();x.moveTo(W/2,0);x.lineTo(W/2,H);x.stroke();x.beginPath();x.arc(W/2,H/2,48,0,7);x.stroke();x.strokeStyle='#dff3ff';x.lineWidth=10;x.strokeRect(0,0,W,H);
    const t=L.wander?25:42,m=L.wander?L.wander.a:0;for(const [g,f,s] of [[0,'#5aa7ff',-1],[W,'#ff8a5f',1]]){const y=H/2+s*m;x.strokeStyle=f;x.lineWidth=18;x.beginPath();x.moveTo(g,y-t);x.lineTo(g,y+t);x.stroke();
      if(m){x.fillStyle=f;const q=g?g-26:26;for(const e of [-1,1]){x.beginPath();x.moveTo(q-11,H/2+e*70);x.lineTo(q+11,H/2+e*70);x.lineTo(q,H/2+e*90);x.fill();}}}
    (L.pilze||[]).forEach(([a,b,r])=>{x.fillStyle='#ff6f91';x.beginPath();x.arc(a,b,r*1.7,0,7);x.fill();x.fillStyle='#fff';for(const [c,d] of [[-9,-7],[9,-3],[-1,10]]){x.beginPath();x.arc(a+c,b+d,5,0,7);x.fill();}});
    if(L.kreuz){const k=L.kreuz;x.save();x.translate(k.x,k.y);x.rotate(.5);x.fillStyle='#ffd166';x.fillRect(-k.r*1.35,-9,k.r*2.7,18);x.fillRect(-9,-k.r*1.35,18,k.r*2.7);x.restore();}
    for(const [a,b,r,f] of [[80,H/2+34,27,'#5aa7ff'],[400,H/2-34,27,'#ff8a5f'],[165,95,14,'#fff']]){x.fillStyle=f;x.beginPath();x.arc(a,b,r,0,7);x.fill();}},
  schlange(x,L){const Z=15,W=SN_C*Z,H=SN_R*Z;x.fillStyle='#17342f';x.fillRect(0,0,W,H);x.fillStyle='rgba(150,220,190,.05)';for(let r=0;r<SN_R;r+=2)for(let q=(r/2%2)*2;q<SN_C;q+=4)x.fillRect(q*Z,r*Z,2*Z,2*Z);
    x.fillStyle='#8fa8cc';(L.w||[]).forEach(w=>x.fillRect(w[0]*Z-3,w[1]*Z-3,w[2]*Z+6,w[3]*Z+6));
    (L.t||[]).forEach(w=>{x.fillStyle='#ffd166';x.fillRect(w[0]*Z,w[1]*Z,w[2]*Z,w[3]*Z);});
    (L.p||[]).forEach((p,n)=>p.forEach(([a,b])=>{x.strokeStyle=n?'#ff8a5f':'#5aa7ff';x.fillStyle='#060a14';x.lineWidth=7;x.beginPath();x.arc((a+.5)*Z,(b+.5)*Z,17,0,7);x.fill();x.stroke();}));
    x.lineCap=x.lineJoin='round';for(const [f,P] of [['#5aa7ff',[[90,300],[90,250],[165,250]]],['#ff8a5f',[[400,60],[400,95],[330,95]]]]){x.strokeStyle=f;x.lineWidth=20;x.beginPath();P.forEach((p,k)=>k?x.lineTo(...p):x.moveTo(...p));x.stroke();const k=P[2];x.fillStyle='#fff';x.beginPath();x.arc(k[0],k[1],6,0,7);x.fill();}
    x.fillStyle='#ff6b6b';for(const [a,b] of [[205,72],[300,290]]){x.beginPath();x.arc(a,b,11,0,7);x.fill();}},
  pong(x,L){const W=460,H=300;x.fillStyle='#101a33';x.fillRect(0,0,W,H);x.strokeStyle='rgba(234,240,251,.4)';x.lineWidth=5;x.setLineDash([16,14]);x.beginPath();x.moveTo(W/2,0);x.lineTo(W/2,H);x.stroke();x.setLineDash([]);
    x.fillStyle='#8fa8cc';(L.b||[]).forEach(b=>x.fillRect(...b));if(L.t)for(const g of [0,W-14]){x.fillRect(g,0,14,(H-L.t)/2);x.fillRect(g,(H+L.t)/2,14,(H-L.t)/2);}
    for(const [a,b,f] of [[30,95,'#5aa7ff'],[W-44,135,'#ff8a5f']]){x.fillStyle=f;x.fillRect(a,b,14,72);}
    if(L.rek){x.fillStyle='#ff6f91';for(let k=-1;k<2;k++){const a=W/2+k*54,b=42;x.beginPath();x.moveTo(a,b+22);x.bezierCurveTo(a-34,b-4,a-14,b-26,a,b-8);x.bezierCurveTo(a+14,b-26,a+34,b-4,a,b+22);x.fill();}}
    x.fillStyle='#ffd166';x.beginPath();x.arc(150,190,13,0,7);x.fill();},
  panzer(x,L){const W=PZ_W,H=PZ_H;x.fillStyle='#2b3242';x.fillRect(0,0,W,H);x.fillStyle=L.stahl?'#7f93b5':'#9a7a52';(L.bl||PZ_BLOECKE).forEach(b=>x.fillRect(b[0],b[1],b[2],b[3]));
    x.fillStyle='#c98f52';(L.kisten||[]).forEach(k=>x.fillRect(k[0]+1,k[1]+1,PZ_KISTE-2,PZ_KISTE-2));
    (L.sc||[]).forEach(([a,b])=>{for(const [r,f] of [[13,'#fff'],[9,'#ff6b6b'],[4,'#fff']]){x.fillStyle=f;x.beginPath();x.arc(a,b,r,0,7);x.fill();}});
    const p=(a,b,w,f)=>{x.save();x.translate(a,b);x.rotate(w);x.fillStyle=f;x.fillRect(-19,-15,38,30);x.fillStyle='#0b101c';x.fillRect(0,-4,30,8);x.beginPath();x.arc(0,0,9,0,7);x.fill();x.restore();};
    const s=(L.starts||[[40,40,.6]])[0];p(s[0],s[1],s[2],'#5aa7ff');(L.gegner||(L.art==='arena'?[{start:[W-40,H-40,3.75]}]:[])).forEach(g=>p(...g.start,'#ff8a5f'));},
  vier(x,L,i){const W=420,H=300;x.save();x.translate(W/2,H/2);if(i)x.rotate(.2);x.translate(-W/2,-H/2);x.fillStyle='#3763c9';x.beginPath();x.roundRect(48,28,324,244,20);x.fill();
    const V={'4,1':1,'4,2':0,'4,3':1,'4,4':0,'3,2':1,'3,3':0,'4,5':1,'2,3':1};for(let r=0;r<5;r++)for(let c=0;c<7;c++){const v=V[r+','+c];x.fillStyle=v===1?'#ffd166':v===0?'#ff6f91':'#0d1a3c';x.beginPath();x.arc(78+c*44,56+r*47,17,0,7);x.fill();}
    x.restore();if(i){x.strokeStyle='#ffd166';x.lineWidth=8;x.beginPath();x.arc(W/2,H/2,178,-.35,.35);x.stroke();}}
};
const WAHL_MASS={tron:[320,320],hockey:[480,300],schlange:[480,360],pong:[460,300],panzer:[480,320],vier:[420,300]};
function wahlBild(g,L,i){                               // → Element oder null
  const f=WAHL_FELD[g],m=WAHL_MASS[g],h=document.createElement('span');h.className='lv-bild';h.setAttribute('aria-hidden','true');
  if(f){const c=document.createElement('canvas');c.width=m[0];c.height=m[1];const x=typeof c.getContext==='function'&&c.getContext('2d');if(!x)return null;try{f(x,L,i);}catch(e){return null;}h.appendChild(c);return h;}
  const s=(WAHL_SYM[g]||[])[i]||L.sym;if(!s||typeof Sym==='undefined'||!Sym.da(s))return null;h.innerHTML=Sym.html(s);return h;}
// Nach dem Aufbau der Liste (kampagneWahl): höchstens sechs Modi werden große Karten, längere Kampagnen eine Reise mit Kapiteln
function wahlAuftritt(g,box){
  const w=$('lvwahl'),G=GAMES[g],n=G.level.length,karten=[...box.querySelectorAll('.lv-btn')],reise=n>6;
  w.style.setProperty('--tgr',endeFarbe(g));box.className='lv-liste '+(reise?'reise':'modi')+(n===2?' zwei':n===4?' vier':'');box.style.setProperty('--n',n<=4?n:3);
  const t=$('lv-titel'),k=Bild.src('kachel_'+g);if(k)t.innerHTML='<img src="'+k+'" alt="">'+esc(G.title.replace(/^[^\p{L}]+/u,''));
  karten.forEach(b=>{const i=+b.dataset.i,h=wahlBild(g,G.level[i],i);if(h)b.prepend(h);if(!reise){const z=b.querySelector('.lv-nr');if(z&&!b.classList.contains('zu'))z.remove();}});
  // Wo geht es weiter? Das erste offene Level ohne Stern
  const dran=reise&&soloMode&&karten.find(b=>{const i=+b.dataset.i,L=G.level[i];return !b.classList.contains('zu')&&!L.ohneSterne&&!L.ab&&!kampagneSterne(g,i);});
  if(dran){dran.classList.add('dran');dran.insertAdjacentHTML('beforeend','<span class="lv-dran">Weiter hier</span>');}
  const m=$('toast');if(m)m.style.display='none';         // eine alte Meldung gehört nicht über die Karten
  w.scrollTop=0;box.scrollTop=0;if(dran)setTimeout(()=>{try{dran.scrollIntoView({block:'center'});}catch(e){}},0);
  if(typeof Regung!=='undefined')Regung.reihe(karten.slice(0,18),'einflug',reise?22:55,{dauer:380});
}

// ── Übergänge ──
const WEG_STUFE={login:0,home:0,guest:1,solo:1,geraet:1,weitergeben:1,room:2,menu:3,paarwahl:4,play:5};
let wegWar='login';
function wegMerken(id){                                // aus show(): vorwärts kommt das Bild von rechts, zurück von links
  const r=document.documentElement;if(!r||!r.dataset)return;const a=WEG_STUFE[wegWar]||0,b=WEG_STUFE[id]||0;
  r.dataset.weg=b<a?'zurueck':'vor';wegWar=id;}
// Zurück zur Liste: abblenden, wechseln, aufblenden. In den Hälften (geteilt.js) macht das die Seite darum
function sanft(tun){
  if((typeof HAELFTE!=='undefined'&&HAELFTE)||typeof SAFT_RUHIG==='undefined'||SAFT_RUHIG||!document.body||typeof document.body.animate!=='function'){tun();return;}
  if(document.querySelector('.abblende'))return;       // zweiter Tipp während des Abblendens
  const v=document.createElement('div');v.className='abblende';v.setAttribute('aria-hidden','true');document.body.appendChild(v);
  v.animate([{opacity:0},{opacity:1}],{duration:320,easing:'ease',fill:'both'});
  setTimeout(()=>{try{tun();}finally{v.animate([{opacity:1},{opacity:0}],{duration:620,delay:60,easing:'ease',fill:'both'});setTimeout(()=>v.remove(),700);}},330);
}
function vorhang(g){                                   // Spielstart: das Spielbild kommt groß entgegen und gibt das Feld frei
  if(typeof SAFT_RUHIG==='undefined'||SAFT_RUHIG||!document.body||typeof document.body.animate!=='function')return;
  const v=document.createElement('div'),k=Bild.src('kachel_'+g);v.className='vorhang';v.setAttribute('aria-hidden','true');v.style.setProperty('--tgr',endeFarbe(g));
  if(k){const i=document.createElement('img');i.src=k;i.alt='';v.appendChild(i);i.animate([{scale:.55,opacity:0},{scale:1,opacity:1,offset:.3},{scale:1,opacity:1,offset:.6},{scale:2.1,opacity:0}],{duration:1350,easing:'ease-in-out',fill:'both'});}
  document.body.appendChild(v);v.animate([{opacity:1},{opacity:1,offset:.5},{opacity:0}],{duration:1350,easing:'ease-in',fill:'both'});setTimeout(()=>v.remove(),1370);
}
