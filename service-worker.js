// Werft-Arena · Service Worker (Prototyp PWA, Muster Kladde app/service-worker.js)
// Alles aus dem Speicher, auch die Seite · Logineo (fremde Herkunft) nie anfassen · eine neue Fassung gilt erst
// nach „Aktualisieren“ (Zeiger auf die freigegebene Version, Zero 20.10. bei der Kladde).
// Abweichung von der Kladde: Eine fehlende Datei bekommt offline NICHT index.html, sondern einen Fehler.
// Sonst liefe ein unvollständiger Cache still grün (Prüfpunkt G1); die Hülle zeigt den Fehler sichtbar an.
const CACHE_NAME = "werft-arena-app-v16.99-22ab2e9f62";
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
"./css/buehne.css",
"./css/chrome.css",
"./css/g_bojen.css",
"./css/g_bombe.css",
"./css/g_flotte.css",
"./css/g_hockey.css",
"./css/g_imp.css",
"./css/g_koop.css",
"./css/g_leucht.css",
"./css/g_malen.css",
"./css/g_mu.css",
"./css/g_panzer.css",
"./css/g_pong.css",
"./css/g_run.css",
"./css/g_schach.css",
"./css/g_schaetz.css",
"./css/g_schlange.css",
"./css/g_stern.css",
"./css/g_team.css",
"./css/g_tron.css",
"./css/g_vier.css",
"./css/g_waage.css",
"./css/g_wort.css",
"./css/games.css",
"./css/joypad.css",
"./css/sperre.css",
"./icon-192.png",
"./icon-512.png",
"./index.html",
"./js/core/blick.js",
"./js/core/blick_code.js",
"./js/core/blick_gast.js",
"./js/core/blick_schule.js",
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
"./js/core/paare.js",
"./js/core/raumturnier.js",
"./js/core/room.js",
"./js/core/rtc.js",
"./js/core/scorm.js",
"./js/core/solo.js",
"./js/core/sperre.js",
"./js/core/state.js",
"./js/core/ui.js",
"./js/core/ui_anzeige.js",
"./js/core/ui_dialog.js",
"./js/core/ui_start.js",
"./js/core/ui_zugang.js",
"./js/core/util.js",
"./js/fx/bild.js",
"./js/fx/buehne.js",
"./js/fx/joypad.js",
"./js/fx/klang.js",
"./js/fx/rahmen.js",
"./js/fx/saft.js",
"./js/fx/symbole.js",
"./js/games/_registry.js",
"./js/games/bojen.js",
"./js/games/bojen_kern.js",
"./js/games/bombe.js",
"./js/games/flotte.js",
"./js/games/hockey.js",
"./js/games/imp.js",
"./js/games/koop.js",
"./js/games/koop_bild.js",
"./js/games/koop_bots.js",
"./js/games/koop_daten.js",
"./js/games/koop_feld.js",
"./js/games/koop_kampf.js",
"./js/games/koop_netz.js",
"./js/games/koop_partie.js",
"./js/games/leucht.js",
"./js/games/malen.js",
"./js/games/mu.js",
"./js/games/panzer.js",
"./js/games/panzer_kern.js",
"./js/games/panzer_ki.js",
"./js/games/pong.js",
"./js/games/run.js",
"./js/games/schach.js",
"./js/games/schach_bot.js",
"./js/games/schaetz.js",
"./js/games/schlange.js",
"./js/games/stern.js",
"./js/games/stern_daten.js",
"./js/games/stern_kern.js",
"./js/games/stern_strecke.js",
"./js/games/team.js",
"./js/games/tron.js",
"./js/games/vier.js",
"./js/games/waage.js",
"./js/games/waage_bild.js",
"./js/games/waage_kern.js",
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
// SHA-256 (hex) je Precache-Datei über genau die Bytes, die Git ablegt und Pages ausliefert (der Bau schreibt Text mit LF):
// Ein Update holt nur, was sich geändert hat (Drosselung von Pages je Adresse), und nimmt aus dem Netz nur genau diese Bytes.
const SUMMEN = {
"./": "5127f14179f3e10a5329d5f2a6335c64c0e9fde07a31235a4d1f698153d9ca02",
"./apple-touch-icon.png": "5357ce7081d243239cbc2dc0a8cc85640431e47d2314bb089069a09474682814",
"./bild/bf_flinka_denkt.webp": "506daac6219aef76b4316c2d2b846ce1b00a57613a4602dcfa7ac0deef321c11",
"./bild/bf_flinka_jubel.webp": "61acc9d0d87e787cb8e2f885f1178e3e0e482f19308507c61773982ba155d255",
"./bild/bf_flinka_ruhe.webp": "d8ed52b640e87538ce1220410d4acb620db2759ded4da4d472d0acf00ee7fe77",
"./bild/bf_flinka_staunt.webp": "2de36ed27f0bda27c3cb89e004290576476de0974f2e092bb504d6dd2d66df82",
"./bild/bf_flinka_winkt.webp": "8765c7722f6fb27bdadc490281df611551d1eee81d50ad9901f23ed4df35fc9f",
"./bild/bf_kuno_denkt.webp": "4ad99a83303f50dbe6fda61000c8162fc0cdbb1151b1b61db9609d22c10181ab",
"./bild/bf_kuno_jubel.webp": "f9346bb30d444fa1797ddb828d4e7c3e833dc11c2b63e3c47e2cc3158b334661",
"./bild/bf_kuno_ruhe.webp": "0a016c7ad7ed305d9d5021d9dbf5dd0c094b3cd7a25823854b6ec8ec8d4ccc09",
"./bild/bf_kuno_staunt.webp": "677a4103de33d45ec1122ec15a1e5b0e9b99b0adc3903d69ac8a3d8a33fd64db",
"./bild/bf_kuno_winkt.webp": "eee9e9b839efa007792b9c9590a76bdbc6676def39a42c02cc1d4a2a7b7e0ad0",
"./bild/bf_omega_denkt.webp": "df5a90b7f07d12af6ec6b59c61eb2fcab9bef6764673134d5cdfcac55a61bf74",
"./bild/bf_omega_jubel.webp": "0d7b3d92a872859c7fbfe05a6b4010b8b462da4c960cc52d25893f8dcf92444d",
"./bild/bf_omega_ruhe.webp": "89c3778444ad484f885aafec6b740528e6064c47658d204e29855a2dab9c395b",
"./bild/bf_omega_staunt.webp": "2a69f3add4516fc126d85e29c4822e59b7f035f749d1bd95fad20a01aad9ce21",
"./bild/bf_omega_winkt.webp": "8cdf16c1eb2428b741fef634fe8826b92357ffd64bd962527108cf80a7b155d8",
"./bild/bf_pieps_denkt.webp": "23fdd58aa7288e927bb13d15f014cebf6b1500a249e44bdcf68c14da792d4223",
"./bild/bf_pieps_jubel.webp": "cc3286ab19339f1ab2471453b4f60fd7592ff01f753d9232f17a9b996daf538b",
"./bild/bf_pieps_ruhe.webp": "f2c1c3ab650942bad972720ae7bf8fd8895dcc0096bcdabfd89868035fa5c936",
"./bild/bf_pieps_staunt.webp": "5b182efcd3dd7c92c958a7f9eca0753cbd014321483288e8f143c8f6b5b527f7",
"./bild/bf_pieps_winkt.webp": "1cc7e53c2654c1bfa6aa504e30decba113bf687da1f39809ba166ff82331cea0",
"./bild/bf_robo_denkt.webp": "85ed6df0f48b930b524077e4cbb667ee622a10a974b070fd4d38f2e987b54dc7",
"./bild/bf_robo_jubel.webp": "bb1608b649aff3708ae30961165c7fa4383643b8e0a4854428f36faefcec9224",
"./bild/bf_robo_ruhe.webp": "f24aa8591d1f8dc019705802df06a3b69e26112297448e8c0d9b3507cc4a9767",
"./bild/bf_robo_staunt.webp": "0b85b7f346db23e5c7c12f010e2ed636137275b5a32a77a59c9fe1e58250ceee",
"./bild/bf_robo_winkt.webp": "bbe55fc1fa4968df20f9b3cb3008357d9efedfb79b24478345e150ff8326cbd7",
"./bild/bo_bombe_bogen.webp": "bbd6216cfba5729ed5606ce7bf71b618df8ea6bf9b1418829116a543e51867a7",
"./bild/bo_bombe_heiss_bogen.webp": "0160b45cf85c30d08489c1f6d945c99eff9a5ea3cbc68fe0a60959edd090583e",
"./bild/bo_puff.png": "ab820dd53e14cf78ba9312059673066c5756e98fd16373c7bbea3e58dc54aa96",
"./bild/bot_flinka.png": "90913406d9fd570f3551ad1f4500e1408d9ea4f1c8de9ddc0448135ff0169a34",
"./bild/bot_kuno.png": "f78c4f9a136fa8f0fd9260dfd4520a83ac149f7d3446868d4af892f88290907f",
"./bild/bot_omega.png": "a33de12d7d294fbc39121359ed35445b991126e440534368d3cba0a99b0618d3",
"./bild/bot_pieps.png": "91ddb8384692a6b3f1a5fb6aae41d584b04503810ca36087de1928aaa8606103",
"./bild/bot_pieps_gruebel.png": "6578e5ac25a64aa84bae2ce6e2351abc75697cbaa689cb37f14547dd9e9c8505",
"./bild/bot_pieps_jubel.png": "57b62f67eda21cd2d1d82b7d8c1b9227776301c6e9e4a809fc70627d3b518ed8",
"./bild/bot_robo.png": "6943f58893f308ce1358302f6d7bfee55dbaa7ba89081a8f4c2bbf0d255c8054",
"./bild/fl_platsch.png": "65da3956adb847af76d3b2f111bb43ab5d1ca4803f7f1e79788a5025009402bc",
"./bild/fl_schiff_2.png": "a97293a523a5446351c271d386f99031656f856194f5c7281ae6a8f6981b49b7",
"./bild/fl_schiff_3.png": "2dea48e4152d903068de80c0d4922cf7608193c7cc39a09a6cbf458eb5923b78",
"./bild/fl_schiff_4.png": "8b0036469f36fc262ed48d61d2f84e0ce4e983a56d089720afb39bde10c10e5e",
"./bild/fl_treffer.png": "0e4cf8291099d6c5621d52d187971c6e1788fe6c1e84ce9fe2a15a0c239c2870",
"./bild/fl_wasser.png": "8a3f20b57ad7d9fe74b934a48bb7de3d508889c16141f9900c24893ad9358007",
"./bild/hk_feld.png": "f3bb97f495e148a7ea285de5110a5d5203bc1ab23fc6e1c191bbf12c744f2c2b",
"./bild/hk_puck.png": "01f9830365a51832629154d25515fef94ae52bc34ea45a200739b3ef3c4a0bdb",
"./bild/hk_schlaeger.png": "168a06b4702e027a80f6b974e9fdb50fb17c6cb55afcd6ca6c2a8fdc75af4d71",
"./bild/hk_schlaeger_detail.png": "509496d3a267561e94981b6c60f40b33e2cc392e8083af1b3a24b32b249d08ce",
"./bild/kachel_bojen.png": "e77134613fc8dbe31d631614cb2a42758f913b430027c284e2362b3bc1f670d2",
"./bild/kachel_bombe.png": "6a0eac4e4f6287c0af2a0200efd7befb76580516d725174463504cf99a710d74",
"./bild/kachel_flotte.png": "315d006d4fe90b78005bd9fd6dcbe2df990a565cc89e052e171feedb27586544",
"./bild/kachel_hockey.png": "74e26572a5300b4a8f3d5290936df950f0794e31df0a5ed3e044078a83ab367a",
"./bild/kachel_imp.png": "3aeca654a3c2fa8dfbeddaaeb25489502124460136f5365edc84e3238d68b7c6",
"./bild/kachel_koop.png": "d2eac81408e73b3a066d9a1da5062dde5c5151b6c88cc4dcb3ff3db18570cb81",
"./bild/kachel_leucht.png": "3240551dde3fda220e6e6967547678ad9ea5f55fdf77aea4ddfd5f4c84083aa0",
"./bild/kachel_malen.png": "ec7d248bff76aa115eb3ba20571612e25d74bdaba6c83395e4af15991437f6d5",
"./bild/kachel_mu.png": "b0ac87082fd01bf6aa10bc4519166a047b18212a55c760bd3240483f154c97fd",
"./bild/kachel_panzer.png": "f84e769a81719a4e57adbcfb179c33876f123a512f40ba6f7eec5acb460ddf1b",
"./bild/kachel_pong.png": "9a7d5f28f364ca653388a5767ce7837baff6e5f107002e8bcf42990613f0dfc3",
"./bild/kachel_run.png": "3923d98c421716396367c7e22289ecf4000f0b3c577ba79d71d4adef071e7d60",
"./bild/kachel_schach.png": "ea545c6f881cb511aad99f6c716ad90ae518c57b867f063219320960a77193c4",
"./bild/kachel_schaetz.png": "909d11d00f0accb704ee40811993f8a3979fdec6c655ddbc05e713b49cbaf140",
"./bild/kachel_schlange.png": "3748c65a401a340eb599b221799204fa5f2cac695f539baf01189fd676d0ea31",
"./bild/kachel_stern.png": "d82fbd80854c31eddb15263e514cac2425011191d08c6f69035366521659d74b",
"./bild/kachel_team.png": "d9a3cd044e530d8732a26693c6b34f2dd03e6131f240e20a8da9a7aded5f5bf5",
"./bild/kachel_tron.png": "74147aca2881f98e918b60e74f650a75cb761a983c227bd2444bc08b9fbe6ecc",
"./bild/kachel_vier.png": "fe104ef22a5d5f90f0f246251412444b9c60e31624af4f6a84829bde9aa14360",
"./bild/kachel_waage.png": "685d414a99271fc49df3bc982b614ee46b2f603d19359f2e66cc3b61fc7f0e8e",
"./bild/kachel_wort.png": "ce0794f303714ad27be3ee90ab489471f1ce5c932df35f8af1bfa7c7f556c125",
"./bild/kp_boden.png": "7ac2a14b401faf8997129fa53fb768cf7444a1b0ad03dd2dd07ede380442765d",
"./bild/kp_kristall_bogen.webp": "251c153c6d1bb2cc48ff01839675b46472a9177f9c8c2a9e0eb0e9172bcc8bfd",
"./bild/kp_kristall_riss_bogen.webp": "2dfd1f043a0d068e3daaaf9672743f266e8dcc898b655e0235fa460b0c941f66",
"./bild/kp_schleimi1_bogen.webp": "f373580ae3aa0389d48a094e9fcaa6b7efd2fe49df28d33da46999540a4947b7",
"./bild/kp_schleimi2_bogen.webp": "7d3a4a1eb89f8f836c144cc89eb868a35e64d1d11498ddcb92b50fd30b685aa5",
"./bild/kp_schleimi3_bogen.webp": "e159d2f414d783570f4a137555241df8e024835d08540d0f1602901676abf89e",
"./bild/kp_waechter.png": "19ade93bd08f6cb51066fec541e039beae44c9f6176fc3fda10498a1e8c5f7ae",
"./bild/kp_waechter_detail.png": "2f181a02d023af2ee45dc6c1aad455174ba745f5cd59588df13152e90fe8867f",
"./bild/kp_zap.png": "0c2d87f9b86339bf9cca84ab4e4e46a4dc62c7f4369c228f3e39df74f80a5079",
"./bild/pz_block.png": "2afc8e7d0d7d1317c2ae0b100970980177094b0304f02664cf865b378c4cb3bc",
"./bild/pz_boden.png": "430dadf275963903f7a7e6e0a2cb12bad80768a37e9c5543808fc68ba4e02201",
"./bild/pz_kugel.png": "de9f9d462177a9a5b4f22478b63cb51fac1bcb964874376cced3b6565daa55f7",
"./bild/pz_panzer.png": "633d12b3779e1993d45d0177d4a491ce8475e8de717c54bc5c9bb2a348c0a924",
"./bild/pz_panzer_detail.png": "daae9b27a462e8322d34357b2257d13ad042d39d98a1573d6146d9f60182636d",
"./bild/pz_puff.png": "84b00694473cc47107b0d7305fd24fa6b33c1e69a2a3cc4e320649d0f02bb6f3",
"./bild/pz_turm.png": "50adee0cb35685dbde129953d3ea8ef89a56184e07a472abcda14c17f0edab2b",
"./bild/sn_apfel.png": "a1f6633436eb7802ab2001b763d1cd65cde00dc58cf04d35ccde0adb5aed0d98",
"./bild/sn_boden.png": "2f16c37921503f4f35de7a4bca0a066f3e04cabe0e6cbef6fd74fd00e0ebc4b3",
"./bild/sn_glied.png": "50b0d6197b1e874112462d406e2d9f11c40ffa82285d874602bc875b10905b69",
"./bild/sn_kopf.png": "5470eee7dda4769b9c158212ebeef9de3e23dcb6e8a6b4ab012d0f5bf5b827ce",
"./bild/sn_kopf_detail.png": "58efac6a5d9a8ebc5d6e9770404c61cc7ab4d89394f38fafc21b3f21ca5f93aa",
"./bild/sn_schwanz.png": "8c8bf35e68df2fc72aab58619e4ac110739bd85f0306a2cbc52bea414749247e",
"./bild/st_schiff.png": "ee5dcd92e806c26a9fd43057ded32d844c4bd9bd3e4ee03e55b02efcf6885acd",
"./bild/st_schiff_detail.png": "3f33f9e0517455ee3cf87b926cc15640eebe63f9b67b253763d297533c470c2e",
"./bild/ui_medaille.png": "c13aa0577bdd6e60a4a8105158ace309f1165b1855bf91684c19362284ec33cb",
"./bild/ui_pokal_bogen.webp": "cbb016fb24d7a80513c94ea3b95c4c47a6e4ee068a602778313abcf898b4ad1f",
"./bild/ui_start.webp": "e27ff8bd2623c597a00c7abcca2996bb0fb3a10621fe4371d56ef758f9305f3a",
"./bild/ui_zuschauer.png": "2567ba3aff347d590c75c42da118706c495c9f43d78963386433b125bd540266",
"./bild/v4_stein.png": "35fbf4f0c642909f7aa96d7ebc4eee4e853bb97eee3ced458415627845836f6b",
"./bild/v4_stein_detail.png": "9428303e508f89c945e7d45b389766a59dda2281d33021a95ddace3deff23119",
"./css/base.css": "3aedeea0973612fc498f0b3a0669e70020193574ad553dbeb9e875ba2101e3f1",
"./css/buehne.css": "40213b878a7481db9d3c8e35f12135137f397fc7d4ac13268d61cfb7fe503413",
"./css/chrome.css": "0d21d971f618dc4d78e73ca0798e7840e5f8e5b8a697d0fdde9901b7a594f56c",
"./css/g_bojen.css": "df3524ae6e306bf1ef58ba32dfecbf3005b7de8742ac266e8f5ca0e2d3984fdb",
"./css/g_bombe.css": "d0162b69b4ad80dcdd423423b88cbea35974fc9bcf9ba42674a429657e59b4ac",
"./css/g_flotte.css": "a10575cd86f7acc1dc827147bf17a4ff93b5a9261af038b05b524e0708f8f22c",
"./css/g_hockey.css": "1783b0c8e620d479b569c9a7f979096984ef999081ae5b57783aa4501b20f218",
"./css/g_imp.css": "9561db876dd3a3aeb12678f6437b582227a07ee7fba40a4d1b29e1b3c0c97dd6",
"./css/g_koop.css": "76d4077301cd49d2d19b2cfb1f2757c5bee0f4c6a1d8875fba080c3c77185bd9",
"./css/g_leucht.css": "c1f5a33a988bbfa475ea63983c1fe8e4220c10d039cfc181851bfb51bae9b9eb",
"./css/g_malen.css": "cb6851d272218d809ca7c3c9ab398709865b5925a15d1d8802384578fcfa4720",
"./css/g_mu.css": "73fb3488c551b4b01aa98635e0319d0be79eca3496a43781879819e8dd576866",
"./css/g_panzer.css": "9b780f25708c4b6433e0e88e17a3083c4bb25c489d83cb95acbc87527d197db2",
"./css/g_pong.css": "6f621f628d80c2eccdab34917f8bd40a285b84e944061ee874b75ac7ddfeb92a",
"./css/g_run.css": "9a5c7b87ac0c2961877bde1be07ced6b8dd56021186c9320de0361427850dca3",
"./css/g_schach.css": "3d5d1a8e22b6059eb5378ae2e77462edbe5873ad7d08c546ea38bd8d5444dcf2",
"./css/g_schaetz.css": "06591485720bd7334bca74a2d95009eb168997800407cfa1b12c5ce38c2a5cd4",
"./css/g_schlange.css": "66a51f9da8cb46530283ca27b9c175d1b9e93e65282b582c57bbd90305294e48",
"./css/g_stern.css": "77b438c6d3a1a21854e766fac62045f846e4093b593b8e4fe9a51a7eec16c641",
"./css/g_team.css": "0ca97aad5fd83dda6029fc4a98b7c388325a7761e3dac38caf17fe2af97ca4d3",
"./css/g_tron.css": "30918319d2a59891d50d2765dcf0f4830765c7ec68027827b8b454e5dfa6985e",
"./css/g_vier.css": "270c61ecc7b704811bd4e7f31aedccf43f544af853605e6974ab441bb418b89b",
"./css/g_waage.css": "d9402eaa815d33ee7be308ee8d758effbb2b6e9431564a0eeed6e7820610733a",
"./css/g_wort.css": "af518ff74aa01ebc2005a174361ec23b102b86ea408cb8564bd82a8a4ff8d826",
"./css/games.css": "1e1124c1bcc409c08bc8a082814047fc909486975fec9bc35f593e68b148e56e",
"./css/joypad.css": "0d806cc1d134a46b23b6dc8786b64f84a3ef43f9817458d38a0097b06da0000e",
"./css/sperre.css": "8e27a3df5fddc25e9e28efc17ace737d2c6b2fea4c3e86e4616d7d64206d2302",
"./icon-192.png": "08f765a74cab869f5c7ab26b566deae389c4bf6ef265287a105585d3f1f1ccc3",
"./icon-512.png": "46bd55e5dce7d82af729fa9e167d8c1cab9dc8522ec4942ac41301f424c8609e",
"./index.html": "5127f14179f3e10a5329d5f2a6335c64c0e9fde07a31235a4d1f698153d9ca02",
"./js/core/blick.js": "379bbb20ffa4eda8165cc4d992364aa6d36226bb77aa7d7e78c87a2423172842",
"./js/core/blick_code.js": "b2289ff8a4e3139246b26b3e6898d66ced5ce5e5533edfbe6154b307c3b78008",
"./js/core/blick_gast.js": "32ba706f5a9c50adf195c8675003731bdcfdb11213518f4f64a1a90609cda088",
"./js/core/blick_schule.js": "cf069b8b8e7074208b4344342c8bc3f60219e38116abdc8754a57d3db7814c36",
"./js/core/duell.js": "305790b39e96665e76f197ca38bf988b6364d34c111e004423d86e4152ffe0c8",
"./js/core/events.js": "3f7d2c2f7684a25586b0eb6c2f14a1f082a5af03d1601b6add3d1faf214328a3",
"./js/core/glossar.js": "ee25181da4ff70869f2860f076abf9a8bd5604a37089d46f77256482a8151f69",
"./js/core/guest.js": "c1c5d257e95bb20d37c10ec9ea50302b6fe8f1486d6ad36425138890e20d6f97",
"./js/core/header.js": "7ca0319e7a934b219d67371b5ad59f049e77cd018a01827ba85105553b564fb6",
"./js/core/host.js": "7864d3768f9b374592fe22a176fc6fde4be9308cd5c411e156d99c4cb4b8b6c3",
"./js/core/init.js": "05a6e99e77537288cb817e4861aa9547b6b77b24926006cbf21f4c13f7a813a4",
"./js/core/join.js": "674374325ea57478855a534a45d29baf1ad6bd644d452a638e26ec8fe431779a",
"./js/core/kampagne.js": "ab36677009ae0377fea63d252fe9bf8cb99a66729a2958333ea00bceb07eafad",
"./js/core/lobby.js": "8916230b3cc38fedd1225c2535cd37988cfe9bce773271e96f0355a64f5ce235",
"./js/core/moodle.js": "af7dd3add78eed5530a271e68cd1d85e0ad77495ea16a2a4c826c7218ab5c378",
"./js/core/netz.js": "5c8c2843c9ce29ab03903566f8af5fccfd2184b0be395a293859aecafe49afc6",
"./js/core/paare.js": "7ba16062b2d86b71f0530132e30a4bc2b46103dd204a35433102676d9428bef6",
"./js/core/raumturnier.js": "9811fa94d917c41040807ea14056dc0008fa7e2df1c4c3695571cf81e713a521",
"./js/core/room.js": "38ed8c913bc5e960563da108727584832088a51f7d301a3c3aca643727c07ba6",
"./js/core/rtc.js": "eb2ae5b345d85c026ac65157d1c3c81ea5b2b1d403fd0de1dc7e5c3ad08ccf5f",
"./js/core/scorm.js": "8cdafd6df4905950674befb9e2960afd13938de1389adb465e4adc08f127c837",
"./js/core/solo.js": "0ee4237c0dffe2da4cc2b43095e01a37379209607166a131f91795bcd24ff68e",
"./js/core/sperre.js": "12bf8b62f3337d043ff8d2f427339562890aa82f0f8a245a1b642b564667121c",
"./js/core/state.js": "bdd570a3d35376d845bcebec3332496e6aa8ff65ee8732d0c0a5c417378fb851",
"./js/core/ui.js": "17207f5b74cb09e44573e4afc23a5b8b186a39099a75a28541dddb15000ca738",
"./js/core/ui_anzeige.js": "7261c48d9ae7d4349a6ddb097cc762cc16eef6246958aed6b6ed62f1d0f9e0c5",
"./js/core/ui_dialog.js": "a96c4b1fde7aa8105eec3500080327633c2dfaae97d63d0c24e0959cd8c047a5",
"./js/core/ui_start.js": "70ae3f59bd41fab6327ba595b86cab22a172b564ace3b2e2d8e11e24f75557cf",
"./js/core/ui_zugang.js": "9edf205aa5e1dd27bdc66483c9d514d2909ead2a2c049ab28f5814b3c2c05d57",
"./js/core/util.js": "a48b537df23d511e1b9984e25f20ae85240fa09a143d98098946bb765d9742e3",
"./js/fx/bild.js": "fbd277dda116b9407eca7c5ca5975a25fa50db08d2048e7f27400dad49eda28b",
"./js/fx/buehne.js": "15be2dd437f12234319a0849960fec536add307b9b8e960e0f9239db1050a701",
"./js/fx/joypad.js": "d07e91f5bf5233f880f612fdfb0d1b198bb74ee8bfb926633ef63c9ebd5b153a",
"./js/fx/klang.js": "602d2be266f6632164cca19108b01f483224e477bfccd7ca02f67f759ab73ae6",
"./js/fx/rahmen.js": "243f46aa0076ecce5ced538d47347be1ae5a65044fd508482d3a5957ac47b504",
"./js/fx/saft.js": "58f0573a4c5a35503022b8d0234d98e67b932965bcb4f322ca820fe09598de22",
"./js/fx/symbole.js": "8eb6d79bc966dd771a6aee69455a6272f2120697728c33ded24d1870897addec",
"./js/games/_registry.js": "b1b05eb88514ee125f4b32b6f45a59f1c402c6f562e50af9aad1f5b2c5938ccc",
"./js/games/bojen.js": "873e54a580aa5568ab5a32238f80a7b47f1e6181a9b37b97b72ca3ea3e3c4219",
"./js/games/bojen_kern.js": "ef0e95e654907705e760352abd8142ea578b7e4da60ecdcd02626fc377754fa4",
"./js/games/bombe.js": "b07978ce39230577bfbd29d74eb3d217b114b69cbaf7633296b3dbdef3581449",
"./js/games/flotte.js": "b2e8bebfcf26df8529ee28422283de0a9a8678dcf7bf0892561fc2b4e543b747",
"./js/games/hockey.js": "9b1683be48c4cc8af97fbb6327219866a48c145075eff314260a56050163dd9a",
"./js/games/imp.js": "b91afc97c1a0c616fda0a64e86c5ecca8f6f454dc97e6a661bb69d40c73a1097",
"./js/games/koop.js": "49921f11b709e828d8da57941837e7c846420cee401e85f1e016a921318d4764",
"./js/games/koop_bild.js": "10014bb92b2da76b7724bfd72a288d1953bd8adbb927ba329f4ff7db42f7c4cd",
"./js/games/koop_bots.js": "d71ddf87cd61e516f5bbcda02d386acf795e5ca7a47b569d35af5ab521c47fc0",
"./js/games/koop_daten.js": "502b9e77e66074949425a4338d8302086092ee13e2dd3b43e3f0588ea8c467ec",
"./js/games/koop_feld.js": "8f5d9a116df7dcee33481e91de4199454319fb2cb2c93c6ef6299874cd8243dd",
"./js/games/koop_kampf.js": "2102e64d509694304ea00fd456431ef95f69999f69d9cccf4072a32dc7ea8fc3",
"./js/games/koop_netz.js": "1756f726bfbbeb788c6bcd40769a86277797c5e3223efd63fb7ae5102083ead1",
"./js/games/koop_partie.js": "d3e3a2c60f126bf0c1bca42748d3d4816cb82e4669572b9ec5660464b786e505",
"./js/games/leucht.js": "33405ecd06b6c926cdee4e4b9c8ea1aa943d479518f5f36747c58a503d7d95b2",
"./js/games/malen.js": "9237da1fe634178bdae49fd89340e1604ca67e0bc006899da612a7b46b511f66",
"./js/games/mu.js": "63473cc35304ae50ea5b29ea16783269dbb4670589a825292fc8278f256469e1",
"./js/games/panzer.js": "9200ec03dd621c3a9b645534491e2ca38521f1b4fdb1b6143aaf59409e3ba96b",
"./js/games/panzer_kern.js": "83b6abe84f097023638dda80fbd97f0c8630eaf9f0ffcb6986a2135ea5fcf553",
"./js/games/panzer_ki.js": "e8f9f4dad82e13c106c4e4d94102ff3a9495b9705ddf048303aca58502cae89e",
"./js/games/pong.js": "0f9d1400412309d67da5ed013b38267e82212f89163a8e60971a7002d6be1724",
"./js/games/run.js": "21abb9a21822f9086e7a7f935dbefa2650593308e57474b47251f5ed56fce565",
"./js/games/schach.js": "c4924c08dbf61a5c4ed4ebbb6404a2e362172dada3444ea08342c85c0b42d1fc",
"./js/games/schach_bot.js": "8100e6e896a76e5811dc6df0a4cf180c12ada1c88d09610cc7f9cd419ecbc105",
"./js/games/schaetz.js": "8f0c051edaf3983e940e1d88f5b31e139f3f82d26bc016ce2ec19f8b9d799e0a",
"./js/games/schlange.js": "1a004353b92600f05be52ee0f2309e2ebd480e4206687a4ee377e1071b4411c2",
"./js/games/stern.js": "268498139f18dc6a5901154f3fcb06e48642e44e73a2eee2c1c0d38e31d9080e",
"./js/games/stern_daten.js": "7acd622008906801fe1e9d9ebedec30afa1347534955ff24da3869ba0de122cc",
"./js/games/stern_kern.js": "31fbb6a6d03aadf87dbdd8d21677a4c79318931c8baf5f092b867ae331017b36",
"./js/games/stern_strecke.js": "79d4c01567e22d77615d6173a1fd367284f14d3adb8f15b181202c8e33586b34",
"./js/games/team.js": "77ec28e8ef5af1bb0114e85a9b7af3a85f80f9f7bf6ac6a78fe66a9fc8e4a8bb",
"./js/games/tron.js": "f19e07c23bdc521c1fe345cde79fb079bad3308fed6c82d561b951ed221e5415",
"./js/games/vier.js": "88d44a48431e438d2c7a4fbec86fc2ad02d116d385675424a68ae4dfbbbe9c7d",
"./js/games/waage.js": "1396dced837df06a2b92306fd7080f633700c2d6e32032b00479ca84181bbe45",
"./js/games/waage_bild.js": "ff72a2c9363854dd4b2ff439d6dff93d3adb215efbac0b1592d00040d4c74abf",
"./js/games/waage_kern.js": "e79ff10d8c8d6f9992578fa7295d7d6a4217f2f871b894dde78591a545ee578a",
"./js/games/wort.js": "36ce945b67593be2585d73fa82cee814c11283b817f94d39ca347be5a7bf7f66",
"./manifest.webmanifest": "c2bcf25a6dc55036d727af61370e028922a7a110b5ab6a6a1bdf03991eb83e1d",
"./pwa/frueh.js": "76da47682acc2693f6b6c70b032a2d52151140dd8cc7041cc56eb3fd8e87de51",
"./pwa/huelle.css": "828ee92387ba61d0209d66c42671887edab82cf627b90a9c54cff7ce8fe48d73",
"./pwa/huelle.js": "392cf7841c76aef7fb8d9d3f6f0a29cc17750a71769f7f1e7a8bc0618720a1ef",
"./pwa/w1.js": "88eff212235ab081a6ae8e08460b3dd94c576e3bc4f9db66799ac8646edf73bf",
"./soll.json": "c21038f1d33637ff28b807932b453ea958c10ae612fe4f19f30613901cb79807",
"./vendor/jsqr.js": "9f31efacbab64df71257225ba4175c0ab4ea6c3b742aa58c584074ea848ecd8d",
"./vendor/qrcode.js": "63fc3e99b0818803f484f92582d8704cf39daf5146d9b02300fd9c63914fdea0"
};
// Höchstens so viele Einträge sind in der Installation gleichzeitig in Arbeit (Abruf oder Hash): schont Pages und den Speicher.
const PARALLEL = 6;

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
// Vollständig: der Cache besteht und enthält jede Precache-Adresse dieser Fassung. Nur so einer wird freigegeben.
async function vollstaendig(name) {
  if (!(await caches.has(name))) return false;
  const da = new Set((await (await caches.open(name)).keys()).map((q) => q.url));
  return ASSETS.every((u) => da.has(new URL(u, self.location.href).href));
}

