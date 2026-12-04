/*
 * „Was ist neu?“: nach einem Update einmalig eine kurze Liste der Neuerungen (gerätebezogen, 'conjuga:news').
 * Neue Geräte (Willkommensbildschirm noch nicht gesehen) bekommen sie nicht – für sie ist ja alles neu.
 * Neue Einträge OBEN in NEWS anfügen, mit höherer id. courses: nur für diese Kurse zeigen (sonst für alle).
 */
(function () {
  'use strict';
  const KEY = 'conjuga:news';
  const NEWS = [
    {
      id: 3,
      items: [
        { en: '❌ Mistakes are now split: wrong verb forms under Conjugate › More › Mistakes, words in Vocab › Mistakes.',
          es: '❌ Los errores ahora están separados: formas verbales en Conjugar › Más › Errores, palabras en Vocabulario › Errores.' },
        { en: '👥 Tidier friends list – pets sit on the profile pictures.',
          es: '👥 Lista de amigos más ordenada – las mascotas aparecen en las fotos de perfil.' },
      ],
    },
    {
      id: 2,
      items: [
        { en: '🔤 The “Practice” tab is now called “Conjugate” – same place, clearer name.', es: '🔤 La pestaña «Practicar» ahora se llama «Conjugar».' },
        { en: '🕵️ New: the secret word of the day – tap 🕵️ on the Conjugate tab. Fewer hints, more points – and see how your friends did.',
          es: '🕵️ Nuevo: la palabra secreta del día – toca 🕵️ en la pestaña Conjugar. Menos pistas, más puntos – y mira cómo les fue a tus amigos.' },
        { en: '🦙 New: adopt a learning pet! It grows with everything you learn, reacts to your streak and shows up in the friends ranking – Profile › Overview.',
          es: '🦙 Nuevo: ¡adopta una mascota de estudio! Crece con todo lo que aprendes, reacciona a tu racha y aparece en la clasificación de amigos – Perfil › Resumen.' },
      ],
    },
    {
      id: 1,
      items: [
        { en: '🌎 Latin American words in the vocabulary notes – e.g. el celular, la papa, el carro.', es: '', courses: ['es'] },
        { en: '✏️ Tap a word in the word list: edit it just for you, or ⚠️ report a mistake so it gets fixed for everyone.',
          es: '✏️ Toca una palabra en la lista: edítala solo para ti o ⚠️ reporta un error para que se corrija para todos.' },
        { en: '✋ “Very well” now double-checks if you got the word wrong before.',
          es: '✋ «Muy bien» ahora te pregunta antes si ya habías fallado la palabra.' },
        { en: '💬 Dialogues have more natural pauses between the lines.',
          es: '💬 Los diálogos tienen pausas más naturales entre las frases.' },
        { en: '🎤 Speak mode now explains how it works and which access it needs.',
          es: '🎤 El modo Hablar ahora explica cómo funciona y qué permisos necesita.' },
        { en: '🔠 New: text size – Profile › Settings › Appearance.',
          es: '🔠 Nuevo: tamaño del texto – Perfil › Ajustes › Apariencia.' },
        { en: '🇺🇸 New course: English for Spanish speakers – invite your Spanish-speaking friends.', es: '' },
      ],
    },
  ];
  const TXT = {
    en: { title: 'What’s new', ok: 'Got it' },
    es: { title: 'Novedades', ok: 'Entendido' },
  };
  const read = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const write = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* kein Speicher */ } };
  const latest = NEWS.reduce((m, n) => Math.max(m, n.id), 0);

  function show() {
    const seen = +read(KEY) || 0;
    if (seen >= latest) return;
    if (!read('conjuga:welcome')) { write(KEY, String(latest)); return; } // neues Gerät
    const lang = (window.I18N && I18N.lang) === 'es' ? 'es' : 'en';
    const course = (window.COURSE && COURSE.id) || 'es';
    const items = NEWS.filter((n) => n.id > seen).flatMap((n) => n.items)
      .filter((it) => (!it.courses || it.courses.includes(course)) && it[lang]);
    if (!items.length) { write(KEY, String(latest)); return; }
    const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const box = document.createElement('div');
    box.className = 'news-overlay';
    box.innerHTML = `<div class="news-card" role="dialog" aria-modal="true" aria-labelledby="newsTitle">
      <h2 id="newsTitle">✨ ${esc(TXT[lang].title)}</h2>
      <ul>${items.map((it) => `<li>${esc(it[lang])}</li>`).join('')}</ul>
      <button type="button" class="btn primary block" id="newsOk">${esc(TXT[lang].ok)}</button></div>`;
    document.body.appendChild(box);
    requestAnimationFrame(() => box.classList.add('show'));
    const close = () => { write(KEY, String(latest)); box.classList.remove('show'); setTimeout(() => box.remove(), 250); };
    box.querySelector('#newsOk').addEventListener('click', close);
    box.addEventListener('click', (e) => { if (e.target === box) close(); });
  }

  window.WhatsNew = { show, NEWS };
  if (document.readyState === 'complete') setTimeout(show, 1200);
  else window.addEventListener('load', () => setTimeout(show, 1200));
})();
