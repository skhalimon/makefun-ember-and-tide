# Ember & Tide — a duel of three suits

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/skhalimon/makefun-ember-and-tide/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/skhalimon/makefun-ember-and-tide/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

An original offline card duel on a lantern-lit harbour table. Three suits
counter in a cycle — ▲ Ember burns ❧ Grove, ❧ Grove drinks ≋ Tide,
≋ Tide douses ▲ Ember — and ✦ Star pierces every shield. Each round the
captain across the table attunes a **ward** and announces an **intent**:
break the ward with its counter-suit for +2, answer the intent with a
counter-guard for +3 Shield, and chain cards of one suit for **Resonance**
(+2 on the second, +4 on the third) before spending the turn's energy on a
finisher. Three captains, fifteen cards, synthesized sound, no network,
no images — every card face is flat vector art drawn in code.

## How to play

- **Mouse:** click a card to play it; click **End Turn** and the captain acts.
- **Keyboard:** `1`–`8` play a card, arrows + `Space` select and play,
  `E`/`Enter` end the turn, `H` help, `M` mute.
- Energy refills and grows each round (3 → 6); you draw 2 after every foe
  move. Shield absorbs damage before life. First duellist to 0 life loses.

## Run it

Open `game/index.html` in desktop Chrome — it plays offline from its own
files. (ES modules need a server in some browsers; `node serve.ts` then
http://localhost:8080 works too.)

To build the entry dossier (Node 22.18 or later):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

That copies `game/` and `screenshots/` into `out/` and writes
`out/dossier.json` with the vendored make.fun library.

Screenshot poses are reproducible: `game/index.html?shot=battle` pins a
mid-duel table, `?shot=title`, `?shot=win` and `?shot=lose` the rest.

## Structure

- `game/index.html` — page shell and masthead
- `game/style.css` — the lantern-lit table, cardstock, floaters, overlays
- `game/src/cards.js` — suits, the 15-card pool, deck building, captains
- `game/src/engine.js` — duel state, ward/intent rules, Resonance, foe AI
- `game/src/render.js` — table, fanned hand, card art, title/win/lose panels
- `game/src/audio.js` — WebAudio synth: suit chimes, ward breaks, stings
- `game/src/main.js` — mouse/keyboard wiring and screenshot poses
- `main.ts` — hands the game in: copies `game/` + `screenshots/`, writes `dossier.json`
- `vendor/makefun-game.ts` — the make.fun kit library, copied unchanged
- `screenshots/` — real Chrome renders of the game

## License

MIT — see `LICENSE`.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
