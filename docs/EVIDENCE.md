# EVIDENCE — Karang Api (best-survival-game-20261130-2200)

Entry: KARANG API — survive 3 nights. Repo: https://github.com/chnasa/karang-api-survival-20261201
Builder session: 1 Des 2026 ~05:50–09:15 WIB. All code written new in this
session (test-first); the only copied files are LICENSE (MIT text) and
vendor/makefun-game.ts (kit copy, SHA dc671875… verified).

## Unit tests — `node --test tests/*.test.mjs`
- 88 tests, 88 pass, 0 fail (rng, world, daynight, survival, inventory,
  crafting, gather, enemies, basecamp, jobs, save, feel, camera, input,
  hud, deathcam, game).
- Bugs found and fixed by tests, not by inspection: spawn stranded on a
  rim islet (now largest-landmass spawn); campfire granted free fuel
  (now dies unfuelled); first save had no backup (now mirrors); a stale
  Enter edge from the title screen fired a build on first menu open
  (Input.clearEdges on start/retry); front-tile placement could be water
  (buildInFront spirals to nearby tiles).

## Playtest bot — `node scripts/playtest.mjs --seconds 75` (Playwright chromium)
- distanceTravelled: 164.30 tiles (> 0)
- stepOfFirstScore: 0.93 s (< 60 s)
- softlockWindows: 0
- consoleErrors: 0, pageErrors: 0
- score: 635, jobsDone: 1 (first-fire contract completed by building a campfire)
- deathAndRetry: true (forced fatal state via test hook, R returned to playing)
- framesAdvanced: 4527
- Verdict: PLAYTEST PASS
- The bot navigates with the game's own A* (via __GAME_TEST_HOOKS__.findPath);
  straight-line steering was measured pinning it to the shore (0.9 tiles in
  75 s) and was replaced by waypoint + 2.5-tile look-ahead steering.

## Screenshots — `node scripts/shots.mjs` (Playwright chromium, 1280x720)
- 1-night.png (cover): 130,906 bytes — night, camp under attack by 3 dwellers,
  campfire + torches lit, HP 55 / hunger 30, full inventory, 5/12 contracts.
- 2-start.png: 45,615 bytes — day 1 noon on the beach, full meters, nodes near.
- 3-play.png: 106,792 bytes — dusk, chopping, campfire + fence, 1 dweller closing in.
- 4-dawn.png: 128,931 bytes — dawn day 3, full camp, 12/12 contracts.
- All ≤ 256 KiB, 1280x720, 0 console / 0 page errors. Visually checked:
  character, fire, built things, enemies, HUD all readable at a glance.

## Grader hand-in — `MAKEFUN_OUTPUT_DIR=out node main.ts` (2 runs)
- dossier.json SHA256 (both runs): da1ef7a35d1d5b544de6269dd0f5a17538662ee6452875ba5458cccd16b631f6
- Output byte-identical across both runs (diff -r clean).
- game/: 22 files, 94,500 bytes (caps 993 / 48 MiB). index.html 1,174 bytes (cap 1 MiB).
- dossier.json 648,727 bytes (cap 1.5 MiB). Screenshots 4 files, all ≤ 256 KiB.

## Kit check — `node cli/makefun.mjs check --repo . --worktree`
- pass: competition_open, snapshot (105 files), license_osi (MIT), entrypoint (node22).
- FAIL: transcripts_present — no transcripts uploaded. Expected at builder
  stage: the transcript bundle is made by the parent/top-level agent from the
  recorded sessions; it is not a builder step. All other transcript checks
  skip for the same reason. Authorship note from the check: 0 of 7,284 counted
  lines authored (no sessions uploaded yet) — the bundle must carry this
  session for the ≥30% bar.
- at submission (checked by the site): repo_public, repo_owner, repo_created_after_open,
  commit_in_repo, duplicate_snapshot — all depend on the push + submit steps.

## Winner checklist (8/8)
1. 12 contracts + free explore mode — yes (12 jobs + Jelajah Pulau mode).
2. Failure feedback + replay — yes (cause + 1 tip + death-cam 5 s + R retry).
3. 20 buildables — yes (STRUCTURES, 20 items).
4. Progression/persistence — yes (basecamp upgrade graph, medals, versioned save).
5. Big concrete numbers in the title — yes (12 contracts, 20 buildables, 3 biomes).
6. One named cohesive theme — yes (Karang Api, volcanic island).
7. Screenshots = judge criterion 1 — yes (cover shows character, night,
   health+hunger, inventory, gathered, built, threat at once).
8. Clean outline structure — yes (game/src/*.js, one job per file, no vendor engine).

## What was cut
- Nothing cut before 09:00: full juice tier (trauma shake, hit-stop, particles,
  zoom punch, WebAudio synth) and the big dweller + weather (rain) are all in.
- The bot's axe craft is exercised only when it gathers 3 wood + 2 stone early;
  in the final run it built the campfire instead (jobsDone 1). Crafting itself
  is covered by unit tests + the craft menu in the game.
