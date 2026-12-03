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

  const TXT = I18N.dict({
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
    es: {
      loading: 'Cargando textos …', error: 'No se pudieron cargar los textos.', retry: 'Reintentar', empty: 'Todavía no hay textos para este curso.',
      progress: '{done} de {total} textos leídos', words: '{n} palabras',
      hint: 'Toca cualquier palabra para consultarla.', listen: 'Leer en voz alta', stop: 'Parar',
      questions: 'Responde a las preguntas', question: 'Pregunta {i} de {n}', next: 'Siguiente', finish: 'Ver resultado',
      right: '¡Correcto!', wrong: 'Casi.', result: '{ok} de {n} correctas', great: '¡Bien hecho!', again: 'Sigue practicando – lee el texto una vez más.',
      readAgain: 'Leer el texto otra vez', toList: 'Volver a la lista', nextText: 'Siguiente texto',
      noGloss: 'No hay traducción disponible.', fromVocab: 'de tu vocabulario', add: '+ Añadir a mis palabras', added: '✓ Añadida', listenWord: 'Escuchar',
      close: 'Cerrar',
    },
  });
  const t = U.mk(TXT);

  let data = null, failed = false;
  let screen = 'list';           // list | read | quiz | result
  let text = null, qi = 0, okN = 0, answered = false, order = [];
  let reading = 0;               // Token des laufenden Vorlesens (0 = aus)
  const el = () => document.getElementById('learn-reading');
  const progress = () => A.allStats().reading || {};


  function load() {
    return U.loadJson('reading', 'texts').then((d) => { data = d; failed = false; return d; }).catch(() => { failed = true; });
  }

  function render() {
    window.Lookup.close();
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
  function renderRead() {
    U.head((text.icon ? text.icon + ' ' : '') + L(text.title), true);
    const pars = String(text.text || '').split(/\n{2,}/).map((s) => s.trim()).filter(Boolean);
    el().innerHTML = `<div class="card rd-card">
      <div class="rd-tools"><button type="button" class="btn small rd-listen" id="rdListen">🔊 ${esc(t('listen'))}</button><span class="rd-hint">${esc(t('hint'))}</span></div>
      <div class="rd-text" id="rdText">${pars.map((s) => `<p>${esc(s)}</p>`).join('')}</div></div>
      <button class="btn primary block" id="rdQuestions">${esc(t('questions'))}</button>`;
    el().querySelector('#rdListen').addEventListener('click', toggleListen);
    el().querySelector('#rdQuestions').addEventListener('click', () => { stopListen(); startQuiz(); });
    window.Lookup.attach(el().querySelector('#rdText'), { gloss: text.gloss, onSpeak: stopListen });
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
  function stop() { stopListen(); window.Lookup.close(); }

  window.Reading = { render, back, stop };
  window.Learn.register('reading', window.Reading);
})();
