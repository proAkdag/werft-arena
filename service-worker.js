// Werft-Arena · Service Worker (Prototyp PWA, Muster Kladde app/service-worker.js)
// Alles aus dem Speicher, auch die Seite · Logineo (fremde Herkunft) nie anfassen · eine neue Fassung gilt erst
// nach „Aktualisieren“ (Zeiger auf die freigegebene Version, Zero 20.10. bei der Kladde).
// Abweichung von der Kladde: Eine fehlende Datei bekommt offline NICHT index.html, sondern einen Fehler.
// Sonst liefe ein unvollständiger Cache still grün (Prüfpunkt G1); die Hülle zeigt den Fehler sichtbar an.
const CACHE_NAME = "werft-arena-app-v16.79-66da29f12f";
// Alle Werft-PWAs teilen die Herkunft proakdag.github.io: aufgeräumt wird nur die eigene Familie.
const CACHE_FAMILIE = CACHE_NAME.slice(0, CACHE_NAME.lastIndexOf('-v') + 2);   // werft-arena-app-v
const ZEIGER = CACHE_FAMILIE.slice(0, -2) + '-zeiger';                       // werft-arena-app-zeiger
const ASSETS = [
"./",
"./apple-touch-icon.png",
"./bild/bf_flinka_denkt.webp",
"./bild/bf_flinka_jubel.webp",
"./bild/bf_flinka_ruhe.webp",
"./bild/bf_flinka_staunt.webp",
"./bild/bf_flinka_winkt.webp",
"./bild/bf_kuno_denkt.webp",
"./bild/bf_kuno_jubel.webp",
"./bild/bf_kuno_ruhe.webp",
"./bild/bf_kuno_staunt.webp",
"./bild/bf_kuno_winkt.webp",
"./bild/bf_omega_denkt.webp",
"./bild/bf_omega_jubel.webp",
"./bild/bf_omega_ruhe.webp",
"./bild/bf_omega_staunt.webp",
"./bild/bf_omega_winkt.webp",
"./bild/bf_pieps_denkt.webp",
"./bild/bf_pieps_jubel.webp",
"./bild/bf_pieps_ruhe.webp",
"./bild/bf_pieps_staunt.webp",
"./bild/bf_pieps_winkt.webp",
"./bild/bf_robo_denkt.webp",
"./bild/bf_robo_jubel.webp",
"./bild/bf_robo_ruhe.webp",
"./bild/bf_robo_staunt.webp",
"./bild/bf_robo_winkt.webp",
"./bild/bo_bombe_bogen.webp",
"./bild/bo_bombe_heiss_bogen.webp",
"./bild/bo_puff.png",
"./bild/bot_flinka.png",
"./bild/bot_kuno.png",
"./bild/bot_omega.png",
"./bild/bot_pieps.png",
"./bild/bot_pieps_gruebel.png",
"./bild/bot_pieps_jubel.png",
"./bild/bot_robo.png",
"./bild/fl_platsch.png",
"./bild/fl_schiff_2.png",
"./bild/fl_schiff_3.png",
"./bild/fl_schiff_4.png",
"./bild/fl_treffer.png",
"./bild/fl_wasser.png",
"./bild/hk_feld.png",
"./bild/hk_puck.png",
"./bild/hk_schlaeger.png",
"./bild/hk_schlaeger_detail.png",
"./bild/kachel_bojen.png",
"./bild/kachel_bombe.png",
"./bild/kachel_flotte.png",
"./bild/kachel_hockey.png",
"./bild/kachel_imp.png",
"./bild/kachel_koop.png",
"./bild/kachel_leucht.png",
"./bild/kachel_malen.png",
"./bild/kachel_mu.png",
"./bild/kachel_panzer.png",
"./bild/kachel_pong.png",
"./bild/kachel_run.png",
"./bild/kachel_schach.png",
"./bild/kachel_schaetz.png",
"./bild/kachel_schlange.png",
"./bild/kachel_stern.png",
"./bild/kachel_team.png",
"./bild/kachel_tron.png",
"./bild/kachel_vier.png",
"./bild/kachel_waage.png",
"./bild/kachel_wort.png",
"./bild/kp_boden.png",
"./bild/kp_kristall_bogen.webp",
"./bild/kp_kristall_riss_bogen.webp",
"./bild/kp_schleimi1_bogen.webp",
"./bild/kp_schleimi2_bogen.webp",
"./bild/kp_schleimi3_bogen.webp",
"./bild/kp_waechter.png",
"./bild/kp_waechter_detail.png",
"./bild/kp_zap.png",
"./bild/pz_block.png",
"./bild/pz_boden.png",
"./bild/pz_kugel.png",
"./bild/pz_panzer.png",
"./bild/pz_panzer_detail.png",
"./bild/pz_puff.png",
"./bild/pz_turm.png",
"./bild/sn_apfel.png",
"./bild/sn_boden.png",
"./bild/sn_glied.png",
"./bild/sn_kopf.png",
"./bild/sn_kopf_detail.png",
"./bild/sn_schwanz.png",
"./bild/st_schiff.png",
"./bild/st_schiff_detail.png",
"./bild/ui_medaille.png",
"./bild/ui_pokal_bogen.webp",
"./bild/ui_start.webp",
"./bild/ui_zuschauer.png",
"./bild/v4_stein.png",
"./bild/v4_stein_detail.png",
"./css/base.css",
"./css/chrome.css",
"./css/g_bojen.css",
"./css/g_koop.css",
"./css/g_panzer.css",
"./css/g_stern.css",
"./css/games.css",
"./css/joypad.css",
"./css/sperre.css",
"./icon-192.png",
"./icon-512.png",
"./index.html",
"./js/core/blick.js",
"./js/core/duell.js",
"./js/core/events.js",
"./js/core/glossar.js",
"./js/core/guest.js",
"./js/core/header.js",
"./js/core/host.js",
"./js/core/init.js",
"./js/core/join.js",
"./js/core/kampagne.js",
"./js/core/lobby.js",
"./js/core/moodle.js",
"./js/core/netz.js",
"./js/core/raumturnier.js",
"./js/core/room.js",
"./js/core/rtc.js",
"./js/core/scorm.js",
"./js/core/solo.js",
"./js/core/sperre.js",
"./js/core/state.js",
"./js/core/ui.js",
"./js/core/util.js",
"./js/fx/bild.js",
"./js/fx/joypad.js",
"./js/fx/klang.js",
"./js/fx/rahmen.js",
"./js/fx/saft.js",
"./js/fx/symbole.js",
"./js/games/_registry.js",
"./js/games/bojen.js",
"./js/games/bombe.js",
"./js/games/flotte.js",
"./js/games/hockey.js",
"./js/games/imp.js",
"./js/games/koop.js",
"./js/games/leucht.js",
"./js/games/malen.js",
"./js/games/mu.js",
"./js/games/panzer.js",
"./js/games/pong.js",
"./js/games/run.js",
"./js/games/schach.js",
"./js/games/schaetz.js",
"./js/games/schlange.js",
"./js/games/stern.js",
"./js/games/team.js",
"./js/games/tron.js",
"./js/games/vier.js",
"./js/games/waage.js",
"./js/games/wort.js",
"./manifest.webmanifest",
"./pwa/frueh.js",
"./pwa/huelle.css",
"./pwa/huelle.js",
"./pwa/w1.js",
"./soll.json",
"./vendor/jsqr.js",
"./vendor/qrcode.js"
];

