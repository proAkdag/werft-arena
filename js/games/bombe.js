/* ════════════ SPIEL · ZAHLENBOMBE (2–8 · ruhiger Weg reicht) ══════════════
   v16.12 (Zero 12.12.: „Ja, weiter“ zu den neuen Spielen, PLAN_ARENA_V16 Teil 3).
   Eine Kopfrechen-Kette: Wer die Bombe hält, rechnet mit der letzten Zahl
   weiter („19 − 4 = ?“). Richtig → +1 Punkt, die Bombe springt zum Nächsten.
   Daneben → die richtige Zahl wird gezeigt, neue Aufgabe, die Bombe bleibt.
   Die Zündschnur (25–45 s) kennt nur der Host; ab drei Vierteln glüht die
   Bombe. Der Knall beendet nur die Runde — niemand verliert etwas, gezählt
   werden die gelösten Aufgaben. 3 Runden.
   Host = Spielleiter: sein Zustand trägt Halter, Aufgabe, Kette, seq; der
   Halter sendet nur {seq, ant}. */
const BO_RUNDEN=3;
function boAufgabe(n){                                  // nächste Aufgabe aus der Kettenzahl n (0–100)
  const ops=[];
  for(let k=0;k<3;k++){const b=2+Math.floor(Math.random()*11);if(n+b<=100)ops.push(['+',b]);if(n-b>=0)ops.push(['−',b]);}
  if(n>=2&&n<=50)ops.push(['·',2]);
  if(n>=2&&n%2===0)ops.push([':',2]);
  if(n>=3&&n<=33&&Math.random()<.4)ops.push(['·',3]);
  const [op,b]=ops[Math.floor(Math.random()*ops.length)]||['+',3];
  const erg=op==='+'?n+b:op==='−'?n-b:op==='·'?n*b:n/b;
  return {n,op,b,erg};
}
const gBombe={
  buehne:'form',title:'💣 Zahlenbombe',
  L:null,gen:0,loop:0,_seq:-1,_r:0,_knall:0,_ende:false,hostAnt:null,_s:-1,
  leiter(){const g=isHost?this.L:players['0'];return (g&&g.id==='bombe'&&g.gen===this.gen)?g:null;},
  init(){
    this.gen=spielGen();this._seq=-1;this._r=0;this._knall=0;this._ende=false;this.hostAnt=null;this._s=-1;
    if(isHost){this.L={id:'bombe',gen:this.gen,r:0,phase:'start',t:now(),pkt:{},seq:0};publishG(this.L);}
    else publishG({id:'bombe',gen:this.gen,seq:-1,ant:null});
    $('bo-input').value='';$('bo-erg').innerHTML='';$('bo-aufg').textContent='';
    $('bo-runde').textContent='';$('bo-info').textContent='Gleich geht es los …';
    $('bo-ein').style.display='none';$('bo-bombe').className='bobombe';boBild();
    clearInterval(this.loop);this.loop=setInterval(()=>this.takt(),150);
  },
  takt(){if(isHost)this.leite();this.folge();},
  // ── Host ──
  neueRunde(){
    const L=this.L,ids=orderIds();
    L.r++;L.phase='lauf';L.t=now();L.zuend=25000+Math.random()*20000;L.heiss=false;
    L.halter=ids[Math.floor(Math.random()*ids.length)];
    const start=5+Math.floor(Math.random()*40);
    L.auf=boAufgabe(start);L.seq++;L.letzt=null;
    publishG({...L});
  },
  leite(){
    const L=this.L;if(!L)return;const t=now();
    if(L.phase==='start'&&t-L.t>1500){this.neueRunde();return;}
    if(L.phase==='lauf'){
      if(!L.heiss&&t-L.t>L.zuend*0.75){L.heiss=true;publishG({...L});}
      if(t-L.t>=L.zuend){L.phase='knall';L.t=t;L.seq++;publishG({...L});return;}
      const g=L.halter===myJid?(this.hostAnt&&{id:'bombe',...this.hostAnt}):players[L.halter];
      if(g&&g.id==='bombe'&&g.gen===L.gen&&g.seq===L.seq&&g.ant!=null&&g.ant!==''){
        const richtig=+g.ant===L.auf.erg,wer=L.halter;
        if(richtig){
          L.pkt[wer]=(L.pkt[wer]||0)+1;
          const ids=orderIds(),i=ids.indexOf(wer);
          L.halter=ids.length>1?ids[(i+1)%ids.length]:wer;
        }
        L.letzt={wer,richtig,auf:L.auf,ant:+g.ant};
        L.auf=boAufgabe(L.auf.erg);L.seq++;
        publishG({...L});
      }
      if(!orderIds().includes(L.halter)){L.halter=orderIds()[0];L.seq++;publishG({...L});}   // Halter ging weg
    }
    if(L.phase==='knall'&&t-L.t>3500){
      if(L.r>=BO_RUNDEN){L.phase='ende';L.seq++;publishG({...L});}
      else this.neueRunde();
    }
  },
  // ── alle ──
  folge(){
    const L=this.leiter();if(!L)return;
    const key=L.seq+'/'+(L.heiss?1:0);                 // Glühen kommt ohne neue seq (die würde die offene Antwort entwerten)
    if(key===this._seq)return;
    this._seq=key;
    const bombe=$('bo-bombe');
    if(L.r)$('bo-runde').textContent='Runde '+L.r+' von '+BO_RUNDEN;
    $('bo-erg').innerHTML=this.stand(L);
    const neuSeq=L.seq!==this._s;this._s=L.seq;
    if(neuSeq&&L.letzt&&L.phase==='lauf'){
      const x=L.letzt,a=x.auf;
      if(x.richtig){if(x.wer===myJid){Klang.richtig();}else Klang.tipp();BotFig.punkt(x.wer);}
      else if(x.wer===myJid){Klang.daneben();}
      $('bo-info').innerHTML=x.richtig?(x.wer===myJid?'Richtig! Weiter damit!':esc(nameOf(x.wer))+' gibt weiter!')
        :(x.wer===myJid?'Fast — '+a.n+' '+a.op+' '+a.b+' = <b>'+a.erg+'</b>. Neue Aufgabe!':esc(nameOf(x.wer))+' rechnet nochmal …');
    }
    if(L.phase==='lauf'){
      const ich=L.halter===myJid;
      bombe.className='bobombe'+(L.heiss?' heiss':'')+(ich?' bei-mir':'');
      $('bo-halter').innerHTML='<span class="cd" style="background:'+colorOf(L.halter)+'"></span>'+(ich?'Du hast die Bombe!':esc(nameOf(L.halter))+' hat die Bombe');
      $('bo-aufg').textContent=L.auf.n+' '+L.auf.op+' '+L.auf.b+' = ?';
      $('bo-ein').style.display=ich?'flex':'none';
      if(ich&&neuSeq){$('bo-input').value='';}
      if(neuSeq&&!L.letzt)$('bo-info').textContent=ich?((typeof soloAllein!=='undefined'&&soloAllein)?'Schnell rechnen, bevor es knallt!':'Schnell rechnen und weitergeben!'):'Pass auf — gleich kommt sie vielleicht zu dir!';
      if(this._r!==L.r){this._r=L.r;Klang.countdown(true);}
    }
    if(L.phase==='knall'&&this._knall!==L.r){
      this._knall=L.r;
      bombe.className='bobombe knall';$('bo-ein').style.display='none';
      $('bo-aufg').textContent='💥 PUFF!';
      $('bo-halter').textContent='';
      $('bo-info').textContent=L.halter===myJid?'Bei dir geplatzt — nur Ruß, keine Sorge!':'Bei '+nameOf(L.halter)+' geplatzt!';
      Klang.crash();Saft.blitz&&Saft.blitz();BotFig.pech(L.halter);
    }
    if(L.phase==='ende'&&!this._ende){
      this._ende=true;clearInterval(this.loop);this.loop=0;
      const st=orderIds().map(j=>({j,p:L.pkt[j]||0})).sort((a,b)=>b.p-a.p);
      const best=st[0];
      if((typeof soloAllein!=='undefined'&&soloAllein)){                        // v16.55: allein zählt die Bestmarke
        const p=best?best.p:0,f=n=>n+(n===1?' Aufgabe':' Aufgaben'),b=alleinBestmarke('geloest',p,f);
        setTimeout(()=>{if(game===gBombe)showOverlay(b.neu&&b.alt>0?'🎉 Neue Bestmarke!':'💣 '+f(p)+' gelöst!',(b.neu&&b.alt>0?f(p)+' gelöst. ':'')+b.text);},600);
        return;}
      setTimeout(()=>{if(game!==gBombe)return;   // v16.60 (S1): Gleichstand fair
        ergebnisRang(st,'Du rechnest am meisten!',n=>n+' rechnet am meisten!',
          st.map(x=>(x.j===myJid?'Du':nameOf(x.j))+': '+x.p).join(', '),L.gen);},600);
    }
  },
  stand(L){
    return '<div class="schstand">'+orderIds().map(j=>({j,p:L.pkt[j]||0})).sort((a,b)=>b.p-a.p)
      .map(x=>'<span><span class="cd" style="background:'+colorOf(x.j)+'"></span>'+(x.j===myJid?'Du':esc(nameOf(x.j)))+' '+x.p+'</span>').join(', ')+'</div>';
  },
  abgeben(){
    const L=this.leiter();if(!L||L.phase!=='lauf'||L.halter!==myJid)return;
    const v=$('bo-input').value.trim();if(v==='')return;
    $('bo-ein').style.display='none';
    // Host hält selbst: sein myG ist der Leiter-Zustand → Antwort in eigenem Feld, leite() liest sie dort
    if(isHost){this.hostAnt={gen:this.gen,seq:L.seq,ant:+v};this.leite();}
    else publishG({id:'bombe',gen:this.gen,seq:L.seq,ant:+v});
  },
  onSnap(){},
  onLeave(){},
  destroy(){clearInterval(this.loop);this.loop=0;}
};
$('bo-ein').addEventListener('submit',e=>e.preventDefault());
bindNumpad('bo-pad','bo-input',()=>gBombe.abgeben());

// v16.21: Bombe aus Blender (12 Bilder: Funken an der Lunte), Wippen bleibt CSS; ohne Bild das Emoji
function boBild(){const b=$('bo-bombe'),n=Bild.img('bo_bombe_bogen')&&Bild.src('bo_bombe_bogen');if(!n||b.querySelector('.bobild'))return;
  b.innerHTML='<i class="bobild"></i>';b.style.setProperty('--bo-n','url('+n+')');
  b.style.setProperty('--bo-h','url('+(Bild.src('bo_bombe_heiss_bogen')||n)+')');
  if(Bild.src('bo_puff'))b.style.setProperty('--bo-p','url('+Bild.src('bo_puff')+')');}
registerGame('bombe',gBombe);
