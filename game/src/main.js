// main.js — boot, turn flow, input, and deterministic screenshot staging (?shot=1..4).

import { newDuel, playCard, draw, endFoeTurn, planFoeTurn, energyForRound } from './state.js';
import { makeCard, seededRng, SUITS } from './cards.js';
import { render, cardElement, portraitSvg, showBanner, hideBanner, floater, shakePlate } from './render.js';
import { sfx, setMuted, isMuted } from './audio.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

let state = newDuel(shot ? seededRng(7) : Math.random);
let energy = { left: energyForRound(1) };
let busy = false; // true while the Warden is playing his cards

function fitStage() {
  const s = Math.min(innerWidth / 1280, innerHeight / 720);
  $('stage').style.transform = `scale(${s})`;
}
addEventListener('resize', fitStage);

function paint() {
  render(state, {
    energyLeft: energy.left,
    heroTurn: state.phase === 'hero' && !busy,
    onPlayCard: heroPlays,
  });
}

function announce(ev) {
  const targetX = 410;
  const targetY = ev.side === 'hero' ? -82 : 468;
  if (ev.dealt > 0) floater(`−${ev.dealt}`, targetX, targetY, ev.side === 'hero' ? '#ffd98f' : '#ff8a6b');
  if (ev.blocked > 0) floater(`🛡${ev.blocked}`, targetX + 90, targetY + 6, '#bfe4ff');
  shakePlate(ev.side === 'hero' ? 'foe' : 'hero');
  sfx.play();
  setTimeout(() => sfx.hit(ev.total >= 10), 90);
  if (ev.combo > 0) {
    const chain = state.playedThisTurn.filter((c) => c.suit === ev.card.suit).length;
    showBanner(`${SUITS[ev.card.suit].name} COMBO ×${chain}  +${ev.combo}`);
    sfx.combo(chain);
    setTimeout(hideBanner, 1300);
  } else if (ev.bonus > 0) {
    showBanner('SUIT ADVANTAGE +3');
    setTimeout(hideBanner, 1000);
  }
  if (ev.card.ability === 'shield') sfx.shield();
  if (ev.card.ability === 'mend') sfx.heal();
}

function heroPlays(index) {
  if (busy || state.phase !== 'hero') return;
  const ev = playCard(state, 'hero', index, energy);
  if (!ev) return;
  state.lastHeroCard = ev.card;
  announce(ev);
  paint();
  if (state.phase === 'over') setTimeout(showEnd, 900);
}

