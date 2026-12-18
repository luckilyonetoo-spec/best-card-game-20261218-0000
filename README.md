# Emberfall Duel

[![make.fun](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/c/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/luckilyonetoo-spec/best-card-game-20261218-0000/rank.svg)](https://make.fun/c/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/luckilyonetoo-spec/best-card-game-20261218-0000/reward.svg)](https://make.fun/c/best-card-game-20261218-0000)

A complete, original card duel against **the Cinder Warden**, built for the
[make.fun best card game bounty](https://make.fun/c/best-card-game-20261218-0000).
Static files, no network, plays offline in desktop Chrome: open `game/index.html`.

## The game

Four invented suits — **Ember, Thorn, Tide, Star** — chase each other around a
wheel: Ember burns Thorn, Thorn drinks Tide, Tide douses Star, Star outshines
Ember. Every card you play also sets your *guard suit* (the suit of your last
card), and a card whose suit beats the defender's guard hits for +3 power.
Spend energy to play creature cards (power = damage, orb = cost), chain
same-suit cards in one turn for combo bonus damage, and use Shield / Surge /
Mend / Pierce abilities to survive the Warden's answer. First to drop the
other to 0 HP wins.

- Mouse + keyboard: click a card or press 1–7, Enter ends the turn, M mutes.
- Energy grows every two rounds; hands refill, decks reshuffle from discard.
- The Warden plans with suit, combo and ability awareness — and shows a
  little mercy in round 1.
- All art is inline SVG drawn by the game's own code; all sound is WebAudio
  synthesis. No libraries, no assets, no network requests.

## Layout

- `game/` — the playable game (`index.html`, `style.css`, `src/` modules:
  `cards.js` suits/deck/art, `state.js` rules + AI, `render.js` table,
  `audio.js` synth SFX, `main.js` flow + `?shot=1..4` staging)
- `screenshots/` — four real renders: mid-duel cover, title, victory, defeat
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to `/output`
  and writes `dossier.json` via `vendor/makefun-game.ts` (kit copy, unchanged)

## License

MIT — see [LICENSE](LICENSE).
