// ── Init ─────────────────────────────────────────────────────
(async()=>{
  if(DEBUG)$('dbglog').style.display='block';
  clog('Version',APP_VERSION);
  if(HAELFTE){halbStart();return;}                     // geteilt.js: kein Login, keine Sperre, kein Link
  Scorm.start();                                       // v16.6: im SCORM-Player Stand aus dem LMS holen (vor loadCfg)
  schuleAusLink();schuleKlasse();                      // v16.57: ?schule=<Nummer> merken, Zusatz aus der Adresszeile
  const s=loadCfg();
  // v16.0: Adresse kommt aus moodleBase() (Schul-Logineo fest), nie mehr aus einer
  // gespeicherten Fremdadresse. Ein Token gilt nur für die Adresse, an der er entstand.
  if(window.__pwaGleichNeu&&window.__pwaGleichNeu())return;   // Ladeschutz der PWA (pwa/huelle/frueh.js): ein Skript fehlt, die Seite lädt gleich neu
  const base=moodleBase();
  $('cfg-base').value=base;
  $('cfg-user').value=s.user||'';
  $('start-name').value=s.gname||'';                   // v16.1: Name für den Blick-Beitritt
  // v16.45: mit Einladungs-Link geöffnet → direkt beitreten. v16.57: mit gespeichertem Zugang erst anmelden
  // (afterLogin tritt dann über das Glossar bei), sonst sofort.
  if(typeof Sperre!=='undefined'){await Sperre.warteFrei();if(!loadCfg().token)s.token='';}   // Z57: Start erst nach dem Freischalten · Z64: verworfene Anmeldung nicht wiederbeleben
  if(!s.token&&blickLinkStart())return;
  if(s.base&&s.base!==base&&s.token){clog('Gespeicherte Adresse',s.base,'≠',base,'— Token verworfen');
    saveCfg({base,user:s.user,solo:s.solo});if(s.schule)saveCfg({...loadCfg(),schule:s.schule});s.token='';}
  s.base=base;
  // Gespeicherten Token wiederverwenden — „Auto-Login" nach der ersten Anmeldung
  if(s.token){
    setStatus('login-status','Melde automatisch an …','info');
    cfg={base:s.base,token:s.token};
    try{
      const info=await Promise.race([                        // NIE ohne Timeout — 'hängt im Login'-Fix
        wsCall('core_webservice_get_site_info',{}),
        new Promise((_,rej)=>setTimeout(()=>rej(new Error('timeout')),8000))]);
      myUserId=info.userid;myFullname=info.fullname||info.username||'';
      await afterLogin();return;
    }catch(e){
      cfg={};
      if(String(e.message||e)==='timeout')clog('Auto-Login-Timeout — Formular');   // Token behalten (Netz nur zäh)
      else{saveCfg({base:s.base,user:s.user,solo:s.solo});if(s.schule)saveCfg({...loadCfg(),schule:s.schule});}   // Token abgelaufen — Solo-Tafel überlebt (v13.2) · v16.58 Schule auch
    }
  }
  setStatus('login-status','Melde dich einmal mit deinem Logineo-Zugang an — danach geht es automatisch.','info');
  blickLinkStart();                                    // v16.57: Auto-Login gescheitert → Einladungs-Link trotzdem annehmen
})();
