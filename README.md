[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/chnasa/karang-api-survival-20261201/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/chnasa/karang-api-survival-20261201/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

# KARANG API — survive 3 nights

**Bounty:** https://make.fun/bounty/best-survival-game-20261130-2200 — $100, 50 paid places.
**Deadline:** Tuesday, 2 December 2026, 05:00 WIB. Round 1 cutoff: 1 December 2026, 11:00 WIB.

Stranded on the volcanic island of Karang Api. Gather wood, stone and food,
craft tools and fire, build a basecamp before night falls — because the night
belongs to the dark dwellers. One game day is 3 minutes. Win by surviving
3 nights and completing 12 contracts on the Task Board. Lose and the game
tells you WHY, replays your last 5 seconds, and lets you retry in under
5 seconds.

- **12 contracts** (4 early / 4 mid / 4 late) with bronze/silver/gold medals + unlocks
- **20 buildables** — foundation to watchtower, campfire to workshop
- **3 biomes** — beach, forest, crater — from one seeded world (mulberry32 + fBm)
- **Day-night rhythm** — fire needs fuel, rain can kill it, night vision shrinks to firelight
- **Interlocking meters** — hunger, energy, HP; raw food poisons, cooked food heals
- **Enemies** — FSM + A* dark dwellers, a big dweller with a head weakpoint (x2 damage)
- **Failure feedback + death-cam** — cause, one concrete tip, 5-second replay, instant retry
- **Free explore mode** — "Jelajah Pulau" sandbox beside the contracts

## Play

```bash
node serve.ts
# open http://localhost:8080
```

Keyboard: WASD/arrows move · E gather/pick up · Space attack · 1–4 hotbar ·
Q cycle tool · B build menu · T sleep (near campfire/bed) · M mute · R retry after death.
L continue from save (on the title screen, when a save exists).
Mouse: click a node to walk to it and gather, click UI buttons.

## Tests

```bash
node --test tests/*.test.mjs
```

## Hand in (grader)

```bash
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
# writes out/dossier.json; run twice — both runs must be byte-identical
```

No network requests, no libraries, no build step: plain Canvas 2D + WebAudio
synth, all code written for this entry in `game/src/`. `vendor/makefun-game.ts`
is the kit's copy, unchanged.
