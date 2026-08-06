# Agent Instructions — undervault

This repository is maintained by a human (Jerry) with the help of multiple AI coding agents. No agent is primary; these instructions apply to **all** of them equally. Do not add vendor-specific instruction files (`CLAUDE.md`, `GEMINI.md`, `.cursorrules`, …) — this file is the single source of truth, and every agent should read it.

## Tech stack & architecture

- **Stack:** vanilla JavaScript (ES modules), HTML5 Canvas, zero build tools, zero runtime dependencies.
- **Entry point:** `index.html`; run locally with `python3 -m http.server 8080`.
- **Docs:** `docs/DESIGN.md` (mechanics/feel), `docs/LORE.md` and `docs/STORY.md` (writers' bible), `docs/SPRITES.md` (art pipeline), `ROADMAP.md` (phases).

## Hard rules

- Zero external runtime dependencies — no npm, no CDN scripts, no frameworks.
- Movement is the product: follow the committed-animation and cinematic-physics principles in `docs/DESIGN.md`. Never add mid-air steering or animation canceling.
- In-game text must be consistent with `docs/LORE.md`. If you invent lore, add it to the bible in the same change.
- No binary junk at the repo root: screenshots and playtest captures go in an untracked `.temp/` (already gitignored), never committed.

## Multi-agent coexistence

Several agents may be active in this repo at once. To avoid trampling each other:

- **Branches:** work on a feature branch named `feat/<agent>/<topic>` (e.g. `feat/antigravity/phase3-doors-levers`) or plain `feat/<topic>`. Never commit to `main`; open a draft PR.
- **Worktrees:** if your tool supports it, work in a worktree under `.claude/worktrees/` (or your tool's equivalent) instead of the shared checkout. Never touch another agent's worktree — uncommitted work lives there.
- **Commits:** conventional-commit messages (`feat(scope): …`, `docs: …`).
- **Feedback loop:** read `docs/FEEDBACK.md` before iterating on feel or aesthetics — it is where the human records playtest notes for all agents.
- **Roadmap:** tick `ROADMAP.md` checkboxes in the same PR that completes them; don't tick items you didn't verify in a browser.

Workspace-wide conventions (shared across all of Jerry's repos) live in `AGENTS.md` at the workspace root, one directory above this repository.
