/*
 * French conjugation engine.
 * Regular patterns (1st group -er, 2nd group -ir with -iss-, regular -re) plus spelling rules
 * (-cer/-ger, e→è, é→è, -eler/-eter doubling, -yer), common 3rd-group patterns (-enir, -prendre,
 * -mettre, -ttre, -cevoir, -indre, -uire, -aître, -crire, -vrir/-frir, -courir) and per-verb keys
 * for the real irregulars (see the legend in js/fr/verbs.js).
 */
(function (root) {
  'use strict';

  const PERSONS = ["je/j'", 'tu', 'il/elle/on', 'nous', 'vous', 'ils/elles'];
  const PERSONS_SHORT = ['je', 'tu', 'il', 'nous', 'vous', 'ils'];
  const IMP_PERSONS = [null, 'tu', null, 'nous', 'vous', null];
  const SHORT_IMP = [null, 'tu', null, 'nous', 'vous', null];
  const DEFAULT_PERSONS = [0, 1, 2, 3, 4, 5];
  const REFL = ['me', 'te', 'se', 'nous', 'vous', 'se'];
  const IMP_REFL = [null, 'toi', null, 'nous', 'vous', null];
  const IMP_REFL_NEG = [null, 'te', null, 'nous', 'vous', null];

  const TENSES = [
    { id: 'present', name: 'Présent', short: 'Présent', en: 'present', mood: 'Indicatif' },
    { id: 'passeCompose', name: 'Passé composé', short: 'Passé composé', en: 'perfect / completed past', mood: 'Indicatif' },
    { id: 'imparfait', name: 'Imparfait', short: 'Imparfait', en: 'imperfect (ongoing or habitual past)', mood: 'Indicatif' },
    { id: 'plusQueParfait', name: 'Plus-que-parfait', short: 'Plus-que-parf.', en: 'past perfect (had done)', mood: 'Indicatif' },
    { id: 'passeSimple', name: 'Passé simple', short: 'Passé simple', en: 'simple past (literary)', mood: 'Indicatif' },
    { id: 'futur', name: 'Futur simple', short: 'Futur', en: 'future (will do)', mood: 'Indicatif' },
    { id: 'futurAnterieur', name: 'Futur antérieur', short: 'Futur antér.', en: 'future perfect (will have done)', mood: 'Indicatif' },
    { id: 'conditionnel', name: 'Conditionnel présent', short: 'Présent', en: 'conditional (would do)', mood: 'Conditionnel' },
    { id: 'conditionnelPasse', name: 'Conditionnel passé', short: 'Passé', en: 'conditional perfect (would have done)', mood: 'Conditionnel' },
    { id: 'subjonctif', name: 'Subjonctif présent', short: 'Présent', en: 'present subjunctive', mood: 'Subjonctif' },
    { id: 'subjonctifPasse', name: 'Subjonctif passé', short: 'Passé', en: 'past subjunctive', mood: 'Subjonctif' },
    { id: 'imperatif', name: 'Impératif', short: 'Affirmatif', en: 'command', mood: 'Impératif' },
    { id: 'imperatifNegatif', name: 'Impératif négatif', short: 'Négatif', en: 'negative command', mood: 'Impératif' },
  ];
  const DEFAULT_TENSES = ['present', 'passeCompose', 'imparfait'];
  const COMPOUND = ['passeCompose', 'plusQueParfait', 'futurAnterieur', 'conditionnelPasse', 'subjonctifPasse'];
  const IMP_TENSES = ['imperatif', 'imperatifNegatif'];
  const SIMPLE = ['present', 'imparfait', 'passeSimple', 'futur', 'conditionnel', 'subjonctif'];
  const MODEL_VERBS = ['parler', 'finir', 'vendre'];
  const ACCENT_KEYS = ['é', 'è', 'ê', 'à', 'â', 'ç', 'î', 'ï', 'ô', 'û', 'ù', 'ë', 'œ'];
  const PLACEHOLDER = { reflexive: 'me / te / se …', negImp: 'ne … pas' };
  const LOCALE = 'fr-FR';

  const AUX = {
    avoir: {
      passeCompose: ['ai', 'as', 'a', 'avons', 'avez', 'ont'],
      plusQueParfait: ['avais', 'avais', 'avait', 'avions', 'aviez', 'avaient'],
      futurAnterieur: ['aurai', 'auras', 'aura', 'aurons', 'aurez', 'auront'],
      conditionnelPasse: ['aurais', 'aurais', 'aurait', 'aurions', 'auriez', 'auraient'],
      subjonctifPasse: ['aie', 'aies', 'ait', 'ayons', 'ayez', 'aient'],
    },
    etre: {
      passeCompose: ['suis', 'es', 'est', 'sommes', 'êtes', 'sont'],
      plusQueParfait: ['étais', 'étais', 'était', 'étions', 'étiez', 'étaient'],
      futurAnterieur: ['serai', 'seras', 'sera', 'serons', 'serez', 'seront'],
      conditionnelPasse: ['serais', 'serais', 'serait', 'serions', 'seriez', 'seraient'],
      subjonctifPasse: ['sois', 'sois', 'soit', 'soyons', 'soyez', 'soient'],
    },
  };

  const END = {
    imparfait: ['ais', 'ais', 'ait', 'ions', 'iez', 'aient'],
    futur: ['ai', 'as', 'a', 'ons', 'ez', 'ont'],
    conditionnel: ['ais', 'ais', 'ait', 'ions', 'iez', 'aient'],
    subjonctif: ['e', 'es', 'e', 'ions', 'iez', 'ent'],
    erPasseSimple: ['ai', 'as', 'a', 'âmes', 'âtes', 'èrent'],
  };
  const P = [0, 1, 2, 3, 4, 5];

  function stripAccents(s) {
    return s.normalize('NFD').replace(/[̀-ͯ]/g, '');
  }

  // Vowel or mute h at the start → elision (je → j', me → m', ne → n')
  function startsVowel(word, hasp) {
    if (/^[aeiouyàâäéèêëîïôöûùüœæ]/.test(word)) return true;
    return word[0] === 'h' && !hasp;
  }
  function elide(pron, word, hasp) {
    return pron.length === 2 && pron.endsWith('e') && startsVowel(word, hasp) ? pron[0] + "'" + word : pron + ' ' + word;
  }

  // ——— Patterns for 3rd-group families (also used for unknown verbs) ———
  const PATTERNS = [
    ['enir', (X) => ({ s1: X + 'ien', s2: X + 'en', s3: X + 'ienn', ps: X + 'in', fut: X + 'iendr', pp: X + 'enu' })],
    ['prendre', (X) => ({ s1: X + 'prend', s2: X + 'pren', s3: X + 'prenn', ps: X + 'pri', pp: X + 'pris' })],
    ['mettre', (X) => ({ s1: X + 'met', s2: X + 'mett', ps: X + 'mi', pp: X + 'mis' })],
    ['ttre', (X) => ({ s1: X + 't', s2: X + 'tt' })],
    ['cevoir', (X) => ({ s1: X + 'çoi', s2: X + 'cev', s3: X + 'çoiv', ps: X + 'çu', fut: X + 'cevr', pp: X + 'çu' })],
    ['indre', (X) => ({ s1: X + 'in', s2: X + 'ign', pp: X + 'int' })],
    ['uire', (X) => ({ s1: X + 'ui', s2: X + 'uis', pp: X + 'uit' })],
    ['aître', (X) => ({ s1: X + 'ai', s2: X + 'aiss', ps: X + 'u', pp: X + 'u', circ: true, o: { present: [null, null, X + 'aît', null, null, null] } })],
    ['crire', (X) => ({ s1: X + 'cri', s2: X + 'criv', pp: X + 'crit' })],
    ['vrir', (X) => ({ s1: X + 'vr', s2: X + 'vr', sg: 'e', pp: X + 'vert' })],
    ['frir', (X) => ({ s1: X + 'fr', s2: X + 'fr', sg: 'e', pp: X + 'fert' })],
    ['courir', (X) => ({ s1: X + 'cour', s2: X + 'cour', ps: X + 'couru', fut: X + 'courr', pp: X + 'couru' })],
  ];
  // Unknown verbs ending in one of these known verbs are conjugated like it (redire, sourire, s'enfuir …)
  const AUTO_LIKE = ['faire', 'dire', 'lire', 'rire', 'vivre', 'suivre', 'plaire', 'fuir', 'cueillir', 'dormir', 'partir',
    'sortir', 'sentir', 'servir', 'mentir', 'naître', 'envoyer', 'boire', 'croire'];

  function patternOf(base) {
    for (const [suf, fn] of PATTERNS) {
      if (base.endsWith(suf)) return Object.assign(fn(base.slice(0, base.length - suf.length)), { pat: suf });
    }
    return null;
  }

  const STEM_KEYS = ['s1', 's2', 's3', 'ps', 'fut', 'pp', 'ppr', 'impf'];
  const OWN_ONLY = ['e', 'en', 'like', 'hasp', 'noAgr'];

  function prefixGrammar(p, g) {
    const out = {};
    for (const k of Object.keys(g)) {
      const v = g[k];
      if (OWN_ONLY.includes(k)) continue;
      if (STEM_KEYS.includes(k)) out[k] = p + v;
      else if (k === 'subj') out[k] = Array.isArray(v) ? v.map((s) => p + s) : p + v;
      else if (k === 'imp') out[k] = Array.isArray(v) ? v.map((s) => (s == null ? s : p + s)) : v;
      else if (k === 'o') {
        out.o = {};
        for (const t of Object.keys(v)) out.o[t] = v[t].map((f) => (f == null ? null : p + f));
      } else if (k === 'alt') out.alt = prefixGrammar(p, v);
      else out[k] = v;
    }
    return out;
  }

  function mergeGrammar(a, b) {
    const out = Object.assign({}, a, b);
    if (a.o && b.o) {
      out.o = Object.assign({}, a.o);
      for (const t of Object.keys(b.o)) out.o[t] = a.o[t] ? a.o[t].map((f, i) => (b.o[t][i] != null ? b.o[t][i] : f)) : b.o[t];
    }
    if (a.alt && b.alt) out.alt = mergeGrammar(a.alt, b.alt);
    return out;
  }

  function hasStems(d) {
    return ['s1', 's2', 'ps', 'pp', 'o', 'fut'].some((k) => d[k]);
  }

  // Effective grammar: like-verb (prefixed) or pattern, then the verb's own keys on top
  function resolveGrammar(base, own, db, depth) {
    own = own || {};
    let like = own.like;
    if (!like && !hasStems(own) && !patternOf(base)) {
      like = AUTO_LIKE.find((k) => base !== k && base.endsWith(k) && db[k]);
    }
    let g = {};
    if (like && db[like] && base.endsWith(like) && (depth || 0) < 5) {
      g = prefixGrammar(base.slice(0, base.length - like.length), resolveGrammar(like, db[like], db, (depth || 0) + 1));
      g.like = like;
    } else {
      g = patternOf(base) || {};
    }
    const mine = {};
    for (const k of Object.keys(own)) if (k !== 'en' && k !== 'like') mine[k] = own[k];
    return mergeGrammar(g, mine);
  }

  function classOf(base, g) {
    if (base.endsWith('er')) return 'er';
    if (base.endsWith('oir')) return 'oir';
    if (/[iï]r$/.test(base)) return g.s1 || g.s2 || g.sg ? 'ir3' : 'ir';
    if (base.endsWith('re')) return 're';
    return null;
  }

  function parseInf(inf) {
    let s = inf.trim().toLowerCase().replace(/[’‘`]/g, "'").replace(/\s+/g, ' ');
    let reflexive = false;
    let base = s;
    if (s.startsWith('se ')) { reflexive = true; base = s.slice(3); }
    else if (s.startsWith("s'")) { reflexive = true; base = s.slice(2).trim(); }
    if (!/^[a-zàâäçéèêëîïôöûùüÿœæ-]+(er|ir|ïr|re)$/.test(base) || base.length < 3) return null;
    const raw = s;
    if (reflexive) s = startsVowel(base, false) ? "s'" + base : 'se ' + base;
    return { inf: s, raw, base, reflexive };
  }

  function isInfinitive(s) {
    return !!parseInf(String(s || ''));
  }

  // ——— 1st group ———
  function joinEr(stem, end) {
    if (/^[aâoô]/.test(end)) {
      if (stem.endsWith('c')) return stem.slice(0, -1) + 'ç' + end;
      if (stem.endsWith('g')) return stem + 'e' + end;
    }
    return stem + end;
  }

  // Stem before a mute e (lève, appelle, jette, préfère, nettoie, paie)
  function muteStem(stem, g, variant, isFut) {
    if (/[ou]y$/.test(stem)) return stem.slice(0, -1) + 'i';
    if (/ay$/.test(stem)) return variant ? stem : stem.slice(0, -1) + 'i';
    if (g.dbl && /e[lt]$/.test(stem)) return stem + stem.slice(-1);
    const m = stem.match(/^(.*)([eé])(ch|gn|ph|th|[bcdfgptv][lr]|[bcdfglmnprstv])$/);
    if (m) {
      if (m[2] === 'é' && isFut && !variant) return stem;
      return m[1] + 'è' + m[3];
    }
    return stem;
  }

  function spellingRuleEr(base, g) {
    const stem = base.slice(0, -2);
    return /[cg]$/.test(stem) || muteStem(stem, g, false, false) !== stem;
  }

  function subjFrom(subj) {
    const [a, b] = Array.isArray(subj) ? subj : [subj, subj];
    return [a + 'e', a + 'es', a + 'e', b + 'ions', b + 'iez', a + 'ent'];
  }

  function simpleEr(base, g, naive, variant) {
    const stem = base.slice(0, -2);
    const J = naive ? (s, e) => s + e : joinEr;
    const mut = naive ? stem : muteStem(stem, g, variant, false);
    const fut = g.fut || (naive ? base : muteStem(stem, g, variant, true) + 'er');
    const t = {};
    t.present = [J(mut, 'e'), J(mut, 'es'), J(mut, 'e'), J(stem, 'ons'), J(stem, 'ez'), J(mut, 'ent')];
    t.imparfait = END.imparfait.map((e) => J(stem, e));
    t.passeSimple = END.erPasseSimple.map((e) => J(stem, e));
    t.futur = END.futur.map((e) => fut + e);
    t.conditionnel = END.conditionnel.map((e) => fut + e);
    t.subjonctif = g.subj ? subjFrom(g.subj) : [J(mut, 'e'), J(mut, 'es'), J(mut, 'e'), J(stem, 'ions'), J(stem, 'iez'), J(mut, 'ent')];
    return { t, pp: g.pp || stem + 'é', ppr: g.ppr || J(stem, 'ant'), dropS: true };
  }

  function hat(x) {
    const m = x.match(/^(.*)([aiu])([^aeiouyïâîûé]*)$/);
    if (!m || /ï[^aeiou]*$/.test(x)) return x;
    return m[1] + { a: 'â', i: 'î', u: 'û' }[m[2]] + m[3];
  }

  // ——— 2nd/3rd group and -re/-oir ———
  function simpleG(base, cls, g) {
    let X, d;
    if (cls === 'ir') {
      const trema = base.endsWith('ïr');
      X = base.slice(0, -2);
      const v = trema ? 'ï' : 'i';
      d = { s1: X + 'i', s2: X + v + 'ss', ps: X + v, fut: base, pp: X + v };
    } else if (cls === 'ir3') {
      const s2 = g.s2 || g.s1;
      d = { s1: g.s1 || s2, s2, ps: s2 + 'i', fut: base, pp: s2 + 'i' };
    } else if (cls === 're') {
      X = base.slice(0, -2);
      const s2 = g.s2 || X;
      d = { s1: g.s1 || X, s2, ps: s2 + 'i', fut: base.slice(0, -1), pp: s2 + 'u' };
    } else {
      if (base.endsWith('evoir')) {
        X = base.slice(0, -5); // devoir model
        d = { s1: X + 'oi', s2: X + 'ev', s3: X + 'oiv', ps: X + 'u', fut: X + 'evr', pp: X + 'u' };
        if (g.s2 && !g.s3) delete d.s3;
      } else {
        X = base.slice(0, -3); // valoir model without irregularities (vals, valons, valus, valrai, valu)
        d = { s1: X, s2: X, ps: X + 'u', fut: X + 'r', pp: X + 'u' };
      }
    }
    for (const k of STEM_KEYS) if (g[k]) d[k] = g[k];
    const s1 = d.s1, s2 = d.s2, s3 = d.s3 || s2;
    const sg = g.sg === 'x' ? ['x', 'x', 't'] : g.sg === 'e' ? ['e', 'es', 'e'] : ['s', 's', /[dtc]$/.test(s1) ? '' : 't'];
    const t = {};
    t.present = [s1 + sg[0], s1 + sg[1], s1 + sg[2], s2 + 'ons', s2 + 'ez', s3 + 'ent'];
    t.imparfait = END.imparfait.map((e) => (d.impf || s2) + e);
    const ps = d.ps, psH = hat(ps);
    t.passeSimple = [ps + 's', ps + 's', ps + 't', psH + 'mes', psH + 'tes', ps + 'rent'];
    t.futur = END.futur.map((e) => d.fut + e);
    t.conditionnel = END.conditionnel.map((e) => d.fut + e);
    t.subjonctif = subjFrom(g.subj || [s3, s2]);
    return { t, pp: d.pp, ppr: d.ppr || s2 + 'ant', dropS: g.sg === 'e' };
  }

  // Simple tenses + participles + imperative (base forms, without pronouns)
  function simple(base, g, naive, variant) {
    const cls = classOf(base, g);
    if (!cls) return null;
    const r = cls === 'er' ? simpleEr(base, g, naive, variant) : simpleG(base, cls, g);
    if (g.o) {
      for (const k of Object.keys(g.o)) if (r.t[k]) r.t[k] = r.t[k].map((f, i) => (g.o[k][i] != null ? g.o[k][i] : f));
    }
    if (variant && g.circ) {
      const noCirc = (f) => f.replace(/î/g, 'i');
      r.t.present[2] = noCirc(r.t.present[2]);
      r.t.futur = r.t.futur.map(noCirc);
      r.t.conditionnel = r.t.conditionnel.map(noCirc);
    }
    if (g.imp === false || g.imps) r.imp = [null, null, null, null, null, null];
    else if (Array.isArray(g.imp)) r.imp = [null, g.imp[0], null, g.imp[1], g.imp[2], null];
    else {
      const tu = r.t.present[1];
      r.imp = [null, r.dropS ? tu.replace(/s$/, '') : tu, null, r.t.present[3], r.t.present[4], null];
    }
    r.cls = cls;
    return r;
  }

  function agreement(pp) {
    const f = pp + 'e', pl = /[sx]$/.test(pp) ? pp : pp + 's', fpl = pp + 'es';
    return [[pp, f], [pp, f], [pp, f], [pl, fpl], [pp, f, pl, fpl], [pl, fpl]];
  }

  // Full forms incl. auxiliaries, pronouns and negation. Returns tenses + agreement alternatives.
  function build(r, ctx) {
    const { reflexive, etre, agree, hasp, imps } = ctx;
    const tenses = {}, agreeAlt = {};
    const withRefl = (i, f) => (reflexive ? elide(REFL[i], f, hasp) : f);
    for (const k of SIMPLE) tenses[k] = r.t[k].map((f, i) => withRefl(i, f));
    const forms = agree ? agreement(r.pp) : P.map(() => [r.pp]);
    for (const k of COMPOUND) {
      const aux = AUX[etre ? 'etre' : 'avoir'][k];
      const all = P.map((i) => forms[i].map((pp) => withRefl(i, aux[i] + ' ' + pp)));
      tenses[k] = all.map((a) => a[0]);
      agreeAlt[k] = all.map((a) => a.slice(1));
    }
    tenses.imperatif = r.imp.map((f, i) => (f == null ? null : reflexive ? f + '-' + IMP_REFL[i] : f));
    tenses.imperatifNegatif = r.imp.map((f, i) => {
      if (f == null) return null;
      const core = reflexive ? elide(IMP_REFL_NEG[i], f, hasp) : f;
      return elide('ne', core, hasp) + ' pas';
    });
    if (imps) {
      for (const k of Object.keys(tenses)) tenses[k] = tenses[k].map((f, i) => (i === 2 && !IMP_TENSES.includes(k) ? f : null));
      for (const k of Object.keys(agreeAlt)) agreeAlt[k] = agreeAlt[k].map((a, i) => (i === 2 ? a : []));
    }
    return { tenses, agreeAlt };
  }

  function resolveDef(inf, db) {
    const p = parseInf(inf);
    if (!p) return null;
    if (!db[p.inf] && db[p.raw]) p.inf = p.raw; // 'se hâter' (aspirated h) stays unelided
    const def = db[p.inf] || null;
    let own = def || {};
    if (p.reflexive && db[p.base]) {
      const baseOwn = Object.assign({}, db[p.base]);
      delete baseOwn.en;
      delete baseOwn.e;
      own = mergeGrammar(baseOwn, own);
    }
    return Object.assign(p, { def, own });
  }

  function grammarOf(inf, db) {
    db = db || {};
    const p = resolveDef(inf, db);
    if (!p) return { g: {}, base: null, reflexive: false, cls: null };
    const g = resolveGrammar(p.base, p.own, db);
    return { g, base: p.base, reflexive: p.reflexive, cls: classOf(p.base, g) };
  }

  const IRR_KEYS = ['s1', 's2', 's3', 'sg', 'ps', 'fut', 'pp', 'ppr', 'impf', 'subj', 'imp', 'o', 'dbl', 'alt', 'pat', 'like', 'circ'];

  function isIrregular(inf, db) {
    const { g, base, cls } = grammarOf(inf, db);
    if (!cls) return false;
    if (IRR_KEYS.some((k) => g[k] != null)) return true;
    return cls === 'er' && spellingRuleEr(base, g);
  }

  // opts.naive: plain regular pattern (parler / finir / vendre / devoir model) without spelling rules or exceptions
  function conjugate(inf, db, opts) {
    db = db || {};
    const naive = !!(opts && opts.naive);
    const p = resolveDef(String(inf || ''), naive ? {} : db);
    if (!p) return null;
    const g = naive ? {} : resolveGrammar(p.base, p.own, db);
    const main = simple(p.base, g, naive, false);
    if (!main) return null;
    const ctx = {
      reflexive: p.reflexive,
      etre: p.reflexive || (!naive && !!g.e),
      agree: (p.reflexive || (!naive && !!g.e)) && !g.noAgr,
      hasp: !!g.hasp,
      imps: !naive && !!g.imps,
    };
    const out = {
      inf: p.inf,
      en: p.def ? p.def.en : null,
      known: !naive && !!p.def,
      reflexive: p.reflexive,
      irregular: naive ? false : isIrregular(p.inf, db),
      participio: main.pp,
      gerundio: p.reflexive ? elide('se', main.ppr, ctx.hasp) : main.ppr,
      tenses: {},
      alternatives: {},
    };
    const b = build(main, ctx);
    for (const tn of TENSES) out.tenses[tn.id] = b.tenses[tn.id];
    const variant = naive ? null : build(simple(p.base, g.alt ? mergeGrammar(g, g.alt) : g, false, true), ctx);
    for (const tn of TENSES) {
      const k = tn.id;
      out.alternatives[k] = P.map((i) => {
        const main = out.tenses[k][i];
        if (main == null) return [];
        const alts = [];
        const add = (f) => { if (f && f !== main && !alts.includes(f)) alts.push(f); };
        if (variant) add(variant.tenses[k][i]);
        if (b.agreeAlt[k]) b.agreeAlt[k][i].forEach(add);
        if (variant && variant.agreeAlt[k]) variant.agreeAlt[k][i].forEach(add);
        return alts;
      });
    }
    return out;
  }

  const api = {
    PERSONS, PERSONS_SHORT, IMP_PERSONS, SHORT_IMP, DEFAULT_PERSONS, TENSES, DEFAULT_TENSES, COMPOUND, IMP_TENSES,
    MODEL_VERBS, ACCENT_KEYS, PLACEHOLDER, LOCALE, REFL,
    conjugate, isInfinitive, isIrregular, stripAccents, grammarOf,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Conj = api;
})(typeof self !== 'undefined' ? self : this);
