/* Werft-Arena · PWA-Hülle, erster Skript im <head>: merkt sich jede Datei, die nicht lädt (Skript, Stil, Bild).
   Muss vor allen anderen Dateien stehen; huelle.js (am Ende) zeigt die Liste an. Gemessen 15.12.: ein Lauscher erst
   in huelle.js sah das fehlende pong.js nicht, weil es vorher geladen wurde. */
window.__pwaLade = [];
window.addEventListener('error', function (e) {
  var t = e.target;
  if (t && t !== window && (t.src || t.href)) {
    window.__pwaLade.push((t.src || t.href).replace(location.origin, ''));
    if (window.__pwaLadeMelden) window.__pwaLadeMelden();
  }
}, true);
