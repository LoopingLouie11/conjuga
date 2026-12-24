/*
 * Vokabeltrainer: Karteikarten mit Wischgesten, Spaced Repetition, Wörterliste, eigene Wörter.
 * Lernstand liegt in state.vocab (pro Gerät) und wird über App/Sync zusammengeführt.
 */
(function () {
  'use strict';
  const A = window.App;
  const { $, esc } = A;
  const MIN = 60e3, DAY = 864e5;

  const I18N = window.I18N;
  const t = I18N.t;
  // Übersetzung/Beispiel/Notiz in der Oberflächensprache (Fallback: de/exDe/note – eigene Wörter speichern die Übersetzung in de)
  const tr = (w) => I18N.pick(w.de, w.en) || '';
  const exTr = (w) => I18N.pick(w.exDe, w.exEn) || '';
  const noteTr = (w) => I18N.pick(w.note, w.noteEn) || '';
  const topicName = (tp) => (String(tp).startsWith('pack:') ? packTitle(tp.slice(5)) : I18N.topic(tp));
  const POS = Object.fromEntries(['noun', 'verb', 'adj', 'adv', 'prep', 'conj', 'pron', 'num', 'phrase', 'other'].map((k) => [k, t('pos.' + k)]));
  const POS_GROUPS = [
    ['noun', t('posg.noun'), ['noun']],
    ['verb', t('posg.verb'), ['verb']],
    ['adj', t('posg.adj'), ['adj']],
    ['adv', t('posg.adv'), ['adv']],
    ['phrase', t('posg.phrase'), ['phrase']],
    ['small', t('posg.small'), ['prep', 'conj', 'pron', 'num', 'other']],
  ];
  const POS_GROUP = Object.fromEntries(POS_GROUPS.map(([id, , list]) => [id, list]));
  const LEVELS = ['A1', 'A2', 'B1', 'B2'];
  const CUSTOM_TOPIC = 'Eigene Wörter';
  const STATUS = Object.fromEntries(['new', 'learning', 'known', 'mastered', 'deleted'].map((k) => [k, t('status.' + k)]));

  // ——— Zustand ———
  function vs() {
    const st = A.state;
    st.vocab = st.vocab || {};
    st.vocab.items = st.vocab.items || {};
    st.vocab.custom = st.vocab.custom || {};
    st.vocab.edits = st.vocab.edits || {}; // eigene Korrekturen an mitgelieferten Wörtern: { id: { es, de, ex, exDe, note, t } | { del, t } }
    return st.vocab;
  }
  function VS() {
    const s = A.S();
    s.vocab = Object.assign({ dir: 'es-de', newPerDay: 15, pos: [], lvl: [], topics: [], autoSpeak: false, focusCat: null, answer: 'swipe' }, s.vocab || {});
    return s.vocab;
  }

  // Lernstand aller Geräte: pro Wort gewinnt der zuletzt geänderte Eintrag
  let mergedItems = null, mergedCustom = null, mergedEdits = null, WORDS = null, BY_ID = null;
  function invalidate() { mergedItems = null; mergedCustom = null; mergedEdits = null; WORDS = null; BY_ID = null; }
  function slices() {
    return [vs(), ...Object.values(A.state.others || {}).map((d) => d && d.vocab).filter(Boolean)];
  }
  function allItems() {
    if (mergedItems) return mergedItems;
    const resetAt = A.state.vocabResetAt || 0;
    const m = {};
    for (const sl of slices()) {
      for (const [id, it] of Object.entries(sl.items || {})) {
        if (!it || (it.t || 0) < resetAt) continue;
        if (!m[id] || (it.t || 0) > (m[id].t || 0)) m[id] = it;
      }
    }
    for (const id of Object.keys(m)) if (m[id].nw) delete m[id]; // „wieder neu“
    // Zusammengefasste Wörter (data/vocab-aliases.json): der Lernstand der alten ID gilt für das neue Wort,
    // sofern dort nichts Neueres steht. Die alten Einträge bleiben gespeichert, werden aber nicht mehr gezählt.
    for (const [from, to] of Object.entries(window.VOCAB_ALIASES || {})) {
      const it = m[from];
      if (!it) continue;
      if (!m[to] || (it.t || 0) > (m[to].t || 0)) m[to] = it;
      delete m[from];
    }
    return (mergedItems = m);
  }
  function allCustom() {
    if (mergedCustom) return mergedCustom;
    const m = {};
    for (const sl of slices()) {
      for (const [id, w] of Object.entries(sl.custom || {})) {
        if (!m[id] || (w.t || 0) > (m[id].t || 0)) m[id] = w;
      }
    }
    for (const id of Object.keys(m)) if (m[id].del) delete m[id];
    return (mergedCustom = m);
  }

  function allEdits() {
    if (mergedEdits) return mergedEdits;
    const m = {};
    for (const sl of slices()) {
      for (const [id, e] of Object.entries(sl.edits || {})) if (!m[id] || (e.t || 0) > (m[id].t || 0)) m[id] = e;
    }
    for (const id of Object.keys(m)) if (m[id].del) delete m[id];
    return (mergedEdits = m);
  }
  const EDIT_FIELDS = ['es', 'de', 'ex', 'exDe', 'note'];

  // ——— Zusatzpakete (js/packs/<kurs>/…): werden erst geladen, wenn hinzugefügt ———
  // Auswahl liegt im eigenen Lernstand (vs().packs = { id: { on, t } }) und wird über alle Geräte abgeglichen.
  const PACK_DIR = 'js/packs/' + ((window.COURSE && window.COURSE.id) || 'es') + '/';
  let packIndex = null;          // [{ id, icon, en, count }]
  const packWords = {};          // id → Wörter
  function packState() {
    const m = {};
    for (const sl of slices()) for (const [id, p] of Object.entries(sl.packs || {})) if (!m[id] || (p.t || 0) > (m[id].t || 0)) m[id] = p;
    return m;
  }
  // Spanisch: alle Pakete sind automatisch dabei (neue Wörter kommen nach und nach ins Lernen); entfernte Pakete bleiben aus
  const PACKS_DEFAULT_ON = ((window.COURSE && window.COURSE.id) || 'es') === 'es';
  const packOn = (id) => { const p = packState()[id]; return p ? !!p.on : PACKS_DEFAULT_ON; };
  function packTitle(id) {
    const p = (packIndex || []).find((x) => x.id === id);
    return p ? p.en : id;
  }
  async function loadPacks() {
    try {
      if (!packIndex) packIndex = (await (await fetch(PACK_DIR + 'index.json')).json()).packs || [];
      const want = packIndex.filter((p) => packOn(p.id) && !packWords[p.id]);
      if (!want.length) return false;
      if (want.length > 3) {
        // viele Pakete auf einmal (Spanisch: alle automatisch aktiv) → eine Sammeldatei statt einzelner Anfragen
        const all = (await (await fetch(PACK_DIR + 'all.json')).json()).packs || {};
        for (const p of want) if (all[p.id]) packWords[p.id] = all[p.id];
      }
      await Promise.all(want.filter((p) => !packWords[p.id]).map(async (p) => { packWords[p.id] = await (await fetch(PACK_DIR + p.id + '.json')).json(); }));
      invalidate();
      return true;
    } catch (e) { return false; }
  }
  function setPack(id, on) {
    const st = vs();
    st.packs = st.packs || {};
    st.packs[id] = { on, t: Date.now() };
    A.state.statsUpdated = Date.now();
    invalidate(); built = false;
    A.save();
    loadPacks().then(() => { invalidate(); built = false; render(); });
    if (on && navigator.serviceWorker && navigator.serviceWorker.controller) navigator.serviceWorker.controller.postMessage({ cache: [PACK_DIR + id + '.json'] });
  }

  // Wortliste: mitgelieferte Daten + eigene Wörter; Rang innerhalb des Themas für die Reihenfolge
  function words() {
    if (WORDS) return WORDS;
    const base = (window.VOCAB || []).map((w) => ({ ...w }));
    const custom = Object.entries(allCustom()).map(([id, w]) => ({ ...w, id: 'c:' + id, topic: CUSTOM_TOPIC, lvl: w.lvl || 'A1', custom: true }));
    const packs = Object.entries(packWords).filter(([id]) => packOn(id))
      .flatMap(([id, list]) => list.map((w) => ({ ...w, cat: 'pack:' + id, pack: id })));
    WORDS = base.concat(packs, custom);
    // eigene Korrekturen anwenden (de/exDe/note haben Vorrang vor en/exEn/noteEn, siehe I18N.pick)
    const edits = allEdits();
    for (const w of WORDS) {
      const e = !w.custom && edits[w.id];
      if (!e) continue;
      w.orig = { es: w.es, de: tr(w), ex: w.ex || '', exDe: exTr(w), note: noteTr(w) };
      // Anzeige nutzt pick(de, en) = en || de → beide Felder setzen
      const PAIR = { de: 'en', exDe: 'exEn', note: 'noteEn' };
      for (const k of EDIT_FIELDS) if (e[k] != null) { w[k] = e[k]; if (PAIR[k]) w[PAIR[k]] = e[k]; }
      w.edited = true;
    }
    const rank = {};
    for (const w of WORDS) { rank[w.topic] = (rank[w.topic] || 0) + 1; w.rank = rank[w.topic]; }
    BY_ID = Object.fromEntries(WORDS.map((w) => [w.id, w]));
    return WORDS;
  }
  const byId = (id) => (words(), BY_ID[id]);
  function topics() {
    const seen = [];
    for (const w of words()) if (!seen.includes(w.topic)) seen.push(w.topic);
    return seen;
  }

  function statusOf(it) {
    if (!it) return 'new';
    if (it.del) return 'deleted';
    if (it.iv === 0) return 'learning';
    if (it.iv >= 90) return 'mastered';
    return 'known';
  }

  // Feine Kategorien (aus den Daten) + Pseudo-Kategorie für eigene Wörter
  const CUSTOM_CAT = '__custom';
  function cats() {
    const list = (window.VOCAB_CATS || []).slice();
    for (const p of packIndex || []) if (packOn(p.id)) list.push({ id: 'pack:' + p.id, topic: 'pack:' + p.id, en: p.en, icon: p.icon });
    if (Object.keys(allCustom()).length) list.push({ id: CUSTOM_CAT, topic: CUSTOM_TOPIC, en: I18N.topic('Eigene Wörter'), icon: '✍️' });
    return list;
  }
  const catById = (id) => cats().find((c) => c.id === id);
  const catName = (c) => c.en;

  function matches(w, f) {
    // Gezieltes Lernen einer Kategorie überschreibt die übrigen Filter
    if (f.focusCat) return f.focusCat === CUSTOM_CAT ? !!w.custom : w.cat === f.focusCat;
    if (f.pos.length && !f.pos.some((g) => (POS_GROUP[g] || []).includes(w.pos))) return false;
    if (f.lvl.length && !w.custom && !f.lvl.includes(w.lvl)) return false;
    if (f.topics.length && !f.topics.includes(w.topic)) return false;
    return true;
  }

  // ——— Hilfen ———
  const dayAt = (iv) => A.startOfDay(Date.now() + iv * DAY) + 4 * 3600e3;
  // Artikel farbig – auch bei mehreren Formen („el médico, el doctor“, „el dependiente, la dependienta“, „el alumno / la alumna“);
  // Hinweise in Klammern („(Spain)“, „(coll.)“) dezent
  function articleHtml(es) {
    return esc(es)
      .replace(/(^|,\s+|\s\/\s)(el\/la|los\/las|el|la|los|las)\s/gi, (m, pre, art) => {
        const a = art.toLowerCase();
        const cls = a.includes('/') ? 'mf' : a === 'el' || a === 'los' ? 'm' : 'f';
        return `${pre}<span class="art ${cls}">${art}</span> `;
      })
      .replace(/\s\(([^()]{1,30})\)/g, ' <span class="vtag">($1)</span>');
  }
  // Aussprache über js/speech.js (iPhone-Besonderheiten sind dort gelöst).
  // Knopf zeigt, dass gesprochen wird; ohne Ton nach kurzer Zeit ein Hinweis (nur bei manuellem Tippen).
  let speakBtn = null;
  function setSpeaking(on) {
    document.querySelectorAll('.vc-speak.speaking').forEach((b) => b.classList.remove('speaking'));
    if (on && speakBtn) speakBtn.classList.add('speaking');
  }
  function speak(text, btn) {
    speakBtn = btn || null;
    const ok = window.Speech.speak(text, {
      onstart: () => setSpeaking(true),
      onend: () => setSpeaking(false),
      onfail: (why) => { setSpeaking(false); if (btn) toast(t(why === 'unsupported' ? 'vocab.speakUnsupported' : 'vocab.speakFailed')); },
    });
    if (!ok && !btn) return;
  }

  // ═════════════════ LERNEN ═════════════════
  let mode = 'learn'; // 'learn' | 'list'
  let deck = [];      // [{ id, kind: 'due'|'new'|'again', dir }]
  let newPool = [];   // noch nicht gezeigte neue Wörter (gefiltert, sortiert)
  let newLeft = 0;
  let extraNew = 0;
  let history = [];   // Rückgängig-Stapel
  let flipped = false;
  let built = false;
  let sessionCount = 0;

  // Tipp-Modus: bekannte Wörter werden abgefragt (Muttersprache → Spanisch eintippen); neue Wörter zuerst als Karte zeigen
  const typeMode = () => VS().answer === 'type';
  const isTyped = (card) => !!card && typeMode() && card.dir === 'de-es';
  function cardDir(kind) {
    if (typeMode()) return 'de-es';
    const d = VS().dir;
    return d === 'mixed' ? (Math.random() < 0.5 ? 'es-de' : 'de-es') : d;
  }

  function buildDeck() {
    const f = VS(), now = Date.now(), items = allItems(), today = A.startOfDay();
    let newToday = 0;
    for (const it of Object.values(items)) if ((it.f || 0) >= today && !it.sk) newToday++;
    const due = [], neu = [];
    for (const w of words()) {
      if (!matches(w, f)) continue;
      const it = items[w.id];
      if (!it) neu.push(w);
      else if (!it.del && it.due <= now) due.push({ w, due: it.due, iv: it.iv });
    }
    due.sort((a, b) => a.due - b.due);
    const li = (w) => (w.custom ? -1 : LEVELS.indexOf(w.lvl));
    neu.sort((a, b) => li(a) - li(b) || a.rank - b.rank);
    newLeft = Math.max(0, f.newPerDay + extraNew - newToday);
    newPool = neu;
    deck = due.map((d) => ({ id: d.w.id, kind: d.iv === 0 ? 'again' : 'due', dir: cardDir('due') }));
    // neue Wörter nach und nach unter die Wiederholungen mischen
    const fresh = newPool.splice(0, newLeft).map((w) => ({ id: w.id, kind: 'new', dir: cardDir('new') }));
    fresh.forEach((c, i) => deck.splice(Math.min(deck.length, (i + 1) * 3), 0, c));
    flipped = false;
    built = true;
  }

  function topUpNew() {
    // „sehr gut“/„löschen“ bei neuen Wörtern verbraucht kein Tageskontingent → nächstes nachziehen
    const items = allItems();
    while (newPool.length) {
      const w = newPool.shift();
      if (!items[w.id] && !deck.some((c) => c.id === w.id)) { deck.push({ id: w.id, kind: 'new', dir: cardDir('new') }); return; }
    }
  }

  // Neuer Lernstand eines Wortes nach einer Bewertung (again | know | master | delete)
  function applyAction(prev, action, now) {
    const first = !prev;
    const it = prev ? { ...prev } : { r: 0, w: 0, f: now };
    delete it.nw;
    switch (action) {
      case 'again':
        it.w = (it.w || 0) + 1; it.iv = 0; it.due = now + MIN; delete it.del;
        break;
      case 'know':
        it.r = (it.r || 0) + 1; delete it.del;
        it.iv = first ? 4 : prev.iv === 0 ? 1 : prev.due <= now + MIN ? Math.min(365, Math.max(2, Math.round(prev.iv * 2.5))) : prev.iv;
        it.due = dayAt(it.iv);
        break;
      case 'master':
        it.r = (it.r || 0) + 1; delete it.del;
        it.iv = Math.min(730, Math.max(180, (prev && prev.iv ? prev.iv : 0) * 4));
        it.due = dayAt(it.iv);
        if (first) it.sk = 1;
        break;
      case 'delete':
        it.del = true;
        if (first) it.sk = 1;
        break;
    }
    return it;
  }

  function rate(action) {
    const card = deck[0];
    if (!card) return;
    const now = Date.now();
    const prev = allItems()[card.id];
    const own = vs().items[card.id];
    const first = !prev;
    const it = applyAction(prev, action, now);
    it.t = now;
    const deckBefore = deck.slice();
    vs().items[card.id] = it;
    A.state.statsUpdated = now;
    mergedItems = null;
    deck.shift();
    if (action === 'again') deck.splice(Math.min(deck.length, 3), 0, { id: card.id, kind: 'again', dir: typeMode() ? 'de-es' : card.dir });
    if (card.kind === 'new' && (action === 'master' || action === 'delete')) topUpNew();
    const counted = action !== 'delete';
    if (counted) { A.addActivity(1); sessionCount++; }
    history.push({ id: card.id, own, deckBefore, counted, action });
    if (history.length > 50) history.shift();
    A.save();
    flipped = false;
    if (action === 'delete') toast(t('vocab.deleted'), true);
  }

  function undo() {
    const h = history.pop();
    if (!h) return;
    const now = Date.now();
    // Mit neuem Zeitstempel wiederherstellen, damit der Stand auch per Sync gewinnt
    vs().items[h.id] = h.own ? { ...h.own, t: now } : { nw: 1, t: now };
    mergedItems = null;
    deck = h.deckBefore;
    if (h.counted) { A.addActivity(-1); sessionCount--; }
    A.state.statsUpdated = now;
    A.save();
    flipped = false;
    hideToast();
    renderLearn();
  }

  // ——— Toast ———
  let toastTimer = null;
  function toast(text, withUndo) {
    let el = $('#vtoast');
    if (!el) { el = document.createElement('div'); el.id = 'vtoast'; el.className = 'vtoast'; document.body.appendChild(el); }
    el.innerHTML = `<span>${esc(text)}</span>${withUndo ? `<button id="vtoastUndo">${esc(t('vocab.undo'))}</button>` : ''}`;
    el.classList.add('show');
    const b = $('#vtoastUndo');
    if (b) b.addEventListener('click', undo);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(hideToast, 4000);
  }
  function hideToast() { const el = $('#vtoast'); if (el) el.classList.remove('show'); }

  // ——— Darstellung ———
  function filterBar() {
    const fc = VS().focusCat && catById(VS().focusCat);
    if (fc) return `<div class="focus-banner"><span>${esc(t('vocab.only'))}: <b>${esc(fc.icon || '')} ${esc(catName(fc))}</b></span><button id="vFocusClear" aria-label="✕">✕</button></div>`;
    return `<button class="vfilter" id="vFilterBtn"><span class="vf-text">${esc(filterSummary())}</span> <span class="vf-change">${esc(t('vocab.change'))}</span></button>`;
  }
  function wireFilterBar() {
    on('vFilterBtn', openSettings);
    on('vFocusClear', () => { VS().focusCat = null; built = false; listLimit = 200; A.save(); render(); });
  }
  function filterSummary() {
    const f = VS();
    const pos = f.pos.length ? f.pos.map((p) => POS_GROUPS.find((g) => g[0] === p)[1]).join(', ') : t('vocab.allPos');
    const lvl = f.lvl.length ? f.lvl.join(', ') : 'A1–B1';
    const tp = f.topics.length ? (f.topics.length === 1 ? topicName(f.topics[0]) : t('vocab.nTopics', { n: f.topics.length })) : t('vocab.allTopics');
    const dir = typeMode() ? '⌨️ ' + t('vocab.answer.type') : { 'es-de': t('vocab.dir.esde'), 'de-es': t('vocab.dir.dees'), mixed: t('vocab.dir.mixed') }[f.dir];
    return `${pos} · ${lvl} · ${tp} · ${dir}`;
  }

  function cardHtml(card, isTop) {
    const w = byId(card.id);
    if (!w) return '';
    const esFirst = card.dir === 'es-de';
    const icon = w.icon ? `<div class="vc-icon">${esc(w.icon)}</div>` : '';
    const prompt = esFirst ? articleHtml(w.es) : esc(tr(w));
    const answer = esFirst ? esc(tr(w)) : articleHtml(w.es);
    const wc = w.cat && catById(w.cat);
    const tags = [POS[w.pos] || '', w.g ? { m: 'm', f: 'f', mf: 'm/f' }[w.g] : '', w.lvl && !w.custom ? w.lvl : '', wc ? catName(wc) : topicName(w.topic)].filter(Boolean);
    const badge = t('vocab.badge.' + card.kind);
    const isVerb = w.pos === 'verb' && A.hasVerb(w.es);
    const typed = isTop && isTyped(card);
    return `<div class="vcard ${isTop ? 'top' : 'under'} ${isTop && flipped ? 'flipped' : ''} ${esFirst ? '' : 'dir-native'} ${typed ? 'typed' : ''}" ${isTop ? 'id="vcard"' : ''}>
      <div class="ov ov-left">${esc(t('vocab.ov.again'))}</div><div class="ov ov-right">${esc(t('vocab.ov.know'))}</div>
      <div class="ov ov-up">${esc(t('vocab.ov.master'))}</div><div class="ov ov-down">${esc(t('vocab.ov.delete'))}</div>
      <div class="vc-head"><span class="vc-tags">${tags.map(esc).join(' · ')}</span><span class="qbadge ${card.kind === 'due' ? 'review' : card.kind}">${badge}</span></div>
      <div class="vc-main">
        ${esFirst ? '' : icon}
        <div class="vc-dir">${esc(esFirst ? t('lang.spanish') : t('lang.native'))}</div>
        <div class="vc-prompt">${prompt}</div>
        <div class="vc-answer">
          ${esFirst ? icon : ''}
          <div class="vc-dir">${esc(esFirst ? t('lang.native') : t('lang.spanish'))}</div>
          <div class="vc-translation">${answer}</div>
          ${w.ex ? `<div class="vc-ex"><div>${esc(w.ex)}</div><div class="de">${esc(exTr(w))}</div></div>` : ''}
          ${noteTr(w) ? `<div class="vc-note">💡 ${esc(noteTr(w))}</div>` : ''}
          ${isVerb ? `<button class="vc-link" data-act="conj">${esc(t('vocab.viewConj'))} ›</button>` : ''}
        </div>
      </div>
      <div class="vc-foot">
        <button class="vc-speak" data-act="speak" aria-label="${esc(t('vocab.speak'))}">🔊</button>
        <span class="vc-hint">${isTop && !flipped && !typed ? esc(t('vocab.tapToReveal')) : ''}</span>
      </div>
    </div>`;
  }

  // Beispielsätze antippbar machen (Lookup)
  function tapEx(rootEl) {
    if (!window.Lookup || !rootEl) return;
    rootEl.querySelectorAll('.vc-ex > div:first-child').forEach((d) => window.Lookup.attach(d, {}));
  }

  // ——— Tipp-Modus: Eingabe prüfen ———
  // Akzeptiert jede Form des Eintrags („el médico, el doctor“, „rico/a“, „el/la estudiante“), mit oder ohne Artikel.
  // Ergebnis: ok | noart (richtig, aber ohne Artikel) | accent | article (falscher Artikel) | bad
  const ART_RE = /^(el|la|los|las|un|una)\s+(.+)$/;
  const normT = (s) => String(s || '').toLowerCase().replace(/[’`´]/g, "'").replace(/[¿?¡!.,;:«»"]/g, '').replace(/\s+/g, ' ').trim();
  function typedForms(es) {
    const out = [];
    const base = String(es || '').replace(/\s*\([^)]*\)/g, '');
    for (let part of base.split(/,\s+|\s+\/\s+|;\s+/)) {
      part = normT(part);
      if (!part) continue;
      let arts = [null], rest = part;
      const m = /^(el\/la|los\/las)\s+(.+)$/.exec(part) || ART_RE.exec(part);
      if (m) { arts = m[1].split('/'); rest = m[2]; }
      // Adjektiv-/Nomenpaare im Wort: rico/a → rico, rica; trabajador/a → trabajador, trabajadora
      let rests = [rest];
      // ganze Wortpaare: inglés/inglesa, aquel/aquella → beide Formen
      const g = /^(.*?)(\S+?)\/(\S+)$/.exec(rest);
      if (g) {
        const w = g[2], suf = g[3];
        const whole = suf.length >= 3 && suf.slice(0, 2) === w.slice(0, 2);
        const fem = whole ? suf
          : /os$/.test(w) && suf === 'as' ? w.slice(0, -2) + suf      // vosotros/as
          : /[oe]$/.test(w) && /^a/.test(suf) ? w.slice(0, -1) + suf  // rico/a
          : w + suf;                                                   // trabajador/a
        rests = [g[1] + w, g[1] + fem];
      }
      for (const r of rests) for (const a of arts) out.push({ art: a, rest: r });
    }
    return out;
  }
  function judgeTyped(es, input) {
    const forms = typedForms(es), strip = A.strip;
    const a = normT(input), m = ART_RE.exec(a), art = m ? m[1] : null, rest = m ? m[2] : a;
    const full = (f) => (f.art ? f.art + ' ' : '') + f.rest;
    if (forms.some((f) => full(f) === a)) return 'ok';
    if (!art && forms.some((f) => f.rest === rest)) return forms.some((f) => f.art) ? 'noart' : 'ok';
    if (forms.some((f) => strip(full(f)) === strip(a) || (!art && strip(f.rest) === strip(rest)))) return 'accent';
    if (art && forms.some((f) => f.art && strip(f.rest) === strip(rest))) return 'article';
    return 'bad';
  }
  function typeBoxHtml() {
    const keys = (window.Conj && window.Conj.ACCENT_KEYS) || [];
    // neues Wort: erst Bedeutung + spanisches Wort zeigen, dann „Type it →“ → Wort verschwindet, aus dem Gedächtnis tippen
    const preview = deck[0] && deck[0].kind === 'new';
    return `${preview ? `<div class="vt-preview" id="vtPrev"><p class="hint">${esc(t('vocab.typeNewHint'))}</p><button class="btn primary block" id="vtStart">${esc(t('vocab.typeStart'))} →</button></div>` : ''}
    <div class="vtype ${preview ? 'hidden' : ''}" id="vtype">
      <input class="answer" id="vtIn" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" lang="${esc((window.COURSE && window.COURSE.id) || 'es')}" enterkeyhint="done" placeholder="${esc(t('vocab.typePh'))}">
      ${keys.length ? `<div class="accentbar vt-acc">${keys.map((k) => `<button type="button">${esc(k)}</button>`).join('')}</div>` : ''}
      <div class="vt-fb" id="vtFb" aria-live="polite"></div>
      <div class="vt-actions" id="vtAct"><button class="btn ghost" id="vtShow">${esc(t('vocab.typeShow'))}</button><button class="btn primary" id="vtCheck">${esc(t('vocab.typeCheck'))}</button></div>
    </div>`;
  }
  function wireType() {
    const inp = $('#vtIn'), fb = $('#vtFb'), act = $('#vtAct');
    const w = byId(deck[0].id);
    let done = false;
    const prev = $('#vtPrev');
    if (prev) {
      if (!flipped) flip(); // Lösung zum Einprägen zeigen
      $('#vtStart').onclick = () => {
        if (flipped) flip();
        prev.remove();
        $('#vtype').classList.remove('hidden');
        inp.focus({ preventScroll: true });
      };
    }
    const acc = $('#vtype .vt-acc');
    if (acc) acc.addEventListener('pointerdown', (e) => {
      const b = e.target.closest('button');
      if (!b || done) return;
      e.preventDefault();
      const s = inp.selectionStart ?? inp.value.length, en = inp.selectionEnd ?? inp.value.length;
      inp.value = inp.value.slice(0, s) + b.textContent + inp.value.slice(en);
      inp.focus();
      inp.setSelectionRange(s + 1, s + 1);
    });
    const finish = (res) => {
      done = true;
      inp.readOnly = true;
      const lenient = A.S().accents !== 'strict';
      const good = res === 'ok' || res === 'noart' || (res === 'accent' && lenient);
      inp.classList.add(good ? (res === 'accent' ? 'warn' : 'ok') : 'bad');
      if (acc) acc.classList.add('hidden');
      if (!flipped) flip();
      const sol = `<span class="sol">${articleHtml(w.es)}</span>`;
      const msg = {
        ok: `<span class="ok">${esc(t('vocab.typeOk'))}</span>`,
        noart: `<span class="ok">${esc(t('vocab.typeOk'))}</span> ${esc(t('vocab.typeNoArt'))} ${sol}`,
        accent: `<span class="warn">${esc(t(lenient ? 'vocab.typeAlmost' : 'vocab.typeAccentWrong'))}</span> ${sol}`,
        article: `<span class="bad">${esc(t('vocab.typeArticle'))}</span> ${sol}`,
        bad: `<span class="bad">${esc(t('vocab.typeWrong'))}</span> ${sol}`,
        shown: `<span class="bad">${esc(t('vocab.typeSolution'))}</span> ${sol}`,
      }[res];
      fb.innerHTML = msg;
      act.innerHTML = good
        ? `<button class="btn primary" id="vtNext">${esc(t('vocab.typeNext'))} →</button>`
        : `${res === 'shown' ? '' : `<button class="btn ghost" id="vtRight">${esc(t('vocab.typeWasRight'))}</button>`}<button class="btn primary" id="vtNext">${esc(t('vocab.typeNext'))} →</button>`;
      // richtig → „gewusst“ (Abstand wächst), falsch → „nochmal“ (kommt gleich wieder)
      $('#vtNext').onclick = () => fling(good ? 'right' : 'left');
      const r = $('#vtRight');
      if (r) r.onclick = () => fling('right');
      $('#vtNext').focus({ preventScroll: true });
    };
    const check = () => {
      if (done) return;
      if (!inp.value.trim()) { inp.focus(); return; }
      finish(judgeTyped(w.es, inp.value));
    };
    $('#vtCheck').onclick = check;
    $('#vtShow').onclick = () => { if (!done) finish('shown'); };
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); check(); } });
    if (!prev) inp.focus({ preventScroll: true });
  }

  function renderLearn() {
    const root = $('#vocabBody');
    if (!built) buildDeck();
    const items = allItems();
    const dueCount = deck.filter((c) => c.kind !== 'new').length;
    const newCount = deck.filter((c) => c.kind === 'new').length;
    let h = filterBar();
    if (!deck.length) {
      const f = VS();
      let next = Infinity;
      for (const w of words()) { const it = items[w.id]; if (it && !it.del && matches(w, f)) next = Math.min(next, it.due); }
      const anyNew = words().some((w) => matches(w, f) && !items[w.id]);
      h += `<div class="card vdone">
        <div class="quiz-tense">${esc(t('vocab.title'))}</div>
        <div class="quiz-verb">${esc(sessionCount ? t('vocab.wellDone') : t('practice.allDone'))}</div>
        <p class="quiz-de">${esc((sessionCount ? (sessionCount === 1 ? t('vocab.cardsRound1') : t('vocab.cardsRound', { n: sessionCount })) : '') + t('practice.nothingDue') + (next < Infinity ? t('practice.nextReview', { when: A.inTime(next) }) : ''))}</p>
        <div class="done-actions">
          ${anyNew ? `<button class="btn primary" id="vMoreNew">${esc(t('vocab.moreNew'))}</button>` : `<p class="hint">${esc(t('vocab.noMoreNew'))}</p>`}
          ${history.length ? `<button class="btn" id="vUndo">${esc(t('vocab.undoLast'))}</button>` : ''}
        </div>
      </div>`;
      root.innerHTML = h;
      wireFilterBar();
      on('vMoreNew', () => { extraNew += 10; built = false; renderLearn(); });
      on('vUndo', undo);
      return;
    }
    h += `<div class="vinfo"><span>${esc(dueCount === 1 ? t('vocab.reviews1') : t('vocab.reviews', { n: dueCount }))} · ${esc(t('vocab.nNew', { n: newCount }))}</span>
      <span class="vinfo-btns"><button class="vundo vtype-tog ${typeMode() ? 'on' : ''}" id="vTypeTog" aria-pressed="${typeMode()}" title="${esc(t('vocab.answer.type'))}" aria-label="${esc(t('vocab.answer.type'))}">⌨️</button>
      <button class="vundo" id="vUndo" ${history.length ? '' : 'disabled'} aria-label="${esc(t('vocab.undo'))}">↶</button></span></div>
      <div class="vstage" id="vstage">${deck[1] ? cardHtml(deck[1], false) : ''}${cardHtml(deck[0], true)}</div>
      ${isTyped(deck[0]) ? typeBoxHtml() : `<div class="vactions">
        <button class="va va-left" data-rate="again"><b>←</b>${esc(t('vocab.again'))}</button>
        <button class="va va-down" data-rate="delete"><b>↓</b>${esc(t('vocab.delete'))}</button>
        <button class="va va-up" data-rate="master"><b>↑</b>${esc(t('vocab.master'))}</button>
        <button class="va va-right" data-rate="know"><b>→</b>${esc(t('vocab.know'))}</button>
      </div>`}`;
    root.innerHTML = h;
    wireFilterBar();
    on('vUndo', undo);
    // Tipp-Modus direkt hier umschalten (gleiche Einstellung wie im Vokabel-Menü)
    on('vTypeTog', () => {
      const f = VS(); // einmal holen: VS() legt das Einstellungs-Objekt bei jedem Aufruf neu an
      f.answer = f.answer === 'type' ? 'swipe' : 'type';
      A.save();
      built = false;
      toast(t(typeMode() ? 'vocab.typeOn' : 'vocab.typeOff'));
      renderLearn();
    });
    root.querySelectorAll('[data-rate]').forEach((b) => b.addEventListener('click', () => fling({ again: 'left', know: 'right', master: 'up', delete: 'down' }[b.dataset.rate])));
    const el = $('#vcard');
    fitCard();
    if (isTyped(deck[0])) wireType(); else attachSwipe(el);
    tapEx(el);
    el.addEventListener('click', (e) => {
      const act = e.target.closest('[data-act]');
      if (!act) return;
      e.stopPropagation();
      const w = byId(deck[0].id);
      if (act.dataset.act === 'speak') speak(w.es, act);
      if (act.dataset.act === 'conj') A.openVerb(w.es, 'vocab');
    });
    const card = deck[0];
    if (VS().autoSpeak && card.dir === 'es-de') speak(byId(card.id).es);
  }

  // Passt der Karteninhalt nicht (kleine iPhones), schrittweise kompakter darstellen
  function fitCard() {
    const el = $('#vcard');
    if (!el) return;
    const main = el.querySelector('.vc-main');
    el.classList.remove('c1', 'c2', 'c3', 'c4');
    if (main.scrollHeight <= main.clientHeight + 1) return;
    el.classList.add('c1');
    if (main.scrollHeight <= main.clientHeight + 1) return;
    el.classList.add('c2');
    if (main.scrollHeight <= main.clientHeight + 1) return;
    el.classList.add('c3');
    if (main.scrollHeight <= main.clientHeight + 1) return;
    el.classList.add('c4'); // letzter Ausweg: Inhalt mit dem Finger scrollbar
  }

  function flip() {
    const el = $('#vcard');
    if (!el) return;
    flipped = !flipped;
    el.classList.toggle('flipped', flipped);
    if (flipped) el.querySelector('.vc-hint')?.closest('.vc-foot')?.classList.add('revealed');
    fitCard();
    const hint = el.querySelector('.vc-hint');
    if (hint) hint.textContent = '';
    const card = deck[0];
    if (flipped && VS().autoSpeak && card.dir === 'de-es') speak(byId(card.id).es);
  }

  // ——— Wischen ———
  const DIRS = { left: 'again', right: 'know', up: 'master', down: 'delete' };
  function overlay(el, dx, dy) {
    const ax = Math.abs(dx), ay = Math.abs(dy);
    const set = (cls, v) => { const o = el.querySelector('.ov-' + cls); if (o) o.style.opacity = v; };
    ['left', 'right', 'up', 'down'].forEach((d) => set(d, 0));
    if (ax > ay) set(dx > 0 ? 'right' : 'left', Math.min(1, ax / 90));
    else set(dy < 0 ? 'up' : 'down', Math.min(1, ay / 90));
  }
  function attachSwipe(el) {
    let sx = 0, sy = 0, dx = 0, dy = 0, t0 = 0, pid = null, active = false;
    el.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button, .rd-w')) return;
      active = true; pid = e.pointerId; sx = e.clientX; sy = e.clientY; dx = dy = 0; t0 = Date.now();
      el.setPointerCapture(pid);
      el.style.transition = 'none';
    });
    el.addEventListener('pointermove', (e) => {
      if (!active || e.pointerId !== pid) return;
      dx = e.clientX - sx; dy = e.clientY - sy;
      el.style.transform = `translate(${dx}px, ${dy}px) rotate(${dx * 0.05}deg)`;
      overlay(el, dx, dy);
    });
    const end = () => {
      if (!active) return;
      active = false;
      const dt = Math.max(1, Date.now() - t0);
      const ax = Math.abs(dx), ay = Math.abs(dy);
      if (ax < 8 && ay < 8) { reset(el); flip(); return; }
      let dir = null;
      if (ax > ay && (ax > 100 || (ax > 40 && ax / dt > 0.5))) dir = dx > 0 ? 'right' : 'left';
      else if (ay >= ax && (ay > 100 || (ay > 40 && ay / dt > 0.5))) dir = dy < 0 ? 'up' : 'down';
      if (dir) fling(dir, dx, dy); else reset(el);
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', () => { active = false; reset(el); });
  }
  function reset(el) {
    el.style.transition = 'transform .25s cubic-bezier(.2,.9,.3,1.2)';
    el.style.transform = '';
    overlay(el, 0, 0);
  }
  // „Sehr gut“ schiebt ein Wort ~6 Monate weg – war es schon einmal falsch, erst nachfragen
  function confirmMaster(id) {
    const it = allItems()[id];
    const n = (it && it.w) || 0;
    return !n || confirm(t('vocab.masterConfirm', { n }));
  }

  let flinging = false;
  function fling(dir, dx = 0, dy = 0) {
    const el = $('#vcard');
    if (!el || flinging || !deck.length) return;
    if (DIRS[dir] === 'master' && !confirmMaster(deck[0].id)) { reset(el); return; }
    flinging = true;
    const W = window.innerWidth, H = window.innerHeight;
    const tx = dir === 'left' ? -W * 1.3 : dir === 'right' ? W * 1.3 : dx;
    const ty = dir === 'up' ? -H : dir === 'down' ? H : dy;
    overlay(el, dir === 'left' ? -100 : dir === 'right' ? 100 : 0, dir === 'up' ? -100 : dir === 'down' ? 100 : 0);
    el.style.transition = 'transform .28s ease-in, opacity .28s ease-in';
    el.style.transform = `translate(${tx}px, ${ty}px) rotate(${(dir === 'left' ? -1 : dir === 'right' ? 1 : 0) * 18}deg)`;
    el.style.opacity = '0';
    setTimeout(() => { flinging = false; rate(DIRS[dir]); renderLearn(); }, 230);
  }

  // Tastatur (Mac): Pfeiltasten, Leertaste, Cmd/Ctrl+Z
  document.addEventListener('keydown', (e) => {
    if (A.currentTab() !== 'vocab' || mode !== 'learn' || $('#vsheet') && !$('#vsheet').classList.contains('hidden')) return;
    if (e.target.matches('input, textarea, select')) return;
    if (isTyped(deck[0])) return;
    const k = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' }[e.key];
    if (k) { e.preventDefault(); fling(k); }
    else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); flip(); }
    else if ((e.metaKey || e.ctrlKey) && e.key === 'z') { e.preventDefault(); undo(); }
  });

  // ═════════════════ WÖRTERLISTE ═════════════════
  let listQ = '', listStatus = 'all', listLimit = 200;
  function renderList() {
    const root = $('#vocabBody');
    const f = VS(), items = allItems();
    const q = A.strip(listQ.trim().toLowerCase());
    const all = words().filter((w) => matches(w, f));
    const counts = { all: all.length, new: 0, learning: 0, known: 0, mastered: 0, deleted: 0 };
    for (const w of all) counts[statusOf(items[w.id])]++;
    let list = all.filter((w) => listStatus === 'all' ? statusOf(items[w.id]) !== 'deleted' : statusOf(items[w.id]) === listStatus);
    if (q) {
      const core = (s) => A.strip(s.toLowerCase()).replace(/^(el\/la|los\/las|el|la|los|las)\s+/, '');
      const score = (w) => {
        const e = core(w.es), d = A.strip(tr(w).toLowerCase()).replace(/^(der|die|das|the|a|an|to)\s+/, '');
        if (e === q || d === q) return 0;
        if (e.startsWith(q) || d.startsWith(q)) return 1;
        if (e.includes(q) || d.includes(q)) return 2;
        return 9;
      };
      list = list.map((w) => [score(w), w]).filter(([sc]) => sc < 9).sort((a, b) => a[0] - b[0]).map(([, w]) => w);
    }
    let h = `${filterBar()}
      <input class="search" id="vSearch" type="search" placeholder="${esc(t('vocab.search'))}" value="${esc(listQ)}" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false">
      <div class="chips scroll" id="vStatus">${[['all', t('common.all')], ['new', STATUS.new], ['learning', STATUS.learning], ['known', STATUS.known], ['mastered', t('status.masteredShort')], ['deleted', STATUS.deleted]]
        .map(([v, l]) => `<button class="chip ${listStatus === v ? 'on' : ''}" data-status="${v}">${esc(l)} <span class="cnt">${v === 'all' ? all.length - counts.deleted : counts[v]}</span></button>`).join('')}</div>
      <div class="vlist-actions">
        <button class="btn small" id="vAdd">${esc(t('vocab.addWord'))}</button>
        ${counts.new && (listStatus === 'all' || listStatus === 'new') && !q ? `<button class="btn small ghost" id="vBulk">${esc(t('vocab.bulk', { n: counts.new }))}</button>` : ''}
      </div>`;
    h += '<ul class="verb-list vlist">';
    list.slice(0, listLimit).forEach((w) => {
      const it = items[w.id], s = statusOf(it);
      const when = it && !it.del ? (s === 'learning' ? t('time.soon') : A.inTime(it.due).replace(/^in /, '')) : '';
      h += `<li data-id="${esc(w.id)}"><span class="vicon">${w.icon ? esc(w.icon) : ''}</span><div class="main"><div class="inf">${articleHtml(w.es)}</div><div class="de">${esc(tr(w))}</div></div>
        <span class="vstatus s-${s}">${s === 'known' || s === 'mastered' ? esc(when) : esc(STATUS[s])}</span></li>`;
    });
    if (!list.length) h += `<div class="empty">${esc(t('vocab.noWords'))}</div>`;
    h += '</ul>';
    if (list.length > listLimit) h += `<button class="btn block" id="vMore">${esc(t('vocab.showMore', { n: Math.min(200, list.length - listLimit), m: list.length - listLimit }))}</button>`;
    root.innerHTML = h;
    wireFilterBar();
    on('vAdd', () => openEditor(null));
    on('vMore', () => { listLimit += 200; renderList(); });
    on('vBulk', () => {
      const ids = all.filter((w) => !items[w.id]).map((w) => w.id);
      if (!confirm(t('vocab.bulkConfirm', { n: ids.length }))) return;
      const now = Date.now();
      for (const id of ids) vs().items[id] = { r: 1, w: 0, f: now, sk: 1, iv: 180, due: dayAt(180), t: now };
      A.state.statsUpdated = now;
      mergedItems = null; built = false;
      A.save();
      renderList();
    });
    const s = $('#vSearch');
    s.addEventListener('input', () => { listQ = s.value; listLimit = 200; const pos = s.selectionStart; renderList(); const n = $('#vSearch'); n.focus(); n.setSelectionRange(pos, pos); });
    root.querySelectorAll('[data-status]').forEach((b) => b.addEventListener('click', () => { listStatus = b.dataset.status; listLimit = 200; renderList(); }));
    root.querySelector('.vlist').addEventListener('click', (e) => {
      const li = e.target.closest('li[data-id]');
      if (li) openWord(li.dataset.id);
    });
  }

  // ═════════════════ SHEETS ═════════════════
  function sheet(title, bodyHtml, onReady) {
    let bd = $('#vsheetBackdrop');
    if (!bd) {
      bd = document.createElement('div'); bd.id = 'vsheetBackdrop'; bd.className = 'sheet-backdrop hidden';
      const sh = document.createElement('div'); sh.id = 'vsheet'; sh.className = 'sheet hidden'; sh.setAttribute('role', 'dialog');
      document.body.append(bd, sh);
      bd.addEventListener('click', closeSheet);
    }
    const sh = $('#vsheet');
    sh.innerHTML = `<div class="sheet-grip"></div><div class="sheet-head"><h2>${esc(title)}</h2><button class="btn primary small" id="vSheetDone">${esc(t('common.done'))}</button></div><div class="sheet-body">${bodyHtml}</div>`;
    sh.classList.remove('hidden'); bd.classList.remove('hidden');
    $('#vSheetDone').addEventListener('click', closeSheet);
    tapEx(sh);
    if (onReady) onReady(sh);
  }
  let onSheetClose = null;
  function closeSheet() {
    $('#vsheet').classList.add('hidden');
    $('#vsheetBackdrop').classList.add('hidden');
    const cb = onSheetClose; onSheetClose = null;
    if (cb) cb();
  }

  // ——— Einstellungen ———
  function openSettings() {
    const before = JSON.stringify(VS());
    onSheetClose = () => {
      A.save();
      if (JSON.stringify(VS()) !== before) { built = false; listLimit = 200; }
      render();
    };
    const draw = (sh) => {
      const f = VS();
      const chips = (list, sel, key) => list.map(([v, l]) => `<button class="chip ${sel.includes(v) ? 'on' : ''}" data-${key}="${esc(v)}">${esc(l)}</button>`).join('');
      const seg = (opts, val, key) => opts.map(([v, l]) => `<button class="${val === v ? 'on' : ''}" data-${key}="${v}">${l}</button>`).join('');
      sh.querySelector('.sheet-body').innerHTML = `
        <h3>${esc(t('vocab.direction'))}</h3>
        <div class="segmented">${seg([['es-de', t('vocab.dir.esde')], ['de-es', t('vocab.dir.dees')], ['mixed', t('vocab.dir.mixedSeg')]], f.dir, 'dir')}</div>
        <h3>${esc(t('vocab.answerMode'))}</h3>
        <div class="segmented">${seg([['swipe', t('vocab.answer.swipe')], ['type', t('vocab.answer.type')]], f.answer || 'swipe', 'answer')}</div>
        ${f.answer === 'type' ? `<p class="hint">${esc(t('vocab.answer.typeHint'))}</p>` : ''}
        <h3>${esc(t('vocab.pos'))} <span class="quick"><button data-clear="pos">${esc(t('common.all'))}</button></span></h3>
        <div class="chips wrap">${chips(POS_GROUPS.map(([v, l]) => [v, l]), f.pos, 'pos')}</div>
        <h3>${esc(t('vocab.level'))} <span class="quick"><button data-clear="lvl">${esc(t('common.all'))}</button></span></h3>
        <div class="chips wrap">${chips(LEVELS.map((l) => [l, l]), f.lvl, 'lvl')}</div>
        <h3>${esc(t('vocab.topics'))} <span class="quick"><button data-clear="topics">${esc(t('common.all'))}</button></span></h3>
        <div class="chips wrap">${chips(topics().map((tp) => [tp, topicName(tp)]), f.topics, 'topic')}</div>
        <p class="hint">${esc(t('vocab.selection', { n: words().filter((w) => matches(w, f)).length }))}</p>
        <h3>${esc(t('vocab.pronunciation'))}</h3>
        <div class="segmented">${seg([['off', t('vocab.speakTap')], ['on', t('vocab.speakAuto')]], f.autoSpeak ? 'on' : 'off', 'speak')}</div>
        <h3>${esc(t('vocab.progress'))}</h3>
        <button class="danger" id="vReset">${esc(t('vocab.reset'))}</button>`;
      const body = sh.querySelector('.sheet-body');
      const tog = (arr, v) => { const i = arr.indexOf(v); if (i >= 0) arr.splice(i, 1); else arr.push(v); };
      body.querySelectorAll('[data-dir]').forEach((b) => b.onclick = () => { f.dir = b.dataset.dir; draw(sh); });
      body.querySelectorAll('[data-answer]').forEach((b) => b.onclick = () => { f.answer = b.dataset.answer; draw(sh); });
      body.querySelectorAll('[data-pos],[data-lvl],[data-topic],[data-clear]').forEach((b) => b.addEventListener('click', () => { f.focusCat = null; }, true));
      body.querySelectorAll('[data-pos]').forEach((b) => b.onclick = () => { tog(f.pos, b.dataset.pos); draw(sh); });
      body.querySelectorAll('[data-lvl]').forEach((b) => b.onclick = () => { tog(f.lvl, b.dataset.lvl); draw(sh); });
      body.querySelectorAll('[data-topic]').forEach((b) => b.onclick = () => { tog(f.topics, b.dataset.topic); draw(sh); });
      body.querySelectorAll('[data-clear]').forEach((b) => b.onclick = () => { f[b.dataset.clear] = []; draw(sh); });
      body.querySelectorAll('[data-speak]').forEach((b) => b.onclick = () => { f.autoSpeak = b.dataset.speak === 'on'; draw(sh); });
      $('#vReset').onclick = () => {
        if (!confirm(t('vocab.resetConfirm'))) return;
        const now = Date.now();
        A.state.vocabResetAt = now;
        vs().items = {};
        A.state.statsUpdated = now;
        history = []; built = false; invalidate();
        A.save();
        closeSheet();
      };
    };
    sheet(t('vocab.title'), '', draw);
  }

  // ——— Wort-Details ———
  function openWord(id) {
    const w = byId(id);
    if (!w) return;
    const it = allItems()[id];
    const s = statusOf(it);
    const isVerb = w.pos === 'verb' && A.hasVerb(w.es);
    const info = !it ? t('vocab.info.new')
      : s === 'deleted' ? t('vocab.info.deleted')
      : s === 'learning' ? t('vocab.info.learning')
      : t('vocab.info.next', { when: A.inTime(it.due), n: it.iv });
    sheet(w.es, `
      <div class="vword">
        <div class="vc-tags">${[POS[w.pos], w.g ? t('gender.' + w.g) : '', w.custom ? '' : w.lvl, topicName(w.topic), w.edited ? '✏️ ' + t('vocab.edited') : ''].filter(Boolean).map(esc).join(' · ')}</div>
        <div class="vword-es">${w.icon ? `<span class="vword-icon">${esc(w.icon)}</span>` : ''}${articleHtml(w.es)} <button class="vc-speak" id="vwSpeak" aria-label="${esc(t('vocab.speak'))}">🔊</button></div>
        <div class="vword-de">${esc(tr(w))}</div>
        ${w.ex ? `<div class="vc-ex"><div>${esc(w.ex)}</div><div class="de">${esc(exTr(w))}</div></div>` : ''}
        ${noteTr(w) ? `<div class="vc-note">💡 ${esc(noteTr(w))}</div>` : ''}
        <p class="hint">${esc(info)}${it && it.r + it.w ? esc(t('vocab.info.counts', { r: it.r || 0, w: it.w || 0 })) : ''}</p>
        ${isVerb ? `<button class="btn block" id="vwConj">${esc(t('vocab.viewConj'))}</button>` : ''}
        <div class="vword-actions">
          <button class="btn" data-set="again">${esc(t('vocab.relearn'))}</button>
          <button class="btn" data-set="know">${esc(t('vocab.know'))}</button>
          <button class="btn" data-set="master">${esc(t('vocab.master'))}</button>
          ${s === 'deleted' ? `<button class="btn" data-set="restore">${esc(t('vocab.restore'))}</button>` : `<button class="btn" data-set="delete">${esc(t('vocab.delete'))}</button>`}
        </div>
        ${w.custom ? `<div class="vword-actions"><button class="btn ghost" id="vwEdit">${esc(t('vocab.edit'))}</button><button class="btn ghost danger-text" id="vwRemove">${esc(t('vocab.remove'))}</button></div>`
          : `<div class="vword-actions"><button class="btn ghost" id="vwFix">${esc(t('vocab.fix'))}</button><button class="btn ghost" id="vwReport">${esc(t('vocab.report'))}</button></div>`}
      </div>`, (sh) => {
      onSheetClose = () => render();
      sh.querySelector('#vwSpeak').onclick = (e) => speak(w.es, e.currentTarget);
      const c = sh.querySelector('#vwConj');
      if (c) c.onclick = () => { closeSheet(); A.openVerb(w.es, 'vocab'); };
      sh.querySelectorAll('[data-set]').forEach((b) => b.onclick = () => {
        if (b.dataset.set === 'master' && !confirmMaster(id)) return;
        setWord(id, b.dataset.set); closeSheet();
      });
      const fx = sh.querySelector('#vwFix');
      if (fx) fx.onclick = () => { closeSheet(); openFix(id); };
      const rp = sh.querySelector('#vwReport');
      if (rp) rp.onclick = () => { closeSheet(); openReport(id); };
      const ed = sh.querySelector('#vwEdit');
      if (ed) ed.onclick = () => { closeSheet(); openEditor(id.slice(2)); };
      const rm = sh.querySelector('#vwRemove');
      if (rm) rm.onclick = () => {
        if (!confirm(t('vocab.removeConfirm'))) return;
        vs().custom[id.slice(2)] = { del: true, t: Date.now() };
        A.state.statsUpdated = Date.now();
        invalidate(); built = false; A.save(); closeSheet();
      };
    });
  }

  function setWord(id, action) {
    const now = Date.now();
    const prev = allItems()[id];
    let it;
    if (action === 'again') it = { r: prev?.r || 0, w: prev?.w || 0, f: prev?.f || now, iv: 0, due: now, t: now };
    else if (action === 'know') it = { ...(prev || { r: 0, w: 0, f: now }), iv: Math.max(4, prev?.iv && prev.iv < 90 ? prev.iv : 4), t: now };
    else if (action === 'master') it = { ...(prev || { r: 0, w: 0, f: now, sk: 1 }), iv: 180, t: now };
    else if (action === 'delete') it = { ...(prev || { r: 0, w: 0, f: now, sk: 1 }), del: true, t: now };
    else if (action === 'restore') it = prev ? { ...prev, del: undefined, t: now } : { nw: 1, t: now };
    if (it.iv != null && action !== 'again') it.due = dayAt(it.iv);
    if (action !== 'delete') delete it.del;
    delete it.nw;
    if (action === 'restore' && !prev) it.nw = 1;
    vs().items[id] = it;
    A.state.statsUpdated = now;
    mergedItems = null; built = false;
    A.save();
  }

  // ——— Mitgeliefertes Wort korrigieren (nur für mich) ———
  const vfield = (id, label, val, ph) => `<label class="vfield"><span>${esc(label)}</span><input class="search" id="${id}" value="${esc(val || '')}" placeholder="${esc(ph || '')}" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false"></label>`;
  function openFix(id) {
    const w = byId(id);
    if (!w) return;
    const o = w.orig || { es: w.es, de: tr(w), ex: w.ex || '', exDe: exTr(w), note: noteTr(w) };
    const cur = { es: w.es, de: tr(w), ex: w.ex || '', exDe: exTr(w), note: noteTr(w) };
    sheet(t('vocab.fixTitle'), `
      <p class="hint">${esc(t('vocab.fixHint'))}</p>
      ${vfield('fEs', t('vocab.f.es'), cur.es)}
      ${vfield('fDe', t('vocab.f.native'), cur.de)}
      ${vfield('fEx', t('vocab.f.ex'), cur.ex)}
      ${vfield('fExDe', t('vocab.f.exTr'), cur.exDe)}
      ${vfield('fNote', t('vocab.f.note'), cur.note)}
      <button class="btn primary block" id="fSave">${esc(t('vocab.save'))}</button>
      ${w.edited ? `<button class="btn ghost block" id="fReset">${esc(t('vocab.fixReset'))}</button>` : ''}
      <p class="sync-err" id="fErr"></p>`, (sh) => {
      onSheetClose = () => render();
      const v = (k) => sh.querySelector('#' + k).value.trim();
      sh.querySelector('#fSave').onclick = () => {
        if (!v('fEs') || !v('fDe')) { sh.querySelector('#fErr').textContent = t('vocab.fillBoth'); return; }
        const next = { es: v('fEs'), de: v('fDe'), ex: v('fEx'), exDe: v('fExDe'), note: v('fNote') };
        const e = { t: Date.now() };
        for (const k of EDIT_FIELDS) if (next[k] !== (o[k] || '')) e[k] = next[k]; // nur Abweichungen vom Original speichern
        vs().edits[id] = Object.keys(e).length > 1 ? e : { del: true, t: e.t };
        A.state.statsUpdated = e.t;
        invalidate(); built = false; A.save(); closeSheet();
      };
      const rs = sh.querySelector('#fReset');
      if (rs) rs.onclick = () => {
        vs().edits[id] = { del: true, t: Date.now() };
        A.state.statsUpdated = Date.now();
        invalidate(); built = false; A.save(); closeSheet();
      };
    });
  }

  // ——— Fehler im Wort melden (geht an den Admin: /api/feedback) ———
  function openReport(id) {
    const w = byId(id);
    if (!w) return;
    const word = (w.orig || w).es, trn = w.orig ? w.orig.de : tr(w);
    sheet(t('vocab.reportTitle'), `
      <div class="vword-es">${esc(word)}</div><div class="vword-de">${esc(trn)}</div>
      <p class="hint">${esc(t('vocab.reportHint'))}</p>
      <textarea class="search" id="rText" rows="4" maxlength="1000" placeholder="${esc(t('vocab.reportPh'))}"></textarea>
      <button class="btn primary block" id="rSend">${esc(t('vocab.reportSend'))}</button>
      <p class="sync-err" id="rErr"></p>`, (sh) => {
      onSheetClose = () => render();
      sh.querySelector('#rSend').onclick = async (ev) => {
        const text = sh.querySelector('#rText').value.trim();
        if (!text) { sh.querySelector('#rText').focus(); return; }
        ev.currentTarget.disabled = true;
        try {
          await window.Sync.request('feedback', { method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ course: (window.COURSE && window.COURSE.id) || 'es', id, word, tr: trn, text }) });
          closeSheet();
          toast(t('vocab.reportThanks'));
        } catch (e) {
          ev.currentTarget.disabled = false;
          sh.querySelector('#rErr').textContent = t('vocab.reportFail');
        }
      };
    });
  }

  // ——— Eigene Wörter ———
  function openEditor(cid) {
    const w = cid ? allCustom()[cid] : null;
    const opts = Object.entries(POS).map(([v, l]) => `<option value="${v}" ${w && w.pos === v ? 'selected' : ''}>${esc(l)}</option>`).join('');
    const field = (id, label, val, ph) => `<label class="vfield"><span>${label}</span><input class="search" id="${id}" value="${esc(val || '')}" placeholder="${esc(ph || '')}" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false"></label>`;
    sheet(cid ? t('vocab.editTitle') : t('vocab.customTitle'), `
      ${field('cEs', esc(t('vocab.f.es')), w?.es, t('vocab.f.esPh'))}
      ${field('cDe', esc(t('vocab.f.native')), w?.de, t('vocab.f.nativePh'))}
      <label class="vfield"><span>${esc(t('vocab.f.pos'))}</span><select class="search" id="cPos">${opts}</select></label>
      ${window.COURSE.id === 'en' ? '' : `<label class="vfield"><span>${esc(t('vocab.f.gender'))}</span><select class="search" id="cG">
        <option value="">–</option><option value="m" ${w?.g === 'm' ? 'selected' : ''}>${esc(t('gender.m'))}</option><option value="f" ${w?.g === 'f' ? 'selected' : ''}>${esc(t('gender.f'))}</option><option value="mf" ${w?.g === 'mf' ? 'selected' : ''}>${esc(t('gender.both'))}</option></select></label>`}
      ${field('cEx', esc(t('vocab.f.ex')), w?.ex, t('vocab.f.exPh'))}
      ${field('cExDe', esc(t('vocab.f.exTr')), w?.exDe, '')}
      ${field('cNote', esc(t('vocab.f.note')), w?.note, '')}
      <button class="btn primary block" id="cSave">${esc(cid ? t('vocab.save') : t('vocab.add'))}</button>
      <p class="sync-err" id="cErr"></p>`, (sh) => {
      onSheetClose = () => render();
      if (!w) sh.querySelector('#cPos').value = 'noun';
      sh.querySelector('#cSave').onclick = () => {
        const v = (id) => { const e = sh.querySelector('#' + id); return e ? e.value.trim() : ''; };
        if (!v('cEs') || !v('cDe')) { sh.querySelector('#cErr').textContent = t('vocab.fillBoth'); return; }
        const norm = (s) => A.strip(s.toLowerCase()).replace(/^(el\/la|los\/las|el|la|los|las)\s+/, '').trim();
        const dup = words().find((x) => x.id !== 'c:' + cid && norm(x.es) === norm(v('cEs')));
        const err = sh.querySelector('#cErr');
        if (dup && err.dataset.warned !== '1') {
          err.textContent = t('vocab.dup', { es: dup.es, tr: tr(dup) });
          err.dataset.warned = '1';
          return;
        }
        const id = cid || Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
        const entry = { es: v('cEs'), de: v('cDe'), pos: v('cPos'), t: Date.now() };
        if (v('cG') && entry.pos === 'noun') entry.g = v('cG');
        for (const [k, f] of [['ex', 'cEx'], ['exDe', 'cExDe'], ['note', 'cNote']]) if (v(f)) entry[k] = v(f);
        vs().custom[id] = entry;
        A.state.statsUpdated = entry.t;
        invalidate(); built = false;
        A.save();
        closeSheet();
        if (!cid) toast(t('vocab.added'));
      };
    });
  }

  // ——— Schnittstelle für Lesetexte: Wort nachschlagen / als eigenes Wort speichern ———
  const bareKey = (s) => A.strip(String(s || '').toLowerCase()).replace(/^(el\/la|los\/las|o\/a|le\/la|il\/lo|el|la|los|las|o|a|os|as|le|les|l'|il|lo|i|gli|un|una|une|um|uma)\s+/, '').replace(/[’]/g, "'").trim();
  function lookupWord(form) {
    const k = bareKey(form);
    if (!k) return null;
    const w = words().find((x) => bareKey(x.es.split(/[,/(]/)[0]) === k);
    return w ? { es: w.es, tr: tr(w) } : null;
  }
  // Eigenes Wort anlegen ({ es, de|en, ex }); false, wenn es schon vorhanden ist
  function addCustom(o) {
    const es = String((o && o.es) || '').trim(), trn = String((o && (o.de || o.en)) || '').trim();
    if (!es || !trn) return false;
    if (hasWord(es)) return false;
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const entry = { es, de: trn, pos: 'other', t: Date.now() };
    if (o.ex) entry.ex = String(o.ex);
    vs().custom[id] = entry;
    A.state.statsUpdated = entry.t;
    invalidate(); built = false;
    A.save();
    return true;
  }
  const hasWord = (es) => { const k = bareKey(es); return words().some((x) => x.custom && bareKey(x.es) === k); };

  // ═════════════════ KATEGORIEN ═════════════════
  function renderCats() {
    const root = $('#vocabBody');
    const items = allItems(), now = Date.now();
    const stat = {};
    for (const w of words()) {
      const id = w.custom ? CUSTOM_CAT : w.cat;
      if (!id) continue;
      const c = stat[id] || (stat[id] = { n: 0, done: 0, due: 0, fresh: 0 });
      const it = items[w.id], st = statusOf(it);
      if (st === 'deleted') continue;
      c.n++;
      if (st === 'known' || st === 'mastered') c.done++;
      if (st === 'new') c.fresh++;
      if (it && !it.del && it.due <= now) c.due++;
    }
    let h = `<p class="hint">${esc(t('vocab.catsHint'))}</p>`, topic = null;
    for (const c of cats()) {
      const s = stat[c.id];
      if (!s || !s.n) continue;
      if (c.topic !== topic) {
        if (topic !== null) h += '</div>';
        topic = c.topic;
        h += `<div class="gcat">${esc(topicName(topic))}</div><div class="vcats">`;
      }
      const p = Math.round((s.done / s.n) * 100);
      h += `<button class="vcat" data-cat="${esc(c.id)}">
        <span class="vcat-icon">${esc(c.icon || '📚')}</span>
        <span class="vcat-name">${esc(catName(c))}</span>
        <span class="vcat-meta">${esc(t('vocab.catWords', { n: s.n }))}${s.due ? ` · <b>${esc(t('vocab.catDue', { n: s.due }))}</b>` : ''}</span>
        <span class="bar"><i style="width:${p}%"></i></span>
      </button>`;
    }
    if (topic !== null) h += '</div>';
    if (topic === null) h += `<div class="empty">${esc(t('vocab.noWords'))}</div>`;
    // Zusatzpakete zum Hinzufügen/Entfernen
    if (packIndex && packIndex.length) {
      h += `<div class="gcat">${esc(t('vocab.packs'))}</div><p class="hint">${esc(t(PACKS_DEFAULT_ON ? 'vocab.packsHintAuto' : 'vocab.packsHint'))}</p><div class="vpacks">` +
        packIndex.map((p) => `<div class="vpack${packOn(p.id) ? ' on' : ''}"><span class="vcat-icon">${esc(p.icon)}</span>
          <span class="vpack-name"><b>${esc(p.en)}</b><small>${esc(t('vocab.catWords', { n: p.count }))} · A2–B2</small></span>
          <button class="btn small ${packOn(p.id) ? 'ghost' : 'primary'}" data-pack="${esc(p.id)}">${esc(packOn(p.id) ? t('vocab.packRemove') : t('vocab.packAdd'))}</button></div>`).join('') + '</div>';
    } else if (!packIndex) loadPacks().then(() => { if (mode === 'cats') renderCats(); });
    root.innerHTML = h;
    root.querySelectorAll('[data-pack]').forEach((b) => b.onclick = () => {
      const id = b.dataset.pack;
      if (packOn(id) && !confirm(t('vocab.packRemoveConfirm'))) return;
      setPack(id, !packOn(id));
    });
    root.querySelectorAll('[data-cat]').forEach((b) => b.onclick = () => {
      VS().focusCat = b.dataset.cat;
      built = false; extraNew = 0; listLimit = 200;
      mode = 'learn';
      A.save();
      render();
      window.scrollTo(0, 0);
    });
  }

  // ═════════════════ RAHMEN ═════════════════
  function on(id, fn) { const b = $('#' + id); if (b) b.addEventListener('click', fn); }

  function renderSeg() {
    const seg = $('#vocabSeg');
    const tabs = [['learn', t('vocab.learn')], ['cats', t('vocab.cats')], ['list', t('vocab.list')]];
    if (window.Mistakes) tabs.push(['mistakes', t('vocab.mistakes')]);
    seg.innerHTML = tabs.map(([v, l]) => `<button class="${mode === v ? 'on' : ''}" data-mode="${v}">${esc(l)}</button>`).join('');
    seg.querySelectorAll('button').forEach((b) => b.onclick = () => { mode = b.dataset.mode; render(); window.scrollTo(0, 0); });
  }
  function render() {
    if (!window.VOCAB) {
      // Vokabeldaten werden erst bei Bedarf geladen
      document.body.classList.remove('vfit');
      $('#vocabBody').innerHTML = `<div class="les-msg" id="vocabLoading">${esc(t('vocab.loading'))}</div>`;
      A.needVocab().then(() => { built = false; if (A.currentTab() === 'vocab') render(); })
        .catch(() => { const b = $('#vocabLoading'); if (b) b.innerHTML = `${esc(t('vocab.loadFail'))}<br><button class="btn small" id="vocabRetry">${esc(t('les.retryLoad'))}</button>`; const r = $('#vocabRetry'); if (r) r.addEventListener('click', render); });
      return;
    }
    if (A.simple() && mode !== 'learn') mode = 'learn'; // einfacher Modus: nur Lernkarten
    // Lernansicht passt genau auf den Bildschirm (kein Scrollen)
    document.body.classList.toggle('vfit', mode === 'learn');
    renderSeg();
    $('#vocabScore').innerHTML = A.goalHtml();
    if (mode === 'learn') renderLearn(); else if (mode === 'cats') renderCats();
    else if (mode === 'mistakes') renderMistakes(); else renderList();
  }
  // Bereich „Mistakes“: Vokabeln, die noch nicht sitzen (js/mistakes.js, nur Wörter)
  function renderMistakes() {
    const body = $('#vocabBody');
    body.innerHTML = '<div class="card vmistakes" id="vMistakes"></div>';
    window.Mistakes.render($('#vMistakes'), { kind: 'word', onBack: () => { mode = 'learn'; render(); } });
  }

  // Statistik-Abschnitt
  function statsHtml() {
    const items = allItems();
    if (!Object.keys(items).length) return '';
    if (!window.VOCAB) { A.needVocab().catch(() => {}); return ''; } // „vocab-ready“ zeichnet die Statistik neu
    const all = words();
    const c = { new: 0, learning: 0, known: 0, mastered: 0, deleted: 0 };
    let dueNow = 0;
    const now = Date.now();
    for (const w of all) {
      const it = items[w.id];
      c[statusOf(it)]++;
      if (it && !it.del && it.due <= now) dueNow++;
    }
    return `<div class="sub-title">${esc(t('vocab.title'))}</div>
      <div class="stat-grid">
        <div class="stat"><div class="v">${dueNow}</div><div class="l">${esc(t('stats.dueNow'))}</div></div>
        <div class="stat"><div class="v">${c.known + c.learning}</div><div class="l">${esc(t('stats.inReview'))}</div></div>
        <div class="stat"><div class="v">${c.mastered}</div><div class="l">${esc(t('vocab.stats.mastered'))}</div></div>
      </div>
      <p class="hint">${esc(t('vocab.stats.summary', { n: all.length, nw: c.new, del: c.deleted }))}</p>`;
  }

  window.Vocab = {
    show() { render(); },
    openSettings,
    // „Neue Wörter pro Tag“ wurde im Profil geändert: Lernstapel neu aufbauen
    goalsChanged() { built = false; },
    settings: VS,
    addCustom, lookup: lookupWord, hasWord, allWords: () => words(),
    invalidate() { invalidate(); },
    onSync() { loadPacks().then((changed) => { if (changed && A.currentTab() === 'vocab') { built = false; render(); } }); invalidate(); if (A.currentTab() === 'vocab' && mode === 'list') renderList(); },
    statsHtml,
    // Für Duelle, Abzeichen und „Heute“-Karte (js/duels.js, js/badges.js, js/today.js)
    stats() {
      const items = allItems(), now = Date.now();
      let known = 0, due = 0;
      // nur aus dem Lernstand (braucht die großen Vokabeldaten nicht)
      for (const it of Object.values(items)) {
        const s = statusOf(it);
        if (s === 'known' || s === 'mastered') known++;
        if (it && !it.del && it.due <= now) due++;
      }
      return { known, due, items };
    },
    wordById: byId,
    // „Meine Fehler“ (js/mistakes.js): Wörter im Status „learning“ oder mit mehr falschen als richtigen Antworten
    mistakes() {
      return Object.entries(allItems())
        .filter(([, it]) => it && !it.del && (it.w || 0) > 0 && (it.iv === 0 || it.w > (it.r || 0)))
        .map(([id, it]) => ({ id, w: it.w || 0, r: it.r || 0, t: it.t || 0 }));
    },
    // Einzelnes Wort bewerten (ohne Lernstapel): ok → „know“, sonst „again“; zählt als Aktivität
    grade(id, ok) {
      const now = Date.now();
      const it = applyAction(allItems()[id], ok ? 'know' : 'again', now);
      it.t = now;
      vs().items[id] = it;
      A.state.statsUpdated = now;
      mergedItems = null; built = false;
      A.addActivity(1);
      A.save();
      return it;
    },
    // Wort des Tages: schon im eigenen Lernstand? / in den Lernstapel aufnehmen (Pack-Wörter ggf. als eigenes Wort)
    inDeck(w) {
      const it = allItems()[w.id];
      return !!(it && !it.del) || hasWord(w.es);
    },
    queue(w) {
      if (w.pack && !packOn(w.pack) && !byId(w.id)) return addCustom({ es: w.es, de: tr(w), en: w.en, ex: w.ex });
      const now = Date.now();
      vs().items[w.id] = { r: 0, w: 0, f: now, iv: 0, due: now, t: now };
      A.state.statsUpdated = now;
      mergedItems = null; built = false;
      A.save();
      return true;
    },
    showLearn() { mode = 'learn'; },
  };
  // Hinzugefügte Zusatzpakete beim Start laden
  loadPacks().then((changed) => { if (changed && A.currentTab() === 'vocab') { built = false; render(); } });
})();
