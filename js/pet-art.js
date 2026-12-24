/*
 * Gezeichnete Lern-Haustiere (SVG, einheitlicher Stil, überall gleich – keine Emojis).
 * PetArt.svg(kind, { mood, acc, size }) → SVG-String
 *   kind: goldfish | llama | parrot | sloth | octopus
 *   mood: happy | content | sad | asleep
 *   acc:  null | bow | shades | tophat | crown | gradcap | halo | wizard | starcrown
 * Jedes Tier beschreibt nur Körper + wo Augen/Mund/Wangen/Kopf sitzen; Gesicht und Accessoires sind gemeinsam.
 */
(function (root) {
  'use strict';
  const INK = '#2b2522', CHEEK = '#ff8fa3';

  // ——— Gesicht ———
  function eyes(mood, P) {
    const r = P.eyeR, cx = P.center;
    return P.eyes.map(([x, y]) => {
      if (mood === 'asleep') {
        return `<path d="M${x - r} ${y} Q${x} ${y + r * 0.9} ${x + r} ${y}" fill="none" stroke="${INK}" stroke-width="${r * 0.45}" stroke-linecap="round"/>`;
      }
      const dy = mood === 'sad' ? r * 0.25 : 0;
      let s = `<circle cx="${x}" cy="${y + dy}" r="${r}" fill="${INK}"/><circle cx="${x + r * 0.35}" cy="${y + dy - r * 0.38}" r="${r * 0.36}" fill="#fff"/>`;
      if (mood === 'happy') s += `<circle cx="${x - r * 0.3}" cy="${y + r * 0.3}" r="${r * 0.16}" fill="#fff" opacity=".8"/>`;
      if (mood === 'sad') {
        const inner = x < cx ? 1 : -1; // Innenseite der Braue liegt höher
        s += `<path d="M${x - inner * r * 1.2} ${y - r * 1.35} L${x + inner * r * 0.9} ${y - r * 1.95}" stroke="${INK}" stroke-width="${r * 0.38}" stroke-linecap="round"/>`;
      }
      return s;
    }).join('');
  }
  function mouth(mood, P) {
    if (!P.mouth) return '';
    const [x, y] = P.mouth, w = P.mouthW;
    if (mood === 'happy') return `<path d="M${x - w} ${y - w * 0.15} Q${x} ${y + w * 1.4} ${x + w} ${y - w * 0.15} Z" fill="#7a2c2c"/><path d="M${x - w * 0.5} ${y + w * 0.55} Q${x} ${y + w * 0.2} ${x + w * 0.5} ${y + w * 0.55} Q${x} ${y + w * 1.05} ${x - w * 0.5} ${y + w * 0.55}Z" fill="#ff7f8e"/>`;
    if (mood === 'content') return `<path d="M${x - w * 0.75} ${y} Q${x} ${y + w * 0.75} ${x + w * 0.75} ${y}" fill="none" stroke="${INK}" stroke-width="${w * 0.32}" stroke-linecap="round"/>`;
    if (mood === 'sad') return `<path d="M${x - w * 0.65} ${y + w * 0.45} Q${x} ${y - w * 0.35} ${x + w * 0.65} ${y + w * 0.45}" fill="none" stroke="${INK}" stroke-width="${w * 0.32}" stroke-linecap="round"/>`;
    return `<ellipse cx="${x}" cy="${y + w * 0.2}" rx="${w * 0.28}" ry="${w * 0.34}" fill="#7a2c2c"/>`;
  }
  function extras(mood, P) {
    let s = '';
    if (mood === 'happy' || mood === 'content') s += (P.cheeks || []).map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="${P.eyeR * 1.2}" ry="${P.eyeR * 0.75}" fill="${CHEEK}" opacity=".55"/>`).join('');
    if (mood === 'sad' && P.tear) {
      const [x, y] = P.tear;
      s += `<path d="M${x} ${y} Q${x - 3.2} ${y + 6} ${x} ${y + 8} Q${x + 3.2} ${y + 6} ${x} ${y}Z" fill="#6cc3ff"/>`;
    }
    if (mood === 'asleep') {
      const [x, y] = P.zz;
      s += `<g class="pa-zz" fill="#8b8fb0" font-family="Arial Rounded MT Bold, Arial, sans-serif" font-weight="700">
        <text x="${x}" y="${y}" font-size="11">z</text><text x="${x + 8}" y="${y - 9}" font-size="14">z</text><text x="${x + 18}" y="${y - 20}" font-size="17">Z</text></g>`;
    }
    if (mood === 'happy' && P.sparkle) {
      const [x, y] = P.sparkle;
      s += `<g class="pa-spark" fill="#ffd23f"><path d="M${x} ${y - 6} L${x + 1.6} ${y - 1.6} L${x + 6} ${y} L${x + 1.6} ${y + 1.6} L${x} ${y + 6} L${x - 1.6} ${y + 1.6} L${x - 6} ${y} L${x - 1.6} ${y - 1.6}Z"/></g>`;
    }
    return s;
  }

  // ——— Accessoires (Kopf-Mitte oben = P.top [x, y], Kopfbreite P.topW) ———
  function accessory(acc, P) {
    if (!acc) return '';
    const [x, y] = P.top, w = P.topW;
    if (acc === 'bow') {
      const [bx, by] = P.bow || [x + w * 0.3, y + 2];
      return `<g transform="translate(${bx} ${by}) rotate(-12)"><path d="M0 0 L-11 -7 Q-14 0 -11 7 Z" fill="#ff5c8a"/><path d="M0 0 L11 -7 Q14 0 11 7 Z" fill="#ff5c8a"/>
        <path d="M-3 0 L-9 -3 M3 0 L9 -3" stroke="#d9396a" stroke-width="1.4" stroke-linecap="round"/><circle r="3.6" fill="#e8406f"/></g>`;
    }
    if (acc === 'shades') {
      const r = P.eyeR * 1.75;
      const lens = P.eyes.map(([ex, ey]) => `<rect x="${ex - r}" y="${ey - r * 0.75}" width="${r * 2}" height="${r * 1.5}" rx="${r * 0.55}" fill="#1f2330"/><path d="M${ex - r * 0.55} ${ey - r * 0.35} L${ex - r * 0.05} ${ey - r * 0.35}" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>`).join('');
      const br = P.eyes.length === 2 ? `<path d="M${P.eyes[0][0] + r} ${P.eyes[0][1] - r * 0.2} Q${(P.eyes[0][0] + P.eyes[1][0]) / 2} ${P.eyes[0][1] - r * 0.6} ${P.eyes[1][0] - r} ${P.eyes[1][1] - r * 0.2}" fill="none" stroke="#1f2330" stroke-width="2.4"/>` : '';
      return `<g class="pa-shades">${lens}${br}</g>`;
    }
    if (acc === 'tophat') {
      const hw = w * 0.62, cw = w * 0.42;
      return `<g stroke="rgba(255,255,255,.45)" stroke-width="1.2"><rect x="${x - cw / 2}" y="${y - 24}" width="${cw}" height="24" rx="3" fill="#2b2b36"/><rect x="${x - cw / 2}" y="${y - 9}" width="${cw}" height="5" fill="#e4572e"/>
        <ellipse cx="${x}" cy="${y}" rx="${hw / 2 + 3}" ry="4.5" fill="#2b2b36"/></g>`;
    }
    if (acc === 'crown') {
      const cw = w * 0.56, l = x - cw / 2, h = 17;
      return `<g><path d="M${l} ${y} L${l} ${y - h * 0.55} L${l + cw * 0.22} ${y - h * 0.25} L${x} ${y - h} L${l + cw * 0.78} ${y - h * 0.25} L${l + cw} ${y - h * 0.55} L${l + cw} ${y} Z" fill="#ffcc33" stroke="#e0a800" stroke-width="1.4" stroke-linejoin="round"/>
        <circle cx="${x}" cy="${y - h * 0.4}" r="2.6" fill="#e4572e"/><circle cx="${l + cw * 0.2}" cy="${y - h * 0.15}" r="1.8" fill="#3fa9f5"/><circle cx="${l + cw * 0.8}" cy="${y - h * 0.15}" r="1.8" fill="#3fa9f5"/></g>`;
    }
    // ab Level 15: Doktorhut mit Quaste
    if (acc === 'gradcap') {
      const cw = w * 0.5, bw = w * 0.78;
      return `<g stroke-linejoin="round"><path d="M${x - cw / 2} ${y - 3} L${x - cw / 2} ${y - 10} L${x + cw / 2} ${y - 10} L${x + cw / 2} ${y - 3} Q${x} ${y + 1} ${x - cw / 2} ${y - 3}Z" fill="#2b2b36"/>
        <path d="M${x - bw / 2} ${y - 12} L${x} ${y - 20} L${x + bw / 2} ${y - 12} L${x} ${y - 5} Z" fill="#363646" stroke="rgba(255,255,255,.45)" stroke-width="1.2"/>
        <circle cx="${x}" cy="${y - 12.5}" r="1.8" fill="#ffcc33"/><path d="M${x} ${y - 12.5} Q${x + bw * 0.32} ${y - 11} ${x + bw * 0.36} ${y - 2}" fill="none" stroke="#ffcc33" stroke-width="1.6" stroke-linecap="round"/>
        <path d="M${x + bw * 0.36 - 2} ${y - 2} L${x + bw * 0.36 + 2} ${y - 2} L${x + bw * 0.36 + 1.4} ${y + 4} L${x + bw * 0.36 - 1.4} ${y + 4}Z" fill="#ffcc33"/></g>`;
    }
    // ab Level 20: schwebender Heiligenschein
    if (acc === 'halo') {
      const rw = w * 0.42;
      return `<g class="pa-halo"><ellipse cx="${x}" cy="${y - 12}" rx="${rw}" ry="5.5" fill="none" stroke="#ffd23f" stroke-width="3.4"/>
        <ellipse cx="${x}" cy="${y - 12}" rx="${rw}" ry="5.5" fill="none" stroke="#fff6c2" stroke-width="1.2" opacity=".9"/></g>`;
    }
    // ab Level 25: Zauberhut mit Sternen
    if (acc === 'wizard') {
      const bw = w * 0.82, cw = w * 0.5;
      return `<g stroke-linejoin="round"><path d="M${x - cw / 2} ${y - 2} Q${x - cw * 0.1} ${y - 16} ${x + cw * 0.15} ${y - 34} Q${x + cw * 0.25} ${y - 18} ${x + cw / 2} ${y - 2} Z" fill="#6a4bd8"/>
        <ellipse cx="${x}" cy="${y - 1}" rx="${bw / 2}" ry="4.5" fill="#5537c2"/>
        <path d="M${x - 3} ${y - 15} l1.2 2.6 2.8 .3 -2.1 1.9 .6 2.8 -2.5 -1.4 -2.5 1.4 .6 -2.8 -2.1 -1.9 2.8 -.3Z" fill="#ffd23f"/>
        <circle cx="${x + cw * 0.12}" cy="${y - 25}" r="1.4" fill="#ffd23f"/><circle cx="${x + cw * 0.28}" cy="${y - 8}" r="1.1" fill="#fff"/></g>`;
    }
    // ab Level 30: Sternenkrone
    if (acc === 'starcrown') {
      const cw = w * 0.6, l = x - cw / 2, h = 19;
      const star = (cx, cy, r) => `<path d="M${cx} ${cy - r} L${cx + r * 0.3} ${cy - r * 0.3} L${cx + r} ${cy - r * 0.25} L${cx + r * 0.45} ${cy + r * 0.2} L${cx + r * 0.62} ${cy + r} L${cx} ${cy + r * 0.55} L${cx - r * 0.62} ${cy + r} L${cx - r * 0.45} ${cy + r * 0.2} L${cx - r} ${cy - r * 0.25} L${cx - r * 0.3} ${cy - r * 0.3}Z" fill="#ffe680" stroke="#e0a800" stroke-width="1"/>`;
      return `<g class="pa-starcrown"><path d="M${l} ${y} L${l} ${y - h * 0.5} L${l + cw * 0.25} ${y - h * 0.2} L${x} ${y - h * 0.72} L${l + cw * 0.75} ${y - h * 0.2} L${l + cw} ${y - h * 0.5} L${l + cw} ${y} Z" fill="#8a5cf6" stroke="#5b34c9" stroke-width="1.4" stroke-linejoin="round"/>
        ${star(x, y - h * 0.95, 5.5)}${star(l + 1, y - h * 0.62, 3.4)}${star(l + cw - 1, y - h * 0.62, 3.4)}<circle cx="${x}" cy="${y - h * 0.25}" r="2.2" fill="#ff7ad9"/></g>`;
    }
    return '';
  }

  // ——— Tiere ———
  const PETS = {
    goldfish: {
      center: 999, eyes: [[79, 57]], eyeR: 6.2, mouth: [94, 68], mouthW: 4.6, cheeks: [[85, 71]], tear: [80, 66], zz: [92, 40],
      sparkle: [104, 46], top: [74, 41], topW: 30, bow: [64, 41],
      body: (m) => `
        <g class="pa-bubbles" fill="none" stroke="#7fc8ff" stroke-width="1.6">${m === 'asleep' ? '' : '<circle cx="104" cy="54" r="3"/><circle cx="110" cy="42" r="2"/><circle cx="106" cy="31" r="1.4"/>'}</g>
        <path d="M38 64 C26 50 17 40 9 43 C14 56 14 72 9 86 C17 89 26 78 38 64Z" fill="#f2782a"/>
        <path d="M30 63 C22 56 17 52 13 52 M30 66 C22 72 17 76 13 77" stroke="#d95f1a" stroke-width="1.6" fill="none" stroke-linecap="round"/>
        <path d="M50 42 Q60 22 80 41 Z" fill="#f2782a"/>
        <path d="M58 86 Q61 100 74 88 Z" fill="#f2782a"/>
        <ellipse cx="62" cy="64" rx="33" ry="25" fill="#ff9a3c"/>
        <ellipse cx="67" cy="73" rx="21" ry="10" fill="#ffc47e"/>
        <path d="M46 56 Q50 60 46 64 M52 52 Q56 57 52 62 M52 66 Q56 71 52 76" stroke="#f07c2c" stroke-width="1.6" fill="none" stroke-linecap="round"/>
        <path d="M60 67 Q50 78 62 80 Q67 73 60 67Z" fill="#f2782a" opacity=".85"/>`,
    },
    llama: {
      center: 60, eyes: [[50, 48], [70, 48]], eyeR: 4.4, mouth: [60, 67], mouthW: 4.6, cheeks: [[43, 57], [77, 57]], tear: [48, 54], zz: [80, 40],
      sparkle: [92, 40], top: [60, 25], topW: 30, bow: [75, 28],
      body: () => `
        <ellipse cx="60" cy="112" rx="36" ry="20" fill="#eedcbc"/>
        <rect x="46" y="60" width="28" height="52" rx="13" fill="#f4e6cb"/>
        <rect x="46" y="86" width="28" height="8" fill="#e4572e"/><rect x="46" y="94" width="28" height="4" fill="#3fa9f5"/>
        <path d="M50 90 l3 -2 l3 2 l3 -2 l3 2 l3 -2 l3 2 l3 -2" stroke="#ffd23f" stroke-width="1.4" fill="none"/>
        <g transform="rotate(-16 44 26)"><ellipse cx="44" cy="26" rx="6.5" ry="14" fill="#ecd7b0"/><ellipse cx="44" cy="28" rx="3" ry="9" fill="#f5b5c2"/></g>
        <g transform="rotate(16 76 26)"><ellipse cx="76" cy="26" rx="6.5" ry="14" fill="#ecd7b0"/><ellipse cx="76" cy="28" rx="3" ry="9" fill="#f5b5c2"/></g>
        <ellipse cx="60" cy="51" rx="24" ry="22" fill="#f7ebd5"/>
        <circle cx="51" cy="32" r="8" fill="#fff6e6"/><circle cx="60" cy="29" r="8.5" fill="#fff6e6"/><circle cx="69" cy="32" r="8" fill="#fff6e6"/>
        <ellipse cx="60" cy="62" rx="13" ry="10" fill="#fffaf1"/>
        <ellipse cx="56.5" cy="58.5" rx="1.6" ry="1.1" fill="#8a6b52"/><ellipse cx="63.5" cy="58.5" rx="1.6" ry="1.1" fill="#8a6b52"/>`,
    },
    parrot: {
      center: 60, eyes: [[49, 43], [71, 43]], eyeR: 4.4, mouth: null, mouthW: 0, cheeks: [[42, 53], [78, 53]], tear: [47, 49], zz: [82, 38],
      sparkle: [94, 36], top: [60, 22], topW: 30, bow: [76, 26],
      body: (m) => `
        <path d="M52 104 l-3 10 M52 104 l2 10 M68 104 l-2 10 M68 104 l3 10" stroke="#ff9f1c" stroke-width="3" stroke-linecap="round"/>
        <g transform="rotate(14 32 78)"><ellipse cx="32" cy="78" rx="10" ry="23" fill="#2f9a43"/><path d="M28 70 Q32 84 30 96" stroke="#3fa9f5" stroke-width="3" fill="none" stroke-linecap="round"/></g>
        <g transform="rotate(-14 88 78)"><ellipse cx="88" cy="78" rx="10" ry="23" fill="#2f9a43"/><path d="M92 70 Q88 84 90 96" stroke="#3fa9f5" stroke-width="3" fill="none" stroke-linecap="round"/></g>
        <ellipse cx="60" cy="76" rx="29" ry="32" fill="#3fb34f"/>
        <ellipse cx="60" cy="86" rx="17" ry="20" fill="#b6e26e"/>
        <path d="M54 24 Q49 8 58 13 Q61 4 66 14 Q73 9 68 25 Z" fill="#ea4b3c"/>
        <circle cx="60" cy="45" r="24" fill="#47c35a"/>
        <ellipse cx="60" cy="50" rx="18" ry="14" fill="#ffd23f"/>
        ${m === 'happy' ? '<path d="M55 58 Q60 70 65 58 Z" fill="#555"/><ellipse cx="60" cy="61.5" rx="2.4" ry="2" fill="#ff7f8e"/>' : '<path d="M56 58 Q60 64 64 58 Z" fill="#555"/>'}
        <path d="M60 46 C70 46 71 56 62 60 C57 59 54 54 55 49 C56 47 58 46 60 46Z" fill="#ff9f1c"/>
        <path d="M58 49 Q60 48 62 49" stroke="#c46f00" stroke-width="1.2" fill="none" stroke-linecap="round"/>`,
    },
    sloth: {
      center: 60, eyes: [[50, 58], [70, 58]], eyeR: 3.7, mouth: [60, 71], mouthW: 4.4, cheeks: [[43, 67], [77, 67]], tear: [49, 63], zz: [84, 40],
      sparkle: [94, 50], top: [60, 37], topW: 28, bow: [74, 40],
      body: () => `
        <rect x="0" y="12" width="120" height="9" rx="4.5" fill="#8a5a3b"/>
        <path d="M8 16 q-4 -8 4 -10 q4 6 -4 10Z M110 14 q6 -8 -2 -10 q-4 6 2 10Z M96 21 q2 9 -6 9 q-1 -7 6 -9Z" fill="#5cb85c"/>
        <rect x="27" y="14" width="13" height="48" rx="6.5" fill="#9b7657"/><rect x="80" y="14" width="13" height="48" rx="6.5" fill="#9b7657"/>
        <path d="M28 17 q-2 -6 2 -7 M33 17 q0 -7 3 -7 M86 17 q-2 -6 2 -7 M91 17 q0 -7 3 -7" stroke="#efe2cc" stroke-width="2.2" fill="none" stroke-linecap="round"/>
        <ellipse cx="60" cy="90" rx="30" ry="27" fill="#a5805f"/>
        <ellipse cx="60" cy="94" rx="18" ry="16" fill="#b8956f"/>
        <ellipse cx="60" cy="59" rx="27" ry="24" fill="#a5805f"/>
        <ellipse cx="60" cy="63" rx="22" ry="18" fill="#f2dfc4"/>
        <ellipse cx="50" cy="59" rx="8" ry="5.5" transform="rotate(18 50 59)" fill="#6b4a33"/>
        <ellipse cx="70" cy="59" rx="8" ry="5.5" transform="rotate(-18 70 59)" fill="#6b4a33"/>
        <ellipse cx="60" cy="66" rx="4.2" ry="3" fill="#3a2a1f"/>`,
    },
    octopus: {
      center: 60, eyes: [[49, 57], [71, 57]], eyeR: 5, mouth: [60, 70], mouthW: 4.8, cheeks: [[41, 66], [79, 66]], tear: [47, 63], zz: [86, 40],
      sparkle: [96, 34], top: [60, 25], topW: 34, bow: [77, 29],
      body: (m) => `
        <g class="pa-tent" stroke="#ea6798" stroke-width="10" fill="none" stroke-linecap="round">
          <path d="M40 80 C33 96 20 97 23 108"/><path d="M52 85 C50 100 42 104 47 113"/>
          <path d="M68 85 C70 100 78 104 73 113"/><path d="M80 80 C87 96 100 97 97 108"/></g>
        <g fill="#ffc0d6"><circle cx="25" cy="101" r="1.8"/><circle cx="46" cy="104" r="1.8"/><circle cx="74" cy="104" r="1.8"/><circle cx="95" cy="101" r="1.8"/></g>
        <ellipse cx="60" cy="79" rx="28" ry="10" fill="#f27aa6"/>
        <ellipse cx="60" cy="55" rx="30" ry="31" fill="#f27aa6"/>
        <ellipse cx="50" cy="37" rx="9" ry="5" fill="#ff9cc0" opacity=".8"/>
        <g fill="#ffb3cd"><circle cx="76" cy="40" r="3.2"/><circle cx="83" cy="50" r="2.2"/><circle cx="38" cy="47" r="2.4"/></g>`,
    },
  };

  function svg(kind, opts = {}) {
    const P = PETS[kind] || PETS.goldfish;
    const mood = opts.mood || 'content';
    const size = opts.size ? ` width="${opts.size}" height="${opts.size}"` : '';
    return `<svg class="pet-art pa-${kind} pa-${mood}" viewBox="0 0 120 120"${size} aria-hidden="true" focusable="false">
      <g class="pa-figure">${P.body(mood)}${eyes(mood, P)}${mouth(mood, P)}${extras(mood, P)}${accessory(opts.acc || null, P)}</g></svg>`;
  }

  root.PetArt = { svg, KINDS: Object.keys(PETS) };
})(typeof self !== 'undefined' ? self : this);
