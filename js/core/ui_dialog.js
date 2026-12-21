/* ═ ui.js · Teil 4 von 5 aus ui.js (Z109): Dialoge und Hinweiskarte bei gemischten Fassungen
   Nur verschoben, nicht geändert; Reihenfolge in build.py JS_ORDER. */
// ── v16.60 (Liste U2, Antigravity B19): Dialoge zugänglich ───────────────────
// Ergebnis, Levelwahl und Einstellungen sind modale Dialoge: role=dialog, aria-modal, Titel als Name,
// Hintergrund inert (Tab und Vorlesen bleiben im Dialog), Fokus hinein und beim Schließen zurück,
// Escape schließt, wo es einen Zurück-Weg gibt. Gesteuert über einen MutationObserver auf Klasse/Stil,
// damit die vielen bestehenden Öffnen/Schließen-Stellen unverändert bleiben. Muster: sperre.js.
const Dialoge={
  liste:[['overlay','ov-title',null,['btn-gear','btn-voll','toast','kw-karte']],   // v16.73: Hinweiskarte bleibt tippbar
         ['lvwahl','lv-titel','lv-zurueck',['toast','kw-karte']],
         ['settings','set-titel','btn-set-close',['toast','kw-karte']]],
  offen:null,traege:[],vorher:null,
  istOffen(el){return el.id==='overlay'?el.classList.contains('active'):!!el.style.display&&el.style.display!=='none';},
  auf(el,frei){
    if(document.body.classList.contains('sperre-an'))return;   // die Sperre führt selbst
    this.zu(true);this.offen=el;this.vorher=document.activeElement;
    for(const k of document.body.children){
      if(k===el||frei.includes(k.id)||k.inert||k.tagName==='SCRIPT')continue;
      k.inert=true;this.traege.push(k);}
    setTimeout(()=>{if(this.offen!==el)return;
      const z=[...el.querySelectorAll('button,input,select,[tabindex]')].find(b=>b.offsetParent&&!b.disabled);
      try{(z||el).focus({preventScroll:true});}catch(e){}},60);
  },
  zu(still){
    this.traege.forEach(k=>k.inert=false);this.traege=[];
    const war=this.offen,v=this.vorher;this.offen=null;this.vorher=null;
    if(!still&&war&&v&&v.isConnected&&v.offsetParent)try{v.focus({preventScroll:true});}catch(e){}
  },
  start(){
    if(typeof MutationObserver==='undefined'||!document.body)return;
    const st=$('settings');if(st){const t=st.querySelector('.ovcard>div');if(t&&!t.id)t.id='set-titel';}
    this.liste.forEach(([id,titel,zurueck,frei])=>{
      const el=$(id);if(!el)return;
      el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-labelledby',titel);
      if(!el.hasAttribute('tabindex'))el.setAttribute('tabindex','-1');
      let war=this.istOffen(el);
      new MutationObserver(()=>{const ist=this.istOffen(el);if(ist===war)return;war=ist;
        if(ist)this.auf(el,frei);else if(this.offen===el)this.zu();}).observe(el,{attributes:true,attributeFilter:['class','style']});
    });
    document.addEventListener('keydown',e=>{
      if(e.key!=='Escape'||!this.offen)return;
      const d=this.liste.find(x=>$(x[0])===this.offen);if(!d||!d[2])return;
      const b=$(d[2]);if(b&&b.offsetParent){e.preventDefault();b.click();}
    });
  }
};
Dialoge.start();

