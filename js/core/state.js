(function () {
  'use strict';
  // Lernstand: localStorage laden (Schlüssel COURSE.storeKey), Geräte-Felder für den Abgleich, save() und allStats().
  const K = window.AppCore;
  const { COURSE, Conj } = window;
  const DEFAULT_TENSES = Conj.DEFAULT_TENSES;
  const STORE_KEY = COURSE.storeKey; // Spanisch: conjuga:v1 – nie ändern (Datenformat siehe docs/courses.md)
  const defaults = {
    settings: {
      tenses: DEFAULT_TENSES.slice(),
      persons: Conj.DEFAULT_PERSONS.slice(),
      verbSet: 'all',
      mode: 'single',
      accents: 'lenient',
      focusVerb: null,
      practiceMode: 'srs', // 'srs' = Wiederholen, 'free' = Frei üben
      dailyGoal: 30,
      newPerDay: 20,
    },
    favorites: [],
    stats: { total: { r: 0, w: 0 }, best: 0, byTense: {}, items: {}, days: {} },
  };
  let state;
  try {
    const saved = JSON.parse(localStorage.getItem(STORE_KEY) || '{}');
    const fresh = structuredClone(defaults); // tiefe Kopie, damit die Vorlage nie verändert wird
    state = {
      ...saved,
      settings: { ...fresh.settings, ...(saved.settings || {}) },
      favorites: saved.favorites || [],
      stats: { ...fresh.stats, ...(saved.stats || {}) },
    };
  } catch (e) {
    state = structuredClone(defaults);
  }
  // Sync-Felder: eigene Geräte-ID, Lernstände anderer Geräte, Zeitstempel
  state.deviceId = state.deviceId || (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
  state.others = state.others || {};
  state.resetAt = state.resetAt || 0;
  state.favUpdated = state.favUpdated || 0;
  state.statsUpdated = state.statsUpdated || 0;
  // Tagesziel aus dem Willkommensbildschirm, der danach den Kurs gewechselt hat
  try {
    const pg = +localStorage.getItem('conjuga:welcomeGoal');
    if (pg) { state.settings.dailyGoal = pg; localStorage.removeItem('conjuga:welcomeGoal'); }
  } catch (e) { /* kein Speicher */ }

  let mergedCache = null;
  const saveLocal = () => { mergedCache = null; localStorage.setItem(STORE_KEY, JSON.stringify(state)); };
  const save = () => { saveLocal(); K.scheduleSync(); };
  const S = () => state.settings;
  // Grammatik-Lektion bestanden? Spanisch: erst bei 100 % (ältere Einträge mit weniger zählen als offen, der Bestwert bleibt erhalten);
  // andere Kurse: ab 80 % (Feld done).
  const LESSON_PASS = COURSE.id === 'es' ? 100 : 80;
  const lessonDone = (x) => !!(x && x.done && (LESSON_PASS < 100 || (x.best || 0) >= LESSON_PASS));

  // Lernstand aller Geräte zusammenführen (eigene Zählungen + die der anderen Geräte)
  function allStats() {
    if (mergedCache) return mergedCache;
    const others = Object.values(state.others).filter((d) => d && d.stats && d.updated >= state.resetAt);
    if (!others.length) return (mergedCache = state.stats);
    const m = { total: { r: 0, w: 0 }, best: 0, byTense: {}, items: {}, days: {}, lessons: {}, reading: {}, dialogues: {}, speaking: { tries: 0, good: 0 }, race: { best: 0, runs: 0, t: 0 }, mistakesCleared: {}, riddle: {}, lessonEx: {} };
    for (const s of [state.stats, ...others.map((d) => d.stats)]) {
      m.total.r += s.total?.r || 0;
      m.total.w += s.total?.w || 0;
      m.best = Math.max(m.best, s.best || 0);
      for (const [k, b] of Object.entries(s.byTense || {})) {
        const t = m.byTense[k] || (m.byTense[k] = { r: 0, w: 0 });
        t.r += b.r || 0; t.w += b.w || 0;
      }
      for (const [id, l] of Object.entries(s.lessons || {})) {
        const x = m.lessons[id];
        if (!x) { m.lessons[id] = { ...l }; continue; }
        x.best = Math.max(x.best || 0, l.best || 0);
        x.done = !!(x.done || l.done);
        if ((l.t || 0) > (x.t || 0)) { x.rv = l.rv; x.ri = l.ri; } // Auffrischungsplan: neuester Stand gewinnt
        x.t = Math.max(x.t || 0, l.t || 0);
      }
      for (const [id, l] of Object.entries(s.reading || {})) {
        const x = m.reading[id];
        if (!x) { m.reading[id] = { ...l }; continue; }
        x.score = Math.max(x.score || 0, l.score || 0); x.done = !!(x.done || l.done); x.t = Math.max(x.t || 0, l.t || 0);
      }
      for (const [id, l] of Object.entries(s.dialogues || {})) {
        const x = m.dialogues[id];
        if (!x) { m.dialogues[id] = { ...l }; continue; }
        x.best = Math.max(x.best || 0, l.best || 0); x.done = !!(x.done || l.done); x.t = Math.max(x.t || 0, l.t || 0);
      }
      if (s.race) { m.race.best = Math.max(m.race.best, s.race.best || 0); m.race.runs += s.race.runs || 0; m.race.t = Math.max(m.race.t, s.race.t || 0); }
      for (const [k, c] of Object.entries(s.mistakesCleared || {})) if (!m.mistakesCleared[k] || (c.t || 0) > (m.mistakesCleared[k].t || 0)) m.mistakesCleared[k] = c; // „Meine Fehler“: neuester Stand gewinnt
      for (const [k, x] of Object.entries(s.lessonEx || {})) if (!m.lessonEx[k] || (x.t || 0) > (m.lessonEx[k].t || 0)) m.lessonEx[k] = x; // Grammatik-Übungen zum Wiederholen: neuester Stand gewinnt
      for (const [d, r] of Object.entries(s.riddle || {})) if (!m.riddle[d] || (r.t || 0) > (m.riddle[d].t || 0)) m.riddle[d] = r; // Geheimwort: ein Ergebnis je Tag, neuestes gewinnt
      m.speaking.tries += s.speaking?.tries || 0;
      m.speaking.good += s.speaking?.good || 0;
      for (const [d, n] of Object.entries(s.days || {})) m.days[d] = (m.days[d] || 0) + n;
      for (const [k, it] of Object.entries(s.items || {})) {
        const x = m.items[k];
        if (!x) { m.items[k] = { ...it }; continue; }
        x.r += it.r || 0; x.w += it.w || 0; x.a = (x.a || 0) + (it.a || 0);
        if (it.f && (!x.f || it.f < x.f)) x.f = it.f;
        // Wiederholungsplan: der zuletzt geübte Stand gewinnt
        if ((it.t || 0) > (x.t || 0)) { x.last = it.last; x.t = it.t; x.iv = it.iv; x.due = it.due; }
      }
    }
    return (mergedCache = m);
  }

  // Nach Änderungen am Lernstand ohne Speichern (z. B. addActivity) den Zusammenführungs-Cache verwerfen
  const invalidateStats = () => { mergedCache = null; };
  Object.assign(K, { state, defaults, STORE_KEY, saveLocal, save, S, allStats, invalidateStats, lessonDone, LESSON_PASS });
})();
