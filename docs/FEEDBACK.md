# Undervault Feedback & Evaluation Log

*This document is the primary repository for human evaluation of the game's mechanics, aesthetics, and overall feel. As you play test builds, document your thoughts here. The agents (Claude, Antigravity) will read this file when iterating on the design.*

## 1. Mechanics & Feel
*(Document how the controls feel, jump arcs, momentum, interactables, combat, etc.)*

- **Movement (Walk/Run):** 
- **Platforming (Jumps/Ledges):**
- **Interactions:** 

## 2. Aesthetics & Atmosphere
*(Document feedback on palettes, liminal spaces, tile designs, and the overarching mood.)*

- **The Office (Severance Vibe):** 
- **The Red Room (Twin Peaks Vibe):**
- **The Gallery (Production Vibe):**

## 3. Story & Worldbuilding
*(Document feedback on the cryptic text, narrative tone, and world logic.)*

- **Terminal Messages:** 
- **Murals & Glyphs:**

## 4. Open Bugs & Polish Items
- [ ] List any visual bugs or collision issues here.

*Logged from agent playtest, 2026-08-06:*

- [ ] **Office soft-lock:** the crouch zone `[160,240]` overlaps the pit floor boundary at x=200. Idle forces crouch by x-position alone (`player.js` idle case), crouch-walk can't cross a platform-height boundary, and standing is blocked inside the zone — so the office is impassable leftward and the red room unreachable by normal movement. Fix candidates: make `inZone` respect platform height, or shift the zone off the pit.
- [ ] **Roll clips through geometry:** roll sets its destination as `x + dir*ROLL_DIST` ignoring platform boundaries and walls, then `snapToGround` teleports the player onto whatever platform is at the destination x. This is how the office soft-lock is escapable (rolling through the pit wall) — useful accident, real collision hole.
- [ ] **`game.js:348`** calls `findPlatform(...).y` without a null guard — crashes if the player is over a gap when it runs.
- [ ] **Text boxes eat queued input:** while a text box is open, movement inputs are swallowed rather than buffered; dismiss (Z) and movement must be separate presses. Feels sticky during play.
- [ ] **Gym lever layout:** the lever sits behind the door it opens; fine as a puzzle, reads as a bug on first encounter — worth a visual hint.
- [ ] **ROADMAP overstatement:** the Phase 3 tick claims "corpses, terminals" interactable types; only text/lever/trigger types exist in code.
