// Werft-Arena · Service Worker (Prototyp PWA, Muster Kladde app/service-worker.js)
// Alles aus dem Speicher, auch die Seite · Logineo (fremde Herkunft) nie anfassen · eine neue Fassung gilt erst
// nach „Aktualisieren“ (Zeiger auf die freigegebene Version, Zero 20.10. bei der Kladde).
// Abweichung von der Kladde: Eine fehlende Datei bekommt offline NICHT index.html, sondern einen Fehler.
// Sonst liefe ein unvollständiger Cache still grün (Prüfpunkt G1); die Hülle zeigt den Fehler sichtbar an.
const CACHE_NAME = "werft-arena-app-v16.120-b92acffb1a";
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
"./bild/mu_brett.webp",
"./bild/mu_deckel.webp",
"./bild/mu_stein.webp",
"./bild/pz_block.png",
"./bild/pz_boden.png",
"./bild/pz_kugel.png",
"./bild/pz_panzer.png",
"./bild/pz_panzer_detail.png",
"./bild/pz_puff.png",
"./bild/pz_turm.png",
"./bild/sc_brett.webp",
"./bild/sc_s_B.webp",
"./bild/sc_s_K.webp",
"./bild/sc_s_N.webp",
"./bild/sc_s_P.webp",
"./bild/sc_s_Q.webp",
"./bild/sc_s_R.webp",
"./bild/sc_tisch.webp",
"./bild/sc_w_B.webp",
"./bild/sc_w_K.webp",
"./bild/sc_w_N.webp",
"./bild/sc_w_P.webp",
"./bild/sc_w_Q.webp",
"./bild/sc_w_R.webp",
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
"./css/ende.css",
"./css/g_bojen.css",
"./css/g_bombe.css",
"./css/g_flotte.css",
"./css/g_hockey.css",
"./css/g_imp.css",
"./css/g_imp_reihum.css",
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
"./css/geteilt.css",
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
"./js/core/ende.js",
"./js/core/events.js",
"./js/core/geteilt.js",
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
"./js/core/zoom.js",
"./js/fx/bild.js",
"./js/fx/buehne.js",
"./js/fx/joypad.js",
"./js/fx/klang.js",
"./js/fx/rahmen.js",
"./js/fx/regung.js",
"./js/fx/saft.js",
"./js/fx/symbole.js",
"./js/games/_registry.js",
"./js/games/bojen.js",
"./js/games/bojen_hafen.js",
"./js/games/bojen_hafenbild.js",
"./js/games/bojen_kern.js",
"./js/games/bojen_modi.js",
"./js/games/bojen_zugleich.js",
"./js/games/bombe.js",
"./js/games/flotte.js",
"./js/games/flotte_bild.js",
"./js/games/hockey.js",
"./js/games/imp.js",
"./js/games/imp_reihum.js",
"./js/games/koop.js",
"./js/games/koop_altar.js",
"./js/games/koop_altar_bild.js",
"./js/games/koop_bild.js",
"./js/games/koop_bots.js",
"./js/games/koop_daten.js",
"./js/games/koop_feld.js",
"./js/games/koop_figuren.js",
"./js/games/koop_kampf.js",
"./js/games/koop_klang.js",
"./js/games/koop_netz.js",
"./js/games/koop_partie.js",
"./js/games/leucht.js",
"./js/games/leucht_kette.js",
"./js/games/malen.js",
"./js/games/mu.js",
"./js/games/panzer.js",
"./js/games/panzer_bild.js",
"./js/games/panzer_kern.js",
"./js/games/panzer_ki.js",
"./js/games/pong.js",
"./js/games/run.js",
"./js/games/schach.js",
"./js/games/schach_bot.js",
"./js/games/schaetz.js",
"./js/games/schaetz_bild.js",
"./js/games/schaetz_hand.js",
"./js/games/schlange.js",
"./js/games/stern.js",
"./js/games/stern_bild.js",
"./js/games/stern_daten.js",
"./js/games/stern_kern.js",
"./js/games/stern_rennen.js",
"./js/games/stern_strecke.js",
"./js/games/stern_tausch.js",
"./js/games/stern_wettflug.js",
"./js/games/team.js",
"./js/games/tron.js",
"./js/games/vier.js",
"./js/games/waage.js",
"./js/games/waage_bild.js",
"./js/games/waage_kern.js",
"./js/games/wort.js",
"./js/games/wort_brett.js",
"./js/klang/bojen.js",
"./js/klang/bombe.js",
"./js/klang/flotte.js",
"./js/klang/hockey.js",
"./js/klang/imp.js",
"./js/klang/koop.js",
"./js/klang/leucht.js",
"./js/klang/malen.js",
"./js/klang/mu.js",
"./js/klang/panzer.js",
"./js/klang/pong.js",
"./js/klang/run.js",
"./js/klang/schach.js",
"./js/klang/schaetz.js",
"./js/klang/schlange.js",
"./js/klang/stern.js",
"./js/klang/team.js",
"./js/klang/tron.js",
"./js/klang/vier.js",
"./js/klang/waage.js",
"./js/klang/wort.js",
"./manifest.webmanifest",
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
"./": "a57801323c41fe86d15c56c5f7b0608975d77aa05847719409e67ad6c8115399",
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
"./bild/mu_brett.webp": "1ed2a40d0e6cdeedfbdbb6607740dc33fae9b8c65a0933b1a50aacfafc888864",
"./bild/mu_deckel.webp": "b527144fcd5f637acf323a932c873c47034632b1465b57f8794c6a5dc00ebeb8",
"./bild/mu_stein.webp": "0e04a7297a576633356667669acb63a08bfadc80083c393619c6cc531c5bc146",
"./bild/pz_block.png": "2afc8e7d0d7d1317c2ae0b100970980177094b0304f02664cf865b378c4cb3bc",
"./bild/pz_boden.png": "430dadf275963903f7a7e6e0a2cb12bad80768a37e9c5543808fc68ba4e02201",
"./bild/pz_kugel.png": "de9f9d462177a9a5b4f22478b63cb51fac1bcb964874376cced3b6565daa55f7",
"./bild/pz_panzer.png": "633d12b3779e1993d45d0177d4a491ce8475e8de717c54bc5c9bb2a348c0a924",
"./bild/pz_panzer_detail.png": "daae9b27a462e8322d34357b2257d13ad042d39d98a1573d6146d9f60182636d",
"./bild/pz_puff.png": "84b00694473cc47107b0d7305fd24fa6b33c1e69a2a3cc4e320649d0f02bb6f3",
"./bild/pz_turm.png": "50adee0cb35685dbde129953d3ea8ef89a56184e07a472abcda14c17f0edab2b",
"./bild/sc_brett.webp": "3300cd9e63630f989b054cf610ee4080cd5dadaaf656cdc10fae61a579f852de",
"./bild/sc_s_B.webp": "257b62ba397096b4e1c2fd03f44043d5627f47d205a1fd3f716867652f080fe5",
"./bild/sc_s_K.webp": "264c0b24bfe172611c48cdab3e253ac2fdc21365d497cd812a730b0d1480ef15",
"./bild/sc_s_N.webp": "d2ec9bd668aea10247ab6b082d1f42a754a55a49db397522f2528febebdf1c3c",
"./bild/sc_s_P.webp": "2a0ce8291a33ce26a348ada7055b69aba358fd2605dedab9a00fb735e2a4288e",
"./bild/sc_s_Q.webp": "f4032be93592a175ccd2eaf53f28e436495b677a5b304e07aa1a7426d16e8647",
"./bild/sc_s_R.webp": "8ea26db3a5026f2499976e5b55801ab8f39297025300f25de91a15d00d8893c8",
"./bild/sc_tisch.webp": "710a9394a8cf08ed133773ad15db5d70a5991f879eabac3cd1aa79eb9f966868",
"./bild/sc_w_B.webp": "5a1ff8dfdcf97f75d534dd46b455a88bd82cfbf509ffb008b8f8c652d8631c5e",
"./bild/sc_w_K.webp": "83d5b0f2f47435db4f0764738b8767dfbe3b693fee589f6bdcb2f13e203f590e",
"./bild/sc_w_N.webp": "80fdeb68228e1aeb2cee1e3fa23c7df4f1294ddafe302b7f0717aade8dbe654f",
"./bild/sc_w_P.webp": "f348bc003d8be24a0bdc4a7745c4b89ae9e98a96738fc67091f034796ed79a66",
"./bild/sc_w_Q.webp": "c13c51ba65789bd34d8cd5696c9ac43968323bd25bdb0acf9282f8be487b4348",
"./bild/sc_w_R.webp": "e8dcac3b3c7519cbefb118c6e45315fc67ad3bc5dab5ec326368470c75e53f13",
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
"./css/base.css": "925df38485fc4223681ef9d82091fad5f885966af2cb3b4caa8fcbd91048ffe8",
"./css/buehne.css": "371a039c08916fc9937887a656e725c1dba6e61914f3f7043b9be7e16a2cb7e7",
"./css/chrome.css": "11c7bc6f246ffe06fc659126e82c69b3ef3647ffe9c68f4bd5754399b704f66c",
"./css/ende.css": "d7ac1890e84c6bd2de746c8551dbe6571d673c604c22e61fbefe6a2c7b87bc9b",
"./css/g_bojen.css": "76589f01387804b8b93f8663a6b54e34e0569e013e43c056986438a17863ddd4",
"./css/g_bombe.css": "77514e2d4651b2b605b64ee56183c5bb8211f26c9eae2d4d2f7bb26132a2ae2f",
"./css/g_flotte.css": "66632cdac682972be44c1e8f0a43c626fb9d14c0f7558181ebe1ca4daa7b35c5",
"./css/g_hockey.css": "27a34361ce88fc4fd6f8fc5d982ea97d59f7985b626a8e851879fed5a9efb630",
"./css/g_imp.css": "31297e5f44641b06d8a86a2872a73fff8dce901bf07367bf2256a536de9e22c6",
"./css/g_imp_reihum.css": "a38b1ae0ba9afd71ccb088fe245dba876c78473038c31ba5e5288a7bff06f5ed",
"./css/g_koop.css": "d33b58a3c862532937e5705567b658bfa83dd3ab8ed5d7778028d7e758ee1f63",
"./css/g_leucht.css": "3146f52ca0ee01f54a8cd507d0e9eb0ed22c32af2b49d0b8207dbd1d47f9b1d6",
"./css/g_malen.css": "de340300ef4f5394282e160a420d9b05fd75cdfa33343163f21f1c84d55ff9e4",
"./css/g_mu.css": "035c5bb5ebb8231b324394d349ac05e10cc1b156341d1c1c28ba8e3084e0ce15",
"./css/g_panzer.css": "9b780f25708c4b6433e0e88e17a3083c4bb25c489d83cb95acbc87527d197db2",
"./css/g_pong.css": "1065a27364173934f7dcce7200100dd0ec8190fbd0bba4741eafaa0312a7f1a2",
"./css/g_run.css": "05f4096a8afa26842df1f1912ad4892f9920df09cd3709fa1afb029114ee32ea",
"./css/g_schach.css": "09fbde9bb1a8719bb13b1dd035098467d2bcf3dd0447d04377d45460d1684edb",
"./css/g_schaetz.css": "c1cf7265c5cf068a3a9120ad0d66d7b598ace89a94a65b99ddee25fad6c6f345",
"./css/g_schlange.css": "0d2daf129fa7f3c2c0f835984168e85ad4d8eb491e8a0836dad565c9987d661b",
"./css/g_stern.css": "d1928d40edcec736139d9402396c917b55a91cd8d95ddb0c5822dbbb756cdeea",
"./css/g_team.css": "de1893bf587803c34d63136aab6516a5df96d3c75617fc697f030ed1bf5666d3",
"./css/g_tron.css": "9caf1b986986a4d650769a2562fa9a60623761a1b4232df080b4ea3dcd7c2f9c",
"./css/g_vier.css": "afdb8db6613c785e4d9b4e8cca00a952cb1038cedeb601aecc04127aaba79acb",
"./css/g_waage.css": "d9402eaa815d33ee7be308ee8d758effbb2b6e9431564a0eeed6e7820610733a",
"./css/g_wort.css": "3775c35824b850da00ce4967765cb2271b6dc9d13e2db97880ed10036c75eb5d",
"./css/games.css": "d1dfc4c6338ff4d8322982e3fcef54a3a5efc594b72cd9503744659540818e01",
"./css/geteilt.css": "468cd39107b4311f40eb7311b3c515c1c5e0f5e9e635ae8c1d6a8a733f51df62",
"./css/joypad.css": "427e0a15b55de700a5449daa98fc8463dfc4e7efa528ccaefcb2313b9b0281f5",
"./css/sperre.css": "8e27a3df5fddc25e9e28efc17ace737d2c6b2fea4c3e86e4616d7d64206d2302",
"./icon-192.png": "08f765a74cab869f5c7ab26b566deae389c4bf6ef265287a105585d3f1f1ccc3",
"./icon-512.png": "46bd55e5dce7d82af729fa9e167d8c1cab9dc8522ec4942ac41301f424c8609e",
"./index.html": "a57801323c41fe86d15c56c5f7b0608975d77aa05847719409e67ad6c8115399",
"./js/core/blick.js": "f13038b755bc8535324073c98a14ae62c1a9c40d35a0e6f802ebfed5b2e420c1",
"./js/core/blick_code.js": "b2289ff8a4e3139246b26b3e6898d66ced5ce5e5533edfbe6154b307c3b78008",
"./js/core/blick_gast.js": "546a0979e4a775ba72b65ee91030a61bb8b86a0cb89cc9520f54e0eb1085c978",
"./js/core/blick_schule.js": "cf069b8b8e7074208b4344342c8bc3f60219e38116abdc8754a57d3db7814c36",
"./js/core/duell.js": "305790b39e96665e76f197ca38bf988b6364d34c111e004423d86e4152ffe0c8",
"./js/core/ende.js": "3b7277dd253e1dc80ca1ce72d6be3f2932d09600dfd2719eca90a1c7b035168d",
"./js/core/events.js": "4c93b51a2e00936f893969c8b130dea2d4dfbf0c1ce5380f724b80ee9061ec2c",
"./js/core/geteilt.js": "84f3ca761c8d2063cc1adadc23f68a9cdffeb970bff728b254456412bf97e872",
"./js/core/glossar.js": "ee25181da4ff70869f2860f076abf9a8bd5604a37089d46f77256482a8151f69",
"./js/core/guest.js": "350d012055e00eb7e74873e7fd7d7c992a03e2da7413cf2c4f1ff672985b8e62",
"./js/core/header.js": "f9d78cd69e3a1a8946f0bd55f43b4b84b92c17bbbabb0bc8624215f2c3e2dcf4",
"./js/core/host.js": "7864d3768f9b374592fe22a176fc6fde4be9308cd5c411e156d99c4cb4b8b6c3",
"./js/core/init.js": "070b443600f08a1a9ad18b44d8d9d3576fba0afa0fb3a1439bb3094fa5a2f108",
"./js/core/join.js": "674374325ea57478855a534a45d29baf1ad6bd644d452a638e26ec8fe431779a",
"./js/core/kampagne.js": "a621ce400972c542e7fb81e62ad43df70112d0254fa19704c4b67ddb787a01e4",
"./js/core/lobby.js": "8916230b3cc38fedd1225c2535cd37988cfe9bce773271e96f0355a64f5ce235",
"./js/core/moodle.js": "af7dd3add78eed5530a271e68cd1d85e0ad77495ea16a2a4c826c7218ab5c378",
"./js/core/netz.js": "5c8c2843c9ce29ab03903566f8af5fccfd2184b0be395a293859aecafe49afc6",
"./js/core/paare.js": "c8a7b4df5d502b62d444d1a427d02c492f42619b095b390b7e17f2d690631633",
"./js/core/raumturnier.js": "9811fa94d917c41040807ea14056dc0008fa7e2df1c4c3695571cf81e713a521",
"./js/core/room.js": "38ed8c913bc5e960563da108727584832088a51f7d301a3c3aca643727c07ba6",
"./js/core/rtc.js": "eb2ae5b345d85c026ac65157d1c3c81ea5b2b1d403fd0de1dc7e5c3ad08ccf5f",
"./js/core/scorm.js": "8cdafd6df4905950674befb9e2960afd13938de1389adb465e4adc08f127c837",
"./js/core/solo.js": "c5afdf66418ff6308c86752fbc0957dfd570a67a34c46c787b472e565a5200e4",
"./js/core/sperre.js": "22afdd1eb435cb569cf2b58c0e4574ff3bd06a53cb2dacd61bc8b1b3e9678207",
"./js/core/state.js": "5eb7c9c284c6f7015f429dfadc9b96986bda9d781d01b0ecaa0dfce6aa3c31f1",
"./js/core/ui.js": "00aab9997797663d45d7194aa95a671a390d1c3969cc68d6eb7f27df743ff846",
"./js/core/ui_anzeige.js": "ecb8730b00968ad345ff52ad8033e2c517f387cb9a715378c74a744a3e9ddad9",
"./js/core/ui_dialog.js": "a96c4b1fde7aa8105eec3500080327633c2dfaae97d63d0c24e0959cd8c047a5",
"./js/core/ui_start.js": "70ae3f59bd41fab6327ba595b86cab22a172b564ace3b2e2d8e11e24f75557cf",
"./js/core/ui_zugang.js": "29a98567ed2d7f383f4d5f926ef95919744ce10fcb3281ccd5bfe22f94014406",
"./js/core/util.js": "2e74a2828b30e3e8b9d01f4d4923ea8156e9e1f077e9383d97febe9402bc28bb",
"./js/core/zoom.js": "fcf12d94058ff5eeb687a01dfa9aa81b0c77c176781171bbfd210f2f9a3db970",
"./js/fx/bild.js": "8e494f251f5f8c3177853671c5b3928e9dcd541c974129184bdb73d594e8863c",
"./js/fx/buehne.js": "1644b87d72aae71045d0374858723f50bcd85c52fb884e24149bbb1d53d7bd6a",
"./js/fx/joypad.js": "f63a24645a69a361fe17da994082d6c3f9fe8900dd1e3eb580dcc30495ea6ed7",
"./js/fx/klang.js": "8a7a5f8d172fac0fc85bf51e55deb699c70a9aef1c83b39afc3747c3e25f0d19",
"./js/fx/rahmen.js": "243f46aa0076ecce5ced538d47347be1ae5a65044fd508482d3a5957ac47b504",
"./js/fx/regung.js": "6de38ace28b9bbece9f22c68e587c702c0ba7a2b3ae0f7deea36753ac22a4b8d",
"./js/fx/saft.js": "a0aa2f6070f9cd1e907216949aec78a15ca144853c1ad5e4d82f97feb761c229",
"./js/fx/symbole.js": "8eb6d79bc966dd771a6aee69455a6272f2120697728c33ded24d1870897addec",
"./js/games/_registry.js": "b1b05eb88514ee125f4b32b6f45a59f1c402c6f562e50af9aad1f5b2c5938ccc",
"./js/games/bojen.js": "ffc008a66fbd9988da4d0c9e7231a48eb16c8308a1faa0eb565d39fd033a3b1a",
"./js/games/bojen_hafen.js": "d9dba5f33179fd7a8ced422a276b9aaca98c6bea599847a7db7332fa256dfd41",
"./js/games/bojen_hafenbild.js": "ddbe06a51c1319f3324cef0b30106a4e3fb38c6f5f0b0f42b1e798f54d5a8aae",
"./js/games/bojen_kern.js": "ef0e95e654907705e760352abd8142ea578b7e4da60ecdcd02626fc377754fa4",
"./js/games/bojen_modi.js": "7274a5a9725f112c9822e7cbfbc511b3331d3376508b35e6bd26ab90c1377534",
"./js/games/bojen_zugleich.js": "2ded4896c7f4e33ac8f6f7bd2290eb1cb0ad6e39069bb3490f15328b1a1bdba0",
"./js/games/bombe.js": "05522ad586eda61cd2fefd62c1aec2a4112a19bf118171ce6272a74b2f7b8505",
"./js/games/flotte.js": "843cafd407ea931bb3897d567e108e8106a37bd412b4654ce804e4a5e85dfb77",
"./js/games/flotte_bild.js": "9f0af332108fd1796daaf2beec56cc275604c93f027c5666dbb6cca51d798830",
"./js/games/hockey.js": "46a6f744229af5d814c557e39a5ab62b4bfcb8a4e47483a984f6bf1389e0188e",
"./js/games/imp.js": "40fd1e7d71aec77b5bdc290efa5a2982c4eabc393e33f99d1be7d45405a3cbd5",
"./js/games/imp_reihum.js": "a0f3211205565bafd83eea4cc85877f64f8a49379ba9d47e874ed2f9663f513d",
"./js/games/koop.js": "5271b17bf2d7cce79282e56f8df318ada3bcf269b2ab2f69ae104e16744bf01d",
"./js/games/koop_altar.js": "90a8baeb07326caeeb2bf8be89065b0f3c8105e9d4ee9dd76c65d07da38e5dad",
"./js/games/koop_altar_bild.js": "bfb85048ca12babceea031f4f085f592ae4e6c4184f39fc188d4cb6d33d2a123",
"./js/games/koop_bild.js": "90fbf86095446ae17e6aedcf906a34ec9a3b099a9d7632315d24f84d8eb104b9",
"./js/games/koop_bots.js": "7a2aedbef056f7eb492fe7059a2eb6a4f130aa418665421d56a9c7afab683c89",
"./js/games/koop_daten.js": "f3ef55f29ef36cf5c7d79b84decbe76685f5f84530c42271c40cf09da02a0cfe",
"./js/games/koop_feld.js": "8f5d9a116df7dcee33481e91de4199454319fb2cb2c93c6ef6299874cd8243dd",
"./js/games/koop_figuren.js": "a0dbef19b75de150b7db8fb912bfee7a2e6b8c9c2d3f727aae962a1e4818976b",
"./js/games/koop_kampf.js": "d37863219f4ed079dc65f8606a7827dec920c045bfbd36b648cb87b34e695fce",
"./js/games/koop_klang.js": "235c452e4f84314befb0dcf3f5fd45ec967f688febc5b7c952debb3a86d99889",
"./js/games/koop_netz.js": "0c2a70e2b4d890f050f3760a0309713d1c07d4ead4836badc1f4acf21b28eb8d",
"./js/games/koop_partie.js": "70963a753b6c3b12e02ee6d88fad10abe4ba3e17ecb96ccc671fbb4535ccbc4f",
"./js/games/leucht.js": "6289be89f70e5134bdd28a6b7e2d659b9a342902ae4b6796a475c4f1fa902b2a",
"./js/games/leucht_kette.js": "596bd2463b5aae66f25fcdac8bd7447b6d18675c2c5ebdcb6555e0d8558cf6b7",
"./js/games/malen.js": "35d4d7e87643f8f205d7f5a666d1b6c58ee758ec06553bdf2035b7480afe70c8",
"./js/games/mu.js": "4b3bcf96dc6b95696202d62b70fae6a934cb9d9f5929043ec04544602ee40fe4",
"./js/games/panzer.js": "ab96568e3d5245e1c428ba74f793c796161cd0376a3c1d41dc11a46273cd9f19",
"./js/games/panzer_bild.js": "c79736825687a0847644b38f87c717d01c3d9a4c7ac292eff640cb90798fbf0c",
"./js/games/panzer_kern.js": "ef6515885a6e0876dce1720341eb54ab6afa117373c71b6edcd8a3c7d6b89be5",
"./js/games/panzer_ki.js": "9809efd108db28ad4ba626b6cbdd9c082fb9308dfd8a50079a3d587d5cda4926",
"./js/games/pong.js": "d38a308f1f6132fc7df0cb5ec95de8ebb0e23be67c4d67b087e767b90abe9d73",
"./js/games/run.js": "1981bd39d5589ee8c7cd702e77081dee29e4224009bfd4d651094042e72383a7",
"./js/games/schach.js": "4d8bb09edcfb83090a5e01c6d4f5da0ce444087f326140176fc056f204ae27ea",
"./js/games/schach_bot.js": "8100e6e896a76e5811dc6df0a4cf180c12ada1c88d09610cc7f9cd419ecbc105",
"./js/games/schaetz.js": "47d3838f5d78874449fd406189199e44fb7825207b1cc3d2a3d4b9768c8eae50",
"./js/games/schaetz_bild.js": "59c5f9296820fc90c6c6ead4aca93a812d1086ed605194e9613acb8d6e7c5fce",
"./js/games/schaetz_hand.js": "8fbbd50d4e91bf7d3d56c772608c2137febd079638d6d98ff19e23065021d7e1",
"./js/games/schlange.js": "76236313ed790b91fb4bab305dcabb235fab5cf8f5c65dc273856c15d4493b11",
"./js/games/stern.js": "bc4cea56022016222b9431665494794959989adf349c14d43357f7136863c6a6",
"./js/games/stern_bild.js": "45b7291cb899204d7db83e95082935e122a7a0f2e87ca03ab7a8ee702fafc8a6",
"./js/games/stern_daten.js": "7acd622008906801fe1e9d9ebedec30afa1347534955ff24da3869ba0de122cc",
"./js/games/stern_kern.js": "68d585f5bd389cca522225b6525b7b0f082f03aaf1284244a922c71543920eea",
"./js/games/stern_rennen.js": "65c26d5e5dac14f45cab54b49ff11c7e2822cc60865ffc7cc4961964ce30a891",
"./js/games/stern_strecke.js": "c30e33f2e10512cbf5f70b807d43e2368cd67bfdbd6a58b176d78a994fe68466",
"./js/games/stern_tausch.js": "ecc625674043378c1bb26d1b3eb19f314cf45880d437af16c8b335515997443c",
"./js/games/stern_wettflug.js": "6204ed324991dd6fe8852a6647dc970d39910564df5b4059c61743f00476dbfc",
"./js/games/team.js": "b9fcb2377dbdc540794353e005c83c2017c7d45a0ba774197c41b8776d17ef5f",
"./js/games/tron.js": "3c2ea0ece960838ef7132570e6eb60570cff04bd774e310b41dcb9555b741628",
"./js/games/vier.js": "6b72117260cad88afc6fea4a97c4c08c65886fa00af26be1d272c25e3d045cf3",
"./js/games/waage.js": "0a59f56489e074438460482fdda33a69319dcc542cecc7d76f8ec346863e9b6f",
"./js/games/waage_bild.js": "342e267c072c73ce51b6e07b991d01fb1f86345fb35f6ae8c4aa934191d5f80b",
"./js/games/waage_kern.js": "bc5f63dadef8064e7116aa3001cf5e870f1319e7174b04a10b77d5746730e100",
"./js/games/wort.js": "6cdaf795f8708b7741a548dfb50d83882d0e77997a22fa74d846a82821edafa8",
"./js/games/wort_brett.js": "582e26a0167180f43691d006255d11a1a9421ddf7699e6802023ef3559c53f5d",
"./js/klang/bojen.js": "72321aeb6aa71d6e76622f263581c17675073e2a18b33d515b47aed3b84189c0",
"./js/klang/bombe.js": "116f80a2f19d29e103a0ed3ce21c67a901c4ed062c886b0f88487eef44811731",
"./js/klang/flotte.js": "49bba4472c7dd5df55db6ad41d509eb1d21df4e0ef933f6986cfc9ce29297c7d",
"./js/klang/hockey.js": "c41327650f0394f11c3b580e971b424ba6dcdc35a4998086ac4b8affb360c894",
"./js/klang/imp.js": "19d3c7e3202271f4db98e85a60636497f980d189ed14b0aff0f4877d3b160cf8",
"./js/klang/koop.js": "aaa08ec31e61eaa4a1dbced451cde8057c393014d58c78ea7dc8570e6754607c",
"./js/klang/leucht.js": "0d414ef2dc83584273f268a7b1d15cdca798ea68bd9a40af6cfcf6097beddd81",
"./js/klang/malen.js": "851b68f2ec15d8da7c75447305b53303c9b7e839e068148fa7d378a245ebca34",
"./js/klang/mu.js": "2893ee6142846db5c50d8ee4bf1c6e6d8688c6f5926ef788c1ad3fff2c5124d0",
"./js/klang/panzer.js": "848359a3cd34ca664ec358ea1d1adcb450649fcf77b57e85f51473ed242455c9",
"./js/klang/pong.js": "9521d0db30d493be3015f0ab26f0c636f1c27b8754145ad1ed23a55a084db543",
"./js/klang/run.js": "121a347621b8b297c1e125b8ba3b01e4f93b76b28b038a8dc8fec8cf18488729",
"./js/klang/schach.js": "9d20c84db6b7ef22bb8d996d2f81e9f73b22652eb2637986abea9d3490ea16b6",
"./js/klang/schaetz.js": "1095c17c4e8b407c1602e3022d7ac442f43d248a9fdad1c3b5785eb972a35e0d",
"./js/klang/schlange.js": "4432bbcf30b044abcd5ae059a6cea5b05a83c455769bc2141cd7654ed4ca8dbe",
"./js/klang/stern.js": "2af1fe19729d3142237deb133fdbf5faf0cd01457d3b1ff37e95744533bf62cc",
"./js/klang/team.js": "35521d756d99e2c4f65df5743db58d4476acc5d6bd6e562da3238b3716045b0a",
"./js/klang/tron.js": "9a0866c6362786ad53f545a4ff345f5442f4823a3ef72b243c75d045ef612dfc",
"./js/klang/vier.js": "1874a40a1be0e08e88d0830307c63c14ce0e6858c6e110aa0fa91e0a31df1d47",
"./js/klang/waage.js": "91435a8956265ddb8cc647b38146ab1e527172fe1a951df7398521ab33ddaa9b",
"./js/klang/wort.js": "4d8328cfa481a2fe9b0cf2ee62575aefb09e3ba285eacc1aa9759aec319af211",
"./manifest.webmanifest": "c2bcf25a6dc55036d727af61370e028922a7a110b5ab6a6a1bdf03991eb83e1d",
"./pwa/huelle.css": "828ee92387ba61d0209d66c42671887edab82cf627b90a9c54cff7ce8fe48d73",
"./pwa/huelle.js": "96fcb162146932c31b31ff1fa0e0119fc16004a0c09355fe6ab37bcd3d2765a0",
"./pwa/w1.js": "88eff212235ab081a6ae8e08460b3dd94c576e3bc4f9db66799ac8646edf73bf",
"./soll.json": "1d84d9dfce19b890794384096d98ad587a89c34bb57524176fc04ba8217c57d8",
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
