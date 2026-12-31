/* ═ Kristallwacht · Netz (Datei 6 von 8, Reihenfolge in build.py JS_ORDER). Packen und Entpacken der Gegner für den schnellen Kanal.
   Rein: kein DOM, kein Netz, kein Spielzustand außerhalb von st. Node-Proben lesen alle Teile über _tests/_koop_quelle.js. */
// Netz-Kürzel: Gegnerart als Zahl
const KP_ART=['s1','s2','s3','f','p','t','h','g','b','j','a','c','u','n'];   // c Abbild, u Riese, n Nest: reisen genau in sb wie Bosse
// CP 1 (Fassungsschnitt v16.69): normale Gegner packen über eine eigene Artliste ohne Boss und Glied (die reisen genau in sb,
//   über KP_ART). Mit 10 Arten: Höchstwert 64,9 Mio < 93^4 = 74,8 Mio (Test: _tests/koop_cp1_test.js P11).
// Stufe 4.4: Spucker x als elfte Art. Höchstwert ((351·512+511)·33+32)·6+5)·2+1 = 71.368.703 < 93^4 = 74.805.201 (Codex, Zweitprüfung)
// Stufe 5 (Zero 21.12.: Heiler und wachsende Karte): zwölfte Art y und Lage auf 2 px (Vorschlag Codex). Der Kristall bleibt bei
// (240,160), die Welt wächst bis [-180,660] × [-120,440] (KP_RAND); mit 16 px Rand: x -196…676, y -136…456.
// (295·436+435)·36+35 = 4.646.015 → ·6+5 → ·2+1 = 55.752.191 < 93^4 = 74.805.201
// Z123 (Format 9): Trommler d und Hexer w. (295·436+435)·42+41 → ·6+5 → ·2+1 = 65.044.223 < 93^4
const KP_ART_N=['s1','s2','s3','f','p','t','h','j','a','r','x','y','d','w'],KP_ART_PACK=KP_ART_N,KP_PACK_X=436,KP_PACK_Y=296,KP_PACK_DX=196,KP_PACK_DY=136;
const kpArt=s=>s.typ==='b'?'b':s.typ==='g'?'g':s.k||('s'+Math.min(3,s.max||1));
// Gegner verdichtet (Antigravity T2, 16.12.): Der Zustand reist ungesichert über den schnellen Kanal; über ~1200 B zerlegt
// SCTP ihn, und ein verlorenes Stück kostet den ganzen Schnappschuss. Je normalem Gegner 4 Zeichen aus einem JSON-sicheren
// Alphabet (93 Zeichen, ohne " und \): Lage auf 1 px (−16 … 495 × −16 … 335), Art × Eis/Frost, Leben in 6 Stufen, Bit „Balken“
// (Leben über 4 wie bisher). Bosse und Glieder reisen genau (wenige, großer Balken).
const KP_Z93=(()=>{let s='';for(let c=32;c<127;c++)if(c!==34&&c!==92)s+=String.fromCharCode(c);return s;})();
const kpGegnerBoss=s=>s.typ==='b'||s.typ==='g'||s.typ==='c'||s.typ==='u'||s.typ==='n';
function kpGegnerPacken(liste){let out='';
  for(const s of liste){if(kpGegnerBoss(s))continue;
    const x=Math.max(0,Math.min(KP_PACK_X-1,Math.round((s.x+KP_PACK_DX)/2))),y=Math.max(0,Math.min(KP_PACK_Y-1,Math.round((s.y+KP_PACK_DY)/2)));
    const a=Math.max(0,KP_ART_PACK.indexOf(kpArt(s))),z=s.eis>0?2:s.frost>0?1:0,na=KP_ART_PACK.length*3;
    const hq=s.hp<=0?0:Math.max(1,Math.min(5,Math.round(s.hp/(s.max||1)*5))),gross=s.max>4?1:0;
    let v=((((y*KP_PACK_X+x)*na+a*3+z)*6+hq)*2+gross);
    for(let i=0;i<4;i++){out+=KP_Z93[v%93];v=Math.floor(v/93);}}
  return out;}
// Ringe (Z67): nur ausholende normale Gegner, je 2 Zeichen: Platz in der Packfolge (Rest 93) und Hunderter × 10 + Stufe 1…9
function kpSwingPacken(liste){let out='',i=0;for(const s of liste){if(kpGegnerBoss(s))continue;const q=kpSwingQ(s);
  if(q>0&&i<279)out+=KP_Z93[i%93]+KP_Z93[Math.floor(i/93)*10+Math.max(1,Math.min(9,Math.round(q*9)))];i++;}return out;}
