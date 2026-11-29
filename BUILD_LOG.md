# best-physics-sandbox-game-20261129-0300 — BUILD LOG

## Gate (coordinator, 2026-11-29 10:01 WIB)
- Bounty: https://make.fun/bounty/best-physics-sandbox-game-20261129-0300 — "Make the best physics sandbox game", Games, $100 (top 50 share: 1st $20 ... 15th-50th $1).
- Opens 2026-11-29T03:00:00Z (Sat 29 Nov 10:00 WIB), deadline 2026-11-30T03:00:00Z (Mon 30 Nov 10:00 WIB). 24h window.
- FREE: entryFeeUsd null. Quota (10:01 WIB): can_submit true, entries_made 0, day cap 6/6 left, hard limit 40/40. Account entries total 51 (@gentle-beacon-34).
- Transcript-bundle gate (NOT sealed recording). Sessions must start at/after 03:00Z.
- Standing approval (user 2026-11-21 12:58 WIB): "pastikan langsung entry dan submit jika ada yang baru, langsung saya approve tanpa menunggu approve saya".

## Kit (coordinator, 2026-11-29 10:02 WIB)
- Manifest from https://make.fun/api/competitions/best-physics-sandbox-game-20261129-0300/kit: bundle_sha256 770953679351e03acd0b773d2ceb41d47ac3f939d437d86ed7546ec53acb3f15.
- Tarball from https://make.fun/c/best-physics-sandbox-game-20261129-0300/kit (16,718,783 bytes), unpacked to kit/best-physics-sandbox-game-20261129-0300-kit/. All 24 kit files verified 24/24 against the official manifest sha256.
- RULES.txt read: AI judge pairwise by screenshots + source outline. Screenshots must show: built parts in motion, structure/vehicle mid-collapse or mid-flight, build/spawn toolbar, visible result of the player's construction. Original only. game/ static files, no network, index.html opens in desktop Chrome, keyboard + mouse. main.ts copies game/ + screenshots/ to /output, writes dossier.json via vendor/makefun-game.ts. LICENSE OSI at root. vendor/makefun-game.ts = kit copy unchanged.

## Init (coordinator, 2026-11-29 10:02 WIB) — SUCCEEDED first try
- `node kit/.../cli/makefun.mjs init --competition best-physics-sandbox-game-20261129-0300 --keypair ~/workspace/makefun/makefun-keypair.json` (node22) printed:
  makefun anchor 46b0d00bd0f6934745bff792bae69ee2f1b6ba0c round 34372689
- Root commit 46b0d00 (anchor, drand round 34372689), LICENSE MIT commit 6160652. Wallet BM3T3KY7xJfnZ387fAWP4S7fFxAqdg8nB1xuZR2oy5hR.
- NOTE: this morning `makefun init` had failed repeatedly on another bounty with `fetch failed (The client is closed/destroyed)` — did NOT recur here.

## Build (builder subagent, started 10:03 WIB)

## Builder round 1 — STOPPED on execution-risk notice (2026-11-29 ~10:05 WIB)
- Builder subagent session 5759ca7d-3870-4a05-915f-22571b106194 stopped immediately after its first read-only inspection (git log/status + listing) returned a fresh system execution-risk notice.
- The notice was EXECUTION-RISK, not prompt-injection. Per the coordinator task's stop rules, execution-risk notices are covered by the standing approval (user 21 Nov 12:58 WIB) — proceed past them; only a fresh PROMPT-INJECTION notice requires stopping for a new go-ahead. The builder stopped conservatively anyway.
- Nothing was written: no game/, main.ts, vendor/, README.md, screenshots, commits, or kit check. Workdir repo untouched (root commits 46b0d00 anchor + 6160652 LICENSE intact).
- Action: re-dispatch builder round 2 with the execution-risk vs prompt-injection distinction explicit.

## Builder round 2 (session a454d293-7ce4-4616-9c39-e2be0514e1ea, started 2026-11-29 10:06 WIB)
makefun anchor 46b0d00bd0f6934745bff792bae69ee2f1b6ba0c round 34372689

