# Taman Senja

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/skwanz001/taman-senja/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/skwanz001/taman-senja/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

**Taman Senja** is a gardening game for the make.fun bounty
[*Make the best gardening game*](https://make.fun/bounty/best-gardening-game-20261201-2200):
a rooftop garden in a city that forgot rain. Your crops drink **dew**, not
rain — every morning the dew refills your watering can, and the day is won
or lost by where you spend it.

## How it plays

- **Plant** seeds in 24 plots across 4 beds. Five original crops grow on
  different schedules: Lobak Kilat (2 days), Wortel Emas (3), Bunga Embun
  (3), Tomat Senja (4), Labu Bulan (6).
- **Water** with the can (1 water per plot). Wet soil stays wet into the
  next day; Labu Bulan only grows on days its soil was soaked at dusk.
- **Harvest** ripe crops for coins. Each season crowns one favourite crop
  that pays double — shown on the season calendar at the top of the screen.
- **Pests & compost**: snails arrive overnight and nibble a growth stage;
  click them away. A plant left dry for two days wilts; the shovel turns it
  into compost, and compost jumps a plant one growth stage.
- **The year** is 20 days (4 seasons × 5 days). Reach **150 coins** by the
  end of day 20 for Panen Raya — the great harvest.

## Controls

| Input | Action |
| --- | --- |
| Mouse click | Plant / water / harvest on a plot; pick seeds, tools, buttons |
| Arrow keys / WASD | Move the plot cursor |
| Enter / Space | Act on the cursor's plot |
| 1–4 | Select tool (seed, watering can, harvest, shovel) |
| 5–9 | Select a seed crop |
| N | End the day |
| R | Refill the can at the well (free, once a day) |
| M | Mute · H: help |

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

`game/` is plain static files — no build step, no network requests, no
libraries. All art is drawn in code on canvas; all sound is synthesised
with WebAudio. Screenshots in `screenshots/` are renders of the game's own
code (`?shot=cover|plant|water|harvest`, see `shots.json`).

## Hand-in

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to `/output` and writes `dossier.json` with the vendored
`vendor/makefun-game.ts` library:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT — see [LICENSE](LICENSE).
