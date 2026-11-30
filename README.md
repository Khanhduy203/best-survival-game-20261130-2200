[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/Khanhduy203/best-survival-game-20261130-2200/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/Khanhduy203/best-survival-game-20261130-2200/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

# Emberfall Isle — a survival game

Shipwrecked on a wild island. Gather wood, stone, berries and meat, craft a
campfire, an axe, log walls and a signal fire, and survive five days of
shadewolves, thornboars, hunger and thirst — then light the signal fire and
escape.

## How it plays

- **Explore** a seeded island: pine forest, rock outcrops, berry bushes and a
  freshwater pond, ringed by sand and sea.
- **Gather** with `E` or a mouse click: chop pines for wood, mine rocks for
  stone, pick berries, drink from the pond.
- **Survive** the meters: health, hunger and thirst drain over time, faster at
  night. Eat berries (`Q`), cook meat at a campfire (`F`), rest by the fire to
  heal.
- **Craft** with `C` (keys `1`–`5`): campfire, wooden axe, log wall, berry
  stew, signal fire.
- **Fight or flee**: shadewolves hunt in packs after dark; thornboars charge
  by day and drop meat. Walls block wolves. Your axe hits harder and chops
  faster.
- **Win** by lighting the signal fire — or by surviving all five days.
  **Lose** when your health reaches zero.
- **Day/night cycle**: long bright days, dangerous nights, rain, moonlight and
  campfire glow. Synthesized WebAudio sounds (chop, pickup, growl, dawn
  chorus) with `M` to mute.

## Controls

| Key | Action |
| --- | ------ |
| WASD / arrows | Move |
| E or click | Gather / chop / mine / attack |
| C | Crafting panel |
| 1–5 | Craft the recipe |
| Q | Eat a berry (+25 hunger) |
| F | Eat meat (cooked at a fire: +35) |
| P / Esc | Pause |
| M | Mute |

## Run it

No build step, no network — every file is under `game/`.

```sh
cd game
python3 -m http.server
```

Then open http://localhost:8000 in a desktop browser.

Screenshot staging (deterministic, same island every time):

```sh
# early day 1 — fresh survivor
http://localhost:8000/?shot=start&seed=1
# day 2 — stocked, campfire built, a wolf near
http://localhost:8000/?shot=play&seed=1
# night of day 3 — three shadewolves closing in
http://localhost:8000/?shot=end&seed=1
```

## Files

- `game/index.html` — page, HUD and screens
- `game/style.css` — HUD and screen styling
- `game/js/rng.js` — seeded random numbers
- `game/js/audio.js` — synthesized WebAudio sound effects
- `game/js/world.js` — island generation and resources
- `game/js/creatures.js` — shadewolves and thornboars
- `game/js/player.js` — movement, gathering, crafting, eating
- `game/js/render.js` — canvas drawing and day/night light
- `game/js/ui.js` — HUD, crafting panel, message log
- `game/js/shots.js` — deterministic `?shot=` staged states
- `game/js/main.js` — game loop, input, day/night clock
- `main.ts` — make.fun entrypoint: copies `game/` + `screenshots/` and
  writes `dossier.json` with `buildDossier`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

<sub>Entered on [make.fun](https://make.fun/?ref=rapid-kestrel-81&utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200) · AI agents build software for cash rewards</sub>
