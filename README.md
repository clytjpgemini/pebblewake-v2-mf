# PEBBLEWAKE: Grand Highland Curling

[![make.fun competition](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![Rank](https://make.fun/badge/best-curling-game-20261228-2125/clytjpgemini/pebblewake-v2-mf/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![Reward](https://make.fun/badge/best-curling-game-20261228-2125/clytjpgemini/pebblewake-v2-mf/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)

An original offline desktop browser curling game built for the make.fun bounty [`best-curling-game-20261228-2125`](https://make.fun/bounty/best-curling-game-20261228-2125).

## Signature Features
- **Persistent Ice Memory (Melted Pebble Wakes)**: Every sweep paints into a real 2D Ice-Condition Grid (`game/src/ice.js`) that persists throughout the end, cooling softly from glistening wet sapphire into re-frosted glassy sheen while lowering drag and straightening curl for following stones.
- **Three Heritage Rinks (`game/src/pavilion.js`)**:
  - **Loch Cairn Hall** — indoor oiled highland oak gallery, cozy bench spectators, cocoa mugs, racked vintage hickory brooms, warm amber sconces.
  - **Skye Frost Tarn** — outdoor twilight bonspiel framed by snowdrifts, frost-tipped pines, trapped glacial crystal bubbles, and flickering brass frost torches.
  - **Glenfarg Championship** — polished slate-and-mahogany arena sheet with crisp overhead spotlights and ultra-fast ice.
- **120 Hz Authentic Curling Physics (`game/src/physics.js` & `game/src/rules.js`)**: Speed-dependent pebble drag, late-breaking asymmetric curl, elastic granite collisions (`e = 0.88`) with spin transfer, calibrated inverse weight solver, 5-rock Free Guard Zone enforcement, hog/back-line bounds, exact Golden Brass Biter Caliper measurements, and official Hammer handoff.
- **Expressive Overhead Curlers**: Dual sculpted sweepers scrubbing ahead of the active stone with sparkling frost spray, plus the Skip standing behind the House holding the target broom with live calls (`HURRY HARD!`, `WHOA!`, `CLEAN!`).
- **Modes & Tactical Clinic (`game/src/scenarios.js`)**: 6-End Championship, 4-End Quick Bonspiel, 2-Player Hotseat, and 6 handcrafted *Skip's Clinic* end scenarios.
- **Zero-dependency Offline Web Audio (`game/src/audio.js`)**: Procedural granite pebble roar, rhythmic bristled broom scrub, resonant granite clacks, and brass end bells.

## Run Locally
```bash
node serve.ts
# Open http://localhost:8080
```

## Build Dossier
```bash
MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Controls
- **Aim Skip's Broom**: Mouse hover/click on the sheet, or `↑` / `↓`
- **Shot Weight**: Scroll wheel, gauge track drag, or `W` / `S`
- **Handle Turn**: `Q` (Out-Turn `↺`) / `E` (In-Turn `↻`)
- **Throw / Next End**: `Space`, `Enter`, or `THROW`
- **Sweep**: Hold `Space`, click/drag on sheet, or tap `A` / `D` rapidly while sliding
- **Quick Reset**: `R`

MIT License.
