/*
 * Tippen zum Übersetzen (offline): Lookup.word(form, ctx) → { text, sub, add?, none? }
 * Reihenfolge: (a) Glossar des Textes · (b) Vokabeln (inkl. Pakete, eigene Wörter) · (c) konjugierte Verbformen · (d) nichts.
 * Lookup.attach(containerEl, ctx) macht die Wörter im Container antippbar (Popover mit Übersetzung, Vorlesen, „Add to my words“).
 * ctx: { gloss?: { form: {en}|string }, sentence?: () => string }
 */
(function (root) {
  'use strict';
  const A = () => root.App;
  const LANG = () => (root.COURSE && root.COURSE.id) || 'es';
  const norm = (s) => String(s).toLowerCase().replace(/[’`´]/g, "'");
  const strip = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '');
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const L = window.I18N.tx;
  const tokenRe = /[\p{L}\p{M}]+(?:['’][\p{L}\p{M}]+)*(?:-[\p{L}\p{M}]+)*/gu;
  const TT = window.I18N.dict({
    en: { none: 'No translation available', add: '+ Add to my words', added: '✓ Added', listen: 'Listen', close: 'Close',
      inf: 'Infinitive', part: 'Past participle', ger: 'Gerund / present participle', also: 'also: ' },
    es: { none: 'No hay traducción disponible', add: '+ Añadir a mis palabras', added: '✓ Añadida', listen: 'Escuchar', close: 'Cerrar',
      inf: 'Infinitivo', part: 'Participio pasado', ger: 'Gerundio / participio presente', also: 'también: ' },
  });
  const T = TT;

  // ——— Vokabel-Index ———
  const ART = /^(?:el\/la|los\/las|o\/a|os\/as|le\/la|il\/lo|il\/la|i\/gli|l'|el|la|los|las|o|a|os|as|um|uma|le|les|il|lo|i|gli|un|una|une|un')\s*/;
  const ART_EN = /^(?:the|an|to|a)\s+/;
  let VI = null, VIsig = '';
  function keysOf(es) {
    const out = [];
    const s = String(es || '').replace(/\(.*?\)/g, ' ').trim();
    for (let part of s.split(/\s*[,;]\s*|\s+\/\s+/)) {
      part = norm(part.trim());
      if (!part) continue;
      let p = part;
      if (LANG() === 'en') p = p.replace(ART_EN, '').trim();
      else {
        if (/\s|'/.test(p)) p = p.replace(ART, '');
        p = p.replace(/^(?:se|s')\s*/, (m) => (/\p{L}/u.test(p.slice(m.length)) ? '' : m)).trim();
      }
      if (!p || /\s/.test(p)) continue;
      const m = /^(\p{L}+)\/(\p{L}{1,3})$/u.exec(p);
      if (m) {
        out.push(m[1]);
        const b = m[1], suf = m[2];
        out.push(/[aeiouáéíóúãõ]$/.test(b) && /^[aeiou]/.test(suf) ? b.slice(0, -1) + suf : b + suf);
      } else if (!p.includes('/')) out.push(p);
    }
    return out;
  }
  function vocabIndex() {
    const V = root.Vocab;
    const list = (V && V.allWords ? V.allWords() : root.VOCAB) || [];
    const sig = list.length + ':' + (root.VOCAB ? root.VOCAB.length : 0);
    if (VI && sig === VIsig) return VI;
    VIsig = sig;
    VI = { exact: new Map(), plain: new Map() };
    for (const w of list) {
      if (!w || !w.es) continue;
      for (const k of keysOf(w.es)) {
        if (!VI.exact.has(k)) VI.exact.set(k, w);
        const sk = strip(k);
        if (!VI.plain.has(sk)) VI.plain.set(sk, w);
      }
    }
    return VI;
  }
  const vget = (k) => { const ix = vocabIndex(); return ix.exact.get(k) || ix.plain.get(strip(k)) || null; };

  // einfache Plural-/Femininum-Rückführungen je Sprache: [Endung, Ersatz]
  const RULES = {
    es: [['ces', 'z'], ['es', ''], ['s', ''], ['as', 'o'], ['a', 'o'], ['ona', 'ón'], ['ora', 'or']],
    pt: [['ões', 'ão'], ['ães', 'ão'], ['ais', 'al'], ['eis', 'el'], ['óis', 'ol'], ['is', 'il'], ['ns', 'm'], ['es', ''], ['s', ''], ['as', 'o'], ['a', 'o'], ['ora', 'or']],
    fr: [['aux', 'al'], ['x', ''], ['s', ''], ['ée', 'é'], ['euse', 'eur'], ['trice', 'teur'], ['ère', 'er'], ['ive', 'if'], ['elle', 'el'], ['ienne', 'ien'], ['enne', 'en'], ['onne', 'on'], ['e', '']],
    en: [['ies', 'y'], ['ves', 'f'], ['es', ''], ['s', ''], ['ied', 'y'], ['ed', ''], ['ed', 'e'], ['ing', ''], ['ing', 'e'], ['ier', 'y'], ['er', ''], ['est', ''], ['ly', ''], ['nning', 'n'], ['tting', 't'], ['pping', 'p'], ['gging', 'g'], ['bbing', 'b'], ['dding', 'd']],
    it: [['chi', 'co'], ['ghi', 'go'], ['che', 'ca'], ['ghe', 'ga'], ['ii', 'io'], ['i', 'o'], ['i', 'e'], ['e', 'a'], ['e', 'o'], ['a', 'o'], ['essa', 'e'], ['trice', 'tore']],
  };
  function reductions(c) {
    const rules = RULES[LANG()] || RULES.es;
    let level = [c];
    const seen = new Set([c]), out = [];
    for (let d = 0; d < 2; d++) {
      const nxt = [];
      for (const b of level) {
        for (const [suf, rep] of rules) {
          if (b.length - suf.length < 2 || !b.endsWith(suf)) continue;
          const r = b.slice(0, -suf.length) + rep;
          if (seen.has(r)) continue;
          seen.add(r); out.push(r); nxt.push(r);
        }
      }
      level = nxt;
    }
    return out;
  }

  // ——— Verbformen-Index ———
  let FI = null, FIlang = '';
  function formIndex() {
    if (FI && FIlang === LANG()) return FI;
    FIlang = LANG();
    FI = { exact: new Map(), plain: new Map() };
    const C = root.Conj, VB = root.VERBS, app = A();
    if (!C || !VB || !app || !app.conj) return FI;
    const skipT = new Set([...(C.COMPOUND || []), ...(C.IMP_TENSES || [])]);
    const imp = new Set(C.IMP_TENSES || []);
    const add = (form, rec) => {
      const k = norm(form);
      if (k.length < 2) return;
      for (const [m, key] of [[FI.exact, k], [FI.plain, strip(k)]]) {
        let arr = m.get(key);
        if (!arr) m.set(key, (arr = []));
        if (!arr.some((x) => x.verb === rec.verb && x.tense === rec.tense && x.person === rec.person)) arr.push(rec);
      }
    };
    const clitic = (f) => { const t = f.trim().split(/\s+/); return t.length > 1 && t.slice(0, -1).every((x) => x.length <= 3 || /'$/.test(x)) ? t[t.length - 1] : null; };
    const feed = (verb, tn, forms, kind) => {
      forms.forEach((f, p) => {
        if (!f) return;
        const single = /\s/.test(f) ? clitic(f) : f;
        if (single && !/\s/.test(single)) add(single, { verb, tense: tn, person: p, kind });
      });
    };
    for (const verb of Object.keys(VB)) {
      add(verb, { verb, tense: null, person: -1, kind: 'inf' });
      let c;
      try { c = app.conj(verb); } catch (e) { continue; }
      if (!c || !c.tenses) continue;
      for (const tn of C.TENSES) {
        if (skipT.has(tn.id) && !imp.has(tn.id)) continue;
        if (!c.tenses[tn.id]) continue;
        feed(verb, tn.id, c.tenses[tn.id], imp.has(tn.id) ? 'imp' : 'f');
      }
      if (c.participio) add(c.participio, { verb, tense: null, person: -1, kind: 'part' });
      if (c.gerundio) add(c.gerundio, { verb, tense: null, person: -1, kind: 'ger' });
    }
    return FI;
  }
  const fget = (k) => { const ix = formIndex(); return ix.exact.get(k) || ix.plain.get(strip(k)) || null; };

  function verbHit(recs, form) {
    const C = root.Conj, VB = root.VERBS;
    const byVerb = [];
    // normale Formen vor Imperativ, Infinitiv/Partizip zuerst
    const rank = (r) => (r.kind === 'f' ? 1 : r.kind === 'imp' ? 2 : 0);
    for (const r of recs.slice().sort((a, b) => rank(a) - rank(b))) {
      let g = byVerb.find((x) => x.verb === r.verb);
      if (!g) byVerb.push((g = { verb: r.verb, labels: [] }));
      let lab;
      if (r.kind === 'inf') lab = T.inf;
      else if (r.kind === 'part') lab = T.part;
      else if (r.kind === 'ger') lab = T.ger;
      else {
        const tn = C.TENSES.find((x) => x.id === r.tense);
        const pers = r.kind === 'imp' ? (C.IMP_PERSONS || C.PERSONS_SHORT) : (C.PERSONS_SHORT || C.PERSONS);
        lab = (tn ? tn.name : r.tense) + (pers && pers[r.person] ? ' · ' + pers[r.person] : '');
      }
      if (!g.labels.includes(lab) && g.labels.length < 2) g.labels.push(lab);
    }
    const vs = byVerb.slice(0, 2);
    const en = (v) => (VB[v] && VB[v].en) || '';
    const text = vs.map((g) => g.verb + (en(g.verb) ? ' – ' + en(g.verb) : '')).join('  /  ');
    const sub = vs.length === 1 ? vs[0].labels.join(' / ') : vs.map((g) => g.verb + ': ' + g.labels.join(' / ')).join('; ');
    return { text, sub, add: { es: vs[0].verb, en: en(vs[0].verb) }, src: 'verb' };
  }

  // ——— Hauptfunktion ———
  function glossHit(c, ctx) {
    const g = ctx && ctx.gloss;
    if (!g) return null;
    const keys = Object.keys(g);
    for (const x of [c, c + "'"]) {
      for (const k of keys) if (norm(k) === x) return L(g[k]);
    }
    const sc = strip(c);
    for (const k of keys) { const n = strip(norm(k)); if (n === sc || n === sc + "'") return L(g[k]); }
    return null;
  }
  const trOf = (w) => (root.I18N && root.I18N.pick ? root.I18N.pick(w.de, w.en) : '') || w.en || w.de || '';

  function word(form, ctx) {
    const f = norm(form).replace(/^['-]+|[-]+$/g, '');
    const cands = [f];
    if (f.includes("'")) cands.push(f.split("'").pop());
    if (f.includes('-')) cands.push(...f.split('-').filter(Boolean));
    for (const c of cands) {
      if (!c) continue;
      const g = glossHit(c, ctx);
      if (g) return { text: g, sub: '', add: { es: c, en: g }, src: 'gloss' };
      let w = vget(c);
      const recs = fget(c);
      if (w) {
        const r = { text: trOf(w), sub: norm(w.es) === c ? '' : w.es, add: { es: w.es.replace(/\s*\(.*?\)/g, ''), en: trOf(w) }, src: 'vocab' };
        if (recs && !recs.some((x) => x.kind === 'inf' && norm(x.verb) === norm(w.es.replace(/^se\s+/, '')))) {
          const v = verbHit(recs, c);
          r.sub = (r.sub ? r.sub + ' · ' : '') + T.also + v.text.split('  /  ')[0] + (v.sub ? ' (' + v.sub.split(' / ')[0] + ')' : '');
        }
        return r;
      }
      let red = null;
      if (c.length > 3) {
        for (const r of reductions(c)) { w = vget(r); if (w) { red = w; break; } }
      }
      const redHit = () => ({ text: trOf(red), sub: red.es, add: { es: red.es.replace(/\s*\(.*?\)/g, ''), en: trOf(red) }, src: 'vocab' });
      if (recs) {
        const v = verbHit(recs, c);
        // „casas“: Nomen im Plural (casa) ist wahrscheinlicher als eine Verbform von „casarse“
        if (red && (red.pos === 'noun' || red.pos === 'adj') && recs.every((x) => x.kind === 'f')) {
          const r = redHit();
          r.sub += ' · ' + T.also + v.text.split('  /  ')[0] + (v.sub ? ' (' + v.sub.split(' / ')[0] + ')' : '');
          return r;
        }
        return v;
      }
      if (red) return redHit();
    }
    return { text: T.none, sub: '', none: true };
  }

  // ——— Popover ———
  let pop = null;
  const tapSpans = (el) => {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => (n.parentElement && n.parentElement.closest('.rd-w, button, input, textarea, script, style, .lk-skip') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
    });
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    for (const n of nodes) {
      const s = n.nodeValue;
      tokenRe.lastIndex = 0;
      let m, last = 0, any = false;
      const frag = document.createDocumentFragment();
      while ((m = tokenRe.exec(s))) {
        any = true;
        if (m.index > last) frag.appendChild(document.createTextNode(s.slice(last, m.index)));
        const sp = document.createElement('span');
        sp.className = 'rd-w';
        sp.dataset.w = m[0];
        sp.textContent = m[0];
        frag.appendChild(sp);
        last = m.index + m[0].length;
      }
      if (!any) continue;
      if (last < s.length) frag.appendChild(document.createTextNode(s.slice(last)));
      n.parentNode.replaceChild(frag, n);
    }
  };

  function sentenceOf(span, ctx) {
    if (ctx && ctx.sentence) { const s = ctx.sentence(span); if (s) return s; }
    const blk = span.closest('p, .dg-t, .ex-sentence, .vc-ex > div') || span.parentElement;
    const par = blk.textContent.replace(/\s+/g, ' ').trim();
    const sents = par.match(/[^.!?…]+[.!?…]*/g) || [par];
    const w = span.dataset.w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp('(^|[^\\p{L}])' + w + '($|[^\\p{L}])', 'u');
    return (sents.find((x) => re.test(x)) || par).trim();
  }

  function place(d, span) {
    const r = span.getBoundingClientRect();
    const vw = document.documentElement.clientWidth, vh = window.innerHeight;
    const w = Math.min(300, vw - 16);
    d.style.width = w + 'px';
    const h = d.offsetHeight;
    let top = r.bottom + 8;
    if (top + h > vh - 70) top = r.top - h - 8;
    top = Math.max(8, Math.min(top, vh - h - 8));
    d.style.top = top + 'px';
    d.style.left = Math.max(8, Math.min(r.left + r.width / 2 - w / 2, vw - w - 8)) + 'px';
  }

  function close() {
    if (!pop) return;
    pop.span.classList.remove('sel');
    pop.el.remove();
    pop = null;
  }

  function show(span, ctx) {
    close();
    const form = span.dataset.w;
    const r = word(form, ctx);
    const V = root.Vocab;
    const isAdded = () => !!(r.add && V && V.hasWord && V.hasWord(r.add.es));
    span.classList.add('sel');
    const d = document.createElement('div');
    d.className = 'rd-pop';
    d.setAttribute('role', 'dialog');
    d.innerHTML = `<div class="rd-pop-head"><b>${esc(form)}</b><button type="button" class="rd-pop-x" aria-label="${T.close}">✕</button></div>
      <div class="rd-pop-tr">${r.none ? `<span class="rd-pop-none">${esc(r.text)}</span>` : esc(r.text)}</div>
      ${r.sub ? `<div class="rd-pop-src">${esc(r.sub)}</div>` : ''}
      <div class="rd-pop-btns"><button type="button" class="btn small" data-a="say">🔊 ${T.listen}</button>
      ${r.add && r.add.en && V && V.addCustom ? `<button type="button" class="btn small ${isAdded() ? 'added' : 'primary'}" data-a="add" ${isAdded() ? 'disabled' : ''}>${isAdded() ? T.added : T.add}</button>` : ''}</div>`;
    document.body.appendChild(d);
    pop = { el: d, span, t: Date.now(), y: window.scrollY };
    place(d, span);
    d.querySelector('.rd-pop-x').addEventListener('click', close);
    d.querySelector('[data-a="say"]').addEventListener('click', () => {
      if (ctx && ctx.onSpeak) ctx.onSpeak();
      if (root.Speech) root.Speech.speak(form, { raw: true });
    });
    const add = d.querySelector('[data-a="add"]');
    if (add) add.addEventListener('click', () => {
      V.addCustom({ es: r.add.es, de: r.add.en, en: r.add.en, ex: sentenceOf(span, ctx) });
      add.disabled = true; add.classList.remove('primary'); add.classList.add('added'); add.textContent = T.added;
    });
  }

  function attach(el, ctx) {
    if (!el) return;
    tapSpans(el);
    el._lkCtx = ctx || {};
    if (el._lkBound) return;
    el._lkBound = true;
    el.addEventListener('click', (e) => {
      const s = e.target.closest('.rd-w');
      if (!s || !el.contains(s)) return;
      e.stopPropagation();
      show(s, el._lkCtx);
    });
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('pointerdown', (e) => {
      if (pop && !pop.el.contains(e.target) && !e.target.closest('.rd-w')) close();
    }, true);
    window.addEventListener('scroll', () => { if (pop && Date.now() - pop.t > 150 && Math.abs(window.scrollY - pop.y) > 3) close(); }, { passive: true, capture: true });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  }

  root.Lookup = { word, attach, close, wrap: tapSpans };
})(typeof self !== 'undefined' ? self : this);
