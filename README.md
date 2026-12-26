# Solstice Archipelago — Wind-Skiff & Beacon Odyssey

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/TranDuy-eth/solstice-archipelago/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/TranDuy-eth/solstice-archipelago/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

An original 3D open-world exploration game set across a golden-hour volcanic archipelago, built for [make.fun](https://make.fun/bounty/best-open-world-game-20261224-0000). Cross sunlit limestone causeways, terraced hills, and turquoise straits on foot or aboard your amphibious **Solar Wind-Skiff** to restore 4 dormant Sun Beacons and uncover all 5 horizon landmarks.

## Features
- **Continuous Sculpted Archipelago (`terrain.js`)**: Five distinct islands linked by winding stone causeways, custom shallow-water GLSL turquoise sea with foam rings, golden-hour atmospheric sky dome, procedural Canvas2D textures, cypress groves, and coastal cliffs.
- **5 Iconic Horizon Landmarks (`landmarks.js`)**:
  1. **Great Solar Lighthouse** — striped limestone tower with rotating crystal lantern & skyward beacon beam
  2. **Sunken Aqueduct Arch** — multi-tier vaulted stone arches spanning the central turquoise strait
  3. **Obsidian Caldera Spire** — dramatic basalt volcano with glowing geothermal caldera ring
  4. **Windmill Terraces** — whitewashed hill windmills with turning canvas sails
  5. **Astral Sundial Citadel** — circular marble sanctuary with brass zodiac rings & zenith obelisk
- **Playable On Foot & By Vehicle (`character.js`, `vehicle.js`)**: Articulated explorer with fluttering cobalt cloak and astrolabe pack, plus an amphibious Solar Wind-Skiff with billowing coral lateen sail, hover ring, banking, dust/spray wakes, and wind boost.
- **Quests & Route Guidance (`quests.js`)**: Restore 4 Sun Beacons along selectable routes with diegetic glowing chevron ribbons, compass bearings, and celebratory beacon activations.
- **Matching Cartographic Maps (`map.js`)**: Live circular minimap and full interactive World Map (`M`) baked from the exact terrain heightfield, supporting clickable waypoint pinning.
- **Procedural Audio (`audio.js`)**: Web Audio ocean surf bed, wind-skiff glide hum, footsteps, jump/boost surges, and harmonic beacon restoration chords.

## Controls
- **WASD / Arrow Keys**: Move / Steer Wind-Skiff
- **Mouse** (click canvas or drag): Orbit Camera
- **Shift**: Sprint (on foot)
- **Space**: Jump (on foot) / Wind Boost (skiff)
- **E**: Mount / Dismount Solar Wind-Skiff (or Restore nearby Sun Beacon)
- **M**: Toggle Cartographic World Map (click to pin custom waypoint)
- **Tab**: Cycle Active Beacon Route

## Local Run
Serve `game/` from any static HTTP server and open `index.html`, or package the dossier with Node 22:
```bash
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
