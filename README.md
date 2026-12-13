# 🔔 Nocturne of the Drowned Bell

[![make.fun](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Hoshine-yosa/best-roguelike-deckbuilder-game-20261212-1600-20261213/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Hoshine-yosa/best-roguelike-deckbuilder-game-20261212-1600-20261213/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)

A complete, original **roguelike deckbuilder** in the browser. You are the
bell-keeper of a flooded clocktower. The water is rising, the tenants are
restless, and at the top — sunk, dreaming, and very annoyed — waits **the
Drowned Bell itself**. Climb sixteen floors, build a deck of musical
phrases, and ring it true.

No build step, no dependencies, no external assets: open `game/index.html`
in any modern browser (or serve the folder) and play. Every picture is
inline SVG drawn in code; every sound is a synthesized WebAudio bell.

## How to play

- **The climb:** each floor offers 2–4 rooms on a branching map — battles,
  elites (☠, relic rewards), rests (🕯 heal or upgrade a card), shops (◈),
  events (?), treasure (✦) — across three acts: *The Flooded Nave*,
  *The Organ Loft*, *The Belfry Stairs*. Floor 16 is the boss. The water
  only rises: no backtracking, and death ends the run.
- **Combat:** 3 Energy and 5 cards per turn. Click a card, then click a
  foe to target it (single-foe fights auto-target). Draw / discard /
  exhaust piles are counted on screen; reshuffles are automatic.
- **Intent badges** above each enemy show its next move honestly:
  ⚔ attack (with damage), 🛡 defend, ⬆ buff, ♪/✦ debuff.
- **After a battle** pick 1 of 3 new phrases (or skip to stay lean).
  Elites and chests grant **relics** — twelve passives from the Brass Key
  to the Conductor's Baton.
- **Keys:** `1`–`9` play a card · `Space`/`E` end turn · `Esc` cancel or
  close · `M` mute · `H` help. Mouse works for everything.
- **Seeds:** every run is reproducible. `?seed=anything` in the URL rebuilds
  the same tower — same map, shuffles, rewards and intents. Share a seed,
  share a run.

## The mechanics that make it sing

Your deck is music, and two resources are the game's heartbeat:

- **Echo** — stored echoes repeat your next card at 60% strength (the card
  granting Echo never echoes itself). Chain *Reverberate* into *Triplet*
  and watch nine hits land.
- **Tempo** — phrases feed a meter; at 6 Tempo the **Downbeat** fires:
  +1 Energy and draw 1, mid-turn, as often as you can earn it.
- **Resonance** is your block; **Tuned** keeps it between turns.
  **Cracked** foes take +50% damage, **Muffled** foes deal −25%,
  **Drowning** ticks every turn, **Crescendo** adds damage to every hit —
  so multi-hit and Echo builds scale in ways single big tolls don't.

Content: **42 distinct cards** (starter/common/uncommon/rare plus a curse),
nearly all upgradeable at rests; **10 enemy types** with distinct intent
brains (the Rust Crab hunkers, the Mouldy Organist buffs, the Gull
Matriarch pecks thrice), **3 elites**, and a **boss** that enrages below
40% HP into a scripted wrath cycle. Six written events, a shop with card
removal, rest-site upgrades, run stats on both endings, and a title screen
with a full how-to-play.

Screenshot modes for the curious: `?shot=cover|combat|map|reward` loads
deterministic mid-run states.

## Files

| Path | What it is |
|---|---|
| `game/index.html` | The page shell (loads `style.css` + `src/main.js`). |
| `game/style.css` | All styling: flooded bronze, candle gold, card fan, map, animations. |
| `game/src/main.js` | Run state, screen flow, events, shop/rest/reward logic, input, screenshot modes. |
| `game/src/combat.js` | The fight engine: piles, energy, Echo/Tempo, statuses, intents, enemy turns. |
| `game/src/cards.js` | 42 cards as data + 12 relics, reward rolls, prices. |
| `game/src/enemies.js` | 10 foes, 3 elites, the boss, encounter tables, intent brains. |
| `game/src/map-gen.js` | The 16-floor, three-act branching tower map. |
| `game/src/render.js` | Every screen as templates; all art is inline SVG drawn here. |
| `game/src/audio.js` | Synthesized bells (inharmonic partials), water noise, ambient drone. |
| `game/src/rng.js` | Seeded mulberry32 — one stream drives the whole run. |
| `main.ts` | Packager: copies `game/` + `screenshots/` to the output dir, writes `dossier.json`. |
| `vendor/makefun-game.ts` | make.fun's dossier library, vendored byte-identical as required. |
| `screenshots/` | 1-cover, 2-combat, 3-map, 4-reward (1280×720). |
| `shots.json` | How each screenshot was produced. |
| `.makefun/owner.json` | Entry ownership. |

## Running the packager

```sh
node main.ts            # writes to $MAKEFUN_OUTPUT_DIR or /output
```

Node standard library only; the copy is deterministic, so repeated runs
produce byte-identical output including `dossier.json`.

## License

MIT — see `LICENSE`. All names, art, text and sounds are original to this
entry; the only vendored file is make.fun's own `vendor/makefun-game.ts`.
