// Farbthema + Darstellung (System/Hell/Dunkel). Gerätebezogen (nicht synchronisiert).
// Läuft im <head> vor dem ersten Paint und setzt data-theme / data-mode auf <html>.
// Schriftgröße: data-size auf <html> ('normal' | 'large' | 'xlarge', 'conjuga:fontsize'), umgesetzt per CSS-Variable --fs (css/style.css: --fs).
// Einfacher Modus: data-simple="1" auf <html> ('conjuga:simple' = '1'), blendet per CSS (css/simple.css) alles außer den Kernfunktionen aus. Gerätebezogen, Standard aus.
// data-mode ist immer der wirksame Modus ("light"|"dark"); die Auswahl steht in 'conjuga:mode'.
(function () {
  // [Anzeigename, [bg, surface, accent] hell, [bg, surface, accent] dunkel] – Spiegel von css/themes.css
  const THEMES = {
    terracotta: ['Terracotta', ['#f6f3ee', '#ffffff', '#bd3c25'], ['#16161a', '#222228', '#ff6a4d']],
    ocean: ['Ocean', ['#eaf4f8', '#ffffff', '#0a6c8c'], ['#0b1822', '#132532', '#4cc6e6']],
    forest: ['Forest', ['#f0f4ea', '#ffffff', '#2c7a36'], ['#101a13', '#19261d', '#7bd68a']],
    lavender: ['Lavender', ['#f4f1fb', '#ffffff', '#6a3fc4'], ['#15121e', '#201c2d', '#b79cff']],
    mono: ['Mono', ['#f6f6f6', '#ffffff', '#111111'], ['#0c0c0c', '#181818', '#f2f2f2']],
    sunset: ['Sunset', ['#fff3ea', '#ffffff', '#c4245c'], ['#1d1016', '#2b1821', '#ff8a5c']],
  };
  const MODES = ['system', 'light', 'dark'];
  const SIZES = ['normal', 'large', 'xlarge'];
  const mq = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : null;
  const read = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const write = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* ignorieren */ } };

  const getTheme = () => { const t = read('conjuga:theme'); return THEMES[t] ? t : 'terracotta'; };
  const getMode = () => { const m = read('conjuga:mode'); return MODES.includes(m) ? m : 'system'; };
  const getSize = () => { const z = read('conjuga:fontsize'); return SIZES.includes(z) ? z : 'normal'; };
  const getSimple = () => read('conjuga:simple') === '1';
  const effective = (m) => (m === 'system' ? (mq && mq.matches ? 'dark' : 'light') : m);

  function apply() {
    const theme = getTheme(), eff = effective(getMode());
    const el = document.documentElement;
    el.dataset.theme = theme;
    el.dataset.mode = eff;
    const size = getSize();
    if (size === 'normal') delete el.dataset.size; else el.dataset.size = size;
    if (getSimple()) el.dataset.simple = '1'; else delete el.dataset.simple;
    const bg = THEMES[theme][eff === 'dark' ? 2 : 1][0];
    let meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) { meta = document.createElement('meta'); meta.name = 'theme-color'; document.head.appendChild(meta); }
    meta.content = bg;
  }
  function setTheme(t) { if (!THEMES[t]) return; write('conjuga:theme', t); apply(); }
  function setSize(z) { if (!SIZES.includes(z)) return; write('conjuga:fontsize', z); apply(); }
  function setSimple(on) {
    on = !!on;
    if (on === getSimple()) return;
    write('conjuga:simple', on ? '1' : '0');
    apply();
    try { document.dispatchEvent(new CustomEvent('simple-change', { detail: { on } })); } catch (e) { /* ignorieren */ }
  }
  function setMode(m) { if (!MODES.includes(m)) return; write('conjuga:mode', m); apply(); }

  if (mq) (mq.addEventListener ? mq.addEventListener('change', apply) : mq.addListener(apply));
  apply();
  window.Theme = { THEMES, MODES, SIZES, getTheme, getMode, getSize, getSimple, setTheme, setMode, setSize, setSimple, effective };
})();
