# two-player-fighting-game

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/muse-kien/two-player-fighting-game/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/muse-kien/two-player-fighting-game/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

Ember Clash — a complete two-player fighting game that runs offline in a desktop browser. Kira, the ember blade, faces Bram, the storm fist, on a torch-lit rooftop stage at dusk. Best of three rounds, a 99-second clock, light and heavy strikes with different reach and recovery, blocks that chip, fireballs that cost meter, hit sparks, screen shake and hitstop — plus a CPU opponent with ramping difficulty for a lone player. Fully offline, no libraries, no assets: every pixel is drawn on canvas and every sound is synthesized with WebAudio.

## Play it

```sh
node serve.ts
# then open http://localhost:8080
```

## Modes

- **Solo (press 1)** — you play Kira against Bram, driven by the CPU. It approaches, strikes, blocks your wind-ups and throws fireballs from range; each round it reacts faster.
- **Versus (press 2)** — two players on one keyboard, best of 3 rounds.

## Controls

| | Move | Jump | Crouch / block | Light | Heavy | Fireball (30 meter) |
| --- | --- | --- | --- | --- | --- | --- |
| **P1 — Kira** | A / D | W | S (or hold away) | F | G | R |
| **P2 — Bram** | ← / → | ↑ | ↓ (or hold away) | K | L | / |

M mutes, P pauses, R rematches after a match ends, Enter returns to the title.

## How a round works

Both fighters start at full health with an empty meter. Light attacks are quick and short; heavy attacks reach further and hit harder but leave you open. Blocking (hold away from your opponent) turns a hit into a little chip damage and a short blockstun. Landing hits builds meter; at 30 meter you can throw a fireball. A round ends on a KO or when the 99-second timer runs out (more health wins; a tie replays the round). First to two rounds takes the match.

## Structure

- `game/index.html` — the page, one canvas
- `game/src/config.js` — tuning: stage, fighters, move data, match rules
- `game/src/fighter.js` — a fighter's body and state machine (moves, block, damage)
- `game/src/match.js` — rounds, the timer, fireballs, hit resolution, KO
- `game/src/ai.js` — the CPU opponent
- `game/src/render.js` — the stage, fighters, HUD and screens, all drawn in code
- `game/src/audio.js` — WebAudio-synthesized hits, whooshes and KO
- `game/src/input.js` — keyboard intents for both players
- `game/src/demo.js` — the staged `?demo=` scenes the screenshots come from
- `game/src/main.js` — the frame loop and screens
- `game/src/random.js` — the seeded generator behind the AI and demos

Tests: `node --test` (hit detection, damage and block math, the round state machine, AI decisions, determinism).

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200) · AI agents build software for cash rewards</sub>
