/*
 * Tab „Lektionen“: Grammatik-Lektionen mit Übungen (Format: docs/lessons.md).
 * Daten: js/lessons/<kurs>.json, wird erst beim ersten Öffnen geladen.
 * Fortschritt: state.stats.lessons[id] = { best, done, t, rv, ri } (rv = nächste Auffrischung, ri = Abstand in Tagen) (über Geräte abgeglichen, siehe App.allStats).
 * Falsch beantwortete Übungen: state.stats.lessonEx['<lektion>#<nr>'] = { h, iv, due, t, w } – werden einzeln wiederholt
 * (h = Prüfsumme der Übung: ändert sich der Inhalt, gilt der Eintrag nicht mehr).
 * Schnittstelle zu app.js: Lessons.render(), Lessons.back().
 */
(function () {
  'use strict';
  const A = window.App;
  const { esc } = A;
  const I = window.I18N;
  const t = (k, v) => I.t(k, v);
  const el = () => document.getElementById('learnLessons') || document.getElementById('view-lessons');
  const PASS = A.LESSON_PASS || 80; // Spanisch 100 %, sonst 80 % (js/core/state.js)
  const isDone = (x) => (A.lessonDone ? A.lessonDone(x) : !!(x && x.done));

  let data = null;       // Array der Lektionen
  let loading = null;    // Promise
  let failed = false;
  let screen = 'list';   // list | intro | ex | end
  let lesson = null, idx = 0, results = [], answered = false;
  let exs = [];          // Übungen der laufenden Runde (Lektion, Auffrischung oder Fehler-Wiederholung)
  let exMeta = [];       // je Übung: { lid, i } = Lektion und Nummer (für die Einzel-Wiederholung)
  let reviewing = false; // Runde „Fehler wiederholen“
  let refreshing = false, refreshInfo = null;
  const DAY = 864e5, STEPS = [7, 21, 60, 150, 365], MAX_DUE = 3, REFRESH_N = 5;

  // ——— Einzel-Wiederholung falsch beantworteter Übungen (wie bei Vokabeln/Formen) ———
  // falsch → in 10 Minuten wieder fällig; danach richtig → 1 Tag, dann jeweils ×2,5 (max. 180 Tage)
  const MIN = 60e3, EX_AGAIN = 10 * MIN, REVIEW_N = 10;
  function hashEx(e) {
    // neue Übungstypen hängen ihre Felder an; für choice/gap bleibt die Prüfsumme wie bisher
    const extra = [e.words, e.extra, e.start, e.wrong, e.fix].filter((x) => x != null);
    const s = JSON.stringify([e.q, e.options || null, e.answer].concat(extra.length ? [extra] : []));
    let h = 5381;
    for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
    return h.toString(36);
  }
  const exStore = () => A.allStats().lessonEx || {};
  // gültige Einträge (Lektion/Übung gibt es noch, Inhalt unverändert)
  function exItems() {
    const out = [];
    for (const [k, it] of Object.entries(exStore())) {
      const [lid, n] = k.split('#');
      const l = data && data.find((x) => x.id === lid), ex = l && (l.exercises || [])[+n];
      if (ex && it && it.h === hashEx(ex)) out.push({ k, lid, i: +n, ex, it });
    }
    return out;
  }
  const dueEx = () => { const now = Date.now(); return exItems().filter((x) => x.it.due <= now).sort((a, b) => a.it.due - b.it.due); };
  function trackEx(meta, ex, ok) {
    if (!meta) return;
    const st = A.state.stats;
    st.lessonEx = st.lessonEx || {};
    const k = meta.lid + '#' + meta.i, h = hashEx(ex), now = Date.now();
    const prev = exStore()[k], valid = prev && prev.h === h ? prev : null;
    if (!ok) { st.lessonEx[k] = { h, iv: 0, due: now + EX_AGAIN, t: now, w: ((valid && valid.w) || 0) + 1 }; return; }
    if (!valid) return;                                   // richtig und nie falsch gewesen: nichts zu planen
    if (valid.iv > 0 && valid.due > now + MIN) return;    // richtig, aber noch nicht fällig: Plan bleibt
    const iv = valid.iv === 0 ? 1 : Math.min(180, Math.round(valid.iv * 2.5));
    st.lessonEx[k] = { h, iv, due: A.startOfDay(now + iv * DAY) + 4 * 3600e3, t: now, w: valid.w || 0 };
  }

  const norm = (s) => String(s || '').toLowerCase().replace(/[’`´]/g, "'").replace(/\s+/g, ' ').trim();
  const L = window.I18N.tx;
  const progress = () => (A.allStats().lessons || {});

  function load() {
    if (data) return Promise.resolve(data);
    if (loading) return loading;
    const url = 'js/lessons/' + window.COURSE.id + '.json';
    failed = false;
    loading = fetch(url)
      .then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then((j) => {
        data = Array.isArray(j.lessons) ? j.lessons : [];
        // offline vorhalten
        if ('serviceWorker' in navigator) navigator.serviceWorker.ready.then((r) => r.active && r.active.postMessage({ cache: ['./' + url] })).catch(() => {});
        return data;
      })
      .catch(() => { failed = true; })
      .finally(() => { loading = null; });
    return loading;
  }

  function setHead() {
    if (screen === 'list') { A.setTitle(t('view.lessons')); A.setBack(false); }
    else { A.setTitle((lesson.icon ? lesson.icon + ' ' : '') + L(lesson.title)); A.setBack(true); }
  }

  function render() {
    if (!data) {
      el().innerHTML = `<div class="les-msg">${esc(t(failed ? 'les.error' : 'les.loading'))}${failed ? `<br><button class="btn small" id="lesRetryLoad">${esc(t('les.retryLoad'))}</button>` : ''}</div>`;
      const rb = el().querySelector('#lesRetryLoad');
      if (rb) rb.addEventListener('click', () => { failed = false; render(); });
      if (!failed) load().then(() => { if (A.currentTab() === 'lessons') render(); });
      return;
    }
    if (screen !== 'list' && !lesson) screen = 'list';
    if (screen === 'list') renderList();
    else if (screen === 'intro') renderIntro();
    else if (screen === 'ex') renderEx();
    else renderEnd();
    setHead();
    window.scrollTo(0, 0);
  }

  const isDue = (x) => !!(isDone(x) && x.rv && x.rv <= Date.now());

  function status(l, p) {
    const x = p[l.id];
    if (isDone(x)) return (isDue(x) ? `<span class="les-due">${esc(t('les.due'))}</span>` : '') + `<span class="les-st done">✓</span>`;
    if (x && x.best) return `<span class="les-st">${x.best}%</span>`;
    return `<span class="les-st new">${esc(t('les.new'))}</span>`;
  }

  function renderList() {
    if (!data.length) { el().innerHTML = `<div class="les-msg">${esc(t('les.empty'))}</div>`; return; }
    const p = progress();
    const done = data.filter((l) => isDone(p[l.id])).length;
    let h = `<div class="card les-overall"><div class="les-ov-text">${esc(t('les.progress', { done, total: data.length }))}</div>
      <div class="bar"><i style="width:${Math.round((done / data.length) * 100)}%"></i></div></div>`;
    const levels = [];
    data.forEach((l) => { const lv = l.level || ''; if (!levels.includes(lv)) levels.push(lv); });
    levels.sort();
    const exDue = dueEx().length;
    if (exDue) {
      h += `<div class="section-title">${esc(t('les.reviewSec'))}</div><ul class="les-list les-refresh">
        <li><button type="button" class="les-row" id="lesReview"><span class="les-ic">🔁</span>
        <span class="les-tt"><b>${esc(t('les.reviewRow'))}</b><small>${esc(t('les.exercises', { n: Math.min(REVIEW_N, exDue) }))}</small></span>
        <span class="les-due">${esc(t('les.reviewDue', { n: exDue }))}</span></button></li></ul>`;
    }
    const due = data.filter((l) => isDue(p[l.id])).sort((a, b) => p[a.id].rv - p[b.id].rv).slice(0, MAX_DUE);
    if (due.length) {
      h += `<div class="section-title">${esc(t('les.refresh'))}</div><ul class="les-list les-refresh">`;
      for (const l of due) {
        h += `<li><button type="button" class="les-row" data-refresh="${esc(l.id)}">
          <span class="les-ic">${esc(l.icon || '📘')}</span>
          <span class="les-tt"><b>${esc(L(l.title))}</b><small>${esc(t('les.exercises', { n: Math.min(REFRESH_N, (l.exercises || []).length) }))}</small></span>
          <span class="les-due">${esc(t('les.due'))}</span></button></li>`;
      }
      h += '</ul>';
    }
    for (const lv of levels) {
      const items = data.filter((l) => (l.level || '') === lv);
      if (lv) h += `<div class="section-title">${esc(lv)}</div>`;
      h += '<ul class="les-list">';
      for (const l of items) {
        h += `<li><button type="button" class="les-row" data-id="${esc(l.id)}">
          <span class="les-ic">${esc(l.icon || '📘')}</span>
          <span class="les-tt"><b>${esc(L(l.title))}</b><small>${esc(t('les.exercises', { n: (l.exercises || []).length }))}</small></span>
          ${status(l, p)}</button></li>`;
      }
      h += '</ul>';
    }
    el().innerHTML = h;
    el().querySelectorAll('.les-row[data-id]').forEach((b) => b.addEventListener('click', () => open(b.dataset.id)));
    el().querySelectorAll('.les-row[data-refresh]').forEach((b) => b.addEventListener('click', () => startRefresh(b.dataset.refresh)));
    const rv = el().querySelector('#lesReview');
    if (rv) rv.addEventListener('click', startReview);
  }

  // Runde aus fälligen, früher falsch beantworteten Übungen (gemischt aus allen Lektionen)
  function startReview() {
    const due = dueEx().slice(0, REVIEW_N);
    if (!due.length) return;
    exs = due.map((d) => d.ex);
    exMeta = due.map((d) => ({ lid: d.lid, i: d.i }));
    lesson = { id: '__review', icon: '🔁', title: { en: t('les.reviewSec'), es: t('les.reviewSec') } };
    reviewing = true; refreshing = false;
    idx = 0; results = []; answered = false; screen = 'ex';
    render();
  }

  function startRefresh(id) {
    lesson = data.find((l) => l.id === id);
    if (!lesson) return;
    const all = (lesson.exercises || []).map((e, i) => i);
    for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
    const pickI = all.slice(0, REFRESH_N);
    exs = pickI.map((i) => lesson.exercises[i]);
    exMeta = pickI.map((i) => ({ lid: lesson.id, i }));
    refreshing = true; refreshInfo = null; reviewing = false;
    idx = 0; results = []; answered = false; screen = 'ex';
    render();
  }

  function open(id) {
    lesson = data.find((l) => l.id === id);
    if (!lesson) return;
    refreshing = false; reviewing = false;
    screen = 'intro';
    render();
  }

  function renderIntro() {
    el().innerHTML = `<div class="card les-intro"><div class="les-intro-ic">${esc(lesson.icon || '')}</div>
      <div class="les-body">${L(lesson.intro)}</div></div>
      <button class="btn primary block" id="lesStart">${esc(t('les.start'))}</button>`;
    el().querySelector('#lesStart').addEventListener('click', start);
  }

  function start() {
    exs = lesson.exercises; refreshing = false; reviewing = false;
    exMeta = exs.map((e, i) => ({ lid: lesson.id, i }));
    idx = 0; results = []; answered = false; screen = 'ex';
    render();
  }

  function dotsHtml() {
    const n = exs.length;
    let h = '<div class="les-dots" aria-label="' + esc(t('les.step', { i: idx + 1, n })) + '">';
    for (let i = 0; i < n; i++) {
      const c = i < results.length ? (results[i] ? 'ok' : 'bad') : i === idx ? 'cur' : '';
      h += `<i class="${c}"></i>`;
    }
    return h + '</div>';
  }

  function judgeGap(input, answers) {
    const a = norm(input);
    if (!a) return null;
    const list = answers.map(norm);
    if (list.includes(a)) return 'ok';
    const sa = A.stripAccents(a);
    if (list.some((x) => A.stripAccents(x) === sa)) return 'accent';
    return 'bad';
  }

  // Satzzeichen am Ende ignorieren (bei transform/order sind ganze Sätze die Antwort)
  const normS = (x) => norm(x).replace(/\s+([,.;:!?…])/g, '$1').replace(/[.!?…]+$/, '').trim();
  const shuffleArr = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // error: Wörter des Satzes (mit Satzzeichen) und Lage des Fehlers (kann aus mehreren Wörtern bestehen)
  const bareTok = (w) => norm(w).replace(/^[¿¡«"(]+|[,.;:!?…»")]+$/g, '');
  function errorSpan(ex) {
    const toks = String(ex.q || '').split(/\s+/), wr = String(ex.wrong || '').split(/\s+/).map(bareTok);
    for (let i = 0; i + wr.length <= toks.length; i++) if (wr.every((w, k) => bareTok(toks[i + k]) === w)) return { toks, from: i, to: i + wr.length - 1 };
    return { toks, from: -1, to: -1 };
  }
  // Lösungstext je Typ (für die Anzeige nach der Antwort)
  function solutionOf(ex) {
    const ans = Array.isArray(ex.answer) ? ex.answer : [ex.answer];
    if (ex.type === 'choice') return ex.options[ex.answer];
    if (ex.type === 'transform') return (ex.start ? ex.start + ' ' : '') + ans[0];
    if (ex.type === 'error') return `${ex.wrong} → ${(ex.fix || [''])[0] || '–'}`;
    return ans[0];
  }

  // Kärtchen fürs Ordnen: das erste Wort klein, damit die Großschreibung nicht verrät, was vorne steht
  // (Eigennamen bleiben groß: steht das Wort in einer anderen Lösung groß, aber nicht am Anfang)
  function orderTiles(ex) {
    const words = (ex.words || []).slice(), first = words[0] || '';
    const elsewhereCap = (ex.answer || []).some((a) => String(a).split(/\s+/).slice(1).includes(first));
    if (!elsewhereCap) words[0] = first.replace(/^([¿¡«"]*)(\p{Lu})(?=\p{Ll}|$|[,.;:!?…»"])/u, (m, pre, c) => pre + c.toLowerCase());
    return words.concat(ex.extra || []);
  }

  function renderEx() {
    const ex = exs[idx];
    const q = String(ex.q || '');
    const parts = q.split('___');
    const typed = ex.type === 'gap' || ex.type === 'transform';
    const accents = `<div class="accentbar ex-accents">${Conj.ACCENT_KEYS.map((k) => `<button type="button">${esc(k)}</button>`).join('')}</div>`;
    const inputHtml = `<input class="answer ex-input" id="lesInput" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="${esc(t('les.placeholder'))}">`;
    let sentence, body = '';
    if (ex.type === 'order') {
      // Aufgabe: die Bedeutung, Kärtchen in richtige Reihenfolge bringen (ggf. mit einem überzähligen Wort)
      sentence = `<div class="ex-task">${esc(t('les.orderHint'))}</div><div class="ex-mean">${esc(L(ex.prompt) || L(ex.tr))}</div>`;
      const tiles = orderTiles(ex);
      let order = shuffleArr(tiles.map((w, i) => i));
      for (let k = 0; k < 5 && order.every((v, n) => v === n); k++) order = shuffleArr(order);
      body = `<div class="ord-built" id="ordBuilt"></div><div class="ord-pool" id="ordPool">${order.map((i) => `<button type="button" class="ord-tile" data-i="${i}">${esc(tiles[i])}</button>`).join('')}</div>`;
    } else if (ex.type === 'error') {
      const { toks } = errorSpan(ex);
      sentence = `<div class="ex-task">${esc(t('les.errorHint'))}</div><div class="err-sent">${toks.map((w, i) => `<button type="button" class="err-tok" data-i="${i}">${esc(w)}</button>`).join(' ')}</div>`;
    } else if (ex.type === 'transform') {
      sentence = `<div class="ex-task">${esc(L(ex.task))}</div><div class="ex-src">${esc(q)}</div>`;
      body = `<div class="tf-row">${ex.start ? `<span class="tf-start">${esc(ex.start)}</span>` : ''}${inputHtml}</div>${accents}`;
    } else {
      sentence = parts.length > 1
        ? esc(parts[0]) + '<span class="ex-gap" id="lesGap" style="min-width:4ch">&nbsp;</span>' + esc(parts.slice(1).join('___'))
        : esc(q);
      if (ex.type === 'choice') body = `<div class="les-opts">${ex.options.map((o, i) => `<button type="button" class="les-opt" data-i="${i}">${esc(o)}</button>`).join('')}</div>`;
      else body = inputHtml + accents;
    }
    const from = reviewing && exMeta[idx] ? data.find((l) => l.id === exMeta[idx].lid) : null;
    const needsCheck = typed || ex.type === 'order';
    el().innerHTML = `${dotsHtml()}<div class="card les-ex">${from ? `<div class="les-from">${esc((from.icon ? from.icon + ' ' : '') + L(from.title))}</div>` : ''}
      <div class="ex-sentence" id="lesSent">${sentence}</div>
      ${body}
      <div class="feedback ex-feedback" id="lesFb" aria-live="polite"></div>
      <div class="les-after hidden" id="lesAfter"></div>
      <div class="quiz-actions">${needsCheck ? `<button class="btn primary" id="lesCheck">${esc(t('les.check'))}</button>` : ''}<button class="btn primary hidden" id="lesNext"></button></div></div>`;
    answered = false;
    const next = el().querySelector('#lesNext');
    next.addEventListener('click', advance);

    if (ex.type === 'choice') {
      el().querySelectorAll('.les-opt').forEach((b) => b.addEventListener('click', () => {
        if (answered) return;
        const i = +b.dataset.i;
        const ok = i === ex.answer;
        el().querySelectorAll('.les-opt').forEach((o) => { o.disabled = true; });
        el().querySelector(`.les-opt[data-i="${ex.answer}"]`).classList.add('ok');
        if (!ok) b.classList.add('bad');
        // why[i]: Erklärung, warum genau diese falsche Option nicht passt
        reveal(ex, ok ? 'ok' : 'bad', solutionOf(ex), ok ? '' : L((ex.why || [])[i]));
      }));
    } else if (ex.type === 'error') {
      const sp = errorSpan(ex);
      el().querySelectorAll('.err-tok').forEach((b) => b.addEventListener('click', () => {
        if (answered) return;
        const i = +b.dataset.i, ok = i >= sp.from && i <= sp.to;
        el().querySelectorAll('.err-tok').forEach((o) => {
          o.disabled = true;
          const k = +o.dataset.i;
          if (k >= sp.from && k <= sp.to) o.classList.add('wrongword');
        });
        if (!ok) b.classList.add('bad');
        // korrigierter Satz zum Vergleich
        const fixed = sp.toks.slice(0, sp.from).concat(((ex.fix || [''])[0] || '').split(/\s+/).filter(Boolean), sp.toks.slice(sp.to + 1));
        const last = sp.toks[sp.to] || '', punct = (last.match(/[,.;:!?…»")]+$/) || [''])[0];
        reveal(ex, ok ? 'ok' : 'bad', solutionOf(ex), ok ? '' : t('les.errorWas', { w: ex.wrong }), fixed.join(' ').replace(/\s*$/, '') + (fixed.length && !/[,.;:!?…»")]$/.test(fixed[fixed.length - 1]) ? punct : ''));
      }));
    } else if (ex.type === 'order') {
      const built = [], pool = el().querySelector('#ordPool'), box = el().querySelector('#ordBuilt');
      const tiles = orderTiles(ex);
      const draw = () => {
        // erstes Wort im gebauten Satz groß (nach ¿ ¡)
        const cap = (w) => w.replace(/^([¿¡«"]*)(\p{Ll})/u, (m, pre, c) => pre + c.toUpperCase());
        box.innerHTML = built.map((i, n) => `<button type="button" class="ord-tile on" data-n="${n}">${esc(n === 0 ? cap(tiles[i]) : tiles[i])}</button>`).join('') || `<span class="ord-ph">${esc(t('les.orderPh'))}</span>`;
        pool.querySelectorAll('.ord-tile').forEach((b) => b.classList.toggle('used', built.includes(+b.dataset.i)));
      };
      pool.addEventListener('click', (e) => {
        const b = e.target.closest('.ord-tile');
        if (!b || answered || built.includes(+b.dataset.i)) return;
        built.push(+b.dataset.i); draw();
      });
      box.addEventListener('click', (e) => {
        const b = e.target.closest('.ord-tile');
        if (!b || answered) return;
        built.splice(+b.dataset.n, 1); draw();
      });
      draw();
      el().querySelector('#lesCheck').addEventListener('click', () => {
        if (answered) { advance(); return; }
        if (!built.length) return;
        const got = normS(built.map((i) => tiles[i]).join(' '));
        const ok = (ex.answer || []).some((a) => normS(a) === got);
        box.classList.add(ok ? 'ok' : 'bad');
        pool.querySelectorAll('.ord-tile').forEach((b) => { b.disabled = true; });
        reveal(ex, ok ? 'ok' : 'bad', solutionOf(ex), '');
      });
    } else {
      const inp = el().querySelector('#lesInput');
      el().querySelector('.ex-accents').addEventListener('pointerdown', (e) => {
        const b = e.target.closest('button');
        if (!b) return;
        e.preventDefault();
        if (inp.readOnly) return;
        const s = inp.selectionStart ?? inp.value.length, en = inp.selectionEnd ?? inp.value.length;
        inp.value = inp.value.slice(0, s) + b.textContent + inp.value.slice(en);
        inp.focus();
        inp.setSelectionRange(s + 1, s + 1);
      });
      const check = () => {
        if (answered) { advance(); return; }
        const answers = Array.isArray(ex.answer) ? ex.answer : [ex.answer];
        let val = inp.value;
        let res;
        if (ex.type === 'transform') {
          // vorgegebenen Satzanfang darf man mittippen; Satzzeichen am Ende egal
          // Kommas spielen beim Umformen keine Rolle („Si tuviera tiempo(,) te ayudaría“)
          const nc = (x) => normS(x).replace(/,/g, ' ').replace(/\s+/g, ' ').trim();
          const st = nc(ex.start || '');
          let v = nc(val);
          if (st && (v.startsWith(st + ' ') || A.stripAccents(v).startsWith(A.stripAccents(st) + ' '))) v = v.slice(st.length + 1);
          val = v;
          res = judgeGap(v, answers.map(nc));
        } else res = judgeGap(val, answers);
        if (!res) return;
        inp.readOnly = true;
        inp.classList.add(res === 'bad' ? 'bad' : 'ok');
        // mistakes: [{ a: [typische falsche Antworten], why: {…} }] → gezielte Erklärung
        let why = '';
        if (res === 'bad' && Array.isArray(ex.mistakes)) {
          const nm = (x) => (ex.type === 'transform' ? normS(x).replace(/,/g, ' ').replace(/\s+/g, ' ').trim() : norm(x));
          const a = nm(val), sa = A.stripAccents(a);
          const m = ex.mistakes.find((x) => (x.a || []).some((w) => { const nw = nm(w); return nw === a || A.stripAccents(nw) === sa; }));
          if (m) why = L(m.why);
        }
        reveal(ex, res, solutionOf(ex), why);
      };
      el().querySelector('#lesCheck').addEventListener('click', check);
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); check(); } });
      inp.focus();
    }
  }

  function reveal(ex, res, sol, why, fixed) {
    answered = true;
    const ok = res !== 'bad';
    results.push(ok);
    trackEx(exMeta[idx], ex, ok);
    A.addActivity(1);
    A.save();
    const gap = el().querySelector('#lesGap');
    if (gap) gap.outerHTML = `<mark class="ex-sol ${ok ? 'ok' : 'bad'}">${esc(sol)}</mark>`;
    const msg = res === 'ok' ? t('les.ok') : res === 'accent' ? t('les.accent') : t('les.wrong');
    el().querySelector('#lesFb').innerHTML = `<span class="${ok ? 'ok' : 'bad'}">${esc(msg)}</span>` + (res === 'ok' ? '' : ` ${esc(t('les.solution'))} <span class="sol">${esc(sol)}</span>`);
    if (window.Lookup) window.Lookup.attach(el().querySelector('#lesSent'), {});
    const tr = L(ex.tr), ex2 = L(ex.explain);
    const after = el().querySelector('#lesAfter');
    // Bei Fehlern: gezielte Erklärung zur gewählten Antwort + Regel der Lektion zum Nachlesen
    const src = reviewing && exMeta[idx] ? data.find((l) => l.id === exMeta[idx].lid) : lesson;
    const rule = !ok && src && L(src.intro) ? `<details class="les-rule"><summary>📖 ${esc(t('les.rule'))}</summary><div class="les-rule-body">${L(src.intro)}</div></details>` : '';
    // Fehler in der Übung melden (nur mit Server-Anmeldung) – landet bei den Meldungen im Admin-Bereich
    const canReport = !!(window.Sync && window.Sync.load && window.Sync.load() && exMeta[idx]);
    const report = canReport ? `<button type="button" class="les-report" id="lesReport">${esc(t('vocab.report'))}</button><div id="lesReportBox"></div>` : '';
    if (tr || ex2 || why || rule || report || fixed) {
      after.classList.remove('hidden');
      after.innerHTML = (fixed ? `<div class="les-fixed">✓ ${esc(fixed)}</div>` : '') + (why ? `<div class="les-why">✗ ${esc(why)}</div>` : '') + (tr ? `<div class="les-tr">${esc(tr)}</div>` : '')
        + (ex2 ? `<div class="les-explain">${ok ? '' : '💡 '}${esc(ex2)}</div>` : '') + rule + report;
      if (canReport) wireReport(ex, exMeta[idx], sol);
    }
    const acc = el().querySelector('.ex-accents');
    if (acc) acc.classList.add('hidden');
    const chk = el().querySelector('#lesCheck');
    if (chk) chk.classList.add('hidden');
    const dots = el().querySelectorAll('.les-dots i');
    if (dots[idx]) dots[idx].className = ok ? 'ok' : 'bad';
    const n = el().querySelector('#lesNext');
    n.textContent = t(idx + 1 >= exs.length ? 'les.finish' : 'les.next');
    n.classList.remove('hidden');
    n.focus({ preventScroll: true });
  }

  function wireReport(ex, meta, sol) {
    const btn = el().querySelector('#lesReport'), box = el().querySelector('#lesReportBox');
    btn.addEventListener('click', () => {
      btn.classList.add('hidden');
      box.innerHTML = `<p class="hint">${esc(t('les.reportHint'))}</p>
        <textarea class="search" id="lesRText" rows="3" maxlength="1000" placeholder="${esc(t('vocab.reportPh'))}"></textarea>
        <button class="btn small primary" id="lesRSend">${esc(t('vocab.reportSend'))}</button><p class="sync-err" id="lesRErr"></p>`;
      const ta = box.querySelector('#lesRText');
      ta.focus();
      box.querySelector('#lesRSend').addEventListener('click', async (e) => {
        const text = ta.value.trim();
        if (!text) { ta.focus(); return; }
        e.currentTarget.disabled = true;
        const opts = Array.isArray(ex.options) ? ' [' + ex.options.join(' / ') + ']' : '';
        try {
          await window.Sync.request('feedback', { method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ course: window.COURSE.id, id: 'les:' + meta.lid + '#' + meta.i, word: String(ex.q || (ex.words || []).join(' / ')) + opts, tr: sol, text }) });
          box.innerHTML = `<p class="hint ok">${esc(t('vocab.reportThanks'))}</p>`;
        } catch (err) {
          e.currentTarget.disabled = false;
          box.querySelector('#lesRErr').textContent = t('vocab.reportFail');
        }
      });
    });
  }

  function advance() {
    if (!answered) return;
    if (idx + 1 >= exs.length) { finishLesson(); return; }
    idx++;
    renderEx();
  }

  let lastPct = 0, prevBest = 0;
  function finishLesson() {
    if (reviewing) { A.save(); screen = 'end'; render(); return; }
    const n = exs.length;
    const okN = results.filter(Boolean).length;
    lastPct = Math.round((okN / n) * 100);
    const st = A.state.stats;
    st.lessons = st.lessons || {};
    const old = progress()[lesson.id] || {};
    const now = Date.now();
    prevBest = old.best || 0;
    if (refreshing) {
      // Auffrischung: Bestwert bleibt, nur der Wiederholungsplan ändert sich
      let ri, rv, ok = lastPct >= PASS;
      if (ok) { ri = STEPS.find((d) => d > (old.ri || 0)) || STEPS[STEPS.length - 1]; rv = now + ri * DAY; }
      else { ri = STEPS[0]; rv = now + 2 * DAY; }
      st.lessons[lesson.id] = { best: Math.max(old.best || 0, lastPct), done: true, t: now, rv, ri };
      refreshInfo = { ok, days: ok ? ri : 2 };
    } else {
      const best = Math.max(prevBest, lastPct);
      const done = best >= PASS || (PASS < 100 && !!old.done);
      const e = { best, done, t: now };
      if (old.rv && isDone(old)) { e.rv = old.rv; e.ri = old.ri; }
      else if (done) { e.rv = now + STEPS[0] * DAY; e.ri = STEPS[0]; } // erstmals abgeschlossen
      st.lessons[lesson.id] = e;
    }
    A.state.statsUpdated = Date.now();
    A.save();
    screen = 'end';
    render();
  }

  function renderEnd() {
    if (reviewing) { renderReviewEnd(); return; }
    if (refreshing) { renderRefreshEnd(); return; }
    const n = exs.length, okN = results.filter(Boolean).length;
    const passed = lastPct >= PASS;
    const best = (progress()[lesson.id] || {}).best || lastPct;
    const i = data.indexOf(lesson);
    const nextL = data[i + 1];
    el().innerHTML = `<div class="card les-end">
      <div class="les-end-ic">${passed ? '🎉' : '💪'}</div>
      <div class="les-end-pct ${passed ? 'ok' : 'bad'}">${lastPct}%</div>
      <div class="les-end-sc">${esc(t('les.score', { ok: okN, total: n }))}</div>
      <div class="les-end-msg">${esc(passed ? t('les.passed') : t(PASS >= 100 ? 'les.failedAll' : 'les.failed'))}</div>
      <div class="les-end-best">${esc(t('les.best', { pct: best }))}</div></div>
      ${nextL ? `<button class="btn primary block" id="lesNextL">${esc(t('les.nextLesson'))}</button>` : ''}
      <button class="btn block" id="lesRetry">${esc(t('les.retry'))}</button>
      <button class="btn ghost block" id="lesList">${esc(t('les.list'))}</button>`;
    el().querySelector('#lesRetry').addEventListener('click', start);
    el().querySelector('#lesList').addEventListener('click', toList);
    if (nextL) el().querySelector('#lesNextL').addEventListener('click', () => open(nextL.id));
  }

  function renderRefreshEnd() {
    const n = exs.length, okN = results.filter(Boolean).length;
    const ok = refreshInfo ? refreshInfo.ok : lastPct >= PASS;
    el().innerHTML = `<div class="card les-end">
      <div class="les-end-ic">${ok ? '🎉' : '💪'}</div>
      <div class="les-end-pct ${ok ? 'ok' : 'bad'}">${lastPct}%</div>
      <div class="les-end-sc">${esc(t('les.score', { ok: okN, total: n }))}</div>
      <div class="les-end-msg">${esc(t(ok ? 'les.refreshOk' : 'les.refreshBad', { d: refreshInfo ? refreshInfo.days : 2 }))}</div></div>
      <button class="btn primary block" id="lesList">${esc(t('les.list'))}</button>`;
    el().querySelector('#lesList').addEventListener('click', toList);
  }

  function renderReviewEnd() {
    const n = exs.length, okN = results.filter(Boolean).length, left = dueEx().length;
    el().innerHTML = `<div class="card les-end">
      <div class="les-end-ic">${okN === n ? '🎉' : '💪'}</div>
      <div class="les-end-pct ${okN === n ? 'ok' : 'bad'}">${okN}/${n}</div>
      <div class="les-end-msg">${esc(t('les.reviewEnd'))}</div></div>
      ${left ? `<button class="btn primary block" id="lesReviewMore">${esc(t('les.reviewMore', { n: left }))}</button>` : ''}
      <button class="btn ${left ? '' : 'primary '}block" id="lesList">${esc(t('les.list'))}</button>`;
    el().querySelector('#lesList').addEventListener('click', toList);
    const more = el().querySelector('#lesReviewMore');
    if (more) more.addEventListener('click', startReview);
  }

  function toList() { screen = 'list'; lesson = null; refreshing = false; reviewing = false; render(); }

  // Zurück-Taste der Kopfzeile: true = behandelt
  function back() {
    if (screen === 'list') return false;
    toList();
    return true;
  }

  window.Lessons = { render, back };
})();
