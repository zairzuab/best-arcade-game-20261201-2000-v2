# EMBER MOTH — Guardian of the Last Lantern

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/zairzuab/best-arcade-game-20261201-2000-v2/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/zairzuab/best-arcade-game-20261201-2000-v2/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

A tiny arcade defender built for the make.fun bounty [Make the best arcade game](https://make.fun/bounty/best-arcade-game-20261201-2000). One moth, one lantern, and a night full of gloom that wants the light out. The game runs entirely offline in a desktop browser from its own static files: no library, no network request, every picture drawn on canvas and every sound synthesized with WebAudio.

## How it plays

The lantern burns at the centre of a 1280×720 arena with three flames. Gloom motes drift in from the edges and home in on it; anything that reaches the lantern — or brushes the moth — swallows a flame. Lose the third flame and the light goes out.

- **Fly** with WASD or the arrow keys, or steer toward the mouse when no key is held.
- **Aim** with the mouse, **shoot** light bolts with a click or Space.
- **R** restarts instantly, **P** pauses, **M** mutes.

Kills score points — motes 50, darters 80, splitters 120, brutes 300 — and kills chained within two seconds build a combo multiplier up to ×5. A kill close to the lantern pays a +25 Close Call bonus, and clearing a wave pays +150. Darters arrive from wave 2, splitters (which burst into two motes) from wave 3, brutes from wave 5, and every wave can throw in a SURGE pair. Fallen gloom sometimes drops a power-up that lasts eight seconds: Rapid Glow (faster fire), Triple Bloom (three-way shots), or Ember Shield (one free hit). Your best score is kept in localStorage.

## Running it

Open `game/index.html` in a desktop browser, or serve the folder for the full experience:

```sh
node serve.ts
# then open http://localhost:8080/
```

## Handing it in

`main.ts` is the hand-in program (Node 22, standard library only). It copies `game/` and `screenshots/` into the output directory and writes `dossier.json` with the vendored library:

```sh
node main.ts
# or: MAKEFUN_OUTPUT_DIR=out node main.ts
```

It writes only under the output directory, never back into the repository.

## Layout

- `game/index.html` — the page: a 1280×720 canvas, a status line, and the module entry point.
- `game/src/config.js` — every tunable number: speeds, radii, scores, wave rosters.
- `game/src/world.js` — the pure simulation: movement, waves, collisions, combos, gifts.
- `game/src/render.js` — canvas drawing, the HUD, and the title / pause / game-over screens.
- `game/src/input.js` — keyboard and mouse state.
- `game/src/audio.js` — WebAudio sound effects, synthesized, no audio files.
- `game/src/shots.js` — the four screenshot scenes (`?shot=title|play|combo|end`), each a real game state played forward from a fixed seed.
- `game/src/main.js` — the frame loop and screen wiring.
- `screenshots/` — the four renders, in the order listed in `shots.json`.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `serve.ts` — a small static server for local play and screenshots.
- `main.ts` — the hand-in program.

## License

MIT — see `LICENSE`.
