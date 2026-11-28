/**
 * 3D-Styled Cat Army Chess Miniatures (64x64 viewBox)
 * - King (K): Royal King Cat
 * - Queen (Q): Winged Dragon Cat
 * - Rook (R): Bulky Shield Defender Cat
 * - Bishop (B): Charging Mounted Lancer Cat
 * - Knight (N): Armored Warcat (Leaping Steed)
 * - Pawn (P): Small Human-Style Soldier Cat (Helm, Buckler & Spear)
 */
(() => {
  const PALETTES = {
    w: {
      id: "w",
      furTop: "#ffffff",
      furMid: "#eef5fa",
      furDark: "#c6d8e6",
      earInner: "#7ae7ff",
      eye: "#00d8ff",
      armorTop: "#f1f6fa",
      armorMid: "#c2d4e3",
      armorDark: "#7e95a8",
      goldTop: "#7af0ff",
      goldMid: "#00b8db",
      goldDark: "#087b94",
      cloakTop: "#22d3ee",
      cloakMid: "#0891b2",
      cloakDark: "#0e647d",
      baseTop: "#edf5fa",
      baseRim: "#b8cddb",
      baseShadow: "#829bad",
      stroke: "#13222e"
    },
    b: {
      id: "b",
      furTop: "#363440",
      furMid: "#1e1d24",
      furDark: "#0e0d12",
      earInner: "#d92647",
      eye: "#ff1e42",
      armorTop: "#494b57",
      armorMid: "#282930",
      armorDark: "#121217",
      goldTop: "#ff4d6d",
      goldMid: "#dc143c",
      goldDark: "#850a22",
      cloakTop: "#e11d48",
      cloakMid: "#9f1239",
      cloakDark: "#5c081e",
      baseTop: "#292730",
      baseRim: "#19181f",
      baseShadow: "#0a090d",
      stroke: "#070608"
    }
  };

  function sharedDefs(p, prefix) {
    return `<defs>
      <radialGradient id="${prefix}-fur" cx="35%" cy="28%" r="72%">
        <stop offset="0%" stop-color="${p.furTop}"/>
        <stop offset="55%" stop-color="${p.furMid}"/>
        <stop offset="100%" stop-color="${p.furDark}"/>
      </radialGradient>
      <linearGradient id="${prefix}-armor" x1="15%" y1="10%" x2="85%" y2="90%">
        <stop offset="0%" stop-color="${p.armorTop}"/>
        <stop offset="50%" stop-color="${p.armorMid}"/>
        <stop offset="100%" stop-color="${p.armorDark}"/>
      </linearGradient>
      <linearGradient id="${prefix}-gold" x1="15%" y1="10%" x2="85%" y2="90%">
        <stop offset="0%" stop-color="${p.goldTop}"/>
        <stop offset="50%" stop-color="${p.goldMid}"/>
        <stop offset="100%" stop-color="${p.goldDark}"/>
      </linearGradient>
      <linearGradient id="${prefix}-cloak" x1="20%" y1="0%" x2="80%" y2="100%">
        <stop offset="0%" stop-color="${p.cloakTop}"/>
        <stop offset="55%" stop-color="${p.cloakMid}"/>
        <stop offset="100%" stop-color="${p.cloakDark}"/>
      </linearGradient>
      <linearGradient id="${prefix}-base" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="${p.baseShadow}"/>
        <stop offset="30%" stop-color="${p.baseTop}"/>
        <stop offset="70%" stop-color="${p.baseRim}"/>
        <stop offset="100%" stop-color="${p.baseShadow}"/>
      </linearGradient>
    </defs>`;
  }

  function pedestal(prefix, rx = 18) {
    const stroke = PALETTES[prefix[0]].stroke;
    return `
      <ellipse cx="32" cy="57.5" rx="${rx + 2}" ry="4.5" fill="rgba(0,0,0,0.44)"/>
      <path d="M${32 - rx} 51 L${32 - rx} 55 A${rx} 4 0 0 0 ${32 + rx} 55 L${32 + rx} 51 Z" fill="url(#${prefix}-base)" stroke="${stroke}" stroke-width="1.4"/>
      <ellipse cx="32" cy="51" rx="${rx}" ry="3.8" fill="url(#${prefix}-fur)" stroke="${stroke}" stroke-width="1.4"/>
    `;
  }

  function catFace(cx, cy, r, p, prefix, options = {}) {
    const earOffset = r * 0.72;
    const earH = r * 0.85;
    const eyeY = cy - r * 0.05;
    const eyeX = r * 0.38;
    return `
      <!-- Cat Ears -->
      <polygon points="${cx - earOffset - 1},${cy - r * 0.35} ${cx - earOffset - 2},${cy - r - earH * 0.45} ${cx - r * 0.15},${cy - r * 0.82}" fill="url(#${prefix}-fur)" stroke="${p.stroke}" stroke-width="1.4" stroke-linejoin="round"/>
      <polygon points="${cx + earOffset + 1},${cy - r * 0.35} ${cx + earOffset + 2},${cy - r - earH * 0.45} ${cx + r * 0.15},${cy - r * 0.82}" fill="url(#${prefix}-fur)" stroke="${p.stroke}" stroke-width="1.4" stroke-linejoin="round"/>
      <polygon points="${cx - earOffset + 0.5},${cy - r * 0.45} ${cx - earOffset - 0.5},${cy - r - earH * 0.2} ${cx - r * 0.28},${cy - r * 0.76}" fill="${p.earInner}" stroke="none"/>
      <polygon points="${cx + earOffset - 0.5},${cy - r * 0.45} ${cx + earOffset + 0.5},${cy - r - earH * 0.2} ${cx + r * 0.28},${cy - r * 0.76}" fill="${p.earInner}" stroke="none"/>
      <!-- Round Cat Head -->
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#${prefix}-fur)" stroke="${p.stroke}" stroke-width="1.5"/>
      <!-- Eyes -->
      <ellipse cx="${cx - eyeX}" cy="${eyeY}" rx="${r * 0.16}" ry="${r * 0.22}" fill="${p.eye}" stroke="none"/>
      <ellipse cx="${cx + eyeX}" cy="${eyeY}" rx="${r * 0.16}" ry="${r * 0.22}" fill="${p.eye}" stroke="none"/>
      <circle cx="${cx - eyeX - 0.5}" cy="${eyeY - 0.6}" r="${r * 0.07}" fill="#ffffff" stroke="none"/>
      <circle cx="${cx + eyeX - 0.5}" cy="${eyeY - 0.6}" r="${r * 0.07}" fill="#ffffff" stroke="none"/>
      <!-- Nose & Mouth -->
      <polygon points="${cx - 1.5},${cy + r * 0.18} ${cx + 1.5},${cy + r * 0.18} ${cx},${cy + r * 0.34}" fill="${p.earInner}" stroke="none"/>
      ${options.whiskers !== false ? `
        <path d="M${cx - r * 0.5} ${cy + r * 0.22} L${cx - r * 1.05} ${cy + r * 0.12} M${cx - r * 0.5} ${cy + r * 0.35} L${cx - r * 1.05} ${cy + r * 0.42}" stroke="${p.stroke}" stroke-width="1" opacity="0.65"/>
        <path d="M${cx + r * 0.5} ${cy + r * 0.22} L${cx + r * 1.05} ${cy + r * 0.12} M${cx + r * 0.5} ${cy + r * 0.35} L${cx + r * 1.05} ${cy + r * 0.42}" stroke="${p.stroke}" stroke-width="1" opacity="0.65"/>
      ` : ""}
    `;
  }

  function makeKingCat(p) {
    const k = `${p.id}K`;
    return `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
      ${sharedDefs(p, k)}
      ${pedestal(k, 18)}
      <g stroke="${p.stroke}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">
        <!-- Curled Cat Tail -->
        <path d="M21 48 Q10 47 11 36 Q13 33 16 36" fill="none" stroke="url(#${k}-fur)" stroke-width="4.2"/>
        <path d="M21 48 Q10 47 11 36" fill="none" stroke="${p.stroke}" stroke-width="1.3"/>
        <!-- Royal Cloak & Tunic -->
        <path d="M17 51 L21 31 L43 31 L47 51 Q32 54 17 51 Z" fill="url(#${k}-cloak)"/>
        <path d="M22 51 L24 32 L40 32 L42 51 Q32 53 22 51 Z" fill="url(#${k}-fur)"/>
        <path d="M18 33 Q32 28 46 33 L43 38 Q32 34 21 38 Z" fill="url(#${k}-armor)"/>
        <!-- King Cat Head -->
        ${catFace(32, 23, 7.2, p, k)}
        <!-- Royal Crown between ears -->
        <path d="M25.5 16.5 L24 8.5 L29 12 L32 6 L35 12 L40 8.5 L38.5 16.5 Z" fill="url(#${k}-gold)"/>
        <circle cx="32" cy="12.5" r="1.6" fill="url(#${k}-cloak)"/>
        <!-- Scepter -->
        <line x1="49" y1="51" x2="49" y2="21" stroke="url(#${k}-gold)" stroke-width="2.5"/>
        <circle cx="49" cy="19" r="3" fill="url(#${k}-gold)"/>
      </g>
    </svg>`;
  }

  function makeDragonCatQueen(p) {
    const k = `${p.id}Q`;
    return `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
      ${sharedDefs(p, k)}
      ${pedestal(k, 18)}
      <g stroke="${p.stroke}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">
        <!-- Spread Dragon Wings -->
        <path d="M27 34 L7 13 L12 24 L6 30 L16 32 L13 40 L26 38 Z" fill="url(#${k}-cloak)"/>
        <path d="M37 34 L57 13 L52 24 L58 30 L48 32 L51 40 L38 38 Z" fill="url(#${k}-cloak)"/>
        <!-- Spiked Dragon-Cat Tail -->
        <path d="M24 50 Q12 49 14 40 Q18 43 24 45" fill="none" stroke="url(#${k}-fur)" stroke-width="4"/>
        <polygon points="14,40 10,36 16,37" fill="url(#${k}-gold)"/>
        <!-- Body & Dragon Scales -->
        <path d="M22 51 Q22 36 27 28 L37 28 Q42 36 42 51 Q32 53.5 22 51 Z" fill="url(#${k}-fur)"/>
        <path d="M27.5 34 L36.5 34 M26.5 40 L37.5 40 M25.5 46 L38.5 46" stroke="url(#${k}-gold)" stroke-width="2"/>
        <!-- Dragon Horns + Cat Head -->
        <path d="M28 16 L22 6 L30 13 Z" fill="url(#${k}-gold)"/>
        <path d="M36 16 L42 6 L34 13 Z" fill="url(#${k}-gold)"/>
        ${catFace(32, 22, 6.8, p, k)}
      </g>
    </svg>`;
  }

  function makeShieldDefenderCatRook(p) {
    const k = `${p.id}R`;
    return `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
      ${sharedDefs(p, k)}
      ${pedestal(k, 19)}
      <g stroke="${p.stroke}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">
        <!-- Chonky Armored Cat Shoulders -->
        <path d="M11 45 Q11 23 24 21 L40 21 Q53 23 53 45 Z" fill="url(#${k}-armor)"/>
        <!-- Cat Defender Head with Steel Helm -->
        ${catFace(32, 19, 6.6, p, k, { whiskers: false })}
        <path d="M25 17 Q32 10 39 17 L37 19 L27 19 Z" fill="url(#${k}-armor)"/>
        <!-- Massive Long Tower Shield -->
        <path d="M18.5 25 L45.5 25 L44.5 45.5 Q32 54.5 19.5 45.5 Z" fill="url(#${k}-armor)"/>
        <path d="M22.5 28.5 L41.5 28.5 L40.5 43.5 Q32 50 23.5 43.5 Z" fill="url(#${k}-cloak)"/>
        <!-- Paw Crest & Cross on Shield -->
        <line x1="32" y1="29" x2="32" y2="47" stroke="url(#${k}-gold)" stroke-width="2.4"/>
        <line x1="23.5" y1="36.5" x2="40.5" y2="36.5" stroke="url(#${k}-gold)" stroke-width="2.4"/>
      </g>
    </svg>`;
  }

  function makeChargingLancerCatBishop(p) {
    const k = `${p.id}B`;
    return `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
      ${sharedDefs(p, k)}
      ${pedestal(k, 19)}
      <g stroke="${p.stroke}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">
        <!-- Charging Warhorse -->
        <path d="M15 49 L19 37 L13 33 L18 29 L27 31 L34 22 L43 22 L47 28 L42 32 L46 49 L40 49 L37 39 L24 39 L21 49 Z" fill="url(#${k}-armor)"/>
        <path d="M35 24 L42 15.5 L49.5 20.5 L45 26 L39 26 Z" fill="url(#${k}-fur)"/>
        <!-- Cat Rider Body -->
        <path d="M25 32 L26 21 L34 21 L35 32 Z" fill="url(#${k}-cloak)"/>
        <!-- Cat Rider Head -->
        ${catFace(30, 16, 4.8, p, k, { whiskers: false })}
        <!-- Charging Lance & Pennant -->
        <line x1="10" y1="27.5" x2="55.5" y2="16.5" stroke="url(#${k}-gold)" stroke-width="2.6"/>
        <polygon points="56,16.5 48.5,14.5 49.5,20.5" fill="url(#${k}-armor)"/>
        <path d="M44 19 L36 13.5 L38 20.5 Z" fill="url(#${k}-cloak)"/>
      </g>
    </svg>`;
  }

  function makeWarcatKnight(p) {
    const k = `${p.id}N`;
    return `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
      ${sharedDefs(p, k)}
      ${pedestal(k, 17)}
      <g stroke="${p.stroke}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">
        <!-- Flowing Steed Mane & Tail -->
        <path d="M26 14 Q16 20 15 33 Q14 43 19 51 L26 51 Z" fill="url(#${k}-cloak)"/>
        <!-- Pouncing / Rearing Warcat Body -->
        <path d="M22 51 Q21 35 26 24 L37 24 Q41 36 43 51 Z" fill="url(#${k}-fur)"/>
        <!-- Bridle / Chest Strap -->
        <path d="M25 30 L38 35" stroke="url(#${k}-gold)" stroke-width="2.3"/>
        <!-- Fierce Warcat Head -->
        ${catFace(33, 19, 6.8, p, k)}
      </g>
    </svg>`;
  }

  function makeSoldierCatPawn(p) {
    const k = `${p.id}P`;
    return `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
      ${sharedDefs(p, k)}
      ${pedestal(k, 15)}
      <g stroke="${p.stroke}" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round">
        <!-- Tail -->
        <path d="M25 48 Q16 47 17 39" fill="none" stroke="url(#${k}-fur)" stroke-width="3.2"/>
        <!-- Spear -->
        <line x1="43.5" y1="51" x2="43.5" y2="18" stroke="url(#${k}-gold)" stroke-width="2.1"/>
        <polygon points="43.5,12 40.5,19 46.5,19" fill="url(#${k}-armor)"/>
        <!-- Small Soldier Body -->
        <path d="M25 51 L27 33 L37 33 L39 51 Z" fill="url(#${k}-fur)"/>
        <path d="M26 33 L38 33 L36 42 L28 42 Z" fill="url(#${k}-cloak)"/>
        <!-- Kitten Soldier Head + Tiny Helm -->
        ${catFace(32, 26, 5.4, p, k)}
        <path d="M27.5 22.5 Q32 17.5 36.5 22.5 Z" fill="url(#${k}-armor)"/>
        <!-- Small Buckler Shield -->
        <circle cx="22" cy="40" r="6" fill="url(#${k}-armor)"/>
        <circle cx="22" cy="40" r="2.2" fill="url(#${k}-gold)"/>
      </g>
    </svg>`;
  }

  window.CHESS_PIECES = {
    wK: makeKingCat(PALETTES.w),
    wQ: makeDragonCatQueen(PALETTES.w),
    wR: makeShieldDefenderCatRook(PALETTES.w),
    wB: makeChargingLancerCatBishop(PALETTES.w),
    wN: makeWarcatKnight(PALETTES.w),
    wP: makeSoldierCatPawn(PALETTES.w),

    bK: makeKingCat(PALETTES.b),
    bQ: makeDragonCatQueen(PALETTES.b),
    bR: makeShieldDefenderCatRook(PALETTES.b),
    bB: makeChargingLancerCatBishop(PALETTES.b),
    bN: makeWarcatKnight(PALETTES.b),
    bP: makeSoldierCatPawn(PALETTES.b)
  };
})();
