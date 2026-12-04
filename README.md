[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/eagizoku-netizen/makefun-space-game-20261204/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/eagizoku-netizen/makefun-space-game-20261204/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

# Kestrel Star Atlas

A complete, original space exploration game, built for the [make.fun bounty "Make the best space exploration game"](https://make.fun/bounty/best-space-exploration-game-20261204-1200).

Pilot the survey ship **Kestrel** through the **Aurelia Reach** star system. Chart all 7 planets, mine the asteroid belt for ore, decode signal anomalies, and mind your fuel — dock at Haven Station or Relay Outpost to refuel and repair. Every discovery lands in the ship's log.

## How to play

- **WASD / arrow keys** — thrust
- **Click** — set a nav beacon on the map
- **Hold SPACE or the mouse button** — autopilot flies to the beacon
- **Fly close to a planet, rock or anomaly** — the scanner runs on its own; hold still until it lands
- **P** — pause · **M** — sound on/off · **R** — restart

Win by charting all 7 planets. Lose by running out of fuel adrift, or by breaking the hull on rocks and the star.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network requests, no libraries — plain static files under `game/`. The hand-in program is `main.ts` (Node 22, standard library only):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Files

- `game/` — the game (`index.html`, `src/config.js`, `src/world.js`, `src/render.js`, `src/input.js`, `src/audio.js`, `src/shots.js`, `src/main.js`)
- `screenshots/` — four unedited renders of the game itself
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `serve.ts` — a tiny local static server for play-testing

## License

MIT — see `LICENSE`.
