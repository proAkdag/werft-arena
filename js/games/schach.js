/* ════════════ SCHACH (nur 2 · poll-fähig · Uhr wählbar) ════════════
   Zustandsmodell wie Blitz-Mühle: der Ziehende wendet den Zug LOKAL an
   und veröffentlicht den kompletten Zustand mit seq — der Gegner über-
   nimmt nur neuere seq und veröffentlicht sie selbst wieder: Der eigene
   Zustand jedes Spielers (und des Leiters) trägt immer die neueste
   Stellung, die er kennt. Lädt ein Gerät neu, findet es sie dort.
   Engine: vollständige Regeln (Rochade, en passant,
   Umwandlung, Matt/Patt, Material, 50-Züge, dreifache Wiederholung).
   Uhr: Restzeiten liegen im Zustand; abgezogen wird beim eigenen Zug auf
   dem eigenen Gerät — Zeitüberschreitung meldet der Betroffene selbst. */

// ── Engine (pur, DOM-frei — per Perft messbar) ───────────────
// Brett: 64-Zeichen-String, Index 0 = a8 … 63 = h1. Groß = Weiß, '.' = leer.
const SCH_START='rnbqkbnrpppppppp'+'.'.repeat(32)+'PPPPPPPPRNBQKBNR';
// v10.6: VS15 (U+FE0E, Text-Präsentation) an JEDER Figur — der Bauer (U+265F)
// hat sonst auf iPad/Windows Emoji-Default und rendert als bunte Grafik statt
// CSS-gefärbter Glyphe: Bauern sahen anders aus als der Rest des Bretts.
const SCH_GLYPH={K:'♔︎',Q:'♕︎',R:'♖︎',B:'♗︎',N:'♘︎',P:'♙︎',
  k:'♚︎',q:'♛︎',r:'♜︎',b:'♝︎',n:'♞︎',p:'♟︎'};
