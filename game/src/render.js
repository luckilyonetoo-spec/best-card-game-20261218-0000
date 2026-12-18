// render.js — builds card elements and paints the whole table from state.

import { SUITS, ABILITIES, cardArtSvg } from './cards.js';
import { MAX_HP, energyForRound } from './state.js';

const $ = (id) => document.getElementById(id);

/** Original portrait medallions: a horned warden mask and a hooded duelist. */
export function portraitSvg(kind) {
  if (kind === 'foe') return `<svg viewBox="0 0 100 100">
    <rect width="100" height="100" fill="#2a0f08"/>
    <path d="M18 30 Q6 8 26 4 Q24 20 34 28 Z" fill="#e8d9b8"/>
    <path d="M82 30 Q94 8 74 4 Q76 20 66 28 Z" fill="#e8d9b8"/>
    <ellipse cx="50" cy="54" rx="27" ry="34" fill="#4a2013"/>
    <path d="M23 44 Q50 22 77 44 L74 30 Q50 12 26 30 Z" fill="#8e1f12"/>
    <circle cx="39" cy="52" r="4.6" fill="#ffb35c"/><circle cx="61" cy="52" r="4.6" fill="#ffb35c"/>
    <path d="M36 74 Q50 66 64 74 L60 84 Q50 78 40 84 Z" fill="#ffb35c" opacity="0.9"/>
    <path d="M50 58 L46 68 L54 68 Z" fill="#2a0f08"/></svg>`;
  return `<svg viewBox="0 0 100 100">
    <rect width="100" height="100" fill="#0e2a1c"/>
    <path d="M50 6 Q84 18 82 54 Q80 84 50 96 Q20 84 18 54 Q16 18 50 6 Z" fill="#1d6b3a"/>
    <ellipse cx="50" cy="54" rx="21" ry="26" fill="#f0c8a0"/>
    <path d="M29 46 Q50 24 71 46 Q64 30 50 30 Q36 30 29 46 Z" fill="#14532d"/>
    <circle cx="42" cy="54" r="3.4" fill="#33231a"/><circle cx="58" cy="54" r="3.4" fill="#33231a"/>
    <path d="M42 70 Q50 75 58 70" stroke="#8a5a34" stroke-width="3" fill="none" stroke-linecap="round"/>
    <circle cx="50" cy="16" r="5" fill="#ffd98f"/></svg>`;
}

/** One face-up card element. `opts`: {affordable, angle, onClick, title}. */
export function cardElement(card, opts = {}) {
  const s = SUITS[card.suit];
  const el = document.createElement('div');
  el.className = 'card face' + (opts.affordable === false ? ' unaffordable' : '');
  el.dataset.cardId = card.id;
  if (opts.angle != null) el.style.transform = `rotate(${opts.angle}deg)`;
  const ability = card.ability
    ? `<div class="cability">${ABILITIES[card.ability].label} · ${abilityText(card)}</div>`
    : `<div class="cability">${s.name.toLowerCase()} strike</div>`;
  el.innerHTML = `
    <div class="art">${cardArtSvg(card)}</div>
    <div class="power" title="Power = damage">${card.power}</div>
    <div class="cost" title="Energy cost">${card.cost}</div>
    <div class="suit-tag" style="background:${s.color}">${s.name}</div>
    <div class="namebar"><div class="cname">${card.name}</div>${ability}</div>`;
  if (opts.onClick) el.addEventListener('click', opts.onClick);
  return el;
}

function abilityText(card) {
  if (card.ability === 'shield') return 'gain 5';
  if (card.ability === 'mend') return 'heal 4';
  return card.ability === 'draw' ? 'draw 1 card' : 'ignores shield';
}

export function cardBackElement(angle) {
  const el = document.createElement('div');
  el.className = 'card back';
  el.style.transform = `rotate(${angle}deg)`;
  return el;
}

function fanAngles(n, spread) {
  if (n <= 1) return [0];
  return Array.from({ length: n }, (_, i) => -spread / 2 + (spread * i) / (n - 1));
}

