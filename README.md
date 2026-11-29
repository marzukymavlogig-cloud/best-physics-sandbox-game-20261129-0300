# Bridgewright — Cargo Run

[![make.fun](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/marzukymavlogig-cloud/best-physics-sandbox-game-20261129-0300/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/marzukymavlogig-cloud/best-physics-sandbox-game-20261129-0300/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)

A physics sandbox game for the [make.fun best physics sandbox game bounty](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300).
Build bridges, towers and vehicles from beams, boxes, balls, wheels, ropes and anchors with a real verlet
physics engine — then press TEST and watch gravity, wind, a quake and a wrecking ball decide whether your
construction stands or collapses. Three challenges: bridge the gorge to deliver the cargo ball, build a
tower above the blue line and survive the wrecking ball, and launch a home-made vehicle to the finish flag.
A live stability meter, a $400 parts budget, bombs, pinning, gravity and wind controls, and a score screen.

## Play

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network: plain static files under `game/`, all art drawn in canvas code, all sound synthesized with WebAudio.

## Controls

| Key | Action |
| --- | --- |
| 1–8 | Tools: Drag, Beam, Box, Ball, Wheel, Rope, Anchor, Bomb, Delete |
| Mouse drag | Draw beams / ropes; drag parts around |
| Space | TEST (run physics) / pause |
| G | Cycle gravity: Earth / Moon / Zero-G / Heavy |
| W | Cycle wind: Calm / Breeze / Gale |
| B | Drop a wrecking ball |
| D | Demo build for the current level |
| R | Reset level · L next level · M mute · Esc title |

## Structure

- `game/index.html` — page, DOM toolbar + canvas
- `game/src/main.js` — bootstrap, loop, build/test flow, input, scoring
- `game/src/engine.js` — verlet particle + constraint physics (snapping, collisions)
- `game/src/parts.js` — spawning beams, boxes, balls, wheels, ropes, anchors, bombs
- `game/src/config.js` — constants, tools, gravity/wind modes, level definitions
- `game/src/levels.js` — level setup, preset builds, win/lose judgement
- `game/src/render.js` — all canvas drawing + HUD + title/pause/result screens
- `game/src/audio.js` — WebAudio synth sounds
- `game/src/shots.js` — deterministic screenshot scenes (`?shot=1..4`)
- `main.ts` — copies game/ + screenshots/ to /output, writes dossier.json
- `serve.ts` — tiny static server for play-testing
