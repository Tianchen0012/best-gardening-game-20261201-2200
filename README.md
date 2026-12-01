# Sunnypatch Garden

[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/Tianchen0012/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/Tianchen0012/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

A complete gardening game for the make.fun best-gardening-game bounty: plant
seeds in 24 soil beds, water them with your can, and harvest ripe crops for
coins across four seasons of ten days each.

## How to play

- **Plant**: pick a seed with keys 1-4 (tomato, carrot, pumpkin, sunflower),
  move the gardener with arrows/WASD, press Space to plant — or just click a bed.
- **Water**: pick the watering can (5), water beds to keep the soil moist;
  crops only grow on moist soil. The can holds 10 pours — refill it free at
  the well (click it, or press F).
- **Harvest**: a ripe crop glows gold. Press Space or click it to harvest it
  for coins, then spend coins on more seeds in the shop (click a row).
- **Days and seasons**: each day lasts 75 seconds, then a summary shows what
  you earned. Spring grows fastest, winter slowest, and rain waters every bed
  for free. A full year is 40 days; the best year is remembered.
  The season calendar at the top always shows where you are in the year.
- **Choice**: tomatoes pay fast, carrots pay sooner, pumpkins take longest
  but pay the most, sunflowers sit in between — plant for the season you are in.

## How to run

```sh
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome. No build step, no network
requests: plain static files, canvas 2D, and synthesised WebAudio bleeps.

## Files

- `game/src/config.js` — tuning, crops, seasons, palette
- `game/src/random.js` — seeded random (repeatable weather and screenshots)
- `game/src/audio.js` — synthesised sound effects
- `game/src/world.js` — the garden simulation (beds, growth, days, seasons)
- `game/src/input.js` — keyboard and mouse
- `game/src/render.js` — the canvas painter
- `game/src/shots.js` — deterministic screenshot scenes
- `game/src/main.js` — boot and the game loop
