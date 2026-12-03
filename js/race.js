/*
 * Übungsart „Race“ (Zeitrennen): 60 Sekunden, so viele Verbformen wie möglich tippen (gewählte Zeiten/Personen/Verben aus den Einstellungen).
 * Enter = prüfen und sofort weiter, Überspringen möglich. +1 je richtiger Antwort (Akzente je nach Einstellung nachsichtig), zählt als Aktivität,
 * geht aber NICHT in die Wiederholungsplanung. Bestwert pro Kurs: state.stats.race = { best, runs, t }; Freunde sehen ihn in der Rangliste
 * (summary.raceBest, js/core/sync-glue.js). Meldet sich über Exercises.register an (js/exercises.js).
 */
(function () {
  'use strict';
  const A = window.App, Conj = window.Conj, COURSE = window.COURSE;
  const { esc } = A;
  const SECONDS = 60;
  const STR = window.I18N.dict({
    en: {
      label: 'Race', title: 'Time race', intro: '{s} seconds – type as many verb forms as you can. Press Enter for the next one.',
      best: 'Your best', noBest: 'No score yet', start: 'Start', again: 'Race again', skip: 'Skip', go: 'Go', placeholder: 'Answer',
      score: 'Score', newBest: 'New personal best!', result: 'Your score', runs: '{n} runs', friendsBest: 'Best scores of your friends',
      you: 'you', wrongWas: 'It was', correct: 'correct', wrong: 'wrong', accuracy: 'Accuracy', noTenses: 'No verbs available for your settings.',
      review: 'Back to review',
    },
    es: {
      label: 'Carrera', title: 'Carrera contrarreloj', intro: '{s} segundos – escribe todas las formas verbales que puedas. Pulsa Intro para la siguiente.',
      best: 'Tu mejor marca', noBest: 'Aún sin puntuación', start: 'Empezar', again: 'Correr de nuevo', skip: 'Omitir', go: 'Ir', placeholder: 'Respuesta',
      score: 'Puntos', newBest: '¡Nuevo récord personal!', result: 'Tu puntuación', runs: '{n} carreras', friendsBest: 'Mejores marcas de tus amigos',
      you: 'tú', wrongWas: 'Era', correct: 'correctas', wrong: 'incorrectas', accuracy: 'Precisión', noTenses: 'No hay verbos disponibles con tus ajustes.',
      review: 'Volver al repaso',
    },
  });
  const MS = SECONDS * 1000;

  const st = { phase: 'start', score: 0, wrong: 0, q: null, t0: 0, timer: 0, last: '', recent: [], flash: null, newBest: false };
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const norm = (s) => String(s || '').trim().toLowerCase().replace(/[’‘`´]/g, "'").replace(/\s+/g, ' ');
  const raceStats = () => { const s = A.state.stats; return s.race || (s.race = { best: 0, runs: 0, t: 0 }); };

  function nextQ() {
    const verbs = A.verbsForSet(A.S().verbSet);
    const tenses = A.S().tenses.filter((x) => A.TENSE[x]);
    if (!verbs.length || !tenses.length) return null;
    for (let i = 0; i < 40; i++) {
      const verb = pick(verbs), tense = pick(tenses), person = pick(A.allowedPersons(tense));
      const key = `${verb}|${tense}|${person}`;
      if (key === st.last || (verbs.length > 6 && st.recent.includes(verb))) continue;
      const c = A.conj(verb);
      if (!c || !c.tenses[tense] || !c.tenses[tense][person]) continue;
      st.last = key; st.recent.push(verb); if (st.recent.length > 5) st.recent.shift();
      return { verb, tense, person, c };
    }
    return null;
  }

  function accentBarHtml() { return `<div class="accentbar race-accents">${Conj.ACCENT_KEYS.map((k) => `<button type="button" tabindex="-1">${esc(k)}</button>`).join('')}</div>`; }

  function friendsBests() {
    const S = window.Social;
    const out = [];
    const mine = (A.allStats().race || {}).best || 0;
    const list = (S && S.cached && S.cached()) || [];
    for (const f of list) {
      const b = f.me ? Math.max(mine, ((f.courses || {})[COURSE.id] || {}).raceBest || 0) : ((f.courses || {})[COURSE.id] || {}).raceBest || 0;
      if (b) out.push({ f, b });
    }
    return out.sort((a, b) => b.b - a.b);
  }

  // ——— Bildschirme ———
  function renderStart(el) {
    const b = (A.allStats().race || {}).best || 0, runs = (A.allStats().race || {}).runs || 0;
    el.innerHTML = `<div class="race-start">
      <div class="ex-head"><span class="ex-title">⏱ ${esc(STR.title)}</span></div>
      <p class="race-intro">${esc(STR.intro.replace('{s}', SECONDS))}</p>
      <div class="race-best"><span>${esc(STR.best)}</span><b>${b || '–'}</b>${runs ? `<small>${esc(STR.runs.replace('{n}', runs))}</small>` : ''}</div>
      <div class="quiz-actions"><button class="btn primary block" id="raceStart">${esc(STR.start)}</button></div></div>`;
    el.querySelector('#raceStart').addEventListener('click', () => start(el));
  }

  function start(el) {
    st.q = nextQ();
    if (!st.q) { el.innerHTML = `<div class="ex-empty">${esc(STR.noTenses)}</div>`; return; }
    Object.assign(st, { phase: 'run', score: 0, wrong: 0, t0: Date.now(), flash: null, newBest: false, last: '', recent: [] });
    st.q = nextQ();
    renderRun(el);
    clearInterval(st.timer);
    st.timer = setInterval(() => tick(el), 100);
  }

  function qHtml() {
    const { verb, tense, person, c } = st.q;
    const tt = A.TENSE[tense];
    const labels = Conj.IMP_TENSES.includes(tense) ? Conj.IMP_PERSONS : Conj.PERSONS;
    return `<span class="race-t">${esc(tt.name)}</span><b class="race-v">${esc(verb)}</b><span class="race-m">${esc(A.meaning(verb, c))}</span><span class="race-p">${esc(labels[person])}</span>`;
  }
  function renderRun(el) {
    el.innerHTML = `<div class="race-run">
      <div class="race-top"><span class="race-score" id="raceScore">${st.score}</span><span class="race-time" id="raceTime">${SECONDS}</span></div>
      <div class="race-bar"><i id="raceBar"></i></div>
      <div class="race-q" id="raceQ">${qHtml()}</div>
      <div class="race-fb" id="raceFb" aria-live="polite"></div>
      <input class="answer ex-input" id="raceIn" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go" placeholder="${esc(STR.placeholder)}" lang="${COURSE.id}">
      ${accentBarHtml()}
      <div class="quiz-actions"><button class="btn ghost" id="raceSkip">${esc(STR.skip)}</button><button class="btn primary" id="raceGo">${esc(STR.go)}</button></div></div>`;
    const inp = el.querySelector('#raceIn');
    el.querySelector('.race-accents').addEventListener('pointerdown', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      e.preventDefault();
      const s = inp.selectionStart ?? inp.value.length, en = inp.selectionEnd ?? inp.value.length;
      inp.value = inp.value.slice(0, s) + b.textContent + inp.value.slice(en);
      inp.focus(); inp.setSelectionRange(s + 1, s + 1);
    });
    el.querySelector('#raceGo').addEventListener('pointerdown', (e) => e.preventDefault()); // Tastatur bleibt offen
    el.querySelector('#raceSkip').addEventListener('pointerdown', (e) => e.preventDefault());
    el.querySelector('#raceGo').addEventListener('click', () => submit(el));
    el.querySelector('#raceSkip').addEventListener('click', () => { flash(el, null); advance(el); });
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); submit(el); } });
    inp.focus({ preventScroll: true });
    if (st.flash) showFlash(el);
  }

  function flash(el, f) { st.flash = f; showFlash(el); }
  function showFlash(el) {
    const fb = el.querySelector('#raceFb');
    if (!fb) return;
    const f = st.flash;
    fb.className = 'race-fb' + (f ? (f.ok ? ' ok' : ' bad') : '');
    fb.innerHTML = !f ? '' : f.ok ? '✓' : `✗ ${esc(STR.wrongWas)} <b>${esc(f.exp)}</b>`;
  }
  function advance(el) {
    st.q = nextQ() || st.q;
    el.querySelector('#raceQ').innerHTML = qHtml();
    const inp = el.querySelector('#raceIn');
    inp.value = '';
    inp.focus({ preventScroll: true });
  }
  function submit(el) {
    if (st.phase !== 'run' || Date.now() - st.t0 >= MS) return;
    const inp = el.querySelector('#raceIn');
    const val = inp.value;
    if (!norm(val)) return;
    const { verb, tense, person } = st.q;
    const r = A.judge(val, verb, tense, person);
    const ok = r.res === 'ok' || (r.res === 'accent' && A.S().accents === 'lenient');
    if (ok) {
      st.score++;
      A.addActivity(1); // zählt fürs Tagesziel, aber nicht in die Wiederholungsplanung
      A.save();
      el.querySelector('#raceScore').textContent = st.score;
    } else st.wrong++;
    flash(el, { ok, exp: r.expected });
    advance(el);
  }
  function tick(el) {
    // Ansicht verlassen (anderer Tab/Modus) → Lauf beenden
    if (!el.isConnected || el.offsetParent === null) { end(el); return; }
    const left = MS - (Date.now() - st.t0);
    if (left <= 0) { end(el); return; }
    const t = el.querySelector('#raceTime'), bar = el.querySelector('#raceBar');
    if (t) { t.textContent = Math.ceil(left / 1000); t.classList.toggle('low', left <= 10000); }
    if (bar) bar.style.transform = `scaleX(${(left / MS).toFixed(3)})`;
  }
  function end(el) {
    clearInterval(st.timer);
    if (st.phase !== 'run') return;
    st.phase = 'end';
    const rs = raceStats();
    const prevBest = (A.allStats().race || {}).best || 0;
    st.newBest = st.score > prevBest;
    rs.best = Math.max(rs.best || 0, st.score);
    rs.runs = (rs.runs || 0) + 1;
    rs.t = Date.now();
    A.state.statsUpdated = rs.t;
    A.save();
    A.renderScore();
    if (el.isConnected) renderEnd(el);
  }
  function renderEnd(el) {
    const best = (A.allStats().race || {}).best || 0;
    const tot = st.score + st.wrong;
    const fr = friendsBests();
    el.innerHTML = `<div class="race-end">
      <div class="ex-head"><span class="ex-title">⏱ ${esc(STR.title)}</span></div>
      <div class="race-big">${st.score}<small>${esc(STR.score.toLowerCase())}</small></div>
      <div class="race-nb${st.newBest ? ' on' : ''}">${st.newBest && st.score ? '🏆 ' + esc(STR.newBest) : ''}</div>
      <div class="race-stats"><span>${esc(STR.best)} <b>${best}</b></span><span>${st.score} ${esc(STR.correct)} · ${st.wrong} ${esc(STR.wrong)}${tot ? ` · ${Math.round(st.score / tot * 100)}%` : ''}</span></div>
      ${fr.length ? `<div class="race-fr"><div class="race-fr-t">${esc(STR.friendsBest)} ${COURSE.flag}</div>${fr.map((x) => `<div class="race-fr-r${x.f.me ? ' me' : ''}">${window.Social ? window.Social.avatarHtml(x.f.user, x.f.display, x.f.avatar, 22) : ''}<span class="nm">${esc(x.f.display)}${x.f.me ? ` (${esc(STR.you)})` : ''}</span><b>${x.b}</b></div>`).join('')}</div>` : ''}
      <div class="quiz-actions"><button class="btn ghost" id="raceBack">${esc(STR.review)}</button><button class="btn primary" id="raceAgain">${esc(STR.again)}</button></div></div>`;
    el.querySelector('#raceAgain').addEventListener('click', () => start(el));
    el.querySelector('#raceBack').addEventListener('click', () => { st.phase = 'start'; A.S().practiceMode = 'srs'; A.save(); A.renderPracticeSeg(); A.nextQuestion(); });
    if (window.Social && window.Social.loadFriends && !fr.length) window.Social.loadFriends().then((l) => { if (l && el.isConnected && st.phase === 'end' && friendsBests().length) renderEnd(el); }).catch(() => {});
  }

  function render(el) {
    if (st.phase === 'run' && Date.now() - st.t0 < MS && el.isConnected) { renderRun(el); clearInterval(st.timer); st.timer = setInterval(() => tick(el), 100); return; }
    if (st.phase === 'run') { end(el); return; }
    if (st.phase === 'end') { renderEnd(el); return; }
    renderStart(el);
  }
  // Moduswechsel während eines Laufs: beenden (Zwischenstand wird gewertet)
  document.addEventListener('click', (e) => {
    if (st.phase === 'start' || !e.target.closest('#practiceSeg') || e.target.closest('#modeMore')) return;
    const el = document.getElementById('exercise');
    if (st.phase === 'run' && el) end(el);
    st.phase = 'start';
  }, true);

  window.Race = { _state: st, render };
  window.Exercises.register('race', '⏱ ' + STR.label, render);
})();
