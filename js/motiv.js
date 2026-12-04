(function () {
  'use strict';
  const K = window.AppCore;
  const { $ } = K;
  // ——— Schmale Leiste oben im Tab „Üben“ ———
  // Drei Knöpfe: 📅 Heute (Aufgaben + Gruppenziel + „Freunde heute“) · ✨ Täglich (Rätsel + Wort des Tages) · ⚔️ Duell (nur bei offener Herausforderung).
  // Tippen öffnet das Detail darunter. Im einfachen Modus bleibt nur „Heute“.
  const simple = () => !!(window.Theme && window.Theme.getSimple && window.Theme.getSimple());
  function motivClose() { const w = $('#motiv'); if (w) { w.dataset.open = ''; motivSync(); } }
  function motivSync() {
    const w = $('#motiv');
    if (!w) return;
    const has = (id) => !!$(id) && $(id).children.length > 0;
    const duel = $('#motivDuel .duel-banner:not(.done)');
    const sm = simple();
    const vis = { duel: !sm && has('#motivDuel'), daily: !sm && !!(window.WordOfDay || window.Riddle) };
    $('#chipDuel').classList.toggle('hidden', !vis.duel);
    $('#chipDuel').classList.toggle('alert', !!duel);
    $('#chipDaily').classList.toggle('hidden', !vis.daily);
    const fresh = (!!window.Riddle && !window.Riddle.played()) || (!!window.WordOfDay && !window.WordOfDay.seen());
    $('#chipDailyDot').classList.toggle('hidden', !fresh);
    const open = w.dataset.open || '';
    if (open && open !== 'today' && !vis[open]) w.dataset.open = '';
    ['today', 'daily', 'duel'].forEach((k) => {
      const b = $('#chip' + k[0].toUpperCase() + k.slice(1));
      const on = (w.dataset.open || '') === k;
      b.classList.toggle('on', on);
      b.setAttribute('aria-expanded', on);
    });
  }
  function motivWrap() {
    let w = $('#motiv');
    if (w) return w;
    w = document.createElement('div');
    w.id = 'motiv';
    w.dataset.open = '';
    w.innerHTML = `<div class="strip" id="strip">
        <button class="strip-b grow" id="chipToday" aria-expanded="false"><span class="s-ic" aria-hidden="true">📅</span><span class="s-t" id="chipTodayTxt"><b>${K.t('motiv.today')}</b></span><span class="s-chev" aria-hidden="true">⌄</span></button>
        <button class="strip-b hidden" id="chipDaily" aria-expanded="false" aria-label="${K.t('motiv.dailyFull')}"><span aria-hidden="true">✨</span><span class="s-lbl">${K.t('motiv.daily')}</span><i class="s-dot hidden" id="chipDailyDot"></i></button>
        <button class="strip-b hidden" id="chipDuel" aria-expanded="false" aria-label="${K.t('motiv.duels')}">⚔️<span class="s-lbl">${K.t('motiv.duel')}</span></button>
      </div>
      <div class="strip-panel" id="motivPanel"><div id="motivDuel"></div>
        <div id="motivToday"><div id="todayList"></div><div class="today-line hidden" id="motivGroup"></div><div class="today-line hidden" id="friendsLine"></div></div>
        <div id="motivDaily"><div id="motivRiddle"></div><div id="motivWord"></div></div></div>`;
    $('#view-practice').prepend(w);
    [['today', '#chipToday'], ['daily', '#chipDaily'], ['duel', '#chipDuel']].forEach(([k, id]) =>
      $(id).addEventListener('click', () => {
        w.dataset.open = w.dataset.open === k ? '' : k;
        motivSync();
        if (w.dataset.open === 'daily') document.dispatchEvent(new CustomEvent('daily-open'));
      }));
    new MutationObserver(motivSync).observe($('#motivPanel'), { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    document.addEventListener('simple-change', motivSync);
    return w;
  }

  Object.assign(K, { motivWrap, motivClose, motivSync });
})();
