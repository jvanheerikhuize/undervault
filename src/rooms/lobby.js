// "The lobby" — the first screen right of the hub, and the first thing the
// golden path says out loud. Nothing here can kill you: no chasm, no crusher,
// no fauna, no warden. The room's only mechanic is that it speaks first.
//
// Three message triggers fire as the player walks in, unasked — the building
// addressing them, not a prop waiting to be read. The props fill in the
// furniture of a place that has been kept ready for someone. The seal at the
// midpoint is the one thing that answers back.
//
// The register is deliberate: institutional, incurious, certain. The room
// never names what it is, and nothing in it explains itself. It only makes
// clear that the arrival was expected and that a seat is open.
//
// Layout, left to right:
//   0–384   one level floor      checkpoint lamp at x=24
//   28      the lights           "they were waiting"
//   152     the call             "you were called"
//   304     the vacancy          the chair, and what it implies

import { WIDTH } from '../engine/video.js';

const FLOOR_Y = 180;

export const lobby = {
  id: 'lobby',
  tileset: 'office',
  spawn: { x: 24, y: FLOOR_Y, facing: 1 },
  // Flat, on purpose. A lobby is a room you cross, not one you survive.
  platforms: [
    { x0: 0, x1: WIDTH, y: FLOOR_Y },
  ],
  crouchZones: [],
  coverZones: [],
  checkpoints: [
    { x: 24, y: FLOOR_Y },
  ],
  crushers: [],
  triggers: [
    { x0: 26, x1: 38, type: 'message', text: 'THE LIGHTS WERE ALREADY ON. THEY WERE WAITING.' },
    { x0: 150, x1: 162, type: 'message', text: 'YOU WERE NOT SENT FOR. YOU WERE CALLED.' },
    { x0: 302, x1: 314, type: 'message', text: 'THE CHAIR IS VACANT. THE VACANCY IS DELIBERATE.' },
  ],
  murals: [
    { x: 64, y: FLOOR_Y - 52, tile: 'wallPanel' },
    { x: 200, y: FLOOR_Y - 56, tile: 'mural' },
    { x: 336, y: FLOOR_Y - 52, tile: 'mural2' },
  ],
  props: [
    { type: 'text', x: 64, y: FLOOR_Y, verb: 'read', text: 'INTAKE LEDGER. ONE LINE LEFT BLANK. IT IS YOURS.' },
    { type: 'text', x: 120, y: FLOOR_Y, verb: 'read', text: 'DIRECTORY: FLOOR 1 OF 1. ALL OTHERS ARE BELOW.' },
    { type: 'glyph', x: 200, y: FLOOR_Y, glow: 0, text: 'THE SEAL WARMS. SOMETHING HAS ACKNOWLEDGED YOU.' },
    { type: 'text', x: 264, y: FLOOR_Y, verb: 'inspect', text: 'THE CLOCK IS CORRECT. IT IS ALWAYS THIS TIME.' },
    { type: 'text', x: 336, y: FLOOR_Y, verb: 'inspect', text: 'THE CHAIR HAS BEEN TURNED TO FACE THE DOOR.' },
  ],
  exits: { left: 'hub', right: 'gallery' },
};
