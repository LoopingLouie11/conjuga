(function () {
  'use strict';
  // Profil-Tab (Tab „stats“): Kopfkarte, Übersicht (Wiederholungsstatistik, Fehleranalyse), Freunde, Einstellungen.
  const K = window.AppCore;
  const { Conj, COURSE, I18N, Sync } = window;
  const { TENSES, PERSONS, IMP_PERSONS } = Conj;
  const { $, esc, t, TENSE, isImp, GROUP, conj, DAY, srsOf, startOfDay, dayKey, dayStreak, groupsOfVerb, segmented } = K;
  const { state, defaults, S, save, allStats } = K;
  // ═════════════════ PROFIL (Tab „stats“) ═════════════════
  // Kopfkarte (Avatar, Name, Serie, Tagesziel, Abzeichen-Zahl) + Reiter Overview · Friends · Settings
  const pct = (r, w) => (r + w ? Math.round((r / (r + w)) * 100) : 0);
  let profSeg = 'overview';
  const PROF_SEGS = [['overview', 'prof.overview'], ['friends', 'prof.friends'], ['settings', 'prof.settings']];
  function setProfSeg(id) {
    profSeg = id;
    document.querySelectorAll('#profSeg button').forEach((b) => { const on = b.dataset.seg === id; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    document.querySelectorAll('#view-stats .prof-pane').forEach((p) => p.classList.toggle('hidden', p.id !== 'pp-' + id));
  }
  // Profil öffnen (optional Reiter + Abschnitt, zu dem gescrollt wird)
  function openProfile(seg, targetSel) {
    if (seg) profSeg = seg;
    K.setTab('stats');
    if (targetSel) {
      const el = document.querySelector(targetSel);
      if (el) setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
    }
  }
  function renderStats() {
    const st = allStats();
    const total = st.total.r + st.total.w;
    // ——— Overview ———
    let ov = (window.Pet ? window.Pet.html() : '') + `<div class="stat-grid">
      <div class="stat"><div class="v">${total}</div><div class="l">${esc(t('stats.answers'))}</div></div>
      <div class="stat"><div class="v">${pct(st.total.r, st.total.w)}%</div><div class="l">${esc(t('stats.correct'))}</div></div>
      <div class="stat"><div class="v">${st.best || 0}</div><div class="l">${esc(t('stats.best'))}</div></div>
    </div>`;
    if (!total) ov += `<div class="card empty-card"><div class="empty-ic">📈</div><p>${esc(t('stats.empty'))}</p><button class="btn primary" id="goPractice">${esc(t('prof.startPractice'))}</button></div>`;
    if (window.Heatmap) ov += window.Heatmap.html();
    // Lernstand: Wiederholung + Vokabeln in einem Block
    const prog = srsStatsHtml(st) + (window.Vocab ? window.Vocab.statsHtml() : '');
    if (prog) ov += `<div class="ov-block adv" id="ovProgress"><div class="section-title">${esc(t('ov.progress'))}</div>${prog}</div>`;
    ov += weakHtml(st);
    if (window.Badges) ov += `<div class="card badges-card adv" id="allBadges">${window.Badges.html()}</div>`;
    // ——— Friends ———
    const fr = window.Social ? window.Social.friendsHtml() : '';
    // ——— Settings ———
    let se = `<div class="section-title first">${esc(t('course.title'))}</div><div class="card lang-card" id="courseCard"><div class="segmented course-seg" id="courseSeg">${
      COURSE.ORDER.map((id) => { const c = COURSE.ALL[id]; return `<button class="${COURSE.id === id ? 'on' : ''}" data-course="${id}" lang="${id}"><span class="flag">${c.flag}</span>${esc(c.label || c.name)}</button>`; }).join('')}</div>
      <p class="hint">${esc(t('course.hint'))}</p></div>`;
    se += `<div class="section-title">${esc(t('prof.goals'))}</div><div class="card goals-card">
      <div class="tense-group">${esc(t('prof.dailyGoal'))}</div><div class="segmented" id="pGoalSeg"></div>
      <div class="tense-group">${esc(t('prof.newPerDay'))}</div><div class="segmented" id="pNewSeg"></div>
      <p class="hint">${esc(t('settings.reviewHint'))}</p>
      ${window.Vocab ? `<div class="tense-group">${esc(t('vocab.newPerDay'))}</div><div class="segmented" id="pWordSeg"></div><p class="hint">${esc(t('vocab.newHint'))}</p>` : ''}
      <button class="btn block row-btn" id="moreSettings"><span>${esc(t('prof.moreSettings'))}</span><span aria-hidden="true">›</span></button></div>`;
    se += `<div class="section-title" id="accountTitle">${esc(t('prof.account'))}</div><div class="card sync-card" id="syncCard"></div>`;
    if (window.Social) se += window.Social.settingsHtml();
    se += `<div class="adv"><div class="section-title danger-title">${esc(t('prof.danger'))}</div><button class="btn danger-btn" id="resetStats">${esc(t('stats.reset'))}</button></div>`;
    $('#view-stats').innerHTML = `<div class="card prof-head" id="profHead"></div>
      <div class="segmented prof-seg" id="profSeg" role="tablist">${PROF_SEGS.map(([id, k]) => `<button role="tab" data-seg="${id}">${esc(t(k))}</button>`).join('')}</div>
      <div class="prof-pane" id="pp-overview">${ov}</div>
      <div class="prof-pane" id="pp-friends">${fr}</div>
      <div class="prof-pane" id="pp-settings">${se}</div>`;
    setProfSeg(profSeg);
    document.querySelectorAll('#profSeg button').forEach((b) => b.addEventListener('click', () => { setProfSeg(b.dataset.seg); window.scrollTo(0, 0); }));
    const gp = $('#goPractice');
    if (gp) gp.addEventListener('click', () => K.setTab('practice'));
    $('#courseSeg').querySelectorAll('[data-course]').forEach((b) => b.addEventListener('click', async () => {
      const id = b.dataset.course;
      if (id === COURSE.id) return;
      if (Sync.load() && K.syncPending()) await K.syncNow(); // offene Änderungen vorher sichern
      COURSE.select(id);
      location.reload();
    }));
    renderProfileGoals();
    $('#moreSettings').addEventListener('click', K.openSheet);
    K.renderSyncCard();
    if (window.Heatmap) window.Heatmap.bind();
    if (window.Pet) window.Pet.bind();
    if (window.Social) window.Social.bindStats();
    document.querySelectorAll('[data-drill]').forEach((b) => b.addEventListener('click', () => drill(b.dataset.drill)));
    document.querySelectorAll('[data-open-seg]').forEach((b) => b.addEventListener('click', () => openProfile(b.dataset.openSeg, b.dataset.target)));
    $('#resetStats').addEventListener('click', () => {
      const synced = !!Sync.load();
      if (!confirm(synced ? t('stats.resetConfirmSync') : t('stats.resetConfirm'))) return;
      state.stats = structuredClone(defaults.stats);
      state.others = {};
      state.resetAt = Date.now();
      state.statsUpdated = state.resetAt;
      K.resetSession();
      save();
      K.renderScore();
      renderStats();
    });
  }
  function renderProfileGoals() {
    const s = S();
    const again = () => { save(); K.renderScore(); renderProfileGoals(); if (window.Social) window.Social.renderHead(); };
    segmented($('#pGoalSeg'), [[10, '10'], [20, '20'], [30, '30'], [50, '50'], [100, '100']], s.dailyGoal, (v) => (s.dailyGoal = v), again);
    segmented($('#pNewSeg'), [[5, '5'], [10, '10'], [20, '20'], [30, '30'], [50, '50']], s.newPerDay, (v) => (s.newPerDay = v), again);
    if ($('#pWordSeg') && window.Vocab) {
      const vs = window.Vocab.settings();
      segmented($('#pWordSeg'), [[5, '5'], [10, '10'], [15, '15'], [20, '20'], [30, '30'], [50, '50']], vs.newPerDay, (v) => { vs.newPerDay = v; window.Vocab.goalsChanged(); }, again);
    }
  }

  // ——— Fehleranalyse: Schwachstellen nach Zeitform, Person, Sonderfall-Gruppe und Verb ———
  function analysis(st) {
    const add = (map, key, it) => { const x = map[key] || (map[key] = { r: 0, w: 0 }); x.r += it.r || 0; x.w += it.w || 0; };
    const by = { tense: {}, person: {}, group: {}, verb: {} };
    let accent = 0;
    for (const [k, it] of Object.entries(st.items || {})) {
      const [v, tid, p] = k.split('|');
      if (!TENSE[tid]) continue;
      accent += it.a || 0;
      add(by.tense, tid, it);
      add(by.person, p, it);
      add(by.verb, v, it);
      for (const g of groupsOfVerb(v)) if (!g.startsWith('reg-') && GROUP[g]) add(by.group, g, it);
    }
    const rows = [];
    for (const [type, map] of Object.entries(by)) {
      for (const [id, x] of Object.entries(map)) {
        const n = x.r + x.w;
        if (n >= (type === 'verb' ? 4 : 6) && x.w / n >= 0.12) rows.push({ type, id, n, w: x.w, rate: x.w / n });
      }
    }
    // schlechteste Quote zuerst, bei Gleichstand die häufigeren Fehler
    rows.sort((a, b) => b.rate - a.rate || b.w - a.w);
    return { rows: rows.slice(0, 8), accent };
  }
  function drillLabel(type, id) {
    if (type === 'tense') return TENSE[id].name;
    if (type === 'person') return PERSONS[id];
    if (type === 'group') return GROUP[id].name;
    return id;
  }
  // „Schwächen“: Fehleranalyse; Balken je Zeitform und die häufigsten Fehler hinter „Alle anzeigen“
  function weakHtml(st) {
    const main = analysisHtml(st);
    let more = '';
    const tenseRows = TENSES.filter((tn) => st.byTense[tn.id]);
    if (tenseRows.length) {
      more += `<div class="sub-title">${esc(t('stats.byTense'))}</div><div class="bars">`;
      tenseRows.forEach((tn) => {
        const b = st.byTense[tn.id];
        const p = pct(b.r, b.w);
        more += `<div class="bar-row"><span>${esc(tn.name)}</span><span class="n">${p}% · ${b.r + b.w}</span><div class="bar"><i style="width:${p}%"></i></div></div>`;
      });
      more += '</div>';
    }
    const mistakes = Object.entries(st.items)
      .filter(([, it]) => it.w > 0)
      .sort((a, b) => (b[1].last === false) - (a[1].last === false) || b[1].w - b[1].r - (a[1].w - a[1].r) || b[1].w - a[1].w)
      .slice(0, 20);
    let rows = '';
    mistakes.forEach(([k, it]) => {
      const [v, tid, p] = k.split('|');
      const c = conj(v);
      if (!c || !c.tenses[tid]) return;
      const labels = isImp(tid) ? IMP_PERSONS : PERSONS;
      rows += `<li><div><b>${esc(c.tenses[tid][p])}</b><div class="meta">${esc(v)} · ${esc(TENSE[tid].name)} · ${esc(labels[p])}</div></div><span class="cnt">${it.w}✗ ${it.r}✓</span></li>`;
    });
    if (rows) more += `<div class="sub-title">${esc(t('stats.mistakes'))}</div><ul class="mistakes">${rows}</ul>`;
    if (!main && !more) return '';
    const body = main ? main.replace(/^<div class="section-title">.*?<\/div>/, '') : `<div class="card analysis"><p class="hint">${esc(t('an.none'))}</p></div>`;
    return `<div class="ov-block adv" id="ovWeak"><div class="section-title">${esc(t('ov.weak'))}</div>${body}
      ${more ? `<details class="ov-more"><summary>${esc(t('ov.showAll'))}</summary>${more}</details>` : ''}</div>`;
  }
  function analysisHtml(st) {
    const { rows, accent } = analysis(st);
    if (!rows.length && !accent) return '';
    let h = `<div class="section-title">${esc(t('an.title'))}</div><div class="card analysis">`;
    if (rows.length) {
      h += `<p class="hint">${esc(t('an.intro'))}</p><ul class="weak">` + rows.map((r) => `<li>
        <div class="weak-main"><span class="weak-type">${esc(t('an.' + r.type))}</span><b>${esc(drillLabel(r.type, r.id))}</b>
          <div class="bar bad"><i style="width:${Math.round(r.rate * 100)}%"></i></div>
          <small>${esc(t('an.rate', { p: Math.round(r.rate * 100), w: r.w, n: r.n }))}</small></div>
        <button class="btn small" data-drill="${r.type}|${esc(r.id)}">${esc(t('an.practice'))}</button></li>`).join('') + '</ul>';
    } else h += `<p class="hint">${esc(t('an.none'))}</p>`;
    if (accent) h += `<p class="hint">✍️ ${esc(t('an.accent', { n: accent }))}</p>`;
    return h + '</div>';
  }
  // Gezielt üben: Auswahl auf die Schwachstelle setzen und zum Üben wechseln
  function drill(spec) {
    const [type, id] = spec.split('|');
    const s = S();
    if (type === 'tense') s.tenses = [id];
    if (type === 'person') s.persons = [Number(id)];
    if (type === 'group') { s.verbSet = 'group:' + id; s.focusVerb = null; }
    if (type === 'verb') s.focusVerb = id;
    if (window.Exercises && window.Exercises.handles(s.practiceMode)) s.practiceMode = 'srs';
    save();
    K.renderPracticeSeg();
    K.setTab('practice');
    K.nextQuestion();
  }

  function colChart(cols) {
    const max = Math.max(1, ...cols.map((c) => c.v));
    return '<div class="colchart">' + cols.map((c) =>
      `<div class="col"><b>${c.v || ''}</b><i class="${c.v ? (c.cls || '') : 'zero'}" style="height:${Math.round((c.v / max) * 70)}%"></i><span>${c.l}</span></div>`).join('') + '</div>';
  }
  function srsStatsHtml(st) {
    const items = Object.values(st.items);
    if (!items.length) return '';
    const now = Date.now(), today = startOfDay();
    let dueNow = 0, learned = 0, solid = 0;
    const fc = Array(7).fill(0);
    for (const it of items) {
      const s = srsOf(it);
      if (s.due <= now) dueNow++;
      if (s.iv >= 1) learned++;
      if (s.iv >= 21) solid++;
      const d = Math.max(0, Math.floor((startOfDay(s.due) - today) / DAY));
      if (d < 7) fc[d]++;
    }
    const wd = (i) => (i === 0 ? esc(t('time.today')) : new Date(today + i * DAY + 12 * 3600e3).toLocaleDateString(I18N.locale, { weekday: 'short' }).replace('.', ''));
    const goal = S().dailyGoal || 30;
    const days = st.days || {};
    const act = [];
    for (let i = 13; i >= 0; i--) {
      const ts = today - i * DAY + 12 * 3600e3;
      const v = days[dayKey(ts)] || 0;
      act.push({ v, l: i === 0 ? `<em>${esc(t('time.today'))}</em>` : String(new Date(ts).getDate()), cls: v >= goal ? 'goal' : '' });
    }
    return `<div class="sub-title">${esc(t('stats.review'))}</div>
      <div class="stat-grid">
        <div class="stat"><div class="v">${dueNow}</div><div class="l">${esc(t('stats.dueNow'))}</div></div>
        <div class="stat"><div class="v">${learned}</div><div class="l">${esc(t('stats.inReview'))}</div></div>
        <div class="stat"><div class="v">${solid}</div><div class="l">${esc(t('stats.solid'))}</div></div>
      </div>
      <div class="sub-title">${esc(t('stats.next7'))}</div>
      ${colChart(fc.map((v, i) => ({ v, l: wd(i) })))}
      <div class="sub-title">${esc(t('stats.last14'))}</div>
      ${colChart(act)}
      <p class="hint">${esc(t('stats.srsHint', { n: dayStreak(days, goal), goal }))}</p>`;
  }

  // Einfacher Modus an/aus: Blöcke werden per CSS ein-/ausgeblendet; nur die Konto-Karte (Export/Import unter „Mehr“) ändert sich
  document.addEventListener('simple-change', () => { if ($('#syncCard')) K.renderSyncCard(); });

  Object.assign(K, { renderStats, openProfile });
})();
