// Rooms are plain data. The game scene deep-clones one on entry, so a retry
// always reads a pristine copy and definitions here stay untouched.
//
// The graph is three screens wide and the hub is the fork:
//
//   test ← hub → lobby
//
// Left of the hub is the test range: every mechanic is staged there first.
// Right of the hub is validated content only — the lobby is the golden path.
//
// A room carries:
//   platforms    left-to-right, non-overlapping; `y` is the walkable surface.
//                y >= HEIGHT is the void — the renderer draws nothing and a
//                player who lands there dies.
//   crouchZones  [x0, x1] spans with a low overhang. Keep them strictly inside
//                one platform: a crouched player cannot ledge-climb, so a zone
//                overlapping a step is a soft-lock.
//   coverZones   [x0, x1] spans with a pillar. Opt-in with Z, so no such risk.
//   checkpoints  respawn lamps; touching one lights it.
//   triggers     x-spans that fire once ('message' is the only kind left).
//   murals, props, enemies, exits
import { WIDTH } from './engine.js';

const UPPER = 180;
const LOWER = 196;
export const DEEP = 320; // below the screen: the pit floor, and lethal

// The test range, left of the hub. One screen, authored right-to-left, and it
// demonstrates each mechanic exactly once: arm, crouch, hang/climb, cover,
// fauna, warden, lever/door, run-jump over a chasm.
//
//   300–384 UPPER  entry ledge — wall text, checkpoint lamp, the corpse
//   244–300 LOWER  sunken crouch corridor, second lamp at its mouth
//   140–244 UPPER  the duel: lever, cover pillar, fauna, warden
//   116–140 DEEP   the chasm — a running jump clears it, a standing one doesn't
//     0–116 UPPER  the far side: the sealed door, and the wall behind it
const test = {
  id: 'test',
  tileset: 'gym',
  spawn: { x: WIDTH - 24, y: UPPER, facing: -1 },
  platforms: [
    { x0: 0, x1: 116, y: UPPER },
    { x0: 116, x1: 140, y: DEEP },
    { x0: 140, x1: 244, y: UPPER },
    { x0: 244, x1: 300, y: LOWER },
    { x0: 300, x1: WIDTH, y: UPPER },
  ],
  crouchZones: [[252, 292]],
  coverZones: [[200, 228]],
  checkpoints: [
    { x: 320, y: UPPER },
    { x: 248, y: LOWER },
  ],
  triggers: [],
  murals: [
    { x: 40, y: UPPER - 52, tile: 'mural' },
    { x: 168, y: UPPER - 56, tile: 'wallPanel' },
    { x: 344, y: UPPER - 52, tile: 'mural2' },
  ],
  props: [
    { type: 'text', x: 32, y: UPPER, verb: 'read', text: 'THE RANGE ENDS HERE. THE BUILDING DOES NOT.' },
    { type: 'door', id: 'vault', x: 88, y: UPPER, open: false },
    { type: 'lever', x: 236, y: UPPER, on: false, target: 'vault' },
    { type: 'text', x: 300, y: UPPER, verb: 'read', text: 'TEST RANGE. NOTHING PROVEN HERE IS TRUE ELSEWHERE.' },
    { type: 'corpse', x: 352, y: UPPER, item: 'caneArc', looted: false },
  ],
  enemies: [
    { type: 'fauna', x: 176, y: UPPER, range: [160, 200] },
    { type: 'warden', x: 150, y: UPPER, facing: 1, patrol: [144, 172], coverX: 146 },
  ],
  exits: { right: 'hub' },
};

// The Anteroom. Flat, empty, and the only room with two ways out.
const hub = {
  id: 'hub',
  tileset: 'office',
  spawn: { x: WIDTH / 2, y: LOWER, facing: 1 },
  platforms: [
    { x0: 0, x1: WIDTH, y: LOWER },
  ],
  crouchZones: [],
  coverZones: [],
  checkpoints: [],
  triggers: [],
  murals: [
    { x: WIDTH / 2 - 80, y: LOWER - 48, tile: 'mural' }, // The M (Mnemonic)
    { x: WIDTH / 2 - 8, y: LOWER - 48, tile: 'wallPanel' }, // Central Terminal
    { x: WIDTH / 2 + 64, y: LOWER - 48, tile: 'mural2' }, // The W (Wake)
  ],
  props: [
    { type: 'text', x: 112, y: LOWER, verb: 'read', text: 'MNEMONIC GLYPH: FLUID REALITY. THE TESTING GROUND.' },
    { type: 'text', x: 184, y: LOWER, verb: 'inspect', text: 'THE ANTEROOM. CHOOSE YOUR DESCENT.' },
    { type: 'text', x: 256, y: LOWER, verb: 'read', text: 'WAKE GLYPH: THE GOLDEN PATH. THE CHOIR AWAITS.' },
  ],
  enemies: [],
  exits: { left: 'test', right: 'lobby' },
};

// The lobby — the first screen of the golden path, and the first thing the
// game says out loud. Nothing here can kill you: no chasm, no fauna, no
// warden. The room's only mechanic is that it speaks first.
//
// Three message triggers fire as the player walks in, unasked — the building
// addressing them, not a prop waiting to be read. The register is deliberate:
// institutional, incurious, certain. The room never names what it is. It only
// makes clear that the arrival was expected and that a seat is open.
const lobby = {
  id: 'lobby',
  tileset: 'office',
  spawn: { x: 24, y: UPPER, facing: 1 },
  // Flat, on purpose. A lobby is a room you cross, not one you survive.
  platforms: [
    { x0: 0, x1: WIDTH, y: UPPER },
  ],
  crouchZones: [],
  coverZones: [],
  checkpoints: [
    { x: 24, y: UPPER },
  ],
  triggers: [
    { x0: 26, x1: 38, type: 'message', text: 'THE LIGHTS WERE ALREADY ON. THEY WERE WAITING.' },
    { x0: 150, x1: 162, type: 'message', text: 'YOU WERE NOT SENT FOR. YOU WERE CALLED.' },
    { x0: 302, x1: 314, type: 'message', text: 'THE CHAIR IS VACANT. THE VACANCY IS DELIBERATE.' },
  ],
  murals: [
    { x: 64, y: UPPER - 52, tile: 'wallPanel' },
    { x: 200, y: UPPER - 56, tile: 'mural' },
    { x: 336, y: UPPER - 52, tile: 'mural2' },
  ],
  props: [
    { type: 'text', x: 64, y: UPPER, verb: 'read', text: 'INTAKE LEDGER. ONE LINE LEFT BLANK. IT IS YOURS.' },
    { type: 'text', x: 120, y: UPPER, verb: 'read', text: 'DIRECTORY: FLOOR 1 OF 1. ALL OTHERS ARE BELOW.' },
    { type: 'glyph', x: 200, y: UPPER, glow: 0, text: 'THE SEAL WARMS. SOMETHING HAS ACKNOWLEDGED YOU.' },
    { type: 'text', x: 264, y: UPPER, verb: 'inspect', text: 'THE CLOCK IS CORRECT. IT IS ALWAYS THIS TIME.' },
    { type: 'text', x: 336, y: UPPER, verb: 'inspect', text: 'THE CHAIR HAS BEEN TURNED TO FACE THE DOOR.' },
  ],
  enemies: [],
  exits: { left: 'hub' },
};

export const ROOMS = { test, hub, lobby };
export const START_ROOM = 'hub';
