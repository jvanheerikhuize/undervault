# Story — Acts, Beats, and Endings

The storyline players actually traverse. Background truth lives in `LORE.md`. Rule of thumb: if a beat can't be told with a set piece, a gesture, or a room, it gets cut or moved to environmental detail.

## Shape

Three acts over roughly 4–6 hours. Act I is linear (the *Another World* opening), Act II opens into hub-and-descent structure (the *Zeliard* middle), Act III is linear again (the *Flashback* endgame). One companion, one betrayal, one choice, two endings.

## Act I — The Fall (linear, ~40 min)

1. **Cold open.** Marek surveying the abandoned surface workings at dusk. Wind, rust, a theodolite. Tutorialized walking and climbing with zero threat. The only text in the act: the survey contract on a clipboard, read in the first thirty seconds.
2. **The collapse.** The shaft gives way mid-measurement — the drill rig, the ground, and Marek go down in the game's first cinematic. (*Another World*'s pool, inverted: swallowed by earth instead of water.)
3. **Wreck crawl.** Injured movement through the debris field. First Lamplight kill-lesson. First checkpoint loop. The player learns the game's core sentence: *observe, die, adjust*.
4. **The witness.** Sever finds Marek pinned under wreckage — and freezes, staring at the Cane-Arc on Marek's hip. A long beat. Then frees them anyway. First gesture exchange.
5. **First Wardens.** A patrol files Marek as contamination. Sever and Marek flee through the Foundry fringe — the run-and-gun chase that teaches cover, the Cane-Arc, and cooperative boosts.
6. **Act out.** They break through a collapsed gallery into open air — the impossible cavern-sky of the Undervault's central vault, Lantern Row's lights strung far below. Title card. *(This vista is the vertical slice's closing shot.)*

## Act II — The Three Descents (hub structure, ~3 hrs)

**Hub: Lantern Row.** The Rowfolk take Marek in warily. Their elder, **Quill**, names the price of a route back to the surface: the climbing rig lost in three deep tiers when the Row's last expedition didn't come back. Marek needs all three pieces. Sever accompanies, always — and keeps steering Marek, descent by descent, toward the Choir's heart without ever explaining why.

The three descents can be taken in any order; each teaches one mechanic family and pays out one rig piece plus one truth:

- **The Foundry** (combat descent) — Warden manufacturing tier. Truth: the murals of the Walking-Down. The player realizes the ruin was voluntary.
- **The Archive** (stealth/dark descent) — Lamplight-infested memory-stacks. Truth: playback of a Vell governance debate; Sever's silhouette recognizable among the dissenters. Sever, present, turns away from the projection.
- **The Reservoir** (traversal descent) — flooded tiers, the Bellow, the game's purest platforming. Truth: the Choir is *failing* — reservoir levels dropping for a century, the hum stuttering. The forever-machine is dying.

**Act II climax — the betrayal beat.** Rig assembled, route to the surface open. At the winch platform, Sever severs the cable — the game's signature gesture made literal — and takes the Cane-Arc from an unguarded Marek while they sleep. Sever isn't malicious: the Choir is dying, the Cane-Arc is a governance key, and Sever has decided a thousand years too late to *join their family* — or, the player may suspect, to pull the plug. Either reading survives until Act III. Marek wakes abandoned, unarmed, deep, and for the first time alone.

## Act III — The Choir (linear, ~1 hr)

1. **Unarmed descent.** Marek follows Sever's trail into the Choir tiers with no weapon — pure *Blackthorne*-tension stealth through the densest Warden territory. The Wardens no longer disable-and-examine; with the key moving toward the core, the Choir orders disposal.
2. **The governance core.** Marek reaches the Choir Engine's heart and finds Sever at the interface with the Cane-Arc seated in its lock — hesitating. Sever has been standing there long enough for dust to settle. A thousand years of refusal does not end easily.
3. **The interruption.** Wardens breach the core chamber — the Choir, senile and afraid, treats even its own key-bearer as contamination now. Final set piece: Marek and Sever defend the core together, the Cane-Arc changing hands mid-fight, all reconciliation conducted through the game's established gesture vocabulary. No dialogue. It isn't needed by now.
4. **The choice.** The lock accepts the key. Two commands remain on the Vell interface, and Sever — the only one with the right to choose — physically cannot. They place the Cane-Arc back in Marek's hands. The outsider decides.

## Endings

- **Sustain.** Route Lantern Row's Glowspan reserves into the Choir: the hum steadies for another thousand years. The Rowfolk lose the deep tiers forever and Lantern Row must climb to the cold surface. Sever walks into the Choir at last, and the final mural the player passes on the long climb out has one fresh figure painted at the end of the queue. Marek surfaces alone at dawn.
- **Release.** Open the governance core and let the Choir end. The hum stops tier by tier — the most expensive audio moment in the game — and the Undervault goes still and *safe*: Wardens folding down mid-stride, lights failing to a maintenance glow. Lantern Row inherits a dead, open city. Sever, last of the Vell in every sense now, climbs to the surface beside Marek and sees the sun their ancestors fled. It stopped flaring centuries ago.

Neither ending is scored as correct. The game's last image in both: Marek's theodolite, still standing on the surface where the game began, silhouetted against opposite skies.

## The Anteroom prototype — two descents, two natures

*This section governs the current prototype rooms (hub, gym/office/redroom, gallery). Story first: the identities below are canon, and mechanics must be derived from them — never the reverse. Code follows this doc, not ahead of it.*

The hub is the **Anteroom**: a junction chamber where the Choir sorts what enters the Undervault. Its two exits are not two levels — they are the game's two natures, and a player standing at the spawn should read the difference before touching a single glyph.

### Left — the Mnemonic Descent (memory)

The left path descends into what the Choir *holds*: reconstructed rooms replayed from the hundred thousand minds inside the Engine. This is the lore anchor the office and red room have been missing — they are not "vibe rooms," they are **memories, imperfectly held**. An office no Vell ever worked in, assembled from a crashed charter crewman's mind; a red-curtained room from a dream someone carried into the Choir. The rooms are *wrong* in the way memories are wrong: corridors compress (crouch zones), curtains conceal (cover zones), geometry repeats, exits lead somewhere the mind refuses to complete.

Mechanics this nature is allowed to generate: spatial wrongness, repetition, rooms that reconfigure when unobserved, hazards that are *absences* (a floor the memory forgot) — never industrial machinery. Nothing here kills mechanically; the danger is being kept.

### Right — the Wake Descent (machine)

The right path is the Undervault as it physically *is*: the golden path toward the Choir Engine, running through machine tiers that are a thousand years old and failing. Every hazard in the gallery must be re-read through that lore, and future hazards designed from it: the crusher is a blind stamper still cycling because no one told it the makers left; the collapsing span is the Reservoir truth made local — the forever-machine is dying; the chasm is strip-mined emptiness. The machine-grab at the end is not a level exit, it is the Choir **collecting** the key-bearer.

Mechanics this nature is allowed to generate: indifferent industrial cycles (readable, timeable, never aimed at you), decay and collapse, checkpoints as Vell maintenance lamps, and the Wardens when they arrive — never surrealism.

### The Anteroom itself — making the split legible

At the opening screen, the distinction is carried by staging, not exposition:

- **Thresholds, not doorways.** Each exit gets a framed threshold. Left: a mural-frame, soft-edged, glyph **M** (Mnemonic), lit from within like a projection — the wall around it slightly *incorrect*, tiles misregistered. Right: a machine-frame, hard-edged, glyph **W** (Wake), lit by a warm maintenance lamp — the wall around it riveted, functional, humming.
- **The floor changes underfoot.** Walking left of center, floor tiles drift toward the memory palette; walking right, toward machined plate. The player's own traversal previews the choice.
- **Sound tells it too.** The Choir's hum pans and deepens toward the right threshold; toward the left, it fractures into overlapping half-voices.
- **Glyph text sharpened** (replaces the current strings when implemented):
  - M-glyph: `MNEMONIC GATE: WHAT THE CHOIR KEEPS. ROOMS REMEMBERED, NOT BUILT.`
  - Terminal: `THE ANTEROOM. TWO DESCENTS: WHAT IS HELD, AND WHAT STILL RUNS.`
  - W-glyph: `WAKE GATE: THE GOLDEN PATH. THE ENGINE STILL RUNS. THE CHOIR AWAITS.`

### Path-to-lore map

| Room | Nature | Lore anchor | Mechanics must derive from |
| --- | --- | --- | --- |
| Gym | Mnemonic (outermost) | The Choir's testing ground — it studies how surface bodies move | Movement grammar itself as subject of observation |
| Office | Mnemonic | A charter crewman's working life, held and replayed | Compression, repetition, fluorescent wrongness |
| Red room | Mnemonic (deepest) | A dream carried into the Choir | Concealment, cold, inverted logic |
| Gallery | Wake | Machine tier still cycling after a thousand years | Indifferent industry, decay, collapse |
| Machine-grab | Wake (terminus) | The Choir collecting the Cane-Arc's bearer | Loss of control as story beat |

## Beat-to-mechanic map

| Story beat | Mechanic it teaches or pays off |
| --- | --- |
| Wreck crawl | Death-loop learning |
| First Warden chase | Cover + Cane-Arc grammar |
| Descents (any order) | Combat / stealth / traversal mastery |
| Cable severed | Loss of fast-travel; the long way down |
| Unarmed descent | Everything, without the gun |
| Core defense | Full-kit final exam |
