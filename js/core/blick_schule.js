/* ═ blick.js · Teil 1 von 4 aus blick.js (Z109): Grundlagen: Schulweg, Anmeldung, Rahmen, Hinweistexte
   Nur verschoben, nicht geändert; Reihenfolge in build.py JS_ORDER. */
/* ════════════ BLICK-BEITRITT (v16.1 · Zero 12.12.) ══════════════════════
   „Jedes Gerät soll autonom einen Weg haben, sich mit mehreren zu verbinden.“
   Ohne Server, ohne Moodle, ohne Laptop — die zwei Handschlag-Nachrichten
   reisen von Bildschirm zu Kamera:
   1. Der Host zeigt EINEN Raum-Code (QR) mit Angeboten für alle freien Plätze.
      Alle Host-Verbindungen teilen ein Zertifikat → der Fingerabdruck steht nur
      einmal drin (Fallback: je Platz, wenn der Browser das nicht kann).
   2. Ein Kind scannt ihn, nimmt einen freien Platz (Zufall) und zeigt seinen
      kleinen Antwort-Code (Platz · ufrag · pwd · Fingerabdruck · Name).
   3. Der Host steht im Dauer-Scan (Frontkamera) — Kind hält das iPad kurz davor,
      die Verbindung geht direkt im WLAN auf (Stern wie gehabt). Die Adresse des
      Kindes lernt der Host beim ersten Kontakt selbst (peer-reflexiv).
   Der Moodle-Weg bleibt daneben bestehen (angemeldeter Host: beide Wege, ein Raum).
   v16.56 (Feldbefund Zero 16.12.: „der QR weg funktionierte bei einem kleinen Teil · bei vielen ging es nicht“):
   Der Raum-Code eines angemeldeten Hosts trägt den 5-stelligen Raum-Code mit. Ein angemeldetes Kind tritt
   damit sofort über das Glossar bei (Blitz läuft dort nebenher); ein nicht angemeldetes bekommt im Moodle-Bau
   die Anmeldung angeboten und tritt danach bei. Nur ohne Raum-Code (Host nicht angemeldet, PWA) bleibt es beim
   reinen Direktweg, dann mit Hinweis nach höchstens 10 s auf beiden Geräten. */
const BR='WB',BA='WA',BLICK_SLOTS=7;
let blick=null;            // Host: {run,cert,slots:{k:{pc,dc,u,p,fp,cands,n,state,jid,t}},cam,camBusy}
let blickMode=false;       // Raum lief ohne Moodle über den Blick-Beitritt
let blickJoin=null;        // Joiner: {run,host,k}
let blickLauf=0;           // Lauf-Token: alte Slots/Kameraschleifen erkennen, dass sie überholt sind
const blickRtc=()=>({iceServers:[]});   // nur WLAN — null Drittkontakt
// v16.56: PWA-Bau = Bau ohne Schul-Logineo (baue_pwa.py leert SCHUL_LOGINEO). Eine Bau-Tatsache, kein Raten über
// die Adresse (localhost gilt sonst immer als Moodle). In Proben überschreibbar.
function istPwa(){return !SCHUL_LOGINEO;}
// v16.57 (Zero 16.12.: „im moodle kurs die verlinkung zur PWA … erkannt wird ob es von logineo reingekommen ist“,
// Probe freigegeben „wir probieren das aus“): Die Schule kommt über einen Link-Zusatz ?schule=<Nummer> aufs Gerät
// (Referrer taugt nicht: Moodle-App, neuer Tab und installierte App liefern ihn nicht verlässlich). Nur Ziffern,
// daraus https://<Nummer>.logineonrw-lms.de — nie eine freie Adresse. Gemerkt im Gerät; ⚙ „Schule vergessen“.
// Die Schuladresse steht so nie im öffentlichen PWA-Bau (baue_pwa.py leert SCHUL_LOGINEO weiter).
function schuleBase(){if(!PWA_SCHULE)return '';let n='';try{n=String(loadCfg().schule||'');}catch(e){}
  return /^\d{1,9}$/.test(n)?'https://'+n+'.logineonrw-lms.de':'';}
