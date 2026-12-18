// state.js — duel rules: turns, energy, combos, damage, and the Warden's brain.
// Guard suit: the suit of the last card you played. A card whose suit beats the
// defender's guard hits for +3 — so every play also sets your own defence.

import { buildDeck, suitBonus, SUITS } from './cards.js';

export const MAX_HP = 42;
export const HAND_LIMIT = 7;

function duelist(name, guard) {
  return { name, hp: MAX_HP, shield: 0, guard, deck: [], hand: [], discard: [] };
}

export function newDuel(rng = Math.random) {
  const s = {
    rng, round: 1, phase: 'title', // title | hero | foe | over
    hero: duelist('You', 'tide'),
    foe: duelist('The Cinder Warden', 'thorn'),
    playedThisTurn: [], lastPlayed: null, winner: null,
    stats: { damageDealt: 0, damageTaken: 0, bestCombo: 0, cardsPlayed: 0 },
    log: 'Play cards, then end your turn.',
  };
  s.hero.deck = buildDeck(rng);
  s.foe.deck = buildDeck(rng);
  draw(s.hero, 5); draw(s.foe, 5);
  return s;
}

export function energyForRound(round) {
  return Math.min(3 + Math.floor((round - 1) / 2), 6);
}

export function draw(d, n) {
  for (let i = 0; i < n && d.hand.length < HAND_LIMIT; i++) {
    if (d.deck.length === 0) { d.deck = d.discard.splice(0); shuffleInPlace(d.deck); }
    if (d.deck.length) d.hand.push(d.deck.pop());
  }
}
function shuffleInPlace(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
}

/** Damage a card would deal right now, including suit bonus and combo. */
export function previewDamage(state, side, card) {
  const foe = side === 'hero' ? state.foe : state.hero;
  const sameSuit = state.playedThisTurn.filter((c) => c.suit === card.suit).length;
  const combo = sameSuit >= 1 ? sameSuit * 2 : 0;
  return { total: card.power + suitBonus(card.suit, foe.guard) + combo, combo, bonus: suitBonus(card.suit, foe.guard) };
}

/**
 * Play hand[index] for `side`, spending from the energy pool object {left}.
 * Returns an event describing what happened, or null if illegal.
 */
export function playCard(state, side, index, energy) {
  const me = state[side], foe = side === 'hero' ? state.foe : state.hero;
  const card = me.hand[index];
  if (!card || card.cost > energy.left || state.phase !== side) return null;
  me.hand.splice(index, 1);
  energy.left -= card.cost;
  const { total, combo, bonus } = previewDamage(state, side, card);
  state.playedThisTurn.push(card);
  state.lastPlayed = { side, card };
  me.guard = card.suit;
  me.discard.push(card);

  let dealt = total, blocked = 0;
  if (card.ability !== 'pierce' && foe.shield > 0) {
    blocked = Math.min(foe.shield, total);
    foe.shield -= blocked;
    dealt = total - blocked;
  }
  foe.hp = Math.max(0, foe.hp - dealt);
  const ev = { side, card, total, dealt, blocked, combo, bonus, abilityNote: '' };

  if (card.ability === 'shield') { me.shield += 5; ev.abilityNote = `+5 shield`; }
  if (card.ability === 'mend') { const h = Math.min(4, MAX_HP - me.hp); me.hp += h; ev.abilityNote = `healed ${h}`; }
  if (card.ability === 'draw') { draw(me, 1); ev.abilityNote = 'drew a card'; }
  if (card.ability === 'pierce') ev.abilityNote = 'pierced shield';

  if (side === 'hero') {
    state.stats.damageDealt += dealt;
    state.stats.cardsPlayed++;
    const chain = state.playedThisTurn.filter((c) => c.suit === card.suit).length;
    state.stats.bestCombo = Math.max(state.stats.bestCombo, chain);
  } else state.stats.damageTaken += dealt;

  if (foe.hp <= 0) { state.phase = 'over'; state.winner = side; }
  state.log = describe(ev);
  return ev;
}

function describe(ev) {
  const who = ev.side === 'hero' ? 'You play' : 'Warden plays';
  const bits = [`${who} ${ev.card.name} (${SUITS[ev.card.suit].name} ${ev.card.power})`];
  if (ev.bonus) bits.push('suit advantage +3');
  if (ev.combo) bits.push(`combo +${ev.combo}`);
  bits.push(ev.blocked ? `${ev.dealt} damage (${ev.blocked} blocked)` : `${ev.dealt} damage`);
  if (ev.abilityNote) bits.push(ev.abilityNote);
  return bits.join(' · ') + '.';
}

export function startTurn(state, side) {
  state.phase = side;
  state.playedThisTurn = [];
  draw(state[side], side === 'hero' && state.round === 1 ? 0 : 2);
  return { left: energyForRound(state.round) };
}

export function endHeroTurn(state) {
  state.round += 0; // round advances after the Warden answers
  return startTurn(state, 'foe');
}
export function endFoeTurn(state) {
  state.round++;
  return startTurn(state, 'hero');
}

/**
 * The Warden's plan: greedy value with combo and suit awareness, a little
 * mercy early (holds back the biggest card in round 1), heals when hurt.
 * Returns hand indices to play, in order. Pure — caller executes with delays.
 */
export function planFoeTurn(state, energyLeft) {
  const foe = state.foe;
  const picks = [];
  let energy = energyLeft;
  const played = [];
  for (;;) {
    let best = -1, bestScore = -1;
    foe.hand.forEach((card, i) => {
      if (picks.includes(i) || card.cost > energy) return;
      if (state.round === 1 && card.power >= 9) return; // opening mercy
      let score = card.power + suitBonus(card.suit, state.hero.guard);
      score += played.filter((c) => c.suit === card.suit).length * 2;
      if (card.ability === 'mend') score += foe.hp <= 12 ? 6 : 1;
      if (card.ability === 'shield') score += foe.hp <= 15 ? 4 : 1.5;
      if (card.ability === 'draw') score += 2;
      if (card.ability === 'pierce' && state.hero.shield >= 4) score += 3;
      score -= card.cost * 0.4;
      if (score > bestScore) { bestScore = score; best = i; }
    });
    if (best < 0) break;
    picks.push(best);
    played.push(foe.hand[best]);
    energy -= foe.hand[best].cost;
    if (picks.length >= 4) break;
  }
  // Indices shift as cards leave the hand; return card ids instead.
  return picks.map((i) => foe.hand[i].id);
}
