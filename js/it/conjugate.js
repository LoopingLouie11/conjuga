/*
 * Italian conjugation engine.
 * Regular formation (-are / -ere / -ire, -isc- verbs) + spelling rules
 * (-care/-gare → ch/gh, -ciare/-giare/-sciare drop i before e/i, -iare i+i → i unless stressed),
 * contracted infinitives (-durre, -orre, -arre), strong passato remoto (ebbi/ebbe/ebbero pattern),
 * auxiliary choice with participle agreement, reflexive verbs and overrides for irregular verbs.
 * Grammar keys: see the legend at the top of js/it/verbs.js.
 */
(function (root) {
  'use strict';

  const PERSONS = ['io', 'tu', 'lui/lei', 'noi', 'voi', 'loro'];
  const PERSONS_SHORT = ['io', 'tu', 'lui', 'noi', 'voi', 'loro'];
  const IMP_PERSONS = [null, 'tu', 'Lei', 'noi', 'voi', 'Loro'];
  const SHORT_IMP = [null, 'tu', 'Lei', 'noi', 'voi', 'Loro'];
  const REFL = ['mi', 'ti', 'si', 'ci', 'vi', 'si'];

  const TENSES = [
    { id: 'presente', name: 'Presente', short: 'Presente', en: 'present', mood: 'Indicativo' },
    { id: 'passatoProssimo', name: 'Passato prossimo', short: 'Pass. prossimo', en: 'past (I spoke / have spoken)', mood: 'Indicativo' },
    { id: 'imperfetto', name: 'Imperfetto', short: 'Imperfetto', en: 'imperfect (used to / was …ing)', mood: 'Indicativo' },
    { id: 'trapassatoProssimo', name: 'Trapassato prossimo', short: 'Trapass. pross.', en: 'past perfect (had …ed)', mood: 'Indicativo' },
    { id: 'passatoRemoto', name: 'Passato remoto', short: 'Pass. remoto', en: 'remote / literary past', mood: 'Indicativo' },
    { id: 'futuro', name: 'Futuro semplice', short: 'Futuro', en: 'future (will)', mood: 'Indicativo' },
    { id: 'futuroAnteriore', name: 'Futuro anteriore', short: 'Fut. anteriore', en: 'future perfect (will have …ed)', mood: 'Indicativo' },
    { id: 'condizionale', name: 'Condizionale presente', short: 'Presente', en: 'conditional (would)', mood: 'Condizionale' },
    { id: 'condizionalePassato', name: 'Condizionale passato', short: 'Passato', en: 'conditional perfect (would have …ed)', mood: 'Condizionale' },
    { id: 'congiuntivoPresente', name: 'Congiuntivo presente', short: 'Presente', en: 'present subjunctive', mood: 'Congiuntivo' },
    { id: 'congiuntivoImperfetto', name: 'Congiuntivo imperfetto', short: 'Imperfetto', en: 'past subjunctive (if I …ed)', mood: 'Congiuntivo' },
    { id: 'congiuntivoPassato', name: 'Congiuntivo passato', short: 'Passato', en: 'perfect subjunctive', mood: 'Congiuntivo' },
    { id: 'congiuntivoTrapassato', name: 'Congiuntivo trapassato', short: 'Trapassato', en: 'pluperfect subjunctive (if I had …ed)', mood: 'Congiuntivo' },
    { id: 'imperativo', name: 'Imperativo affermativo', short: 'Affermativo', en: 'commands', mood: 'Imperativo' },
    { id: 'imperativoNegativo', name: 'Imperativo negativo', short: 'Negativo', en: 'negative commands', mood: 'Imperativo' },
  ];

  const END = {
    presente: {
      are: ['o', 'i', 'a', 'iamo', 'ate', 'ano'],
      ere: ['o', 'i', 'e', 'iamo', 'ete', 'ono'],
      ire: ['o', 'i', 'e', 'iamo', 'ite', 'ono'],
    },
    imperfetto: {
      are: ['avo', 'avi', 'ava', 'avamo', 'avate', 'avano'],
      ere: ['evo', 'evi', 'eva', 'evamo', 'evate', 'evano'],
      ire: ['ivo', 'ivi', 'iva', 'ivamo', 'ivate', 'ivano'],
    },
    passatoRemoto: {
      are: ['ai', 'asti', 'ò', 'ammo', 'aste', 'arono'],
      ere: ['ei', 'esti', 'é', 'emmo', 'este', 'erono'],
      ire: ['ii', 'isti', 'ì', 'immo', 'iste', 'irono'],
    },
    congiuntivoImperfetto: {
      are: ['assi', 'assi', 'asse', 'assimo', 'aste', 'assero'],
      ere: ['essi', 'essi', 'esse', 'essimo', 'este', 'essero'],
      ire: ['issi', 'issi', 'isse', 'issimo', 'iste', 'issero'],
    },
    futuro: ['ò', 'ai', 'à', 'emo', 'ete', 'anno'],
    condizionale: ['ei', 'esti', 'ebbe', 'emmo', 'este', 'ebbero'],
  };

  const AUX = {
    a: {
      passatoProssimo: ['ho', 'hai', 'ha', 'abbiamo', 'avete', 'hanno'],
      trapassatoProssimo: ['avevo', 'avevi', 'aveva', 'avevamo', 'avevate', 'avevano'],
      futuroAnteriore: ['avrò', 'avrai', 'avrà', 'avremo', 'avrete', 'avranno'],
      condizionalePassato: ['avrei', 'avresti', 'avrebbe', 'avremmo', 'avreste', 'avrebbero'],
      congiuntivoPassato: ['abbia', 'abbia', 'abbia', 'abbiamo', 'abbiate', 'abbiano'],
      congiuntivoTrapassato: ['avessi', 'avessi', 'avesse', 'avessimo', 'aveste', 'avessero'],
    },
    e: {
      passatoProssimo: ['sono', 'sei', 'è', 'siamo', 'siete', 'sono'],
      trapassatoProssimo: ['ero', 'eri', 'era', 'eravamo', 'eravate', 'erano'],
      futuroAnteriore: ['sarò', 'sarai', 'sarà', 'saremo', 'sarete', 'saranno'],
      condizionalePassato: ['sarei', 'saresti', 'sarebbe', 'saremmo', 'sareste', 'sarebbero'],
      congiuntivoPassato: ['sia', 'sia', 'sia', 'siamo', 'siate', 'siano'],
      congiuntivoTrapassato: ['fossi', 'fossi', 'fosse', 'fossimo', 'foste', 'fossero'],
    },
  };
  const COMPOUND = Object.keys(AUX.a);
  const P = [0, 1, 2, 3, 4, 5];

  // Unknown verbs ending like one of these known irregular verbs are conjugated like it (rimettere ← mettere)
  const AUTO_LIKE = ['porre', 'trarre', 'mettere', 'prendere', 'scrivere', 'venire', 'tenere', 'correre', 'vedere', 'scendere', 'cogliere'];

  function stripAccents(s) {
    return s.normalize('NFD').replace(/[̀-ͯ]/g, '');
  }

  // Join stem + ending applying the spelling rules
  function join(v, stem, end) {
    if (v.naive) return stem + end;
    if (/i$/.test(stem) && /^[ie]/.test(end)) {
      if (end[0] === 'i') {
        // sciare/inviare: stressed i stays doubled (scii, inviino); otherwise one i (studi, mangiamo)
        if (v.ii && (end === 'i' || end === 'ino')) return stem + end;
        return stem + end.slice(1);
      }
      // -ciare/-giare/-sciare: i is silent before e (mangerò, lascerò) – not when stressed (scierò)
      if (v.cls === 'are' && /[cg]i$/.test(stem) && !v.ii) return stem.slice(0, -1) + end;
      return stem + end;
    }
    // -care/-gare keep the hard sound: cerchi, paghiamo, cercherò
    if (v.cls === 'are' && /[cg]$/.test(stem) && /^[ie]/.test(end)) return stem + 'h' + end;
    return stem + end;
  }

  function contracted(base) {
    if (/durre$/.test(base)) return { stem: base.slice(0, -3) + 'c', pre: base.slice(0, -5), fam: 'durre' };
    if (/orre$/.test(base)) return { stem: base.slice(0, -3) + 'n', fam: 'orre' };
    if (/arre$/.test(base)) return { stem: base.slice(0, -3), fam: 'arre' };
    return null;
  }

  function classOf(base) {
    if (/(durre|orre|arre)$/.test(base)) return 'ere';
    const m = base.match(/(are|ere|ire)$/);
    return m ? m[1] : null;
  }

  function override(forms, ov) {
    if (!ov) return forms;
    return forms.map((f, i) => (ov[i] != null ? ov[i] : f));
  }

  function toAlt(x) {
    if (x == null) return [];
    return Array.isArray(x) ? x.slice() : [x];
  }

  // Simple tenses, participle, gerund, affirmative imperative of a non-reflexive verb
  function conjugateCore(base, g, naive) {
    const cls0 = classOf(base);
    if (!cls0) return null;
    if (naive) g = {};
    const con = contracted(base);
    const v = { base, cls: g.stem ? 'ere' : cls0, naive, ii: !!g.ii };
    const stem = g.stem || (con ? con.stem : base.slice(0, -3));
    const o = g.o || {};
    const t = {};
    const alt = {};
    // -durre family: tradussi, tradotto
    let pr = g.pr, part = g.part;
    if (!naive && con && con.fam === 'durre') {
      pr = pr || con.pre + 'duss';
      part = part || con.pre + 'dotto';
    }

    // Presente
    const isc = !naive && g.isc && v.cls === 'ire' ? stem + 'isc' : null;
    const presStem = (i) => {
      if (i === 0 || i === 5) return g.io || g.boot || isc || stem;
      if (i === 1 || i === 2) return g.boot || isc || stem;
      return stem;
    };
    t.presente = override(P.map((i) => join(v, presStem(i), END.presente[v.cls][i])), o.presente);

    // Congiuntivo presente: singular + loro from the io form, noi = presente noi, voi = noi → -iate
    const io = t.presente[0];
    const cStem = io.endsWith('o') ? io.slice(0, -1) : stem;
    const cEnd = v.cls === 'are' ? ['i', 'i', 'i', null, null, 'ino'] : ['a', 'a', 'a', null, null, 'ano'];
    const noi = t.presente[3];
    t.congiuntivoPresente = override(
      P.map((i) => (i === 3 ? noi : i === 4 ? noi.replace(/iamo$/, 'iate') : join(v, cStem, cEnd[i]))),
      o.congiuntivoPresente
    );

    // Imperfetto
    t.imperfetto = override(P.map((i) => join(v, stem, END.imperfetto[v.cls][i])), o.imperfetto);

    // Passato remoto (strong stem in io, lui, loro: ebbi, ebbe, ebbero)
    const prReg = P.map((i) => join(v, stem, END.passatoRemoto[v.cls][i]));
    t.passatoRemoto = pr ? prReg.map((f, i) => (i === 0 ? pr + 'i' : i === 2 ? pr + 'e' : i === 5 ? pr + 'ero' : f)) : prReg;
    t.passatoRemoto = override(t.passatoRemoto, o.passatoRemoto);
    if (!naive && v.cls === 'ere' && !pr && !o.passatoRemoto) {
      alt.passatoRemoto = [[stem + 'etti'], [], [stem + 'ette'], [], [], [stem + 'ettero']];
    }

    // Futuro / condizionale
    const futForm = (e) => (g.fut ? g.fut + e : v.cls === 'are' && !g.stem ? join(v, stem, 'er' + e) : base.slice(0, -1) + e);
    t.futuro = override(END.futuro.map(futForm), o.futuro);
    t.condizionale = override(END.condizionale.map(futForm), o.condizionale);

    // Congiuntivo imperfetto
    t.congiuntivoImperfetto = override(
      P.map((i) => join(v, stem, END.congiuntivoImperfetto[v.cls][i])),
      o.congiuntivoImperfetto
    );

    // Participio / gerundio
    const participio = part || (v.cls === 'are' ? stem + 'ato' : v.cls === 'ire' ? stem + 'ito'
      : !naive && /[cg]$/.test(stem) ? stem + 'iuto' : stem + 'uto');
    const gerundio = g.ger || stem + (v.cls === 'are' ? 'ando' : 'endo');

    // Imperativo affermativo
    const tu = g.impT || (cls0 === 'are' && !g.stem ? t.presente[2] : t.presente[1]);
    t.imperativo = override(
      [null, tu, t.congiuntivoPresente[2], t.presente[3], g.impV || t.presente[4], t.congiuntivoPresente[5]],
      o.imperativo
    );
    if (g.impTAlt) alt.imperativo = [[], toAlt(g.impTAlt), [], [], [], []];

    // Extra alternatives from the data (alt: { tense: [6 × string|array|null] })
    if (g.alt) {
      for (const k of Object.keys(g.alt)) {
        const a = alt[k] || P.map(() => []);
        alt[k] = a.map((x, i) => x.concat(toAlt(g.alt[k][i])));
      }
    }
    return { tenses: t, alt, participio, partAlt: g.partAlt || null, gerundio };
  }

  // Prefix verbs (proporre ← porre)
  function prefixCore(prefix, r) {
    const fix = (f) => (f == null ? f : prefix + f);
    const t = {}, alt = {};
    for (const k of Object.keys(r.tenses)) t[k] = r.tenses[k].map(fix);
    for (const k of Object.keys(r.alt)) alt[k] = r.alt[k].map((a) => a.map(fix));
    return {
      tenses: t, alt,
      participio: prefix + r.participio,
      partAlt: r.partAlt && prefix + r.partAlt,
      gerundio: prefix + r.gerundio,
    };
  }

  // alzarsi → alzare, tradursi → tradurre, porsi → porre
  function baseOf(inf) {
    const m = inf.match(/^(.+(?:ar|er|ir|ur|or))si$/);
    if (!m) return null;
    const s = m[1];
    return /(dur|por|trar)$/.test(s) ? s + 're' : s + 'e';
  }

  function isInfinitive(s) {
    return /^[a-zàèéìòù]+(?:(?:are|ere|ire|rre)|(?:ar|er|ir|ur|or)si)$/.test(s.trim().toLowerCase());
  }

  const NO_INHERIT = ['en', 'aux', 'aux2', 'impers'];

  function resolveDef(inf, db) {
    const def = db[inf] || null;
    const reflexive = /(ar|er|ir|ur|or)si$/.test(inf) && !!baseOf(inf);
    const base = reflexive ? baseOf(inf) : inf;
    let grammar = def || {};
    if (reflexive && db[base]) {
      const baseGrammar = Object.assign({}, db[base]);
      delete baseGrammar.en;
      grammar = Object.assign(baseGrammar, def || {});
    }
    if (!grammar.like && !db[base]) {
      const k = AUTO_LIKE.find((x) => base.length > x.length && base.endsWith(x) && db[x]);
      if (k) grammar = Object.assign({}, grammar, { like: k });
    }
    return { def, grammar, reflexive, base };
  }

  function conjugateBase(base, grammar, db, naive) {
    if (grammar.like && !naive) {
      const likeDef = db[grammar.like] || {};
      const prefix = base.slice(0, base.length - grammar.like.length);
      const own = Object.assign({}, grammar);
      delete own.like;
      for (const k of NO_INHERIT) delete own[k];
      const r = conjugateCore(grammar.like, Object.assign({}, likeDef, own), false);
      return r && prefixCore(prefix, r);
    }
    return conjugateCore(base, grammar, naive);
  }

  // Grammar of a verb (incl. inheritance from base verb / like verb)
  function grammarOf(inf, db) {
    db = db || {};
    const { grammar, reflexive, base } = resolveDef(inf, db);
    let g = grammar;
    if (grammar.like) {
      const likeDef = Object.assign({}, db[grammar.like] || {});
      for (const k of NO_INHERIT) delete likeDef[k];
      g = Object.assign(likeDef, grammar);
    }
    return { g, base, reflexive, cls: classOf(base) };
  }

  const IRR_KEYS = ['fut', 'pr', 'part', 'ger', 'stem', 'io', 'boot', 'impT', 'impV', 'o'];

  function isIrregular(inf, db) {
    const { g, base } = grammarOf(inf, db || {});
    if (IRR_KEYS.some((k) => g[k])) return true;
    return /(durre|orre|arre)$/.test(base);
  }

  const fem = (p) => p.replace(/o$/, 'a');
  const plM = (p) => p.replace(/o$/, 'i');
  const plF = (p) => p.replace(/o$/, 'e');

  // Compound forms for one auxiliary: main form + further accepted forms
  function compound(auxKey, tense, part, i) {
    const a = AUX[auxKey][tense][i] + ' ';
    if (auxKey === 'a') return [a + part];
    return i < 3 ? [a + part, a + fem(part)] : [a + plM(part), a + plF(part)];
  }

  // Tenses / alternatives in display order (TENSES)
  function ordered(out) {
    const t = {}, a = {};
    for (const { id } of TENSES) {
      t[id] = out.tenses[id];
      a[id] = out.alternatives[id];
    }
    out.tenses = t;
    out.alternatives = a;
    return out;
  }

  // conjugate(inf, db, { naive }) – see docs/courses.md
  function conjugate(inf, db, opts) {
    db = db || {};
    const naive = !!(opts && opts.naive);
    inf = inf.trim().toLowerCase();
    if (!isInfinitive(inf)) return null;
    const { def, grammar, reflexive, base } = resolveDef(inf, db);
    const r = conjugateBase(base, grammar, db, naive);
    if (!r) return null;

    const aux = reflexive ? 'e' : !naive && grammar.aux === 'e' ? 'e' : 'a';
    const aux2 = !reflexive && !naive && !!grammar.aux2;
    const tenses = Object.assign({}, r.tenses);
    const alts = {};
    for (const k of Object.keys(r.tenses)) alts[k] = r.alt[k] ? r.alt[k].map((a) => a.slice()) : P.map(() => []);

    // Compound tenses
    for (const k of COMPOUND) {
      tenses[k] = [];
      alts[k] = [];
      for (const i of P) {
        const forms = compound(aux, k, r.participio, i);
        if (r.partAlt) forms.push(...compound(aux, k, r.partAlt, i));
        if (aux2) forms.push(...compound(aux === 'e' ? 'a' : 'e', k, r.participio, i));
        tenses[k].push(forms[0]);
        alts[k].push(forms.slice(1));
      }
    }

    // Negative imperative: tu = non + infinitive, others non + affirmative form
    const im = r.tenses.imperativo;
    tenses.imperativoNegativo = [null, 'non ' + base, ...[2, 3, 4, 5].map((i) => 'non ' + im[i])];
    alts.imperativoNegativo = P.map(() => []);

    const out = {
      inf,
      en: def ? def.en : null,
      known: !!def,
      reflexive,
      irregular: isIrregular(inf, db),
      participio: r.participio,
      gerundio: reflexive ? r.gerundio + 'si' : r.gerundio,
      tenses,
      alternatives: alts,
    };
    if (!reflexive) return ordered(out);

    // Reflexive verbs: proclitic pronoun, enclitic in the affirmative imperative (alzati, alziamoci, alzatevi)
    const enclitic = (w, pron) => (w.endsWith("'") ? w.slice(0, -1) + pron[0] + pron : w + pron);
    const T = {}, A = {};
    for (const k of Object.keys(tenses)) {
      if (k === 'imperativo') {
        T[k] = [null, enclitic(im[1], 'ti'), 'si ' + im[2], im[3] + 'ci', im[4] + 'vi', 'si ' + im[5]];
        A[k] = P.map(() => []);
      } else if (k === 'imperativoNegativo') {
        T[k] = [null, 'non ' + inf.slice(0, -2) + 'ti', 'non si ' + im[2], 'non ' + im[3] + 'ci', 'non ' + im[4] + 'vi', 'non si ' + im[5]];
        A[k] = [[], ['non ti ' + base], [], ['non ci ' + im[3]], ['non vi ' + im[4]], []];
      } else {
        T[k] = tenses[k].map((f, i) => (f == null ? null : REFL[i] + ' ' + f));
        A[k] = alts[k].map((a, i) => a.map((f) => REFL[i] + ' ' + f));
      }
    }
    out.tenses = T;
    out.alternatives = A;
    return ordered(out);
  }

  const META = {
    SHORT_IMP,
    DEFAULT_PERSONS: [0, 1, 2, 3, 4, 5],
    DEFAULT_TENSES: ['presente', 'passatoProssimo', 'imperfetto'],
    COMPOUND: COMPOUND.slice(),
    IMP_TENSES: ['imperativo', 'imperativoNegativo'],
    MODEL_VERBS: ['parlare', 'credere', 'dormire'],
    ACCENT_KEYS: ['à', 'è', 'é', 'ì', 'ò', 'ù'],
    PLACEHOLDER: { reflexive: 'mi / ti / si …', negImp: 'non …' },
    LOCALE: 'it-IT',
    PERSON_CHIPS: ['io', 'tu', 'lui/lei/Lei', 'noi', 'voi', 'loro'],
    TABLE_PERSONS: ['io', 'tu', 'lui/lei', 'noi', 'voi', 'loro'],
  };

  const api = {
    ...META,
    PERSONS, PERSONS_SHORT, IMP_PERSONS, TENSES, REFL,
    conjugate, isInfinitive, isIrregular, stripAccents, grammarOf,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Conj = api;
})(typeof self !== 'undefined' ? self : this);