const SCH_NJ=[[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
// v16.2 R2: Figuren als eigene SVG-Zeichnung (statt Schriftzeichen — die sahen je
// Gerät anders aus und waren auf dem iPad klein/dünn). Weiß hell, Schwarz in Orange.
const SCH_FORM={
  P:'<circle cx="20" cy="13" r="5"/><path d="M14 31 Q15 21 20 19 Q25 21 26 31 Z"/>',
  R:'<path d="M12 31 L13 16 L11 16 L11 9 L15 9 L15 12 L18 12 L18 9 L22 9 L22 12 L25 12 L25 9 L29 9 L29 16 L27 16 L28 31 Z"/>',
  B:'<circle cx="20" cy="7" r="2.2"/><path d="M14 31 Q13 22 20 9.5 Q27 22 26 31 Z"/><path d="M22.5 14 L18 20" fill="none"/>',
  N:'<path d="M13 31 Q13 23 19 18.5 Q16 17.5 13 19.5 L10.5 15.5 Q15 8 22 8 Q29.5 10 28.5 20 L28 31 Z"/><circle cx="19.5" cy="12.5" r="1.3" class="aug"/>',
  Q:'<path d="M11 31 L9 13.5 L15 21 L20 9.5 L25 21 L31 13.5 L29 31 Z"/><circle cx="9" cy="12" r="2.2"/><circle cx="20" cy="8" r="2.2"/><circle cx="31" cy="12" r="2.2"/>',
  K:'<path d="M18.8 4 H21.2 V7.3 H24.6 V9.7 H21.2 V19 H18.8 V9.7 H15.4 V7.3 H18.8 Z"/><path d="M12 31 Q11 20 20 17 Q29 20 28 31 Z"/>'
};
function schFigur(pc){
  if(!pc||pc==='.')return '';
  const w=schIsW(pc),f=SCH_FORM[pc.toUpperCase()];
  return '<svg viewBox="0 0 40 40" class="schfig '+(w?'fw':'fb')+'" aria-label="'+SCH_GLYPH[pc]+'">'
    +f+'<rect x="10" y="31" width="20" height="4.5" rx="2"/></svg>';
}
const SCH_KJ=[[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
const schIsW=p=>p>='A'&&p<='Z';
function schHash(st){const s=st.bd+(st.w?'w':'b')+st.cr+st.ep;let h=0;
  for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;return h;}
function schKing(bd,w){return bd.indexOf(w?'K':'k');}
// Greift Seite byW das Feld sq an?
function schAtt(bd,sq,byW){
  const r=sq>>3,c=sq&7;
  const pr=byW?r+1:r-1,P=byW?'P':'p';        // Bauern schlagen zur gegnerischen Seite
  if(pr>=0&&pr<8){
    if(c>0&&bd[pr*8+c-1]===P)return true;
    if(c<7&&bd[pr*8+c+1]===P)return true;
  }
  const N=byW?'N':'n',K=byW?'K':'k';
  for(const[dr,dc]of SCH_NJ){const rr=r+dr,cc=c+dc;
    if(rr>=0&&rr<8&&cc>=0&&cc<8&&bd[rr*8+cc]===N)return true;}
  for(const[dr,dc]of SCH_KJ){const rr=r+dr,cc=c+dc;
    if(rr>=0&&rr<8&&cc>=0&&cc<8&&bd[rr*8+cc]===K)return true;}
  const RQ=byW?'RQ':'rq',BQ=byW?'BQ':'bq';
  const rays=[[[-1,0],[1,0],[0,-1],[0,1]],[[-1,-1],[-1,1],[1,-1],[1,1]]];
  for(let k=0;k<2;k++)for(const[dr,dc]of rays[k]){
    let rr=r+dr,cc=c+dc;
    while(rr>=0&&rr<8&&cc>=0&&cc<8){
      const p=bd[rr*8+cc];
      if(p!=='.'){if((k===0?RQ:BQ).includes(p))return true;break;}
      rr+=dr;cc+=dc;
    }}
  return false;
}
// Alle legalen Züge der Seite am Zug: [{f,t,p?}] — p = Umwandlungsfigur
function schGen(st){
  const bd=st.bd,w=st.w,out=[];
  const push=(f,t,p)=>{                       // Legal-Filter: eigener König nie im Schach
    const a=bd.split('');
    if(a[f].toUpperCase()==='P'&&t===st.ep&&a[t]==='.')a[t+(w?8:-8)]='.';   // en passant
    a[t]=p||a[f];a[f]='.';
    const nb=a.join('');
    if(!schAtt(nb,schKing(nb,w),!w))out.push(p?{f,t,p}:{f,t});
  };
  for(let f=0;f<64;f++){
    const pc=bd[f];
    if(pc==='.'||schIsW(pc)!==w)continue;
    const r=f>>3,c=f&7,u=pc.toUpperCase();
    if(u==='P'){
      const d=w?-8:8,startR=w?6:1,lastR=w?0:7;
      const promo=w?['Q','R','B','N']:['q','r','b','n'];
      if(bd[f+d]==='.'){
        if(((f+d)>>3)===lastR)promo.forEach(p=>push(f,f+d,p));
        else{push(f,f+d);
          if(r===startR&&bd[f+2*d]==='.')push(f,f+2*d);}
      }
      for(const dc of[-1,1]){
        const cc=c+dc;if(cc<0||cc>7)continue;
        const t=f+d+dc;
        if((bd[t]!=='.'&&schIsW(bd[t])!==w)||t===st.ep){
          if((t>>3)===lastR)promo.forEach(p=>push(f,t,p));
          else push(f,t);
        }
      }
    }else if(u==='N'||u==='K'){
      for(const[dr,dc]of(u==='N'?SCH_NJ:SCH_KJ)){
        const rr=r+dr,cc=c+dc;
        if(rr<0||rr>7||cc<0||cc>7)continue;
        const t=rr*8+cc;
        if(bd[t]==='.'||schIsW(bd[t])!==w)push(f,t);
      }
      if(u==='K'){                            // Rochade: frei + König nie durchs Schach
        const home=w?60:4,R=w?'R':'r';
        if(f===home&&!schAtt(bd,home,!w)){
          if(st.cr.includes(w?'K':'k')&&bd[home+3]===R
            &&bd[home+1]==='.'&&bd[home+2]==='.'
            &&!schAtt(bd,home+1,!w)&&!schAtt(bd,home+2,!w))out.push({f,t:home+2});
          if(st.cr.includes(w?'Q':'q')&&bd[home-4]===R
            &&bd[home-1]==='.'&&bd[home-2]==='.'&&bd[home-3]==='.'
            &&!schAtt(bd,home-1,!w)&&!schAtt(bd,home-2,!w))out.push({f,t:home-2});
        }
      }
    }else{
      const rays=u==='R'?[[-1,0],[1,0],[0,-1],[0,1]]
        :u==='B'?[[-1,-1],[-1,1],[1,-1],[1,1]]
        :[[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[-1,1],[1,-1],[1,1]];
      for(const[dr,dc]of rays){
        let rr=r+dr,cc=c+dc;
        while(rr>=0&&rr<8&&cc>=0&&cc<8){
          const t=rr*8+cc;
          if(bd[t]==='.')push(f,t);
          else{if(schIsW(bd[t])!==w)push(f,t);break;}
          rr+=dr;cc+=dc;
        }
      }
    }
  }
  return out;
}
// Zug anwenden → neuer Zustand (Uhr setzt der Aufrufer)
function schApply(st,m){
  const a=st.bd.split(''),w=st.w;
  const pc=a[m.f],u=pc.toUpperCase();
  let cap=a[m.t]!=='.',ep=-1,cr=st.cr;
  if(u==='P'&&m.t===st.ep&&a[m.t]==='.'){a[m.t+(w?8:-8)]='.';cap=true;}    // en passant
  if(u==='P'&&Math.abs(m.t-m.f)===16)ep=(m.f+m.t)/2;
  a[m.t]=m.p||pc;a[m.f]='.';
  if(u==='K'){
    cr=cr.replace(w?'K':'k','').replace(w?'Q':'q','');
    if(m.t-m.f===2){a[m.f+1]=a[m.f+3];a[m.f+3]='.';}                        // O-O
    if(m.f-m.t===2){a[m.f-1]=a[m.f-4];a[m.f-4]='.';}                        // O-O-O
  }
  for(const[sq,ch]of[[63,'K'],[56,'Q'],[7,'k'],[0,'q']])
    if(m.f===sq||m.t===sq)cr=cr.replace(ch,'');
  const nst={bd:a.join(''),w:!w,cr,ep,
    half:(u==='P'||cap)?0:st.half+1,
    full:st.full+(w?0:1),
    hist:st.hist.slice(),seq:st.seq+1,
    cw:st.cw,cb:st.cb,t:st.t,res:'',last:[m.f,m.t]};
  nst.hist.push(schHash(nst));
  return nst;
}
// Partie-Ende? '' = läuft. 'W#'/'B#' Matt (Gewinner) · Remis-Codes sonst.
function schEnd(st){
  if(schGen(st).length===0)
    return schAtt(st.bd,schKing(st.bd,st.w),!st.w)?(st.w?'B#':'W#'):'patt';
  const rest=st.bd.replace(/[.Kk]/g,'');
  if(rest===''||(rest.length===1&&'bBnN'.includes(rest)))return 'mat';
  if(st.half>=100)return '50';
  const h=st.hist[st.hist.length-1];
  if(st.hist.filter(x=>x===h).length>=3)return '3f';
  return '';
}

// ── Spiel-Objekt ─────────────────────────────────────────────
const SCH_MODES=[[0,'∞ Ohne Uhr'],[3,'⚡ 3 Minuten'],[5,'⏱ 5 Minuten'],[10,'🕰 10 Minuten']];
const gSchach={
  buehne:'brett',title:'♟️ Schach',usesReady:true,
  gen:0,ph:'mode',mode:null,myRdy:false,goDone:false,endShown:false,
  st:null,sel:-1,legal:[],pend:null,swap:undefined,whiteJid:'',raf:0,resignArm:0,
  stRecv:0,   // v13.4 (Codex 2.3): lokale Monoton-Marke des letzten Zustandsempfangs — Uhr misst NIE fremde Gerätestempel
  init(){
    // v10.5 MESSBEFUND: gen wurde LOKAL gezählt — nach Neuladen/Rejoin stand der
    // Mitspieler auf gen 1, der Host auf N, gOf() verwarf dessen g → „Host wählt
    // den Modus", obwohl längst gewählt. Jetzt: gen und Farben HOST-autoritativ.
    this.frisch();
    if(this.lead()){
      this.gen++;
      this.swap=this.swap===undefined?false:!this.swap; // Farben wechseln pro Partie
      const ids=duellIds();                            // v16.9: die zwei des Duells, nicht die ersten zwei im Raum
      this.whiteJid=(this.swap&&ids.length>1)?ids[1]:ids[0];
      this.bj=ids.find(j=>j!==this.whiteJid)||'';
    }else{this.gen=-1;this.whiteJid='';this.bj='';}     // kommt gleich vom Host-g
    const bo=$('sch-board');
    if(!bo.children.length)for(let i=0;i<64;i++){
      const d=document.createElement('div');d.dataset.i=i;
      d.onclick=()=>this.tap(parseInt(d.dataset.i));
      bo.appendChild(d);}
    brettTastatur(bo,8,'Schachbrett',i=>'Feld '+(i+1));   // v16.60 (U4)
    publishG(this.lead()
      ?{id:'schach',gen:this.gen,rdy:0,mode:null,st:null,wj:this.whiteJid,bj:this.bj,cs:this.startMarke()}
      :{id:'schach',gen:this.gen,rdy:0,mode:null,st:null});
    const mo=$('sch-mode');
    mo.innerHTML='';mo.style.display=this.lead()?'grid':'none';
    if(this.lead())SCH_MODES.forEach(([m,label])=>{
      const b=document.createElement('button');
      b.className='btn btn-ghost';b.style.padding='12px';b.style.fontSize='15px';
      b.textContent=label;b.onclick=()=>this.pickMode(m);
      mo.appendChild(b);});
    $('sch-msg').textContent=this.lead()?'Wähle den Modus.':nameOf(this.leadJid())+' wählt den Modus …';
    this.render();
    if(this.raf)cancelAnimationFrame(this.raf);
    const loop=()=>{this.tickClk();this.raf=requestAnimationFrame(loop);};
    this.raf=requestAnimationFrame(loop);
  },
  // Lokaler Neuanfang: Felder und Anzeige einer Partie, die noch nicht begonnen hat (aus init und beim Neustart des Leiters)
  frisch(){
    this.myRdy=false;this.goDone=false;this.endShown=false;
    this.st=null;this.sel=-1;this.legal=[];this.pend=null;this.resignArm=0;
    this.mode=null;this.ph='mode';
    ['sch-ready','sch-promo','sch-resign','sch-clocks'].forEach(id=>$(id).style.display='none');
    $('sch-resign').textContent='🏳 Aufgeben';
  },
  // Start-Marke der Partie, auf allen Geräten gleich: im Paarbetrieb die Generation des Paars, sonst die Nummer des Startbefehls
  startMarke(){return (typeof paarAktiv==='function'&&paarAktiv())?(paarGenAkt||0):(typeof spielStartSeq==='number'?spielStartSeq:0);},
  amW(){return myJid===this.whiteJid;},
  spieler(){return myJid===this.whiteJid||myJid===this.bj;},
  flip(i){return (this.amW()||!this.spieler())?i:63-i;},   // Schwarz sieht das Brett gedreht, Zuschauer von Weiß aus                   // Schwarz sieht das Brett gedreht
  gOf(jid){const g=jid===myJid?myG:players[jid];
    return (g&&g.id==='schach'&&g.gen===this.gen)?g:null;},
  // Stufe P: Im Paarbetrieb (und im Übungsspiel gegen den Bot) leitet der Chef des Paars, sonst wie bisher der Host
  lead(){return (typeof paarAktiv==='function'&&paarAktiv())?istChef():isHost;},
  leadJid(){return (typeof paarAktiv==='function'&&paarAktiv())?chefJid():'0';},
  hgRaw(){const g=this.lead()?myG:players[this.leadJid()];   // Leiter-g OHNE gen-Schranke
    return (g&&g.id==='schach')?g:null;},
  adopt(){                                             // v10.5: Host-Autorität übernehmen
    if(this.lead())return;
    const hg=this.hgRaw();if(!hg)return;
    // Der Leiter hat noch nicht neu begonnen: Sein Zustand stammt aus einer früheren Partie (Revanche, neue Runde, neues
    // Paar) und zählt nicht. Ein Leiter mit älterer Fassung trägt keine Marke; dort greift nur der Neuanfang darunter.
    if(hg.cs!=null&&hg.cs<this.startMarke())return;
    if(this.gen!==hg.gen){
      // Neue Partie des Leiters: alles Lokale der alten weg, auch eine schon übernommene Stellung
      if(this.ph!=='mode'||this.st){this.frisch();$('sch-msg').textContent=nameOf(this.leadJid())+' wählt den Modus …';this.render();}
      this.gen=hg.gen;this.myRdy=false;
      publishG({id:'schach',gen:this.gen,rdy:0,mode:null,st:null});
    }
    if(hg.wj&&(hg.wj!==this.whiteJid||(hg.bj||'')!==this.bj)){this.whiteJid=hg.wj;this.bj=hg.bj||'';this.render();}   // Farben: das Brett dreht sich mit
    if(hg.mode!=null&&this.ph==='mode'&&!hg.st){this.mode=hg.mode;this.enterReady();}
    // Stufe P: Start vom Chef des Paars. Er startet nur, wenn beide bereit waren; kommt sein Start in derselben
    // Lesung wie der Modus an, gilt er trotzdem (sonst wartete das Kind auf den nächsten Schnappschuss).
    if(hg.go!=null&&hg.go===hg.gen&&hg.gen===this.gen&&this.ph==='ready'&&!this.goDone&&!hg.st)this.onGo();
    if(hg.st&&this.ph!=='play'){                       // Rejoin in laufende Partie
      this.mode=hg.mode;this.ph='play';this.goDone=true;
      $('sch-mode').style.display='none';$('sch-ready').style.display='none';
      if(this.mode>0)$('sch-clocks').style.display='flex';
      $('sch-resign').style.display=(myJid===this.whiteJid||myJid===this.bj)?'block':'none';
      if(!this.st||hg.st.seq>this.st.seq){this.st=hg.st;this.stRecv=performance.now();}
      this.render();
    }
  },
  oppG(){const oj=duellGegner(myJid);return oj?this.gOf(oj):null;},
  // ── Modus (Host) → Bereit → go ──
  pickMode(m){
    if(!this.lead()||this.ph!=='mode')return;
    this.mode=m;publishG({...myG,mode:m});
    this.enterReady();
  },
  enterReady(){
    this.ph='ready';
    $('sch-mode').style.display='none';
    const lbl=SCH_MODES.find(x=>x[0]===this.mode);
    const sp=duellIds().includes(myJid);                // v16.9: Zuschauer werden nicht bereit
    $('sch-ready').style.display=sp?'block':'none';
    $('sch-msg').textContent=(lbl?lbl[1]:'')+(sp?'':', gleich geht es los …');
  },
  ready(){
    if(this.myRdy||this.ph!=='ready')return;
    this.myRdy=true;
    $('sch-ready').style.display='none';
    $('sch-msg').textContent='Warte auf die Gegenseite …';
    publishG({...myG,rdy:this.gen});
    this.checkRdy();
  },
  rdyOf(jid){
    if(jid===myJid)return this.myRdy;
    const g=this.gOf(jid);return !!(g&&g.rdy===this.gen);
  },
  checkRdy(){
    if(!this.lead()||this.goDone||this.mode==null)return;
    if(!duellIds().every(jid=>this.rdyOf(jid)))return;   // v16.9: nur die zwei des Duells
    // Stufe P: Start nur für dieses Paar (Zustand, kein Raum-Befehl). Erst starten, dann melden: beim Gastgeber ruft
    // publishG sofort onSnap → checkRdy auf; goDone verhindert so die Schleife.
    if(typeof paarAktiv==='function'&&paarAktiv()){const gen=this.gen;this.onGo();publishG({...myG,go:gen});}
    else publishCtrl({c:'go'});
  },
  onGo(){
    if(this.goDone)return;this.goDone=true;
    $('sch-ready').style.display='none';$('sch-msg').textContent='';
    runCountdown(()=>{if(game===gSchach)this.go();});
  },
  go(){
    this.ph='play';
    const m=this.mode||0;
    if(!this.st){                                       // eine schon übernommene Stellung bleibt (der Leiter war einen Moment früher)
      const st={bd:SCH_START,w:true,cr:'KQkq',ep:-1,half:0,full:1,seq:1,
        cw:m*60000,cb:m*60000,t:now(),res:'',last:null,hist:[]};
      st.hist=[schHash(st)];
      this.st=st;this.stRecv=performance.now();         // beide bauen identisch
    }
    if(m>0)$('sch-clocks').style.display='flex';
    $('sch-resign').style.display=duellIds().includes(myJid)?'block':'none';   // v16.9
    this.render();
  },
  // ── Eingabe ──
  tap(di){
    if(this.ph!=='play'||!this.st||this.st.res||this.pend)return;
    if(myJid!==this.whiteJid&&myJid!==this.bj)return;   // v10.5: Zuschauer ziehen nie
    if(this.st.w!==this.amW())return;                   // nicht am Zug
    const sq=this.flip(di);
    if(this.sel>=0){
      const ms=this.legal.filter(x=>x.t===sq);
      if(ms.length>1){this.pend=ms;this.showPromo();return;}   // Umwandlung wählen
      if(ms.length===1){this.doMove(ms[0]);return;}
    }
    const pc=this.st.bd[sq];
    if(pc!=='.'&&schIsW(pc)===this.st.w){
      this.sel=sq;this.legal=schGen(this.st).filter(x=>x.f===sq);
    }else{this.sel=-1;this.legal=[];}
    this.render();
  },
  showPromo(){
    const pr=$('sch-promo');pr.innerHTML='';pr.style.display='flex';
    this.pend.forEach(m=>{
      const b=document.createElement('button');
      b.className='btn btn-a';
      b.style.cssText='width:64px;padding:10px;font-size:30px;line-height:1';
      b.innerHTML=schFigur(m.p);                       // v16.2 R2: gezeichnete Figur
      b.onclick=()=>{pr.style.display='none';this.doMove(m);};
      pr.appendChild(b);});
  },
  doMove(m){
    // v13.4 (Codex 2.3): eigene Zugzeit LOKAL-monoton messen — now()-st.t verglich
    // zwei Geräteuhren; Minuten Drift verschenkten oder schenkten Bedenkzeit.
    const el=Math.max(0,performance.now()-(this.stRecv||performance.now()));
    const nst=schApply(this.st,m);
    if(this.mode>0){
      if(this.st.w)nst.cw=Math.max(0,this.st.cw-el);
      else nst.cb=Math.max(0,this.st.cb-el);
    }
    nst.t=now();
    nst.res=schEnd(nst);
    this.st=nst;this.stRecv=performance.now();this.sel=-1;this.legal=[];this.pend=null;
    publishG({...myG,st:this.st});
    this.render();this.finish();
  },
  resign(){
    if(this.ph!=='play'||!this.st||this.st.res)return;
    if(myJid!==this.whiteJid&&myJid!==this.bj)return;   // v10.5: Zuschauer
    if(now()-this.resignArm>3000){                      // Zweitklick-Sicherung
      this.resignArm=now();
      $('sch-resign').textContent='Wirklich aufgeben?';
      setTimeout(()=>{if(!this.st||!this.st.res)$('sch-resign').textContent='🏳 Aufgeben';},3000);
      return;
    }
    this.st={...this.st,seq:this.st.seq+1,res:this.amW()?'aB':'aW'};
    publishG({...myG,st:this.st});
    this.render();this.finish();
  },
  // ── Uhr: nur die EIGENE Zeit auf dem EIGENEN Gerät reklamieren ──
  tickClk(){
    if(this.ph!=='play'||!this.st||!this.mode)return;
    const st=this.st,run=!st.res;
    const el=run?Math.max(0,performance.now()-(this.stRecv||performance.now())):0;   // v13.4: lokale Monoton-Zeit
    const cw=st.w&&run?Math.max(0,st.cw-el):st.cw;
    const cb=!st.w&&run?Math.max(0,st.cb-el):st.cb;
    const fm=ms=>{const s=Math.ceil(ms/1000);
      return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');};
    const eW=$('sch-clkw'),eB=$('sch-clkb');
    eW.textContent='♔︎ '+(this.whiteJid===myJid?'Du':nameOf(this.whiteJid))+' '+fm(cw);
    eB.textContent='♚︎ '+(this.bj===myJid?'Du':nameOf(this.bj))+' '+fm(cb);
    eW.classList.toggle('clk-on',run&&st.w);eB.classList.toggle('clk-on',run&&!st.w);
    if(run&&(myJid===this.whiteJid||myJid===this.bj)
      &&st.w===this.amW()&&(this.amW()?cw:cb)<=0){      // eigene Zeit abgelaufen
      this.st={...st,cw,cb,seq:st.seq+1,res:this.amW()?'tB':'tW'};
      publishG({...myG,st:this.st});
      this.render();this.finish();
    }
  },
  oppJid(){return duellGegner(myJid)||'';},
  // ── Anzeige ──
  render(){
    const bo=$('sch-board');
    if(!bo.children.length)return;
    const st=this.st;
    const chkSq=st&&!st.res&&schAtt(st.bd,schKing(st.bd,st.w),!st.w)?schKing(st.bd,st.w):-1;
    // v16.2: Zug hörbar (eigener wie fremder) — Schlagen klingt härter, Schach warnt
    if(st){const sig=String(st.bd);
      if(this._sig&&sig!==this._sig){
        const vorher=(this._sig.match(/[^.]/g)||[]).length,nachher=(sig.match(/[^.]/g)||[]).length;
        if(chkSq>=0)Klang.treffer(780);else if(nachher<vorher)Klang.treffer(420);else Klang.zug();
        if(chkSq>=0||nachher<vorher)BotFig.punkt(st.w?this.bj:this.whiteJid);}
      this._sig=sig;}
    for(let di=0;di<64;di++){
      const sq=this.flip(di),cell=bo.children[di];
      const r=sq>>3,c=sq&7;
      let cls=((r+c)%2===0)?'sqL':'sqD';
      const pc=st?st.bd[sq]:'.';
      if(cell._pc!==pc){cell.innerHTML=schFigur(pc);cell._pc=pc;}   // v16.2 R2: SVG nur bei Wechsel neu
      if(pc!=='.')cls+=schIsW(pc)?' pw':' pb';
      if(st&&st.last&&(st.last[0]===sq||st.last[1]===sq))cls+=' sq-last';
      if(sq===chkSq)cls+=' sq-chk';
      if(sq===this.sel)cls+=' sq-sel';
      else if(this.legal.some(m=>m.t===sq))cls+=(pc!=='.'||(st&&sq===st.ep&&st.bd[this.sel]&&st.bd[this.sel].toUpperCase()==='P'))?' sq-cap':' sq-can';
      cell.className=cls;
    }
    if(st&&this.ph==='play'){
      const chk=chkSq>=0?' — Schach!':'';
      const mine=(myJid===this.whiteJid||myJid===this.bj)&&st.w===this.amW();
      $('sch-msg').textContent=st.res?'':
        (mine?'Du bist am Zug'+chk
          :(st.w?nameOf(this.whiteJid):(this.bj?nameOf(this.bj):'…'))+' ist am Zug'+chk);
      if(st.res)$('sch-resign').style.display='none';
    }
  },
  finish(){
    const st=this.st;
    if(!st||!st.res||this.endShown)return;
    this.endShown=true;
    const R=st.res;
    const winW=R==='W#'||R==='tW'||R==='aW';
    const winB=R==='B#'||R==='tB'||R==='aB';
    const reason={'W#':'Schachmatt','B#':'Schachmatt','tW':'Zeit abgelaufen','tB':'Zeit abgelaufen',
      'aW':'Aufgabe','aB':'Aufgabe','patt':'Patt','mat':'Zu wenig Material',
      '50':'50-Züge-Regel','3f':'Dreifache Stellungswiederholung'}[R]||'';
    const sieger=winW?this.whiteJid:winB?(this.bj||duellGegner(this.whiteJid)):null;
    duellEnde(sieger);                                  // v16.9 Raum-Turnier
    // v12.7 (Zero-Fund): erst die Stellung atmen lassen — das Matt ist der Moment
    setTimeout(()=>{
      if(game!==gSchach)return;
      if(winW||winB){
        const wj=sieger;
        const iWin=wj===myJid;
        showOverlay(iWin?'🏆 Du gewinnst!':'✨ '+nameOf(wj)+' gewinnt!',reason,'🔁 Revanche!');
      }else showOverlay('🤝 Remis!',reason,'🔁 Revanche!');
    },1500);
  },
  onSnap(){
    this.adopt();
    this.checkRdy();
    let best=null;                                     // v10.5: neuesten Stand ALLER nehmen
    ((typeof paarAktiv==='function'&&paarAktiv())?duellIds().map(j=>[j]):roster).forEach(([jid])=>{const g=this.gOf(jid);   // Stufe P: nur das eigene Paar (andere Paare haben eigene Bretter)
      if(g&&g.st&&(!best||this.neuer(g.st,best)))best=g.st;});
    if(best&&(!this.st||this.neuer(best,this.st))){
      this.st=best;this.stRecv=performance.now();this.sel=-1;this.legal=[];this.pend=null;
      $('sch-promo').style.display='none';
      this.render();this.finish();
    }
    // Die neueste bekannte Stellung steht auch im eigenen Zustand. Sonst läge der letzte Zug nur beim Ziehenden,
    // und wer nach dem eigenen Zug neu lädt, käme mit der Stellung davor zurück (beide wären „am Zug“).
    if(this.st&&this.ph==='play'&&(this.spieler()||this.lead())&&myG&&myG.id==='schach'&&myG.gen===this.gen
      &&(!myG.st||this.neuer(this.st,myG.st)))publishG({...myG,st:this.st});
  },
  // Welche Stellung gilt? Die mit der höheren seq; bei gleicher seq das Partie-Ende (Aufgabe oder Zeit kreuzt einen Zug)
  neuer(a,b){return a.seq>b.seq||(a.seq===b.seq&&!!a.res&&!b.res);},
  onLeave(){/* Kern schickt bei <2 Spielern ohnehin zurück ins Menü */},
  destroy(){
    if(this.raf)cancelAnimationFrame(this.raf);this.raf=0;
    ['sch-mode','sch-ready','sch-promo','sch-resign','sch-clocks'].forEach(id=>$(id).style.display='none');
  }
};
$('sch-ready').onclick=()=>gSchach.ready();
$('sch-resign').onclick=()=>gSchach.resign();

registerGame('schach',gSchach);
