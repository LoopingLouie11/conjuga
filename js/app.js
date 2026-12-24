(function () {
  'use strict';
  // Navigation (Tabs, Zurück), öffentliche Schnittstelle window.App für die übrigen Module und Start der App.
  // Ladereihenfolge (index.html): core/util → core/state → core/sync-glue → practice → settings → verbs-view → stats-view → motiv → app.
  const K = window.AppCore;
  const { COURSE, I18N, Sync } = window;
  const DB = window.VERBS;
  const { $, t, stripAccents, conj } = K;
  const { state, S, save, saveLocal } = K;

  // ——— Navigation ———
  let currentTab = 'practice';
  let simpleDirty = false; // einfacher Modus wurde umgeschaltet, Tab „Üben“ muss neu aufgebaut werden
  let detailFrom = 'verbs'; // Tab, zu dem „Zurück“ aus dem Verb-Detail führt
  function show(view) {
    document.body.classList.remove('vfit'); // Vokabel-Lernansicht setzt das wieder
    document.querySelectorAll('.view').forEach((v) => v.classList.add('hidden'));
    $('#view-' + view).classList.remove('hidden');
    $('#backBtn').classList.toggle('hidden', view !== 'detail');
    $('#settingsBtn').classList.toggle('hidden', view !== 'practice' && view !== 'vocab');
    $('#title').textContent = t('view.' + view);
    window.scrollTo(0, 0);
  }
  function setTab(tab) {
    if (tab === 'verbs') { K.showVerbsMode(); tab = 'grammar'; } // Verben liegen im Tab „Grammatik“
    currentTab = tab;
    document.querySelectorAll('.tabbar button').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
    show(tab);
    if (tab === 'stats') K.renderStats();
    if (tab === 'grammar') K.renderGrammar();
    if (tab === 'lessons' && (window.Learn || window.Lessons)) (window.Learn || window.Lessons).render();
    if (tab === 'vocab' && window.Vocab) window.Vocab.show();
    if (tab === 'practice') {
      K.renderFocusBanner();
      if (simpleDirty) { simpleDirty = false; K.renderPracticeSeg(); K.nextQuestion(); } // Modus gewechselt: Übungsart neu bestimmen
      else if (!K.hasQuestion()) K.nextQuestion();
    }
  }
  document.querySelectorAll('.tabbar button').forEach((b) => b.addEventListener('click', () => setTab(b.dataset.tab)));
  const scrollPos = {};
  // Vom Verb-Detail aufgerufen: Herkunft und Scrollposition merken
  function rememberDetail(from) { scrollPos[from] = window.scrollY; detailFrom = from; }
  $('#backBtn').addEventListener('click', () => {
    if (currentTab === 'lessons' && (window.Learn || window.Lessons) && (window.Learn || window.Lessons).back()) return;
    setTab(detailFrom);
    window.scrollTo(0, scrollPos[detailFrom] || 0);
  });

  window.App = {
    get state() { return state; },
    S, $, esc: K.esc, save, t, conj, stripAccents, strip: stripAccents,
    addActivity: K.addActivity, goalHtml: K.goalHtml, startOfDay: K.startOfDay, inTime: K.inTime, dayKey: K.dayKey, dayStreak: K.dayStreak,
    allStats: K.allStats, lessonDone: K.lessonDone, LESSON_PASS: K.LESSON_PASS, renderScore: K.renderScore, nextQuestion: K.nextQuestion, renderStats: K.renderStats, syncNow: K.syncNow,
    renderPracticeSeg: K.renderPracticeSeg, openProfile: K.openProfile, openSheet: K.openSheet, motivWrap: K.motivWrap, motivClose: K.motivClose,
    setTitle: (txt) => { $('#title').textContent = txt; },
    setBack: (on) => $('#backBtn').classList.toggle('hidden', !on),
    dueCount: K.dueCount, verbsForSet: K.verbsForSet, allowedPersons: K.allowedPersons, judge: K.judge, record: K.record,
    isMistake: K.isMistake, mistakeCleared: K.mistakeCleared, mistakeProgress: K.mistakeProgress, trackMistake: K.trackMistake, TENSE: K.TENSE, meaning: K.meaning,
    hasVerb: (inf) => !!DB[inf],
    openVerb: (inf, from) => K.openDetail(inf, from),
    currentTab: () => currentTab,
    simple: () => !!(window.Theme && window.Theme.getSimple && window.Theme.getSimple()),
    motivSync: K.motivSync,
    needVocab: () => COURSE.needVocab(),
  };
  Object.assign(K, { show, setTab, rememberDetail, currentTab: () => currentTab });

  document.addEventListener('simple-change', () => { simpleDirty = true; });

  // Vokabeldaten nachgeladen: Statistik-Ansicht aktualisieren
  document.addEventListener('vocab-ready', () => { if (currentTab === 'stats') K.renderStats(); });

  // Flagge des aktiven Kurses in der Kopfzeile; Tippen öffnet die Kurswahl
  $('#courseFlag').textContent = COURSE.flag;
  $('#courseFlag').title = COURSE.name;
  $('#courseFlag').addEventListener('click', () => K.openProfile('settings', '#courseCard'));

  // iOS: Eingabefeld beim Fokussieren über die Tastatur scrollen
  document.addEventListener('focusin', (e) => {
    const el = e.target;
    if (!el.matches || !el.matches('input:not([type=file]):not([type=checkbox]), textarea, select') || document.body.classList.contains('vfit')) return;
    setTimeout(() => { try { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (x) { /* egal */ } }, 320);
  });

  // ——— Start ———
  K.motivWrap();
  I18N.apply();
  saveLocal();
  K.renderVerbFilter();
  K.renderPracticeSeg();
  K.renderScore();
  setTab('practice');
  const invite = Sync.codeFromUrl();
  // welcome.js wird erst nach app.js geladen → erst nach dem Parsen aufrufen
  const welcome = (user) => {
    const go = () => { if (window.Welcome) window.Welcome.maybeShow({ user }); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
  };
  if (invite) {
    const before = Sync.load();
    if (before && before.code === invite) { K.syncNow(); welcome(before.user); }
    else K.loginWith(invite)
      .then((ok) => { if (ok && !$('#view-stats').classList.contains('hidden')) K.renderStats(); if (ok) welcome(Sync.load()?.user || ''); })
      .catch((e) => { alert(t('sync.loginFail', { msg: e.message })); welcome(''); });
  } else {
    welcome('');
    if (Sync.load()) K.syncNow();
    else {
      // Lokaler Speicher leer (neues Home-Bildschirm-Icon, Safari hat aufgeräumt) → still per Cookie wieder anmelden
      Sync.restore().then((cfg) => { if (cfg && !Sync.load()) return K.loginWith(null, cfg); }).catch(() => {});
    }
  }

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    // Neue Version aktiv → einmal neu laden, damit sie sofort sichtbar ist
    const hadController = !!navigator.serviceWorker.controller;
    let reloading = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController || reloading) return;
      reloading = true;
      if (Sync.load() && K.syncPending()) K.syncNow().finally(() => location.reload());
      else location.reload();
    });
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' })
      .then((reg) => {
        // Sprachpaket dieses Kurses offline vorhalten (der Service Worker cacht vorab nur den Kern)
        navigator.serviceWorker.ready.then((r) => r.active && r.active.postMessage({ cache: COURSE.files.concat(COURSE.vocabFile).map((f) => './' + f) }));
        // Beim Zurückkehren in die App nach Updates suchen
        document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
      })
      .catch(() => {});
  }
})();
