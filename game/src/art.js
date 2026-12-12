// Procedural SVG art: every enemy, hero and backdrop is drawn from code — no images.
function shade(hue, l, a = 1) { return `hsla(${hue},72%,${l}%,${a})`; }

export function enemyArt(shape, hue, size = 190) {
  const dark = shade(hue, 16), mid = shade(hue, 34), light = shade(hue, 56), glow = shade(hue, 74);
  const eyes = (x1, x2, y, r = 6) =>
    `<circle cx="${x1}" cy="${y}" r="${r}" fill="#ffe9a8"/><circle cx="${x2}" cy="${y}" r="${r}" fill="#ffe9a8"/>
     <circle cx="${x1}" cy="${y}" r="${r * 0.45}" fill="#1a0f0a"/><circle cx="${x2}" cy="${y}" r="${r * 0.45}" fill="#1a0f0a"/>`;
  let body = '';
  switch (shape) {
    case 'crab':
      body = `<ellipse cx="100" cy="118" rx="62" ry="42" fill="${mid}"/>
        <path d="M42 92 Q8 60 26 30 Q52 44 56 78Z" fill="${light}"/><path d="M158 92 Q192 60 174 30 Q148 44 144 78Z" fill="${light}"/>
        <path d="M48 146 l-30 22 M66 156 l-18 26 M152 146 l30 22 M134 156 l18 26" stroke="${dark}" stroke-width="9" stroke-linecap="round"/>
        <path d="M62 92 Q100 66 138 92" stroke="${dark}" stroke-width="6" fill="none"/>${eyes(82, 118, 100)}`;
      break;
    case 'sprite':
      body = `<path d="M100 22 Q142 78 126 128 Q112 168 100 182 Q88 168 74 128 Q58 78 100 22Z" fill="${mid}"/>
        <path d="M100 58 Q124 96 114 130 Q104 154 100 160 Q96 154 86 130 Q76 96 100 58Z" fill="${glow}" opacity="0.85"/>
        ${eyes(88, 112, 112, 5)}<path d="M70 140 q-22 10 -30 -6 M130 140 q22 10 30 -6" stroke="${light}" stroke-width="7" fill="none" stroke-linecap="round"/>`;
      break;
    case 'husk':
      body = `<path d="M100 26 Q150 40 146 104 L138 178 L62 178 L54 104 Q50 40 100 26Z" fill="${mid}"/>
        <path d="M62 178 q10 -26 20 0 q10 -30 20 0 q10 -26 20 0 q10 -22 16 0Z" fill="${dark}"/>
        <circle cx="78" cy="70" r="9" fill="${light}"/><circle cx="126" cy="92" r="7" fill="${light}"/><circle cx="96" cy="132" r="8" fill="${dark}"/>
        ${eyes(84, 116, 96, 7)}<path d="M84 128 q16 10 32 0" stroke="${dark}" stroke-width="5" fill="none"/>`;
      break;
    case 'moth':
      body = `<ellipse cx="52" cy="88" rx="48" ry="30" fill="${light}" transform="rotate(-24 52 88)"/>
        <ellipse cx="148" cy="88" rx="48" ry="30" fill="${light}" transform="rotate(24 148 88)"/>
        <ellipse cx="60" cy="132" rx="34" ry="20" fill="${mid}" transform="rotate(20 60 132)"/>
        <ellipse cx="140" cy="132" rx="34" ry="20" fill="${mid}" transform="rotate(-20 140 132)"/>
        <ellipse cx="100" cy="112" rx="20" ry="52" fill="${dark}"/>
        <circle cx="52" cy="84" r="11" fill="${glow}"/><circle cx="148" cy="84" r="11" fill="${glow}"/>
        <path d="M92 62 q-16 -26 -34 -30 M108 62 q16 -26 34 -30" stroke="${dark}" stroke-width="5" fill="none"/>${eyes(92, 108, 82, 5)}`;
      break;
    case 'brute':
      body = `<path d="M46 178 L40 92 Q44 40 100 34 Q156 40 160 92 L154 178Z" fill="${mid}"/>
        <path d="M52 60 l-18 -34 l30 12 M148 60 l18 -34 l-30 12 M100 40 l0 -30 l18 24" fill="${light}"/>
        <circle cx="70" cy="120" r="12" fill="${dark}"/><circle cx="132" cy="104" r="9" fill="${dark}"/><circle cx="104" cy="150" r="10" fill="${light}"/>
        <path d="M40 110 q-28 22 -16 52 M160 110 q28 22 16 52" stroke="${dark}" stroke-width="14" fill="none" stroke-linecap="round"/>
        ${eyes(84, 116, 84, 6)}<path d="M80 108 h40 l-6 12 h-28Z" fill="${dark}"/>`;
      break;
    case 'wraith':
      body = `<path d="M100 20 Q152 34 148 104 L140 184 l-14 -22 l-13 24 l-13 -24 l-13 24 l-13 -24 l-14 22 L52 104 Q48 34 100 20Z" fill="${mid}" opacity="0.94"/>
        <ellipse cx="100" cy="78" rx="34" ry="40" fill="${dark}"/>
        ${eyes(86, 114, 76, 7)}<ellipse cx="100" cy="106" rx="9" ry="15" fill="#0b0e1a"/>
        <path d="M56 118 q-30 8 -38 -14 M144 118 q30 8 38 -14" stroke="${light}" stroke-width="8" fill="none" stroke-linecap="round"/>`;
      break;
    case 'toad':
      body = `<ellipse cx="100" cy="130" rx="70" ry="50" fill="${mid}"/>
        <circle cx="66" cy="84" r="20" fill="${light}"/><circle cx="134" cy="84" r="20" fill="${light}"/>
        ${eyes(66, 134, 82, 8)}
        <path d="M52 140 Q100 168 148 140" stroke="${dark}" stroke-width="7" fill="none"/>
        <circle cx="84" cy="116" r="7" fill="${glow}"/><circle cx="120" cy="126" r="9" fill="${glow}"/><circle cx="100" cy="104" r="5" fill="${glow}"/>
        <path d="M36 168 q-16 8 -8 16 M164 168 q16 8 8 16" stroke="${dark}" stroke-width="10" fill="none" stroke-linecap="round"/>`;
      break;
    case 'eel':
      body = `<path d="M34 172 Q30 96 84 84 Q150 70 142 34 Q136 8 162 12 Q186 16 176 48 Q164 88 104 104 Q58 116 62 172Z" fill="${mid}"/>
        <path d="M84 84 Q150 70 142 34" stroke="${glow}" stroke-width="5" fill="none"/>
        <path d="M120 132 l14 22 l-24 2 M76 148 l10 20 l-22 0" fill="${light}"/>
        ${eyes(150, 166, 34, 5)}<path d="M146 52 q14 4 24 -4" stroke="${dark}" stroke-width="5" fill="none"/>`;
      break;
    case 'captain':
      body = `<path d="M100 30 L142 178 L58 178Z" fill="${dark}"/>
        <path d="M58 92 Q100 70 142 92 L136 178 L64 178Z" fill="${mid}"/>
        <circle cx="100" cy="58" r="27" fill="#d8e4e0"/>
        <path d="M62 48 Q100 14 138 48 L146 34 Q100 2 54 34Z" fill="${dark}"/>
        ${eyes(90, 110, 56, 5)}<path d="M88 76 h24 M92 70 v12 M100 70 v12 M108 70 v12" stroke="#5a6a66" stroke-width="3"/>
        <path d="M140 104 L188 60 l8 8 L152 122Z" fill="#cfe3ea"/><circle cx="100" cy="122" r="10" fill="${glow}"/>
        <path d="M64 178 q12 -20 24 0 q12 -24 24 0 q12 -20 24 0Z" fill="${light}" opacity="0.7"/>`;
      break;
    case 'golem':
      body = `<path d="M58 178 L48 84 L76 40 L124 40 L152 84 L142 178Z" fill="${dark}"/>
        <path d="M76 40 L100 92 L124 40 M48 84 L100 92 L152 84 M100 92 L100 178" stroke="${light}" stroke-width="3" fill="none" opacity="0.65"/>
        <path d="M48 96 L14 150 l20 14 L58 124 M152 96 L186 150 l-20 14 L142 124" fill="${mid}"/>
        ${eyes(86, 114, 66, 6)}<path d="M84 140 l16 -18 l16 18 l-16 14Z" fill="${glow}"/>`;
      break;
    case 'keeper':
      body = `<path d="M100 14 Q158 30 152 96 L144 184 L56 184 L48 96 Q42 30 100 14Z" fill="${dark}"/>
        <path d="M100 40 Q140 62 134 118 Q128 158 100 172 Q72 158 66 118 Q60 62 100 40Z" fill="${mid}"/>
        <path d="M70 66 Q100 44 130 66 L124 128 Q100 146 76 128Z" fill="${light}"/>
        <circle cx="100" cy="104" r="17" fill="${glow}"/><circle cx="100" cy="104" r="8" fill="#fff3cf"/>
        ${eyes(84, 116, 72, 6)}
        <path d="M52 120 q-36 4 -44 -28 M148 120 q36 4 44 -28" stroke="${mid}" stroke-width="13" fill="none" stroke-linecap="round"/>
        <path d="M64 184 q12 -24 24 0 q12 -28 24 0 q12 -24 24 0Z" fill="${glow}" opacity="0.55"/>`;
      break;
    default:
      body = `<circle cx="100" cy="104" r="64" fill="${mid}"/>${eyes(82, 118, 96)}`;
  }
  return `<svg viewBox="0 0 200 200" width="${size}" height="${size}" class="enemy-svg" aria-hidden="true">
    <ellipse cx="100" cy="188" rx="58" ry="9" fill="rgba(0,0,0,0.42)"/>${body}</svg>`;
}

