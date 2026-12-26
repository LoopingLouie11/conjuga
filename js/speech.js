/*
 * Sprachausgabe (Web Speech API) für alle Kurse.
 * iPhone-Besonderheiten:
 * - Ton nur, wenn speak() direkt in einer Nutzeraktion startet → nie über setTimeout starten.
 *   Beim ersten Tippen irgendwo wird die Ausgabe einmal „freigeschaltet“ (stummes Utterance),
 *   danach funktioniert auch automatisches Vorlesen.
 * - Der Stummschalter schaltet Web-Audio sonst stumm → Audio-Sitzung auf „playback“ stellen.
 * - Nach cancel() verschluckt iOS manchmal das nächste speak() → kurz prüfen und einmal wiederholen.
 * - Synthese hängt gelegentlich im Pausenzustand → resume().
 */
(function (root) {
  'use strict';
  const COURSE = root.COURSE || { speech: 'es-ES' };
  const LANG = COURSE.speech;
  const supported = 'speechSynthesis' in root && typeof SpeechSynthesisUtterance !== 'undefined';
  const synth = supported ? root.speechSynthesis : null;

  // Bevorzugte Stimmen je Sprache (iOS/macOS-Namen, dann Google auf Android/Chrome)
  const PREFERRED = {
    'es-ES': /Mónica|Monica|Jorge|Google/,
    'pt-BR': /Luciana|Felipe|Google/,
    'fr-FR': /Thomas|Amélie|Amelie|Audrey|Google/,
    'it-IT': /Alice|Luca|Federica|Google/,
    'en-US': /Samantha|Alex|Ava|Google US/,
  };
  let voice = null;
  function pickVoice() {
    if (!supported) return;
    const vs = synth.getVoices();
    const norm = (l) => (l || '').replace('_', '-');
    const same = vs.filter((v) => norm(v.lang) === LANG);
    const pref = PREFERRED[LANG];
    voice = (pref && same.find((v) => pref.test(v.name))) || same.find((v) => v.localService) || same[0] ||
      vs.find((v) => norm(v.lang).startsWith(LANG.slice(0, 2))) || null;
  }
  if (supported) {
    pickVoice();
    if (synth.addEventListener) synth.addEventListener('voiceschanged', pickVoice);
    else synth.onvoiceschanged = pickVoice;
  }

  // Text fürs Vorlesen aufbereiten: alle Varianten (an Kommas nur eine kurze Pause), ohne Klammer-/Schrägstrich-Endungen
  // el médico, el doctor → beide · el alumno / la alumna → beide · el/la joven → el joven · casado/a → casado · marié(e) → marié
  function clean(text) {
    return String(text)
      .replace(/(^|,\s*|\s\/\s)([\p{L}']+)\/[\p{L}']+\s/gu, '$1$2 ') // Artikelpaar: el/la, o/a, le/la
      .replace(/\([^)]*\)/g, '')                        // marié(e), (coll.), (Spain)
      .replace(/\s+\/\s+|;\s+/g, ', ')                    // el alumno / la alumna → el alumno, la alumna
      .replace(/\/-?[\p{L}]+/gu, '')                    // casado/a, heureux/-euse, bom/boa
      .replace(/\s+/g, ' ')
      .replace(/\s+,/g, ',')
      .replace(/,\s*$/, '')
      .trim();
  }
  // die einzelnen Formen eines Eintrags (z. B. für Hörübungen: jede gesprochene Form ist eine richtige Antwort)
  const variants = (text) => clean(text).split(/,\s+/).filter(Boolean);

  let unlocked = false;
  function unlock() {
    if (unlocked || !supported) return;
    unlocked = true;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* ältere Browser */ }
    try {
      const u = new SpeechSynthesisUtterance(' ');
      u.volume = 0;
      u.lang = LANG;
      synth.speak(u);
    } catch (e) { /* egal */ }
  }
  if (supported && typeof document !== 'undefined') {
    const once = () => { unlock(); document.removeEventListener('touchend', once, true); document.removeEventListener('click', once, true); };
    document.addEventListener('touchend', once, true);
    document.addEventListener('click', once, true);
  }

  // Diagnose für Geräte ohne Ton: meldet Stimmen-Infos ans Fehlerprotokoll (Admin › „App errors“)
  function diag(why) {
    try {
      const vs = synth.getVoices();
      const same = vs.filter((v) => (v.lang || '').replace('_', '-').slice(0, 2) === LANG.slice(0, 2));
      const as = navigator.audioSession ? navigator.audioSession.type + '/' + navigator.audioSession.state : 'none';
      if (root.ErrLog) root.ErrLog.report('Speech ' + why + ' · lang=' + LANG + ' · voices=' + vs.length + ' (' + same.length +
        ' match) · voice=' + (voice ? voice.name + '/' + voice.lang + (voice.localService ? '' : '/remote') : 'none') +
        ' · speaking=' + synth.speaking + ' pending=' + synth.pending + ' paused=' + synth.paused +
        ' · standalone=' + !!(navigator.standalone || (root.matchMedia && root.matchMedia('(display-mode: standalone)').matches)) +
        ' · audioSession=' + as);
    } catch (e) { /* nie werfen */ }
  }

  // iPhone/iPad: Im Stumm-Modus bleibt die Sprachausgabe still (lässt sich per Web nicht umgehen).
  // Daher beim ersten Vorlesen einmalig ein Hinweis.
  const HINT_KEY = 'conjuga:silenthint';
  const isIOS = typeof navigator !== 'undefined' &&
    (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
  function silentHint() {
    try {
      if (!isIOS || typeof document === 'undefined' || localStorage.getItem(HINT_KEY)) return;
      localStorage.setItem(HINT_KEY, '1');
      const el = document.createElement('div');
      el.className = 'vtoast';
      el.innerHTML = '<span>🔇 No sound? Turn off silent mode on your iPhone – speech stays muted while it is on.</span>';
      document.body.appendChild(el);
      requestAnimationFrame(() => el.classList.add('show'));
      setTimeout(() => { el.classList.remove('show'); setTimeout(() => el.remove(), 600); }, 6000);
    } catch (e) { /* egal */ }
  }

  // speak(text, { onstart, onend, onfail, rate }) → false, wenn nicht unterstützt
  function speak(text, opts = {}) {
    if (!supported) { if (opts.onfail) opts.onfail('unsupported'); return false; }
    unlock();
    if (!voice) pickVoice();
    const make = () => {
      const u = new SpeechSynthesisUtterance(opts.raw ? String(text).replace(/\s+/g, ' ').trim() : clean(text));
      u.lang = LANG;
      if (voice) u.voice = voice;
      u.rate = opts.rate || 0.92;
      u.onstart = () => { started = true; if (opts.onstart) opts.onstart(); };
      u.onend = () => { started = true; if (opts.onend) opts.onend(); }; // Safari meldet onstart nicht immer – Ende zählt auch
      u.onerror = (e) => {
        if (opts.onend) opts.onend();
        if (e.error !== 'interrupted' && e.error !== 'canceled') diag('error:' + e.error);
        if (e.error !== 'interrupted' && e.error !== 'canceled' && opts.onfail) opts.onfail(e.error);
      };
      return u;
    };
    let started = false;
    if (synth.speaking || synth.pending) synth.cancel();
    if (synth.paused) synth.resume();
    synth.speak(make()); // synchron – sonst blockiert iOS
    silentHint();
    // iOS verschluckt manchmal das erste speak() nach cancel(): einmal wiederholen
    setTimeout(() => { if (!started && !synth.speaking) { synth.cancel(); synth.speak(make()); } }, 350);
    setTimeout(() => {
      // Safari (Mac) spricht oft, ohne onstart auszulösen: läuft die Ausgabe, ist alles gut
      if (started || synth.speaking) return;
      diag('timeout');
      if (opts.onfail) opts.onfail('timeout');
    }, 2500);
    return true;
  }

  root.Speech = { speak, unlock, clean, variants, get supported() { return supported; }, get voice() { return voice; } };
})(typeof self !== 'undefined' ? self : this);
