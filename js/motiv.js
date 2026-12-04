(function () {
  'use strict';
  const K = window.AppCore;
  const { $ } = K;
  // ——— Schmale Leiste oben im Tab „Üben“ ———
  // Eine Zeile statt vier gestapelter Karten: Heute · Duell · Rückblick · Freunde. Tippen öffnet das Detail darunter.
  function motivClose() { const w = $('#motiv'); if (w) { w.dataset.open = ''; motivSync(); } }
  function motivSync() {
    const w = $('#motiv');
    if (!w) return;
    const has = (id) => !!$(id) && $(id).children.length > 0;
    const duel = $('#motivDuel .duel-banner:not(.done)');
    const fl = $('#friendsLine');
    const vis = { duel: has('#motivDuel'), week: has('#motivWeekly'), group: has('#motivGroup'), word: !!window.WordOfDay, riddle: !!window.Riddle, friends: !!fl && !fl.classList.contains('hidden') && !!fl.firstChild };
    $('#chipDuel').classList.toggle('hidden', !vis.duel);
    $('#chipDuel').classList.toggle('alert', !!duel);
    $('#chipWeek').classList.toggle('hidden', !vis.week);
    $('#chipFriends').classList.toggle('hidden', !vis.friends);
    $('#chipGroup').classList.toggle('hidden', !vis.group);
    $('#chipWord').classList.toggle('hidden', !vis.word);
    $('#chipRiddle').classList.toggle('hidden', !vis.riddle);
    if (vis.friends) $('#chipFriendsN').textContent = fl.querySelectorAll('.avatar').length || '';
    const open = w.dataset.open || '';
    if (open && open !== 'today' && !vis[open]) w.dataset.open = '';
    ['today', 'duel', 'week', 'group', 'word', 'riddle', 'friends'].forEach((k) => {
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
        <button class="strip-b hidden" id="chipDuel" aria-expanded="false" aria-label="${K.t('motiv.duels')}">⚔️<span class="s-lbl">${K.t('motiv.duel')}</span></button>
        <button class="strip-b hidden" id="chipWeek" aria-expanded="false" aria-label="${K.t('motiv.lastWeek')}">📊<span class="s-lbl">${K.t('motiv.recap')}</span></button>
        <button class="strip-b hidden" id="chipGroup" aria-expanded="false" aria-label="${K.t('motiv.group')}">🤝<span class="s-lbl" id="chipGroupTxt"></span></button>
        <button class="strip-b hidden" id="chipWord" aria-expanded="false" aria-label="${K.t('motiv.wotd')}">📖<span class="s-lbl">${K.t('motiv.word')}</span><i class="s-dot hidden" id="chipWordDot"></i></button>
        <button class="strip-b hidden" id="chipRiddle" aria-expanded="false" aria-label="${K.t('motiv.riddle')}">🕵️<span class="s-lbl">${K.t('motiv.riddleShort')}</span><i class="s-dot hidden" id="chipRiddleDot"></i></button>
        <button class="strip-b hidden" id="chipFriends" aria-expanded="false" aria-label="${K.t('motiv.friends')}">👥<span class="s-lbl" id="chipFriendsN"></span></button>
      </div>
      <div class="strip-panel" id="motivPanel"><div id="motivDuel"></div><div id="motivWeekly"></div><div id="motivToday"></div><div id="motivGroup"></div><div id="motivWord"></div><div id="motivRiddle"></div></div>`;
    $('#view-practice').prepend(w);
    const fl = document.createElement('div');
    fl.className = 'friends-line hidden';
    fl.id = 'friendsLine';
    $('#motivPanel').appendChild(fl);
    [['today', '#chipToday'], ['duel', '#chipDuel'], ['week', '#chipWeek'], ['group', '#chipGroup'], ['word', '#chipWord'], ['riddle', '#chipRiddle'], ['friends', '#chipFriends']].forEach(([k, id]) =>
      $(id).addEventListener('click', () => { w.dataset.open = w.dataset.open === k ? '' : k; motivSync(); }));
    new MutationObserver(motivSync).observe($('#motivPanel'), { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    return w;
  }

  Object.assign(K, { motivWrap, motivClose });
})();