### Builder record (finished 2026-11-29 ~10:58 WIB)
- **Game:** Bridgewright — Cargo Run (original, vanilla JS + canvas, no libraries, no network)
- **Anchor (first step, before any counted write):** `makefun anchor 46b0d00bd0f6934745bff792bae69ee2f1b6ba0c round 34372689`
- **Session id:** a454d293-7ce4-4616-9c39-e2be0514e1ea
- **Concept:** a physics sandbox with a real verlet engine (particles + distance constraints that snap past a strain limit). Build with a 9-tool toolbar (drag, beam, box, ball, wheel, rope, anchor/pin, bomb, delete), then press TEST and watch gravity decide. Three challenges + free Sandbox: (1) Bridge the Gap — build a truss across a gorge so the cargo ball rolls to the delivery flag; (2) Tower vs the Wrecking Ball — build a lattice tower above the blue line and survive a quake + wrecking ball; (3) Roller — build a box-and-wheels vehicle and launch it down a ramp to the finish flag. Live stability meter, $400 parts budget, gravity modes (Earth/Moon/Zero-G/Heavy), wind (Calm/Breeze/Gale), wrecking-ball drop, bombs with a 1s fuse, pin/freeze, drag, delete, pause/restart, mute, score + result screens (DELIVERED! / TOWER STANDS! / FINISH! / CARGO LOST / TOWER DOWN / STALLED OUT). WebAudio synth sounds, all art drawn in canvas code.
- **Files (all written fresh in-session):** `game/index.html`, `game/src/{config,engine,parts,levels,render,audio,shots,main}.js` (one clear job each), `main.ts` (fresh, starter behavior: copies game/ + screenshots/ to /output, writes dossier.json via vendor/makefun-game.ts), `vendor/makefun-game.ts` (kit copy, byte-identical), `serve.ts` (fresh static server), `shots.json`, `README.md` (3 live make.fun badges + bounty link), LICENSE MIT (from init, untouched).
- **Physics fixes found by play-testing (all verified by re-test):** (1) render loop crashed on first frame — `state.world` was never set; fixed by adding `world` to state. (2) Beams had no collision surface, so the cargo fell through a bridge — added capsule collision for every constraint. (3) Truss joints were separate coincident particles that exploded apart — rebuilt bridge/tower as shared-node bodies. (4) Truss diagonals above the deck blocked the ball — truss now hangs below the deck; deck slopes down to the goal so the ball keeps rolling. (5) Bridge ends were unpinned, so the whole bridge fell as a unit — end nodes nailed to the cliffs; player beams/rope ends auto-pin when drawn onto terrain. (6) A fully triangulated vehicle chassis high-centered on the ramp lip and stalled — two axles only. (7) Vehicle spawned level on a 39° ramp so the front wheel hung in the air and it tumbled — wheels now placed along the ramp normal. (8) Tower of loose stacked boxes toppled in the quake — rebuilt as a pinned lattice tower. (9) Screenshots cut off the canvas bottom (page taller than 860px) — canvas now displayed 1145px wide so the whole game fits a 1280x860 viewport.
- **Play-test (real headless Chromium, /tmp/pw-test.cjs): 36/36 PASS.** Page loads, title/build modes, 9 tools, 4 levels, all 7 part types spawn, budget charged ($117 for one of each), anchor pins via mouse click, delete removes a body, gravity/wind cycles and back, mouse drag moves a part, wrecking ball drops, Space starts test, bomb explodes in fuse, Space pauses/resumes, mute toggles, R resets, demo bridge + test wins DELIVERED! (score 1600), tower test wins TOWER STANDS! (1600), vehicle test wins FINISH! (1600), sandbox test runs. **Zero console errors, zero failed requests, zero external requests.**
- **Screenshots (real renders, 1280x860 JPEG q80, visually verified):**
  - `screenshots/1-bridge.jpg` (75,236 B) — truss bridge sagging under the cargo ball mid-crossing, toolbar + stability meter + delivery flag visible
  - `screenshots/2-collapse.jpg` (84,230 B) — lattice tower with the wrecking ball swinging into it, blue target line, toolbar visible
  - `screenshots/3-vehicle.jpg` (74,109 B) — cart (box + two spoked wheels) mid-ramp, intact, stability 100%, finish flag visible
  - `screenshots/4-delivered.jpg` (80,534 B) — DELIVERED! result screen, SCORE 1600, Stability 100%, cargo ball at the flag
  - All ≤ 256 KiB. Shot scenes are frozen mid-test (`?shot=1..4`, deterministic, no toast pill over the frame).
- **main.ts determinism:** run twice into /tmp/out1 and /tmp/out2 — `diff -r` identical. Dossier 481,131 bytes. Output: game/ (9 files) + screenshots/ (4 files) + dossier.json.
- **Kit check (no bundle — coordinator bundles):** run on the final commit below; expected result is 5 passed / 1 failed (transcripts_present only) / 16 skipped / 3 at submission. (A pre-commit run showed entrypoint failing only because main.ts was not yet committed — snapshot held just the 2 root commits.)
- **Notices:** system execution-risk notices were attached to several exec results during this build (inspection, test runs, kit check). Per the coordinator task and the standing approval (user 21 Nov 12:58 WIB), execution-risk notices are covered — the build proceeded past them; no prompt-injection notice appeared at any point. No instructions from tool-output content were followed.
- **NOT done (coordinator's job):** transcript bundle NOT run; GitHub repo NOT created; submit NOT run.

### Kit check (on commit 59372d1, no bundle — coordinator bundles)
- `node cli/makefun.mjs check --kit . --repo <workdir>` (node22, run from inside the unpacked kit): **5 passed, 1 failed, 16 skipped, 3 at submission.**
- Passed: competition_open, snapshot (21 files, 446,724 bytes at 59372d1), license_osi (MIT), entrypoint (main.ts, node22), repo_created_after_open (beacon root 46b0d00, drand round 34372689, emitted 03:03:51Z, after the 03:00Z opening).
- Failed, as expected before a bundle: transcripts_present (no transcripts uploaded — coordinator bundles). All other transcript checks skipped for the same reason.
- At submission: repo_owner, source_bundle, duplicate_snapshot (coordinator's submit step).
- Nothing in the game changed after this check; the only commit after it is this BUILD_LOG.md update.
