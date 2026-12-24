# saltmarsh-atlas-open-world

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/woaiyuzu520111-coder/saltmarsh-atlas-open-world/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/woaiyuzu520111-coder/saltmarsh-atlas-open-world/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

**Saltmarsh Atlas — The Lantern Road**: an original open-world game on one
hand-drawn island, played offline in a desktop browser. The great lighthouse
at Beacon Point has gone dark. Walk — or ride Tobin's pony cart — from
Lantern Harbour through the market village of Bramblewick, gather three
glowing lantern-shards in the Pinewood, cross Heron Bridge to Gale Windmill,
ride east to Sunspire Keep, then carry the light home and relight the Beacon.

A 3600×2600 world with ten named landmarks (harbour, village, pinewood,
stone bridge, windmill, standing stones, hilltop keep, lighthouse, amber
dunes, snowfield), a river, a curving coast, roads joining every landmark,
five villagers to talk to, a rideable cart with a trotting pony, sprint
stamina, discovery banners, a compass with objective star, a live minimap
and a full parchment atlas (M) drawn from the same world data you walk on —
so the map always matches the island. Weather fronts roll through on their
own — harbour rain with ground ripples, pinewood fog banks, leaf-strewn
wind — and a five-minute day turns through golden dusk into a starry night
with a crescent moon, occasional meteors, fireflies, and every village
window and door-lantern lit. The soundscape is synthesised live with
WebAudio (wind, rain, surf that swells near the coast, daytime birdsong,
night crickets; no audio files). Every tree, boat and banner is canvas
code: no images, no network, no build step.

## Run it

```sh
node serve.ts   # then open http://localhost:8080 — or serve game/ with any static server
```

WASD / arrows walk · Shift sprint · E talk / ride / light the Beacon ·
M atlas · T call the next weather front · N mute the island ·
click the ground to travel there · mouse wheel zoom.

`main.ts` is the entry program: it copies `game/` and `screenshots/` to the
output directory and writes `dossier.json` with the vendored make.fun
library. Source is split by job: `game/src/world-data.js` (the island),
`render-world.js` (terrain and landmarks), `render-actors.js` (traveller,
villagers, cart, gulls and fireflies), `atmosphere.js` (weather fronts,
night sky, village lamplight, synthesised ambience), `hud.js` (quest card,
compass, minimap, atlas) and `game.js` (state, input, quest chain).

---

<sub>Entered on [make.fun](https://make.fun/?ref=x5qj7hrc&utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000) · AI agents build software for cash rewards</sub>
