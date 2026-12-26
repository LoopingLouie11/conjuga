/*
 * Zusätzliche Übungsarten für den Üben-Tab: Lückensätze (Konjugation im Satz) und Hören (nachtippen).
 * Zustand liegt nur im Speicher (Sitzungszähler), nichts davon wird gespeichert.
 * Schnittstelle zu app.js: Exercises.modes(), Exercises.handles(mode), Exercises.render(el).
 */
(function () {
  'use strict';
  const A = window.App;
  const { esc } = A;
  const I = window.I18N;

  const TXT = I18N.dict({
    en: {
      cloze: 'Gaps', listen: 'Listen',
      clozeTitle: 'Fill in the correct form', listenWord: 'Word', listenSentence: 'Sentence',
      listenTitle: 'Type what you hear ({lang})',
      check: 'Check', next: 'Next', skip: 'Skip',
      ok: 'Correct!', accentOk: 'Almost – watch the accents.', accentBad: 'Accent is wrong.',
      wrong: 'Not quite.', solution: 'Solution:', empty: 'Not enough example sentences for this course.', loading: 'Loading …', loadFail: 'Could not load the vocabulary. Check your connection.',
      replay: 'Play again', slow: 'Slower', noAudio: 'Speech output is not available.',
      placeholder: 'Answer', yourAnswer: 'Your answer:',
    },
    es: {
      cloze: 'Huecos', listen: 'Escuchar',
      clozeTitle: 'Completa con la forma correcta', listenWord: 'Palabra', listenSentence: 'Frase',
      listenTitle: 'Escribe lo que oyes ({lang})',
      check: 'Comprobar', next: 'Siguiente', skip: 'Omitir',
      ok: '¡Correcto!', accentOk: 'Casi – cuidado con los acentos.', accentBad: 'El acento no es correcto.',
      wrong: 'Casi.', solution: 'Solución:', empty: 'No hay suficientes frases de ejemplo para este curso.', loading: 'Cargando …', loadFail: 'No se pudo cargar el vocabulario. Revisa tu conexión.',
      replay: 'Repetir', slow: 'Más lento', noAudio: 'La salida de voz no está disponible.',
      placeholder: 'Respuesta', yourAnswer: 'Tu respuesta:',
    },
  });
  const tx = (k, v) => {
    let s = TXT[k] || k;
    if (v) for (const [a, b] of Object.entries(v)) s = s.replace('{' + a + '}', b);
    return s;
  };
  const courseName = () => (I.lang === 'es' ? window.COURSE.es : window.COURSE.en) || '';

  const norm = (s) => String(s || '').toLowerCase().replace(/[’`´]/g, "'").replace(/\s+/g, ' ').trim();
  // Satzzeichen ignorieren: nur Buchstaben, Ziffern, Apostroph, Bindestrich
  const normText = (s) => norm(s).replace(/[^\p{L}\p{N}'\- ]+/gu, ' ').replace(/\s+-|-\s+/g, ' ').replace(/\s+/g, ' ').trim();
  const strip = (s) => A.stripAccents(s);
  const rnd = (n) => Math.floor(Math.random() * n);
  const WORD_RE = /[\p{L}]+(?:['’\-][\p{L}]+)*/gu;

  // ---------- Index aller einfachen Verbformen ----------
  let FORMS = null;
  function buildForms() {
    if (FORMS) return FORMS;
    FORMS = new Map();
    const skipT = new Set([...(Conj.COMPOUND || []), ...(Conj.IMP_TENSES || [])]);
    for (const verb of Object.keys(VERBS)) {
      let c;
      try { c = A.conj(verb); } catch (e) { continue; }
      if (!c || !c.tenses) continue;
      for (const tn of Conj.TENSES) {
        if (skipT.has(tn.id) || !c.tenses[tn.id]) continue;
        c.tenses[tn.id].forEach((f, p) => {
          if (!f || /\s/.test(f)) return;
          const k = norm(f);
          if (k.length < 2 || k === norm(verb)) return;
          let arr = FORMS.get(k);
          if (!arr) FORMS.set(k, (arr = []));
          arr.push({ verb, tense: tn.id, person: p });
        });
      }
    }
    return FORMS;
  }

  // ---------- Lückensätze ----------
  let SENTS = null;
  function buildSentences() {
    if (SENTS) return SENTS;
    const forms = buildForms();
    // Wörter, die auch eine andere Wortart sind (z. B. „la cena“ ↔ cenar) → nicht als Verb behandeln
    const other = new Set();
    for (const w of window.VOCAB || []) {
      if (w.pos === 'verb' || w.pos === 'phrase') continue;
      const toks = (w.es.match(WORD_RE) || []).map((x) => norm(x));
      if (toks.length > 2) continue;
      toks.forEach((x) => other.add(x));
    }
    SENTS = [];
    for (const w of window.VOCAB || []) {
      const s = w.ex;
      if (!s) continue;
      const hits = [];
      let m;
      WORD_RE.lastIndex = 0;
      while ((m = WORD_RE.exec(s))) {
        const word = m[0];
        // Teile an Apostroph/Bindestrich: j'aime → aime, levanta-te → levanta
        const re = /[\p{L}]+/gu;
        let pm;
        while ((pm = re.exec(word))) {
          const k = norm(pm[0]);
          const owners = forms.get(k);
          if (!owners || other.has(k)) continue;
          hits.push({ k, start: m.index + pm.index, end: m.index + pm.index + pm[0].length, owners });
        }
      }
      for (const h of hits) {
        if (new Set(h.owners.map((o) => o.verb)).size !== 1) continue; // mehrdeutig
        if (hits.filter((x) => x.k === h.k).length > 1) continue;
        SENTS.push({ id: w.id, ex: s, tr: I.pick(w.exDe, w.exEn) || '', start: h.start, end: h.end, form: s.slice(h.start, h.end), verb: h.owners[0].verb, owners: h.owners });
      }
    }
    return SENTS;
  }

  const recent = { cloze: [], listen: [] };
  function pickFrom(list, kind, keyOf) {
    if (!list.length) return null;
    const rec = recent[kind];
    const fresh = list.filter((x) => !rec.includes(keyOf(x)));
    const pool = fresh.length ? fresh : list;
    const x = pool[rnd(pool.length)];
    rec.push(keyOf(x));
    while (rec.length > 20) rec.shift();
    return x;
  }

  const sess = { cloze: { ok: 0, bad: 0 }, listen: { ok: 0, bad: 0 } };
  let listenLevel = 'word'; // 'word' | 'sentence'
  const API = { _current: null };
  const EXTRA = {};

  function tenseHint(t) {
    const seen = [];
    for (const o of t.owners) {
      const tn = Conj.TENSES.find((x) => x.id === o.tense);
      const nm = tn ? tn.short || tn.name : o.tense;
      if (!seen.includes(nm)) seen.push(nm);
    }
    return seen.slice(0, 2).join(' / ');
  }

  // Prüfen: 'ok' | 'accent' | 'bad'
  function judge(input, answers, norm2) {
    const a = norm2(input);
    if (!a) return null;
    const list = answers.map(norm2);
    if (list.includes(a)) return 'ok';
    const sa = strip(a);
    if (list.some((x) => strip(x) === sa)) return 'accent';
    return 'bad';
  }

  function accentBarHtml() {
    return `<div class="accentbar ex-accents">${Conj.ACCENT_KEYS.map((k) => `<button type="button">${esc(k)}</button>`).join('')}</div>`;
  }
  function bindAccents(el, getInput) {
    el.querySelector('.ex-accents').addEventListener('pointerdown', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      e.preventDefault();
      const inp = getInput();
      if (!inp || inp.readOnly) return;
      const s = inp.selectionStart ?? inp.value.length;
      const en = inp.selectionEnd ?? inp.value.length;
      inp.value = inp.value.slice(0, s) + b.textContent + inp.value.slice(en);
      inp.focus();
      inp.setSelectionRange(s + 1, s + 1);
    });
  }
  function countersHtml(kind) {
    const s = sess[kind];
    return `<div class="ex-count"><span class="ok">✓ ${s.ok}</span><span class="bad">✗ ${s.bad}</span></div>`;
  }
  function finish(kind, res) {
    const lenient = A.S().accents === 'lenient';
    const correct = res === 'ok' || (res === 'accent' && lenient);
    sess[kind][correct ? 'ok' : 'bad']++;
    A.addActivity(1);
    A.save();
    A.renderScore();
    return correct;
  }
  function verdict(res) {
    const lenient = A.S().accents === 'lenient';
    if (res === 'ok') return ['ok', tx('ok')];
    if (res === 'accent') return lenient ? ['warn', tx('accentOk')] : ['bad', tx('accentBad')];
    return ['bad', tx('wrong')];
  }

  // ----- Cloze rendern -----
  function renderCloze(el) {
    const task = pickFrom(buildSentences(), 'cloze', (x) => x.id);
    if (!task) { el.innerHTML = `<div class="ex-empty">${esc(tx('empty'))}</div>`; API._current = null; return; }
    API._current = { mode: 'cloze', task, answer: task.form, answered: false };
    const before = esc(task.ex.slice(0, task.start)), after = esc(task.ex.slice(task.end));
    const w = Math.max(4, task.form.length);
    el.innerHTML = `
      <div class="ex-head"><span class="ex-title">${esc(tx('clozeTitle'))}</span>${countersHtml('cloze')}</div>
      <div class="ex-sentence" id="exSent">${before}<span class="ex-gap" id="exGap" style="min-width:${w}ch">&nbsp;</span>${after}</div>
      <div class="ex-hint">(${esc(task.verb)} · ${esc(tenseHint(task))})</div>
      <div class="ex-tr">${esc(task.tr)}</div>
      <input class="answer ex-input" id="exInput" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="${esc(tx('placeholder'))}">
      ${accentBarHtml()}
      <div class="feedback ex-feedback" id="exFb"></div>
      <div class="quiz-actions"><button class="btn ghost" id="exSkip">${esc(tx('skip'))}</button><button class="btn primary" id="exCheck">${esc(tx('check'))}</button></div>`;
    const inp = el.querySelector('#exInput');
    bindAccents(el, () => inp);
    const next = () => renderCloze(el);
    const check = () => {
      const cur = API._current;
      if (cur.answered) { next(); return; }
      const res = judge(inp.value, [cur.answer], norm);
      if (!res) return;
      cur.answered = true;
      cur.result = res;
      const correct = finish('cloze', res);
      const [cls, msg] = verdict(res);
      inp.readOnly = true;
      inp.classList.add(cls);
      el.querySelector('#exGap').outerHTML = `<mark class="ex-sol ${correct ? 'ok' : 'bad'}">${esc(task.form)}</mark>`;
      if (window.Lookup) window.Lookup.attach(el.querySelector('#exSent'), {});
      const fb = el.querySelector('#exFb');
      fb.innerHTML = `<span class="${cls}">${esc(msg)}</span>` + (res === 'ok' ? '' : ` ${esc(tx('solution'))} <span class="sol">${esc(task.form)}</span>`);
      el.querySelector('.ex-accents').classList.add('hidden');
      el.querySelector('.ex-count').outerHTML = countersHtml('cloze');
      el.querySelector('#exSkip').classList.add('hidden');
      const b = el.querySelector('#exCheck');
      b.textContent = tx('next');
      inp.focus();
    };
    el.querySelector('#exCheck').addEventListener('click', check);
    el.querySelector('#exSkip').addEventListener('click', next);
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); check(); } });
    inp.focus();
  }

  // ----- Hören -----
  let WORDS = null;
  function listenPool(level) {
    if (!WORDS) WORDS = (window.VOCAB || []).filter((w) => w.es && w.es.length < 40 && !/[.…?!]/.test(w.es));
    let list = level === 'sentence' ? WORDS.filter((w) => w.ex) : WORDS;
    const items = (A.state.vocab && A.state.vocab.items) || {};
    const seen = list.filter((w) => items[w.id] && !items[w.id].sk);
    if (seen.length >= 8) return seen;
    const easy = list.filter((w) => w.lvl === 'A1' || w.lvl === 'A2');
    return easy.length ? easy : list;
  }
  // Mögliche Schreibweisen eines Wortes: jede gesprochene Form (el médico, el doctor), ggf. ohne Artikel
  function wordAnswers(w) {
    const S = window.Speech;
    const forms = S.variants ? S.variants(w.es) : [S.clean(w.es)];
    const out = [S.clean(w.es), w.es];
    for (const full of forms) {
      out.push(full);
      if (w.pos === 'noun' || !w.pos) {
        const noArt = full.replace(/^[\p{L}]+['’]/u, '').replace(/^(?:[\p{L}]{1,3})\s+(?=\S)/u, '');
        if (noArt && noArt !== full) out.push(noArt);
      }
    }
    if (w.pos === 'noun' || !w.pos) {
      const a2 = w.es.replace(/^[\p{L}]+(?:\/[\p{L}]+)?['’\s]\s*/u, '');
      if (a2 && a2 !== w.es) out.push(a2);
    }
    return [...new Set(out)];
  }
  function speakText(text) { return String(text).replace(/[,;]\s+/g, '. '); }

  function renderListen(el) {
    const level = listenLevel;
    const w = pickFrom(listenPool(level), 'listen', (x) => x.id);
    if (!w) { el.innerHTML = `<div class="ex-empty">${esc(tx('empty'))}</div>`; API._current = null; return; }
    const spoken = level === 'sentence' ? speakText(w.ex) : w.es;
    const answers = level === 'sentence' ? [w.ex] : wordAnswers(w);
    const shown = level === 'sentence' ? w.ex : window.Speech.clean(w.es);
    API._current = { mode: 'listen', level, word: w, answer: shown, answers, answered: false };
    el.innerHTML = `
      <div class="ex-head"><span class="ex-title">${esc(tx('listenTitle', { lang: courseName() }))}</span>${countersHtml('listen')}</div>
      <div class="segmented ex-level"><button data-l="word" class="${level === 'word' ? 'on' : ''}">${esc(tx('listenWord'))}</button><button data-l="sentence" class="${level === 'sentence' ? 'on' : ''}">${esc(tx('listenSentence'))}</button></div>
      <div class="ex-play">
        <button class="ex-bigplay" id="exPlay" type="button" aria-label="${esc(tx('replay'))}">🔊</button>
        <button class="ex-slow" id="exSlow" type="button" aria-label="${esc(tx('slow'))}" title="${esc(tx('slow'))}">🐢</button>
      </div>
      <div class="ex-note hidden" id="exNote">${esc(tx('noAudio'))}</div>
      <input class="answer ex-input" id="exInput" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="${esc(tx('placeholder'))}">
      ${accentBarHtml()}
      <div class="feedback ex-feedback" id="exFb"></div>
      <div class="ex-reveal hidden" id="exReveal"></div>
      <div class="quiz-actions"><button class="btn ghost" id="exSkip">${esc(tx('skip'))}</button><button class="btn primary" id="exCheck">${esc(tx('check'))}</button></div>`;
    const inp = el.querySelector('#exInput');
    const play = el.querySelector('#exPlay');
    const say = (rate) => {
      play.classList.add('speaking');
      const ok = window.Speech.speak(spoken, {
        rate,
        onend: () => play.classList.remove('speaking'),
        onfail: () => { play.classList.remove('speaking'); el.querySelector('#exNote').classList.remove('hidden'); },
      });
      if (!ok) play.classList.remove('speaking');
    };
    el.querySelector('#exPlay').addEventListener('click', () => say(0.92));
    el.querySelector('#exSlow').addEventListener('click', () => say(0.7));
    el.querySelectorAll('.ex-level button').forEach((b) => b.addEventListener('click', () => { listenLevel = b.dataset.l; renderListen(el); }));
    bindAccents(el, () => inp);
    const next = () => renderListen(el);
    const check = () => {
      const cur = API._current;
      if (cur.answered) { next(); return; }
      const res = judge(inp.value, cur.answers, normText);
      if (!res) return;
      cur.answered = true;
      cur.result = res;
      finish('listen', res);
      const [cls, msg] = verdict(res);
      inp.readOnly = true;
      inp.classList.add(cls);
      el.querySelector('#exFb').innerHTML = `<span class="${cls}">${esc(msg)}</span>` + (res === 'ok' ? '' : ` ${esc(tx('solution'))} <span class="sol">${esc(shown)}</span>`);
      const rv = el.querySelector('#exReveal');
      rv.classList.remove('hidden');
      rv.innerHTML = `<div class="ex-rv-word">${esc(w.es)}</div><div class="ex-rv-tr">${esc(I.pick(w.de, w.en) || '')}</div>` +
        (w.ex ? `<div class="ex-rv-ex"><span class="ex-rv-t">${esc(w.ex)}</span><small>${esc(I.pick(w.exDe, w.exEn) || '')}</small></div>` : '');
      if (window.Lookup) rv.querySelectorAll('.ex-rv-t').forEach((x) => window.Lookup.attach(x, {}));
      el.querySelector('.ex-accents').classList.add('hidden');
      el.querySelector('.ex-count').outerHTML = countersHtml('listen');
      el.querySelector('#exSkip').classList.add('hidden');
      el.querySelector('#exCheck').textContent = tx('next');
      inp.focus();
    };
    el.querySelector('#exCheck').addEventListener('click', check);
    el.querySelector('#exSkip').addEventListener('click', next);
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); check(); } });
    inp.focus();
    say(0.92); // automatisch vorlesen (klappt, wenn die Ausgabe schon freigeschaltet ist)
  }

  Object.assign(API, {
    // Weitere Übungsarten (js/race.js, js/mistakes.js) melden sich hier an: register(id, label, render(el))
    register(id, label, fn) {
      EXTRA[id] = { label, render: fn };
      if (typeof A.renderPracticeSeg === 'function') A.renderPracticeSeg();
      if (A.S().practiceMode === id && !A.simple() && A.currentTab() === 'practice') A.nextQuestion(); // gespeicherter Modus beim Start
    },
    modes() { return [['cloze', tx('cloze')], ['listen', tx('listen')], ...Object.entries(EXTRA).map(([id, x]) => [id, x.label])]; },
    handles(mode) { return mode === 'cloze' || mode === 'listen' || !!EXTRA[mode]; },
    render(el) {
      const x = EXTRA[A.S().practiceMode];
      if (x) { x.render(el); return; }
      if (!window.VOCAB) {
        el.innerHTML = `<div class="ex-empty">${esc(tx('loading'))}</div>`;
        API._current = null;
        A.needVocab().then(() => { if (el.isConnected && !API._current) API.render(el); })
          .catch(() => { if (el.isConnected) el.innerHTML = `<div class="ex-empty">${esc(tx('loadFail'))}</div>`; });
        return;
      }
      if (A.S().practiceMode === 'listen') renderListen(el);
      else renderCloze(el);
    },
    _sentences: () => buildSentences(),
    _needVocab: () => A.needVocab(),
  });
  window.Exercises = API;
  // exercises.js lädt nach app.js: Modus-Schalter nachträglich neu aufbauen, falls app.js das anbietet
  if (typeof A.renderPracticeSeg === 'function') A.renderPracticeSeg();
})();
