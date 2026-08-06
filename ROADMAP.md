# Roadmap

Phased plan from empty repo to finished browser game. Each phase ends in something playable in a browser tab — no phase is "engine work" with nothing to show. Zero dependencies throughout: vanilla JS, Canvas 2D, Web Audio.

## Phase 0 — Foundation (scaffold)

**Goal: a page that boots a game loop.**

- [x] Repo scaffolding: README, LICENSE, roadmap, lore, story, design docs
- [x] `index.html` + Canvas bootstrap, fixed-timestep game loop, letterboxed 16:9 virtual resolution
- [x] Input layer (keyboard + gamepad), pause, and a debug overlay toggled with backtick (console pattern borrowed from `backrooms`)
- [x] Scene/state machine: title → game → death → restart

## Phase 1 — The Movement Prototype

**Goal: moving the surveyor feels like *Flashback*. This phase is the whole bet — if movement isn't right, nothing after it matters.**

- [x] Grid-anchored cinematic movement: walk, run, stop-with-momentum, turn-around
- [x] Committed animations: no mid-air steering, no animation canceling
- [x] Ledge grab / climb up / drop down / careful step-off
- [x] Roll, crouch, and the *Blackthorne*-style step-into-background cover
- [x] Placeholder rectangle-and-line art with a proper animation state machine underneath
- [x] Sprite-sheet rendering pipeline (`src/engine/spriteSheet.js`, `docs/SPRITES.md`): entities render real frames when a sheet is supplied, per-state placeholder fallback otherwise — art itself still waits on the Phase 4 decision
- [x] One test room ("the gym") exercising every move
- **Exit criterion:** a stranger can play the gym and say the movement feels deliberate, not sluggish

## Phase 2 — A Dangerous Room

**Goal: the *Another World* loop — die, learn, retry — in one handcrafted screen.**

- [x] Instant-death hazards (fall distance, crusher — the Lamplight beast waits for Phase 3's enemy framework)
- [x] Checkpoint + instant restart (< 500 ms from death to control)
- [x] Room-by-room camera (flip-screen, no scrolling — every screen composed like a frame)
- [x] Trigger system for scripted set pieces (collapse, chase, ambush)
- [x] First cinematic interlude: caught by the machine, pulled below (wordless)

## Phase 3 — Verbs and Violence

**Goal: everything the player can do besides move.**

- [ ] Context-sensitive use verb: levers, doors, corpses, murals, terminals
- [ ] The Cane-Arc (sidearm): draw/holster, aimed stance, shield, charge shot (*Another World*'s pistol grammar)
- [ ] Enemy framework: patrol, alert, cover-seeking AI for Wardens; lunge AI for fauna
- [ ] Inventory of a few key items — held, not menu'd (*Flashback* style)
- [ ] Health model: 1-hit deaths for hazards, small hit budget for combat (*Blackthorne* style)

## Phase 4 — The Vertical Slice

**Goal: Act I playable start to finish (~20 minutes): surface wreck → the Fall → meeting Sever → first Warden encounter.**

- [ ] 10–12 handcrafted rooms of the Undervault's upper tier
- [ ] Sever companion logic: leads, waits, boosts you to ledges, is scripted — never escort-quest AI
- [ ] Final placeholder-to-real art pass: author sheets per `docs/SPRITES.md`, pick palette + silhouette style per `docs/DESIGN.md` (rendering pipeline already in place from Phase 1)
- [ ] Ambient audio + first music cue (Web Audio, generated or CC0)
- [ ] Save/continue via `localStorage`
- **Exit criterion:** Act I playable in one sitting by someone who has never seen the repo

## Phase 5 — Hub and Descent

**Goal: the *Zeliard* layer — the game's structure between set pieces.**

- [ ] Lantern Row hub: the last settlement, shops trading in Glowspan
- [ ] Upgrade economy: Cane-Arc charges, climbing hooks, breather masks
- [ ] Three descent routes off the hub (Foundry, Archive, Reservoir), each with its own hazard language
- [ ] Route gating by item, not by key: the world opens as your kit grows
- [ ] Map-less navigation aids: landmark sightlines, painted wayfinder glyphs

## Phase 6 — The Full Story

**Goal: Acts II and III per `docs/STORY.md`, both endings.**

- [ ] Act II: the three descents, the Archive revelation, Sever's betrayal reveal
- [ ] Act III: the Choir Engine, the choice, both endings implemented
- [ ] All cinematic interludes (cutscenes in-engine, letterboxed, wordless)
- [ ] Full audio pass: music cues per act, beast calls, the Choir's hum
- [ ] Difficulty pass: checkpoint density tuning, death-loop hotspot review

## Phase 7 — Ship

**Goal: released and durable.**

- [ ] Performance pass: steady 60 fps on a mid-range laptop, mobile at least playable
- [ ] Accessibility: remappable keys, hold-to-toggle options, reduced-flash mode
- [ ] Playtesting round + fixes (recruit via the usual suspects)
- [ ] Deploy to GitHub Pages; itch.io mirror optional
- [ ] Post-mortem written into `knowledge-base`

## Non-goals

- No procedural generation — every room is authored (this is the anti-`backrooms`)
- No RPG stats, XP, or dialogue trees — upgrades are tools, story is environmental
- No multiplayer, no backend, no accounts
- No frameworks, no bundlers, no npm install