function schulNr(){const m=/^https:\/\/(\d{1,9})\.logineonrw-lms\.de$/.exec(moodleBase()||'');return m?m[1]:'';}
function anmeldbar(){return !!moodleBase()||(PWA_SCHULE&&istPwa());}   // PWA ohne Schulweg: keine Anmeldung möglich
function pwaSchulweg(){return PWA_SCHULE&&istPwa();}   // v16.63: Anmeldung in der PWA über den Schulcode
function schuleAusLink(){
  if(!PWA_SCHULE)return;                               // v16.58: Schulweg aus → Zusatz bleibt unbeachtet
  let q;try{q=new URLSearchParams(location.search);}catch(e){return;}
  if(!q.has('schule'))return;
  const n=(q.get('schule')||'').trim();
  if(/^\d{1,9}$/.test(n)){saveCfg({...loadCfg(),schule:n});nlog('Schule per Link gemerkt');}
  else nlog('Schul-Zusatz im Link ungültig, nicht übernommen');
  q.delete('schule');const rest=q.toString();
  try{history.replaceState(null,'',location.pathname+(rest?'?'+rest:'')+location.hash);}catch(e){}
}
function schuleKlasse(){try{document.documentElement.classList.toggle('schule',PWA_SCHULE);}catch(e){}   // PWA-Hülle zeigt damit die Anmeldung
  schulFeldEinrichten();}
