/*
 * „Mistakes“ („Meine Fehler“), getrennt nach Tab: im Tab Conjugate nur Verbformen (Übungsart), im Tab Vocab nur Vokabeln
 * (Bereich „Mistakes“ in js/vocab.js: Mistakes.render(el, { kind: 'word', onBack })). Wörter/Formen, die noch nicht sitzen.
 * Verbformen: stats.items mit last === false oder mehr falsch als richtig (neuester Fehler zuerst) – getippt, über den normalen Pfad
 * (App.record → Statistik und Wiederholungsplan). Vokabeln: Status „learning“/Fehler (Vocab.mistakes) – Karte umdrehen, „Got it“/„Missed it“ (Vocab.grade).
 * 2× richtig in Folge → erledigt (stats.mistakesCleared, siehe practice.js). Meldet sich über Exercises.register an (js/exercises.js).
 */
(function () {
  'use strict';
  const A = window.App, Conj = window.Conj, COURSE = window.COURSE, I18N = window.I18N;
  const { esc } = A;
  const STR = I18N.dict({
    en: {
      label: 'Mistakes', title: 'My mistakes', left: ['{n} mistake left', '{n} mistakes left'], empty: 'No mistakes – great!',
      emptyHint: 'Wrong answers show up here until you get them right twice in a row.', back: 'Back to review', backVocab: 'Back to learning',
      titleVerbs: 'My verb mistakes', titleWords: 'My vocabulary mistakes',
      check: 'Check', next: 'Next', skip: 'Skip', show: 'Show answer', got: 'Got it', missed: 'Missed it', placeholder: 'Answer',
      ok: 'Correct!', almost: 'Almost – watch the accents.', accentBad: 'Accent is wrong.', wrong: 'Not quite.', solution: 'Solution:',
      streak: 'Right in a row', loading: 'Loading …', word: 'Word', form: 'Verb form', listen: 'Listen',
    },
    es: {
      label: 'Errores', title: 'Mis errores', left: ['queda {n} error', 'quedan {n} errores'], empty: '¡Sin errores – genial!',
      emptyHint: 'Las respuestas incorrectas aparecen aquí hasta que aciertes dos veces seguidas.', back: 'Volver al repaso', backVocab: 'Volver a aprender',
      titleVerbs: 'Mis errores de verbos', titleWords: 'Mis errores de vocabulario',
      check: 'Comprobar', next: 'Siguiente', skip: 'Omitir', show: 'Mostrar respuesta', got: 'Lo sabía', missed: 'No lo sabía', placeholder: 'Respuesta',
      ok: '¡Correcto!', almost: 'Casi – cuidado con los acentos.', accentBad: 'El acento no es correcto.', wrong: 'Casi.', solution: 'Solución:',
      streak: 'Aciertos seguidos', loading: 'Cargando …', word: 'Palabra', form: 'Forma verbal', listen: 'Escuchar',
    },
  });
  const st = { cur: null, recent: [], flipped: false, answered: false, kind: 'verb', onBack: null };

  const wordKey = (id) => 'v:' + id;
  // kind: 'verb' | 'word' | 'all'
  function deck(kind = 'all') {
    const out = [];
    const items = kind === 'word' ? {} : A.allStats().items || {};
    for (const [k, it] of Object.entries(items)) {
      if (!(A.isMistake(it) || A.mistakeProgress(k) === 1) || A.mistakeCleared(k, it.w)) continue;
      const [verb, tense, p] = k.split('|');
      const c = A.conj(verb);
      if (!A.TENSE[tense] || !c || !c.tenses[tense] || !c.tenses[tense][p]) continue;
      out.push({ kind: 'verb', key: k, verb, tense, person: +p, t: it.t || 0 });
    }
    const V = window.Vocab;
    if (kind !== 'verb' && V && window.VOCAB) {
      const ids = new Map(V.mistakes().map((m) => [m.id, m]));
      const mc = A.allStats().mistakesCleared || {};
      for (const [k, c] of Object.entries(mc)) if (k.startsWith('v:') && c.s === 1 && !ids.has(k.slice(2))) { const it = (V.stats().items || {})[k.slice(2)]; if (it && !it.del) ids.set(k.slice(2), { id: k.slice(2), w: it.w || 0, t: it.t || 0 }); }
      for (const m of ids.values()) {
        const w = V.wordById(m.id);
        if (!w || A.mistakeCleared(wordKey(m.id), m.w)) continue;
        out.push({ kind: 'word', key: wordKey(m.id), id: m.id, word: w, w: m.w, t: m.t });
      }
    }
    return out.sort((a, b) => b.t - a.t);
  }
  const leftText = (n) => STR.left[n === 1 ? 0 : 1].replace('{n}', n);
  const dots = (key) => { const n = A.mistakeProgress(key); return `<span class="mk-dots" title="${esc(STR.streak)}" aria-label="${esc(STR.streak)} ${Math.min(n, 2)}/2"><i class="${n >= 1 ? 'on' : ''}"></i><i class="${n >= 2 ? 'on' : ''}"></i></span>`; };
  const tr = (w) => I18N.pick(w.de, w.en) || '';

  function accentBarHtml() { return `<div class="accentbar ex-accents">${Conj.ACCENT_KEYS.map((k) => `<button type="button" tabindex="-1">${esc(k)}</button>`).join('')}</div>`; }
  function bindAccents(el, inp) {
    const bar = el.querySelector('.ex-accents');
    if (!bar) return;
    bar.addEventListener('pointerdown', (e) => {
      const b = e.target.closest('button');
      if (!b || inp.readOnly) return;
      e.preventDefault();
      const s = inp.selectionStart ?? inp.value.length, en = inp.selectionEnd ?? inp.value.length;
      inp.value = inp.value.slice(0, s) + b.textContent + inp.value.slice(en);
      inp.focus(); inp.setSelectionRange(s + 1, s + 1);
    });
  }

  function render(el, opts) {
    if (opts) { st.kind = opts.kind || 'verb'; st.onBack = opts.onBack || null; st.recent = []; }
    if (st.kind !== 'verb' && !window.VOCAB && A.needVocab) {
      // Vokabeldaten für den Wortteil nachladen
      A.needVocab().then(() => { if (el.isConnected) render(el); }).catch(() => {});
    }
    const list = deck(st.kind);
    if (!list.length) {
      st.cur = null;
      el.innerHTML = `<div class="mk-empty"><div class="empty-ic">🎉</div><b>${esc(STR.empty)}</b><p class="hint">${esc(STR.emptyHint)}</p>
        <button class="btn" id="mkBack">${esc(st.kind === 'word' ? STR.backVocab : STR.back)}</button></div>`;
      el.querySelector('#mkBack').addEventListener('click', () => {
        if (st.onBack) { st.onBack(); return; }
        A.S().practiceMode = 'srs'; A.save(); A.renderPracticeSeg(); A.nextQuestion();
      });
      return;
    }
    const pool = list.filter((x) => !st.recent.includes(x.key));
    const q = (pool.length ? pool : list)[0];
    st.recent.push(q.key); while (st.recent.length > Math.min(3, list.length - 1)) st.recent.shift();
    st.cur = q; st.answered = false; st.flipped = false;
    const head = `<div class="ex-head"><span class="ex-title">${esc(st.kind === 'word' ? STR.titleWords : st.kind === 'verb' ? STR.titleVerbs : STR.title)}</span><span class="mk-left" id="mkLeft">${esc(leftText(list.length))}</span></div>`;
    if (q.kind === 'verb') renderVerb(el, q, head); else renderWord(el, q, head);
  }

  function renderVerb(el, q, head) {
    const c = A.conj(q.verb), tt = A.TENSE[q.tense];
    const labels = Conj.IMP_TENSES.includes(q.tense) ? Conj.IMP_PERSONS : Conj.PERSONS;
    el.innerHTML = `${head}
      <div class="mk-kind">${esc(STR.form)} ${dots(q.key)}</div>
      <div class="mk-tense">${esc(tt.name)}</div>
      <div class="mk-word"><b>${esc(q.verb)}</b> <span class="quiz-de">${esc(A.meaning(q.verb, c))}</span></div>
      <div class="quiz-person"><b>${esc(labels[q.person])}</b></div>
      <input class="answer ex-input" id="mkIn" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go" placeholder="${esc(STR.placeholder)}" lang="${COURSE.id}">
      ${accentBarHtml()}
      <div class="feedback ex-feedback" id="mkFb" aria-live="polite"></div>
      <div class="quiz-actions"><button class="btn ghost" id="mkSkip">${esc(STR.skip)}</button><button class="btn primary" id="mkCheck">${esc(STR.check)}</button></div>`;
    const inp = el.querySelector('#mkIn');
    bindAccents(el, inp);
    const check = () => {
      if (st.answered) { render(el); return; }
      if (!inp.value.trim()) return;
      st.answered = true;
      const r = A.judge(inp.value, q.verb, q.tense, q.person);
      const lenient = A.S().accents === 'lenient';
      const ok = r.res === 'ok' || (r.res === 'accent' && lenient);
      A.record(q.verb, q.tense, q.person, ok, r.res === 'accent'); // normaler Pfad: Statistik + Wiederholungsplan + Fehlerserie
      const cls = r.res === 'ok' ? 'ok' : r.res === 'accent' ? (lenient ? 'warn' : 'bad') : 'bad';
      inp.readOnly = true; inp.classList.add(cls);
      const msg = r.res === 'ok' ? STR.ok : r.res === 'accent' ? (lenient ? STR.almost : STR.accentBad) : STR.wrong;
      el.querySelector('#mkFb').innerHTML = `<span class="${cls}">${esc(msg)}</span>` + (r.res === 'ok' ? '' : ` ${esc(STR.solution)} <span class="sol">${esc(r.expected)}</span>`);
      el.querySelector('.mk-kind').innerHTML = `${esc(STR.form)} ${dots(q.key)}`;
      el.querySelector('.ex-accents').classList.add('hidden');
      el.querySelector('#mkSkip').classList.add('hidden');
      el.querySelector('#mkCheck').textContent = STR.next;
      el.querySelector('#mkCheck').focus({ preventScroll: true });
    };
    el.querySelector('#mkCheck').addEventListener('click', check);
    el.querySelector('#mkSkip').addEventListener('click', () => render(el));
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); check(); } });
    inp.focus({ preventScroll: true });
  }

  function renderWord(el, q, head) {
    const w = q.word;
    el.innerHTML = `${head}
      <div class="mk-kind">${esc(STR.word)} ${dots(q.key)}</div>
      <div class="mk-card" id="mkCard"><div class="mk-front"><b>${esc(w.es)}</b><button type="button" class="wotd-say" id="mkSay" aria-label="${esc(STR.listen)}">🔊</button></div>
        <div class="mk-back hidden" id="mkBack"><div class="mk-tr">${esc(tr(w))}</div>${w.ex ? `<div class="wotd-ex"><span id="mkEx">${esc(w.ex)}</span><small>${esc(I18N.pick(w.exDe, w.exEn) || '')}</small></div>` : ''}</div></div>
      <div class="quiz-actions" id="mkAct"><button class="btn ghost" id="mkSkip">${esc(STR.skip)}</button><button class="btn primary" id="mkShow">${esc(STR.show)}</button></div>`;
    el.querySelector('#mkSay').addEventListener('click', () => { if (window.Speech) window.Speech.speak(w.es, {}); });
    el.querySelector('#mkSkip').addEventListener('click', () => render(el));
    el.querySelector('#mkShow').addEventListener('click', () => {
      st.flipped = true;
      el.querySelector('#mkBack').classList.remove('hidden');
      if (window.Lookup && w.ex) window.Lookup.attach(el.querySelector('#mkEx'), {});
      el.querySelector('#mkAct').innerHTML = `<button class="btn ghost" id="mkMiss">${esc(STR.missed)}</button><button class="btn primary" id="mkGot">${esc(STR.got)}</button>`;
      const grade = (ok) => {
        const it = window.Vocab.grade(q.id, ok);
        A.trackMistake(q.key, ok, it.w || 0, true);
        A.state.statsUpdated = Date.now();
        A.save();
        render(el);
      };
      el.querySelector('#mkMiss').addEventListener('click', () => grade(false));
      el.querySelector('#mkGot').addEventListener('click', () => grade(true));
    });
  }

  window.Mistakes = { deck, render, _cur: () => st.cur };
  // Tab Conjugate: nur Verbformen
  window.Exercises.register('mistakes', STR.label, (el) => render(el, { kind: 'verb' }));
})();