export function heroArt(hero, size = 170) {
  const hue = hero.hue;
  const cloak = shade(hue, 30), trim = shade(hue, 58), skin = '#e8b98d';
  return `<svg viewBox="0 0 200 210" width="${size}" height="${size * 1.05}" class="hero-svg" aria-hidden="true">
    <ellipse cx="100" cy="200" rx="52" ry="8" fill="rgba(0,0,0,0.42)"/>
    <path d="M100 44 Q142 62 140 128 L150 196 L50 196 L60 128 Q58 62 100 44Z" fill="${cloak}"/>
    <path d="M100 44 Q128 58 126 104 L100 196 L74 104 Q72 58 100 44Z" fill="${shade(hue, 22)}"/>
    <circle cx="100" cy="52" r="25" fill="${skin}"/>
    <path d="M72 50 Q74 16 100 14 Q126 16 128 50 Q114 34 100 36 Q86 34 72 50Z" fill="${shade(hue, 14)}"/>
    <circle cx="91" cy="54" r="3.4" fill="#241612"/><circle cx="109" cy="54" r="3.4" fill="#241612"/>
    <path d="M92 68 Q100 73 108 68" stroke="#8a5a3a" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M62 96 Q34 118 40 152" stroke="${cloak}" stroke-width="15" fill="none" stroke-linecap="round"/>
    <path d="M138 96 Q164 108 162 134" stroke="${cloak}" stroke-width="15" fill="none" stroke-linecap="round"/>
    <g class="lantern-swing">
      <path d="M162 134 v14" stroke="#3a2a18" stroke-width="4"/>
      <rect x="146" y="148" width="32" height="40" rx="7" fill="#2b1d10" stroke="${trim}" stroke-width="3"/>
      <circle cx="162" cy="168" r="11" fill="#ffd98a"/>
      <circle cx="162" cy="168" r="19" fill="rgba(255,196,96,0.30)"/>
    </g>
    <path d="M66 196 q10 -14 20 0 M114 196 q10 -14 20 0" stroke="${trim}" stroke-width="4" fill="none"/>
    <text x="100" y="128" text-anchor="middle" font-size="30" fill="${trim}">${hero.glyph}</text>
  </svg>`;
}

