// cards.js — the four invented suits, their art, and deck building.
// Suit wheel: Ember burns Thorn, Thorn drinks Tide, Tide douses Star, Star outshines Ember.

export const SUITS = {
  ember: { key: 'ember', name: 'EMBER', color: '#e2481f', deep: '#7a1c08', glow: '#ffb35c', beats: 'thorn' },
  thorn: { key: 'thorn', name: 'THORN', color: '#2e9e4f', deep: '#0f4d24', glow: '#9fe870', beats: 'tide' },
  tide:  { key: 'tide',  name: 'TIDE',  color: '#1a7fd4', deep: '#0a3a6e', glow: '#8fdcff', beats: 'star' },
  star:  { key: 'star',  name: 'STAR',  color: '#8a4fd4', deep: '#3d1a6e', glow: '#e3b3ff', beats: 'ember' },
};
export const SUIT_KEYS = Object.keys(SUITS);

// Big suit glyphs, drawn as SVG paths (original shapes, no copied card faces).
const GLYPHS = {
  ember: 'M50 6 C58 26 76 36 76 58 A26 26 0 1 1 24 58 C24 44 34 36 40 26 C42 34 46 38 50 40 C48 28 48 16 50 6 Z',
  thorn: 'M50 4 C72 22 82 44 74 68 C68 86 58 94 50 96 C42 94 32 86 26 68 C18 44 28 22 50 4 Z M50 22 L50 84 M50 40 L64 30 M50 40 L36 30 M50 60 L66 50 M50 60 L34 50',
  tide:  'M50 4 C62 26 80 44 80 64 A30 28 0 1 1 20 64 C20 44 38 26 50 4 Z',
  star:  'M50 2 L59 38 L96 38 L66 59 L77 95 L50 72 L23 95 L34 59 L4 38 L41 38 Z',
};

// Creature names per suit, weakest to mightiest.
const CREATURES = {
  ember: ['Cinder Imp', 'Ember Fox', 'Coal Sprite', 'Ash Hound', 'Flame Dancer', 'Magma Bear', 'Pyre Knight', 'Sun Serpent', 'Inferno Roc', 'Worldfire Dragon'],
  thorn: ['Moss Mouse', 'Briar Cat', 'Fern Sprite', 'Thorn Wolf', 'Vine Stalker', 'Oak Guardian', 'Rose Duelist', 'Elder Treant', 'Bloom Hydra', 'Heartwood Titan'],
  tide:  ['Pond Newt', 'Mist Eel', 'Coral Sprite', 'Wave Runner', 'Reef Shark', 'Storm Turtle', 'Tide Caller', 'Abyss Kraken', 'Moon Leviathan', 'Ocean Sovereign'],
  star:  ['Dust Moth', 'Comet Cat', 'Nova Sprite', 'Orbit Fox', 'Nebula Owl', 'Quasar Knight', 'Eclipse Wraith', 'Galaxy Phoenix', 'Void Emperor', 'First Star'],
};

// Special abilities sprinkled through the deck.
export const ABILITIES = {
  shield: { label: '🛡 Shield', text: (n) => `Gain ${n} shield` },
  draw:   { label: '🃏 Surge',  text: () => 'Draw a card' },
  mend:   { label: '✚ Mend',    text: (n) => `Heal ${n} HP` },
  pierce: { label: '➹ Pierce',  text: () => 'Ignores shield' },
};

/** Card art: layered sky, rays, hills and the suit glyph — all inline SVG. */
export function cardArtSvg(card) {
  const s = SUITS[card.suit];
  const rays = Array.from({ length: 12 }, (_, i) => {
    const a = (i * 30 * Math.PI) / 180;
    const x = 50 + 62 * Math.cos(a), y = 52 + 62 * Math.sin(a);
    return `<line x1="50" y1="52" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${s.glow}" stroke-width="3" opacity="0.20"/>`;
  }).join('');
  const pips = Array.from({ length: Math.min(card.power, 10) }, (_, i) =>
    `<circle cx="${14 + i * 8}" cy="128" r="2.6" fill="${s.glow}" opacity="0.95"/>`).join('');
  return `<svg viewBox="0 0 100 134" preserveAspectRatio="none" aria-hidden="true">
    <defs><linearGradient id="g-${card.id}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${s.glow}"/><stop offset="0.45" stop-color="${s.color}"/>
      <stop offset="1" stop-color="${s.deep}"/></linearGradient></defs>
    <rect width="100" height="134" fill="url(#g-${card.id})"/>
    ${rays}
    <circle cx="50" cy="52" r="34" fill="rgba(255,255,255,0.16)"/>
    <path d="${GLYPHS[card.suit]}" transform="translate(17,16) scale(0.66)" fill="#fff7e8"
      stroke="${s.deep}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M0 112 Q 26 96 50 110 T 100 106 L100 134 L0 134 Z" fill="rgba(0,0,0,0.28)"/>
    ${pips}
  </svg>`;
}

let nextId = 1;
export function makeCard(suit, power, ability = null) {
  const cost = power <= 3 ? 1 : power <= 6 ? 2 : power <= 8 ? 3 : 4;
  return {
    id: nextId++, suit, power, cost, ability,
    name: CREATURES[suit][power - 1],
  };
}

/** A 30-card deck: every suit, powers spread 1–10, a few ability cards. */
export function buildDeck(rng) {
  const deck = [];
  for (const suit of SUIT_KEYS) {
    for (const power of [2, 3, 4, 5, 6, 7, 8, 9]) deck.push(makeCard(suit, power));
  }
  deck.push(makeCard('ember', 10), makeCard('star', 10));
  deck.push(makeCard('tide', 4, 'mend'), makeCard('thorn', 5, 'shield'));
  deck.push(makeCard('star', 3, 'draw'), makeCard('ember', 6, 'pierce'));
  deck.push(makeCard('thorn', 3, 'draw'), makeCard('tide', 6, 'shield'));
  return shuffle(deck, rng);
}

export function shuffle(arr, rng) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** Deterministic RNG for shot staging and tests. */
export function seededRng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** +3 when the attacker's suit beats the defender's guard suit, else 0. */
export function suitBonus(attackerSuit, guardSuit) {
  return SUITS[attackerSuit].beats === guardSuit ? 3 : 0;
}
