/* Werft-Arena · PWA-Hülle (Prototyp, Gewerk pwa, 15.12.2026)
   1. Service Worker registrieren, Update im Hintergrund prüfen, übernommen erst mit „Aktualisieren“ (Muster Kladde
      js/kern/update.mjs und ansichten/banner.mjs: „Neues Update verfügbar.“).
   2. Vollständigkeit sichtbar prüfen: jede Datei der Soll-Liste muss im freigegebenen Cache liegen (Ladefehler beim
      Start behandelt frueh.js). Sonst ein Hinweis, nie still grün (Prüfpunkt G1).
   Steht in einer eigenen Datei, damit arena_src unberührt bleibt. */
(function () {
  if (/[?&]haelfte=[ab]\b/.test(location.search) && window.parent !== window) return;   // Hälfte (geteilt.js): Die Seite darum prüft und meldet
  const diag = (window.__pwa = { sw: null, cache: null, frei: null, neu: null, fehlt: [], ladefehler: [],
    standalone: !!(window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true });

  function hinweis(id, html, art) {
    let b = document.getElementById(id);
    if (!b) { b = document.createElement('div'); b.id = id; b.className = 'pwa-hinweis ' + (art || ''); document.body.appendChild(b); }
    b.innerHTML = art === 'rot' ? '<span>' + html + '</span>' : html;   // ein Textblock, sonst teilt flex den Satz
    return b;
  }

  // Ladefehler beim Start: Erfassen, Neuladen und Hinweis macht frueh.js, hier nur für die Diagnose
  diag.ladefehler = window.__pwaLade || [];

  if (!('serviceWorker' in navigator)) { diag.sw = 'fehlt'; return; }

  let reg = null;
  function frage(typ) {
    const sw = reg && (reg.waiting || reg.active);
    if (!sw) return Promise.resolve(null);
    return new Promise((ok) => {
      const k = new MessageChannel(); const t = setTimeout(() => ok(null), 3000);
      k.port1.onmessage = (e) => { clearTimeout(t); ok(e.data); };
      sw.postMessage({ typ }, [k.port2]);
    });
  }
  async function pruefeUpdate() {
    const s = await frage('status');
    if (!s) return;
    diag.frei = s.frei; diag.neu = s.neu;
    if (s.frei && s.neu && s.frei !== s.neu) {
      const b = hinweis('pwa-update', '<span>Neues Update verfügbar.</span> <button class="btn" data-update>Aktualisieren</button>', 'update');
      b.querySelector('[data-update]').onclick = async () => { const r = await frage('freigeben'); if (r && r.frei) location.reload(); };
    }
  }
  async function pruefeVollstaendig() {
    try {
      const soll = await (await fetch('soll.json')).json();
      const name = diag.frei || soll.cache;
      diag.cache = name;
      if (!(await caches.has(name))) return;               // erster Besuch: Cache entsteht gerade
      const c = await caches.open(name);
      const fehlt = [];
      for (const u of soll.soll) if (!(await c.match(u, { ignoreSearch: true }))) fehlt.push(u);
      diag.fehlt = fehlt; diag.geprueft = soll.soll.length;
      if (fehlt.length) hinweis('pwa-voll', '⚠ Offline fehlen <b>' + fehlt.length + '</b> von ' + soll.soll.length +
        ' Dateien (' + fehlt.map((x) => x.split('/').pop()).join(', ') + '). Ohne Internet startet die Arena nicht vollständig.', 'rot');
    } catch (e) {
      diag.pruefFehler = String(e && e.message || e);   // nie still: eine Prüfung, die nicht läuft, ist kein Grün
      hinweis('pwa-voll', '⚠ Die Offline-Prüfung lief nicht (' + diag.pruefFehler + '). Ob die Arena ohne Internet startet, ist offen.', 'rot');
    }
  }

  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./service-worker.js', { updateViaCache: 'none' }).then((r) => {
      reg = r; diag.sw = 'registriert';
      const beobachte = (nw) => nw && nw.addEventListener('statechange', () => { if (nw.state === 'activated') { pruefeUpdate(); pruefeVollstaendig(); } });
      beobachte(r.installing);
      r.addEventListener('updatefound', () => beobachte(r.installing));
      navigator.serviceWorker.ready.then(() => { diag.sw = 'bereit'; pruefeUpdate(); pruefeVollstaendig(); });
      r.update().catch(() => {});
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') r.update().then(pruefeUpdate, () => {}); });
    }).catch((e) => { diag.sw = 'Fehler: ' + (e && e.message || e); });
  });
})();
