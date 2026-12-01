/*
 * Kurse (Zielsprachen). Bestimmt, welches Sprachpaket geladen wird, wo der Lernstand liegt
 * und welche Oberflächensprachen möglich sind. Muss vor i18n.js geladen werden.
 * Spanisch behält seinen bisherigen Speicherschlüssel conjuga:v1 – nie ändern!
 */
(function (root) {
  'use strict';
  const KEY = 'conjuga:course';
  const COURSES = {
    es: {
      id: 'es', name: 'Español', en: 'Spanish', de: 'Spanisch', flag: '🇪🇸', speech: 'es-ES',
      storeKey: 'conjuga:v1', ui: ['de', 'en'],
      files: ['js/verbs.js', 'js/conjugate.js', 'js/grammar.js', 'js/grammar-en.js', 'js/vocab-data.js'],
      strings: {},
    },
    pt: {
      id: 'pt', name: 'Português', en: 'Portuguese', de: 'Portugiesisch', flag: '🇧🇷', speech: 'pt-BR',
      storeKey: 'conjuga:pt:v1', ui: ['en'],
      files: ['js/pt/verbs.js', 'js/pt/conjugate.js', 'js/pt/grammar.js', 'js/pt/vocab-data.js'],
      strings: {
        'practice.reflNote': 'Reflexive – include the pronoun (e.g. “me levanto”, “levanta-te”)',
        'vocab.f.esPh': 'e.g. a praia', 'vocab.f.exPh': 'e.g. Vamos à praia.',
        'app.description': 'Conjugate and practice Brazilian Portuguese verbs – offline.',
        'settings.accentHint': '“Lenient” accepts <i>voce</i> instead of <i>você</i> as correct, but points out the accent mistake.',
      },
    },
    fr: {
      id: 'fr', name: 'Français', en: 'French', de: 'Französisch', flag: '🇫🇷', speech: 'fr-FR',
      storeKey: 'conjuga:fr:v1', ui: ['en'],
      files: ['js/fr/verbs.js', 'js/fr/conjugate.js', 'js/fr/grammar.js', 'js/fr/vocab-data.js'],
      strings: {
        'practice.reflNote': 'Pronominal – include the pronoun (e.g. “me lève”, “lève-toi”)',
        'vocab.f.esPh': 'e.g. la plage', 'vocab.f.exPh': 'e.g. On va à la plage.',
        'settings.accentHint': '“Lenient” accepts <i>prefere</i> instead of <i>préfère</i> as correct, but points out the accent mistake.',
        'detail.gerund': 'Present participle:',
      },
    },
    it: {
      id: 'it', name: 'Italiano', en: 'Italian', de: 'Italienisch', flag: '🇮🇹', speech: 'it-IT',
      storeKey: 'conjuga:it:v1', ui: ['en'],
      files: ['js/it/verbs.js', 'js/it/conjugate.js', 'js/it/grammar.js', 'js/it/vocab-data.js'],
      strings: {
        'practice.reflNote': 'Reflexive – include the pronoun (e.g. “mi alzo”, “alzati”)',
        'vocab.f.esPh': 'e.g. la spiaggia', 'vocab.f.exPh': 'e.g. Andiamo in spiaggia.',
        'settings.accentHint': '“Lenient” accepts <i>parlo</i> instead of <i>parlò</i> as correct, but points out the accent mistake.',
      },
    },
  };
  // Französisch ausgeblendet, bis js/fr/grammar.js fertig ist (dann 'fr' wieder eintragen)
  const ORDER = ['es', 'pt', 'it'];

  let id = null;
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
    loadScripts() {
      for (const f of COURSES[id].files) document.write('<script src="' + f + '"><\/script>');
    },
  });
})(typeof self !== 'undefined' ? self : this);
