/*
 * Kurse (Zielsprachen). Bestimmt, welches Sprachpaket geladen wird, wo der Lernstand liegt
 * (Oberfläche Englisch; beim Kurs „en“ Spanisch, Feld ui). Muss vor i18n.js geladen werden.
 * Spanisch behält seinen bisherigen Speicherschlüssel conjuga:v1 – nie ändern!
 */
(function (root) {
  'use strict';
  const KEY = 'conjuga:course';
  const COURSES = {
    es: {
      id: 'es', name: 'Español', en: 'Spanish', flag: '🇪🇸', speech: 'es-ES',
      storeKey: 'conjuga:v1',
      files: ['js/verbs.js', 'js/conjugate.js', 'js/grammar.js'],
      vocabFile: 'js/vocab-data.js',
      strings: {},
    },
    pt: {
      id: 'pt', name: 'Português', en: 'Portuguese', flag: '🇧🇷', speech: 'pt-BR',
      storeKey: 'conjuga:pt:v1',
      files: ['js/pt/verbs.js', 'js/pt/conjugate.js', 'js/pt/grammar.js'],
      vocabFile: 'js/pt/vocab-data.js',
      strings: {
        'practice.reflNote': 'Reflexive – include the pronoun (e.g. “me levanto”, “levanta-te”)',
        'vocab.f.esPh': 'e.g. a praia', 'vocab.f.exPh': 'e.g. Vamos à praia.',
        'settings.accentHint': '“Lenient” accepts <i>voce</i> instead of <i>você</i> as correct, but points out the accent mistake.',
      },
    },
    fr: {
      id: 'fr', name: 'Français', en: 'French', de: 'Französisch', flag: '🇫🇷', speech: 'fr-FR',
      storeKey: 'conjuga:fr:v1',
      files: ['js/fr/verbs.js', 'js/fr/conjugate.js', 'js/fr/grammar.js'],
      vocabFile: 'js/fr/vocab-data.js',
      strings: {
        'practice.reflNote': 'Pronominal – include the pronoun (e.g. “me lève”, “lève-toi”)',
        'vocab.f.esPh': 'e.g. la plage', 'vocab.f.exPh': 'e.g. On va à la plage.',
        'settings.accentHint': '“Lenient” accepts <i>prefere</i> instead of <i>préfère</i> as correct, but points out the accent mistake.',
        'detail.gerund': 'Present participle:',
      },
    },
    it: {
      id: 'it', name: 'Italiano', en: 'Italian', flag: '🇮🇹', speech: 'it-IT',
      storeKey: 'conjuga:it:v1',
      files: ['js/it/verbs.js', 'js/it/conjugate.js', 'js/it/grammar.js'],
      vocabFile: 'js/it/vocab-data.js',
      strings: {
        'practice.reflNote': 'Reflexive – include the pronoun (e.g. “mi alzo”, “alzati”)',
        'vocab.f.esPh': 'e.g. la spiaggia', 'vocab.f.exPh': 'e.g. Andiamo in spiaggia.',
        'settings.accentHint': '“Lenient” accepts <i>parlo</i> instead of <i>parlò</i> as correct, but points out the accent mistake.',
      },
    },
    // Englisch für Spanischsprachige: Oberfläche und alle Übersetzungen auf Spanisch (ui: 'es').
    // Felder "en" in verbs/vocab/packs enthalten hier die spanische Bedeutung;
    // Lektionen/Lesetexte/Dialoge haben Schlüssel "es" (siehe docs/courses.md).
    en: {
      id: 'en', name: 'English', en: 'English', es: 'Inglés', ui: 'es', flag: '🇺🇸', speech: 'en-US',
      label: 'English – para hispanohablantes',
      storeKey: 'conjuga:en:v1',
      files: ['js/en/verbs.js', 'js/en/conjugate.js', 'js/en/grammar.js'],
      vocabFile: 'js/en/vocab-data.js',
      strings: {},
    },
  };
  const ORDER = ['es', 'pt', 'fr', 'it', 'en'];

  let id = null, vocabP = null;
  try { id = localStorage.getItem(KEY); } catch (e) { /* kein Speicher */ }
  // Link mit ?course=it wählt den Kurs direkt (z. B. zum Teilen)
  const fromUrl = typeof location !== 'undefined' && /[?&]course=([a-z]{2})\b/.exec(location.search);
  if (fromUrl && COURSES[fromUrl[1]]) {
    id = fromUrl[1];
    try { localStorage.setItem(KEY, id); } catch (e) { /* kein Speicher */ }
  }
  if (!COURSES[id] || !ORDER.includes(id)) id = 'es';

  root.COURSE = Object.assign({}, COURSES[id], {
    ALL: COURSES,
    ORDER,
    // Kurs wechseln (wirkt nach dem Neuladen)
    select(next) {
      if (!COURSES[next]) return;
      try { localStorage.setItem(KEY, next); } catch (e) { /* kein Speicher */ }
    },
    // Sprachpaket synchron laden (während des Parsens von index.html)
    // Vokabeldaten (groß) erst bei Bedarf laden → Promise; mehrfach aufrufbar
    needVocab() {
      if (root.VOCAB) return Promise.resolve(root.VOCAB);
      if (vocabP) return vocabP;
      const file = COURSES[id].vocabFile;
      vocabP = new Promise((res, rej) => {
        const s = document.createElement('script');
        s.src = file;
        s.onload = () => {
          try { if (root.Vocab && root.Vocab.invalidate) root.Vocab.invalidate(); } catch (e) { /* egal */ }
          try {
            if ('serviceWorker' in navigator) navigator.serviceWorker.ready.then((r) => r.active && r.active.postMessage({ cache: ['./' + file] })).catch(() => {});
          } catch (e) { /* egal */ }
          res(root.VOCAB);
          document.dispatchEvent(new Event('vocab-ready'));
        };
        s.onerror = () => { vocabP = null; s.remove(); rej(new Error('vocab')); };
        document.head.appendChild(s);
      });
      return vocabP;
    },
    loadScripts() {
      for (const f of COURSES[id].files) document.write('<script src="' + f + '"><\/script>');
    },
  });
})(typeof self !== 'undefined' ? self : this);