// v16.63 (Zero 16.12. Z63, SCHULWEG_PLAN): In der PWA tippt das Kind den Schulcode (6 Ziffern) statt einer Adresse.
// Vorbefüllt aus ?schule= oder der letzten Anmeldung. Die Adresse entsteht erst zur Laufzeit (Z54: keine Schuladresse im Repo).
function schulFeldEinrichten(){
  const sf=$('schule-feld'),bf=$('basis-feld'),inp=$('cfg-schule');if(!sf||!inp)return;
  const an=pwaSchulweg();sf.style.display=an?'':'none';if(bf)bf.style.display=an?'none':'';
  if(!an)return;
  let n='';try{n=String(loadCfg().schule||'');}catch(e){}
  if(!inp.value&&/^\d{6}$/.test(n)){inp.value=n;inp.dataset.vorbefuellt=n;}   // aus ?schule= oder der letzten Anmeldung
  inp.oninput=()=>{const v=inp.value.replace(/\D/g,'').slice(0,6);if(v!==inp.value)inp.value=v;};
}
// Adresse für den Login (events.js). PWA: aus dem Schulcode; ungültig → Fehlertext, keine Anfrage. Sonst wie bis v16.62.
function loginBasis(){
  if(!pwaSchulweg())return ($('cfg-base').value.trim().replace(/\/+$/,''))||moodleBase();
  const code=(($('cfg-schule')||{}).value||'').trim();
  if(!/^\d{6}$/.test(code)){setStatus('login-status','Der Schulcode hat 6 Ziffern. Du bekommst ihn von deiner Lehrkraft.','err');return '';}
  // v16.63 Z64 (Zero: „Eintippen bleibt“): von Hand getippter oder geänderter Code → einmal bestätigen, bevor Name und
  // Passwort an diese Schule gehen (ein Tippfehler träfe sonst eine fremde Schule). Vorbefüllt: keine Rückfrage.
  const inp=$('cfg-schule');
  if(code!==(inp.dataset.vorbefuellt||'')&&code!==(inp.dataset.bestaetigt||'')){
    let ja=true;try{ja=window.confirm('Schule '+code+', stimmt das?');}catch(e){}
    if(!ja){setStatus('login-status','Prüfe den Schulcode. Du bekommst ihn von deiner Lehrkraft.','info');try{inp.focus();}catch(e){}return '';}
    inp.dataset.bestaetigt=code;nlog('Schulcode von Hand bestätigt');
  }
  const s=loadCfg();
  if(s.schule!==code){delete s.token;delete s.glKurs;delete s.glId;s.schule=code;saveCfg(s);nlog('Schulcode neu gemerkt');}   // andere Schule: alter Zugang gilt nicht
  return 'https://'+code+'.logineonrw-lms.de';
}
// Fehlertext zum Login. Ein Code ohne Schule hat keinen DNS-Eintrag und sieht im Browser aus wie „offline“ (curl 16.12.):
// darum fragt eine zweite Anfrage ohne Daten die Logineo-Hauptseite. Kommt sie durch, liegt es am Schulcode.
async function loginFehlerText(e){
  const m=(e&&e.message)||String(e);
  const netz=/fetch|CORS|Failed|NetworkError|Load failed|Zeitüberschreitung|abort/i.test(m);
  if(netz&&!pwaSchulweg())return istPwa()?'Die Schule antwortet nicht. Prüfe das WLAN. Versuche es dann noch einmal.'
    :'Die Seite muss aus Moodle heraus geöffnet werden.';
  if(netz){
    let erreichbar=false;
    try{await Promise.race([fetch('https://logineonrw-lms.de/',{mode:'no-cors',cache:'no-store'}),
      new Promise((_,rej)=>setTimeout(()=>rej(new Error('timeout')),6000))]);erreichbar=true;}catch(x){}
    nlog('Login gescheitert: Netz · Logineo-Hauptseite',erreichbar?'erreichbar → Schulcode':'nicht erreichbar → WLAN');
    return erreichbar?'Diesen Schulcode gibt es nicht. Prüfe die 6 Ziffern.'
      :'Die Schule ist nicht erreichbar. Prüfe das WLAN. Versuche es dann noch einmal.';
  }
  if(/invalidlogin|Invalid|Ungültige Anmeld/i.test(m))
    return pwaSchulweg()?'Benutzername, Passwort oder Schulcode stimmt nicht.':'Benutzername oder Passwort stimmt nicht.';
  return m;
}
function schuleVergessen(){const s=loadCfg();delete s.schule;delete s.token;saveCfg(s);schuleKlasse();nlog('Schule vergessen');}
// Z56 (Zero 16.12.): Aus dem SCORM-Rahmen führt kein Weg in die PWA, auch wenn der Schulweg (PWA_SCHULE) an ist.
const RAHMEN_ZUR_PWA=false;
function imRahmen(){try{return window.top!==window;}catch(e){return true;}}
function moodleApp(){return /MoodleMobile/i.test(navigator.userAgent||'');}
const BLICK_HINWEIS_MS=10000,BLICK_HOST_HINWEIS_MS=8000;
const BLICK_SERIELL=true;   // v16.61: ein QR = ein Platz (false: alle freien Plätze, Zufallswahl beim Kind wie bis v16.60)
let blickWartRaum=null;
const BLICK_WART_MS=10*60*1000;   // v16.63: so lange führt eine spätere Anmeldung in den gescannten Raum    // v16.56: gescannter Raum, der auf die Anmeldung wartet ({code,host})
let raumHinweis='';        // v16.56: Host-Warteraum zeigt diesen Hinweis statt „Warte auf Mitspieler …“
const SCHUL_WLAN='Im Schul-WLAN klappt das oft nicht.';
function blickHinweisText(){
  if(!anmeldbar())return SCHUL_WLAN+' Öffne die Arena im Moodle-Kurs.';
  if(pwaSchulweg()&&!myUserId)return SCHUL_WLAN+' Meldet euch mit Logineo an (Schulcode von der Lehrkraft). Dann eröffnet den Raum neu.';
  if(myUserId)return SCHUL_WLAN+' Wer den Raum eröffnet, meldet sich mit Logineo an. Dann geht es über Moodle.';
  return SCHUL_WLAN+' Meldet euch mit Logineo an. Dann eröffnet den Raum neu.';
}

