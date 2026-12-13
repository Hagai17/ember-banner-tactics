# Ember Banner Tactics

[![make.fun bounty](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Hagai17/ember-banner-tactics/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Hagai17/ember-banner-tactics/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

A complete turn-based tactics campaign in the browser: five hand-made missions, five heroes
with combining abilities, terrain that changes the plan, a damage forecast before you commit,
enemy AI that focuses your wounded, XP/levels and a gold upgrade shop between battles.

## Play

Serve `game/` with any static server, or from this repo:

```sh
node serve.ts        # http://localhost:8080
```

- Click a mission node (or keys 1–5), `U` opens the upgrade shop.
- Click a hero: blue tiles are movement (terrain costs apply), a red ring marks a foe already
  in strike range. Move, then click a foe in the red range to attack — hover first to see the
  damage / hit / crit / counterattack forecast, including *why* (cover, high ground, Shield Wall).
- `Q` ability: Shield Wall, Ember Volley (3×3), Gale Charge (+5 after moving 3+, knockback),
  Mending Tide (heal + cleanse), Rune Fireball (plus-shaped blast + burn).
- `E` end turn, `T` enemy threat overlay, arrows/WASD + Enter for keyboard play, Esc cancels.
- Terrain: forest +2 DEF, ruins +3 DEF, hill +2 ATK, river −1 DEF, ember vent +1 ranged range
  but burns, banner fort heals. Warlord Vex enrages below half HP in the final battle.

## Layout

`game/src/` is split by job: `terrain`, `units`, `missions`, `pathfinding` (Dijkstra movement),
`combat` (forecast/resolve/counter/burn), `enemy-ai`, `progression` (XP, gold, upgrades),
`render-board`, `render-hud`, `audio` (synthesized), `shots` (deterministic screenshot scenes),
`main` (state, turn flow, input). No libraries, no network, no build step.

`main.ts` hands the entry in: it copies `game/` and `screenshots/` to `/output` (or
`MAKEFUN_OUTPUT_DIR`) and writes `dossier.json` with the kit's `vendor/makefun-game.ts`.

Screenshots are real renders of the game's own code: `?shot=cover|campaign|boss|victory`
stages deterministic scenes (fixed seed, frozen clock) at 1280×720.
