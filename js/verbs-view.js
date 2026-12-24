(function () {
  'use strict';
  // Verben-Liste, Verb-Detail (alle Zeitformen) und Grammatik-Ansichten (Zeitformen, Sonderfälle) im Tab „Grammatik“.
  const K = window.AppCore;
  const { Conj, Grammar } = window;
  const DB = window.VERBS;
  const { conjugate, isInfinitive, stripAccents, TENSES, PERSONS, IMP_PERSONS, LOCALE, COMPOUND } = Conj;
  const { $, esc, t, TENSE, isImp, GROUP, meaning, conj, ALL_VERBS, members, groupsOfVerb, chip, BASE_SETS } = K;
  const { state, S, save } = K;
  let verbFilter = 'all';
  const ES = !!Conj.endingOf; // nur der Spanischkurs liefert Endungen und das Rechtschreib-Grundmuster
  function renderVerbFilter() {
    const el = $('#verbFilter');
    el.innerHTML = '';
    const opts = BASE_SETS.concat(Grammar.GROUPS.filter((g) => g.id !== 'reflexive').map((g) => ['group:' + g.id, g.name]));
    opts.forEach(([v, l]) => {
      el.appendChild(chip(l, verbFilter === v, () => { verbFilter = v; renderVerbFilter(); renderVerbList(); }));
    });
  }
  function renderVerbList() {
    const q = stripAccents($('#search').value.trim().toLowerCase());
    let list = verbFilter === 'favorites' ? state.favorites.slice().sort((a, b) => a.localeCompare(b, LOCALE)) : ALL_VERBS;
    if (verbFilter === 'irregular') list = list.filter((v) => conj(v).irregular);
    if (verbFilter === 'regular') list = list.filter((v) => !conj(v).irregular);
    if (verbFilter === 'reflexive') list = list.filter((v) => conj(v).reflexive);
    if (verbFilter.startsWith('group:')) list = members(verbFilter.slice(6));
    if (q) {
      const starts = [], contains = [];
      list.forEach((v) => {
        const inf = stripAccents(v), en = stripAccents((DB[v]?.en || '').toLowerCase());
        if (inf.startsWith(q)) starts.push(v);
        else if (inf.includes(q) || en.includes(q)) contains.push(v);
      });
      list = starts.concat(contains);
    }
    const ul = $('#verbList');
    let html = '';
    const raw = $('#search').value.trim().toLowerCase();
    if (raw && isInfinitive(raw) && !DB[raw]) {
      html += `<li data-verb="${esc(raw)}"><div class="main"><div class="inf">${esc(raw)}</div><div class="de">${esc(t('verbs.notInList'))}</div></div><span>›</span></li>`;
    }
    list.forEach((v) => {
      const c = conj(v);
      const fav = state.favorites.includes(v);
      html += `<li data-verb="${esc(v)}"><div class="main"><div class="inf">${esc(v)} ${fav ? '<span class="fav">★</span>' : ''}</div><div class="de">${esc(meaning(v, c))}</div></div>${c.irregular ? `<span class="badge irr">${esc(t('verbs.irrShort'))}</span>` : ''}</li>`;
    });
    if (!html) html = `<div class="empty">${verbFilter === 'favorites' && !state.favorites.length ? esc(t('verbs.noFavorites')) : esc(t('verbs.notFound'))}</div>`;
    ul.innerHTML = html;
  }
  $('#search').addEventListener('input', renderVerbList);
  $('#verbList').addEventListener('click', (e) => {
    const li = e.target.closest('li[data-verb]');
    if (li) openDetail(li.dataset.verb, 'verbs');
  });

  // ——— Detail ———
  let detailVerb = null;
  function openDetail(inf, from) {
    detailVerb = inf;
    K.rememberDetail(from);
    const c = conj(inf);
    if (!c) return;
    const reg = conjugate(inf, {}, { naive: true }); // reines Grundmuster zum Vergleich
    // Spanisch: rot nur echte Unregelmäßigkeiten, reine Rechtschreibänderungen (busqué, cojo) unterstrichen
    const orth = ES ? Conj.orthoOf(inf, DB) : reg;
    const mk = (f, o, n) => (f !== o ? 'irr' : f !== n ? 'spell' : '');
    K.show('detail');
    $('#dInf').textContent = inf;
    $('#dDe').textContent = meaning(inf, c);
    updateStar();
    $('#dMeta').innerHTML =
      `<span>${esc(t('detail.participle'))} <b class="${mk(c.participio, orth.participio, reg.participio)}">${esc(c.participio)}</b></span>` +
      `<span>${esc(t('detail.gerund'))} <b class="${mk(c.gerundio, orth.gerundio, reg.gerundio)}">${esc(c.gerundio)}</b></span>` +
      (c.irregular ? `<span class="badge irr">${esc(t('detail.irregular'))}</span>` : `<span class="badge">${esc(t('detail.regular'))}</span>`) +
      (c.spelling ? `<span class="badge spell">${esc(t('detail.spelling'))}</span>` : '') +
      groupsOfVerb(inf).filter((id) => !id.startsWith('reg-')).map((id) => `<button class="group-tag" data-group="${id}">${esc(GROUP[id].name)}</button>`).join('') +
      (c.known ? '' : `<div class="unknown-note">${esc(t('detail.unknown'))}</div>`);
    let html = '';
    let mood = '';
    TENSES.forEach((tn) => {
      if (tn.mood !== mood) {
        if (mood) html += '</div>';
        mood = tn.mood;
        html += `<div class="mood">${esc(mood)}</div><div class="tables">`;
      }
      const labels = isImp(tn.id) ? IMP_PERSONS : PERSONS;
      html += `<div class="tense-card"><h4>${esc(tn.name)}</h4><div class="sub">${esc(tn.en)}</div><table>`;
      // defektive Verben (soler): Zeitform gibt es nicht
      if (c.tenses[tn.id].every((f) => f == null)) html += `<tr><td class="p">${esc(t('detail.defective'))}</td></tr>`;
      c.tenses[tn.id].forEach((f, i) => {
        if (f == null) return;
        html += `<tr><td class="p">${esc(labels[i])}</td><td class="${mk(f, orth.tenses[tn.id][i], reg.tenses[tn.id][i])}">${esc(f)}</td></tr>`;
      });
      html += '</table></div>';
    });
    html += '</div>';
    $('#dTables').innerHTML = html;
    const lg = $('#view-detail .legend');
    if (ES && lg) {
      lg.querySelector('.spell-legend')?.remove();
      if (c.spelling || /class="spell"/.test(html)) lg.insertAdjacentHTML('beforeend', `<span class="spell-legend"> · <span class="spell">${esc(t('detail.spellingLegend'))}</span></span>`);
    }
  }
  $('#dMeta').addEventListener('click', (e) => {
    const b = e.target.closest('[data-group]');
    if (b) openGroup(b.dataset.group);
  });
  function updateStar() {
    const fav = state.favorites.includes(detailVerb);
    $('#dStar').textContent = fav ? '★' : '☆';
    $('#dStar').setAttribute('aria-pressed', fav);
  }
  $('#dStar').addEventListener('click', () => {
    toggleFav(detailVerb);
    updateStar();
  });
  function toggleFav(v) {
    const i = state.favorites.indexOf(v);
    if (i >= 0) state.favorites.splice(i, 1); else state.favorites.push(v);
    state.favUpdated = Date.now();
    save();
  }
  $('#dPractice').addEventListener('click', () => {
    S().focusVerb = detailVerb;
    save();
    K.resetQuestion();
    K.setTab('practice');
    K.nextQuestion();
  });

  // ═════════════════ GRAMMATIK ═════════════════
  let grammarMode = 'tenses';
  const openCards = new Set();
  const SHORT_P = Conj.TABLE_PERSONS || Conj.PERSONS_SHORT;
  const SHORT_IMP = Conj.SHORT_IMP;

  // Stamm/Endung trennen: gemeinsamer Anfang aller Formen = Stamm
  // (Spanisch: Endung aus der Engine, sonst würde z. B. bei comía nur das „a“ markiert)
  function markEndings(forms, compound, verb, tid) {
    if (ES && !compound) return forms.map((f, i) => {
      const e = f == null ? null : Conj.endingOf(verb, tid, i);
      if (f == null) return null;
      if (!e || !f.endsWith(e)) return esc(f);
      return esc(f.slice(0, -e.length)) + `<span class="end">${esc(e)}</span>`;
    });
    if (compound) return forms.map((f) => (f == null ? null : `<span class="end">${esc(f.split(' ')[0])}</span> ${esc(f.split(' ').slice(1).join(' '))}`));
    const fs = forms.filter(Boolean);
    let p = fs[0];
    for (const f of fs) while (!f.startsWith(p)) p = p.slice(0, -1);
    return forms.map((f) => (f == null ? null : esc(f.slice(0, p.length)) + `<span class="end">${esc(f.slice(p.length))}</span>`));
  }

  function endingsTable(tid) {
    const verbs = Conj.MODEL_VERBS;
    const cols = verbs.map((v) => markEndings(conj(v).tenses[tid], COMPOUND.includes(tid), v, tid));
    const labels = isImp(tid) ? SHORT_IMP : SHORT_P;
    let h = '<table class="endings"><tr><th></th>' + verbs.map((v) => `<th>${v}</th>`).join('') + '</tr>';
    for (let i = 0; i < 6; i++) {
      if (labels[i] == null) continue;
      h += `<tr><td class="p">${labels[i]}</td>` + cols.map((c) => `<td>${c[i] ?? '–'}</td>`).join('') + '</tr>';
    }
    return h + '</table>';
  }

  // Beispieltabelle mit markierten Abweichungen
  function exampleCard(verb, tid) {
    const c = conj(verb);
    const reg = conjugate(verb, {}, { naive: true });
    const orth = ES ? Conj.orthoOf(verb, DB) : reg;
    const labels = isImp(tid) ? SHORT_IMP : SHORT_P;
    let h = `<div class="ex-card" data-verb="${esc(verb)}"><h5>${esc(verb)} <span>· ${esc(TENSE[tid].name.replace('Pretérito ', '').replace(/^./, (m) => m.toUpperCase()))}</span></h5><table>`;
    c.tenses[tid].forEach((f, i) => {
      if (f == null) return;
      h += `<tr><td class="p">${labels[i]}</td><td class="${f !== orth.tenses[tid][i] ? 'irr' : f !== reg.tenses[tid][i] ? 'spell' : ''}">${esc(f)}</td></tr>`;
    });
    return h + '</table></div>';
  }

  function tensesHtml() {
    let h = '', mood = '';
    TENSES.forEach((tn) => {
      const info = Grammar.TENSE_INFO[tn.id];
      if (tn.mood !== mood) { mood = tn.mood; h += `<div class="gcat">${esc(mood)}</div>`; }
      const key = 't:' + tn.id;
      const notes = Grammar.TENSE_INFO[tn.id].notes;
      h += `<details class="gcard" data-key="${key}" ${openCards.has(key) ? 'open' : ''}>
        <summary><div><b>${esc(tn.name)}</b><span class="sub">${esc(tn.en)}</span></div></summary>
        <div class="gbody">
          <p><span class="label">${esc(t('grammar.form'))}</span> ${Grammar.TENSE_INFO[tn.id].form}</p>
          ${endingsTable(tn.id)}
          <p><span class="label">${esc(t('grammar.use'))}</span> ${Grammar.TENSE_INFO[tn.id].use}</p>
          ${info.signal ? `<p><span class="label">${esc(t('grammar.signal'))}</span> <i>${info.signal}</i></p>` : ''}
          <ul class="ex">${info.examples.map((e) => `<li>${e}</li>`).join('')}</ul>
          ${(notes ? [].concat(notes) : []).map((n) => `<div class="note">${n}</div>`).join('')}
          ${info.groups.length ? `<div class="sub-title">${esc(t('grammar.groupsInTense'))}</div><div class="chips wrap">${info.groups.map((g) => `<button class="group-tag" data-group="${g}">${esc(GROUP[g].name)}</button>`).join('')}</div>` : ''}
          <button class="btn primary block" data-practice-tense="${tn.id}">${esc(t('grammar.practiceTense'))}</button>
        </div>
      </details>`;
    });
    return h;
  }

  function groupsHtml() {
    let h = `<p class="hint">${t('grammar.groupsHint')}</p>`, cat = '';
    Grammar.GROUPS.forEach((g) => {
      if (g.cat !== cat) { cat = g.cat; h += `<div class="gcat">${esc(g.cat)}</div>`; }
      const key = 'g:' + g.id;
      const list = members(g.id);
      h += `<details class="gcard" id="group-${g.id}" data-key="${key}" ${openCards.has(key) ? 'open' : ''}>
        <summary><div><b>${esc(g.name)}</b><span class="sub">${esc(g.short)} · ${esc(list.length === 1 ? t('grammar.verbCount1') : t('grammar.verbCount', { n: list.length }))}</span></div></summary>
        <div class="gbody">
          <p>${g.desc}</p>
          <div class="ex-grid ${g.examples.length === 1 ? 'one' : ''}">${g.examples.map(([v, t]) => exampleCard(v, t)).join('')}</div>
          <div class="sub-title">${esc(t('grammar.allVerbs'))}</div>
          <div class="chips wrap">${list.map((v) => `<button class="chip small" data-verb="${esc(v)}">${esc(v)}${g.show ? ` <span>· ${esc(g.show(conj(v)))}</span>` : ''}</button>`).join('')}</div>
          <button class="btn primary block" data-practice-group="${g.id}">${esc(t('grammar.practiceGroup'))}</button>
        </div>
      </details>`;
    });
    return h;
  }

  function renderGrammar() {
    const seg = $('#grammarSeg');
    seg.innerHTML = '';
    [['tenses', t('grammar.tenses')], ['groups', t('grammar.groups')], ['verbs', t('grammar.verbs')]].forEach(([v, l]) => {
      const b = document.createElement('button');
      b.textContent = l;
      b.className = v === grammarMode ? 'on' : '';
      b.addEventListener('click', () => { grammarMode = v; renderGrammar(); window.scrollTo(0, 0); });
      seg.appendChild(b);
    });
    $('#verbsPane').classList.toggle('hidden', grammarMode !== 'verbs');
    $('#grammarBody').classList.toggle('hidden', grammarMode === 'verbs');
    if (grammarMode === 'verbs') { $('#grammarBody').innerHTML = ''; renderVerbList(); }
    else $('#grammarBody').innerHTML = grammarMode === 'tenses' ? tensesHtml() : groupsHtml();
  }

  function openGroup(id) {
    grammarMode = 'groups';
    openCards.add('g:' + id);
    K.setTab('grammar');
    const el = document.getElementById('group-' + id);
    if (el) el.scrollIntoView({ block: 'start' });
  }

  $('#grammarBody').addEventListener('toggle', (e) => {
    const k = e.target.dataset && e.target.dataset.key;
    if (!k) return;
    if (e.target.open) openCards.add(k); else openCards.delete(k);
  }, true);
  $('#grammarBody').addEventListener('click', (e) => {
    const el = e.target.closest('[data-verb],[data-group],[data-practice-tense],[data-practice-group]');
    if (!el) return;
    const d = el.dataset;
    if (d.verb) return openDetail(d.verb, 'grammar');
    if (d.group) return openGroup(d.group);
    if (d.practiceTense) S().tenses = [d.practiceTense];
    if (d.practiceGroup) S().verbSet = 'group:' + d.practiceGroup;
    S().focusVerb = null;
    save();
    K.resetQuestion();
    K.setTab('practice');
  });

  Object.assign(K, {
    renderVerbFilter, renderGrammar, openGroup,
    openDetail,
    showVerbsMode: () => { grammarMode = 'verbs'; }, // Verben liegen im Tab „Grammatik“
    refreshVerbs: () => { if (grammarMode === 'verbs') renderVerbList(); },
  });
})();
