/*
 * Duelle: 10 Fragen (6 Konjugationen + 4 Vokabeln), beide Spieler bekommen dieselben Fragen.
 * Der Herausforderer erzeugt die Fragen im aktuellen Kurs; der Server (POST/GET /api/duels) speichert
 * sie und die beiden Ergebnisse. Gewinner: mehr richtige Antworten, bei Gleichstand die kürzere Zeit.
 * Schnittstelle: Duels.challenge(user), Duels.refresh(), Duels.statsHtml()/bindStats(), Duels.wins().
 */
(function () {
  'use strict';
  const A = window.App, COURSE = window.COURSE, Sync = window.Sync, I18N = window.I18N, Conj = window.Conj;
  const { esc, $ } = A;
  const STR = I18N.dict({
    en: {
      title: 'Duels', challenge: 'Challenge to a duel', challenged: '{name} challenged you', play: 'Play',
      you: 'You', vs: 'vs {name}', waiting: 'waiting for {name}', waitingYou: 'your turn', won: 'Won', lost: 'Lost', draw: 'Draw',
      winsLine: '🏆 {name} wins', youWin: '🏆 You won!', youLose: '{name} wins this time.', itsDraw: "It's a draw!",
      question: 'Question {n}/{total}', check: 'Check', next: 'Next', finish: 'Result', close: 'Close', quit: 'Quit',
      correct: 'Correct', accent: 'Correct (mind the accent): {x}', wrong: 'Correct answer: {x}', answerPh: 'Type the form',
      yourScore: 'Your result', score: '{n}/{total} correct', saving: 'Saving …', retry: 'Send again', failed: 'Could not send: {msg}',
      pickCourse: 'Challenge {name} in which language?', pickHint: 'Only the languages {name} is learning.', current: 'current course', cancel: 'Cancel',
      otherCourse: 'This duel is in the {course} course.', switchCourse: 'Switch to {course}', creating: 'Creating duel …',
      noQuestions: 'Not enough verbs or words for a duel.', recent: 'Recent duels', none: 'No duels yet – tap ⚔️ in the ranking.',
      sent: 'Duel sent to {name}. You will see the result here once {name} has played.', seen: 'Dismiss',
      hint: '⚔️ challenges a friend to a 10-question duel.', secs: 's',
    },
    es: {
      title: 'Duelos', challenge: 'Retar a un duelo', challenged: '{name} te ha retado', play: 'Jugar',
      you: 'Tú', vs: 'contra {name}', waiting: 'esperando a {name}', waitingYou: 'te toca', won: 'Ganado', lost: 'Perdido', draw: 'Empate',
      winsLine: '🏆 Gana {name}', youWin: '🏆 ¡Has ganado!', youLose: 'Esta vez gana {name}.', itsDraw: '¡Es un empate!',
      question: 'Pregunta {n}/{total}', check: 'Comprobar', next: 'Siguiente', finish: 'Resultado', close: 'Cerrar', quit: 'Salir',
      correct: 'Correcto', accent: 'Correcto (ojo con el acento): {x}', wrong: 'Respuesta correcta: {x}', answerPh: 'Escribe la forma',
      yourScore: 'Tu resultado', score: '{n}/{total} correctas', saving: 'Guardando …', retry: 'Enviar de nuevo', failed: 'No se pudo enviar: {msg}',
      pickCourse: '¿En qué idioma retas a {name}?', pickHint: 'Solo los idiomas que {name} está aprendiendo.', current: 'curso actual', cancel: 'Cancelar',
      otherCourse: 'Este duelo es del curso {course}.', switchCourse: 'Cambiar a {course}', creating: 'Creando duelo …',
      noQuestions: 'No hay suficientes verbos o palabras para un duelo.', recent: 'Duelos recientes', none: 'Aún no hay duelos – toca ⚔️ en la clasificación.',
      sent: 'Duelo enviado a {name}. Verás el resultado aquí cuando {name} haya jugado.', seen: 'Descartar',
      hint: '⚔️ reta a un amigo a un duelo de 10 preguntas.', secs: 's',
    },
  });
  const tt = (k, v) => {
    let s = STR[k] || k;
    if (v) s = s.replace(/\{(\w+)\}/g, (m, x) => (x in v ? String(v[x]) : m));
    return s;
  };
  const CACHE_KEY = 'conjuga:duels', SEEN_KEY = 'conjuga:duelSeen', OPEN_KEY = 'conjuga:duelOpen';
  const CHALLENGE_KEY = 'conjuga:duelChallenge'; // Herausforderung nach Kurswechsel fortsetzen
  const meUser = () => (Sync.load() || {}).user || '';
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* kein Speicher */ } },
  };
  let duels = store.get(CACHE_KEY, []);
  let friendList = [];

  // ——— Hilfen ———
  const flag = (c) => (COURSE.ALL[c] ? COURSE.ALL[c].flag : '');
  const cname = (c) => (COURSE.ALL[c] ? COURSE.ALL[c].name : c);
  function display(user) {
    const f = friendList.find((x) => x.user === user);
    return f ? f.display : user;
  }
  const other = (d) => (d.challenger === meUser() ? d.opponent : d.challenger);
  const mine = (d) => (d.results || {})[meUser()];
  function winner(d) { // → user | 'draw' | null
    const r = d.results || {}, a = r[d.challenger], b = r[d.opponent];
    if (!a || !b) return null;
    if (a.score !== b.score) return a.score > b.score ? d.challenger : d.opponent;
    if (a.ms !== b.ms) return a.ms < b.ms ? d.challenger : d.opponent;
    return 'draw';
  }
  const pending = () => duels.filter((d) => !mine(d));
  const fmtMs = (ms) => (ms / 1000).toFixed(1) + ' ' + tt('secs');
  function wins() { const me = meUser(); return duels.filter((d) => winner(d) === me).length; }

  async function loadNames() {
    try { if (window.Social && Social.loadFriends) friendList = (await Social.loadFriends()) || friendList; } catch (e) { /* offline */ }
  }

  // ——— Fragen erzeugen (Herausforderer) ———
  const rnd = (n) => Math.floor(Math.random() * n);
  const pickOf = (arr) => arr[rnd(arr.length)];
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  const trOf = (w) => w.en || w.de || '';

  function makeQuestions() {
    const S = A.S(), IMP = Conj.IMP_TENSES || [];
    let verbs = Object.keys(window.VERBS || {});
    if (S.focusVerb && window.VERBS[S.focusVerb]) verbs = [S.focusVerb];
    else if (S.verbSet === 'favorites' && A.state.favorites.length) verbs = A.state.favorites.filter((v) => window.VERBS[v]);
    else if (S.verbSet === 'custom' && (S.customVerbs || []).length) verbs = S.customVerbs.filter((v) => window.VERBS[v]);
    const tenses = (S.tenses || []).filter((id) => Conj.TENSES.some((x) => x.id === id));
    const persons = (tn) => {
      const all = [0, 1, 2, 3, 4, 5].filter((p) => !IMP.includes(tn) || (Conj.IMP_PERSONS || [])[p] != null);
      const ps = (S.persons || []).filter((p) => all.includes(p));
      return ps.length ? ps : all;
    };
    const qs = [], seen = new Set();
    for (let i = 0; i < 400 && qs.length < 6 && verbs.length && tenses.length; i++) {
      const v = pickOf(verbs), tn = pickOf(tenses), p = pickOf(persons(tn)), key = v + '|' + tn + '|' + p;
      if (seen.has(key)) continue;
      const c = A.conj(v);
      if (!c || !c.tenses[tn] || c.tenses[tn][p] == null) continue;
      seen.add(key);
      qs.push({ k: 'c', v, t: tn, p });
    }
    const words = (window.VOCAB || []).filter((w) => w.es && trOf(w));
    const vq = [];
    for (let i = 0; i < 200 && vq.length < 4 && words.length > 4; i++) {
      const w = pickOf(words);
      if (vq.some((q) => q.id === w.id)) continue;
      const same = words.filter((x) => x.id !== w.id && x.pos === w.pos && trOf(x) !== trOf(w));
      const pool = same.length >= 3 ? same : words.filter((x) => x.id !== w.id && trOf(x) !== trOf(w));
      const d = [];
      for (let j = 0; j < 60 && d.length < 3; j++) { const x = pickOf(pool); if (!d.includes(x.id) && !d.some((id) => trOf(words.find((y) => y.id === id)) === trOf(x))) d.push(x.id); }
      if (d.length === 3) vq.push({ k: 'v', id: w.id, d });
    }
    return shuffle(qs.concat(vq));
  }

  // ——— Server ———
  const post = (path, body) => Sync.request(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  async function refresh() {
    if (!Sync.load()) { duels = []; renderBanner(); return duels; }
    try {
      duels = await Sync.request('duels');
      store.set(CACHE_KEY, duels);
      await loadNames();
    } catch (e) { /* offline: Cache */ }
    renderBanner();
    if (window.Badges) window.Badges.onDuels();
    return duels;
  }

  // Sprache wählen: die Kurse, die der Freund lernt (ohne Daten: der aktuelle Kurs).
  // Anderer Kurs → dorthin wechseln, die Herausforderung startet danach automatisch (Fragen brauchen das Sprachpaket).
  function challenge(user) {
    if (!Sync.load()) return;
    const fr = ((window.Social && window.Social.cached && window.Social.cached()) || []).find((f) => f.user === user);
    let opts = COURSE.ORDER.filter((c) => fr && fr.courses && fr.courses[c]);
    if (!opts.length) opts = [COURSE.id];
    if (opts.length === 1 && opts[0] === COURSE.id) { startChallenge(user); return; }
    const name = display(user);
    const o = overlay();
    o.innerHTML = `<div class="duel-msg duel-pick"><div class="duel-pick-ic">⚔️</div><b>${esc(tt('pickCourse', { name }))}</b><p class="hint">${esc(tt('pickHint', { name }))}</p>
      ${opts.map((c) => `<button type="button" class="btn block${c === COURSE.id ? ' primary' : ''}" data-c="${c}">${flag(c)} ${esc(cname(c))}${c === COURSE.id ? ` <small>· ${esc(tt('current'))}</small>` : ''}</button>`).join('')}
      <button type="button" class="btn ghost block" id="duelPickCancel">${esc(tt('cancel'))}</button></div>`;
    o.querySelector('#duelPickCancel').addEventListener('click', closeOverlay);
    o.querySelectorAll('[data-c]').forEach((b) => b.addEventListener('click', () => {
      const c = b.dataset.c;
      if (c === COURSE.id) { startChallenge(user); return; }
      store.set(CHALLENGE_KEY, user);
      COURSE.select(c);
      location.href = location.pathname + '?course=' + c;
    }));
  }

  async function startChallenge(user) {
    if (!Sync.load()) return;
    try { await A.needVocab(); } catch (e) { alert(tt('failed', { msg: e.message })); return; }
    const qs = makeQuestions();
    if (qs.length < 6) { alert(tt('noQuestions')); return; }
    const ov = overlay();
    ov.innerHTML = `<div class="duel-msg">${esc(tt('creating'))}</div>`;
    try {
      const r = await post('duels', { opponent: user, course: COURSE.id, questions: qs });
      const d = { id: r.id, challenger: meUser(), opponent: user, course: COURSE.id, created: Math.floor(Date.now() / 1000), questions: qs, results: {}, done: false };
      duels = [d, ...duels.filter((x) => x.id !== d.id)];
      store.set(CACHE_KEY, duels);
      await loadNames();
      play(d);
    } catch (e) { closeOverlay(); alert(tt('failed', { msg: e.message })); }
  }

  // ——— Spielbildschirm ———
  let ov = null, timer = null;
  function overlay() {
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'duelOv';
      ov.className = 'duel-ov';
      document.body.appendChild(ov);
    }
    document.body.classList.add('duel-open');
    return ov;
  }
  function closeOverlay() {
    clearInterval(timer);
    if (ov) { ov.remove(); ov = null; }
    document.body.classList.remove('duel-open');
  }

  function play(d) {
    const o = overlay();
    if (d.course !== COURSE.id) {
      o.innerHTML = `<div class="duel-msg"><div class="duel-vs">⚔️ ${esc(tt('vs', { name: display(other(d)) }))}</div>
        <p>${esc(tt('otherCourse', { course: flag(d.course) + ' ' + cname(d.course) }))}</p>
        <button class="btn primary" id="duelSwitch">${esc(tt('switchCourse', { course: flag(d.course) + ' ' + cname(d.course) }))}</button>
        <button class="btn ghost" id="duelClose">${esc(tt('close'))}</button></div>`;
      $('#duelClose').addEventListener('click', closeOverlay);
      $('#duelSwitch').addEventListener('click', async () => {
        store.set(OPEN_KEY, d.id);
        try { if (Sync.load()) await A.syncNow(); } catch (e) { /* egal */ }
        COURSE.select(d.course);
        location.href = location.pathname + '?course=' + d.course;
      });
      return;
    }
    if (!window.VOCAB) {
      o.innerHTML = `<div class="duel-msg">${esc(tt('creating'))}</div>`;
      A.needVocab().then(() => { if (ov === o) play(d); }).catch((e) => { closeOverlay(); alert(tt('failed', { msg: e.message })); });
      return;
    }
    const qs = d.questions || [];
    const byId = Object.fromEntries((window.VOCAB || []).map((w) => [w.id, w]));
    const IMP = Conj.IMP_TENSES || [];
    let i = 0, right = 0, answered = false, ended = false;
    const t0 = Date.now();
    const total = qs.length;
    const frame = () => {
      o.innerHTML = `<div class="duel-top"><button class="icon-btn" id="duelQuit" aria-label="${esc(tt('quit'))}">✕</button>
        <div class="duel-title"><span class="duel-vs-n">⚔️ ${esc(tt('vs', { name: display(other(d)) }))}</span><small id="duelProg"></small></div><div class="duel-time" id="duelTime">0.0</div></div>
        <div class="duel-bar"><i id="duelBarFill"></i></div><div class="duel-card" id="duelCard"></div>`;
      $('#duelQuit').addEventListener('click', () => { if (ended || confirm(tt('quit') + '?')) closeOverlay(); });
      clearInterval(timer);
      timer = setInterval(() => { const el = $('#duelTime'); if (el) el.textContent = ((Date.now() - t0) / 1000).toFixed(1); }, 200);
    };
    const tick = () => {
      $('#duelProg').textContent = tt('question', { n: i + 1, total });
      $('#duelBarFill').style.width = (i / total * 100) + '%';
    };
    const nextBtn = (last) => `<button class="btn primary block" id="duelNext">${esc(tt(last ? 'finish' : 'next'))}</button>`;
    const afterAnswer = (ok) => {
      answered = true;
      if (ok) right++;
      const card = $('#duelCard');
      card.insertAdjacentHTML('beforeend', nextBtn(i === total - 1));
      const nb = $('#duelNext');
      nb.addEventListener('click', advance);
      nb.focus({ preventScroll: true });
    };
    const advance = () => { i++; if (i >= total) finish(); else question(); };

    function question() {
      answered = false;
      tick();
      const q = qs[i], card = $('#duelCard');
      if (q.k === 'v') {
        const w = byId[q.id];
        const opts = shuffle([q.id, ...q.d]).map((id) => byId[id]).filter(Boolean);
        card.innerHTML = `<div class="duel-kind">${esc(tt('question', { n: i + 1, total }))}</div><div class="duel-word">${esc(w.es)}</div>
          <div class="duel-opts">${opts.map((x) => `<button class="duel-opt" data-id="${esc(x.id)}">${esc(trOf(x))}</button>`).join('')}</div>`;
        card.querySelectorAll('.duel-opt').forEach((b) => b.addEventListener('click', () => {
          if (answered) return;
          const ok = b.dataset.id === q.id;
          card.querySelectorAll('.duel-opt').forEach((x) => { x.disabled = true; if (x.dataset.id === q.id) x.classList.add('ok'); });
          if (!ok) b.classList.add('bad');
          afterAnswer(ok);
        }));
        return;
      }
      const c = A.conj(q.v), tn = Conj.TENSES.find((x) => x.id === q.t);
      const labels = IMP.includes(q.t) ? Conj.IMP_PERSONS : Conj.PERSONS;
      card.innerHTML = `<div class="duel-kind">${esc(tn.name)}</div><div class="duel-word">${esc(q.v)}</div>
        <div class="duel-sub">${esc(window.VERBS[q.v].en || '')}</div>
        <div class="duel-person">${esc(labels[q.p])}</div>
        <input class="answer" id="duelAns" type="text" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="go" lang="${COURSE.id}" placeholder="${esc(tt('answerPh'))}">
        <div class="duel-fb" id="duelFb" aria-live="polite"></div>
        <button class="btn primary block" id="duelCheck">${esc(tt('check'))}</button>`;
      const inp = $('#duelAns');
      inp.focus({ preventScroll: true });
      const check = () => {
        if (answered) return;
        const norm = (s) => s.trim().toLowerCase().replace(/[’‘`´]/g, "'").replace(/\s+/g, ' ');
        const expected = c.tenses[q.t][q.p], alts = (c.alternatives[q.t] || [])[q.p] || [];
        const all = [expected, ...alts], a = norm(inp.value);
        const exact = all.some((e) => norm(e) === a);
        const lenient = A.S().accents !== 'strict' && a && all.some((e) => A.stripAccents(norm(e)) === A.stripAccents(a));
        const ok = exact || lenient;
        inp.disabled = true;
        $('#duelCheck').remove();
        const fb = $('#duelFb');
        fb.className = 'duel-fb ' + (ok ? 'ok' : 'bad');
        fb.textContent = ok ? (exact ? tt('correct') : tt('accent', { x: expected })) : tt('wrong', { x: expected });
        afterAnswer(ok);
      };
      $('#duelCheck').addEventListener('click', check);
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); check(); } });
    }
    // Enter auf „Weiter“ → nächste Frage (Fokus liegt dann auf dem Knopf, Klick passiert von selbst)

    async function finish() {
      clearInterval(timer);
      ended = true;
      const ms = Math.min(3600e3, Date.now() - t0);
      const card = $('#duelCard');
      $('#duelBarFill').style.width = '100%';
      $('#duelProg').textContent = '';
      card.innerHTML = `<div class="duel-end"><div class="duel-kind">${esc(tt('yourScore'))}</div>
        <div class="duel-big">${right}<small>/${total}</small></div><div class="duel-sub">${esc(fmtMs(ms))}</div><div id="duelRes" class="duel-res">${esc(tt('saving'))}</div></div>`;
      const send = async () => {
        $('#duelRes').textContent = tt('saving');
        try {
          const upd = await post(`duels/${d.id}/result`, { score: right, ms });
          done(upd);
        } catch (e) {
          if (e.status === 409) { await refresh(); const u = duels.find((x) => x.id === d.id); return done(u || d); }
          $('#duelRes').innerHTML = `<p class="sync-err">${esc(tt('failed', { msg: e.message }))}</p><button class="btn" id="duelRetry">${esc(tt('retry'))}</button>`;
          $('#duelRetry').addEventListener('click', send);
        }
      };
      const done = (upd) => {
        duels = [upd, ...duels.filter((x) => x.id !== upd.id)];
        store.set(CACHE_KEY, duels);
        const w = winner(upd), me = meUser(), who = display(other(upd));
        const line = w === null ? tt('sent', { name: who }) : w === 'draw' ? tt('itsDraw') : w === me ? tt('youWin') : tt('youLose', { name: who });
        const oppRes = (upd.results || {})[other(upd)];
        $('#duelRes').innerHTML = `<div class="duel-verdict ${w === me ? 'win' : ''}">${esc(line)}</div>
          ${oppRes ? `<div class="duel-sub">${esc(display(other(upd)))}: ${esc(tt('score', { n: oppRes.score, total }))} · ${esc(fmtMs(oppRes.ms))}</div>` : ''}
          <button class="btn primary block" id="duelDone">${esc(tt('close'))}</button>`;
        $('#duelDone').addEventListener('click', () => { closeOverlay(); renderBanner(); refreshStatsView(); });
        renderBanner();
        if (window.Badges) window.Badges.onDuels();
        A.save(); // Abzeichen (Duell-Siege) mit der nächsten Synchronisierung an die Freunde
      };
      send();
    }

    frame();
    question();
  }

  // ——— Banner im Tab Üben ———
  const wrap = () => A.motivWrap();
  function renderBanner() {
    wrap();
    const el = $('#motivDuel');
    const seen = store.get(SEEN_KEY, []);
    const me = meUser();
    const open = pending().filter((d) => d.challenger !== me).slice(0, 2);
    const fresh = duels.filter((d) => winner(d) && !seen.includes(d.id) && d.challenger === me).slice(0, 2);
    if (!Sync.load() || (!open.length && !fresh.length)) { el.innerHTML = ''; return; }
    el.innerHTML = open.map((d) => `<div class="duel-banner"><span>⚔️ <b>${esc(tt('challenged', { name: display(d.challenger) }))}</b> ${flag(d.course)}</span>
        <button class="btn primary small" data-play="${esc(d.id)}">${esc(tt('play'))}</button></div>`).join('')
      + fresh.map((d) => { const w = winner(d), r = d.results; return `<div class="duel-banner done"><span>⚔️ ${esc(display(other(d)))}: <b>${r[me].score}:${r[other(d)].score}</b> · ${esc(w === 'draw' ? tt('itsDraw') : w === me ? tt('youWin') : tt('youLose', { name: display(w) }))}</span>
        <button class="btn ghost small" data-seen="${esc(d.id)}" aria-label="${esc(tt('close'))}">✕</button></div>`; }).join('');
    el.querySelectorAll('[data-play]').forEach((b) => b.addEventListener('click', () => play(duels.find((d) => d.id === b.dataset.play))));
    el.querySelectorAll('[data-seen]').forEach((b) => b.addEventListener('click', () => { store.set(SEEN_KEY, seen.concat(b.dataset.seen).slice(-60)); renderBanner(); }));
  }

  // ——— Statistik-Tab ———
  function statsHtml() {
    if (!Sync.load()) return '';
    return `<div class="adv"><div class="section-title">⚔️ ${esc(tt('title'))}</div><div class="card duels-card" id="duelsCard"></div></div>`;
  }
  function renderList() {
    const el = $('#duelsCard');
    if (!el) return;
    const me = meUser();
    if (!duels.length) { el.innerHTML = `<p class="hint">${esc(tt('none'))}</p>`; return; }
    el.innerHTML = '<ul class="duel-list">' + duels.slice(0, 10).map((d) => {
      const w = winner(d), r = d.results || {}, mr = r[me], or = r[other(d)];
      let right;
      if (!mr) right = `<button class="btn primary small" data-play="${esc(d.id)}">${esc(tt('play'))}</button>`;
      else if (!or) right = `<span class="duel-st">${esc(tt('waiting', { name: display(other(d)) }))}</span>`;
      else right = `<span class="duel-st ${w === me ? 'win' : w === 'draw' ? '' : 'lose'}">${esc(w === me ? '🏆 ' + tt('won') : w === 'draw' ? tt('draw') : tt('lost'))}</span>`;
      const score = mr ? `${mr.score}${or ? ' : ' + or.score : ''}` : '–';
      return `<li><span class="duel-flag">${flag(d.course)}</span><span class="duel-who"><b>${esc(display(other(d)))}</b>
        <small>${esc(mr ? tt('you') + ' ' + score + (or ? ' ' + esc(display(other(d))) : '') : (d.challenger === me ? tt('waitingYou') : tt('challenged', { name: display(d.challenger) })))}</small></span>${right}</li>`;
    }).join('') + '</ul>';
    el.querySelectorAll('[data-play]').forEach((b) => b.addEventListener('click', () => play(duels.find((d) => d.id === b.dataset.play))));
  }
  function refreshStatsView() { renderList(); }
  async function bindStats() {
    renderList();
    await refresh();
    renderList();
  }

  window.Duels = { challenge, refresh, statsHtml, bindStats, renderList, wins, pending, play, hint: () => tt('hint'), label: () => tt('challenge') };

  // ——— Start ———
  const start = () => {
    wrap();
    renderBanner();
    if (Sync.load()) {
      refresh().then(() => {
        // Nach dem Kurswechsel per Duell-Banner: Duell gleich öffnen
        const ch = store.get(CHALLENGE_KEY, null);
        if (ch) {
          try { localStorage.removeItem(CHALLENGE_KEY); } catch (e) { /* egal */ }
          if (/[?&]course=/.test(location.search)) history.replaceState(null, '', location.pathname + location.hash);
          startChallenge(ch);
          return;
        }
        const want = store.get(OPEN_KEY, null);
        if (want) {
          try { localStorage.removeItem(OPEN_KEY); } catch (e) { /* egal */ }
          if (/[?&]course=/.test(location.search)) history.replaceState(null, '', location.pathname + location.hash);
          const d = duels.find((x) => x.id === want);
          if (d && !mine(d)) play(d);
        }
      });
    }
  };
  setTimeout(start, 600);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && Sync.load()) refresh(); });
})();
