/*
 * Lernen › Lesen: kurze Texte mit Wörterbuch-Popover (jedes Wort antippbar) und 3 Verständnisfragen.
 * Daten: js/reading/<kurs>.json (Format: docs/reading-dialogues.md), wird erst beim Öffnen geladen.
 * Fortschritt: state.stats.reading[id] = { done, score (%), t } (über Geräte abgeglichen, siehe App.allStats).
 */
(function () {
  'use strict';
  const A = window.App;
  const { esc } = A;
  const I = window.I18N;
  const U = window.Learn.util;
  const { L } = U;

  const TXT = {
    de: {
      loading: 'Lade Texte …', error: 'Texte konnten nicht geladen werden.', retry: 'Nochmal versuchen', empty: 'Für diesen Kurs gibt es noch keine Texte.',
      progress: '{done} von {total} Texten gelesen', words: '{n} Wörter',
      hint: 'Tippe auf ein Wort, um es nachzuschlagen.', listen: 'Vorlesen', stop: 'Stopp',
      questions: 'Fragen beantworten', question: 'Frage {i} von {n}', next: 'Weiter', finish: 'Auswerten',
      right: 'Richtig!', wrong: 'Leider falsch.', result: '{ok} von {n} richtig', great: 'Sehr gut!', again: 'Übe weiter – lies den Text noch einmal.',
      readAgain: 'Text noch einmal lesen', toList: 'Zur Liste', nextText: 'Nächster Text',
      noGloss: 'Keine Übersetzung hinterlegt.', fromVocab: 'aus deinen Vokabeln', add: '+ Zu meinen Wörtern', added: '✓ Hinzugefügt', listenWord: 'Anhören',
      close: 'Schließen',
    },
    en: {
      loading: 'Loading texts …', error: 'Could not load the texts.', retry: 'Try again', empty: 'There are no texts for this course yet.',
      progress: '{done} of {total} texts read', words: '{n} words',
      hint: 'Tap any word to look it up.', listen: 'Read aloud', stop: 'Stop',
      questions: 'Answer the questions', question: 'Question {i} of {n}', next: 'Next', finish: 'See result',
      right: 'Correct!', wrong: 'Not quite.', result: '{ok} of {n} correct', great: 'Well done!', again: 'Keep practising – read the text once more.',
      readAgain: 'Read the text again', toList: 'Back to list', nextText: 'Next text',
      noGloss: 'No translation available.', fromVocab: 'from your vocabulary', add: '+ Add to my words', added: '✓ Added', listenWord: 'Listen',
      close: 'Close',
    },
  };
  const t = U.mk(TXT);

  let data = null, failed = false;
  let screen = 'list';           // list | read | quiz | result
  let text = null, qi = 0, okN = 0, answered = false, order = [];
  let pop = null;                // { el, span, entry }
  let reading = 0;               // Token des laufenden Vorlesens (0 = aus)
  const el = () => document.getElementById('learn-reading');
  const progress = () => A.allStats().reading || {};

  const tokenRe = /[\p{L}\p{M}]+(?:['’][\p{L}\p{M}]+)*(?:-[\p{L}\p{M}]+)*/gu;
  const norm = (w) => String(w).toLowerCase().replace(/’/g, "'");
  const strip = (s) => A.strip(s);

  function load() {
    return U.loadJson('reading', 'texts').then((d) => { data = d; failed = false; return d; }).catch(() => { failed = true; });
  }

  function render() {
    closePop();
    if (!data) {
      el().innerHTML = `<div class="les-msg">${esc(t(failed ? 'error' : 'loading'))}${failed ? `<br><button class="btn small" id="rdRetry">${esc(t('retry'))}</button>` : ''}</div>`;
      U.head(null, false);
      const rb = el().querySelector('#rdRetry');
      if (rb) rb.addEventListener('click', () => { failed = false; render(); });
      if (!failed) load().then(() => { if (A.currentTab() === 'lessons' && el() && !el().classList.contains('hidden')) render(); });
      return;
    }
    if (screen !== 'list' && !text) screen = 'list';
    if (screen === 'list') renderList();
    else if (screen === 'read') renderRead();
    else if (screen === 'quiz') renderQuiz();
    else renderResult();
    window.scrollTo(0, 0);
  }

  function renderList() {
    U.head(null, false);
    if (!data.length) { el().innerHTML = `<div class="les-msg">${esc(t('empty'))}</div>`; return; }
    const p = progress();
    const done = data.filter((x) => p[x.id] && p[x.id].done).length;
    let h = `<div class="card les-overall"><div class="les-ov-text">${esc(t('progress', { done, total: data.length }))}</div>
      <div class="bar"><i style="width:${Math.round((done / data.length) * 100)}%"></i></div></div>`;
    const levels = [];
    data.forEach((x) => { const lv = x.level || ''; if (!levels.includes(lv)) levels.push(lv); });
    levels.sort();
    for (const lv of levels) {
      if (lv) h += `<div class="section-title">${esc(lv)}</div>`;
      h += '<ul class="les-list">';
      for (const x of data.filter((y) => (y.level || '') === lv)) {
        const d = p[x.id] && p[x.id].done;
        const n = String(x.text || '').split(/\s+/).filter(Boolean).length;
        h += `<li><button type="button" class="les-row" data-id="${esc(x.id)}">
          <span class="les-ic">${esc(x.icon || '📖')}</span>
          <span class="les-tt"><b>${esc(L(x.title))}</b><small>${esc(t('words', { n }))}</small></span>
          ${d ? '<span class="les-st done">✓</span>' : ''}</button></li>`;
      }
      h += '</ul>';
    }
    el().innerHTML = h;
    el().querySelectorAll('.les-row').forEach((b) => b.addEventListener('click', () => open(b.dataset.id)));
  }

  function open(id) {
    text = data.find((x) => x.id === id);
    if (!text) return;
    screen = 'read';
    render();
  }

  // ——— Lesen ———
  function wordsHtml(par) {
    let out = '', last = 0, m;
    tokenRe.lastIndex = 0;
    while ((m = tokenRe.exec(par))) {
      out += esc(par.slice(last, m.index)) + `<span class="rd-w" data-w="${esc(m[0])}">${esc(m[0])}</span>`;
      last = m.index + m[0].length;
    }
    return out + esc(par.slice(last));
  }

  function renderRead() {
    U.head((text.icon ? text.icon + ' ' : '') + L(text.title), true);
    const pars = String(text.text || '').split(/\n{2,}/).map((s) => s.trim()).filter(Boolean);
    el().innerHTML = `<div class="card rd-card">
      <div class="rd-tools"><button type="button" class="btn small rd-listen" id="rdListen">🔊 ${esc(t('listen'))}</button><span class="rd-hint">${esc(t('hint'))}</span></div>
      <div class="rd-text" id="rdText">${pars.map((s) => `<p>${wordsHtml(s)}</p>`).join('')}</div></div>
      <button class="btn primary block" id="rdQuestions">${esc(t('questions'))}</button>`;
    el().querySelector('#rdListen').addEventListener('click', toggleListen);
    el().querySelector('#rdQuestions').addEventListener('click', () => { stopListen(); startQuiz(); });
    el().querySelector('#rdText').addEventListener('click', (e) => {
      const s = e.target.closest('.rd-w');
      if (s) showPop(s); else closePop();
    });
  }

  // Ganzen Text satzweise vorlesen
  function stopListen() {
    reading = 0;
    try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch (e) { /* egal */ }
    const b = el() && el().querySelector('#rdListen');
    if (b) { b.classList.remove('on'); b.innerHTML = `🔊 ${esc(t('listen'))}`; }
  }
  function toggleListen() {
    if (reading) { stopListen(); return; }
    const sents = String(text.text || '').replace(/\n+/g, ' ').match(/[^.!?…]+[.!?…]*/g) || [text.text];
    const tok = (reading = Date.now());
    const b = el().querySelector('#rdListen');
    b.classList.add('on'); b.innerHTML = `⏹ ${esc(t('stop'))}`;
    let i = 0;
    const next = () => {
      if (reading !== tok) return;
      while (i < sents.length && !sents[i].trim()) i++;
      if (i >= sents.length) { stopListen(); return; }
      const ok = U.speak(sents[i++].trim(), { onend: () => { if (reading === tok) next(); }, onfail: () => { if (reading === tok) stopListen(); } });
      if (!ok) stopListen();
    };
    next();
  }

  // ——— Wörterbuch-Popover ———
  function glossFor(word) {
    const w = norm(word);
    const cands = [w];
    if (w.includes("'")) cands.push(w.split("'").pop());
    if (w.includes('-')) cands.push(...w.split('-'));
    const g = text.gloss || {};
    const keys = Object.keys(g);
    for (const c of cands) {
      if (g[c]) return { tr: L(g[c]), src: 'gloss' };
    }
    for (const c of cands) {
      const k = keys.find((x) => strip(norm(x)) === strip(c));
      if (k) return { tr: L(g[k]), src: 'gloss' };
    }
    if (window.Vocab && window.Vocab.lookup) {
      for (const c of cands) {
        const v = window.Vocab.lookup(c);
        if (v) return { tr: v.tr, src: 'vocab' };
      }
    }
    return null;
  }

  function sentenceOf(span) {
    const par = span.closest('p').textContent;
    const sents = par.match(/[^.!?…]+[.!?…]*/g) || [par];
    const w = span.dataset.w;
    const s = sents.find((x) => new RegExp('(^|[^\\p{L}])' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[^\\p{L}])', 'u').test(x));
    return (s || '').trim();
  }

  function showPop(span) {
    closePop();
    const word = span.dataset.w;
    const g = glossFor(word);
    const isAdded = () => !!(window.Vocab && window.Vocab.hasWord && window.Vocab.hasWord(word));
    span.classList.add('sel');
    const d = document.createElement('div');
    d.className = 'rd-pop';
    d.setAttribute('role', 'dialog');
    d.innerHTML = `<div class="rd-pop-head"><b>${esc(word)}</b><button type="button" class="rd-pop-x" aria-label="${esc(t('close'))}">✕</button></div>
      <div class="rd-pop-tr">${g ? esc(g.tr) : `<span class="rd-pop-none">${esc(t('noGloss'))}</span>`}</div>
      ${g && g.src === 'vocab' ? `<div class="rd-pop-src">${esc(t('fromVocab'))}</div>` : ''}
      <div class="rd-pop-btns"><button type="button" class="btn small" data-a="say">🔊 ${esc(t('listenWord'))}</button>
      ${g ? `<button type="button" class="btn small ${isAdded() ? 'added' : 'primary'}" data-a="add" ${isAdded() ? 'disabled' : ''}>${esc(isAdded() ? t('added') : t('add'))}</button>` : ''}</div>`;
    document.body.appendChild(d);
    pop = { el: d, span };
    place(d, span);
    d.querySelector('.rd-pop-x').addEventListener('click', closePop);
    d.querySelector('[data-a="say"]').addEventListener('click', () => { stopListen(); U.speak(word); });
    const add = d.querySelector('[data-a="add"]');
    if (add) add.addEventListener('click', () => {
      if (!window.Vocab || !window.Vocab.addCustom) return;
      const ex = sentenceOf(span);
      // Bei Verbformen „orders (pedir)“ wird die Form selbst gespeichert, die Erklärung steht dabei
      window.Vocab.addCustom({ es: norm(word), de: g.tr, en: g.tr, ex });
      add.disabled = true; add.classList.remove('primary'); add.classList.add('added');
      add.textContent = t('added');
    });
  }

  function place(d, span) {
    const r = span.getBoundingClientRect();
    const vw = document.documentElement.clientWidth, vh = window.innerHeight;
    const w = Math.min(300, vw - 16);
    d.style.width = w + 'px';
    const h = d.offsetHeight;
    const bottomLimit = vh - 70; // über der Tab-Leiste
    let top = r.bottom + 8;
    if (top + h > bottomLimit) top = Math.max(8, r.top - h - 8);
    let left = r.left + r.width / 2 - w / 2;
    left = Math.max(8, Math.min(left, vw - w - 8));
    d.style.top = top + 'px';
    d.style.left = left + 'px';
  }

  function closePop() {
    if (!pop) return;
    pop.span.classList.remove('sel');
    pop.el.remove();
    pop = null;
  }
  document.addEventListener('pointerdown', (e) => {
    if (pop && !pop.el.contains(e.target) && !e.target.closest('.rd-w')) closePop();
  }, true);
  window.addEventListener('scroll', () => { if (pop) place(pop.el, pop.span); }, { passive: true });

  // ——— Fragen ———
  function startQuiz() {
    qi = 0; okN = 0; answered = false;
    screen = 'quiz';
    render();
  }

  function renderQuiz() {
    const qs = text.questions || [];
    if (!qs.length) { finish(); return; }
    U.head((text.icon ? text.icon + ' ' : '') + L(text.title), true);
    const q = qs[qi];
    order = q.options.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    answered = false;
    const dots = qs.map((_, i) => `<i class="${i === qi ? 'cur' : i < qi ? 'ok' : ''}"></i>`).join('');
    el().innerHTML = `<div class="les-dots">${dots}</div>
      <div class="card les-ex">
        <div class="rd-qn">${esc(t('question', { i: qi + 1, n: qs.length }))}</div>
        <div class="ex-sentence">${esc(L(q.q))}</div>
        <div class="les-opts">${order.map((oi) => `<button type="button" class="les-opt" data-i="${oi}">${esc(L(q.options[oi]))}</button>`).join('')}</div>
        <div class="feedback" id="rdFb" aria-live="polite"></div>
        <div class="quiz-actions"><button class="btn primary hidden" id="rdNext">${esc(t(qi + 1 < qs.length ? 'next' : 'finish'))}</button></div>
      </div>
      <button class="btn ghost block" id="rdReread">${esc(t('readAgain'))}</button>`;
    el().querySelectorAll('.les-opt').forEach((b) => b.addEventListener('click', () => {
      if (answered) return;
      answered = true;
      const i = +b.dataset.i, ok = i === q.answer;
      el().querySelectorAll('.les-opt').forEach((o) => { o.disabled = true; });
      el().querySelector(`.les-opt[data-i="${q.answer}"]`).classList.add('ok');
      if (!ok) b.classList.add('bad'); else okN++;
      el().querySelector('#rdFb').innerHTML = `<span class="${ok ? 'ok' : 'bad'}">${esc(t(ok ? 'right' : 'wrong'))}</span>`;
      el().querySelector('#rdNext').classList.remove('hidden');
      A.addActivity(1);
      A.save();
    }));
    el().querySelector('#rdNext').addEventListener('click', () => {
      if (qi + 1 < qs.length) { qi++; render(); } else finish();
    });
    el().querySelector('#rdReread').addEventListener('click', () => { screen = 'read'; render(); });
  }

  function finish() {
    const n = (text.questions || []).length || 1;
    const pct = Math.round((okN / n) * 100);
    const prev = (A.state.stats.reading || {})[text.id] || {};
    U.saveProgress('reading', text.id, { done: true, score: Math.max(prev.score || 0, pct) });
    screen = 'result';
    render();
    lastPct = pct;
  }
  let lastPct = 0;

  function renderResult() {
    U.head((text.icon ? text.icon + ' ' : '') + L(text.title), true);
    const n = (text.questions || []).length;
    const pct = n ? Math.round((okN / n) * 100) : 100;
    const nextT = data[data.indexOf(text) + 1];
    el().innerHTML = `<div class="card les-end">
      <div class="les-end-ic">${pct >= 67 ? '🎉' : '💪'}</div>
      <div class="les-end-pct ${pct >= 67 ? 'ok' : 'bad'}">${pct}%</div>
      <div class="les-end-sc">${esc(t('result', { ok: okN, n }))}</div>
      <div class="les-end-msg">${esc(pct >= 67 ? t('great') : t('again'))}</div></div>
      ${nextT ? `<button class="btn primary block" id="rdNextT">${esc(t('nextText'))}</button>` : ''}
      <button class="btn block" id="rdAgain">${esc(t('readAgain'))}</button>
      <button class="btn ghost block" id="rdList">${esc(t('toList'))}</button>`;
    el().querySelector('#rdAgain').addEventListener('click', () => { screen = 'read'; render(); });
    el().querySelector('#rdList').addEventListener('click', toList);
    if (nextT) el().querySelector('#rdNextT').addEventListener('click', () => open(nextT.id));
  }

  function toList() { stopListen(); screen = 'list'; text = null; render(); }
  function back() {
    if (screen === 'list') return false;
    if (screen === 'quiz' || screen === 'result') { screen = 'read'; render(); return true; }
    toList();
    return true;
  }
  function stop() { stopListen(); closePop(); }

  window.Reading = { render, back, stop };
  window.Learn.register('reading', window.Reading);
})();
