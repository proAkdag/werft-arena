// ── Persistenz ───────────────────────────────────────────────
const LS='werft_arena2_cfg';
const loadCfg=()=>{try{return JSON.parse(localStorage.getItem(LS)||'{}')}catch(e){return{}}};
const saveCfg=c=>{try{localStorage.setItem(LS,JSON.stringify(c))}catch(e){}
  try{Scorm.merken(c);}catch(e){}};                  // v16.6: im SCORM-Player auch ins LMS (ohne Token)

// ── State ────────────────────────────────────────────────────
let cfg={base:'',token:''};         // nur Token-Auth (Session-AJAX kann die Glossar-WS-Funktionen nicht aufrufen)
let myUserId=null,myFullname='',myName='';
let roomCode='',isHost=false,myJid='0';
let glId=0,glList=[];const glIds={};
// Zu zweit an einem Gerät (geteilt.js): 'a' oder 'b' in einer Hälfte, sonst ''. Gilt nur, wenn die umgebende Seite die Hälften selbst geöffnet hat.
const HAELFTE=(()=>{try{const m=/[?&]haelfte=([ab])\b/.exec(location.search);return m&&window.parent!==window&&window.parent.__geteilt?m[1]:'';}catch(e){return '';}})();
let started=false;                  // Host hat „Los!" gedrückt
let guestMode=false,guestRole='',guestPend=null,scanStream=null,scanBusy=0;
let roomTp='p2p';                   // Raum-Badge: 'p2p' nur wenn ALLE per DC
let roomPrivat=false;               // v14.0 (Zero): privat = nicht in der Lobby ausgeschrieben, Beitritt nur per Code
let roster=[];                      // [[jid,name],...] — Reihenfolge = Farben/Plätze
let players={};                     // jid → letzter Spielzustand g
let ctrlSeq=0,ctrlSeen=0,lastCtrl=null;
let game=null,gameId='';
let pollTimer=null,sigTimer=null,snapTimer=null,countT=null;
let lastAnchorW=0;
let myG=null,myDirty=false,snapSeq=0,snapSeen=0;
let joinAck=false;                  // v10.3: Host hat mich nachweislich im Roster
let verGemeldet=null;               // v16.54: Raum-Code, für den der Fassungs-Hinweis schon kam
// Host: Peers · Joiner: hostDC
let peers={};                       // Host: jid → {pc,dc,name,mode:'p2p'|'poll',lastSeen,oid}
// v10.7: Geister-Sperre — liegengebliebene sig_o-/st_o-Einträge (Tab zugewischt =
// kein Sweep) belebten gereapte Spieler endlos wieder. Merkt sich pro toter Quelle
// die Moodle-Eintrags-ID; nur ein ECHT NEUERER Eintrag (höhere ID) zählt wieder.
let deadSeen={};                    // 'o_'+jid / 'st_'+jid → letzte tote Glossar-Eintrags-ID
let hostPC=null,hostDC=null,joinConnected=false;
let hostDCs=null;                   // v16.44: schneller Kanal zum Host (ungeordnet, ohne Neuübertragung) · Host: peers[jid].dcs
let rttMs=0;                        // v12.0: eigene RTT zum Host (EWMA, ms) — Fairness-Fundament
// v16.0: Joiner-Blitz-Stand — p2pUp = DataChannel zum Host offen · p2pTry = Versuche
// seit Raumbeitritt · p2pRun = Lauf-Token (cleanupRoom erhöht → alte Schleifen enden)
// · lastRoomMap = letzter Raum-Lesestand des ruhigen Wegs (spart doppelte Lesecalls).
let p2pUp=false,p2pTry=0,p2pRun=0,lastRoomMap=null,lastHostMsg=0;

