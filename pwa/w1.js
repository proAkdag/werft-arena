/* Werft-Arena · PWA W1 (Gewerk pwa, 15.12.2026) · steht nur in der PWA-Kopie, arena_src bleibt unberührt.
   Zweck: Wake Lock am Host (Bestellung O3 als Hülle). Der Bildschirm des Host-Geräts bleibt an, solange
   sein Raum offen ist; beim Verlassen wird er freigegeben, nach dem Zurückholen der App neu angefordert.
   Steht zwischen blick.js und events.js: events.js bindet blickHostOhneMoodle als Referenz an den Knopf,
   der Wrapper muss also vorher stehen. hostOpenRoom und cleanupRoom werden per Name aufgerufen.
   O6 (Anmeldeformular aus) erledigt huelle.css. */
(function () {
  const w = (window.__w1 = { wach: false, sperre: null, anfragen: 0, freigaben: 0, fehler: null });

  async function anfordern() {
    if (!w.wach || w.sperre || !('wakeLock' in navigator) || document.visibilityState !== 'visible') return;
    try {
      w.anfragen++;
      const s = await navigator.wakeLock.request('screen');
      if (!w.wach) { s.release().catch(() => {}); return; }   // Raum schon wieder zu
      w.sperre = s;
      s.addEventListener('release', () => { if (w.sperre === s) w.sperre = null; });
    } catch (e) { w.fehler = e && e.name || String(e); }      // kein Hinweis ans Kind: die Arena läuft auch ohne
  }
  function freigeben() {
    w.wach = false;
    const s = w.sperre; w.sperre = null;
    if (s) { w.freigaben++; s.release().catch(() => {}); }
  }
  // Das System gibt die Sperre beim Wegwechseln selbst frei; zurück in der App neu anfordern.
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') anfordern(); });

  const altBlick = blickHostOhneMoodle, altHost = hostOpenRoom, altAufraeumen = cleanupRoom;
  blickHostOhneMoodle = function () { w.wach = true; anfordern(); return altBlick.apply(this, arguments); };
  hostOpenRoom = function () { w.wach = true; anfordern(); return altHost.apply(this, arguments); };
  cleanupRoom = function () { freigeben(); return altAufraeumen.apply(this, arguments); };
})();
