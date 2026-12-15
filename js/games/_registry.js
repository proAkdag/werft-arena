// ── Spiele-Registry ──────────────────────────────────────────
// Jedes Spiel-Modul ruft am Ende registerGame(id, objekt) auf.
// id === data-g der Kachel === Suffix des g-<id>-Divs in shell.html.
const GAMES={};
function registerGame(id,g){GAMES[id]=g;}

// ── Aufgaben-Generator ───────────────────────────────────────
function nextProblem(){
  const ops=['+','−','×'];const op=ops[Math.floor(Math.random()*3)];let a,b,ans;
  if(op==='×'){a=2+Math.floor(Math.random()*9);b=2+Math.floor(Math.random()*9);ans=a*b;}
  else if(op==='+'){a=2+Math.floor(Math.random()*49);b=2+Math.floor(Math.random()*49);ans=a+b;}
  else{a=10+Math.floor(Math.random()*40);b=2+Math.floor(Math.random()*(a-2));ans=a-b;}
  return{text:a+' '+op+' '+b,ans};
}

