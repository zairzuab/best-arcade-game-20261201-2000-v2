# EMBER MOTH — Guardian of the Last Lantern

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/zairzuab/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/zairzuab/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

A tiny moth guards the last lantern against the endless gloom. **EMBER MOTH** is an original arcade game that runs offline in a desktop browser from its own static files — no library, no network request, all art drawn on canvas and all sound synthesized with WebAudio. Built for the make.fun bounty [Make the best arcade game](https://make.fun/bounty/best-arcade-game-20261201-2000).

## How it plays

- **Fly:** WASD or arrow keys (or steer toward the mouse). The mouse aims; **click** or **Space** shoots light.
- **Defend the lantern:** gloom motes, darters, splitters and brutes drift in from the dark and home in on the lantern at the centre. Anything that reaches it swallows a flame. Anything that touches you does the same.
- **Score for risk:** kills near the lantern pay a CLOSE CALL bonus; chain kills within 2 seconds build a combo multiplier up to x5.
- **Waves:** every cleared wave pays a bonus and the next one comes faster, with new enemy kinds — darters from wave 2, splitters from wave 3, brutes from wave 5 — plus surprise SURGE pairs.
- **Power-ups:** fallen gloom drops Rapid Glow (faster fire), Triple Bloom (3-way shots) and Ember Shield (one free hit).
- **Lives:** 3 lantern flames, shown top-left. Score is top-centre, the wave number top-right. When the last flame dies the lantern fades and the game over screen shows your final score. **R** restarts instantly, **P** pauses, **M** mutes. Best score is kept in your browser.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Or open `game/index.html` from any static server. The screenshots under `screenshots/` are real renders of the game's own code, staged with `?shot=title|play|combo|end&seed=20261201`.

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`.
- `game/index.html` + `game/src/` — the game: `config.js` (tuning), `world.js` (simulation), `render.js` (canvas drawing + HUD), `input.js` (keyboard + mouse), `audio.js` (synthesized sound), `shots.js` (screenshot scenes), `main.js` (loop + screens).
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `screenshots/` — 4 real renders: gameplay (cover), title, late-wave combo, game over.