export function backdrop(kind) {
  // Layered volcano / sea / lantern silhouettes as inline SVG scenery.
  const lanterns = Array.from({ length: 14 }, (_, i) => {
    const x = (i * 97) % 1280, y = 60 + ((i * 53) % 210), r = 3 + (i % 4);
    return `<circle cx="${x}" cy="${y}" r="${r + 7}" fill="rgba(255,190,90,0.13)"/><circle cx="${x}" cy="${y}" r="${r}" fill="rgba(255,214,140,0.9)"/>`;
  }).join('');
  const stars = Array.from({ length: 70 }, (_, i) => {
    const x = (i * 173) % 1280, y = (i * 89) % 330;
    return `<circle cx="${x}" cy="${y}" r="${(i % 3) * 0.7 + 0.6}" fill="rgba(255,255,255,${0.25 + (i % 5) * 0.12})"/>`;
  }).join('');
  return `<svg class="backdrop" viewBox="0 0 1280 720" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#131a38"/><stop offset="0.55" stop-color="#3a2140"/>
      <stop offset="0.8" stop-color="#7a352f"/><stop offset="1" stop-color="#2a1626"/>
    </linearGradient></defs>
    <rect width="1280" height="720" fill="url(#sky)"/>${stars}
    <circle cx="1085" cy="118" r="46" fill="#f4e3bb"/><circle cx="1066" cy="104" r="42" fill="#2b2144" opacity="0.35"/>
    <path d="M-40 520 L300 250 L430 380 L560 520Z" fill="#241733"/>
    <path d="M300 250 L330 294 L312 306 L300 292 L288 306 L270 294Z" fill="#d96a3a" opacity="0.85"/>
    <path d="M300 296 q4 60 -8 140" stroke="rgba(255,122,58,0.5)" stroke-width="4" fill="none"/>
    <path d="M640 540 L940 300 L1120 450 L1320 540Z" fill="#1c1229"/>
    <path d="M940 300 L968 340 L952 350 L940 338 L928 350 L912 340Z" fill="#d98a4a" opacity="0.8"/>
    <path d="M0 560 Q320 520 640 556 T1280 548 L1280 720 L0 720Z" fill="#12283e"/>
    <path d="M0 600 Q360 566 720 598 T1280 592" stroke="rgba(140,210,255,0.35)" stroke-width="4" fill="none"/>
    <path d="M0 648 Q420 616 840 644 T1280 640" stroke="rgba(255,190,110,0.28)" stroke-width="4" fill="none"/>
    ${kind === 'boss' ? '<path d="M560 470 Q640 380 720 470 L700 560 L580 560Z" fill="#170f26"/><circle cx="640" cy="500" r="26" fill="rgba(255,205,110,0.85)"/>' : ''}
    ${lanterns}
  </svg>`;
}