function paintPlate(prefix, d) {
  $(`${prefix}-hp-fill`).style.width = `${Math.max(0, (d.hp / MAX_HP) * 100)}%`;
  $(`${prefix}-hp-num`).textContent = `${d.hp} / ${MAX_HP} HP`;
  const g = SUITS[d.guard];
  $(`${prefix}-shield`).innerHTML = `🛡 ${d.shield} · Guard <b style="color:${g.glow}">${g.name}</b>`;
  $(`${prefix}-deck`).textContent = `Deck ${d.deck.length}`;
}

/**
 * Paint everything. ui = { energyLeft, onPlayCard(index), heroTurn }.
 * The middle shows the last card each side played this round, face to face.
 */
export function render(state, ui) {
  paintPlate('foe', state.foe);
  paintPlate('hero', state.hero);
  $('round-label').textContent = `ROUND ${state.round}`;
  $('turn-label').textContent =
    state.phase === 'hero' ? 'Your move — strike!' :
    state.phase === 'foe' ? 'The Warden answers…' :
    state.phase === 'over' ? (state.winner === 'hero' ? 'Victory!' : 'Defeat') : '';
  $('log-line').textContent = state.log;

  const foeHand = $('foe-hand');
  foeHand.replaceChildren(...fanAngles(state.foe.hand.length, 26).map(cardBackElement));

  const heroHand = $('hero-hand');
  const angles = fanAngles(state.hero.hand.length, Math.min(34, state.hero.hand.length * 6));
  heroHand.replaceChildren(...state.hero.hand.map((card, i) => {
    const el = cardElement(card, {
      angle: angles[i],
      affordable: ui.heroTurn && card.cost <= ui.energyLeft,
      onClick: () => ui.onPlayCard(i),
    });
    el.style.zIndex = i;
    el.title = `Key ${i + 1}`;
    return el;
  }));

  const orbs = $('energy-orbs');
  const max = energyForRound(state.round);
  orbs.replaceChildren(...Array.from({ length: max }, (_, i) => {
    const o = document.createElement('div');
    o.className = 'orb' + (i < ui.energyLeft ? '' : ' spent');
    return o;
  }));
  $('energy-label').textContent = `ENERGY ${ui.energyLeft} / ${max}`;
  $('end-turn').disabled = !ui.heroTurn;

  renderPlayed(state);
}

function renderPlayed(state) {
  const row = $('played-row');
  const foeCard = state.lastFoeCard, heroCard = state.lastHeroCard;
  if (!foeCard && !heroCard) { row.replaceChildren(); return; }
  const parts = [];
  const wrap = (card, who) => {
    const d = document.createElement('div');
    d.className = 'played-by';
    d.innerHTML = `<div class="who">${who}</div>`;
    if (card) d.append(cardElement(card));
    return d;
  };
  if (foeCard) parts.push(wrap(foeCard, 'WARDEN PLAYED'));
  if (foeCard && heroCard) {
    const vs = document.createElement('div');
    vs.className = 'vs'; vs.textContent = '⚔';
    parts.push(vs);
  }
  if (heroCard) parts.push(wrap(heroCard, 'YOU PLAYED'));
  row.replaceChildren(...parts);
}

export function showBanner(text) {
  const b = $('banner');
  b.textContent = text;
  b.classList.remove('hidden', 'pop');
  void b.offsetWidth; // restart the pop animation
  b.classList.add('pop');
}
export function hideBanner() { $('banner').classList.add('hidden'); }

/** Floating damage/heal number over a plate (x,y in stage coordinates). */
export function floater(text, x, y, color, still = false) {
  const f = document.createElement('div');
  f.className = 'floater';
  f.textContent = text;
  f.style.left = `${x}px`; f.style.top = `${y}px`; f.style.color = color;
  if (still) { f.style.animation = 'none'; f.style.opacity = '1'; }
  $('floaters').append(f);
  if (!still) setTimeout(() => f.remove(), 1200);
}

export function shakePlate(which) {
  const el = $(which === 'foe' ? 'foe-plate' : 'hero-plate');
  el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake');
}
