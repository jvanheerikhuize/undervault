# Sprite format

The engine renders any FSM-driven entity from a sprite sheet when one is
supplied, and falls back to placeholder rectangle art per-state when it
isn't (see `src/engine/spriteSheet.js`, `src/entities/player.js`). This is
infrastructure only — no art assets exist in the repo yet. Drop a sheet in
`assets/sprites/` and it's picked up automatically; nothing else changes.

## Files

Two files per entity, same basename, in `assets/sprites/`:

- `<name>.png` — a single sheet, all frames on a uniform grid. One row per
  animation clip, frames left to right within a row. Any grid size works as
  long as every frame is `frameW × frameH`.
- `<name>.json` — the manifest below, describing the grid and which frames
  belong to which state.

The player currently loads `assets/sprites/marek.png` / `marek.json`
(`src/scenes/game.js`). Other entities will get their own basename when they
exist.

## Manifest shape

```json
{
  "frameW": 24,
  "frameH": 32,
  "anchor": { "x": 0.5, "y": 1 },
  "clips": {
    "idle":   { "row": 0, "frames": [0, 1, 2, 3], "fps": 4,  "loop": true },
    "walkStep": { "row": 1, "frames": [0, 1, 2, 3, 4, 5], "fps": 12, "loop": false },
    "turn":   { "row": 2, "frames": [0, 1], "fps": 10, "loop": false }
  }
}
```

- `frameW` / `frameH` — pixel size of one frame's bounding box.
- `anchor` — normalized point within a frame that lines up with the entity's
  feet position (`{x: 0.5, y: 1}` = bottom-center, the default). Same for
  every clip on the sheet.
- `clips` — one entry per FSM state name the sheet has art for. Missing
  states silently fall back to placeholder rendering for just that state, so
  a sheet can be built incrementally (e.g. ship `idle` and `walkStep` first).
  - `row` — which row of the grid this clip's frames live on (0-indexed).
  - `frames` — column indices into that row, in playback order. Can repeat
    or skip columns (e.g. `[0, 1, 2, 1]` for a hold-in-the-middle gait).
  - `fps` — playback rate. Frame shown = `floor(timeInState * fps)`, indexed
    into `frames`.
  - `loop` — `true` wraps the frame index (idle, walk, run, crouch-hold,
    cover-hold); `false` clamps to the last frame and holds it (turn, roll,
    ledge grab/climb/drop, jump squat/landing) — matches the "committed
    animation" rule: once a state starts it plays to completion, no
    canceling mid-clip.

`timeInState` resets to 0 every time the entity's FSM transitions into a new
state (`player.js`'s `enter()`), so clip playback always starts at frame 0 on
entry.

## Player state names

These are the exact strings `src/entities/player.js` uses as FSM states —
the manifest's `clips` keys must match one of these to be picked up. Sprite
sheets don't need every state; whatever's missing falls back to placeholder
art:

| State | When |
| --- | --- |
| `idle` | standing still |
| `turn` | committed turn-around before changing direction |
| `walkStep` | one walk stride (half-tile) |
| `runStep` | one run stride (full tile) |
| `stopping` | brief settle after the last step before returning to idle |
| `crouchEnter` / `crouch` / `crouchExit` | entering, holding, leaving a crouch |
| `roll` | the roll dodge |
| `jumpSquat` / `airborne` / `landing` | jump takeoff, arc, touchdown |
| `ledgeHang` | attached to a ledge edge, arms up |
| `ledgeDrop` | dropping down from a ledge hang |
| `ledgeClimb` | climbing up onto a higher ledge |
| `coverEnter` / `cover` / `coverExit` | Blackthorne-style step into/out of background cover |

`facing` (±1) is handled by the engine via canvas mirroring — author every
sheet facing right (`facing === 1`); left-facing is a horizontal flip, not a
separate row.

## Adding a new entity

1. Author the PNG + JSON pair under `assets/sprites/<name>.{png,json}`.
2. In the entity's scene/factory, call `loadSpriteSheet('assets/sprites/<name>.png', 'assets/sprites/<name>.json')` and pass the resolved sheet (or a `() => sheet` getter, if the load may resolve after the entity is created) as the second argument to the entity's factory function.
3. No render-path changes needed — `drawSprite()` already flips on facing, offsets by `anchor`, and returns `false` when a state has no clip so the caller's placeholder fallback keeps working.
