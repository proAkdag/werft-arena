/* ════════════ RAHMEN (v16.58) · Arena in einem fremden Rahmen (Moodle-SCORM-Player) ════════════
   Feldbefund Zero 16.12., iPad Safari im Logineo-Kurs: Der Player macht das iframe höher als den
   sichtbaren Teil der Seite. Die Arena hat dann innen nichts zu scrollen, und base.css sperrte mit
   overscroll-behavior:none die Weitergabe der Wischgeste an die Moodle-Seite: unten abgeschnitten,
   nach dem Sprung zur Anmeldung oben abgeschnitten, ohne Rückweg. Im Rahmen gibt base.css die
   Weitergabe frei (html.rahmen); als PWA und im Vollbild bleibt das Gummiband gesperrt.
   Node-Suiten laden diese Datei mit einer Dokument-Attrappe ohne documentElement: darum der Schutz. */
(function(){const de=typeof document!=='undefined'&&document.documentElement;if(!de||!de.classList||typeof de.classList.add!=='function')return;
  let r=true;try{r=window.top!==window;}catch(e){}
  if(r)de.classList.add('rahmen');})();
