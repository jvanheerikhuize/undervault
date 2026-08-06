# Design — Mechanics, Controls, Aesthetics

## Movement grammar

The core discipline, taken straight from *Flashback*: **animations commit**. A run started is a run finished; a jump has no air control; turning around takes a beat. The player plans movement like chess, not like a twin-stick game. Concretely:

- Logical positions snap to a half-tile grid; animation interpolates between grid points
- Every action has anticipation frames — the "wind-up" is where the cinematic feel lives
- Falling more than two body-heights is death; ledges are descended deliberately (hang-and-drop)
- The verb set: walk, run, turn, jump (standing/running), crouch, roll, ledge grab/climb/drop, step into cover (background layer, *Blackthorne*), use, draw/holster

## Combat

Sparse and staged, never a corridor of enemies. The Cane-Arc:

- **Bolt** — tap: fast shot
- **Shield** — hold briefly: a standing energy wall (destructible, positional)
- **Charge** — hold long: wall-breaker and armor-breaker, telegraphed loudly

Wardens use the same three verbs. Every firefight is a cover-and-shield geometry puzzle; ammo is charge drawn from Glowspan cells, bought or found — scarcity is the Zeliard economy hook. Fauna are never shot: Lamplights are avoided by light discipline, Rustmites by staying off metal, the Bellow by prayer.

## Death and checkpoints

- Hazard deaths are instant and legible: the kill is always visible in hindsight
- Restart < 500 ms, no score, no lives, no death counter shown (it is kept, for the post-mortem)
- Checkpoints at every screen boundary in traversal areas; at encounter start in combat

## Presentation

- **Camera:** flip-screen rooms, each composed as a frame — no scrolling. Cinematics are in-engine letterboxed pans
- **Art:** flat-shaded silhouette figures over painterly two-layer backgrounds (parallax only in vistas). Palette per region: rust/ochre surface, cyan-on-black Foundry, amber Archive, green-black Reservoir, white-gold Choir
- **Resolution:** 384×216 virtual, integer-scaled — modern-crisp pixels, not smeared retro filter
- **UI:** none during play. No health bar (injury shows in Marek's animation set), no map, no objective text. Menus exist only at title and pause
- **Audio:** silence is the default; music enters only at act beats. The Choir's hum is the game's constant deep-tier signature — its stutter (Act II) and stop (Release ending) must land like plot points

## Technical

- Vanilla JS ES modules, Canvas 2D, Web Audio; no build step, no dependencies (`just-in-time` discipline)
- Fixed timestep (60 Hz logic), render interpolation
- Rooms authored as JSON: tile geometry, triggers, entity placements; edited by hand first, tiny in-browser editor if it earns itself
- Sprites as sprite-sheet PNGs with JSON frame maps (`docs/SPRITES.md`); loader and per-state fallback are live from Phase 1, real art still pending the Phase 4 palette/silhouette decision — placeholder rectangles render for any state without a supplied clip
- Save = `localStorage` snapshot of story flags + checkpoint id
- Debug console on backtick (pattern from `backrooms`): room teleport, noclip, trigger inspector

## Controls (default)

| Input | Action |
| --- | --- |
| ←/→ | Walk (tap-hold), turn |
| Shift + ←/→ | Run |
| ↑ | Jump / climb / enter cover |
| ↓ | Crouch / hang / drop / exit cover |
| Z | Use / talk / gesture |
| X | Draw–holster; fire when drawn (hold-tiers for shield/charge) |
| C | Roll |
| Esc | Pause |
| ` | Debug console |

Gamepad mirrors the layout; all keys remappable (Phase 7).
