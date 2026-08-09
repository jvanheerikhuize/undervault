# AGENTS.md

Everything an agent needs to work in this repo. Vendor-neutral on purpose —
there are no per-tool instruction files here. Read [README.md](README.md) for
what the game *is*; this file is how it is built and what you may not break.

## Stack

Vanilla JavaScript, Canvas 2D, ES modules, served statically. No framework, no
bundler, no transpiler, no runtime dependency. `python3 -m http.server 8080` and
open the page — if a change breaks that, the change is wrong.

## Layout

```
index.html            mounts <div id="screen">, loads src/main.js as a module
src/main.js           boot: video, input, scenes, loop, the probe hook
src/engine.js         createVideo, createInput, createScenes, createDebug, startLoop
src/player.js         the player state machine  ← the pillar, see below
src/game.js           title/game/death scenes, rooms, props, enemies, bolts, render
src/rooms.js          ROOMS, START_ROOM, DEEP — all level data
assets/sprites/       marek.png + marek.json
assets/tiles/         gym.png/json, office.png/json
tools/genart.py       stdlib-only pixel-art generator (own PNG/zlib encoder)
tools/probe/          headless browser probe, dev only
```

Five source files, flat, no directories under `src/`. Keep it that way: if a
module wants to be born, it needs to earn a file, not a folder.

### Engine contract

- Fixed timestep: `STEP = 1/60`, `MAX_FRAME = 0.25`; `update(dt)` runs at a fixed
  rate, `render(alpha)` interpolates between the last two logical positions.
- Virtual canvas **384×216**, integer-scaled and letterboxed,
  `imageSmoothingEnabled = false`.
- One room per screen, no scrolling. Entering a room `structuredClone`s it out of
  `ROOMS`, so rooms are freely mutated and reset on re-entry. Only the checkpoint
  (room id + position) and the inventory survive death.
- `game.js` constants: `TILE = 16`, `EDGE = 2`, `DEAD_BEAT = 0.7`,
  `PROP_REACH = 14`, `SHIELD_TIME = 3`.
- Room graph is `test ← hub → lobby`, `START_ROOM = 'hub'`. **Left of the hub is
  the test branch; right is validated content only.** Never stage experiments on
  the right.
- Prop types: `lever`, `door`, `corpse`, `glyph`, `text`. Trigger types:
  `message`. Adding a type means adding it to both the update and render paths in
  `game.js`.
- Bolts spawn at `y = shooter.y - 13` and cross the entire screen width. A
  16px tier difference makes a shooter both unhittable and blind. Closed doors
  stop bolts. Speeds: enemy 110, player 170, charged 220 px/s.
- A player in `state: 'cover'` cannot shoot. Z toggles cover inside a
  `coverZone`, otherwise raises the shield when armed.
- Platforms with `y >= HEIGHT` render as void; `player.y >= DEEP` kills.

## Hard rules

1. **Movement is the product.** `src/player.js` is the protected pillar of this
   codebase. Animations commit: once a state is entered it plays out, and an
   input arriving mid-animation is swallowed by design. **Never add mid-air
   steering, animation canceling, or variable jump height** to make something
   feel more responsive — unresponsiveness that reads as weight is the feature.
   Changes here need a probe run and a human playtest, not just a green check.
2. **Zero external runtime dependencies.** The game must run off a plain static
   server, opened straight from the repo. `tools/probe` may use puppeteer; the
   game may not use anything.
3. **In-game text is canon.** Every line the player reads must be consistent
   with the world section of the README. No exposition dumps: the rule is show,
   don't tell.
4. **Mechanics follow lore, never the reverse.** The two descents (README) fix
   what each branch may do. Do not add a surreal hazard to the Wake Descent or a
   mechanical death to the Mnemonic Descent.
5. **No binary junk in the repo.** Screenshots, recordings and scratch output go
   to a temp dir or an untracked `.temp/`. Never commit
   `tools/probe/node_modules` — it is a symlink to 55 MB of puppeteer, and
   `.gitignore`'s `node_modules/` does not match it.

## Sprite pipeline