// ── v16.73 Hinweiskarte bei gemischten Fassungen (Zero 17.12.: „Hinweiskarte“, keine Sperre) ─────────────
// Erscheint nur, wenn das Paketformat der Kristallwacht nicht passt (kwFormat in util.js); sonst bleibt es beim
// ruhigen Toast. Sie sperrt nichts: Ein Tipp auf „Verstanden“, Enter oder Escape schließt sie, der Start läuft
// daneben weiter. Je Raum und Gerät einmal im Raum und einmal vor der Kristallwacht; ein neues älteres Gerät
// öffnet sie wieder (mit allen Namen). Enter und Escape fängt die Karte vor dem Dialog darunter (Levelwahl).
const FassKarte={
  gesehen:{},vorher:null,tasten:false,kurz:'',   // gesehen leert cleanupRoom (je Betreten eines Raums)
  namen(l){return l.length<2?(l[0]||''):l.slice(0,-1).join(', ')+' und '+l[l.length-1];},
  zeigen(schluessel,titel,saetze,kurz){   // schluessel: Text oder Liste; die Karte kommt, wenn einer davon neu ist; kurz: Toast, falls das Spiel sie schließt
    if(typeof document==='undefined'||!document.body||typeof document.createElement!=='function')return;   // Prüfstände ohne DOM
    const ks=[].concat(schluessel);if(ks.every(k=>this.gesehen[k]))return;ks.forEach(k=>{this.gesehen[k]=1;});
    if(!this.tasten&&typeof window!=='undefined'&&window.addEventListener){this.tasten=true;
      window.addEventListener('keydown',e=>{if(!this.offen()||(e.key!=='Escape'&&e.key!=='Enter'))return;
        e.preventDefault();e.stopImmediatePropagation();this.zu();},true);}
    let el=$('kw-karte');
    if(!el){el=document.createElement('div');el.id='kw-karte';
      el.setAttribute('role','alertdialog');el.setAttribute('aria-modal','false');
      el.setAttribute('aria-labelledby','kw-karte-titel');el.setAttribute('aria-describedby','kw-karte-text');
      el.innerHTML='<div class="kwk-box"><div class="kwk-titel" id="kw-karte-titel"></div>'+
        '<div class="kwk-text" id="kw-karte-text"></div><button class="btn btn-a kwk-ok" type="button">Verstanden</button></div>';
      el.querySelector('.kwk-ok').addEventListener('click',()=>this.zu());
      document.body.appendChild(el);}
    el.querySelector('.kwk-titel').textContent=titel;
    const tx=el.querySelector('.kwk-text');tx.textContent='';
    saetze.forEach(s=>{const p=document.createElement('p');p.textContent=s;tx.appendChild(p);});
    el.inert=false;this.kurz=kurz||titel+'.';
    if(!el.classList.contains('an'))this.vorher=document.activeElement;
    el.classList.add('an');
    setTimeout(()=>{try{if(this.offen())el.querySelector('.kwk-ok').focus({preventScroll:true});}catch(e){}},120);   // nach dem Fokus der Dialoge (60 ms)
  },
  zu(){
    if(!this.offen())return;
    $('kw-karte').classList.remove('an');
    const v=this.vorher;this.vorher=null;
    if(v&&v.isConnected&&v.offsetParent)try{v.focus({preventScroll:true});}catch(e){}
  },
  offen(){const el=$('kw-karte');return !!(el&&el.classList&&el.classList.contains&&el.classList.contains('an'));}   // auch an Prüfständen ohne DOM
};
const KWK_TUN=['Dort oben „Aktualisieren“ tippen.','Kein Knopf zu sehen? Dann die Arena dort schließen und mit Internet neu öffnen.'];
// Gastgeber: nennt die Geräte mit älterer Arena (kwFremdeGeraete in host.js). anlass 'raum' oder 'start'.
function fassungKarteHost(anlass){
  if(!isHost||typeof kwFremdeGeraete!=='function')return;
  const [alt,neu]=kwFremdeGeraete();
  if(anlass==='raum'&&typeof game!=='undefined'&&game&&(alt.length||neu.length)){   // mitten im Spiel keine Karte über dem Feld
    toast(FassKarte.namen(alt.length?alt:['Dieses Gerät'])+(alt.length>1?' haben':' hat')+' eine ältere Arena.',9000);return;}
  if(alt.length){
    const wer=FassKarte.namen(alt)+(alt.length>1?' haben':' hat')+' eine ältere Arena.';
    FassKarte.zeigen(alt.map(n=>anlass+'|'+roomCode+'|a|'+n),'Ältere Arena im Raum',
      [wer,'Die Kristallwacht läuft dort dann nicht richtig.'].concat(KWK_TUN,['Starten könnt ihr trotzdem.']),wer);
  }else if(neu.length){
    FassKarte.zeigen(anlass+'|'+roomCode+'|n','Dieses Gerät hat eine ältere Arena',
      ['Die Kristallwacht läuft dann nicht richtig.','Hier oben „Aktualisieren“ tippen.',
       'Kein Knopf zu sehen? Dann die Arena schließen und mit Internet neu öffnen.','Starten könnt ihr trotzdem.']);
  }
}
// Gast: hf = Format des Raums. Älter → das leitende Gerät aktualisiert; neuer → dieses Gerät.
function fassungKarteGast(hf){
  const leiter=(roster&&roster[0]&&roster[0][0]==='0'&&roster[0][1])?safeName(roster[0][1]):'';
  if(hf<KW_FORMAT){
    FassKarte.zeigen('gast|'+roomCode+'|a','Der Raum hat eine ältere Arena',
      [(leiter?'Das Gerät von '+leiter:'Das Gerät')+' leitet den Raum.','Es hat eine ältere Arena.',
       'Die Kristallwacht läuft dann nicht richtig.'].concat(KWK_TUN));
  }else{
    FassKarte.zeigen('gast|'+roomCode+'|n','Dieses Gerät hat eine ältere Arena',
      ['Die Kristallwacht läuft dann nicht richtig.','Hier oben „Aktualisieren“ tippen.',
       'Kein Knopf zu sehen? Dann die Arena schließen und mit Internet neu öffnen.']);
  }
}

