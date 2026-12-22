/* ════════════ BILD · eingebettete Grafiken (seit 2026-12-13) ═════════════════
   Grafiken bestellt bei Codex (assets/bild/BILD_BESTELLUNG.md). build.py bettet
   alles aus assets/bild/*.png als data-URL ein. Fehlt ein Bild, liefert jede
   Funktion false bzw. null — das Spiel zeichnet dann wie bisher selbst.
   Einfärbbare Figuren: Körper neutral hellgrau → Bild.gefaerbt() multipliziert
   die Spielerfarbe hinein (Alpha bleibt), Details aus „<name>_detail“ obenauf. */
const BILD_DATEN=(function(m){for(var k in m)m[k]=new URL(m[k],document.baseURI).href;return m;})({"bf_flinka_denkt": "bild/bf_flinka_denkt.webp", "bf_flinka_jubel": "bild/bf_flinka_jubel.webp", "bf_flinka_ruhe": "bild/bf_flinka_ruhe.webp", "bf_flinka_staunt": "bild/bf_flinka_staunt.webp", "bf_flinka_winkt": "bild/bf_flinka_winkt.webp", "bf_kuno_denkt": "bild/bf_kuno_denkt.webp", "bf_kuno_jubel": "bild/bf_kuno_jubel.webp", "bf_kuno_ruhe": "bild/bf_kuno_ruhe.webp", "bf_kuno_staunt": "bild/bf_kuno_staunt.webp", "bf_kuno_winkt": "bild/bf_kuno_winkt.webp", "bf_omega_denkt": "bild/bf_omega_denkt.webp", "bf_omega_jubel": "bild/bf_omega_jubel.webp", "bf_omega_ruhe": "bild/bf_omega_ruhe.webp", "bf_omega_staunt": "bild/bf_omega_staunt.webp", "bf_omega_winkt": "bild/bf_omega_winkt.webp", "bf_pieps_denkt": "bild/bf_pieps_denkt.webp", "bf_pieps_jubel": "bild/bf_pieps_jubel.webp", "bf_pieps_ruhe": "bild/bf_pieps_ruhe.webp", "bf_pieps_staunt": "bild/bf_pieps_staunt.webp", "bf_pieps_winkt": "bild/bf_pieps_winkt.webp", "bf_robo_denkt": "bild/bf_robo_denkt.webp", "bf_robo_jubel": "bild/bf_robo_jubel.webp", "bf_robo_ruhe": "bild/bf_robo_ruhe.webp", "bf_robo_staunt": "bild/bf_robo_staunt.webp", "bf_robo_winkt": "bild/bf_robo_winkt.webp", "bo_bombe_bogen": "bild/bo_bombe_bogen.webp", "bo_bombe_heiss_bogen": "bild/bo_bombe_heiss_bogen.webp", "bo_puff": "bild/bo_puff.png", "bot_flinka": "bild/bot_flinka.png", "bot_kuno": "bild/bot_kuno.png", "bot_omega": "bild/bot_omega.png", "bot_pieps": "bild/bot_pieps.png", "bot_pieps_gruebel": "bild/bot_pieps_gruebel.png", "bot_pieps_jubel": "bild/bot_pieps_jubel.png", "bot_robo": "bild/bot_robo.png", "fl_platsch": "bild/fl_platsch.png", "fl_schiff_2": "bild/fl_schiff_2.png", "fl_schiff_3": "bild/fl_schiff_3.png", "fl_schiff_4": "bild/fl_schiff_4.png", "fl_treffer": "bild/fl_treffer.png", "fl_wasser": "bild/fl_wasser.png", "hk_feld": "bild/hk_feld.png", "hk_puck": "bild/hk_puck.png", "hk_schlaeger": "bild/hk_schlaeger.png", "hk_schlaeger_detail": "bild/hk_schlaeger_detail.png", "kachel_bojen": "bild/kachel_bojen.png", "kachel_bombe": "bild/kachel_bombe.png", "kachel_flotte": "bild/kachel_flotte.png", "kachel_hockey": "bild/kachel_hockey.png", "kachel_imp": "bild/kachel_imp.png", "kachel_koop": "bild/kachel_koop.png", "kachel_leucht": "bild/kachel_leucht.png", "kachel_malen": "bild/kachel_malen.png", "kachel_mu": "bild/kachel_mu.png", "kachel_panzer": "bild/kachel_panzer.png", "kachel_pong": "bild/kachel_pong.png", "kachel_run": "bild/kachel_run.png", "kachel_schach": "bild/kachel_schach.png", "kachel_schaetz": "bild/kachel_schaetz.png", "kachel_schlange": "bild/kachel_schlange.png", "kachel_stern": "bild/kachel_stern.png", "kachel_team": "bild/kachel_team.png", "kachel_tron": "bild/kachel_tron.png", "kachel_vier": "bild/kachel_vier.png", "kachel_waage": "bild/kachel_waage.png", "kachel_wort": "bild/kachel_wort.png", "kp_boden": "bild/kp_boden.png", "kp_kristall_bogen": "bild/kp_kristall_bogen.webp", "kp_kristall_riss_bogen": "bild/kp_kristall_riss_bogen.webp", "kp_schleimi1_bogen": "bild/kp_schleimi1_bogen.webp", "kp_schleimi2_bogen": "bild/kp_schleimi2_bogen.webp", "kp_schleimi3_bogen": "bild/kp_schleimi3_bogen.webp", "kp_waechter": "bild/kp_waechter.png", "kp_waechter_detail": "bild/kp_waechter_detail.png", "kp_zap": "bild/kp_zap.png", "mu_brett": "bild/mu_brett.webp", "mu_deckel": "bild/mu_deckel.webp", "mu_stein": "bild/mu_stein.webp", "pz_block": "bild/pz_block.png", "pz_boden": "bild/pz_boden.png", "pz_kugel": "bild/pz_kugel.png", "pz_panzer": "bild/pz_panzer.png", "pz_panzer_detail": "bild/pz_panzer_detail.png", "pz_puff": "bild/pz_puff.png", "pz_turm": "bild/pz_turm.png", "sc_brett": "bild/sc_brett.webp", "sc_s_B": "bild/sc_s_B.webp", "sc_s_K": "bild/sc_s_K.webp", "sc_s_N": "bild/sc_s_N.webp", "sc_s_P": "bild/sc_s_P.webp", "sc_s_Q": "bild/sc_s_Q.webp", "sc_s_R": "bild/sc_s_R.webp", "sc_tisch": "bild/sc_tisch.webp", "sc_w_B": "bild/sc_w_B.webp", "sc_w_K": "bild/sc_w_K.webp", "sc_w_N": "bild/sc_w_N.webp", "sc_w_P": "bild/sc_w_P.webp", "sc_w_Q": "bild/sc_w_Q.webp", "sc_w_R": "bild/sc_w_R.webp", "sn_apfel": "bild/sn_apfel.png", "sn_boden": "bild/sn_boden.png", "sn_glied": "bild/sn_glied.png", "sn_kopf": "bild/sn_kopf.png", "sn_kopf_detail": "bild/sn_kopf_detail.png", "sn_schwanz": "bild/sn_schwanz.png", "st_schiff": "bild/st_schiff.png", "st_schiff_detail": "bild/st_schiff_detail.png", "ui_medaille": "bild/ui_medaille.png", "ui_pokal_bogen": "bild/ui_pokal_bogen.webp", "ui_start": "bild/ui_start.webp", "ui_zuschauer": "bild/ui_zuschauer.png", "v4_stein": "bild/v4_stein.png", "v4_stein_detail": "bild/v4_stein_detail.png"});
const Bild={
  _img:{},_farb:{},
  da(n){return !!BILD_DATEN[n];},
  img(n){
    if(!BILD_DATEN[n]||typeof Image==='undefined')return null;   // ohne Bild-Fähigkeit (z. B. Prüfstand in Node): Fallback
    let i=this._img[n];
    if(!i){i=new Image();i.src=BILD_DATEN[n];this._img[n]=i;}
    return (i.complete&&i.naturalWidth)?i:null;
  },
  // Körper einfärben (multiply, Alpha des Originals behalten), Ergebnis gecacht je Name+Farbe
  gefaerbt(n,farbe){
    const key=n+'|'+farbe;if(this._farb[key])return this._farb[key];
    const i=this.img(n);if(!i)return null;
    const c=document.createElement('canvas');c.width=i.naturalWidth;c.height=i.naturalHeight;
    const x=c.getContext('2d');
    x.drawImage(i,0,0);
    x.globalCompositeOperation='multiply';x.fillStyle=farbe;x.fillRect(0,0,c.width,c.height);
    x.globalCompositeOperation='destination-in';x.drawImage(i,0,0);
    const d=this.img(n+'_detail');
    if(d){x.globalCompositeOperation='source-over';x.drawImage(d,0,0,c.width,c.height);}
    this._farb[key]=c;return c;
  },
  // Mittig zeichnen (w×h in Spielmaß), optional gedreht und eingefärbt → true, wenn gezeichnet
  zeichne(ctx,n,x,y,w,h,winkel,farbe){
    const q=farbe?this.gefaerbt(n,farbe):this.img(n);
    if(!q)return false;
    ctx.save();ctx.translate(x,y);if(winkel)ctx.rotate(winkel);
    ctx.drawImage(q,-w/2,-h/2,w,h);ctx.restore();return true;
  },
  // Bildfolge aus einem Bogen (Zellen quadratisch, zeilenweise): Bild nr, mittig gezeichnet
  bogen(ctx,n,x,y,w,h,nr,spalten,anzahl){
    const q=this.img(n);if(!q)return false;
    const z=q.naturalWidth/spalten,i=((nr%anzahl)+anzahl)%anzahl;
    ctx.drawImage(q,(i%spalten)*z,Math.floor(i/spalten)*z,z,z,x-w/2,y-h/2,w,h);return true;
  },
  src(n){return BILD_DATEN[n]||'';},
  // Kachel-Symbole statt Emojis (wenn geliefert)
  kacheln(){document.querySelectorAll('.tile[data-g]').forEach(t=>{const s=this.src('kachel_'+t.dataset.g),em=t.querySelector('.em');
    if(s&&em&&!em.querySelector('img'))em.innerHTML='<img class="emimg" src="'+s+'" alt="">';});},
  // Für Hintergründe: das ganze Feld füllen
  flaeche(ctx,n,w,h){const q=this.img(n);if(!q)return false;ctx.drawImage(q,0,0,w,h);return true;},
  // Bilder früh dekodieren, damit sie beim ersten Spielbild schon da sind
  vorladen(){for(const n in BILD_DATEN)this.img(n);}
};
Bild.vorladen();
Bild.kacheln();
// v16.24: Die Solo-Bots leben (Zero: „Die Spielerchraktere dürfen deutlich mehr können als standbilder zu sein“).
// Je Bot fünf Bildstreifen bf_<bot>_<zustand> (ruhe, winkt, jubel, staunt, denkt), 12 Bilder, Schleife per CSS.
const BotFig={
  name(){return (typeof BOT_KADER!=='undefined'&&BOT_KADER[soloStufe]||{name:''}).name.toLowerCase();},
  url(b,z){return Bild.src('bf_'+b+'_'+z);},
  html(b,kl){const u=typeof Image!=='undefined'&&this.url(b,'ruhe');return u?'<i class="botfig '+(kl||'')+'" data-bot="'+b+'" style="background-image:url('+u+')"></i>':'';},
  setze(e,z,ms){if(!e)return;const u=this.url(e.dataset.bot,z)||this.url(e.dataset.bot,'ruhe');if(!u)return;
    if(e.dataset.z!==z){e.style.backgroundImage='url('+u+')';e.dataset.z=z;}
    clearTimeout(e._t);e._bis=ms?Date.now()+ms:0;if(ms)e._t=setTimeout(()=>{e._bis=0;this.setze(e,'ruhe');},ms);},
  ecke(){return document.querySelector('#bot-ecke .botfig');},
  reagiere(z,ms){const e=this.ecke();if(e&&e.offsetParent)this.setze(e,z,ms||1600);},
  // Grundsatz (v16.25): Erfolg des Bots → jubelt · Erfolg des Kindes → staunt · Pech des Bots → staunt ·
  // Pech des Kindes → nichts (der Bot freut sich nie über das Pech des Kindes)
  _kuehl:0,
  punkt(j){if(typeof soloMode==='undefined'||!soloMode||!j)return;const t=Date.now();if(t<this._kuehl)return;
    if(j==='bot'){this._kuehl=t+2500;this.reagiere('jubel',1500);}else if(j===myJid){this._kuehl=t+2500;this.reagiere('staunt',1400);}},
  pech(j){if(typeof soloMode!=='undefined'&&soloMode&&j==='bot')this.reagiere('staunt',1400);},
  _spiel:null,
  takt(){                                               // 4× je Sekunde: zeigen, Bot wechseln, „denkt“ bei Bedenkzeit
    const box=$('bot-ecke');if(!box)return;
    const an=typeof soloMode!=='undefined'&&soloMode&&!soloGeist&&!(typeof soloAllein!=='undefined'&&soloAllein)&&!!this.url(this.name(),'ruhe')&&
      (!!game||($('s-menu')&&$('s-menu').classList.contains('active')));
    box.style.display=an?'block':'none';if(!an){this._spiel=null;return;}
    let e=this.ecke();
    if(!e||e.dataset.bot!==this.name()){box.innerHTML=this.html(this.name());e=this.ecke();this.setze(e,'winkt',2400);}
    if(game&&this._spiel!==gameId){this._spiel=gameId;this.setze(e,'winkt',2400);}
    if(!game)this._spiel=null;
    if(e._bis)return;
    const t=now(),denkt=Object.keys(botMerk||{}).some(k=>/Denk$|^bAt$|^sAt$/.test(k)&&botMerk[k]>t);
    this.setze(e,denkt?'denkt':'ruhe');
  }
};
if(typeof Image!=='undefined'){setInterval(()=>BotFig.takt(),250);
  // Punkte: Spiele blitzen in der Farbe des Punktenden — Bot-Farbe → Bot jubelt, Kind-Farbe → Bot staunt
  const _blitz=Saft.blitz;Saft.blitz=function(f,...r){if(typeof soloMode!=='undefined'&&soloMode&&f){
    if(f===colorOf('bot'))BotFig.punkt('bot');else if(f===colorOf('0'))BotFig.punkt(myJid);}
    return _blitz.call(this,f,...r);};}
// v16.23: Startbild (Werft im Abendrot, Blender assets/3d/startbild.py) als CSS-Variable für Login und Start
(function(){const s=Bild.src('ui_start'),r=typeof document!=='undefined'&&document.documentElement;
  if(s&&r&&r.style&&r.style.setProperty)r.style.setProperty('--start-bild','url('+s+')');})();
