(function () {
  'use strict';
  // Einstellungs-Blatt (Zeitformen, Personen, Verbmenge, Modus, Akzente; die Ziele stehen in Profil › Settings › Goals) – öffnet über das Zahnrad oben rechts.
  const K = window.AppCore;
  const { Conj } = window;
  const { TENSES, PERSONS } = Conj;
  const DEFAULT_TENSES = Conj.DEFAULT_TENSES;
  const Grammar = window.Grammar;
  const { $, t, chip, segmented, BASE_SETS } = K;
  const { S, save } = K;

  // ——— Spanisch: einzelne Verben gezielt üben (z. B. nur „ser“ in allen gewählten Zeitformen) ———
  // Gespeichert als verbSet 'custom' + customVerbs [...]; andere Kurse zeigen diesen Abschnitt nicht.
  const PICK_TOP = 24;
  let pickQuery = '', pickAll = false;
  // Unregelmäßige Verben in der Reihenfolge der Verbliste (die häufigsten stehen dort vorne), ohne reflexive Varianten
  let irrOrder = null;
  const irregulars = () => irrOrder || (irrOrder = Object.keys(window.VERBS).filter((v) => !/se$/.test(v) && K.conj(v) && K.conj(v).irregular));
  function setCustom(list) {
    const s = S();
    s.customVerbs = list;
    s.focusVerb = null;
    if (list.length) s.verbSet = 'custom';
    else if (s.verbSet === 'custom') s.verbSet = 'all';
  }
  function renderPickChips(box) {
    const s = S();
    const sel = s.verbSet === 'custom' ? (s.customVerbs || []) : [];
    const q = K.stripAccents(pickQuery.trim().toLowerCase());
    let list;
    if (q) {
      const all = K.ALL_VERBS.filter((v) => K.stripAccents(v).includes(q));
      list = all.filter((v) => K.stripAccents(v).startsWith(q)).concat(all.filter((v) => !K.stripAccents(v).startsWith(q))).slice(0, 40);
    } else {
      const irr = irregulars();
      list = sel.filter((v) => !irr.includes(v)).concat(pickAll ? irr : irr.slice(0, PICK_TOP));
      // gewählte Verben, die hinter den ersten 24 stehen, trotzdem anzeigen
      if (!pickAll) list = list.concat(sel.filter((v) => irr.includes(v) && !list.includes(v)));
    }
    box.innerHTML = '';
    const row = document.createElement('div');
    row.className = 'chips wrap';
    list.forEach((v) => row.appendChild(chip(v, sel.includes(v), () => {
      const cur = S().verbSet === 'custom' ? (S().customVerbs || []).slice() : [];
      const i = cur.indexOf(v);
      if (i >= 0) cur.splice(i, 1); else cur.push(v);
      setCustom(cur);
      renderSettings();
    })));
    if (!list.length) row.innerHTML = `<span class="pick-none">${K.esc(t('settings.pickNone'))}</span>`;
    box.appendChild(row);
    const actions = document.createElement('div');
    actions.className = 'pick-actions';
    if (!q) {
      const more = document.createElement('button');
      more.className = 'linkish';
      more.textContent = pickAll ? t('settings.pickLess') : t('settings.pickMore', { n: irregulars().length });
      more.addEventListener('click', () => { pickAll = !pickAll; renderPickChips(box); });
      actions.appendChild(more);
    }
    if (sel.length) {
      const clr = document.createElement('button');
      clr.className = 'linkish';
      clr.textContent = t('settings.pickClear');
      clr.addEventListener('click', () => { setCustom([]); renderSettings(); });
      actions.appendChild(clr);
    }
    box.appendChild(actions);
  }
  function renderVerbPicker(vc) {
    const h = document.createElement('div');
    h.className = 'tense-group';
    h.textContent = t('settings.pickVerbs');
    vc.appendChild(h);
    const hint = document.createElement('div');
    hint.className = 'pick-hint';
    hint.textContent = t('settings.pickHint');
    vc.appendChild(hint);
    const inp = document.createElement('input');
    inp.type = 'search';
    inp.className = 'search pick-search';
    inp.placeholder = t('settings.pickSearch');
    inp.value = pickQuery;
    ['autocapitalize', 'autocomplete', 'autocorrect'].forEach((a) => inp.setAttribute(a, 'off'));
    inp.spellcheck = false;
    inp.lang = 'es';
    vc.appendChild(inp);
    const box = document.createElement('div');
    vc.appendChild(box);
    inp.addEventListener('input', () => { pickQuery = inp.value; renderPickChips(box); });
    renderPickChips(box);
  }
  function toggleIn(arr, v) {
    const i = arr.indexOf(v);
    if (i >= 0) { if (arr.length > 1) arr.splice(i, 1); } else arr.push(v);
  }
  // Beim Antippen eines Chips wird der Inhalt neu aufgebaut – dabei die Scroll-Position des Blatts behalten (sonst springt es nach oben)
  function renderSettings() {
    const body = document.querySelector('#sheet .sheet-body');
    const top = body ? body.scrollTop : 0;
    renderSettingsNow();
    if (body) body.scrollTop = top;
  }
  function renderSettingsNow() {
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
    if (window.COURSE.id === 'es') {
      // nur unregelmäßige Formen abfragen (gilt für „Irregular“, einzelne Verben und „Practice this verb“)
      const io = document.createElement('div');
      io.className = 'irr-only';
      io.appendChild(chip(t('settings.irrOnly'), s.irrOnly !== false, () => { s.irrOnly = s.irrOnly === false; renderSettings(); }));
      const hint = document.createElement('div');
      hint.className = 'pick-hint';
      hint.textContent = t('settings.irrOnlyHint');
      io.appendChild(hint);
      vc.appendChild(io);
      renderVerbPicker(vc);
    }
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
