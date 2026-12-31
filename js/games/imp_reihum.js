/* ════════════ IMPOSTER REIHUM (3–8 an EINEM Gerät) ════════════════
   Zero 31.12.2026: „es gibt apps wo das handy dann herumgereicht wird bei der rollenzuteilung. Also klappt das auch“.
   Aufruf: impReihum({fertig(){…}}). Eigene Oberfläche über allem, ohne Raum, Netz und Spielregistrierung; fertig() kommt genau
   einmal, wenn die Gruppe aufhört. Wörter, Rollen, Karte, Figur und Wortvergleich kommen aus imp.js.
   Ablauf: start → (gib → karte) je Kind → reden → wahl → suchen → rat oder falsch (Nachwahl) oder gleich ende.
   Geheimhaltung: Das Wort steht nur im Dokument, solange ein Finger auf der Karte liegt. Karte, Text drumherum und Ton sind für alle
   Rollen gleich; die Karte hat eine feste Größe. Nach jedem Schrittwechsel ruhen die Knöpfe kurz, damit ein Doppeltipp des einen
   Kindes nicht schon für das nächste zählt.
   Anders als im Raum: keine Uhr beim Wählen und Raten, weil das Gerät erst wandern muss. */
function impReihum(o){
  if($('imp-reihum'))return;
  const MERK='arena_imp_reihum',MIN=3,MAX=8,RUHE=350,BLICK=300;   // Knopfruhe nach dem Wechsel · so lange muss die Karte offen gewesen sein (ms)
  const benutzt=impReihum.benutzt||(impReihum.benutzt=[]);        // bleibt, bis die Seite neu lädt
  let m={};try{m=JSON.parse(localStorage.getItem(MERK)||'{}')||{};}catch(e){}   // eigener Schlüssel statt loadCfg: Namen gehen nie ins LMS
  const roh=Array.from({length:MAX},(_,i)=>String((Array.isArray(m.namen)&&m.namen[i])||'').slice(0,14));
  let n=Math.max(MIN,Math.min(MAX,+m.n||MIN)),fw=!!m.fw;
  let N={},ord=[],R=null,wi=0,seed=0,dran=0,reihe=[],pos=0,wahl='',nach='',stich=false,top='';
  let seit=0,uhren=[],zu=false,wach=null;
  const altFach=Klang.fach,ab=new AbortController(),hoer=(z,t,f,x)=>z.addEventListener(t,f,Object.assign({signal:ab.signal},x));

  const w=document.createElement('div');w.id='imp-reihum';w.setAttribute('role','dialog');w.setAttribute('aria-modal','true');w.setAttribute('aria-label','Imposter an einem Gerät');
  w.innerHTML='<canvas class="ir-raum" aria-hidden="true"></canvas><button type="button" class="ir-aus" data-tu="aus"></button><div class="ir-inhalt"></div>';
  const aus=w.querySelector('.ir-aus'),inhalt=w.querySelector('.ir-inhalt');
  (document.fullscreenElement||document.body).appendChild(w);
  const dahinter=[...document.querySelectorAll('.screen')].filter(s=>!s.inert);dahinter.forEach(s=>{s.inert=true;});
  Klang.fachSetzen('imp');gImp.raum(w.querySelector('.ir-raum'));

  // ── Handwerk ──
  const ton=(t,x)=>Klang.fein(t,x),fig=j=>impFigur(COLORS[+j]);
  const knopf=(tu,text,art,x)=>'<button type="button" class="btn '+art+'" data-tu="'+tu+'"'+(x||'')+'>'+text+'</button>';
  const zeile=(liste,hell,war)=>'<div class="ir-reihe">'+liste.map((j,i)=>'<span class="ir-kind'+(j===hell?' dran':war&&i<war?' war':'')+'">'+fig(j)+'<b>'+esc(N[j])+'</b></span>').join('')+'</div>';
  const spaeter=(ms,f)=>uhren.push(setTimeout(f,ms));
  function zeige(phase,html){
    uhren.forEach(clearTimeout);uhren=[];w.dataset.phase=phase;inhalt.innerHTML=html;w.scrollTop=0;seit=performance.now();
    aus.textContent=phase==='start'?'Zurück':'Beenden';aus.classList.remove('frage');aus.hidden=phase==='ende';
    const h=inhalt.querySelector('h2');if(h){h.tabIndex=-1;h.focus({preventScroll:true});}
  }
  function merken(){try{localStorage.setItem(MERK,JSON.stringify({namen:roh,n,fw}));}catch(e){}}
  function namenSetzen(){                              // leer → „Spieler 3“, doppelte Namen bekommen eine Nummer
    const l=[];ord=[];N={};
    for(let i=0;i<n;i++){
      const b=roh[i].replace(/\s+/g,' ').trim()||'Spieler '+(i+1);let x=b,k=2;
      while(l.some(y=>y.toLowerCase()===x.toLowerCase()))x=[...b].slice(0,12).join('')+' '+k++;
      l.push(x);ord.push(String(i));N[i]=x;
    }
  }
  // Das Gerät liegt beim Reden lange unberührt: Bildschirm anlassen, wo der Browser das kann (fragt nichts, darf fehlen)
  async function wachBleiben(){try{if(!zu&&!document.hidden&&navigator.wakeLock){const l=await navigator.wakeLock.request('screen');if(zu)l.release();else wach=l;}}catch(e){}}

  // ── 1 · Wer spielt mit? ──
  function start(){
    const an=fw&&n>=IMP_FW_MIN;
    zeige('start','<h2>Imposter</h2><p>Ein Gerät für alle. Ihr gebt es herum.</p>'
      +'<div class="ir-zahl" role="group" aria-label="Wie viele spielen mit?">'+Array.from({length:MAX-MIN+1},(_,i)=>i+MIN).map(k=>'<button type="button" data-tu="zahl" data-k="'+k+'" aria-pressed="'+(k===n)+'">'+k+'</button>').join('')+'</div>'
      +'<div class="ir-felder">'+roh.slice(0,n).map((v,i)=>'<label>'+fig(i)+'<input type="text" data-i="'+i+'" maxlength="14" autocomplete="off" autocapitalize="words" autocorrect="off" spellcheck="false" enterkeyhint="'+(i<n-1?'next':'done')+'" aria-label="Name '+(i+1)+'" placeholder="Spieler '+(i+1)+'" value="'+esc(v)+'"></label>').join('')+'</div>'
      +'<div class="ir-arten" role="group" aria-label="Spielart">'+IMP_LEVEL.map((l,i)=>'<button type="button" data-tu="art" data-k="'+i+'" aria-pressed="'+(!!i===an)+'"'+(i&&n<IMP_FW_MIN?' disabled':'')+'><b>'+l.name+'</b><span>'+(l.text||'Alle außer dem Imposter haben dasselbe Wort.')+'</span></button>').join('')+'</div>'
      +knopf('los','Los geht\'s!','btn-a'));
  }
  function runde(){
    seed=1+Math.floor(Math.random()*1e9);wi=impZiehen(benutzt);R=impRollen(seed,ord,fw&&n>=IMP_FW_MIN);
    const a=impAnfang(seed,n);reihe=ord.slice(a).concat(ord.slice(0,a));dran=0;pos=0;wahl='';nach='';stich=false;top='';gib();
  }

  // ── 2 · Herumreichen ──
  function gib(){
    const j=ord[dran];
    zeige('gib','<p>'+(dran+1)+' von '+n+'</p><div class="ir-gross">'+fig(j)+'</div><h2>Gib das Gerät an <em>'+esc(N[j])+'</em></h2><p>Alle anderen schauen weg.</p>'+knopf('da','Ich bin '+esc(N[j]),'btn-a'));
    Regung.los(inhalt.querySelector('.ir-gross'),'einflug');
  }
  function karte(){
    const j=ord[dran],RUECK='<div class="impklein">Deine geheime Karte</div><div class="impword">?</div>';
    zeige('karte','<h2><em>'+esc(N[j])+'</em></h2>'
      +'<div class="ir-karte zu" role="button" tabindex="0" aria-label="Geheime Karte. Zum Ansehen gedrückt halten."><div class="ir-text">'+RUECK+'</div><div class="ir-finger"><i></i><span>Finger hier halten</span></div></div>'
      +'<p class="ir-msg">Schaut jemand mit? Dreh dich weg.</p>'+knopf('weiter',dran<n-1?'Fertig, weitergeben':'Fertig','btn-c',' disabled'));
    const k=inhalt.querySelector('.ir-karte'),t=k.querySelector('.ir-text'),b=inhalt.querySelector('[data-tu=weiter]'),msg=inhalt.querySelector('.ir-msg');
    let finger=null,wartet=null,auf=0,gesehen=false;
    const zeig=id=>{
      if(finger!==null||!k.isConnected)return;finger=id;auf=performance.now();b.disabled=true;
      t.innerHTML=impKarte(j===R.imp,j===R.imp?'':j===R.fal?IMP_FALSCH[IMP_WORDS[wi]]:IMP_WORDS[wi],!!R.fal);k.classList.remove('zu');
      ton('karte',{sonst:()=>Klang.karte()});
    };
    const deck=()=>{                                   // sofort und ohne Übergang: Rückseite, Wort aus dem Dokument
      wartet=null;if(finger===null)return;finger=null;t.innerHTML=RUECK;k.classList.add('zu');
      if(performance.now()-auf>=BLICK)gesehen=true;
      b.disabled=!gesehen;msg.textContent=gesehen?'Gemerkt? Du kannst noch einmal schauen.':'Halte den Finger länger auf die Karte.';
    };
    const los=e=>{if(e.pointerId===finger||e.pointerId===wartet)deck();};
    hoer(k,'pointerdown',e=>{if(e.button)return;e.preventDefault();const id=e.pointerId,rest=RUHE-(performance.now()-seit);
      if(rest<=0)zeig(id);else if(wartet===null){wartet=id;spaeter(rest,()=>{if(wartet===id){wartet=null;zeig(id);}});}});   // Doppeltipp auf „Ich bin …“ deckt nichts auf, wer liegen bleibt, sieht die Karte gleich
    hoer(k,'pointermove',e=>{const r=k.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)los(e);});   // ein Finger bleibt der Karte zugeordnet, auch wenn er abrutscht
    ['pointerup','pointercancel','pointerleave'].forEach(a=>hoer(k,a,los));
    hoer(k,'touchstart',e=>{if(e.cancelable)e.preventDefault();},{passive:false});   // iOS: keine Lupe, keine Textauswahl beim Halten
    hoer(k,'keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();if(!e.repeat)zeig('taste');}});
    hoer(k,'keyup',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();if(finger==='taste')deck();}});
    hoer(k,'blur',()=>{if(finger==='taste')deck();});
    karte.deck=deck;karte.los=los;
  }

  // ── 3 · Reden ──
  function reden(){
    const j=reihe[pos%n],um=pos>=2*n,falsch=!!R.fal;
    zeige('reden','<h2><em>'+esc(N[j])+'</em> '+(pos?'ist dran':'fängt an')+'</h2>'
      +'<p>'+(um?'Zwei Runden sind um. Stimmt ab, wenn ihr so weit seid.':(pos?'':'Legt das Gerät in die Mitte. Redet reihum. ')+(falsch?'Sag etwas, das zu deinem Wort passt. Verrate es nicht.':'Sag ein Wort, das passt. Verrate das Geheimwort nicht.'))+'</p>'
      +zeile(reihe,j,pos%n)+'<div class="ir-knoepfe">'+knopf('gesagt','Gesagt ✓',um?'btn-ghost':'btn-a')+knopf('abstimmen','Abstimmen',um?'btn-c':'btn-ghost')+'</div>');
    Regung.los(inhalt.querySelector('.dran .impfig'),'huepf');
  }

  // ── 4 · Abstimmen: alle zeigen, die Gruppe tippt das Ergebnis ein ──
  function waehlen(){
    wahl='';const kann=ord.filter(j=>j!==nach);
    zeige('wahl','<h2>'+(stich?'Stichwahl: Wer ist es?':nach?'Und wer ist der Imposter?':'Wer ist der Imposter?')+'</h2>'
      +'<p>'+(stich?'Zeigt noch einmal. Es zählt nur, wer eben vorn lag.':'Zählt bis drei. Zeigt dann alle auf jemanden.')+' Tippt den Namen mit den meisten Fingern an.</p>'
      +'<div class="ir-namen">'+kann.map(j=>'<button type="button" data-tu="name" data-j="'+j+'" aria-pressed="false">'+fig(j)+'<span>'+esc(N[j])+'</span></button>').join('')+'</div>'
      +'<div class="ir-knoepfe">'+knopf('ja','Name antippen','btn-c',' disabled')+knopf('gleich','Gleich viele Finger','btn-ghost')+(nach||stich?'':knopf('zurueck','Weiter reden','btn-ghost'))+'</div>');
    ton('abstimmung',{sonst:()=>Klang.countdown(true)});Regung.reihe(inhalt.querySelectorAll('.ir-namen button'),'einflug',45);
  }
  // Spannung: Das Licht springt über die Figuren. Das Ergebnis steht erst danach im Dokument.
  function suchen(frage,dann){
    if(SAFT_RUHIG){dann();return;}
    zeige('suchen','<h2>'+frage+'</h2>'+zeile(ord,''));ton('trommel',{streu:0,sonst:()=>Klang.countdown(false)});
    const k=[...inhalt.querySelectorAll('.ir-kind')];let i=Math.floor(Math.random()*k.length);
    [0,190,370,540,720,930].forEach(t=>spaeter(t,()=>{k.forEach(x=>x.classList.remove('licht'));k[i++%k.length].classList.add('licht');}));
    spaeter(1230,()=>{dann();ton('enthuellt',{streu:0,sonst:()=>Klang.treffer()});const d=inhalt.querySelector('.dran .impfig');Regung.los(d,'plopp',{dauer:420});if(d)Regung.funken(d,{n:12,farben:['#ffd166','#fff3c4']});});
  }

  // ── 5 · Auflösung ──
  function falsch(){
    zeige('falsch','<h2><em>'+esc(N[nach])+'</em> hatte das falsche Wort!</h2>'+zeile(ord,nach)+'<p>Der Imposter ist noch da. Wählt noch einmal.</p>'+knopf('nachwahl','Noch einmal wählen','btn-a'));
  }
  function rat(){
    zeige('rat','<h2><em>'+esc(N[R.imp])+'</em> ist der Imposter!</h2><p>Gib '+esc(N[R.imp])+' das Gerät. Welches Wort war es?</p>'
      +'<div class="ir-rat"><input type="text" maxlength="30" autocomplete="off" autocapitalize="words" autocorrect="off" spellcheck="false" enterkeyhint="done" aria-label="Das Wort" placeholder="Das Wort …">'+knopf('raten','Raten','btn-a')+'</div>'
      +knopf('passe','Ich weiß es nicht','btn-ghost')+zeile(ord,R.imp));
  }
  function ende(grund,geraten){
    const wort=IMP_WORDS[wi],imp=esc(N[R.imp]);
    zeige('ende','<h2></h2>'+zeile(ord,R.imp)
      +'<p>'+(grund==='unentdeckt'?(top?esc(N[top])+' war es nicht. ':'Die Stimmen waren wieder gleich verteilt. '):'')+'<em>'+imp+'</em> war der Imposter.</p>'
      +(grund==='unentdeckt'?'':'<div class="ir-urteil'+(grund==='erraten'?' gut':'')+'"><span>Geraten:</span><b>'+esc(geraten||'…')+'</b><i>'+(grund==='erraten'?'Stimmt!':'Falsch')+'</i></div>')
      +'<p class="ir-wort">Das Wort war <b>'+wort+'</b>.'+(R.fal?'<br>'+esc(N[R.fal])+' hatte <b>'+IMP_FALSCH[wort]+'</b>.':'')+'</p>'
      +'<div class="ir-knoepfe">'+knopf('runde','Noch eine Runde','btn-a')+knopf('schluss','Beenden','btn-ghost')+'</div>');
    Sym.text(inhalt.querySelector('h2'),grund==='falsch'?'🏆 Die Gruppe gewinnt!':'✨ Der Imposter gewinnt!');
    if(grund!=='unentdeckt')ton('stempel',{sonst:()=>Klang.treffer()});
    Klang.sieg();Regung.konfetti();
  }
  function raten(){
    const i=inhalt.querySelector('.ir-rat input'),v=i.value.trim();
    if(!v){Regung.los(i,'nein');i.focus();return;}
    ende(impPasst(v,IMP_WORDS[wi])?'erraten':'falsch',v);
  }
  function schluss(){
    if(zu)return;zu=true;uhren.forEach(clearTimeout);ab.abort();try{if(wach)wach.release();}catch(e){}
    w.remove();dahinter.forEach(s=>{s.inert=false;});Regung.leeren();Klang.fachSetzen(altFach);
    if(o&&typeof o.fertig==='function')o.fertig();
  }

  const tu={
    zahl(b){n=+b.dataset.k;merken();start();inhalt.querySelector('[data-tu=zahl][aria-pressed=true]').focus({preventScroll:true});},
    art(b){fw=b.dataset.k==='1';merken();inhalt.querySelectorAll('[data-tu=art]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));Klang.tipp();},
    los(){merken();namenSetzen();runde();},
    da(){karte();},
    weiter(){karte.deck();ton('stecken',{sonst:()=>Klang.tipp()});dran++;if(dran<n)gib();else reden();},
    gesagt(){pos++;ton('stimme',{vol:0.7,sonst:()=>Klang.tipp()});reden();},
    abstimmen(){waehlen();},
    zurueck(){reden();},
    name(b){wahl=b.dataset.j;inhalt.querySelectorAll('[data-tu=name]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
      const j=inhalt.querySelector('[data-tu=ja]');j.disabled=false;j.textContent='Ja, '+N[wahl];ton('stimme',{sonst:()=>Klang.tipp()});Regung.los(b,'druck',{dauer:200});},
    ja(){if(!wahl)return;top=wahl;suchen('Ist es <em>'+esc(N[top])+'</em>?',()=>{
      if(top===R.imp)rat();else if(top===R.fal&&!nach){nach=top;stich=false;falsch();}else ende('unentdeckt');});},
    gleich(){if(!stich){stich=true;waehlen();}else{top='';suchen('Wieder gleich! Wer war es?',()=>ende('unentdeckt'));}},
    nachwahl(){waehlen();},
    raten,
    passe(){ende('falsch','');},
    runde(){Regung.leeren();runde();},
    schluss,
    aus(b){if(w.dataset.phase==='start'||b.classList.contains('frage')){schluss();return;}   // mitten im Spiel erst nachfragen
      b.classList.add('frage');b.textContent='Wirklich beenden?';setTimeout(()=>{if(b.classList.contains('frage')){b.classList.remove('frage');b.textContent='Beenden';}},3500);}
  };
  hoer(w,'click',e=>{const b=e.target.closest('button[data-tu]');if(!b||b.disabled||performance.now()-seit<(w.dataset.phase==='start'?0:RUHE))return;tu[b.dataset.tu](b);});
  hoer(w,'input',e=>{const i=e.target.dataset.i;if(i!==undefined){roh[i]=e.target.value.slice(0,14);merken();}});
  hoer(w,'keydown',e=>{if(e.key!=='Enter'||e.target.tagName!=='INPUT')return;e.preventDefault();
    if(w.dataset.phase==='rat'){raten();return;}
    const f=[...inhalt.querySelectorAll('.ir-felder input')],x=f[f.indexOf(e.target)+1];if(x)x.focus();else e.target.blur();});
  hoer(w,'contextmenu',e=>{if(e.target.tagName!=='INPUT')e.preventDefault();});
  // Die Karte schließt auch, wenn der Finger anderswo hochgeht, die App wechselt oder der Bildschirm ausgeht
  ['pointerup','pointercancel'].forEach(a=>hoer(window,a,e=>{if(karte.los)karte.los(e);}));
  ['blur','pagehide'].forEach(a=>hoer(window,a,()=>{if(karte.deck)karte.deck();}));
  hoer(document,'visibilitychange',()=>{if(document.hidden){if(karte.deck)karte.deck();}else wachBleiben();});
  wachBleiben();start();
}
