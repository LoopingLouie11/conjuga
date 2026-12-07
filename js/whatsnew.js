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
      id: 5,
      items: [
        { en: '📚 Grammar lessons are much more detailed: longer explanations with tables, common mistakes and tips – and 16 exercises per lesson.',
          es: '📚 Las lecciones de gramática son mucho más completas: explicaciones con tablas, errores frecuentes y consejos – y 16 ejercicios por lección.' },
        { en: '🆕 About 10 new grammar topics per course.', es: '🆕 Unos 8 temas de gramática nuevos.' },
        { en: '✗ Wrong answer? You now see why exactly your answer was wrong – and can review the rule right there.',
          es: '✗ ¿Respuesta incorrecta? Ahora ves por qué exactamente estaba mal – y puedes repasar la regla ahí mismo.' },
        { en: '🗂️ 8 new vocabulary packs: dating, going out, university, money, culture, driving, social media, opinions.',
          es: '🗂️ 8 paquetes nuevos de vocabulario: citas, salir de fiesta, universidad, dinero, cultura, coche, redes sociales, opiniones.' },
      ],
    },
    {
      id: 4,
      items: [
        { en: '🧹 Tidier Conjugate tab: just 📅 Today and ✨ Daily (riddle + word of the day). Group goal and “friends practised today” now live inside Today.',
          es: '🧹 Pestaña Conjugar más ordenada: solo 📅 Hoy y ✨ Diario (enigma + palabra del día). El objetivo del grupo y «amigos que practicaron hoy» ahora están dentro de Hoy.' },
        { en: '🎯 All goals in one place: Profile › Settings › Goals (daily goal, new forms and new words per day).',
          es: '🎯 Todos los objetivos en un solo lugar: Perfil › Ajustes › Objetivos (objetivo diario, formas y palabras nuevas al día).' },
        { en: '📊 Simpler Overview: pet, numbers and calendar, then Progress, Weak spots and Badges.',
          es: '📊 Resumen más sencillo: mascota, números y calendario, y luego Progreso, Puntos débiles e Insignias.' },
        { en: '🌿 New: Simple mode – only review, vocabulary cards, lessons, your pet and the ranking. Switch it on in Profile › Settings › Appearance; nothing is lost.',
          es: '🌿 Nuevo: Modo simple – solo repaso, tarjetas de vocabulario, lecciones, tu mascota y la clasificación. Actívalo en Perfil › Ajustes › Apariencia; no se pierde nada.' },
      ],
    },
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
