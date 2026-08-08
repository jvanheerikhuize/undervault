# undervault

A browser-based cinematic platformer in the tradition of *Another World*, *Flashback*, *Blackthorne*, and *Zeliard* — deliberate movement, environmental storytelling, and a hostile world that kills you until you learn it.

You are a surveyor pulled beneath the crust of a dead colony world, into the ruin-city of a civilization that erased itself — and left one witness behind.

## Play it

No build step, no dependencies. Serve the directory and open it:

```sh
python3 -m http.server 8080   # then http://localhost:8080
```

Anything that serves static files works. That is the one hard non-functional
requirement: **the game must run from a plain static server**, opened straight
from the repo as it sits.

### Controls

| Input | Action |
| --- | --- |
| ←/→ | Walk (tap-hold), turn |
| Shift + ←/→ | Run |
| ↑ | Jump / climb |
| ↓ | Crouch / hang / drop / holster |
| Z | Use, dismiss text, enter–leave cover, raise the shield when armed |
| X | Draw–holster; fire when drawn; hold ≥0.6 s to charge |
| C | Roll |
| Esc | Pause |
| ` | Debug overlay |

### What is in the build

Three screens, `test ← hub → lobby`, starting in the hub.

- **Hub — the Anteroom.** A junction with two exits and three wall texts. Left is the test branch; right is the validated golden path.
- **Lobby (right).** The building speaks first: three message triggers fire unasked as you cross, and a glyph answers when touched. Liminal, unexplained, and deliberately so — you were *called*.
- **Test range (left).** One screen that exercises every verb the game has: loot the Cane-Arc from a corpse, crouch a sunken corridor, fight a lunging fauna and a cover-seeking Warden, step into cover, pull a lever to unseal a door, and clear a chasm that only a running jump will cross. Fall in and you die at a checkpoint.

## Pillars

- **Cinematic movement — the pillar above all others.** Animations commit: a run started is a run finished, a jump has no air control, turning around takes a beat. Logical positions snap to a half-tile grid; animation interpolates between them. Every action has anticipation frames — the wind-up is where the feel lives. The verb set is walk, run, turn, jump (standing/running), crouch, roll, ledge grab/climb/drop, step into cover, use, draw/holster.
- **Show, don't tell.** No HUD, no quest log, no map. The world explains itself through set pieces, corpses, murals, and machines.
- **Deadly but fair.** Instant deaths with instant restarts at generous checkpoints. Dying is how you read a room.
- **Small enough to finish.** Vanilla JS, Canvas 2D, ES modules, no build step, no runtime dependencies. Five source files.

### Purpose

**Problem:** modern web platformers favour twitch precision over cinematic weight, narrative depth, and environmental storytelling.
**Audience:** people who loved *Another World*, *Flashback*, *Blackthorne* and *Zeliard*, and developers who want a zero-dependency Canvas engine to read.
**Constraints:** vanilla JS + Canvas, no build step, no runtime dependencies, vendor-neutral data formats.
**Success:** a smooth rotoscoped movement grammar, instant-restart checkpoints, and wordless storytelling that runs in any browser off a static server.

### Combat

Sparse and staged, never a corridor of enemies. The Cane-Arc has three verbs — **bolt** (tap), **shield** (a standing energy wall), **charge** (hold; wall- and armour-breaker) — and Wardens use the same three. Every firefight is a cover-and-shield geometry puzzle. Bolts fly level with whoever fired them and cross the whole screen, so a tier boundary is as much cover as a pillar is. Fauna are never a bullet sponge: one hit kills them, and the danger is their lunge.

### Presentation

Flip-screen rooms, each composed as a frame — no scrolling. 384×216 virtual resolution, integer-scaled, no smoothing: crisp pixels, not a retro filter. Palette per region: rust/ochre surface, cyan-on-black Foundry, amber Archive, green-black Reservoir, white-gold Choir. Silence is the default; the Choir's hum is the deep tiers' signature.

## The world

*Delivered in-game without exposition — murals, machines, ruins, gestures. This is the writers' bible, not a script.*

**Caldrey** is a colony world at the end of a dead shipping lane, strip-mined and abandoned sixty years ago. What the charters never learned: the surface ruins sat on top of something intact. Beneath the crust lies the **Undervault** — a buried city-machine built by the **Vell**, who moved underground a thousand years ago when their sun began flaring. Not a cave system: one continuous engine, foundries feeding archives feeding reservoirs, built to run without its makers, still running.

The Vell's masterpiece was the **Choir Engine**, a machine that could *hold* a mind. As the flares worsened they faced their arithmetic — two more generations of bodies, or minds forever. They voted, and walked family by family into the Choir. The murals are not records of catastrophe; they are farewell portraits. Whether what hums inside is *them*, or a recording that believes it is, the game never answers out loud.

One Vell refused. **Sever** — named for the gesture they repeat, a flat hand cutting the air — thought the Choir a beautiful suicide, and stayed behind in a longevity cradle, waking one year in ten to maintain the machines that keep their ancestors humming. Sever is the *Another World* companion: no shared language, a friendship built from boosts up ledges and arguments conducted entirely in gesture.

The Undervault defends itself. The **Wardens** are custodial machines the Choir repurposed as an immune system; they do not hate intruders, they file them under *contamination*, and they prefer to disable and examine — which is worse than being killed. They move with the player's own animation grammar, deliberately. **Fauna** found the warmth: blind **Lamplights** that strike anything breaking a beam, **Rustmites** that strip the metal you are standing on, and **the Bellow**, which is never fought.

The player is **Marek Voss**, contract surveyor — nobody, with a theodolite, sturdy boots, and a rented sidearm. The **Cane-Arc** is Vell-made: the personal tool of the Choir's chief architect, and one of three keys to its governance core. The Choir notices it immediately. It has been looking for it for a very long time.

**Story shape:** three acts. Act I is the linear fall — collapse, wreck crawl, meeting Sever, first Wardens. Act II opens into Lantern Row, a hub of stranded scavengers trading in Glowspan, and three descents in any order (Foundry, Archive, Reservoir), each paying out one truth: the ruin was voluntary; Sever was among the dissenters; and the forever-machine is dying. It closes on the betrayal — Sever cuts the cable and takes the Cane-Arc. Act III is the unarmed descent to the Choir, a reconciliation conducted in gesture, and a choice Sever cannot make: **Sustain** the hum for another thousand years, or **Release** it and let the Undervault go still. Neither is scored correct. The last image in both is Marek's theodolite, still standing where the game began.

### The two descents

The hub is the **Anteroom**, where the Choir sorts what enters. Its two exits are not two levels — they are the game's two natures, and mechanics are derived from that, never the reverse.

- **Left — the Mnemonic Descent (memory).** What the Choir *holds*: rooms replayed from the minds inside the Engine, wrong in the way memories are wrong. Corridors compress, geometry repeats, exits lead somewhere the mind refuses to complete. Allowed mechanics: spatial wrongness, repetition, hazards that are *absences*. Nothing here kills mechanically; the danger is being kept.
- **Right — the Wake Descent (machine).** The Undervault as it physically is: the golden path toward the Choir Engine, through machine tiers a thousand years old and failing. Allowed mechanics: indifferent industrial cycles, decay and collapse, checkpoints as maintenance lamps, the Wardens. Never surrealism.

## Where it is going

The build above is the base the rest is layered onto. Done: the loop, input, scenes, the movement state machine, hazards and checkpoints, the trigger system, the use verb, the Cane-Arc, and the enemy framework. Next, in order:

1. **Vertical slice.** Act I start to finish: the surface wreck, the Fall, meeting Sever, the first Warden encounter. Real art per the sprite pipeline, ambient audio, `localStorage` saves.
2. **Hub and descent.** Lantern Row, the Glowspan economy, three descent routes gated by kit rather than keys.
3. **The full story.** Acts II and III, both endings, all interludes, the full audio pass.
4. **Ship.** Performance, accessibility, playtesting, GitHub Pages.

**Non-goals, permanently:** no procedural generation — every room is authored; no RPG stats, XP, or dialogue trees; no multiplayer, no backend, no accounts; no frameworks, no bundlers, no `npm install` to play.

## Inspirations

| Game | What we take from it |
| --- | --- |
| *Another World* | Wordless storytelling, alien companion, cinematic cuts, lethal set pieces |
| *Flashback* | Rotoscoped movement grammar, conspiracy plot, item use and interaction |
| *Blackthorne* | Cover mechanic, deliberate combat rhythm, grim industrial-fantasy tone |
| *Zeliard* | Hub-and-cavern structure, shops and upgrades between descents |

## Repo

```
index.html        boot page, the only HTML
src/              the whole game, five files (see AGENTS.md)
assets/           sprite sheet + tilesets, generated by tools/genart.py
tools/genart.py   stdlib-only pixel art generator, no build step
tools/probe/      headless browser probe (dev only, needs puppeteer)
AGENTS.md         everything an agent working here needs
```

Agents and contributors: read [AGENTS.md](AGENTS.md) first. It is the single
source of truth for architecture, rules, and the current bug list.

## License

MIT — see [LICENSE](LICENSE).
