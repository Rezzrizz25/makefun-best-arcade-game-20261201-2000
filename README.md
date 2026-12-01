# Ember Rush

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Rezzrizz25/makefun-best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Rezzrizz25/makefun-best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

**Ember Rush** is an original arcade game built for the [make.fun "Make the best arcade game" bounty](https://make.fun/bounty/best-arcade-game-20261201-2000). Fly Pip the ember moth across a night sky, catch the falling golden motes, dodge the red cinder shards, and chase the rare phoenix feather — worth 250 points — while the waves get faster and meaner every 30 seconds.

Play it on make.fun, or join with my referral link: https://make.fun/r/v4m1pbv2

## How to play

- **Move:** `←` `→` or `A` / `D` to fly, or steer with the mouse.
- **Dash:** `Space` or click — a burst of speed that shatters any cinder it touches (+25). 1.1 s cooldown, shown under the moth.
- **Catch:** golden motes (+10, combo multiplies up to x5). Miss one and the combo breaks.
- **Dodge:** red cinder shards cost a life. A frost drop grants a shield that eats one hit.
- **Bonus:** a golden phoenix feather is worth 250 × your combo — it always falls near the edge, where the cinders are thickest.
- **Pause:** `P` · **Mute:** `M` · **Restart:** `R` or click on the game-over screen.

One screen, always: the score sits at the top, lives (hearts) count in the top-left corner, the wave number rides top-right, and game over shows your final score, the wave you reached, and your best.

## Run it

No build step, no network — plain static files. Serve `game/` with any static server and open `game/index.html` in desktop Chrome:

```sh
node serve.ts
# then open http://localhost:8080
```

Or open `game/index.html` straight from the folder — everything it loads is a file under `game/`, and every sound is synthesised live with WebAudio.

## Layout

- `main.ts` — the hand-in program (Node 22): copies `game/` + `screenshots/` to `/output` and writes `dossier.json`.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `game/index.html` — the page; `game/src/` holds the game, one file per job:
  - `config.js` — every tuning number
  - `world.js` — rules: spawning, falling, catching, waves, combos, dash
  - `render.js` — all drawing: sky, sprites, HUD, title / pause / game-over screens
  - `input.js` — keyboard + mouse
  - `audio.js` — synthesised sound effects and music (no audio files)
  - `shots.js` — deterministic screenshot scenes (`?shot=start|play|risk|end&seed=N`)
  - `main.js` — canvas, frame loop, screen state machine
- `screenshots/` — 4 real renders of the game's own code: title, mid-wave play, the feather risk moment, and game over.
- `shots.json` — the shot list behind the screenshots.

## Originality

Ember Rush is its own game: its own idea (a moth harvesting falling fire), art (all sprites drawn in code), sounds (all synthesised), and names. It copies no commercial game.
