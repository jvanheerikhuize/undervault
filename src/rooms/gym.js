// "The gym" — Phase 1 movement test room. No hazards, no death: this room
// exists purely to exercise every verb in the movement grammar so a stranger
// can walk through it and judge whether the feel is deliberate.
//
// Layout, left to right:
//   0–140   open floor            walk, run, turn-around
//   140–180 one-tile drop         ledge hang + drop (walk off, or ↓ at edge)
//   180–260 low corridor          crouch (↓ to enter, walk through)
//   260–320 pillar alcove         Blackthorne-style cover (Z to enter/exit)
//   320–384 one-tile climb        ledge climb (walk into it, or ↑ at edge)
//   → right edge                  flip-screen into the gallery

import { WIDTH } from '../engine/video.js';

const UPPER_Y = 180;
const LOWER_Y = 196;

export const gym = {
  id: 'gym',
  spawn: { x: 60, y: UPPER_Y, facing: 1 },
  platforms: [
    { x0: 0, x1: 140, y: UPPER_Y },
    { x0: 140, x1: 320, y: LOWER_Y },
    { x0: 320, x1: WIDTH, y: UPPER_Y },
  ],
  crouchZones: [[180, 260]],
  coverZones: [[280, 316]],
  checkpoints: [],
  crushers: [],
  triggers: [],
  murals: [
    { x: 64, y: UPPER_Y - 48, tile: 'mural' },
    { x: 80, y: UPPER_Y - 48, tile: 'mural2' },
    { x: 208, y: LOWER_Y - 64, tile: 'mural2' },
    { x: 344, y: UPPER_Y - 48, tile: 'mural' },
  ],
  props: [
    { type: 'text', x: 64, y: UPPER_Y, verb: 'read', text: 'AN ANCIENT INSCRIPTION. IT HUMS.' },
    { type: 'lever', x: 104, y: UPPER_Y, on: false, target: 'door1' },
    { type: 'door', id: 'door1', x: 144, y: LOWER_Y, open: false },
    // The door needs a control on both sides. The lever at x=104 is behind it,
    // which is fine when the gym is walked left to right, but the office is now
    // reached from the hub — through here, leftward — and a door you can only
    // open from the far side is a wall.
    { type: 'lever', x: 160, y: LOWER_Y, on: false, target: 'door1' },
    { type: 'text', x: 344, y: UPPER_Y, verb: 'inspect', text: 'A DEAD TERMINAL. NO POWER.' },
  ],
  exits: { left: 'office', right: 'hub' },
};

