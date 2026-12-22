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
  P:'<circle cx="22.5" cy="13.5" r="5.6"/><path d="M17 20 H28 L25.8 23.2 Q26.2 30 31 34 H14 Q18.8 30 19.2 23.2 Z"/>',
  R:'<path d="M12 9 h5 v4 h3.4 v-4 h4.2 v4 H28 v-4 h5 v9 l-3.4 3 v9.5 l2.9 3.5 H12.5 l2.9 -3.5 V21 L12 18 Z"/><path d="M15.6 21.2 H29.4" fill="none"/>',
  B:'<circle cx="22.5" cy="7.6" r="2.6"/><path d="M22.5 10.8 C31.5 17 32 24.5 27 28.4 L29.6 34 H15.4 L18 28.4 C13 24.5 13.5 17 22.5 10.8 Z"/><path d="M25.6 16.4 L20.6 22.4 M18 28.4 H27" fill="none"/>',
  N:'<path d="M14 34 C14 27.5 20.4 25.6 20.6 20.8 C17.6 21.6 16 24.6 13.2 24.2 C10.4 23.8 9.8 20.8 11.2 18.8 C13.6 15.4 14.2 12 18.2 10 L18.8 5.8 L22.8 8.8 C30 9.4 34.4 15.6 33.4 24 C33 28 32 31 32 34 Z"/><path d="M26.4 12.6 C30 15.8 30.6 20.4 29.8 25.6" fill="none"/><circle cx="18.4" cy="14.6" r="1.5" class="aug"/>',
  Q:'<path d="M13.4 34 L9.2 15.6 L16 23 L18 11.4 L22.5 21.4 L27 11.4 L29 23 L35.8 15.6 L31.6 34 Z"/><circle cx="8.8" cy="13.4" r="2.5"/><circle cx="17.8" cy="8.9" r="2.5"/><circle cx="27.2" cy="8.9" r="2.5"/><circle cx="36.2" cy="13.4" r="2.5"/><path d="M14.2 29.6 H30.8" fill="none"/>',
  K:'<path d="M20.9 3.6 H24.1 V6.6 H27.1 V9.8 H24.1 V14.5 H20.9 V9.8 H17.9 V6.6 H20.9 Z"/><path d="M22.5 13.8 C30.5 13.4 36 17.6 34.4 24 C33.6 27.6 31.8 30 31.4 34 H13.6 C13.2 30 11.4 27.6 10.6 24 C9 17.6 14.5 13.4 22.5 13.8 Z"/><path d="M14 29.6 H31 M22.5 17.6 V25.6 M18.6 21 H26.4" fill="none"/>'
};
function schFigur(pc){
  if(!pc||pc==='.')return '';
  const w=schIsW(pc),f=SCH_FORM[pc.toUpperCase()];
  return '<svg viewBox="3.2 2 38.6 38.6" class="schfig '+(w?'fw':'fb')+'" aria-label="'+SCH_GLYPH[pc]+'">'
    +f+'<rect x="10.5" y="34" width="24" height="5.2" rx="2"/></svg>';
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
function schGen(st,auchGefesselt){               // auchGefesselt: ohne Prüfung des eigenen Königs (nur für den Hinweis am Brett)
  const bd=st.bd,w=st.w,out=[];
  const push=(f,t,p)=>{                       // Legal-Filter: eigener König nie im Schach
    const a=bd.split('');
    if(a[f].toUpperCase()==='P'&&t===st.ep&&a[t]==='.')a[t+(w?8:-8)]='.';   // en passant
    a[t]=p||a[f];a[f]='.';
    const nb=a.join('');
    if(auchGefesselt||!schAtt(nb,schKing(nb,w),!w))out.push(p?{f,t,p}:{f,t});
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
  // en passant gilt nur, wenn ein gegnerischer Bauer daneben steht. Sonst zählte dieselbe Stellung bei der Wiederholung als neu.
  if(u==='P'&&Math.abs(m.t-m.f)===16){const g=w?'p':'P',c=m.t&7;if((c>0&&a[m.t-1]===g)||(c<7&&a[m.t+1]===g))ep=(m.f+m.t)/2;}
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
    hist:(u==='P'||cap)?[]:st.hist.slice(),seq:st.seq+1,   // nach Bauernzug oder Schlagen kehrt keine frühere Stellung wieder
    cw:st.cw,cb:st.cb,t:st.t,res:'',last:[m.f,m.t]};
  nst.hist.push(schHash(nst));
  return nst;
}
// Kann keine Seite mehr mattsetzen? König allein, eine Leichtfigur, oder nur Läufer auf Feldern einer Farbe
function schZuWenig(bd){
  const rest=bd.replace(/[.Kk]/g,'');
  if(rest===''||(rest.length===1&&'bBnN'.includes(rest)))return true;
  if(/[^bB]/.test(rest))return false;
  let farben=0;for(let i=0;i<64;i++)if(bd[i]==='b'||bd[i]==='B')farben|=1<<(((i>>3)+i)&1);
  return farben!==3;
}
// Zeit abgelaufen (weiss: Weiß hat keine mehr): Hat der andere nur noch den König, ist es Remis
function schZeitEnde(bd,weiss){const nackt=!(weiss?/[qrbnp]/:/[QRBNP]/).test(bd);return nackt?'mat':(weiss?'tB':'tW');}
const SCH_FELD=i=>'abcdefgh'[i&7]+(8-(i>>3));
const SCH_NAME={P:'Bauer',N:'Springer',B:'Läufer',R:'Turm',Q:'Dame',K:'König'};
// Zug in deutscher Kurzschrift: Sf3, exd5, 0-0, e8D#, Tad1
function schNotiz(st,m,nst){
  const B={N:'S',B:'L',R:'T',Q:'D',K:'K'},u=st.bd[m.f].toUpperCase(),bauer=u==='P',schlag=st.bd[m.t]!=='.'||(bauer&&(m.f&7)!==(m.t&7));
  let s;
  if(u==='K'&&Math.abs(m.t-m.f)===2)s=m.t>m.f?'0-0':'0-0-0';
  else if(bauer)s=(schlag?'abcdefgh'[m.f&7]+'x':'')+SCH_FELD(m.t)+(m.p?B[m.p.toUpperCase()]:'');
  else{const a=schGen(st).filter(x=>x.t===m.t&&x.f!==m.f&&st.bd[x.f]===st.bd[m.f]);
    const von=!a.length?'':!a.some(x=>(x.f&7)===(m.f&7))?'abcdefgh'[m.f&7]:!a.some(x=>(x.f>>3)===(m.f>>3))?String(8-(m.f>>3)):SCH_FELD(m.f);
    s=B[u]+von+(schlag?'x':'')+SCH_FELD(m.t);}
  return s+(schAtt(nst.bd,schKing(nst.bd,nst.w),!nst.w)?(schGen(nst).length?'+':'#'):'');
}
// Fremder Zustand ohne Zugliste (Gerät mit älterer Fassung): den einen neuen Zug aus der eigenen Stellung nachtragen
function schListe(alt,neu){
  if(neu.zl!=null||!alt)return neu;
  if(neu.seq===alt.seq+1&&neu.last&&!neu.res.startsWith('a')&&alt.w!==neu.w){
    const m=schGen(alt).find(x=>x.f===neu.last[0]&&x.t===neu.last[1]&&schApply(alt,x).bd===neu.bd);
    if(m)return {...neu,zl:(alt.zl?alt.zl+' ':'')+schNotiz(alt,m,neu)};}
  return {...neu,zl:neu.bd===alt.bd?alt.zl:undefined};
}
// Ganzer Zug mit Uhr, Ende und Zugliste (Kind und Bot nehmen denselben Weg)
function schZug(st,m,ms){
  const nst=schApply(st,m);
  if(st.w)nst.cw=Math.max(0,st.cw-ms);else nst.cb=Math.max(0,st.cb-ms);
  nst.t=now();nst.res=schEnd(nst);
  if(st.zl!=null)nst.zl=(st.zl?st.zl+' ':'')+schNotiz(st,m,nst);
  return nst;
}
// Was hat jede Seite verloren? {w:'PPN',b:'p',plus} plus = Vorsprung von Weiß in Bauern (Umwandlung mitgerechnet)
function schVerlust(bd){
  const n={};for(const c of bd)n[c]=(n[c]||0)+1;
  const soll={Q:1,R:2,B:2,N:2},wert={P:1,N:3,B:3,R:5,Q:9},o={w:'',b:'',plus:0};
  for(const s of ['w','b']){const k=c=>s==='w'?c:c.toLowerCase();let um=0,z='';
    for(const c in soll){const d=(n[k(c)]||0)-soll[c];if(d>0)um+=d;else z+=k(c).repeat(-d);}
    o[s]=z+k('P').repeat(Math.max(0,8-(n[k('P')]||0)-um));
    for(const c in wert)o.plus+=(s==='w'?1:-1)*wert[c]*(n[k(c)]||0);}
  return o;
}
// Partie-Ende? '' = läuft. 'W#'/'B#' Matt (Gewinner) · Remis-Codes sonst.
function schEnd(st){
  if(schGen(st).length===0)
    return schAtt(st.bd,schKing(st.bd,st.w),!st.w)?(st.w?'B#':'W#'):'patt';
  if(schZuWenig(st.bd))return 'mat';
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
  zieh:null,hinBis:0,weg:0,tickT:0,wachT:0,fehltT:0,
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
    this.ziehen(bo);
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
    this.st=null;this.sel=-1;this.legal=[];this.pend=null;this.resignArm=0;this._sig=null;this.hinBis=0;this.weg=0;
    this.mode=null;this.ph='mode';
    ['sch-ready','sch-promo','sch-resign','sch-clocks','sch-zuege','sch-ruf'].forEach(id=>$(id).style.display='none');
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
      this.leisten();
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
    $('sch-msg').textContent=(lbl?lbl[1].replace(/^\S+ /,''):'')+(sp?'. Du spielst '+(this.amW()?'Weiß und beginnst.':'Orange. '+nameOf(this.whiteJid)+' beginnt.'):', gleich geht es los …');
    this.render();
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
        cw:m*60000,cb:m*60000,t:now(),res:'',last:null,hist:[],zl:''};
      st.hist=[schHash(st)];
      this.st=st;this.stRecv=performance.now();         // beide bauen identisch
    }
    this.leisten();
    $('sch-resign').style.display=duellIds().includes(myJid)?'block':'none';   // v16.9
    this.render();
  },
  leisten(){$('sch-clocks').style.display='contents';$('sch-zuege').style.display='';$('g-schach').classList.toggle('mituhr',this.mode>0);},
  hinweis(text){$('sch-msg').textContent=text;this.hinBis=performance.now()+2600;},
  // ── Eingabe ──
  dran(){return this.ph==='play'&&!!this.st&&!this.st.res&&this.spieler()&&this.st.w===this.amW();},
  waehle(sq){
    this.sel=sq;this.legal=schGen(this.st).filter(x=>x.f===sq);
    if(this.legal.length)return true;
    // Warum geht nichts? Schach, Fesselung oder verstellt. Der Grund steht da, die Figur schüttelt sich.
    const k=schKing(this.st.bd,this.st.w),schach=schAtt(this.st.bd,k,!this.st.w),fessel=schGen(this.st,true).some(x=>x.f===sq);
    this.hinweis(schach?'Dein König steht im Schach. Hilf ihm!':sq===k&&fessel?'Dort würde dein König geschlagen.':fessel?'Diese Figur schützt deinen König. Sie muss bleiben.':'Diese Figur ist eingesperrt.');
    this.sel=-1;Klang.daneben();this.render();this.wackle(sq);if(schach)this.wackle(k);
    return false;
  },
  wackle(sq){const c=$('sch-board').children[this.flip(sq)],s=c&&c.querySelector('.schfig');
    if(s&&s.animate)s.animate([0,-6,6,-4,4,0].map(x=>({transform:'translateX('+x+'%)'})),{duration:300});},
  promoZu(){this.pend=null;$('sch-promo').style.display='none';},
  tap(di){
    if(this.ph!=='play'||!this.st||this.st.res)return;
    if(!this.spieler())return;                          // v10.5: Zuschauer ziehen nie
    if(this.st.w!==this.amW()){this.hinweis(nameOf(this.oppVon())+' ist noch dran.');return;}
    if(this.pend){this.promoZu();this.sel=-1;this.legal=[];this.render();return;}   // Tipp daneben: Umwandlung doch nicht
    const sq=this.flip(di);
    if(this.sel>=0&&this.zieheNach(sq,false))return;
    const pc=this.st.bd[sq],vorher=this.sel;
    if(pc!=='.'&&schIsW(pc)===this.st.w&&sq!==vorher){if(!this.waehle(sq))return;Klang.tipp();}
    else{this.sel=-1;this.legal=[];}
    this.render();
  },
  zieheNach(sq,gezogen){                                // Ziel gültig? Dann ziehen (oder die Umwandlung fragen)
    const ms=this.legal.filter(x=>x.t===sq);
    if(!ms.length)return false;
    this.schnell=gezogen;                               // mit dem Finger geführt: nicht noch einmal gleiten lassen
    if(ms.length>1){this.pend=ms;this.showPromo();this.render();}else this.doMove(ms[0]);
    return true;
  },
  // Figur mit dem Finger oder der Maus ziehen. Ein kurzer Tipp bleibt ein Tipp (click am Feld).
  ziehen(bo){
    if(bo._zieh||!bo.addEventListener)return;bo._zieh=true;
    const feld=e=>{const r=bo.getBoundingClientRect(),c=Math.floor((e.clientX-r.left)/r.width*8),z=Math.floor((e.clientY-r.top)/r.height*8);
      return c<0||c>7||z<0||z>7?-1:z*8+c;};
    const ende=()=>{const Z=this.zieh;if(!Z)return;this.zieh=null;if(Z.svg)Z.svg.style.cssText='';if(Z.cell)Z.cell.classList.remove('sq-zieh');};
    bo.addEventListener('pointerdown',e=>{
      if(this.zieh||e.button>0||!this.dran()||this.pend)return;
      const di=feld(e);if(di<0)return;const sq=this.flip(di),pc=this.st.bd[sq];
      if(pc==='.'||schIsW(pc)!==this.st.w)return;
      this.zieh={id:e.pointerId,di,sq,x:e.clientX,y:e.clientY,svg:null,cell:null};});
    addEventListener('pointermove',e=>{const Z=this.zieh;if(!Z||e.pointerId!==Z.id)return;
      if(game!==gSchach||!this.dran()){ende();return;}
      const dx=e.clientX-Z.x,dy=e.clientY-Z.y;
      if(!Z.cell){if(dx*dx+dy*dy<81)return;
        if(this.sel!==Z.sq&&!this.waehle(Z.sq)){this.zieh=null;return;}
        this.render();Z.cell=bo.children[Z.di];Z.svg=Z.cell.querySelector('.schfig');Z.cell.classList.add('sq-zieh');}
      if(Z.svg)Z.svg.style.transform='translate('+dx+'px,'+dy+'px) scale(1.25)';
      const t=feld(e);if(t!==Z.ueber){const C=bo.children;if(Z.ueber>=0)C[Z.ueber].classList.remove('sq-ueber');Z.ueber=t;
        if(t>=0&&this.legal.some(m=>m.t===this.flip(t)))C[t].classList.add('sq-ueber');}});
    const los=e=>{const Z=this.zieh;if(!Z||e.pointerId!==Z.id)return;const war=!!Z.cell,di=e.type==='pointerup'?feld(e):-1;ende();
      if(Z.ueber>=0)bo.children[Z.ueber].classList.remove('sq-ueber');
      if(war&&this.dran()&&di>=0&&di!==Z.di&&!this.zieheNach(this.flip(di),true))Klang.daneben();};
    addEventListener('pointerup',los);addEventListener('pointercancel',los);
  },
  showPromo(){
    const pr=$('sch-promo');pr.innerHTML='';pr.style.display='flex';
    this.pend.forEach(m=>{
      const b=document.createElement('button');
      b.className='btn btn-ghost schwahl';
      b.innerHTML=schFigur(m.p)+'<span>'+SCH_NAME[m.p.toUpperCase()]+'</span>';
      b.onclick=()=>{this.promoZu();if(this.dran())this.doMove(m);};
      pr.appendChild(b);});
  },
  doMove(m){
    // v13.4 (Codex 2.3): eigene Zugzeit LOKAL-monoton messen — now()-st.t verglich
    // zwei Geräteuhren; Minuten Drift verschenkten oder schenkten Bedenkzeit.
    const el=Math.max(0,performance.now()-(this.stRecv||performance.now()));
    this.st=schZug(this.st,m,this.mode>0?el:0);
    this.stRecv=performance.now();this.sel=-1;this.legal=[];this.pend=null;this.hinBis=0;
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
  // ── Uhr: Die eigene Zeit meldet das eigene Gerät. Schweigt das andere (Tasche, gesperrter Bildschirm), endet die
  // Partie acht Sekunden nach dessen Null trotzdem; ein Zug, der noch unterwegs war, hat bis dahin Zeit (ruhiger Weg gemessen:
  // hin und zurück bis 3,6 s). Hat das eigene Gerät geschlafen, beginnen die acht Sekunden neu. ──
  tickClk(){
    const jetzt=performance.now();
    if(jetzt-(this.tickT||0)>1000)this.wachT=jetzt;
    this.tickT=jetzt;
    if(jetzt-(this.fehltT||0)>500){this.fehltT=jetzt;this.fehlt();}
    if(this.ph!=='play'||!this.st)return;
    if(this.hinBis&&performance.now()>this.hinBis){this.hinBis=0;this.text();}
    if(!this.mode)return;
    const st=this.st,run=!st.res;
    const el=run?Math.max(0,performance.now()-(this.stRecv||performance.now())):0;   // v13.4: lokale Monoton-Zeit
    const cw=st.w&&run?Math.max(0,st.cw-el):st.cw;
    const cb=!st.w&&run?Math.max(0,st.cb-el):st.cb;
    const uhr=(id,ms,an)=>{const s=Math.ceil(ms/1000),t=Math.floor(s/60)+':'+String(s%60).padStart(2,'0'),e=$(id);
      if(e._t===t)return;e._t=t;e.textContent=t;e.classList.toggle('knapp',ms<=20000);
      if(an&&run&&s>0&&s<=10&&this.dran())Klang.countdown(false);};
    uhr('sch-zeitw',cw,st.w);uhr('sch-zeitb',cb,!st.w);
    if(run&&this.spieler()){
      const mein=st.w===this.amW(),rest=st.w?cw:cb,alt=el-(st.w?st.cw:st.cb);
      if(rest<=0&&(mein||(alt>8000&&jetzt-this.wachT>8000))){
        this.st={...st,cw,cb,seq:st.seq+1,res:schZeitEnde(st.bd,st.w)};
        this.sel=-1;this.legal=[];this.promoZu();
        publishG({...myG,st:this.st});
        this.render();this.finish();
      }}
  },
  // Ein Spieler fehlt im Raum (drei oder mehr Kinder; zu zweit führt der Kern ins Menü). Er kann wiederkommen: Dann geht es weiter.
  fehlt(){
    if(this.ph!=='play'||!this.st||this.st.res||(typeof paarAktiv==='function'&&paarAktiv()))return;
    const ids=orderIds(),wer=[this.whiteJid,this.bj].find(j=>j&&!ids.includes(j)),t=performance.now();
    if(!wer){if(this.weg===-1)$('overlay').classList.remove('active');this.weg=0;return;}
    if(!this.weg)this.weg=t;
    else if(this.weg>0&&t-this.weg>4000){this.weg=-1;
      showOverlay('✨ Spiel beendet',this.spieler()?'Dein Gegner hat den Raum verlassen.':'Ein Spieler hat den Raum verlassen.','🔁 Revanche!');}
  },
  oppJid(){return duellGegner(myJid)||'';},
  oppVon(){return this.amW()?this.bj:this.whiteJid;},
  // ── Anzeige ──
  render(){
    const bo=$('sch-board');
    if(!bo.children.length)return;
    const st=this.st,bd=st?st.bd:SCH_START;             // vor dem Start steht die Grundstellung da
    const chkSq=st&&!st.res&&schAtt(bd,schKing(bd,st.w),!st.w)?schKing(bd,st.w):-1;
    const neu=!!st&&this._sig!=null&&bd!==this._sig,schlag=neu&&(this._sig.match(/[^.]/g)||[]).length>(bd.match(/[^.]/g)||[]).length;
    // v16.2: Zug hörbar (eigener wie fremder) — Schlagen klingt härter, Schach warnt
    if(neu){
      if(chkSq>=0)Klang.treffer(780);else if(schlag)Klang.treffer(420);else Klang.zug();
      if(chkSq>=0||schlag)BotFig.punkt(st.w?this.bj:this.whiteJid);}
    if(st)this._sig=bd;
    const R=st&&st.res||'',verl=/^[Wat]./.test(R)||R==='B#'?(R==='W#'||R==='tW'||R==='aW'?schKing(bd,false):schKing(bd,true)):-1;
    const F={K:'König',Q:'Dame',R:'Turm',B:'Läufer',N:'Springer',P:'Bauer'};
    for(let di=0;di<64;di++){
      const sq=this.flip(di),cell=bo.children[di];
      const r=sq>>3,c=sq&7;
      let cls=((r+c)%2===0)?'sqL':'sqD';
      const pc=bd[sq];
      if(cell._pc!==pc||cell._sq!==sq){cell.innerHTML=schFigur(pc)+((di&7)===0?'<small>'+(8-r)+'</small>':'');cell._pc=pc;}   // v16.2 R2: SVG nur bei Wechsel neu
      if(pc!=='.')cls+=schIsW(pc)?' pw':' pb';
      if(st&&st.last&&(st.last[0]===sq||st.last[1]===sq))cls+=' sq-last';
      if(sq===chkSq)cls+=' sq-chk';
      if(sq===verl)cls+=' sq-matt';
      if(sq===this.sel)cls+=' sq-sel';
      else if(this.legal.some(m=>m.t===sq))cls+=(pc!=='.'||(st&&sq===st.ep&&bd[this.sel]&&bd[this.sel].toUpperCase()==='P'))?' sq-cap':' sq-can';
      if(cell.className!==cls)cell.className=cls;
      if(cell._sq!==sq||cell._apc!==pc){cell._sq=sq;cell._apc=pc;
        if(cell.setAttribute)cell.setAttribute('aria-label',SCH_FELD(sq)+(pc==='.'?'':', '+F[pc.toUpperCase()]+(schIsW(pc)?' Weiß':' Orange')));
        cell.dataset.l=di>55?'abcdefgh'[c]:'';}
    }
    if(neu&&st.last){
      if(!this.schnell){this.gleite(st.last[0],st.last[1]);
        if(bd[st.last[1]].toUpperCase()==='K'&&Math.abs(st.last[1]-st.last[0])===2)   // Rochade: der Turm geht mit
          st.last[1]>st.last[0]?this.gleite(st.last[0]+3,st.last[0]+1):this.gleite(st.last[0]-4,st.last[0]-1);}
      if(schlag)this.blitz(st.last[1]);
      if(chkSq>=0)this.ruf('Schach!');
      this.schnell=false;}
    if(neu&&R)this.ruf(R.endsWith('#')?'Schachmatt!':R[0]==='a'||R[0]==='t'?'':'Remis');
    this.karten();
    if(st&&this.ph==='play'&&!this.hinBis)this.text();
    if(R)$('sch-resign').style.display='none';
  },
  text(){
    const st=this.st;if(!st)return;
    const chk=!st.res&&schAtt(st.bd,schKing(st.bd,st.w),!st.w),n=nameOf(st.w?this.whiteJid:this.bj);
    $('sch-msg').textContent=st.res?'':this.dran()?(chk?'Schach! Rette deinen König.':'Du bist am Zug')
      :(this.spieler()?n+' denkt nach …':n+' ist am Zug')+(chk?' Schach!':'');
  },
  // Eine Figur gleitet von ihrem alten Feld auf das neue
  gleite(von,nach){
    const bo=$('sch-board'),a=this.flip(von),b=this.flip(nach),c=bo.children[b],s=c&&c.querySelector&&c.querySelector('.schfig');
    if(!s||!s.animate||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
    const w=c.offsetWidth,dx=((a&7)-(b&7))*w,dy=((a>>3)-(b>>3))*w;
    c.style.zIndex=3;
    s.animate([{transform:'translate('+dx+'px,'+dy+'px)'},{transform:'none'}],{duration:220,easing:'cubic-bezier(.3,.7,.3,1)'}).onfinish=()=>{c.style.zIndex='';};
  },
  blitz(sq){const c=$('sch-board').children[this.flip(sq)];if(!c||!c.animate)return;
    c.animate([{backgroundColor:'#ffd166'},{backgroundColor:'#ff8a5f',offset:.4},{}],{duration:520,delay:120});},
  ruf(text){const e=$('sch-ruf');if(!text||!e.animate)return;e.textContent=text;e.style.display='';clearTimeout(this.rufT);
    e.animate([{opacity:0,scale:.6},{opacity:1,scale:1.08,offset:.18},{opacity:1,scale:1,offset:.7},{opacity:0,scale:1}],{duration:1150});
    this.rufT=setTimeout(()=>{e.style.display='none';},1120);},
  // Karten der beiden Spieler (oben der Gegner, unten ich) und die Zugliste
  karten(){
    const st=this.st;if(!st)return;
    const v=schVerlust(st.bd),unten=this.amW()||!this.spieler();
    [['w',this.whiteJid,'b',v.plus],['b',this.bj,'w',-v.plus]].forEach(([s,j,beute,plus])=>{
      const k=$('sch-clk'+s),an=!st.res&&(st.w===(s==='w'));
      k.classList.toggle('clk-on',an);k.classList.toggle('unten',(s==='w')===unten);
      const n=$('sch-name'+s),t=j===myJid?'Du':nameOf(j);if(n._t!==t){n._t=t;n.textContent=t;if(typeof botMini==='function')botMini(n);}
      const w=$('sch-weg'+s),x=v[beute]+'|'+(plus>0?'+'+plus:'');
      if(w._t!==x){w._t=x;w.innerHTML=[...v[beute]].map(schFigur).join('')+(plus>0?'<b>+'+plus+'</b>':'');w.setAttribute&&w.setAttribute('aria-label','Geschlagene Figuren');}});
    const L=$('sch-liste'),z=st.zl?st.zl.split(' '):[];
    if(L._t===st.zl)return;L._t=st.zl;
    // Fehlt der Anfang (nach einem Zug von einem älteren Gerät), zählt die Liste von hinten: der letzte Zug gehört zur Zugnummer der Stellung
    let nr=st.full-(st.w?1:0),h='';const erst=2*(nr-1)+(st.w?2:1)-z.length;
    for(let i=0;i<z.length;i++){const hz=erst+i;if(hz%2===0||i===0)h+='<i>'+((hz>>1)+1)+'.</i>'+(hz%2?'<span>…</span>':'');h+='<span'+(i===z.length-1?' class="neu"':'')+'>'+z[i]+'</span>';}
    L.innerHTML=h;L.scrollTop=1e6;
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
      '50':'50 Züge ohne Schlagen und ohne Bauernzug','3f':'Dreimal dieselbe Stellung'}[R]||'';
    const text=(R==='mat'&&this.mode>0&&(st.cw<=0||st.cb<=0)?'Zeit abgelaufen, aber ein König allein kann nicht gewinnen':reason)+(st.full>2?' nach '+st.full+' Zügen':'');
    const sieger=winW?this.whiteJid:winB?(this.bj||duellGegner(this.whiteJid)):null;
    duellEnde(sieger);                                  // v16.9 Raum-Turnier
    // v12.7 (Zero-Fund): erst die Stellung atmen lassen — das Matt ist der Moment
    setTimeout(()=>{
      if(game!==gSchach)return;
      if(winW||winB){
        const wj=sieger;
        const iWin=wj===myJid;
        showOverlay(iWin?'🏆 Du gewinnst!':'✨ '+nameOf(wj)+' gewinnt!',text,'🔁 Revanche!');
      }else showOverlay('🤝 Remis!',text,'🔁 Revanche!');
    },1500);
  },
  onSnap(){
    this.adopt();
    this.checkRdy();
    let best=null;                                     // v10.5: neuesten Stand ALLER nehmen
    ((typeof paarAktiv==='function'&&paarAktiv())?duellIds().map(j=>[j]):roster).forEach(([jid])=>{const g=this.gOf(jid);   // Stufe P: nur das eigene Paar (andere Paare haben eigene Bretter)
      if(g&&g.st&&(!best||this.neuer(g.st,best)))best=g.st;});
    if(best&&(!this.st||this.neuer(best,this.st))){
      this.st=schListe(this.st,best);this.stRecv=performance.now();this.sel=-1;this.legal=[];this.pend=null;this.hinBis=0;this.schnell=false;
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
  onLeave(){},                                         // Zuschauer und Spieler, die gehen: fehlt() sieht es auf jedem Gerät
  destroy(){
    if(this.raf)cancelAnimationFrame(this.raf);this.raf=0;
    ['sch-mode','sch-ready','sch-promo','sch-resign','sch-clocks','sch-zuege','sch-ruf'].forEach(id=>$(id).style.display='none');
  }
};
$('sch-ready').onclick=()=>gSchach.ready();
$('sch-resign').onclick=()=>gSchach.resign();

registerGame('schach',gSchach);
