/* ════════════ SCORM 1.2 (v16.6 · Zero 12.12.: „Scorm versuchen“) ════════════
   Die Arena läuft weiter als einzelne Datei; im SCORM-Player von Moodle/Logineo
   meldet sie sich zusätzlich beim LMS:
   · Start: LMSInitialize, entry + lesson_status LESEN, dann (Status-Schutz) erst
     „incomplete“ setzen, wenn noch nicht abgeschlossen.
   · Stand: harmlose Einstellungen (Solo-Liga/Tafel, Name, Ton) wandern zusätzlich
     in cmi.suspend_data — NIE der Anmelde-Token. entry „ab-initio“ (frischer
     Versuch, z. B. „Versuch löschen“) → kein Zurückspielen.
   · Abschluss: nach dem ersten zu Ende gespielten Spiel „completed“.
   · Verlassen: cmi.core.exit = "suspend", LMSCommit, LMSFinish.
   Ohne LMS (Datei, Safari direkt) tut dieses Modul nichts. */
const SCORM_FELDER=['solo','gname','klang','lautst','boost'];
const Scorm={
  api:null,an:false,fertig:false,t:null,
  findeApi(){
    const such=win=>{let n=0;
      while(win&&n<12){
        try{if(win.API)return win.API;}catch(e){return null;}      // cross-origin: hart abbrechen
        try{if(!win.parent||win.parent===win)break;win=win.parent;}catch(e){break;}
        n++;}
      return null;};
    let a=null;
    try{a=such(window);}catch(e){}
    if(!a){try{if(window.opener)a=such(window.opener);}catch(e){}}
    return a;
  },
  start(){
    this.api=this.findeApi();if(!this.api)return;
    try{
      if(String(this.api.LMSInitialize(''))!=='true'){this.api=null;return;}
      this.an=true;
      const entry=String(this.api.LMSGetValue('cmi.core.entry')||'');
      const status=String(this.api.LMSGetValue('cmi.core.lesson_status')||'');
      this.fertig=(status==='completed'||status==='passed');
      if(!this.fertig)this.api.LMSSetValue('cmi.core.lesson_status','incomplete');
      if(entry!=='ab-initio'){
        const sd=String(this.api.LMSGetValue('cmi.suspend_data')||'');
        if(sd){try{const d=JSON.parse(sd),c=loadCfg();
          SCORM_FELDER.forEach(k=>{if(d[k]!==undefined)c[k]=d[k];});
          localStorage.setItem(LS,JSON.stringify(c));}catch(e){}}
      }
      this.api.LMSCommit('');
      clog('SCORM aktiv · entry',entry,'· status',status);
    }catch(e){this.an=false;}
  },
  merken(c){                                           // aus saveCfg: Stand ins LMS (gebündelt)
    if(!this.an)return;
    clearTimeout(this.t);
    this.t=setTimeout(()=>{try{
      const d={};SCORM_FELDER.forEach(k=>{if(c[k]!==undefined)d[k]=c[k];});
      const s=JSON.stringify(d);
      if(s.length<4000){this.api.LMSSetValue('cmi.suspend_data',s);this.api.LMSCommit('');}
    }catch(e){}},800);
  },
  abschluss(){
    if(!this.an||this.fertig)return;
    try{
      const st=String(this.api.LMSGetValue('cmi.core.lesson_status')||'');   // Status-Schutz
      if(st!=='completed'&&st!=='passed'){this.api.LMSSetValue('cmi.core.lesson_status','completed');this.api.LMSCommit('');}
      this.fertig=true;
    }catch(e){}
  },
  ende(){
    if(!this.an)return;this.an=false;
    try{this.api.LMSSetValue('cmi.core.exit','suspend');this.api.LMSCommit('');this.api.LMSFinish('');}catch(e){}
  }
};
addEventListener('pagehide',()=>Scorm.ende());
addEventListener('beforeunload',()=>Scorm.ende());
