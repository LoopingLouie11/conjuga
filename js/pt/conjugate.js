/*
 * Portuguese (Brazilian) conjugation engine.
 * Regular formation + rules for spelling changes (c→qu, g→gu, ç→c, c→ç, g→j, gu→g),
 * stem changes (sentir/sinto, dormir/durmo, subir/sobe, construir/constrói, passear/passeio),
 * vowel stems (sair/saí, incluir/incluí, doer/dói) and overrides for irregular verbs.
 * Grammar keys: see the legend at the top of js/pt/verbs.js.
 */
(function (root) {
  'use strict';

  const PERSONS = ['eu', 'tu', 'ele/ela/você', 'nós', 'vós', 'eles/elas/vocês'];
  const PERSONS_SHORT = ['eu', 'tu', 'ele', 'nós', 'vós', 'eles'];
  const IMP_PERSONS = [null, 'tu', 'você', 'nós', 'vós', 'vocês'];
  const SHORT_IMP = [null, 'tu', 'você', 'nós', 'vós', 'vocês'];
  const REFL = ['me', 'te', 'se', 'nos', 'vos', 'se'];

  const TENSES = [
    { id: 'presente', name: 'Presente', short: 'Presente', en: 'present', mood: 'Indicativo' },
    { id: 'preteritoPerfeito', name: 'Pretérito perfeito', short: 'Perfeito', en: 'simple past (completed)', mood: 'Indicativo' },
    { id: 'imperfeito', name: 'Pretérito imperfeito', short: 'Imperfeito', en: 'imperfect (used to / was …ing)', mood: 'Indicativo' },
    { id: 'perfeitoComposto', name: 'Pretérito perfeito composto', short: 'Perf. composto', en: 'have been …ing (lately)', mood: 'Indicativo' },
    { id: 'maisQuePerfeito', name: 'Pretérito mais-que-perfeito', short: 'Mais-que-perf.', en: 'past perfect (had …ed)', mood: 'Indicativo' },
    { id: 'futuro', name: 'Futuro do presente', short: 'Futuro', en: 'future (will)', mood: 'Indicativo' },
    { id: 'futuroComposto', name: 'Futuro do presente composto', short: 'Futuro comp.', en: 'future perfect (will have …ed)', mood: 'Indicativo' },
    { id: 'condicional', name: 'Futuro do pretérito', short: 'Condicional', en: 'conditional (would)', mood: 'Indicativo' },
    { id: 'condicionalComposto', name: 'Futuro do pretérito composto', short: 'Cond. composto', en: 'conditional perfect (would have …ed)', mood: 'Indicativo' },
    { id: 'subjuntivoPresente', name: 'Presente do subjuntivo', short: 'Presente', en: 'present subjunctive', mood: 'Subjuntivo' },
    { id: 'subjuntivoImperfeito', name: 'Pretérito imperfeito do subjuntivo', short: 'Imperfeito', en: 'past subjunctive (if I …ed)', mood: 'Subjuntivo' },
    { id: 'subjuntivoFuturo', name: 'Futuro do subjuntivo', short: 'Futuro', en: 'future subjunctive (when/if I …)', mood: 'Subjuntivo' },
    { id: 'infinitivoPessoal', name: 'Infinitivo pessoal', short: 'Inf. pessoal', en: 'personal infinitive', mood: 'Infinitivo' },
    { id: 'imperativo', name: 'Imperativo afirmativo', short: 'Afirmativo', en: 'affirmative command', mood: 'Imperativo' },
    { id: 'imperativoNegativo', name: 'Imperativo negativo', short: 'Negativo', en: 'negative command', mood: 'Imperativo' },
  ];

  const END = {
    presente: {
      ar: ['o', 'as', 'a', 'amos', 'ais', 'am'],
      er: ['o', 'es', 'e', 'emos', 'eis', 'em'],
      ir: ['o', 'es', 'e', 'imos', 'is', 'em'],
    },
    preteritoPerfeito: {
      ar: ['ei', 'aste', 'ou', 'amos', 'astes', 'aram'],
      er: ['i', 'este', 'eu', 'emos', 'estes', 'eram'],
      ir: ['i', 'iste', 'iu', 'imos', 'istes', 'iram'],
    },
    imperfeito: {
      ar: ['ava', 'avas', 'ava', 'ávamos', 'áveis', 'avam'],
      er: ['ia', 'ias', 'ia', 'íamos', 'íeis', 'iam'],
      ir: ['ia', 'ias', 'ia', 'íamos', 'íeis', 'iam'],
    },
    subjuntivoPresente: {
      ar: ['e', 'es', 'e', 'emos', 'eis', 'em'],
      er: ['a', 'as', 'a', 'amos', 'ais', 'am'],
      ir: ['a', 'as', 'a', 'amos', 'ais', 'am'],
    },
    futuro: ['ei', 'ás', 'á', 'emos', 'eis', 'ão'],
    condicional: ['ia', 'ias', 'ia', 'íamos', 'íeis', 'iam'],
  };

  // Auxiliary "ter" for the compound tenses
  const TER = {
    perfeitoComposto: ['tenho', 'tens', 'tem', 'temos', 'tendes', 'têm'],
    maisQuePerfeito: ['tinha', 'tinhas', 'tinha', 'tínhamos', 'tínheis', 'tinham'],
    futuroComposto: ['terei', 'terás', 'terá', 'teremos', 'tereis', 'terão'],
    condicionalComposto: ['teria', 'terias', 'teria', 'teríamos', 'teríeis', 'teriam'],
  };
  const HAVIA = ['havia', 'havias', 'havia', 'havíamos', 'havíeis', 'haviam'];
  const COMPOUND = Object.keys(TER);

  const ACC = { a: 'á', e: 'ê', i: 'í', o: 'ô', u: 'ú' };

  function stripAccents(s) {
    return s.normalize('NFD').replace(/[̀-ͯ]/g, '').normalize('NFC');
  }

  function replaceLast(str, find, repl) {
    const i = str.lastIndexOf(find);
    return i < 0 ? null : str.slice(0, i) + repl + str.slice(i + find.length);
  }

  function applyOverride(forms, ov) {
    if (!ov) return forms;
    return forms.map((f, i) => (ov[i] != null ? ov[i] : f));
  }

  function analyze(inf, def, opts) {
    const m = inf.match(/(ar|er|ir|ôr|or)$/);
    if (!m) return null;
    const cls = m[1] === 'ar' ? 'ar' : m[1] === 'ir' ? 'ir' : 'er'; // pôr: historically -er
    const naive = !!(opts && opts.naive);
    const stem = inf.slice(0, -2);
    let st = naive ? null : def.st || null;
    if (!naive && !st && /ear$/.test(inf)) st = 'ei'; // passear → passeio
    return {
      base: inf,
      cls,
      stem,
      st,
      // vowel stems: sair, incluir (not seguir/extinguir), doer
      vs: !naive && (/([ao]|[^gq]u)ir$/.test(inf) || /oer$/.test(inf)),
      naive,
    };
  }

  // stem + ending with all spelling rules
  function join(v, stem, end) {
    if (v.naive) return stem + end;
    if (v.cls === 'ar') {
      if (/^[eé]/.test(end)) {
        if (stem.endsWith('c')) stem = stem.slice(0, -1) + 'qu';
        else if (stem.endsWith('g')) stem = stem.slice(0, -1) + 'gu';
        else if (stem.endsWith('ç')) stem = stem.slice(0, -1) + 'c';
      }
      return stem + end;
    }
    if (/^[ao]/.test(end)) {
      if (/cer$/.test(v.base) && stem.endsWith('c')) stem = stem.slice(0, -1) + 'ç';
      else if (/g[ei]r$/.test(v.base) && stem.endsWith('g')) stem = stem.slice(0, -1) + 'j';
      else if (/gu[ei]r$/.test(v.base) && stem.endsWith('gu')) stem = stem.slice(0, -1);
    }
    if (v.vs && /[aou]$/.test(stem)) {
      // stressed hiatus i gets an accent: saí, saímos, saía, incluído (but saiu, saindo)
      if (/^i/.test(end) && end !== 'iu' && !/^in/.test(end)) end = 'í' + end.slice(1);
      if (/air$/.test(v.base) && end === 'o') end = 'io'; // saio
    }
    return stem + end;
  }

  // stem in stem-stressed forms
  function changedStem(v, i, mood) {
    const s = v.stem;
    switch (v.st) {
      case 'ei': // passear → passei-, odiar → odei- (present + subjunctive 1-3 sg, 3 pl)
        if (![0, 1, 2, 5].includes(i)) return s;
        return s.endsWith('i') ? s.slice(0, -1) + 'ei' : s + 'i';
      case 'i': // sentir → sint- (present 1 sg, all subjunctive)
        return mood === 'subj' || i === 0 ? replaceLast(s, 'e', 'i') || s : s;
      case 'u': // dormir → durm-
        return mood === 'subj' || i === 0 ? replaceLast(s, 'o', 'u') || s : s;
      case 'o': // subir → sob- (present 2 sg, 3 sg, 3 pl)
        return mood === 'pres' && [1, 2, 5].includes(i) ? replaceLast(s, 'u', 'o') || s : s;
      default:
        return s;
    }
  }

  function presentForm(v, i) {
    const end = END.presente[v.cls][i];
    if (!v.naive && [1, 2, 5].includes(i)) {
      // constrói, dói: -óis, -ói, -oem
      if (v.st === 'oi' || (v.vs && /oer$/.test(v.base))) {
        return v.stem.slice(0, -1) + ['', 'óis', 'ói', '', '', 'oem'][i];
      }
      // sai, inclui: es → is, e → i
      if (v.vs && v.cls === 'ir' && i !== 5) return v.stem + (i === 1 ? 'is' : 'i');
    }
    return join(v, changedStem(v, i, 'pres'), end);
  }

  function accentLast(x, strongE) {
    const c = x.slice(-1);
    if (!ACC[c]) return x;
    return x.slice(0, -1) + (c === 'e' && strongE ? 'é' : ACC[c]);
  }

  // conjugation of a non-reflexive verb
  function conjugateSimple(inf, def, opts) {
    const v = analyze(inf, def, opts);
    if (!v) return null;
    const o = (!v.naive && def.o) || {};
    const t = {};
    const alt = {};
    const P = [0, 1, 2, 3, 4, 5];
    const addAlt = (tense, i, f) => {
      if (!alt[tense]) alt[tense] = P.map(() => []);
      if (f && !alt[tense][i].includes(f)) alt[tense][i].push(f);
    };
    const plain = inf.replace('ô', 'o'); // pôr → por-

    // Presente
    t.presente = P.map((i) => presentForm(v, i));
    if (def.eu && !v.naive) t.presente[0] = def.eu;
    t.presente = applyOverride(t.presente, o.presente);

    // Pretérito perfeito
    if (def.pret && !v.naive) {
      const [p1, p3, ps] = def.pret;
      t.preteritoPerfeito = [p1, ps + 'este', p3, ps + 'emos', ps + 'estes', ps + 'eram'];
    } else {
      t.preteritoPerfeito = P.map((i) => join(v, v.stem, END.preteritoPerfeito[v.cls][i]));
    }
    t.preteritoPerfeito = applyOverride(t.preteritoPerfeito, o.preteritoPerfeito);

    // Imperfeito
    t.imperfeito = applyOverride(P.map((i) => join(v, v.stem, END.imperfeito[v.cls][i])), o.imperfeito);

    // Futuro / condicional
    const fut = (!v.naive && def.fut) || plain;
    t.futuro = applyOverride(END.futuro.map((e) => fut + e), o.futuro);
    t.condicional = applyOverride(END.condicional.map((e) => fut + e), o.condicional);

    // Presente do subjuntivo
    const sEnd = END.subjuntivoPresente[v.cls];
    if (v.cls === 'ar') {
      t.subjuntivoPresente = P.map((i) => join(v, changedStem(v, i, 'subj'), sEnd[i]));
    } else if (t.presente[0].endsWith('o')) {
      // derived from 1st sg present: faço → faça, sinto → sinta, saio → saia
      const ys = t.presente[0].slice(0, -1);
      t.subjuntivoPresente = sEnd.map((e) => ys + e);
    } else {
      t.subjuntivoPresente = P.map((i) => join(v, v.stem, sEnd[i]));
    }
    t.subjuntivoPresente = applyOverride(t.subjuntivoPresente, o.subjuntivoPresente);

    // Imperfeito / futuro do subjuntivo, mais-que-perfeito simples: from 3rd pl preterite
    const x = t.preteritoPerfeito[5].replace(/ram$/, '');
    const strongE = v.cls !== 'er' || !!(def.pret && !v.naive);
    const xa = accentLast(x, strongE);
    const xs = x.replace(/í$/, 'i');
    t.subjuntivoImperfeito = applyOverride(
      [x + 'sse', x + 'sses', x + 'sse', xa + 'ssemos', xa + 'sseis', x + 'ssem'],
      o.subjuntivoImperfeito
    );
    t.subjuntivoFuturo = applyOverride(
      [xs + 'r', x + 'res', xs + 'r', xs + 'rmos', xs + 'rdes', x + 'rem'],
      o.subjuntivoFuturo
    );
    const mqpSimple = [x + 'ra', x + 'ras', x + 'ra', xa + 'ramos', xa + 'reis', x + 'ram'];

    // Infinitivo pessoal
    const ia = v.vs && v.cls === 'ir' ? plain.slice(0, -2) + 'ír' : plain; // saíres, saírem
    t.infinitivoPessoal = [inf, ia + 'es', inf, plain + 'mos', plain + 'des', ia + 'em'];

    // Particípio / gerúndio
    const participio = (!v.naive && def.part) || join(v, v.stem, v.cls === 'ar' ? 'ado' : 'ido');
    const gerundio = (!v.naive && def.ger) || join(v, v.stem, v.cls === 'ar' ? 'ando' : v.cls === 'er' ? 'endo' : 'indo');

    // Compound tenses (ter + participle)
    for (const k of COMPOUND) t[k] = TER[k].map((a) => a + ' ' + participio);
    P.forEach((i) => {
      addAlt('maisQuePerfeito', i, mqpSimple[i]);
      addAlt('maisQuePerfeito', i, HAVIA[i] + ' ' + participio);
    });
    if (def.part2 && !v.naive) {
      for (const k of COMPOUND) P.forEach((i) => addAlt(k, i, TER[k][i] + ' ' + def.part2));
      P.forEach((i) => addAlt('maisQuePerfeito', i, HAVIA[i] + ' ' + def.part2));
    }

    // Imperativo: tu = 3rd sg present, vós = 2nd pl present without -s, rest = subjunctive
    t.imperativo = applyOverride(
      [null, (!v.naive && def.impT) || t.presente[2], t.subjuntivoPresente[2], t.subjuntivoPresente[3],
        t.presente[4].replace(/s$/, ''), t.subjuntivoPresente[5]],
      o.imperativo
    );
    t.imperativoNegativo = [null, ...[1, 2, 3, 4, 5].map((i) => 'não ' + t.subjuntivoPresente[i])];

    // extra accepted forms from the database (e.g. faze, dize)
    if (def.alt && !v.naive) {
      for (const k of Object.keys(def.alt)) {
        def.alt[k].forEach((f, i) => [].concat(f || []).forEach((g) => addAlt(k, i, g)));
      }
    }
    const ordered = {};
    for (const tn of TENSES) ordered[tn.id] = t[tn.id];
    return { tenses: ordered, alternatives: alt, participio, gerundio };
  }

  // Prefix verbs (manter ← ter, compor ← pôr)
  const PREFIX_ACCENT = { tem: 'tém', tens: 'téns', vem: 'vém', vens: 'véns', 'pôr': 'por' };
  function prefixForms(prefix, res) {
    const fix = (f) => {
      if (f == null) return f;
      if (f.startsWith('não ')) return 'não ' + fix(f.slice(4));
      if (f.includes(' ')) {
        const parts = f.split(' ');
        parts[parts.length - 1] = fix(parts[parts.length - 1]);
        return parts.join(' ');
      }
      return prefix + (PREFIX_ACCENT[f] || f);
    };
    const t = {};
    for (const k of Object.keys(res.tenses)) t[k] = res.tenses[k].map(fix);
    const alt = {};
    for (const k of Object.keys(res.alternatives)) alt[k] = res.alternatives[k].map((a) => a.map(fix));
    return { tenses: t, alternatives: alt, participio: prefix + res.participio, gerundio: prefix + res.gerundio };
  }

  function resolveDef(inf, db) {
    const def = db[inf] || null;
    const reflexive = /-se$/.test(inf);
    const base = reflexive ? inf.slice(0, -3) : inf;
    let grammar = def || {};
    if (reflexive && db[base]) {
      // inherit grammar from the base verb, own keys take precedence
      const { en, ...baseGrammar } = db[base];
      grammar = Object.assign({}, baseGrammar, def || {});
    }
    // unknown compounds of pôr (repor, antepor …)
    if (!grammar.like && !db[base] && base !== 'pôr' && /por$/.test(base) && db['pôr']) {
      grammar = Object.assign({}, grammar, { like: 'pôr' });
    }
    return { def, grammar, reflexive, base };
  }

  function conjugateBase(base, grammar, db, opts) {
    if (grammar.like && !(opts && opts.naive)) {
      const likeDef = db[grammar.like] || {};
      const likeInf = grammar.like === 'pôr' ? 'por' : grammar.like;
      const prefix = base.slice(0, base.length - likeInf.length);
      const r = conjugateSimple(grammar.like, likeDef, opts);
      if (!r) return null;
      const p = prefixForms(prefix, r);
      // own keys of the prefix verb (e.g. a different participle) win
      if (grammar.part) p.participio = grammar.part;
      return p;
    }
    return conjugateSimple(base, grammar, opts);
  }

  function clsOf(base) {
    const m = base.match(/(ar|er|ir|ôr|or)$/);
    return m ? (m[1] === 'ôr' ? 'or' : m[1]) : null;
  }

  // grammar of a verb (incl. inheritance from the base verb or like verb)
  function grammarOf(inf, db) {
    db = db || {};
    const { grammar, reflexive, base } = resolveDef(inf, db);
    const g = grammar.like ? Object.assign({}, db[grammar.like] || {}, { like: grammar.like }) : grammar;
    const c = clsOf(base);
    return { g, base, reflexive, cls: c === 'er' && /or$/.test(base) ? 'or' : c };
  }

  const GRAMMAR_KEYS = ['st', 'eu', 'pret', 'fut', 'impT', 'part', 'ger', 'o', 'like'];

  function isIrregular(inf, db) {
    db = db || {};
    const { grammar, base } = resolveDef(inf, db);
    if (GRAMMAR_KEYS.some((k) => grammar[k])) return true;
    // spelling changes (ficar, conhecer, seguir, passear, sair, incluir, doer) count as irregular
    return /(car|gar|çar|cer|g[ei]r|gu[ei]r|ear|air|[^gq]uir|oer|[ôo]r)$/.test(base);
  }

  // enclitic pronoun: levanto-me, levantamo-nos
  function addEnclitic(f, pron) {
    if (pron === 'nos' && /mos$/.test(f)) return f.slice(0, -1) + '-nos';
    return f + '-' + pron;
  }

  const MESO = { futuro: END.futuro, condicional: END.condicional };
  const SUBJ = ['subjuntivoPresente', 'subjuntivoImperfeito', 'subjuntivoFuturo'];

  // reflexive variants of one form: [main, ...alternatives]
  function reflVariants(f, i, tense) {
    const R = REFL[i];
    if (SUBJ.includes(tense)) return [R + ' ' + f];
    if (MESO[tense]) {
      const e = MESO[tense][i];
      const out = [R + ' ' + f];
      if (f.endsWith(e)) out.push(f.slice(0, -e.length) + '-' + R + '-' + e); // levantar-me-ei
      return out;
    }
    if (f.includes(' ')) {
      const sp = f.indexOf(' ');
      const aux = f.slice(0, sp), rest = f.slice(sp + 1);
      const out = [aux + ' ' + R + ' ' + rest, R + ' ' + f];
      if (!/^(ter|haver)(ei|ás|á|emos|eis|ão|ia|ias|íamos|íeis|iam)$/.test(aux)) out.push(addEnclitic(aux, R) + ' ' + rest);
      return out;
    }
    return [R + ' ' + f, addEnclitic(f, R)];
  }

  // opts.naive: plain regular pattern without spelling rules (to highlight deviations)
  function conjugate(inf, db, opts) {
    db = db || {};
    inf = inf.trim().toLowerCase();
    const { def, grammar, reflexive, base } = resolveDef(inf, db);
    const r = conjugateBase(base, grammar, db, opts);
    if (!r) return null;
    const out = {
      inf,
      en: def ? def.en : reflexive && db[base] ? db[base].en : null,
      known: !!def,
      reflexive,
      irregular: isIrregular(inf, db),
      participio: r.participio,
      gerundio: reflexive ? r.gerundio + '-se' : r.gerundio,
      tenses: {},
      alternatives: {},
    };
    if (!reflexive) {
      out.tenses = r.tenses;
      out.alternatives = r.alternatives;
      return out;
    }
    const alt = {};
    const push = (k, i, list) => {
      if (!alt[k]) alt[k] = [[], [], [], [], [], []];
      for (const f of list) if (f && !alt[k][i].includes(f)) alt[k][i].push(f);
    };
    for (const k of Object.keys(r.tenses)) {
      const forms = r.tenses[k];
      if (k === 'imperativo') {
        out.tenses.imperativo = forms.map((f, i) => (f == null ? null : addEnclitic(f, REFL[i])));
        [1, 2, 5].forEach((i) => push(k, i, [REFL[i] + ' ' + forms[i]])); // BR colloquial: se levante
      } else if (k === 'imperativoNegativo') {
        out.tenses[k] = forms.map((f, i) => (f == null ? null : 'não ' + REFL[i] + ' ' + f.slice(4)));
      } else {
        out.tenses[k] = forms.map((f, i) => {
          if (f == null) return null;
          const vs = reflVariants(f, i, k);
          push(k, i, vs.slice(1));
          return vs[0];
        });
      }
    }
    for (const k of Object.keys(r.alternatives)) {
      r.alternatives[k].forEach((list, i) => {
        if (k === 'imperativo') push(k, i, list.map((f) => addEnclitic(f, REFL[i])));
        else if (k === 'imperativoNegativo') push(k, i, list.map((f) => 'não ' + REFL[i] + ' ' + f.replace(/^não /, '')));
        else for (const f of list) push(k, i, reflVariants(f, i, k));
      });
    }
    out.alternatives = alt;
    return out;
  }

  function isInfinitive(s) {
    return /^[a-zçáâãàéêíóôõú]+(ar|er|ir|or|ôr)(-se)?$/.test(s.trim().toLowerCase());
  }

  const api = {
    PERSONS, PERSONS_SHORT, IMP_PERSONS, SHORT_IMP, TENSES, REFL,
    DEFAULT_PERSONS: [0, 2, 3, 5],
    DEFAULT_TENSES: ['presente', 'preteritoPerfeito', 'imperfeito'],
    COMPOUND,
    IMP_TENSES: ['imperativo', 'imperativoNegativo'],
    MODEL_VERBS: ['falar', 'comer', 'partir'],
    ACCENT_KEYS: ['á', 'â', 'ã', 'à', 'ç', 'é', 'ê', 'í', 'ó', 'ô', 'õ', 'ú'],
    PLACEHOLDER: { reflexive: 'me / te / se …', negImp: 'não …' },
    LOCALE: 'pt-BR',
    PERSON_CHIPS: ['eu', 'tu', 'ele/ela/você', 'nós', 'vós', 'eles/vocês'],
    TABLE_PERSONS: ['eu', 'tu', 'ele/ela', 'nós', 'vós', 'eles/elas'],
    conjugate, isInfinitive, isIrregular, stripAccents, addEnclitic, grammarOf,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Conj = api;
})(typeof self !== 'undefined' ? self : this);
