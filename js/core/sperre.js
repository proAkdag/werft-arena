// ═══ ZEITCODE-SPERRE DER PWA (Z57 · Zero 16.12.: „jeden tag benötigt man 8stelligen code um es zu nutzen“) ═══
// Nur die PWA sperrt: baue_pwa.py setzt ARENA_SPERRE auf true, ARENA_GEHEIM auf das Geheimnis aus
// _arbeit/pwa/_geheim.txt und ARENA_SIEGEL auf das Lehrer-Siegel aus _Rohwerk/_engine/lehrerschluessel.js.
// SCORM und Einzeldatei backen den Quelltext, dort bleibt die Sperre aus.
// Das Geheimnis steht im ausgelieferten JS lesbar. Das ist gewollt (Zero: wer es im Code findet, wird gelobt).
// Code = HMAC-SHA256(geheim, Blocknummer als Dezimaltext), gekürzt wie HOTP (RFC 4226) auf 8 Ziffern.
// Block = 15 Minuten der Gerätezeit seit der Epoche (Date.now, ohne Zeitzone: Lehrer- und Kindgerät zählen gleich,
// auch über die Sommerzeit). Angenommen werden die Codes der letzten 4 Blöcke (GILT); frei bleibt das Gerät bis
// Blockstart des passenden Codes + 1 h (v16.79, Zero 17.12.: 60 Minuten; vorher 2 h).
// Lehrkraft-Zugang wie in den Lernwerken (lehrerschluessel.js): sechs Tipper auf den Titel, dann das Lehrer-Passwort.
const ARENA_SPERRE=true;
const ARENA_GEHEIM='a402afb5b2c6631ddde00bf9c49590d0f235d8f2762c8640b4df1aaa7bf2d361';
const ARENA_SIEGEL='56c0efee24565af8467d53476be7d89c81f8402f017de5d5b42bec864dbe11f2';
const Sperre=(()=>{
  const BLOCK=15*60*1000,GILT=4,MERK='arena_sperre_bis',TIPPER=6,FENSTER=4000;
  const block=t=>Math.floor((t===undefined?Date.now():t)/BLOCK);

  // ── SHA-256, synchron ──
  // Herkunft: _ClaudeSystem/_Rohwerk/_engine/lehrerschluessel.js (sha256, Stand 16.12.2026), aufgeteilt in
  // UTF-8-Kodierung (utf8) und Kern über Bytes (sha256), damit derselbe Kern auch den HMAC trägt.
  // Synchron statt crypto.subtle: die Prüfung bleibt im Klick-Pfad ohne await, und crypto.subtle fehlt
  // außerhalb des sicheren Kontexts (http an einer LAN-Adresse, alte WebViews).
  const K=[0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
           0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
           0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
           0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
           0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
           0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
           0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
           0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
  function utf8(text){                               // Surrogatpaare richtig, einzelne Surrogate → U+FFFD (wie TextEncoder)
    const b=[];let i,c,lo;
    for(i=0;i<text.length;i++){
      c=text.charCodeAt(i);
      if(c>=0xD800&&c<=0xDBFF){
        lo=(i+1<text.length)?text.charCodeAt(i+1):0;
        if(lo>=0xDC00&&lo<=0xDFFF){c=0x10000+((c-0xD800)<<10)+(lo-0xDC00);i++;}
        else c=0xFFFD;
      }else if(c>=0xDC00&&c<=0xDFFF)c=0xFFFD;
      if(c<128)b.push(c);
      else if(c<2048)b.push(192|(c>>6),128|(c&63));
      else if(c<65536)b.push(224|(c>>12),128|((c>>6)&63),128|(c&63));
      else b.push(240|(c>>18),128|((c>>12)&63),128|((c>>6)&63),128|(c&63));
    }
    return b;
  }
  function sha256(bytes){                            // Bytes (Array) → 32 Bytes (Array)
    const rrot=(x,n)=>(x>>>n)|(x<<(32-n));
    const H=[0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
    const b=Array.from(bytes),bitLen=b.length*8;let i;
    b.push(0x80);
    while(b.length%64!==56)b.push(0);
    for(i=7;i>=0;i--)b.push((bitLen/Math.pow(2,i*8))&255);
    const w=new Array(64);
    for(let off=0;off<b.length;off+=64){
      for(i=0;i<16;i++)w[i]=(b[off+i*4]<<24)|(b[off+i*4+1]<<16)|(b[off+i*4+2]<<8)|b[off+i*4+3];
      for(i=16;i<64;i++){
        const s0=rrot(w[i-15],7)^rrot(w[i-15],18)^(w[i-15]>>>3);
        const s1=rrot(w[i-2],17)^rrot(w[i-2],19)^(w[i-2]>>>10);
        w[i]=(w[i-16]+s0+w[i-7]+s1)|0;
      }
      let a=H[0],bb=H[1],cc=H[2],d=H[3],e=H[4],f=H[5],g=H[6],h=H[7];
      for(i=0;i<64;i++){
        const S1=rrot(e,6)^rrot(e,11)^rrot(e,25),ch=(e&f)^(~e&g),t1=(h+S1+ch+K[i]+w[i])|0;
        const S0=rrot(a,2)^rrot(a,13)^rrot(a,22),maj=(a&bb)^(a&cc)^(bb&cc),t2=(S0+maj)|0;
        h=g;g=f;f=e;e=(d+t1)|0;d=cc;cc=bb;bb=a;a=(t1+t2)|0;
      }
      H[0]=(H[0]+a)|0;H[1]=(H[1]+bb)|0;H[2]=(H[2]+cc)|0;H[3]=(H[3]+d)|0;
      H[4]=(H[4]+e)|0;H[5]=(H[5]+f)|0;H[6]=(H[6]+g)|0;H[7]=(H[7]+h)|0;
    }
    const out=[];H.forEach(x=>out.push(x>>>24,(x>>>16)&255,(x>>>8)&255,x&255));
    return out;
  }
  const hex=bytes=>bytes.map(x=>('0'+x.toString(16)).slice(-2)).join('');
  const sha256Text=text=>hex(sha256(utf8(String(text))));   // wie MWLehrer.sha256 im Rohwerk
  function hmac(key,msg){                           // HMAC-SHA256 (RFC 2104) über den Kern oben
    if(key.length>64)key=sha256(key);
    const k=key.concat(new Array(64-key.length).fill(0));
    return sha256(k.map(x=>x^0x5c).concat(sha256(k.map(x=>x^0x36).concat(msg))));
  }
  const hexBytes=h=>(h.match(/../g)||[]).map(x=>parseInt(x,16));
  function code(b){
    const h=hmac(hexBytes(ARENA_GEHEIM),utf8(String(b))),o=h[31]&15;
    const z=((h[o]&127)*16777216)+(h[o+1]<<16)+(h[o+2]<<8)+h[o+3];
    return String(z%100000000).padStart(8,'0');
  }
  const schoen=c=>c.slice(0,4)+' '+c.slice(4);

  // ── Zustand ──
  function bis(){try{return +localStorage.getItem(MERK)||0;}catch(e){return 0;}}
  // v16.79 (Zero 17.12.): ohne Code frei am Wochenende und an Schultagen (Montag bis Freitag) von 15 bis 21 Uhr, nach der Uhr des Geräts
  // v16.98 (Zero 21.12.: „soll auch bis zum 7. Januar offen sein, also kein code verlangen“): in dieser Spanne immer frei, der 7. zählt mit.
  const OFFEN_VON=new Date(2026,11,21).getTime(),OFFEN_BIS=new Date(2027,0,8).getTime();
  function freiZeit(t){const d=new Date(t===undefined?Date.now():t),w=d.getDay(),h=d.getHours();if(d.getTime()>=OFFEN_VON&&d.getTime()<OFFEN_BIS)return true;return w===0||w===6||(h>=15&&h<21);}
  function frei(){const t=Date.now(),x=bis();return freiZeit(t)||(x>t&&x-t<=GILT*BLOCK);}   // zurückgestellte Uhr hebt die Grenze nicht an
  // Gedeckelt auf jetzt + 1 h: ein Code aus dem nächsten Block (Uhr des Geräts geht nach) gäbe sonst eine Grenze
  // über 1 h hinaus, und frei() verwürfe sie als zurückgestellte Uhr.
  function freiBis(b){try{localStorage.setItem(MERK,String(Math.min((b+GILT)*BLOCK,Date.now()+GILT*BLOCK)));}catch(e){}}
  // → true, wenn ein Code der letzten 4 Blöcke (GILT) passt oder einer aus dem nächsten Block (A12, Antigravity Runde 11:
  // geht die Uhr des Kind-iPads gegenüber dem Lehrer-iPad nach, wäre der frische Code sonst bis zu 15 min ungültig).
  function pruefe(eingabe){
    const d=String(eingabe||'').replace(/\D/g,'');if(d.length!==8)return false;
    const jetzt=block();
    for(let k=-1;k<GILT;k++)if(code(jetzt-k)===d){freiBis(jetzt-k);return true;}
    return false;
  }


  // ── Sperrbildschirm ──
  let el=null,traege=[],linkRest='',wartet=false,fehler=0,wartenBis=0,wartUhr=null;
  const $s=id=>document.getElementById(id);
  // Ein laufendes Spiel (dazu Aufstellung und Raumturnier zwischen den Runden) wird nicht unterbrochen.
  // Jeder andere Bildschirm gilt als Menü, auch die Spielwahl s-menu, zu der ein Spiel zurückkehrt.
  const SPIEL=['s-play','s-auf','s-rt'];
  function imMenue(){const a=document.querySelector('.screen.active');return !a||SPIEL.indexOf(a.id)<0;}
  function bauen(){
    el=document.createElement('div');el.id='sperre';
    el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-labelledby','sperre-titel');
    el.innerHTML='<div class="sperre-karte">'
      +'<h1 id="sperre-titel">Werft-Arena</h1>'
      +'<form id="sperre-wort-form" autocomplete="off" hidden>'
      +'<input id="sperre-wort" type="password" autocomplete="off" aria-label="Passwort" enterkeyhint="go"></form>'
      +'<form id="sperre-form" autocomplete="off">'
      +'<label for="sperre-code">Gib den Code von deiner Lehrkraft ein.</label>'
      +'<input id="sperre-code" type="text" inputmode="numeric" pattern="[0-9 ]*" maxlength="9" placeholder="0000 0000" autocomplete="off" spellcheck="false" enterkeyhint="go">'
      +'<button class="btn btn-a" id="sperre-ok" type="submit">Öffnen</button>'
      +'<p id="sperre-meldung" aria-live="polite"></p>'
      +'</form>'
      +'<div id="sperre-lehrer" hidden><p>Code für die nächste Stunde: <b id="sperre-lehrer-code"></b></p>'
      +'<button class="btn btn-a" id="sperre-weiter" type="button">Weiter</button></div>'
      +'<label class="sperre-laut"><span aria-hidden="true">🔊</span>'
      +'<input type="range" id="sperre-lautst" min="0" max="100" step="5" aria-label="Lautstärke"></label>'
      +'</div>';
    document.body.appendChild(el);
    const inp=$s('sperre-code');
    inp.addEventListener('input',()=>{
      const d=inp.value.replace(/\D/g,'').slice(0,8);
      inp.value=d.length>4?d.slice(0,4)+' '+d.slice(4):d;   // als 4 + 4 lesbar
      if(d.length===8)eingeben();
    });
    $s('sperre-form').addEventListener('submit',e=>{e.preventDefault();eingeben();});
    $s('sperre-weiter').addEventListener('click',entsperren);
    const laut=$s('sperre-lautst');
    if(typeof Klang!=='undefined'){                    // dieselben Wege wie der Regler in ⚙ (events.js)
      laut.value=Klang.lautst();
      laut.addEventListener('input',()=>Klang.setzen(undefined,+laut.value));
      laut.addEventListener('change',()=>{Klang.entsperren();if(+laut.value>0){Klang.setzen(true);Klang.richtig();}});
    }else laut.parentNode.hidden=true;
    geste();
  }
  let prueft=false;                                  // Enter direkt nach der 8. Ziffer prüft sonst doppelt
  function eingeben(){
    const inp=$s('sperre-code'),m=$s('sperre-meldung');
    if(prueft||performance.now()<wartenBis)return;
    const d=inp.value.replace(/\D/g,'');
    if(!d)return;                                     // leeres Feld (eben geprüft und geleert): Meldung bleibt
    if(d.length<8){m.textContent='Der Code hat 8 Ziffern.';return;}
    prueft=true;let passt=false;
    try{passt=pruefe(d);}finally{prueft=false;}
    if(passt){entsperren();return;}
    inp.value='';fehler++;
    if(fehler>=5){
      fehler=0;wartenBis=performance.now()+10000;inp.disabled=true;$s('sperre-ok').disabled=true;
      m.textContent='Der Code passt nicht. Warte 10 Sekunden.';
      clearTimeout(wartUhr);wartUhr=setTimeout(()=>{inp.disabled=false;$s('sperre-ok').disabled=false;m.textContent='';inp.focus();},10000);
    }else m.textContent='Der Code passt nicht.';
  }
  function sperren(){
    wartet=false;
    abmelden();
    if(el)return;
    infoZu();                                          // ein offener Nachseh-Dialog läge sonst unter der Sperre
    bauen();
    traege=[];
    for(const k of Array.from(document.body.children)){
      if(k===el||k.id==='btn-voll'||k.classList.contains('pwa-hinweis')||k.inert)continue;
      k.inert=true;traege.push(k);
    }
    document.body.classList.add('sperre-an');
    try{$s('sperre-code').focus({preventScroll:true});}catch(e){}
    clog('Sperre: gesperrt');
  }
  function entsperren(){
    if(!el)return;
    clearTimeout(wartUhr);wartUhr=null;wartenBis=0;     // v16.87: die Wartezeit nach fünf falschen Codes griff sonst ins entfernte Bild (Prüfer 16b)
    el.remove();el=null;
    traege.forEach(k=>k.inert=false);traege=[];
    document.body.classList.remove('sperre-an');
    clog('Sperre: frei',bis()>Date.now()?'bis '+new Date(bis()).toLocaleTimeString():'(freie Zeit)');
    const initWartet=warter.length>0;
    if(linkRest){                                      // beiseitegelegten Einladungs-Link jetzt annehmen
      const h=linkRest;linkRest='';
      try{history.replaceState(null,'',location.pathname+location.search+h);}catch(e){}
      // Wartet init.js noch (warteFrei), nimmt es den Link selbst an: nach dem Auto-Login über afterLogin,
      // sonst am Ende des Starts. Sonst hier.
      if(!initWartet&&typeof blickLinkStart==='function')blickLinkStart();
    }
    warter.splice(0).forEach(f=>f());
  }
  // A14 (Antigravity Runde 11): init.js hält den Start (Auto-Login, Lobby, Einladungs-Link) hinter der Sperre an.
  const warter=[];
  function warteFrei(){try{return el?new Promise(f=>warter.push(f)):Promise.resolve();}catch(e){return Promise.resolve();}}
  // Lehrkraft-Zugang wie in den Lernwerken (lehrerschluessel.js): sechs Tipper in 4 s auf den Titel öffnen
  // ein Passwortfeld. Passt SHA-256(Wort) zum Siegel, zeigt die Arena den Code des laufenden Blocks und gibt
  // dieses Gerät frei. Ein falsches Wort schließt das Feld still. Zeitfenster über performance.now (kein Date).
  function geste(){
    const t=$s('sperre-titel'),f=$s('sperre-wort-form'),wort=$s('sperre-wort');let n=0,erster=-Infinity;
    const zu=()=>{wort.value='';f.hidden=true;};
    t.addEventListener('click',()=>{
      if(!ARENA_SIEGEL)return;
      const jetzt=performance.now();
      if(jetzt-erster>FENSTER){n=0;erster=jetzt;}
      if(++n>=TIPPER){n=0;wort.value='';f.hidden=false;try{wort.focus();}catch(e){}}
    });
    f.addEventListener('submit',e=>{
      e.preventDefault();
      const passt=sha256Text(wort.value)===ARENA_SIEGEL;zu();
      if(passt)lehrkraft();
    });
    wort.addEventListener('keydown',e=>{if(e.key==='Escape')zu();});
    wort.addEventListener('blur',()=>setTimeout(zu,0));
  }
  function lehrkraft(){
    const b=block(),c=code(b);freiBis(b);
    $s('sperre-form').hidden=true;$s('sperre-wort-form').hidden=true;$s('sperre-lehrer').hidden=false;
    $s('sperre-lehrer-code').textContent=schoen(c);
    try{$s('sperre-weiter').focus({preventScroll:true});}catch(e){}
    clog('Sperre: Lehrkraft-Code gezeigt');
  }
  // Code nachsehen auf dem freigeschalteten Gerät (Zero 16.12.: „wenn ich den Lehrercode eingebe, kann ich auch
  // irgendwo nochmal den aktuellen stundencode nachschauen?“ → „Ja“). Dieselbe Geste auf den Titel im Start- und
  // Login-Bild, nie im Spiel. Richtiges Wort: kleiner Dialog mit dem Code des laufenden Blocks und seinem Ende
  // (pruefe nimmt ihn bis Blockstart + 1 h). Falsches Wort: still zu. Die Freigabe dieses Geräts bleibt unberührt.
  const NACHSEHEN=['s-login','s-home'];
  let info=null,infoTraege=[],infoVorher=null;
  function infoZu(){
    if(!info)return;
    info.remove();info=null;infoTraege.forEach(k=>k.inert=false);infoTraege=[];
    const v=infoVorher;infoVorher=null;
    if(v&&v.isConnected&&v.offsetParent)try{v.focus({preventScroll:true});}catch(e){}
  }
  function infoAuf(){
    if(info||el)return;
    infoVorher=document.activeElement;
    info=document.createElement('div');info.id='sperre-info';
    info.setAttribute('role','dialog');info.setAttribute('aria-modal','true');info.setAttribute('aria-labelledby','sperre-info-titel');
    info.innerHTML='<div class="sperre-info-karte">'
      +'<h2 id="sperre-info-titel">Lehrkraft</h2>'
      +'<form id="sperre-info-form" autocomplete="off">'
      +'<input id="sperre-info-wort" type="password" autocomplete="off" aria-label="Passwort" enterkeyhint="go"></form>'
      +'<p id="sperre-info-code" hidden></p>'
      +'<button class="btn btn-a" id="sperre-info-zu" type="button" hidden>Schließen</button>'
      +'</div>';
    document.body.appendChild(info);
    for(const k of Array.from(document.body.children)){
      if(k===info||k.id==='btn-voll'||k.classList.contains('pwa-hinweis')||k.inert||k.tagName==='SCRIPT')continue;
      k.inert=true;infoTraege.push(k);
    }
    const f=$s('sperre-info-form'),wort=$s('sperre-info-wort');
    f.addEventListener('submit',e=>{
      e.preventDefault();
      if(sha256Text(wort.value)!==ARENA_SIEGEL){infoZu();return;}
      const b=block(),ende=new Date((b+GILT)*BLOCK);
      const uhr=String(ende.getHours()).padStart(2,'0')+':'+String(ende.getMinutes()).padStart(2,'0');
      const p=$s('sperre-info-code');
      p.innerHTML='Code jetzt:<b></b>gilt bis '+uhr;     // b steht als eigene Zeile (sperre.css)
      p.querySelector('b').textContent=schoen(code(b));
      f.hidden=true;p.hidden=false;$s('sperre-info-zu').hidden=false;
      try{$s('sperre-info-zu').focus({preventScroll:true});}catch(e){}
      clog('Sperre: Code nachgesehen');
    });
    $s('sperre-info-zu').addEventListener('click',infoZu);
    info.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();infoZu();}});
    info.addEventListener('click',e=>{if(e.target===info)infoZu();});
    try{wort.focus();}catch(e){}
  }
  function nachsehGeste(){
    let n=0,erster=-Infinity;
    NACHSEHEN.forEach(id=>{
      const t=document.querySelector('#'+id+' .title');if(!t)return;
      t.addEventListener('click',()=>{
        if(el||info)return;
        const a=document.querySelector('.screen.active');if(!a||NACHSEHEN.indexOf(a.id)<0)return;
        const jetzt=performance.now();
        if(jetzt-erster>FENSTER){n=0;erster=jetzt;}
        if(++n>=TIPPER){n=0;infoAuf();}
      });
    });
  }

  function nachsehen(){                               // abgelaufen? Im Menü sofort sperren, im Spiel erst beim Zurück
    if(!(ARENA_SPERRE&&ARENA_GEHEIM))return;           // SCORM, Einzeldatei: keine Sperre, also auch kein Abmelden (Z64)
    abmelden();
    // v16.80: der offene Sperrbildschirm öffnet sich selbst, sobald die freie Zeit beginnt; v16.87: nicht, solange
    // er der Lehrkraft den Code zeigt (die Anzeige bleibt bis „Weiter“, Prüfer 16c)
    if(el){if(freiZeit()&&$s('sperre-lehrer').hidden)entsperren();return;}
    if(frei())return;
    ablauf=true;
    if(imMenue())sperren();else wartet=true;
  }
  // Z64 (Zero „Ja“, Leih-iPads): Ist die Freigabe abgelaufen, verwirft die Arena die Logineo-Anmeldung
  // (moodle.js glTokenVerwerfen). Steht das Gerät noch in einem Raum, wartet das, bis der Raum verlassen ist
  // (nachsehen läuft jede Minute und bei jedem Bildschirmwechsel), damit Mitspieler nicht herausfallen.
  let ablauf=false;
  function abmelden(){
    if(!ablauf)return;
    if(freiZeit()){ablauf=false;return;}               // v16.87: in der freien Zeit wird keine Abmeldung nachgeholt (Prüfer 16a)
    try{if(typeof roomCode!=='undefined'&&roomCode)return;}catch(e){return;}
    ablauf=false;
    try{if(typeof glTokenVerwerfen==='function')glTokenVerwerfen().catch(()=>{});}catch(e){}
  }

  // Ein Fehler hier darf Sperre nicht uninitialisiert lassen: init.js wartet über Sperre.warteFrei() und stünde sonst
  // still (Hinweis verbindung). Scheitert das Sperren, startet die Arena offen und meldet es im Log.
  if(ARENA_SPERRE&&ARENA_GEHEIM&&!(typeof HAELFTE!=='undefined'&&HAELFTE))try{   // Hälften (geteilt.js): Die Seite darum wacht
    if(!frei()){
      // init.js tritt über blickLinkStart() sofort einem #raum=-Link bei. Gesperrt wird er beiseitegelegt
      // und erst nach dem Freischalten angenommen.
      if((location.hash||'').indexOf('#raum=')===0){
        linkRest=location.hash;
        try{history.replaceState(null,'',location.pathname+location.search);}catch(e){}
      }
      ablauf=true;                                     // gesperrt gestartet: eine gespeicherte Anmeldung gilt nicht mehr (Z64)
      sperren();
    }
    if(ARENA_SIEGEL)nachsehGeste();
    setInterval(nachsehen,60000);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)nachsehen();});
    const mo=new MutationObserver(()=>{if(wartet&&frei()){wartet=false;ablauf=false;}abmelden();if(wartet&&imMenue())sperren();});
    document.querySelectorAll('.screen').forEach(s=>mo.observe(s,{attributes:true,attributeFilter:['class']}));
  }catch(e){try{clog('Sperre: Start fehlgeschlagen, Arena offen',String(e));}catch(_){}
    try{if(el){el.remove();el=null;}traege.forEach(k=>k.inert=false);traege=[];document.body.classList.remove('sperre-an');}catch(_){}}
  return {an:ARENA_SPERRE&&!!ARENA_GEHEIM,block,code,pruefe,frei,freiZeit,nachsehen,warteFrei,gesperrt:()=>!!el,_sha256Text:sha256Text,_sha256:sha256,_hmac:hmac};
})();