`python3 tools/genart.py` regenerates the placeholder art. It is stdlib-only
with its own zlib/PNG encoder, so it runs anywhere Python does. It currently
emits `assets/sprites/marek.*` and `assets/tiles/gym.*`.

Every sheet is a PNG plus a JSON manifest of the same basename:

```json
{
  "frameW": 24,
  "frameH": 32,
  "anchor": { "x": 0.5, "y": 1 },
  "clips": {
    "idle":     { "row": 0, "frames": [0, 1, 2, 3],       "fps": 4,  "loop": true },
    "walkStep": { "row": 1, "frames": [0, 1, 2, 3, 4, 5], "fps": 33, "loop": false }
  }
}
```

- `anchor` is the point that sits on the platform line, in fractions of the
  frame — `{ x: 0.5, y: 1 }` is feet-centre.
- `frames` is the list of column indices to play, not a count, so a clip can
  reuse or reorder cells.
- One-shot clips (`loop: false`) run at whatever `fps` makes them finish inside
  the state's duration — that is why `walkStep` is 33 and `runStep` is 50.
- Clip names match player state names exactly (`idle`, `walkStep`, `runStep`,
  `crouch`, `roll`, `airborne`, `ledgeHang`, `cover`, `hurt`, `dead`, …). A
  missing clip falls back to `idle` rather than throwing.
- **Author every sheet facing right.** Left is drawn by flipping at render time;
  a hand-drawn left-facing frame will be mirrored twice.
- Tilesets use the same pair, with tiles indexed row-major from the top left.

## Headless probe

```sh
node tools/probe/probe.js                      # every scenario
node tools/probe/probe.js test lobby           # just these
PORT=8131 OUT=/tmp/shots node tools/probe/probe.js death
```

Run it from the repo root. From a worktree, `node_modules` only exists in the
main checkout, so point at it:

```sh
NODE_PATH=/path/to/undervault/tools/probe/node_modules node tools/probe/probe.js
```

Scenarios are `boot`, `test`, `lobby`, `death`. Screenshots land in `OUT`
(a temp dir by default) and are never committed. The probe serves the repo with
node's own `http` — no dev server, matching how the game actually ships.

Two things to know before writing a scenario:

- Headless walk speed is ~51–64 px/s and drifts, so **never reach a position
  with a timed key-hold**. Use `harness.walkTo(x)` (pulses and re-reads the
  probe) and `harness.goto(room, dir)` (runs at the edge until the room actually
  flips).
- Because animations commit, a key pressed mid-stride is dropped. Use
  `harness.settle()` before any interaction, or `harness.use()`, which settles,
  taps Z, and waits for the prompt.

The probe reads `window.__uvProbe()`, wired in `main.js`. It is read-only state
for tests — do not let game code depend on it. Keeping the probe green is a
judgement call, not a merge gate.

## Known issues

- **Roll clips through geometry.** `startRoll` (`player.js:184`) sets
  `to.x = x + dir * 32` with no platform check, and the `roll` case interpolates
  straight to it — unlike `hurt`, which verifies `there.y === here.y`. A roll at
  a ledge or into a wall passes through it and lands wherever `snapToGround`
  puts you.
- **Text boxes eat queued input.** A Z pressed while a prompt is up dismisses it
  and is consumed; the action the player meant does not fire.

*(Fixed and kept here as regressions to watch: the unguarded
`findPlatform(...).y` dereferences are now all null-checked, and the lever that
used to sit behind the door it opened is gone with the old gym room.)*

## Working here

- **Branch, never commit to `main`.** Use `feat/<agent>/<topic>` or
  `feat/<topic>`; open a **draft PR**.
- Conventional commits, small and focused: `feat(player): …`,
  `fix(game): …`, `docs: …`, `refactor(src): …`.
- Worktrees live under `.claude/worktrees/` and are gitignored.
- Update this file and the README in the same PR as the change they describe.
  There are only two docs — there is no excuse for drift.
- The workspace root has its own [`AGENTS.md`](../AGENTS.md) covering
  cross-repo conventions; it applies on top of this file.
