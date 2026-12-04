/*
 * Lernen › Sprechen: Aussprache üben mit der Spracherkennung des Browsers (SpeechRecognition).
 * Sätze: Beispielsätze der Vokabeln (A1–B1) und Dialogzeilen. Verglichen wird Wort für Wort (großzügig bei Akzenten/Satzzeichen).
 * Fortschritt: state.stats.speaking = { tries, good } (≥ 80 % = gut).
 */
(function () {
  'use strict';
  const A = window.App;
  const { esc } = A;
  const I = window.I18N;
  const U = window.Learn.util;

  const TXT = I18N.dict({
    en: {
      how: 'Listen to the sentence, then tap 🎤 and repeat it. At least 80 % of the words must be recognised.',
      needs: 'Needs access to the microphone and speech recognition (on iPhone: Siri & Dictation must be on). Your voice is processed by your phone’s speech service, not stored by this app.',
      title: 'Say the sentence', listen: 'Listen', slow: 'Slow', next: 'Next', skip: 'Another sentence', tapMic: 'Tap to speak',
      listening: 'Listening … speak now', processing: 'One moment …',
      score: '{pct}% correct', good: 'Well spoken!', retry: 'Almost – try again.', heard: 'Heard:',
      stats: 'Tries: {tries} · good: {good}', retryBtn: 'Speak again',
      noSpeech: 'I did not hear anything. Tap again and speak a little louder.',
      denied: 'No access to the microphone or speech recognition. Allow it in your device or browser settings.',
      audio: 'No microphone found.', network: 'Speech recognition needs an internet connection.', other: 'Speech recognition did not work. Please try again.',
      unsupportedT: 'Speech recognition not available',
      unsupported: 'This browser cannot recognise speech. On iPhone it works in Safari (also as a Home Screen app); Siri and Dictation must be enabled in iOS Settings. On Android use Chrome. You can still listen to the sentences and repeat them aloud.',
      empty: 'There are no sentences to practise for this course yet.',
    },
    es: {
      how: 'Escucha la frase, luego toca 🎤 y repítela. Se debe reconocer al menos el 80 % de las palabras.',
      needs: 'Necesita acceso al micrófono y al reconocimiento de voz (en iPhone: Siri y Dictado deben estar activados). Tu voz la procesa el servicio de voz del teléfono; esta app no la guarda.',
      title: 'Di la frase', listen: 'Escuchar', slow: 'Lento', next: 'Siguiente', skip: 'Otra frase', tapMic: 'Toca para hablar',
      listening: 'Escuchando … habla ahora', processing: 'Un momento …',
      score: '{pct} % correcto', good: '¡Bien dicho!', retry: 'Casi – inténtalo de nuevo.', heard: 'Se oyó:',
      stats: 'Intentos: {tries} · buenos: {good}', retryBtn: 'Hablar de nuevo',
      noSpeech: 'No oí nada. Toca de nuevo y habla un poco más alto.',
      denied: 'Sin acceso al micrófono ni al reconocimiento de voz. Permítelo en los ajustes de tu dispositivo o navegador.',
      audio: 'No se encontró ningún micrófono.', network: 'El reconocimiento de voz necesita conexión a internet.', other: 'El reconocimiento de voz no funcionó. Inténtalo de nuevo.',
      unsupportedT: 'Reconocimiento de voz no disponible',
      unsupported: 'Este navegador no puede reconocer la voz. En iPhone funciona en Safari (también como app en la pantalla de inicio); Siri y el dictado deben estar activados en los ajustes de iOS. En Android usa Chrome. Aun así puedes escuchar las frases y repetirlas en voz alta.',
      empty: 'Todavía no hay frases para practicar en este curso.',
    },
  });
  const t = U.mk(TXT);
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const tokenRe = /[\p{L}\p{M}\p{N}]+(?:['’-][\p{L}\p{M}\p{N}]+)*/gu;
  const PASS = 80;

  let pool = null, seen = [], cur = null, rec = null, state = 'idle'; // idle | listening | done
  let dialogueAdded = false;
  const el = () => document.getElementById('learn-speaking');

  const normW = (w) => A.strip(String(w).toLowerCase().replace(/’/g, "'")).replace(/[^\p{L}\p{N}']/gu, '');
  const words = (s) => (String(s).match(tokenRe) || []).map((w) => ({ raw: w, n: normW(w) })).filter((w) => w.n);

  function buildPool() {
    const out = [];
    for (const w of window.VOCAB || []) {
      if (!w.ex || !['A1', 'A2', 'B1'].includes(w.lvl)) continue;
      const n = words(w.ex).length;
      if (n < 3 || n > 12) continue;
      out.push({ text: w.ex, tr: I.pick(w.exDe, w.exEn) || '' });
    }
    return out;
  }
  function addDialogues() {
    if (dialogueAdded || !window.Dialogues) return;
    dialogueAdded = true;
    window.Dialogues.getData().then((list) => {
      for (const d of list || []) for (const l of d.lines || []) {
        const items = l.who === 'B' ? (l.choices || []).filter((c) => c.ok) : [l];
        for (const c of items) {
          if (!c.text) continue;
          const n = words(c.text).length;
          if (n >= 2 && n <= 14) pool.push({ text: c.text, tr: U.L(c.tr) });
        }
      }
    }).catch(() => { /* ohne Dialoge weiter */ });
  }

  function pick() {
    if (!pool.length) return null;
    let tries = 0, s;
    do { s = pool[Math.floor(Math.random() * pool.length)]; tries++; } while (seen.includes(s.text) && tries < 20);
    seen.push(s.text);
    if (seen.length > Math.min(40, pool.length - 1)) seen.shift();
    return s;
  }

  function render() {
    U.head(null, false);
    if (!pool && !window.VOCAB) {
      el().innerHTML = `<div class="les-msg">…</div>`;
      A.needVocab().then(() => { if (A.currentTab() === 'lessons' && !el().classList.contains('hidden')) render(); }).catch(() => {});
      return;
    }
    if (!pool) { pool = buildPool(); addDialogues(); }
    if (!pool.length) { el().innerHTML = `<div class="les-msg">${esc(t('empty'))}</div>`; return; }
    if (!cur) cur = pick();
    state = 'idle';
    const st = A.allStats().speaking || { tries: 0, good: 0 };
    el().innerHTML = `${SR ? '' : `<div class="card sp-warn"><b>${esc(t('unsupportedT'))}</b><p>${esc(t('unsupported'))}</p></div>`}
      <div class="card sp-card">
        <div class="sp-title">${esc(t('title'))}</div>
        <p class="sp-how">${esc(t('how'))}</p>
        <div class="sp-sent" id="spSent">${esc(cur.text)}</div>
        <div class="sp-tr">${esc(cur.tr)}</div>
        <div class="sp-listen"><button type="button" class="btn small" id="spListen">🔊 ${esc(t('listen'))}</button><button type="button" class="btn small" id="spSlow">🐢 ${esc(t('slow'))}</button></div>
        ${SR ? `<button type="button" class="sp-mic" id="spMic" aria-label="${esc(t('tapMic'))}">🎤</button>
        <div class="sp-status" id="spStatus" aria-live="polite">${esc(t('tapMic'))}</div>` : ''}
        <div class="sp-result hidden" id="spResult"></div>
      </div>
      <div class="sp-actions"><button type="button" class="btn block" id="spNext">${esc(t('skip'))}</button></div>
      <p class="sp-stats" id="spStats">${esc(t('stats', { tries: st.tries, good: st.good }))}</p>
      ${SR ? `<p class="sp-needs">🎤 ${esc(t('needs'))}</p>` : ''}`;
    el().querySelector('#spListen').addEventListener('click', () => { abort(); U.speak(cur.text); });
    el().querySelector('#spSlow').addEventListener('click', () => { abort(); U.speak(cur.text, { rate: 0.6 }); });
    el().querySelector('#spNext').addEventListener('click', () => { abort(); cur = pick(); render(); });
    const mic = el().querySelector('#spMic');
    if (mic) mic.addEventListener('click', toggle);
  }

  function setStatus(msg, cls) {
    const s = el().querySelector('#spStatus');
    if (s) { s.textContent = msg; s.className = 'sp-status' + (cls ? ' ' + cls : ''); }
  }

  function abort() {
    if (rec) { try { rec.abort(); } catch (e) { /* egal */ } rec = null; }
    state = 'idle';
    const mic = el() && el().querySelector('#spMic');
    if (mic) mic.classList.remove('rec');
  }

  function toggle() {
    if (state === 'listening') { abort(); setStatus(t('tapMic')); return; }
    start();
  }

  function start() {
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) { /* egal */ }
    const r = new SR();
    rec = r;
    r.lang = window.COURSE.speech;
    r.interimResults = false;
    r.continuous = false;
    r.maxAlternatives = 3;
    let got = false;
    const mic = el().querySelector('#spMic');
    const res = el().querySelector('#spResult');
    r.onstart = () => { state = 'listening'; mic.classList.add('rec'); setStatus(t('listening'), 'live'); res.classList.add('hidden'); };
    r.onresult = (e) => {
      got = true;
      const alts = [];
      for (const rr of e.results) for (let i = 0; i < rr.length; i++) alts.push(rr[i].transcript);
      evaluate(alts);
    };
    r.onerror = (e) => {
      if (rec !== r) return;
      got = true; // Fehlermeldung statt „nichts gehört“
      const k = { 'no-speech': 'noSpeech', 'not-allowed': 'denied', 'service-not-allowed': 'denied', 'audio-capture': 'audio', network: 'network' }[e.error];
      if (e.error === 'aborted') return;
      setStatus(t(k || 'other'), 'err');
    };
    r.onend = () => {
      if (rec !== r) return;
      rec = null; state = 'idle';
      mic.classList.remove('rec');
      if (!got) setStatus(t('noSpeech'), 'err');
    };
    try { r.start(); } catch (e) { rec = null; setStatus(t('other'), 'err'); }
  }

  // Wort-für-Wort-Vergleich über die längste gemeinsame Teilfolge
  function compare(target, heard) {
    const a = target.map((w) => w.n), b = heard.map((w) => w.n);
    const dp = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
    for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) {
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
    const hit = new Array(a.length).fill(false);
    let i = 0, j = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) { hit[i] = true; i++; j++; } else if (dp[i + 1][j] >= dp[i][j + 1]) i++; else j++;
    }
    const ok = hit.filter(Boolean).length;
    return { hit, pct: a.length ? Math.round((ok / a.length) * 100) : 0 };
  }

  function evaluate(alts) {
    const target = words(cur.text);
    let best = null;
    alts.forEach((txt) => {
      const c = compare(target, words(txt));
      if (!best || c.pct > best.pct) best = { ...c, txt };
    });
    if (!best) return;
    const good = best.pct >= PASS;
    const st = A.state.stats;
    st.speaking = st.speaking || { tries: 0, good: 0 };
    st.speaking.tries++;
    if (good) st.speaking.good++;
    A.addActivity(1);
    A.state.statsUpdated = Date.now();
    A.save();
    state = 'done';
    const res = el().querySelector('#spResult');
    res.classList.remove('hidden');
    res.innerHTML = `<div class="sp-words">${target.map((w, i) => `<span class="${best.hit[i] ? 'ok' : 'bad'}">${esc(w.raw)}</span>`).join(' ')}</div>
      <div class="sp-pct ${good ? 'ok' : 'bad'}">${esc(t('score', { pct: best.pct }))} · ${esc(t(good ? 'good' : 'retry'))}</div>
      <div class="sp-heard">${esc(t('heard'))} “${esc(best.txt)}”</div>
      ${good ? `<button type="button" class="btn primary block" id="spGoNext">${esc(t('next'))}</button>` : ''}`;
    setStatus(t('retryBtn'));
    const g = res.querySelector('#spGoNext');
    if (g) g.addEventListener('click', () => { cur = pick(); render(); });
    const sp = el().querySelector('#spStats');
    if (sp) sp.textContent = t('stats', { tries: st.speaking.tries, good: st.speaking.good });
  }

  function back() { return false; }
  function stop() { abort(); }

  window.Speaking = { render, back, stop, compare, words };
  window.Learn.register('speaking', window.Speaking);
})();
