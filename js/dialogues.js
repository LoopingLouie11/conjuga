/*
 * Lernen › Dialoge: Gespräche als Chat. Die Zeilen von A werden vorgelesen, bei B wählt man die passende Antwort.
 * Daten: js/dialogues/<kurs>.json (Format: docs/reading-dialogues.md), wird erst beim Öffnen geladen.
 * Fortschritt: state.stats.dialogues[id] = { done, best (% beim ersten Versuch richtig), t } (über Geräte abgeglichen).
 */
(function () {
  'use strict';
  const A = window.App;
  const { esc } = A;
  const U = window.Learn.util;
  const { L } = U;

  const TXT = I18N.dict({
    en: {
      loading: 'Loading dialogues …', error: 'Could not load the dialogues.', retry: 'Try again', empty: 'There are no dialogues for this course yet.',
      progress: '{done} of {total} dialogues completed', lines: '{n} lines',
      start: 'Start dialogue', you: 'You', pick: 'What do you say?', tapTr: 'Tap a bubble to see the translation.',
      wrong: 'Not quite.', why: 'Why?', tryAgain: 'Try again.', right: 'Correct!',
      result: '{ok} of {n} right first time', great: 'Well done!', again: 'Worth another go.',
      replay: 'Play again', toList: 'Back to list', nextD: 'Next dialogue', best: 'Best result: {pct}%',
    },
    es: {
      loading: 'Cargando diálogos …', error: 'No se pudieron cargar los diálogos.', retry: 'Reintentar', empty: 'Todavía no hay diálogos para este curso.',
      progress: '{done} de {total} diálogos completados', lines: '{n} líneas',
      start: 'Empezar diálogo', you: 'Tú', pick: '¿Qué dices?', tapTr: 'Toca un globo para ver la traducción.',
      wrong: 'Casi.', why: '¿Por qué?', tryAgain: 'Inténtalo de nuevo.', right: '¡Correcto!',
      result: '{ok} de {n} acertadas a la primera', great: '¡Bien hecho!', again: 'Vale la pena intentarlo otra vez.',
      replay: 'Repetir', toList: 'Volver a la lista', nextD: 'Siguiente diálogo', best: 'Mejor resultado: {pct} %',
    },
  });
  const t = U.mk(TXT);

  let data = null, failed = false;
  let screen = 'list';              // list | play | end
  let dlg = null, idx = 0, firstOk = 0, steps = 0, missed = false, run = 0;
  const el = () => document.getElementById('learn-dialogues');
  const progress = () => A.allStats().dialogues || {};

  function load() {
    return U.loadJson('dialogues', 'dialogues').then((d) => { data = d; failed = false; return d; }).catch(() => { failed = true; });
  }
  // andere Module (Sprechen) brauchen die Zeilen
  const getData = () => (data ? Promise.resolve(data) : load().then(() => data || []));

  function render() {
    if (!data) {
      el().innerHTML = `<div class="les-msg">${esc(t(failed ? 'error' : 'loading'))}${failed ? `<br><button class="btn small" id="dgRetry">${esc(t('retry'))}</button>` : ''}</div>`;
      U.head(null, false);
      const rb = el().querySelector('#dgRetry');
      if (rb) rb.addEventListener('click', () => { failed = false; render(); });
      if (!failed) load().then(() => { if (A.currentTab() === 'lessons' && !el().classList.contains('hidden')) render(); });
      return;
    }
    if (screen !== 'list' && !dlg) screen = 'list';
    if (screen === 'list') renderList();
    else if (screen === 'play') renderPlay();
    else renderEnd();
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
        h += `<li><button type="button" class="les-row" data-id="${esc(x.id)}">
          <span class="les-ic">${esc(x.icon || '💬')}</span>
          <span class="les-tt"><b>${esc(L(x.title))}</b><small>${esc(t('lines', { n: (x.lines || []).length }))}</small></span>
          ${d ? '<span class="les-st done">✓</span>' : ''}</button></li>`;
      }
      h += '</ul>';
    }
    el().innerHTML = h;
    el().querySelectorAll('.les-row').forEach((b) => b.addEventListener('click', () => open(b.dataset.id)));
  }

  function open(id) {
    dlg = data.find((x) => x.id === id);
    if (!dlg) return;
    start();
  }

  function start() {
    run++;
    idx = 0; firstOk = 0; steps = 0; missed = false;
    screen = 'play';
    render();
  }

  // ——— Spielen ———
  const chatEl = () => el().querySelector('#dgChat');
  const roleName = (r) => L((dlg.roles || {})[r]) || (r === 'B' ? t('you') : '');

  function bubble(line, text, tr, who) {
    const d = document.createElement('div');
    d.className = 'dg-row ' + (who === 'B' ? 'me' : 'them');
    d.innerHTML = `<div class="dg-b" tabindex="0" role="button"><div class="dg-who">${esc(roleName(who))}</div>
      <div class="dg-t">${esc(text)}</div><div class="dg-tr hidden">${esc(tr)}</div></div>`;
    const b = d.querySelector('.dg-b');
    const tog = () => d.querySelector('.dg-tr').classList.toggle('hidden');
    b.addEventListener('click', tog);
    b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tog(); } });
    if (window.Lookup) window.Lookup.attach(d.querySelector('.dg-t'), {});
    chatEl().appendChild(d);
    scrollDown();
    return d;
  }
  function scrollDown() { window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' }); }

  function renderPlay() {
    U.head((dlg.icon ? dlg.icon + ' ' : '') + L(dlg.title), true);
    el().innerHTML = `<div class="dg-hint">${esc(t('tapTr'))}</div><div class="dg-chat" id="dgChat"></div><div class="dg-choices" id="dgChoices"></div>`;
    advance();
  }

  // Zeile vorlesen, danach eine Sprechpause wie im echten Gespräch, dann weiter.
  // Die nächste Zeile startet erst, wenn die vorige fertig gesprochen ist (sonst würde sie sie abschneiden).
  const PAUSE = 1100;
  function speakThen(text, me) {
    let moved = false;
    const go = () => { if (moved || me !== run || screen !== 'play') return; moved = true; advance(); };
    const spoken = U.speak(text, { onend: () => setTimeout(go, PAUSE), onfail: () => setTimeout(go, 400) });
    // Fallback ohne Ton oder wenn onend ausbleibt (großzügig, damit nichts abgeschnitten wird)
    setTimeout(go, spoken ? Math.max(3500, text.length * 140) + PAUSE : 1500);
  }

  // Nächste Zeile abspielen
  function advance() {
    const me = run;
    if (idx >= dlg.lines.length) { finish(); return; }
    const line = dlg.lines[idx];
    if (line.who !== 'B' || !line.choices) {
      idx++;
      bubble(line, line.text, L(line.tr), line.who || 'A');
      speakThen(line.text, me);
      return;
    }
    showChoices(line, me);
  }

  function showChoices(line, me) {
    const box = el().querySelector('#dgChoices');
    const opts = line.choices.map((c, i) => ({ c, i }));
    for (let i = opts.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [opts[i], opts[j]] = [opts[j], opts[i]]; }
    missed = false;
    box.innerHTML = `<div class="dg-pick">${esc(t('pick'))}</div>` +
      opts.map(({ c, i }) => `<button type="button" class="dg-opt" data-i="${i}">${esc(c.text)}</button>`).join('') +
      `<div class="dg-why hidden" id="dgWhy" aria-live="polite"></div>`;
    scrollDown();
    box.querySelectorAll('.dg-opt').forEach((b) => b.addEventListener('click', () => {
      if (me !== run || b.disabled) return;
      const c = line.choices[+b.dataset.i];
      A.addActivity(1); A.save();
      if (c.ok) {
        steps++;
        if (!missed) firstOk++;
        box.innerHTML = '';
        idx++;
        bubble(line, c.text, L(c.tr), 'B');
        speakThen(c.text, me);
      } else {
        missed = true;
        b.disabled = true;
        b.classList.add('bad', 'shake');
        setTimeout(() => b.classList.remove('shake'), 500);
        const why = box.querySelector('#dgWhy');
        why.classList.remove('hidden');
        why.innerHTML = `<b>${esc(t('wrong'))}</b> ${esc(L(c.why) || '')}<div class="dg-why-tr">“${esc(L(c.tr))}” · ${esc(t('tryAgain'))}</div>`;
        scrollDown();
      }
    }));
  }

  function finish() {
    const pct = steps ? Math.round((firstOk / steps) * 100) : 100;
    const prev = (A.state.stats.dialogues || {})[dlg.id] || {};
    U.saveProgress('dialogues', dlg.id, { done: true, best: Math.max(prev.best || 0, pct) });
    screen = 'end';
    endInfo = { pct, best: Math.max(prev.best || 0, pct) };
    render();
  }
  let endInfo = { pct: 0, best: 0 };

  function renderEnd() {
    U.head((dlg.icon ? dlg.icon + ' ' : '') + L(dlg.title), true);
    const { pct, best } = endInfo;
    const nextD = data[data.indexOf(dlg) + 1];
    el().innerHTML = `<div class="card les-end">
      <div class="les-end-ic">${pct >= 67 ? '🎉' : '💪'}</div>
      <div class="les-end-pct ${pct >= 67 ? 'ok' : 'bad'}">${pct}%</div>
      <div class="les-end-sc">${esc(t('result', { ok: firstOk, n: steps }))}</div>
      <div class="les-end-msg">${esc(pct >= 67 ? t('great') : t('again'))}</div>
      <div class="les-end-best">${esc(t('best', { pct: best }))}</div></div>
      ${nextD ? `<button class="btn primary block" id="dgNext">${esc(t('nextD'))}</button>` : ''}
      <button class="btn block" id="dgAgain">${esc(t('replay'))}</button>
      <button class="btn ghost block" id="dgList">${esc(t('toList'))}</button>`;
    el().querySelector('#dgAgain').addEventListener('click', start);
    el().querySelector('#dgList').addEventListener('click', toList);
    if (nextD) el().querySelector('#dgNext').addEventListener('click', () => open(nextD.id));
  }

  function toList() { run++; screen = 'list'; dlg = null; render(); }
  function back() {
    if (screen === 'list') return false;
    toList();
    return true;
  }
  function stop() { run++; if (screen === 'play') { screen = 'list'; dlg = null; } }

  window.Dialogues = { render, back, stop, getData };
  window.Learn.register('dialogues', window.Dialogues);
})();
