/*
 * Spanische Konjugations-Engine.
 * Regelmäßige Bildung + Regeln für Stammwechsel, Orthografie (c→qu, g→j, c→zc, …),
 * -uir-Verben, Vokalstämme (leer, caer, oír) und Überschreibungen für unregelmäßige Verben.
 */
(function (root) {
  'use strict';

  const PERSONS = ['yo', 'tú', 'él/ella/usted', 'nosotros/-as', 'vosotros/-as', 'ellos/ellas/ustedes'];
  const PERSONS_SHORT = ['yo', 'tú', 'él', 'nosotros', 'vosotros', 'ellos'];
  const IMP_PERSONS = [null, 'tú', 'usted', 'nosotros/-as', 'vosotros/-as', 'ustedes'];
  const REFL = ['me', 'te', 'se', 'nos', 'os', 'se'];

  const TENSES = [
    { id: 'presente', name: 'Presente', en: 'Present', mood: 'Indicativo' },
    { id: 'indefinido', name: 'Pretérito indefinido', en: 'Simple past (completed)', mood: 'Indicativo' },
    { id: 'imperfecto', name: 'Pretérito imperfecto', en: 'Imperfect', mood: 'Indicativo' },
    { id: 'perfecto', name: 'Pretérito perfecto', en: 'Present perfect', mood: 'Indicativo' },
    { id: 'pluscuamperfecto', name: 'Pluscuamperfecto', en: 'Past perfect', mood: 'Indicativo' },
    { id: 'futuro', name: 'Futuro simple', en: 'Future', mood: 'Indicativo' },
    { id: 'futuroPerfecto', name: 'Futuro perfecto', en: 'Future perfect', mood: 'Indicativo' },
    { id: 'condicional', name: 'Condicional simple', en: 'Conditional', mood: 'Indicativo' },
    { id: 'condicionalPerfecto', name: 'Condicional compuesto', en: 'Conditional perfect', mood: 'Indicativo' },
    { id: 'subjuntivo', name: 'Presente de subjuntivo', en: 'Present subjunctive', mood: 'Subjuntivo' },
    { id: 'subjuntivoImperfecto', name: 'Imperfecto de subjuntivo', en: 'Imperfect subjunctive', mood: 'Subjuntivo' },
    { id: 'subjuntivoPerfecto', name: 'Pretérito perfecto de subjuntivo', en: 'Present perfect subjunctive', mood: 'Subjuntivo' },
    { id: 'imperativo', name: 'Imperativo afirmativo', en: 'Affirmative imperative', mood: 'Imperativo' },
    { id: 'imperativoNegativo', name: 'Imperativo negativo', en: 'Negative imperative', mood: 'Imperativo' },
  ];

  const END = {
    presente: {
      ar: ['o', 'as', 'a', 'amos', 'áis', 'an'],
      er: ['o', 'es', 'e', 'emos', 'éis', 'en'],
      ir: ['o', 'es', 'e', 'imos', 'ís', 'en'],
    },
    indefinido: {
      ar: ['é', 'aste', 'ó', 'amos', 'asteis', 'aron'],
      er: ['í', 'iste', 'ió', 'imos', 'isteis', 'ieron'],
      ir: ['í', 'iste', 'ió', 'imos', 'isteis', 'ieron'],
    },
    imperfecto: {
      ar: ['aba', 'abas', 'aba', 'ábamos', 'abais', 'aban'],
      er: ['ía', 'ías', 'ía', 'íamos', 'íais', 'ían'],
      ir: ['ía', 'ías', 'ía', 'íamos', 'íais', 'ían'],
    },
    subjuntivo: {
      ar: ['e', 'es', 'e', 'emos', 'éis', 'en'],
      er: ['a', 'as', 'a', 'amos', 'áis', 'an'],
      ir: ['a', 'as', 'a', 'amos', 'áis', 'an'],
    },
    futuro: ['é', 'ás', 'á', 'emos', 'éis', 'án'],
    condicional: ['ía', 'ías', 'ía', 'íamos', 'íais', 'ían'],
  };

  const HABER = {
    perfecto: ['he', 'has', 'ha', 'hemos', 'habéis', 'han'],
    pluscuamperfecto: ['había', 'habías', 'había', 'habíamos', 'habíais', 'habían'],
    futuroPerfecto: ['habré', 'habrás', 'habrá', 'habremos', 'habréis', 'habrán'],
    condicionalPerfecto: ['habría', 'habrías', 'habría', 'habríamos', 'habríais', 'habrían'],
    subjuntivoPerfecto: ['haya', 'hayas', 'haya', 'hayamos', 'hayáis', 'hayan'],
  };

  const ACC = { a: 'á', e: 'é', i: 'í', o: 'ó', u: 'ú' };
  const UNACC = { á: 'a', é: 'e', í: 'i', ó: 'o', ú: 'u' };
  const STRONG = 'aeoáéóíú';
  const VOWEL = 'aeiouáéíóúü';
  const STEM_CHANGE_PERSONS = [0, 1, 2, 5];

  function stripAccents(s) {
    return s.normalize('NFD').replace(/[̀-ͯ]/g, '');
  }

  function replaceLast(str, find, repl) {
    const i = str.lastIndexOf(find);
    return i < 0 ? null : str.slice(0, i) + repl + str.slice(i + find.length);
  }

  // e→ie, o→ue (u→ue bei jugar), e→i
  function changeStem(stem, st) {
    if (!st) return stem;
    if (st === 'ie') return replaceLast(stem, 'e', 'ie') || stem;
    if (st === 'i') return replaceLast(stem, 'e', 'i') || stem;
    if (st === 'ue') return replaceLast(stem, 'o', 'ue') || replaceLast(stem, 'u', 'ue') || stem;
    return stem;
  }

  // Zweiter Stammwechsel der -ir-Verben (sintió, durmamos, pidiendo)
  function irStem(v) {
    if (v.cls !== 'ir' || !v.st) return v.stem;
    if (v.st === 'ue') return replaceLast(v.stem, 'o', 'u') || v.stem;
    return replaceLast(v.stem, 'e', 'i') || v.stem;
  }

  // enviar → envío, continuar → continúo
  function accentWeak(stem) {
    return stem.replace(/([iu])([^iu]*)$/, (m, w, rest) => ACC[w] + rest);
  }

  // Stamm + Endung mit allen Rechtschreibregeln zusammenfügen
  function join(v, stem, end) {
    if (v.naive) return stem + end;
    if (v.cls === 'ar') {
      if (/^[eé]/.test(end)) {
        if (stem.endsWith('c')) stem = stem.slice(0, -1) + 'qu';
        else if (stem.endsWith('g')) stem = stem.slice(0, -1) + 'gu';
        else if (stem.endsWith('z')) stem = stem.slice(0, -1) + 'c';
      }
      return stem + end;
    }
    if (/^[aoáó]/.test(end)) {
      if (/g[eií]r$/.test(v.base) && stem.endsWith('g')) stem = stem.slice(0, -1) + 'j';
      else if (/guir$/.test(v.base) && stem.endsWith('gu')) stem = stem.slice(0, -1);
      else if (/c[eií]r$/.test(v.base) && stem.endsWith('c')) {
        const before = stem.slice(-2, -1);
        // Vokal + -cer/-cir → -zc- ist eine echte Unregelmäßigkeit (im Rechtschreib-Grundmuster nicht enthalten)
        if (!VOWEL.includes(before)) stem = stem.slice(0, -1) + 'z';
        else if (!v.ortho) stem = stem.slice(0, -1) + 'zc';
      }
    }
    if (v.uir && !v.ortho && stem.endsWith('u')) {
      if (/^[aeoáéó]/.test(end)) return stem + 'y' + end;
      if (/^i[aeoó]/.test(end)) return stem + 'y' + end.slice(1);
      return stem + end;
    }
    if (/[aeo]$/.test(stem)) {
      if (/^i[aeoó]/.test(end)) return stem + 'y' + end.slice(1);
      if (/^i/.test(end)) return stem + 'í' + end.slice(1);
    }
    return stem + end;
  }

  // Silbenkerne (Vokalgruppen) finden – für Akzentsetzung bei Enklitika
  function nuclei(word) {
    const res = [];
    let cur = null;
    for (let i = 0; i < word.length; i++) {
      const c = word[i];
      const isSilentU = c === 'u' && i > 0 && /[qg]/.test(word[i - 1]) && /[eiéí]/.test(word[i + 1] || '');
      if (VOWEL.includes(c) && !isSilentU) {
        const prev = i > 0 ? word[i - 1] : '';
        if (cur && cur[cur.length - 1] === i - 1 && !(STRONG.includes(c) && STRONG.includes(prev))) {
          cur.push(i);
        } else {
          cur = [i];
          res.push(cur);
        }
      } else {
        cur = null;
      }
    }
    return res;
  }

  function setChar(w, i, c) {
    return w.slice(0, i) + c + w.slice(i + 1);
  }

  // Pronomen anhängen: levanta + te → levántate
  function addEnclitic(word, pron) {
    const ns = nuclei(word);
    let w = word;
    const accIdx = [...w].findIndex((c) => UNACC[c]);
    if (accIdx >= 0) {
      const last = ns[ns.length - 1];
      if (last && last.includes(accIdx)) w = setChar(w, accIdx, UNACC[w[accIdx]]);
    } else if (ns.length >= 2) {
      const n = ns[ns.length - 2];
      const idx = n.find((i) => 'aeo'.includes(w[i])) ?? n[n.length - 1];
      w = setChar(w, idx, ACC[w[idx]] || w[idx]);
    }
    return w + pron;
  }

  function analyze(inf, def, opts) {
    const base = inf;
    const m = base.match(/(ar|er|ir|ír)$/);
    if (!m) return null;
    const cls = m[1] === 'ír' ? 'ir' : m[1];
    return {
      base,
      cls,
      stem: base.slice(0, -2),
      st: def.st || null,
      uir: /[^gq]uir$/.test(base),
      def,
      naive: !!(opts && opts.naive),
      ortho: !!(opts && opts.ortho),
    };
  }

  function applyOverride(forms, ov) {
    if (!ov) return forms;
    return forms.map((f, i) => (ov[i] != null ? ov[i] : f));
  }

  // Konjugation eines nicht-reflexiven Verbs
  function conjugateSimple(inf, def, opts) {
    const v = analyze(inf, def, opts);
    if (!v) return null;
    const o = def.o || {};
    const t = {};
    const P = [0, 1, 2, 3, 4, 5];
    const changed = (i) => {
      if (!STEM_CHANGE_PERSONS.includes(i)) return v.stem;
      let s = changeStem(v.stem, v.st);
      if (def.acc) s = accentWeak(s);
      return s;
    };

    // Presente
    t.presente = P.map((i) => join(v, changed(i), END.presente[v.cls][i]));
    if (def.yo) t.presente[0] = def.yo;
    t.presente = applyOverride(t.presente, o.presente);

    // Indefinido
    if (def.pret) {
      const ps = def.pret;
      t.indefinido = ['e', 'iste', 'o', 'imos', 'isteis', ps.endsWith('j') ? 'eron' : 'ieron'].map((e) => ps + e);
    } else {
      t.indefinido = P.map((i) => {
        const stem = i === 2 || i === 5 ? irStem(v) : v.stem;
        return join(v, stem, END.indefinido[v.cls][i]);
      });
    }
    t.indefinido = applyOverride(t.indefinido, o.indefinido);

    // Imperfecto
    t.imperfecto = applyOverride(P.map((i) => join(v, v.stem, END.imperfecto[v.cls][i])), o.imperfecto);

    // Futuro / Condicional
    const fut = def.fut || inf.replace('í', 'i');
    t.futuro = applyOverride(END.futuro.map((e) => fut + e), o.futuro);
    t.condicional = applyOverride(END.condicional.map((e) => fut + e), o.condicional);

    // Presente de subjuntivo
    if (def.yo && def.yo.endsWith('o')) {
      const ys = def.yo.slice(0, -1);
      t.subjuntivo = END.subjuntivo[v.cls].map((e) => ys + e);
    } else {
      t.subjuntivo = P.map((i) => {
        const stem = i === 3 || i === 4 ? irStem(v) : changed(i);
        return join(v, stem, END.subjuntivo[v.cls][i]);
      });
    }
    t.subjuntivo = applyOverride(t.subjuntivo, o.subjuntivo);

    // Imperfecto de subjuntivo (aus 3. Pl. Indefinido)
    const sb = t.indefinido[5].slice(0, -3);
    const sbAcc = sb.slice(0, -1) + (ACC[sb.slice(-1)] || sb.slice(-1));
    t.subjuntivoImperfecto = applyOverride(
      [sb + 'ra', sb + 'ras', sb + 'ra', sbAcc + 'ramos', sb + 'rais', sb + 'ran'],
      o.subjuntivoImperfecto
    );
    const subjImpSe = [sb + 'se', sb + 'ses', sb + 'se', sbAcc + 'semos', sb + 'seis', sb + 'sen'];

    // Participio / Gerundio
    const participio = def.part || join(v, v.stem, v.cls === 'ar' ? 'ado' : 'ido');
    const gerundio = def.ger || join(v, irStem(v), v.cls === 'ar' ? 'ando' : 'iendo');

    // Zusammengesetzte Zeiten
    for (const k of Object.keys(HABER)) t[k] = HABER[k].map((h) => h + ' ' + participio);

    // Imperativ
    const vos = inf.slice(0, -1) + 'd';
    t.imperativo = applyOverride(
      [null, def.impT || t.presente[2], t.subjuntivo[2], def.impNos || t.subjuntivo[3], vos, t.subjuntivo[5]],
      o.imperativo
    );
    t.imperativoNegativo = [null, ...[1, 2, 3, 4, 5].map((i) => 'no ' + t.subjuntivo[i])];

    return { tenses: t, participio, gerundio, subjImpSe, vosBase: vos };
  }

  // Präfix-Verben (mantener ← tener)
  function prefixForms(prefix, res) {
    const fix = (f) => {
      if (f == null) return f;
      if (f.startsWith('no ')) return 'no ' + fix(f.slice(3));
      if (f.includes(' ')) {
        const parts = f.split(' ');
        parts[parts.length - 1] = prefix + parts[parts.length - 1];
        return parts.join(' ');
      }
      let w = prefix + f;
      // mantén, propón, convén: einsilbige Basis + Präfix → Akzent nötig
      if (nuclei(f).length === 1 && /[nsaeiou]$/.test(f) && !/[áéíóú]/.test(f)) {
        const n = nuclei(w);
        const last = n[n.length - 1];
        const idx = last.find((i) => 'aeo'.includes(w[i])) ?? last[last.length - 1];
        w = setChar(w, idx, ACC[w[idx]] || w[idx]);
      }
      return w;
    };
    const t = {};
    for (const k of Object.keys(res.tenses)) t[k] = res.tenses[k].map(fix);
    return {
      tenses: t,
      participio: prefix + res.participio,
      gerundio: prefix + res.gerundio,
      subjImpSe: res.subjImpSe.map(fix),
      vosBase: prefix + res.vosBase,
    };
  }

  function resolveDef(inf, db) {
    let def = db[inf] || null;
    const reflexive = /(ar|er|ir|ír)se$/.test(inf);
    const base = reflexive ? inf.slice(0, -2) : inf;
    let grammar = def || {};
    if (reflexive && db[base]) {
      // Grammatik vom Grundverb erben, eigene Angaben haben Vorrang
      const { en, de, ...baseGrammar } = db[base];
      grammar = Object.assign({}, baseGrammar, def || {});
    }
    return { def, grammar, reflexive, base };
  }

  function conjugateBase(base, grammar, db, opts) {
    if (grammar.like) {
      const likeDef = db[grammar.like] || {};
      const prefix = base.slice(0, base.length - grammar.like.length);
      const r = conjugateSimple(grammar.like, likeDef, opts);
      return r && prefixForms(prefix, r);
    }
    return conjugateSimple(base, grammar, opts);
  }

  // Grammatik-Angaben eines Verbs (inkl. Erbe vom Grundverb bzw. like-Verb)
  function grammarOf(inf, db) {
    const { grammar, reflexive, base } = resolveDef(inf, db);
    const g = grammar.like ? Object.assign({}, db[grammar.like] || {}, { like: grammar.like }) : grammar;
    const m = base.match(/(ar|er|ir|ír)$/);
    return { g, base, reflexive, cls: m ? (m[1] === 'ír' ? 'ir' : m[1]) : null };
  }

  // Einstufung durch Vergleich der Formen:
  //   unregelmäßig  = mindestens eine Form weicht vom Rechtschreib-Grundmuster ab (tengo, pienso, conozco, construyo, envío, escrito)
  //   Rechtschreibung = regelmäßig, nur die Schreibung passt sich an (busqué, llegué, cojo, venzo, distingo, leyó)
  const sameForms = (a, b) =>
    a.participio === b.participio && a.gerundio === b.gerundio &&
    Object.keys(a.tenses).every((k) => a.tenses[k].every((f, i) => f === b.tenses[k][i]));
  // Rechtschreib-Grundmuster eines Verbs; Akzent im Stamm (envío, continúo) gehört nach RAE dazu – diese Verben sind regelmäßig
  function orthoOf(inf, db) {
    const { grammar, base } = resolveDef(inf, db || {});
    const g = grammar.like ? (db[grammar.like] || {}) : grammar;
    return conjugate(inf, g.acc ? { [base]: { acc: true } } : {}, { ortho: true });
  }
  function classify(inf, db, real) {
    real = real || conjugate(inf, db);
    const ortho = orthoOf(inf, db);
    if (!real || !ortho) return { irregular: false, spelling: false };
    if (!sameForms(real, ortho)) return { irregular: true, spelling: false };
    return { irregular: false, spelling: !sameForms(ortho, conjugate(inf, {}, { naive: true })) };
  }
  const isIrregular = (inf, db) => classify(inf, db || {}).irregular;
  const hasSpellingChange = (inf, db) => classify(inf, db || {}).spelling;

  // Regelmäßige Endung einer Form (für die farbige Markierung); null bei zusammengesetzten Zeiten
  function endingOf(inf, tense, i) {
    const base = inf.trim().toLowerCase().replace(/se$/, '');
    const m = base.match(/(ar|er|ir|ír)$/);
    if (!m) return null;
    const cls = m[1] === 'ír' ? 'ir' : m[1];
    const sub = END.subjuntivo[cls];
    switch (tense) {
      case 'presente': case 'indefinido': case 'imperfecto': case 'subjuntivo': return END[tense][cls][i];
      case 'futuro': case 'condicional': return END[tense][i];
      case 'subjuntivoImperfecto': {
        const e = cls === 'ar' ? ['ara', 'aras', 'ara', 'áramos', 'arais', 'aran'] : ['iera', 'ieras', 'iera', 'iéramos', 'ierais', 'ieran'];
        return e[i];
      }
      case 'imperativo': return [null, END.presente[cls][2], sub[2], sub[3], cls[0] + 'd', sub[5]][i];
      case 'imperativoNegativo': return i === 0 ? null : sub[i];
      default: return null;
    }
  }

  // opts.naive: reines Grundmuster ohne Rechtschreibregeln (zum Markieren von Abweichungen)
  // opts.ortho: regelmäßiges Muster mit Rechtschreibregeln (c→qu, g→j, leyó …), aber ohne -zc- und -uir → y
  function conjugate(inf, db, opts) {
    db = db || {};
    inf = inf.trim().toLowerCase();
    const { def, grammar, reflexive, base } = resolveDef(inf, db);
    const r = conjugateBase(base, grammar, db, opts);
    if (!r) return null;
    const out = {
      inf,
      en: def ? def.en : null,
      known: !!def,
      reflexive,
      irregular: false,
      spelling: false,
      participio: r.participio,
      gerundio: reflexive ? addEnclitic(r.gerundio, 'se') : r.gerundio,
      tenses: {},
      alternatives: {},
    };
    const finish = () => {
      // defektive Verben (soler): nicht existierende Zeitformen leeren
      for (const tn of grammar.defective || []) if (out.tenses[tn]) out.tenses[tn] = out.tenses[tn].map(() => null);
      if (!opts) Object.assign(out, classify(inf, db, out));
      return out;
    };
    if (!reflexive) {
      out.tenses = r.tenses;
      out.alternatives.subjuntivoImperfecto = r.subjImpSe.map((f) => [f]);
      return finish();
    }
    for (const k of Object.keys(r.tenses)) {
      if (k === 'imperativo') {
        const im = r.tenses.imperativo;
        out.tenses.imperativo = [
          null,
          addEnclitic(im[1], 'te'),
          addEnclitic(im[2], 'se'),
          addEnclitic(im[3].replace(/s$/, ''), 'nos'),
          base === 'ir' ? 'idos' : im[4].slice(0, -1).replace(/i$/, (m) => (r.vosBase.endsWith('id') ? 'í' : m)) + 'os',
          addEnclitic(im[5], 'se'),
        ];
      } else if (k === 'imperativoNegativo') {
        out.tenses[k] = r.tenses[k].map((f, i) => (f == null ? null : 'no ' + REFL[i] + ' ' + f.slice(3)));
      } else {
        out.tenses[k] = r.tenses[k].map((f, i) => (f == null ? null : REFL[i] + ' ' + f));
      }
    }
    out.alternatives.subjuntivoImperfecto = r.subjImpSe.map((f, i) => [REFL[i] + ' ' + f]);
    return finish();
  }

  function isInfinitive(s) {
    return /^[a-zñáéíóúü]+(ar|er|ir|ír)(se)?$/.test(s.trim().toLowerCase());
  }

  // Angaben für die App (gleiche Schnittstelle wie die Pakete in js/pt, js/fr, js/it – siehe docs/courses.md)
  const SHORT_IMP = [null, 'tú', 'usted', 'nosotros', 'vosotros', 'ustedes'];
  for (const tn of TENSES) {
    const s = tn.name.replace('Pretérito ', '').replace(' de subjuntivo', '').replace('Imperativo ', '');
    tn.short = s[0].toUpperCase() + s.slice(1);
  }
  const META = {
    SHORT_IMP,
    DEFAULT_PERSONS: [0, 1, 2, 3, 4, 5],
    DEFAULT_TENSES: ['presente', 'indefinido', 'imperfecto'],
    COMPOUND: ['perfecto', 'pluscuamperfecto', 'futuroPerfecto', 'condicionalPerfecto', 'subjuntivoPerfecto'],
    IMP_TENSES: ['imperativo', 'imperativoNegativo'],
    MODEL_VERBS: ['hablar', 'comer', 'vivir'],
    ACCENT_KEYS: ['á', 'é', 'í', 'ó', 'ú', 'ñ', 'ü'],
    PLACEHOLDER: { reflexive: 'me / te / se …', negImp: 'no …' },
    LOCALE: 'es',
    PERSON_CHIPS: ['yo', 'tú', 'él/ella/Ud.', 'nosotros', 'vosotros', 'ellos/Uds.'],
    TABLE_PERSONS: ['yo', 'tú', 'él/ella', 'nosotros', 'vosotros', 'ellos'],
  };

  const api = {
    ...META,
    PERSONS, PERSONS_SHORT, IMP_PERSONS, TENSES, REFL,
    conjugate, isInfinitive, isIrregular, hasSpellingChange, endingOf, orthoOf, stripAccents, addEnclitic, grammarOf,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Conj = api;
})(typeof self !== 'undefined' ? self : this);
