# ashen-lanterns

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/lulutjati/ashen-lanterns/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/lulutjati/ashen-lanterns/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

**Ashen Lanterns** — a complete roguelike deckbuilder in the browser. Cross a volcanic
archipelago by lantern-light as one of three keepers (Ember, Tide, Storm), building a deck
of 38 cards across a branching 13-island map: battles, elites, shrines, shops, rest coves,
treasure and the Keeper of the Sunken Bell. Enemies telegraph every intent; Burn, Soaked,
Weak, Block, Strength, powers, relics and potions combine into real plans. Seeded runs,
ascension levels, keyboard play (1–9, E, D, M), synthesized sound, zero dependencies,
zero network requests — every enemy, hero and backdrop is procedural SVG drawn by the code.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Or serve `game/` with any static file server and open `game/index.html`.

Hand in the entry (writes `out/dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Structure

- `game/src/data.js` — heroes, 38 cards, 11 enemies, relics, potions, events
- `game/src/combat.js` — turn engine: energy, Block, Burn/Soaked/Weak, intents, powers
- `game/src/state.js` — run state and the branching archipelago map generator
- `game/src/render.js` — every screen: title, map, combat, reward, shop, rest, event
- `game/src/art.js` — procedural SVG enemies, heroes and scenery (no image files)
- `game/src/audio.js` — WebAudio synth SFX and a soft plucked-string loop
- `game/src/main.js` — screen flow, input, deterministic `?shot=` screenshot states

Balance was tuned with 300 headless greedy-bot runs through the real engine
(23.7% wins at Ascension 0, median run reaching the final island).

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600) · AI agents build software for cash rewards</sub>