async function freigegeben() {
  const r = await (await caches.open(ZEIGER)).match('freigegeben');
  const name = r ? await r.text() : null;
  return name && (await caches.has(name)) ? name : null;
}
async function setzeFrei(name) { await (await caches.open(ZEIGER)).put('freigegeben', new Response(name)); }
async function raeumeAlte(behalte) {
  const keys = await caches.keys();
  await Promise.all(keys.filter((k) => k.startsWith(CACHE_FAMILIE) && !behalte.includes(k)).map((k) => caches.delete(k)));
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(ASSETS.map((u) => new Request(u, { cache: 'reload' }))))   // fail-closed: eine Datei fehlt → Install verworfen
      .then(async () => { if (!(await freigegeben())) await setzeFrei(CACHE_NAME); })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(freigegeben().then((frei) => raeumeAlte([CACHE_NAME, frei])).then(() => self.clients.claim()));
});

self.addEventListener('message', (event) => {
  const typ = event.data && event.data.typ, port = event.ports && event.ports[0];
  if (!port) return;
  if (typ === 'status') event.waitUntil(freigegeben().then((frei) => port.postMessage({ frei, neu: CACHE_NAME })));
  else if (typ === 'freigeben') event.waitUntil(setzeFrei(CACHE_NAME).then(() => raeumeAlte([CACHE_NAME])).then(() => port.postMessage({ frei: CACHE_NAME })));
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;            // Logineo, nie aus dem Cache
  if (!url.pathname.startsWith(new URL(self.registration.scope).pathname)) return;
  event.respondWith((async () => {
    const name = (await freigegeben()) || CACHE_NAME;
    const cache = await caches.open(name);
    const navi = event.request.mode === 'navigate';
    const treffer = (await cache.match(event.request, { ignoreSearch: true })) || (navi ? await cache.match('./index.html') : null);
    if (treffer) return treffer;
    try { return await fetch(event.request); }                 // nichts nachcachen: ein Cache = eine geprüfte Fassung
    catch { return Response.error(); }
  })());
});
