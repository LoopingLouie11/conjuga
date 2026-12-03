(function () {
  'use strict';
  // Gemeinsame Hilfen für alle App-Module: DOM, Escaping, Übersetzung, Verb-Cache, Zeit-/Wiederholungsrechnung.
  // Die Module teilen sich ein Objekt (window.AppCore); später geladene Module hängen ihre Funktionen dort ein.
  const K = window.AppCore = {};
  const { Conj, Grammar, I18N } = window;
  const DB = window.VERBS;
  const { conjugate, isInfinitive, stripAccents, TENSES } = Conj;
  const IMP_TENSES = Conj.IMP_TENSES;
  const LOCALE = Conj.LOCALE;
  const GROUP = Object.fromEntries(Grammar.GROUPS.map((g) => [g.id, g]));
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const TENSE = Object.fromEntries(TENSES.map((t) => [t.id, t]));
  const isImp = (t) => IMP_TENSES.includes(t);
  const t = I18N.t;
  const meaning = (inf, c) => (c ? c.en : DB[inf] && DB[inf].en) || '';

  // ——— Verb-Cache ———
  const cache = new Map();
  function conj(inf) {
    if (!cache.has(inf)) cache.set(inf, conjugate(inf, DB));
    return cache.get(inf);
  }
  const ALL_VERBS = Object.keys(DB).sort((a, b) => a.localeCompare(b, LOCALE));

  // Verben je Sonderfall-Gruppe (einmal berechnet)
  let groupMembers = null;
  function members(id) {
    if (!groupMembers) {
      groupMembers = {};
      for (const v of ALL_VERBS) for (const g of Grammar.groupsOf(v, DB, Conj)) (groupMembers[g] = groupMembers[g] || []).push(v);
    }
    return groupMembers[id] || [];
  }
  const groupsOfVerb = (v) => (DB[v] || isInfinitive(v) ? Grammar.groupsOf(v, DB, Conj) : []);

  // ——— Zeit und Wiederholungsplan ———
  const MIN = 60e3, DAY = 864e5;
  // Ältere Einträge ohne Plan: zuletzt falsch → sofort fällig, zuletzt richtig → 1 Tag nach der Antwort
  function srsOf(it) {
    return {
      iv: it.iv ?? (it.last ? 1 : 0),
      due: it.due ?? (it.last === false ? 0 : (it.t || 0) + DAY),
    };
  }
  function startOfDay(ts = Date.now()) { const d = new Date(ts); d.setHours(0, 0, 0, 0); return d.getTime(); }
  function dayKey(ts = Date.now()) {
    const d = new Date(ts);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
  function inTime(ts) {
    const days = Math.round((startOfDay(ts) - startOfDay()) / DAY);
    if (days <= 0) {
      const s = (ts - Date.now()) / 1000;
      if (s < 90) return t('time.soon');
      if (s < 3600) return t('time.inMinutes', { n: Math.round(s / 60) });
      const h = Math.round(s / 3600);
      return h === 1 ? t('time.inHour') : t('time.inHours', { n: h });
    }
    if (days === 1) return t('time.tomorrow');
    if (days < 60) return t('time.inDays', { n: days });
    return t('time.inMonths', { n: Math.round(days / 30) });
  }
  function ivLabel(iv) {
    if (iv === 0) return t('time.againSoon');
    if (iv === 1) return t('time.tomorrow');
    if (iv < 60) return t('time.inDays', { n: iv });
    return t('time.inMonths', { n: Math.round(iv / 30) });
  }

  function dayStreak(days, goal) {
    let n = 0;
    const d = new Date();
    if ((days[dayKey(d)] || 0) < goal) d.setDate(d.getDate() - 1);
    while ((days[dayKey(d)] || 0) >= goal) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }

  // ——— Bedienelemente ———
  function chip(label, on, onClick) {
    const b = document.createElement('button');
    b.className = 'chip' + (on ? ' on' : '');
    b.textContent = label;
    b.addEventListener('click', onClick);
    return b;
  }
  function segmented(el, options, value, onChange, rerender) {
    el.innerHTML = '';
    options.forEach(([v, label]) => {
      const b = document.createElement('button');
      b.textContent = label;
      b.className = v === value ? 'on' : '';
      b.addEventListener('click', () => { onChange(v); rerender(); });
      el.appendChild(b);
    });
  }
  // Englisch hat keine reflexiven Verben → kein Filter „Reflexive“
  const BASE_SETS = ['all', 'irregular', 'regular', 'reflexive', 'favorites'].filter((v) => v !== 'reflexive' || window.COURSE.id !== 'en').map((v) => [v, t('set.' + v)]);

  Object.assign(K, {
    $, esc, t, TENSE, isImp, GROUP, stripAccents, meaning, MIN, DAY,
    conj, ALL_VERBS, members, groupsOfVerb,
    srsOf, startOfDay, dayKey, inTime, ivLabel, dayStreak, chip, segmented, BASE_SETS,
  });
})();