async function heroEndsTurn() {
  if (busy || state.phase !== 'hero') return;
  busy = true;
  sfx.turn();
  state.phase = 'foe';
  state.playedThisTurn = [];
  draw(state.foe, 2);
  energy = { left: energyForRound(state.round) };
  state.log = 'The Warden studies his hand…';
  paint();
  await wait(750);
  for (const id of planFoeTurn(state, energy.left)) {
    if (state.phase === 'over') break;
    const idx = state.foe.hand.findIndex((c) => c.id === id);
    if (idx < 0) continue;
    const ev = playCard(state, 'foe', idx, energy);
    if (!ev) continue;
    state.lastFoeCard = ev.card;
    announce(ev);
    paint();
    await wait(880);
  }
  busy = false;
  if (state.phase === 'over') { setTimeout(showEnd, 700); paint(); return; }
  energy = endFoeTurn(state);
  state.lastHeroCard = null; state.lastFoeCard = null;
  state.log = `Round ${state.round} — your move. Energy refilled.`;
  sfx.turn();
  paint();
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function showEnd() {
  const won = state.winner === 'hero';
  const end = $('end-screen');
  end.classList.toggle('defeat', !won);
  $('end-title').textContent = won ? 'VICTORY' : 'DEFEAT';
  $('end-tag').textContent = won
    ? "The Warden's cinders scatter to the wind. The table is yours."
    : 'The Warden keeps his table… this time. Shuffle up and duel again.';
  $('end-stats').innerHTML = [
    [state.round, 'ROUNDS'],
    [state.stats.damageDealt, 'DAMAGE DEALT'],
    [state.stats.bestCombo ? `×${state.stats.bestCombo}` : '—', 'BEST COMBO'],
    [state.stats.cardsPlayed, 'CARDS PLAYED'],
  ].map(([v, k]) => `<div class="stat"><div class="v">${v}</div><div class="k">${k}</div></div>`).join('');
  const fan = [makeCard('ember', 10), makeCard('star', 9), makeCard('tide', 8), makeCard('thorn', 9), makeCard('ember', 7)];
  $('end-cards').replaceChildren(...fan.map((c, i) => cardElement(c, { angle: -18 + i * 9 })));
  end.classList.remove('hidden');
  if (won) sfx.win(); else sfx.lose();
}

function startDuel() {
  state = newDuel(Math.random);
  state.phase = 'hero';
  energy = { left: energyForRound(1) };
  busy = false;
  $('title-screen').classList.add('hidden');
  $('end-screen').classList.add('hidden');
  hideBanner();
  paint();
}

/* ---------- deterministic screenshot staging ---------- */
function stageShot(n) {
  const s = newDuel(seededRng(11));
  state = s;
  if (n === 2) { // title screen over a fresh table
    paint();
    return;
  }
  $('title-screen').classList.add('hidden');
  if (n === 1) { // mid-duel: combo just landed, both hands and HUD readable
    s.round = 4; s.phase = 'hero';
    s.hero.hp = 21; s.hero.shield = 5; s.hero.guard = 'ember';
    s.foe.hp = 14; s.foe.shield = 0; s.foe.guard = 'thorn';
    s.hero.hand = [makeCard('tide', 7), makeCard('star', 5, 'draw'), makeCard('ember', 8),
      makeCard('thorn', 6, 'shield'), makeCard('ember', 4)];
    s.foe.hand = [makeCard('star', 6), makeCard('ember', 5), makeCard('tide', 8), makeCard('thorn', 4)];
    s.hero.deck = s.hero.deck.slice(0, 17); s.foe.deck = s.foe.deck.slice(0, 18);
    s.playedThisTurn = [makeCard('ember', 6, 'pierce'), makeCard('ember', 9)];
    s.lastHeroCard = s.playedThisTurn[1];
    s.lastFoeCard = makeCard('thorn', 7);
    s.log = 'You play Sun Serpent (EMBER 9) · suit advantage +3 · combo +2 · 14 damage.';
    energy = { left: 2 };
    paint();
    showBanner('EMBER COMBO ×2  +2');
    floater('−14', 410, -72, '#ffd98f', true);
    return;
  }
  // 3 = victory, 4 = defeat
  s.round = n === 3 ? 6 : 7;
  s.phase = 'over';
  s.winner = n === 3 ? 'hero' : 'foe';
  s.hero.hp = n === 3 ? 12 : 0;
  s.foe.hp = n === 3 ? 0 : 9;
  s.stats = { damageDealt: n === 3 ? 34 : 27, damageTaken: 18, bestCombo: 3, cardsPlayed: 14 };
  energy = { left: 1 };
  paint();
  showEnd();
}

/* ---------- boot ---------- */
$('foe-portrait').innerHTML = portraitSvg('foe');
$('hero-portrait').innerHTML = portraitSvg('hero');
const titleFan = [makeCard('thorn', 8), makeCard('tide', 9), makeCard('ember', 10), makeCard('star', 9), makeCard('ember', 6, 'pierce')];
$('title-cards').replaceChildren(...titleFan.map((c, i) => cardElement(c, { angle: -20 + i * 10 })));
$('start-btn').addEventListener('click', startDuel);
$('again-btn').addEventListener('click', startDuel);
$('end-turn').addEventListener('click', heroEndsTurn);
$('mute').addEventListener('click', () => { setMuted(!isMuted()); $('mute').textContent = isMuted() ? '✕' : '♪'; });
addEventListener('keydown', (e) => {
  if (e.key >= '1' && e.key <= '7') heroPlays(Number(e.key) - 1);
  else if (e.key === 'Enter') {
    if (!$('title-screen').classList.contains('hidden') || !$('end-screen').classList.contains('hidden')) startDuel();
    else heroEndsTurn();
  } else if (e.key.toLowerCase() === 'm') $('mute').click();
});
fitStage();
if (shot) stageShot(Number(shot));
else paint();
// exposed for automated play-testing
window.__duel = { get state() { return state; }, heroPlays, heroEndsTurn, startDuel };
