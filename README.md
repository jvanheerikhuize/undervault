# undervault

*(formerly `eidolon` — renamed after the buried city-machine at the heart of the game's lore)*

A browser-based cinematic platformer in the tradition of *Another World*, *Flashback*, *Blackthorne*, and *Zeliard* — deliberate movement, environmental storytelling, and a hostile world that kills you until you learn it.

You are a surveyor pulled beneath the crust of a dead colony world, into the ruin-city of a civilization that erased itself — and left one witness behind.

## Pillars

- **Cinematic movement** — weighty, committed animations; runs, ledge grabs, rolls, and climbs that read like rotoscoped film, not twitch input
- **Show, don't tell** — no HUD clutter, no quest log; the world explains itself through set pieces, corpses, murals, and machines
- **Deadly but fair** — instant deaths with instant restarts at generous checkpoints; dying is how you read a room
- **Zero dependencies** — vanilla JS, Canvas, no build step (same discipline as `just-in-time`)

## Quick start

```bash
# no build step — serve the directory and play
python3 -m http.server 8080
# open http://localhost:8080
```

What's playable now (Phase 1): title screen → "the gym," a test room built to exercise the full movement grammar — walk, run, committed turn-around, ledge drop and climb, crouch corridor, roll, and Blackthorne-style cover — plus pause (Esc) and a debug overlay on backtick. Hazards and death arrive in Phase 2.

## Docs

- [ROADMAP.md](ROADMAP.md) — phased plan from movement prototype to full release
- [docs/LORE.md](docs/LORE.md) — the world, its history, and its factions
- [docs/STORY.md](docs/STORY.md) — the storyline, act structure, and endings
- [docs/DESIGN.md](docs/DESIGN.md) — mechanics, controls, and aesthetic direction

## Inspirations

| Game | What we take from it |
| --- | --- |
| *Another World* | Wordless storytelling, alien companion, cinematic cuts, lethal set pieces |
| *Flashback* | Rotoscoped movement grammar, conspiracy plot, item use and interaction |
| *Blackthorne* | Cover mechanic, deliberate combat rhythm, grim industrial-fantasy tone |
| *Zeliard* | Hub-and-cavern structure, shops and upgrades between descents |

## License

MIT — see [LICENSE](LICENSE).
