(function () {
  'use strict';
  // Einstellungs-Blatt (Zeitformen, Personen, Verbmenge, Modus, Ziele) – öffnet über das Zahnrad oben rechts.
  const K = window.AppCore;
  const { Conj } = window;
  const { TENSES, PERSONS } = Conj;
  const DEFAULT_TENSES = Conj.DEFAULT_TENSES;
  const Grammar = window.Grammar;
  const { $, t, chip, segmented, BASE_SETS } = K;
  const { S, save } = K;
  function toggleIn(arr, v) {
    const i = arr.indexOf(v);
    if (i >= 0) { if (arr.length > 1) arr.splice(i, 1); } else arr.push(v);
  }
  function renderSettings() {
    const s = S();
    const tc = $('#tenseChips');
    tc.innerHTML = '';
    let mood = '';
    let wrap;
    TENSES.forEach((tn) => {
      if (tn.mood !== mood) {
        mood = tn.mood;
        const g = document.createElement('div');
        g.className = 'tense-group';
        g.textContent = mood;
        tc.appendChild(g);
        wrap = document.createElement('div');
        wrap.className = 'chips wrap';
        tc.appendChild(wrap);
      }
      wrap.appendChild(chip(tn.short || tn.name, s.tenses.includes(tn.id), () => { toggleIn(s.tenses, tn.id); renderSettings(); }));
    });
    const pc = $('#personChips');
    pc.innerHTML = '';
    (Conj.PERSON_CHIPS || PERSONS).forEach((label, i) => {
      pc.appendChild(chip(label, s.persons.includes(i), () => { toggleIn(s.persons, i); s.persons.sort(); renderSettings(); }));
    });
    const vc = $('#verbSetChips');
    vc.innerHTML = '';
    const pickSet = (v) => () => { s.verbSet = v; s.focusVerb = null; renderSettings(); };
    const base = document.createElement('div');
    base.className = 'chips wrap';
    BASE_SETS.forEach(([v, l]) => base.appendChild(chip(l, s.verbSet === v && !s.focusVerb, pickSet(v))));
    vc.appendChild(base);
    let cat = '', row;
    Grammar.GROUPS.filter((g) => g.id !== 'reflexive').forEach((g) => {
      if (g.cat !== cat) {
        cat = g.cat;
        const h = document.createElement('div');
        h.className = 'tense-group';
        h.textContent = t('settings.groupsPrefix') + ' · ' + g.cat;
        vc.appendChild(h);
        row = document.createElement('div');
        row.className = 'chips wrap';
        vc.appendChild(row);
      }
      row.appendChild(chip(g.name, s.verbSet === 'group:' + g.id && !s.focusVerb, pickSet('group:' + g.id)));
    });
    segmented($('#modeSeg'), [['single', t('settings.single')], ['table', t('settings.table')]], s.mode, (v) => (s.mode = v), renderSettings);
    segmented($('#goalSeg'), [[10, '10'], [20, '20'], [30, '30'], [50, '50'], [100, '100']], s.dailyGoal, (v) => (s.dailyGoal = v), renderSettings);
    segmented($('#newSeg'), [[5, '5'], [10, '10'], [20, '20'], [30, '30'], [50, '50']], s.newPerDay, (v) => (s.newPerDay = v), renderSettings);
    segmented($('#accentSeg'), [['lenient', t('settings.lenient')], ['strict', t('settings.strict')]], s.accents, (v) => (s.accents = v), renderSettings);
    // Kurs ohne Akzente (Englisch): Abschnitt „Accents“ ausblenden
    const noAcc = !(Conj.ACCENT_KEYS && Conj.ACCENT_KEYS.length);
    const as = $('#accentSeg');
    [as.previousElementSibling, as, as.nextElementSibling].forEach((el) => el && el.classList.toggle('hidden', noAcc));
    save();
  }
  document.querySelector('.quick').addEventListener('click', (e) => {
    const p = e.target.dataset.preset;
    if (!p) return;
    S().tenses = p === 'all' ? TENSES.map((tn) => tn.id) : DEFAULT_TENSES.slice();
    renderSettings();
  });
  let settingsSnapshot = '';
  function openSheet() {
    settingsSnapshot = JSON.stringify(S());
    renderSettings();
    $('#sheet').classList.remove('hidden');
    $('#sheetBackdrop').classList.remove('hidden');
  }
  function closeSheet() {
    $('#sheet').classList.add('hidden');
    $('#sheetBackdrop').classList.add('hidden');
    K.renderFocusBanner();
    K.renderScore();
    if (JSON.stringify(S()) !== settingsSnapshot) K.nextQuestion();
  }
  $('#settingsBtn').addEventListener('click', () => (K.currentTab() === 'vocab' && window.Vocab ? window.Vocab.openSettings() : openSheet()));
  $('#sheetDone').addEventListener('click', closeSheet);
  $('#sheetBackdrop').addEventListener('click', closeSheet);

  K.openSheet = openSheet;
})();