function kpSwingEntpacken(liste,t){for(let i=0;i+1<(t||'').length;i+=2){const c=KP_Z93.indexOf(t[i+1]),n=Math.floor(c/10)*93+KP_Z93.indexOf(t[i]);
  if(liste[n])liste[n].swq=(c%10)/9;}}
// Richtungsschild im Netz (CP 1): jeder Schildschleimi in jedem Schnappschuss (der schnelle Kanal verliert Pakete), 2 Zeichen:
//   Platz in der Packfolge (Rest 93) und Hunderter × 17 + Richtung in 16 Stufen (16 = offen)
function kpSchildPacken(liste){let out='',i=0;for(const s of liste){if(kpGegnerBoss(s))continue;
  if(s.blick!=null&&i<465){const r=s.offen>0?16:((Math.round(s.blick/(Math.PI/8))%16)+16)%16;out+=KP_Z93[i%93]+KP_Z93[Math.floor(i/93)*17+r];}i++;}return out;}
function kpSchildEntpacken(liste,t){for(let i=0;i+1<(t||'').length;i+=2){const c=KP_Z93.indexOf(t[i+1]),n=Math.floor(c/17)*93+KP_Z93.indexOf(t[i]),r=c%17,s=liste[n];
  if(s){s.offen=r===16?1:0;s.blick=r===16?0:r*Math.PI/8;}}}
// Spott im Netz (CP 1): gebundene Gegner, 2 Zeichen: Platz (Rest 93) und Hunderter × 9 + Heldenplatz (Reihenfolge der Helden im Paket)
function kpSpottPacken(ids,liste){let out='',i=0;for(const s of liste){if(kpGegnerBoss(s))continue;
  const h=s.spT>0?ids.indexOf(s.spJ):-1;if(h>=0&&h<9&&i<930)out+=KP_Z93[i%93]+KP_Z93[Math.floor(i/93)*9+h];i++;}return out;}
function kpSpottEntpacken(ids,liste,t){for(let i=0;i+1<(t||'').length;i+=2){const c=KP_Z93.indexOf(t[i+1]),n=Math.floor(c/9)*93+KP_Z93.indexOf(t[i]);
  if(liste[n])liste[n].spJ=ids[c%9];}}
function kpGegnerEntpacken(t){const out=[];
  for(let i=0;i+3<t.length;i+=4){let v=0;for(let k=3;k>=0;k--)v=v*93+KP_Z93.indexOf(t[i+k]);
    const na=KP_ART_PACK.length*3,gross=v%2;v=Math.floor(v/2);const hq=v%6;v=Math.floor(v/6);const az=v%na;v=Math.floor(v/na);
    const x=(v%KP_PACK_X)*2-KP_PACK_DX,y=Math.floor(v/KP_PACK_X)*2-KP_PACK_DY,k=KP_ART_PACK[Math.floor(az/3)]||'s1',z=az%3;
    out.push({x,y,hp:gross?hq:1,max:gross?5:1,k,typ:k[0]==='s'?'s':k,eis:z===2?1:0,frost:z===1?1:0,boss:false});}
  return out;}
// Gast: Gegner gleiten vom gezeigten Ort zum neuen, statt etwa 16-mal je Sekunde zu springen (31.12., Zeros Familientest; Z38 Stufe 2).
// Die Pakete tragen keine Kennung: gleiche Art, nächster alter Ort. Weiter als KP_GLEIT_R ist es ein anderer oder ein Sprung: hart setzen.
const KP_GLEIT_R=34;
function kpGleiten(alt,neu){const frei=alt.slice();
  for(const s of neu){let b=-1,bd=KP_GLEIT_R*KP_GLEIT_R;
    for(let i=0;i<frei.length;i++){const q=frei[i];if(!q||q.k!==s.k)continue;const dx=q.x-s.x,dy=q.y-s.y,d=dx*dx+dy*dy;if(d<bd){bd=d;b=i;}}
    s.zx=s.x;s.zy=s.y;
    if(b>=0){s.vonX=s.x=frei[b].x;s.vonY=s.y=frei[b].y;frei[b]=null;}else{s.vonX=s.x;s.vonY=s.y;}}
  return neu;}
function kpGleitSchritt(liste,q){for(const s of liste){if(s.zx==null)continue;s.x=s.vonX+(s.zx-s.vonX)*q;s.y=s.vonY+(s.zy-s.vonY)*q;}}
// flüchtige Ereignisse: reisen mit dem schnellen Zustand (Kommentar vor der Zeile: die Sim schneidet vor gKoop ab)
const kpFlink=e=>e[0]==='zap'||e[0]==='hieb'||e[0]==='weicht'||e[0]==='heil'||e[0]==='spott'||e[0]==='spuck'||e[0]==='gheil'||e[0]==='eiswelle';
