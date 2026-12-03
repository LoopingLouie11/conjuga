/*
 * English conjugation engine (US, for Spanish speakers).
 * Regular formation + spelling rules (-s/-es/-ies, -ing with e-drop, ie → ying, consonant doubling,
 * -ed/-d/-ied) + irregular past/participle from the verb database.
 * Phrasal verbs ("get up") = head verb conjugated, particle appended to every form.
 * Grammar keys: see the legend at the top of js/en/verbs.js.
 * Forms contain no subject pronoun ("speaks", "am speaking", "has spoken", "will speak").
 */
(function (root) {
  'use strict';

  const PERSONS = ['I', 'you', 'he/she/it', 'we', 'you (pl.)', 'they'];
  const PERSONS_SHORT = ['I', 'you', 'he/she', 'we', 'you all', 'they'];
  const IMP_PERSONS = [null, 'you', null, 'we', 'you (pl.)', null];
  const SHORT_IMP = [null, 'you', null, 'we', 'you all', null];

  const TENSES = [
    { id: 'presentSimple', name: 'Present simple', short: 'Present', en: 'presente simple (hábitos, hechos)', mood: 'Present' },
    { id: 'presentContinuous', name: 'Present continuous', short: 'Pres. cont.', en: 'presente continuo (está ocurriendo ahora)', mood: 'Present' },
    { id: 'presentPerfect', name: 'Present perfect', short: 'Pres. perfect', en: 'pretérito perfecto (have + participio)', mood: 'Present' },
    { id: 'pastSimple', name: 'Past simple', short: 'Past', en: 'pasado simple (acción terminada)', mood: 'Past' },
    { id: 'pastContinuous', name: 'Past continuous', short: 'Past cont.', en: 'pasado continuo (estaba …ando)', mood: 'Past' },
    { id: 'pastPerfect', name: 'Past perfect', short: 'Past perfect', en: 'pluscuamperfecto (había …ado)', mood: 'Past' },
    { id: 'future', name: 'Future (will)', short: 'Future', en: 'futuro con will (decisiones, predicciones)', mood: 'Future' },
    { id: 'goingTo', name: 'Future (going to)', short: 'Going to', en: 'futuro con going to (planes, evidencias)', mood: 'Future' },
    { id: 'conditional', name: 'Conditional (would)', short: 'Conditional', en: 'condicional (haría)', mood: 'Conditional' },
    { id: 'conditionalPerfect', name: 'Conditional perfect', short: 'Cond. perfect', en: 'condicional perfecto (habría hecho)', mood: 'Conditional' },
    { id: 'imperative', name: 'Imperative', short: 'Imperative', en: 'imperativo afirmativo (¡habla!)', mood: 'Imperative' },
    { id: 'imperativeNegative', name: 'Negative imperative', short: 'Negative', en: 'imperativo negativo (¡no hables!)', mood: 'Imperative' },
  ];

  const COMPOUND = ['presentContinuous', 'presentPerfect', 'pastContinuous', 'pastPerfect', 'future', 'goingTo', 'conditional', 'conditionalPerfect'];

  const BE_PRES = ['am', 'are', 'is', 'are', 'are', 'are'];
  const BE_PAST = ['was', 'were', 'was', 'were', 'were', 'were'];
  const P6 = [0, 1, 2, 3, 4, 5];
  const PARTICLES = ['up', 'down', 'out', 'in', 'on', 'off', 'back', 'away', 'over', 'around', 'for', 'after', 'at', 'about'];
  const GRAMMAR_KEYS = ['past', 'pp', 'pres', 'pastF'];

  // ——— helpers ———
  function stripAccents(s) {
    return s.normalize('NFD').replace(/[̀-ͯ]/g, '').normalize('NFC')
      .replace(/[’‘`´']/g, '').toLowerCase();
  }

  const VOWEL = /[aeiou]/;

  // one-syllable CVC verb (stop, sit, plan, wrap, quit) doubles its last consonant
  function autoDouble(b) {
    const w = b.replace(/qu/g, 'q'); // u after q is a consonant: quit → q-i-t
    if (!/[^aeiou][aeiou][^aeiouwxy]$/.test(w)) return false;
    const stem = w.replace(/[^aeiou]e$/, ''); // silent e is not relevant here (word ends in consonant)
    const groups = stem.match(/[aeiou]+|(?!^)y/g) || [];
    return groups.length === 1;
  }

  function doubles(b, def, naive) {
    if (naive) return false;
    if (def && def.dbl) return true;
    return autoDouble(b);
  }

  function sForm(b) {
    if (/(s|x|z|ch|sh)$/.test(b) || /[^aeiou]o$/.test(b)) return b + 'es';
    if (/[^aeiou]y$/.test(b)) return b.slice(0, -1) + 'ies';
    return b + 's';
  }

  function ingForm(b, dbl) {
    if (/ie$/.test(b)) return b.slice(0, -2) + 'ying';
    if (/[^eoy]e$/.test(b)) return b.slice(0, -1) + 'ing';
    if (dbl) return b + b.slice(-1) + 'ing';
    if (/[aeiou]c$/.test(b) && /(ic)$/.test(b) && b.length > 4) return b + 'king'; // panic, picnic
    return b + 'ing';
  }

  function edForm(b, dbl) {
    if (/e$/.test(b)) return b + 'd';
    if (/[^aeiou]y$/.test(b)) return b.slice(0, -1) + 'ied';
    if (dbl) return b + b.slice(-1) + 'ed';
    if (/ic$/.test(b) && b.length > 4) return b + 'ked';
    return b + 'ed';
  }

  // data of the head verb merged with own keys (phrasal verbs inherit from the head)
  function resolveDef(inf, db) {
    const words = inf.split(' ');
    const head = words[0];
    const particle = words.length > 1 ? words.slice(1).join(' ') : '';
    const def = db[inf] || null;
    let grammar = def || {};
    if (particle && db[head]) {
      const { en, ...hg } = db[head];
      grammar = Object.assign({}, hg, def || {});
    }
    return { def, grammar, head, particle };
  }

  // regular/irregular form set of the head verb
  function formsOf(head, g, naive) {
    const dbl = doubles(head, g, naive);
    const irr = !naive;
    const reg = edForm(head, dbl);
    const past = (irr && g.past) || reg;
    const pp = (irr && (g.pp || g.past)) || reg;
    return {
      dbl,
      s: (irr && g.s) || (naive ? head + 's' : sForm(head)),
      ing: (irr && g.ing) || (naive ? head + 'ing' : ingForm(head, dbl)),
      past: naive ? head + 'ed' : past,
      pp: naive ? head + 'ed' : pp,
      past2: irr && g.past2 ? g.past2 : null,
      pp2: irr && (g.pp2 || (g.past2 && !g.pp ? g.past2 : null)) ? (g.pp2 || g.past2) : null,
      pres: irr && g.pres ? g.pres : null,
      pastF: irr && g.pastF ? g.pastF : null,
    };
  }

  function build(head, g, naive) {
    const f = formsOf(head, g, naive);
    const t = {};
    const alt = {};
    const addAlt = (tense, i, x) => {
      if (!alt[tense]) alt[tense] = P6.map(() => []);
      if (x && !alt[tense][i].includes(x)) alt[tense][i].push(x);
    };
    const bePres = BE_PRES, bePast = BE_PAST;
    const hv = (i) => (i === 2 ? 'has' : 'have');

    t.presentSimple = P6.map((i) => (f.pres ? f.pres[i] : i === 2 ? f.s : head));
    t.presentContinuous = P6.map((i) => bePres[i] + ' ' + f.ing);
    t.presentPerfect = P6.map((i) => hv(i) + ' ' + f.pp);
    t.pastSimple = P6.map((i) => (f.pastF ? f.pastF[i] : f.past));
    t.pastContinuous = P6.map((i) => bePast[i] + ' ' + f.ing);
    t.pastPerfect = P6.map(() => 'had ' + f.pp);
    t.future = P6.map(() => 'will ' + head);
    t.goingTo = P6.map((i) => bePres[i] + ' going to ' + head);
    t.conditional = P6.map(() => 'would ' + head);
    t.conditionalPerfect = P6.map(() => 'would have ' + f.pp);
    t.imperative = [null, head, null, "let's " + head, head, null];
    t.imperativeNegative = [null, "don't " + head, null, "let's not " + head, "don't " + head, null];

    // alternatives: second past / participle, long imperative forms
    P6.forEach((i) => {
      if (f.past2) addAlt('pastSimple', i, f.past2);
      if (f.pp2) {
        addAlt('presentPerfect', i, hv(i) + ' ' + f.pp2);
        addAlt('pastPerfect', i, 'had ' + f.pp2);
        addAlt('conditionalPerfect', i, 'would have ' + f.pp2);
      }
    });
    [1, 4].forEach((i) => addAlt('imperativeNegative', i, 'do not ' + head));
    addAlt('imperative', 3, 'let us ' + head);
    addAlt('imperativeNegative', 3, 'let us not ' + head);
    return { tenses: t, alternatives: alt, participio: f.pp, gerundio: f.ing };
  }

  function addParticle(res, particle) {
    if (!particle) return res;
    const add = (x) => (x == null ? x : x + ' ' + particle);
    const tenses = {};
    for (const k of Object.keys(res.tenses)) tenses[k] = res.tenses[k].map(add);
    const alternatives = {};
    for (const k of Object.keys(res.alternatives)) alternatives[k] = res.alternatives[k].map((l) => l.map(add));
    return { tenses, alternatives, participio: add(res.participio), gerundio: add(res.gerundio) };
  }

  function isIrregular(inf, db) {
    db = db || {};
    inf = normInf(inf);
    const { grammar } = resolveDef(inf, db);
    return GRAMMAR_KEYS.some((k) => grammar[k]);
  }

  function normInf(s) {
    return String(s).trim().toLowerCase().replace(/[’‘`´]/g, "'").replace(/\s+/g, ' ');
  }

  function isInfinitive(s) {
    const x = normInf(s);
    const m = x.match(/^([a-z]{2,})(?: ([a-z]+))?$/);
    if (!m) return false;
    return !m[2] || PARTICLES.includes(m[2]);
  }

  function grammarOf(inf, db) {
    db = db || {};
    inf = normInf(inf);
    const { grammar, head, particle } = resolveDef(inf, db);
    const f = formsOf(head, grammar, false);
    // computed forms are attached so that the groups can test them
    const g = Object.assign({}, grammar, {
      dbl: f.dbl, P: f.past, PP: f.pp, S: f.s, ING: f.ing, phrasal: !!particle,
    });
    return { g, base: head, reflexive: false, cls: GRAMMAR_KEYS.some((k) => grammar[k]) ? 'irregular' : 'regular' };
  }

  // opts.naive: plain regular pattern (-s, -ing, -ed) without spelling rules and irregulars
  function conjugate(inf, db, opts) {
    db = db || {};
    inf = normInf(inf);
    if (!isInfinitive(inf)) return null;
    const naive = !!(opts && opts.naive);
    const { def, grammar, head, particle } = resolveDef(inf, db);
    const r = addParticle(build(head, grammar, naive), particle);
    return {
      inf,
      en: def ? def.en : null,
      known: !!def,
      reflexive: false,
      irregular: isIrregular(inf, db),
      participio: r.participio,
      gerundio: r.gerundio,
      tenses: r.tenses,
      alternatives: r.alternatives,
    };
  }

  const api = {
    PERSONS, PERSONS_SHORT, IMP_PERSONS, SHORT_IMP, TENSES,
    DEFAULT_PERSONS: [0, 1, 2, 3, 5],
    DEFAULT_TENSES: ['presentSimple', 'pastSimple', 'presentPerfect'],
    COMPOUND,
    IMP_TENSES: ['imperative', 'imperativeNegative'],
    MODEL_VERBS: ['work', 'study', 'stop'],
    ACCENT_KEYS: [],
    PLACEHOLDER: { reflexive: 'I … / you … / he …', negImp: "don't …" },
    LOCALE: 'en-US',
    conjugate, isInfinitive, isIrregular, stripAccents, grammarOf,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Conj = api;
})(typeof self !== 'undefined' ? self : this);
