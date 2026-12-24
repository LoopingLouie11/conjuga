/*
 * Lern-Haustier: Auswahl (Goldfisch, Lama, Papagei, Faultier, Krake) + Name liegen im Server-Profil (PUT /api/profile { pet: { kind, name } }),
 * damit Freunde es in der Rangliste sehen. Wachstum = Summe von summary.total über alle Kurse (aus /api/friends), Stimmung aus dem
 * letzten Lerntag (summary.days) über alle Kurse. Für den aktuellen Kurs wird bei der eigenen Karte der lokale Stand eingesetzt.
 * Karte „Your pet“ oben in Profil › Overview (js/stats-view.js); kleines Tier + Name in der Rangliste (js/social.js).
 */
(function () {
  'use strict';
  const A = window.App, COURSE = window.COURSE, I18N = window.I18N, Sync = window.Sync;
  const { esc, $ } = A;
  const STR = I18N.dict({
    en: {
      yours: 'Your pet', adopt: 'Adopt a learning pet!', adoptHint: 'It grows with everything you learn, in every course – and your friends can see it.', change: 'Change',
      choose: 'Choose your pet', namePh: 'Give it a name', save: 'Save', cancel: 'Cancel', remove: 'Remove pet', removeAsk: 'Really remove your pet?',
      level: 'Level {n}', toNext: '{n} points to level {m}', maxed: '{xp} points', baby: 'Baby', young: 'Young', grown: 'Grown-up', legend: 'Legend', mythic: 'Mythic', cosmic: 'Cosmic', eternal: 'Eternal',
      howT: 'How does {name} grow?',
      how: [
        '⭐ Every answer is 1 point – in all your courses: conjugating, vocabulary cards, lessons, reading, dialogues, speaking, races and the secret word.',
        '📈 Levels: 30, 80, 150, 250, 400 … points. Baby (level 1–2) → Young (3–5) → Grown-up (6–9) → Legend (10–14) → Mythic (15–19) → Cosmic (20–29) → Eternal (30+).',
        '🎀 Unlocks: bow at level 3, 🕶️ sunglasses at 5, 🎩 top hat at 8, 👑 crown at 12, 🎓 graduation cap at 15, ✨ halo at 20, 🧙 wizard hat at 25, 🌟 star crown at 30.',
        '😊 Mood: learned today → happy · yesterday → content · 2–3 days → sad · 4+ days → asleep. Points are never lost – one answer wakes it up.',
      ],
      signIn: 'Sign in to adopt a learning pet – it grows with your progress and your friends can see it.', signInBtn: 'Sign in', fail: 'Could not load your pet.', saveFail: 'Could not save: {msg}',
    },
    es: {
      yours: 'Tu mascota', adopt: '¡Adopta una mascota de estudio!', adoptHint: 'Crece con todo lo que aprendes, en todos los cursos – y tus amigos la ven.', change: 'Cambiar',
      choose: 'Elige tu mascota', namePh: 'Ponle un nombre', save: 'Guardar', cancel: 'Cancelar', remove: 'Quitar mascota', removeAsk: '¿Seguro que quieres quitar tu mascota?',
      level: 'Nivel {n}', toNext: '{n} puntos para el nivel {m}', maxed: '{xp} puntos', baby: 'Cría', young: 'Joven', grown: 'Adulto', legend: 'Leyenda', mythic: 'Mítico', cosmic: 'Cósmico', eternal: 'Eterno',
      howT: '¿Cómo crece {name}?',
      how: [
        '⭐ Cada respuesta vale 1 punto – en todos tus cursos: conjugar, tarjetas de vocabulario, lecciones, lecturas, diálogos, hablar, carreras y la palabra secreta.',
        '📈 Niveles: 30, 80, 150, 250, 400 … puntos. Cría (nivel 1–2) → Joven (3–5) → Adulto (6–9) → Leyenda (10–14) → Mítico (15–19) → Cósmico (20–29) → Eterno (30+).',
        '🎀 Desbloqueos: lazo en el nivel 3, 🕶️ gafas de sol en el 5, 🎩 sombrero de copa en el 8, 👑 corona en el 12, 🎓 birrete en el 15, ✨ aureola en el 20, 🧙 sombrero de mago en el 25, 🌟 corona de estrellas en el 30.',
        '😊 Ánimo: aprendiste hoy → feliz · ayer → contenta · 2–3 días → triste · 4+ días → dormida. Los puntos nunca se pierden – una respuesta la despierta.',
      ],
      signIn: 'Inicia sesión para adoptar una mascota de estudio – crece con tu progreso y tus amigos la ven.', signInBtn: 'Iniciar sesión', fail: 'No se pudo cargar tu mascota.', saveFail: 'No se pudo guardar: {msg}',
    },
  });
  const f = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v && v[k] != null ? v[k] : m));
  const ES = I18N.lang === 'es';
  const KINDS = ['goldfish', 'llama', 'parrot', 'sloth', 'octopus'];
  // Erklärung, wie das Haustier Punkte bekommt (aufklappbar)
  const howHtml = (name) => `<details class="pet-how"><summary>ℹ️ ${esc(f(STR.howT, { name: name || (ES ? 'tu mascota' : 'your pet') }))}</summary><ul>${STR.how.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></details>`;
  const EMOJI = { goldfish: '🐠', llama: '🦙', parrot: '🦜', sloth: '🦥', octopus: '🐙' };
  const NAME = ES ? { goldfish: 'Pez dorado', llama: 'Llama', parrot: 'Loro', sloth: 'Perezoso', octopus: 'Pulpo' }
    : { goldfish: 'Goldfish', llama: 'Llama', parrot: 'Parrot', sloth: 'Sloth', octopus: 'Octopus' };
  const THRESH = [0, 30, 80, 150, 250, 400, 600, 850, 1150, 1500, 2000, 2600, 3300];
  const need = (lvl) => (lvl <= THRESH.length ? THRESH[lvl - 1] : THRESH[THRESH.length - 1] + (lvl - THRESH.length) * 800); // XP, ab der Stufe lvl beginnt
  function levelOf(xp) {
    let lvl = 1;
    while (xp >= need(lvl + 1)) lvl++;
    const a = need(lvl), b = need(lvl + 1);
    return { lvl, xp, from: a, to: b, pct: Math.round(((xp - a) / (b - a)) * 100) };
  }
  // Stufen und Freischaltungen (die Punktgrenzen der Level oben bleiben unverändert – niemand verliert ein Level)
  const stageOf = (lvl) => (lvl >= 30 ? 'eternal' : lvl >= 20 ? 'cosmic' : lvl >= 15 ? 'mythic' : lvl >= 10 ? 'legend' : lvl >= 6 ? 'grown' : lvl >= 3 ? 'young' : 'baby');
  const accessoryOf = (lvl) => (lvl >= 30 ? '🌟' : lvl >= 25 ? '🧙' : lvl >= 20 ? '✨' : lvl >= 15 ? '🎓' : lvl >= 12 ? '👑' : lvl >= 8 ? '🎩' : lvl >= 5 ? '🕶️' : lvl >= 3 ? '🎀' : '');
  // Gezeichnete Tiere (js/pet-art.js); Accessoire-Emoji → Zeichnung
  const ACC_ID = { '🎀': 'bow', '🕶️': 'shades', '🎩': 'tophat', '👑': 'crown', '🎓': 'gradcap', '✨': 'halo', '🧙': 'wizard', '🌟': 'starcrown' };
  const art = (kind, mood, acc) => (window.PetArt ? PetArt.svg(kind, { mood, acc: ACC_ID[acc] || null }) : EMOJI[kind]);

  const LINES = {
    en: {
      happy: {
        goldfish: ['{n} is doing happy little laps', '{n} blows a proud bubble'],
        llama: ['{n} is prancing around the pasture', '{n} hums a little tune'],
        parrot: ['{n} is chattering away happily', '{n} sings your name – almost'],
        sloth: ['{n} moved! Fast! For a sloth!', '{n} is smiling in slow motion'],
        octopus: ['{n} is juggling with all eight arms', '{n} did a happy cartwheel'],
      },
      content: {
        goldfish: ['{n} swims relaxed circles', '{n} is blowing lazy bubbles'],
        llama: ['{n} is chewing happily', '{n} gives you a calm look'],
        parrot: ['{n} preens its feathers', '{n} whistles quietly'],
        sloth: ['{n} is hanging out. As usual.', '{n} is enjoying a leaf'],
        octopus: ['{n} is tidying its little cave', '{n} waves one arm at you'],
      },
      sad: {
        goldfish: ['{n} misses you – the bowl feels empty', '{n} stares at the glass, waiting'],
        llama: ['{n} misses you and sighs', '{n} looks at the gate. No you yet.'],
        parrot: ['{n} misses you – so quiet today', '{n} keeps repeating “where are you?”'],
        sloth: ['{n} misses you, very slowly', '{n} sighs. In slow motion.'],
        octopus: ['{n} misses you – all eight arms droop', '{n} hides in the cave, waiting for you'],
      },
      asleep: {
        goldfish: ['{n} is asleep. Wake it with a lesson!', 'Shh – {n} is dreaming of bubbles'],
        llama: ['{n} is snoring in the straw', 'Shh – {n} fell asleep waiting'],
        parrot: ['{n} sleeps with its head under a wing', 'Shh – {n} has gone quiet'],
        sloth: ['{n} sleeps. Nothing new there.', 'Zzz – {n} is dreaming of leaves'],
        octopus: ['{n} curled up and fell asleep', 'Shh – {n} is dreaming in the deep'],
      },
    },
    es: {
      happy: {
        goldfish: ['{n} da vueltitas felices', '{n} suelta una burbuja orgullosa'],
        llama: ['{n} salta por el prado', '{n} tararea una cancioncita'],
        parrot: ['{n} charla muy contento', '{n} canta tu nombre… casi'],
        sloth: ['¡{n} se movió! ¡Rápido! ¡Para un perezoso!', '{n} sonríe en cámara lenta'],
        octopus: ['{n} hace malabares con sus ocho brazos', '{n} dio una voltereta de alegría'],
      },
      content: {
        goldfish: ['{n} nada tranquilo en círculos', '{n} suelta burbujas perezosas'],
        llama: ['{n} mastica feliz', '{n} te mira con calma'],
        parrot: ['{n} se arregla las plumas', '{n} silba bajito'],
        sloth: ['{n} cuelga por ahí. Como siempre.', '{n} disfruta de una hoja'],
        octopus: ['{n} ordena su cuevita', '{n} te saluda con un brazo'],
      },
      sad: {
        goldfish: ['{n} te echa de menos – la pecera se siente vacía', '{n} mira el cristal y espera'],
        llama: ['{n} te echa de menos y suspira', '{n} mira la puerta. Tú aún no.'],
        parrot: ['{n} te echa de menos – hoy hay mucho silencio', '{n} repite «¿dónde estás?»'],
        sloth: ['{n} te echa de menos, muy despacio', '{n} suspira. En cámara lenta.'],
        octopus: ['{n} te echa de menos – los ocho brazos caídos', '{n} se esconde en la cueva esperándote'],
      },
      asleep: {
        goldfish: ['{n} duerme. ¡Despiértalo con una lección!', 'Shh – {n} sueña con burbujas'],
        llama: ['{n} ronca en la paja', 'Shh – {n} se durmió esperando'],
        parrot: ['{n} duerme con la cabeza bajo el ala', 'Shh – {n} se quedó callado'],
        sloth: ['{n} duerme. Nada nuevo.', 'Zzz – {n} sueña con hojas'],
        octopus: ['{n} se hizo un ovillo y se durmió', 'Shh – {n} sueña en lo profundo'],
      },
    },
  }[ES ? 'es' : 'en'];

  const parseDay = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d).getTime(); };
  // Punkte + letzter Lerntag aus den Kurz-Statistiken der Kurse eines Eintrags aus /api/friends (own: aktueller Kurs lokal)
  function figures(entry, own) {
    const courses = { ...(entry && entry.courses ? entry.courses : {}) };
    if (own) {
      const days = A.allStats().days || {};
      courses[COURSE.id] = { total: Object.values(days).reduce((a, b) => a + b, 0), days };
    }
    let xp = 0, last = '';
    for (const s of Object.values(courses)) {
      xp += s.total || 0;
      for (const [k, n] of Object.entries(s.days || {})) if (n > 0 && k > last) last = k;
    }
    const ago = last ? Math.round((A.startOfDay() - parseDay(last)) / 864e5) : 99;
    return { xp, ago };
  }
  const moodOf = (ago) => (ago <= 0 ? 'happy' : ago === 1 ? 'content' : ago <= 3 ? 'sad' : 'asleep');
  function view(pet, fig) {
    const L = levelOf(fig.xp), mood = moodOf(fig.ago);
    return { ...L, mood, stage: stageOf(L.lvl), acc: accessoryOf(L.lvl), emoji: EMOJI[pet.kind] };
  }
  const line = (pet, mood) => {
    const list = LINES[mood][pet.kind];
    let h = 0;
    for (const ch of A.dayKey() + pet.name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return f(list[h % list.length], { n: pet.name });
  };
  const STAGE = { baby: STR.baby, young: STR.young, grown: STR.grown, legend: STR.legend, mythic: STR.mythic, cosmic: STR.cosmic, eternal: STR.eternal };

  // ——— Kleines Tier für die Rangliste ———
  function badge(fr) {
    if (!fr || !fr.pet || !EMOJI[fr.pet.kind]) return '';
    const v = view(fr.pet, figures(fr, !!fr.me));
    return `<span class="pet-mini ${v.mood}" title="${esc(fr.pet.name)} · ${esc(f(STR.level, { n: v.lvl }))}"><span class="pet-mini-e">${art(fr.pet.kind, v.mood, v.acc)}</span><i>${esc(fr.pet.name)}</i></span>`;
  }

  // Für die Rangliste: kleines Bild (Blase am Profilbild) + Name, oder null
  function parts(fr) {
    if (!fr || !fr.pet || !EMOJI[fr.pet.kind]) return null;
    const v = view(fr.pet, figures(fr, !!fr.me));
    return { svg: art(fr.pet.kind, v.mood, v.acc), name: fr.pet.name, mood: v.mood,
      title: `${fr.pet.name} · ${NAME[fr.pet.kind]} · ${f(STR.level, { n: v.lvl })}` };
  }

  // ——— Karte im Profil ———
  let me = null;
  const S = () => window.Social;
  async function load() {
    const [m, list] = await Promise.all([Sync.request('me'), S().loadFriends(true)]);
    me = m;
    return (list || []).find((x) => x.me) || { courses: {} };
  }
  function bigHtml(pet, v) {
    return `<div class="pet-stage ${v.stage} ${v.mood}"><span class="pet-body" aria-hidden="true">${art(pet.kind, v.mood, v.acc)}</span></div>`;
  }
  function pickerHtml(cur) {
    const kind = cur ? cur.kind : 'llama';
    return `<div class="pet-pick"><div class="pet-pick-t">${esc(STR.choose)}</div>
      <div class="pet-kinds" role="radiogroup">${KINDS.map((k) => `<button type="button" class="pet-kind${k === kind ? ' on' : ''}" role="radio" aria-checked="${k === kind}" data-kind="${k}"><span>${art(k, 'happy', '')}</span><small>${esc(NAME[k])}</small></button>`).join('')}</div>
      <input class="answer" id="petName" type="text" maxlength="20" autocomplete="off" placeholder="${esc(STR.namePh)}" aria-label="${esc(STR.namePh)}" value="${esc(cur ? cur.name : '')}">
      <div class="pet-btns"><button type="button" class="btn primary" id="petSave">${esc(STR.save)}</button>${cur ? `<button type="button" class="btn ghost" id="petCancel">${esc(STR.cancel)}</button><button type="button" class="btn ghost danger-text" id="petRemove">${esc(STR.remove)}</button>` : ''}</div>
      <div class="sync-err hidden" id="petErr"></div></div>`;
  }
  async function putPet(pet) {
    const prof = await Sync.request('profile', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pet }) });
    if (S().me() && S().me().profile) S().me().profile.pet = prof.pet;
    return prof;
  }
  async function render(editing) {
    const el = $('#petCard');
    if (!el) return;
    if (!Sync.load()) {
      el.innerHTML = `<div class="pet-top"><span class="pet-empty-e">🐾</span><div><b>${esc(STR.adopt)}</b><p class="hint">${esc(STR.signIn)}</p></div></div><button type="button" class="btn small" id="petSignIn">${esc(STR.signInBtn)}</button>`;
      el.querySelector('#petSignIn').addEventListener('click', () => A.openProfile('settings', '#accountTitle'));
      return;
    }
    let mine;
    try { mine = await load(); } catch (e) { el.innerHTML = `<p class="hint">${esc(STR.fail)}</p>`; return; }
    const pet = mine.pet && EMOJI[mine.pet.kind] ? mine.pet : null;
    if (!pet || editing) {
      el.innerHTML = `${pet ? '' : `<div class="pet-top"><span class="pet-empty-e">🐾</span><div><b>${esc(STR.adopt)}</b><p class="hint">${esc(STR.adoptHint)}</p></div></div>`}${pickerHtml(pet)}${pet ? '' : howHtml('')}`;
      let kind = pet ? pet.kind : 'llama';
      el.querySelectorAll('.pet-kind').forEach((b) => b.addEventListener('click', () => {
        kind = b.dataset.kind;
        el.querySelectorAll('.pet-kind').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b); });
      }));
      el.querySelector('#petCancel')?.addEventListener('click', () => render(false));
      el.querySelector('#petRemove')?.addEventListener('click', async () => { if (confirm(STR.removeAsk)) { try { await putPet(null); } catch (e) { /* bleibt */ } render(false); } });
      el.querySelector('#petSave').addEventListener('click', async () => {
        const name = el.querySelector('#petName').value.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 20) || NAME[kind];
        try { await putPet({ kind, name }); render(false); } catch (e) { const er = el.querySelector('#petErr'); er.textContent = f(STR.saveFail, { msg: e.message }); er.classList.remove('hidden'); }
      });
      return;
    }
    const v = view(pet, figures(mine, true));
    el.innerHTML = `<div class="pet-top">${bigHtml(pet, v)}
      <div class="pet-info"><div class="pet-tag">${esc(STR.yours)}</div><div class="pet-name">${esc(pet.name)}</div>
        <div class="pet-lvl"><b>${esc(f(STR.level, { n: v.lvl }))}</b> · ${esc(STAGE[v.stage])}</div></div>
      <button type="button" class="btn small" id="petChange">${esc(STR.change)}</button></div>
      <div class="pet-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${v.pct}"><i style="width:${v.pct}%"></i></div>
      <div class="pet-next">${esc(f(STR.toNext, { n: v.to - v.xp, m: v.lvl + 1 }))}</div>
      <p class="pet-mood">${esc(line(pet, v.mood))}</p>${howHtml(pet.name)}`;
    el.querySelector('#petChange').addEventListener('click', () => render(true));
  }
  const html = () => '<div class="card pet-card" id="petCard"></div>';
  window.Pet = { html, bind() { render(false); }, badge, parts, levelOf, moodOf, stageOf, accessoryOf, figures, KINDS };
})();