async function sha256(buf) {
  const d = new Uint8Array(await crypto.subtle.digest('SHA-256', buf));
  return Array.from(d, (b) => b.toString(16).padStart(2, '0')).join('');
}
// Eine Antwort aus einem Cache der eigenen Familie, deren Bytes genau die Summe des Baus haben; sonst null.
// Jeder Fehler im Hash-Weg heißt nur: aus dem Netz holen.
async function ausVorrat(u, vorrat) {
  const soll = SUMMEN[u];
  if (!soll || !(self.crypto && crypto.subtle)) return null;
  for (const [name, c] of vorrat) {
    try {
      const r = await c.match(u);
      if (r && r.ok && (await sha256(await r.clone().arrayBuffer())) === soll) return { r, eigen: name === CACHE_NAME };
    } catch (e) { /* nächster Cache */ }
  }
  return null;
}
// Netz: nur eine 2xx-Antwort mit genau den Bytes des Baus zählt. Eine Drosselseite, ein Anmeldeportal oder eine noch alte
// Datei vom CDN verwirft die Installation, der nächste Versuch holt neu. Ohne Summe oder ohne Hash nimmt er sie wie bisher.
// Der Körper wird einmal gelesen: ein abgebrochener Abruf scheitert hier, vor dem Schreiben, und nichts liegt doppelt im Speicher.
async function ausNetz(u, signal) {
  const r = await fetch(new Request(u, { cache: 'reload', signal }));
  if (!r.ok) throw new Error('Precache ' + u + ': HTTP ' + r.status);
  const buf = await r.arrayBuffer();
  if (SUMMEN[u] && self.crypto && crypto.subtle) {
    let ist = null;
    try { ist = await sha256(buf); } catch (e) { /* ohne Hash wie bisher */ }
    if (ist !== null && ist !== SUMMEN[u]) throw new Error('Precache ' + u + ': Inhalt passt nicht zur Summe');
  }
  const kopf = new Headers(r.headers);
  kopf.delete('content-encoding'); kopf.delete('content-length');   // der Körper ist schon entpackt
  return { r: new Response(buf, { status: r.status, statusText: r.statusText, headers: kopf }), eigen: false };
}
// Alle Einträge mit höchstens PARALLEL gleichzeitig; der erste Fehler bricht die laufenden Abrufe ab und startet keine neuen.
async function sammeln(vorrat) {
  const stopp = new AbortController(), aus = new Array(ASSETS.length);
  let naechster = 0, fehler = null;
  const arbeiter = async () => {
    while (!fehler && naechster < ASSETS.length) {
      const i = naechster++;
      try { aus[i] = (await ausVorrat(ASSETS[i], vorrat)) || (await ausNetz(ASSETS[i], stopp.signal)); }
      catch (e) { if (!fehler) { fehler = e; stopp.abort(); } }
    }
  };
  await Promise.all(Array.from({ length: PARALLEL }, arbeiter));
  if (fehler) throw fehler;
  return aus.map((a, i) => [ASSETS[i], a.r, a.eigen]);
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    // Vorrat: alle Caches der Familie, der eigene zuerst (gleicher Name bei neuem Skript: nichts holen, nichts überschreiben)
    const namen = (await caches.keys()).filter((k) => k.startsWith(CACHE_FAMILIE)).sort((a, b) => (b === CACHE_NAME) - (a === CACHE_NAME));
    const vorrat = await Promise.all(namen.map(async (k) => [k, await caches.open(k)]));
    // fail-closed wie addAll: erst alle Antworten sammeln, dann schreiben; ein Fehler verwirft die Installation
    const antworten = await sammeln(vorrat);
    const cache = await caches.open(CACHE_NAME);
    try {
      await Promise.all(antworten.filter(([, , eigen]) => !eigen).map(([u, r]) => cache.put(u, r)));
      // „Aktualisieren“ in einer älteren Fassung kann diesen Cache beim Schreiben gelöscht haben: dann gilt nichts als fertig.
      if (!(await vollstaendig(CACHE_NAME))) throw new Error('Precache unvollständig');
    } catch (e) {
      if ((await freigegeben()) !== CACHE_NAME) await caches.delete(CACHE_NAME);   // kein halber Cache bleibt liegen
      throw e;
    }
    if (!(await freigegeben())) await setzeFrei(CACHE_NAME);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(freigegeben().then((frei) => raeumeAlte([CACHE_NAME, frei])).then(() => self.clients.claim()));
});

// „Aktualisieren“: nur einen vollständigen eigenen Cache freigeben und nur die bisher freigegebene Fassung räumen, nie den
// Cache einer Fassung, die gerade installiert. Weitere alte Caches räumt das nächste activate.
async function freigeben() {
  const vorher = await freigegeben();
  if (!(await vollstaendig(CACHE_NAME))) return vorher;
  await setzeFrei(CACHE_NAME);
  if (vorher && vorher !== CACHE_NAME) await caches.delete(vorher);
  return CACHE_NAME;
}

self.addEventListener('message', (event) => {
  const typ = event.data && event.data.typ, port = event.ports && event.ports[0];
  if (!port) return;
  // Ein unvollständiger eigener Cache wird nicht angeboten: sonst stünde „Aktualisieren“ da und täte nichts.
  if (typ === 'status') event.waitUntil(freigegeben().then(async (frei) => port.postMessage({ frei, neu: (await vollstaendig(CACHE_NAME)) ? CACHE_NAME : frei })));
  else if (typ === 'freigeben') event.waitUntil(freigeben().then((frei) => port.postMessage({ frei })));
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
