// "The office" — the test environment. Everything left of the hub is the
// testing branch, and this is where new mechanics get staged before any of
// them are allowed onto the golden path to the right.
//
// It currently holds the combat staging. The player arrives from the gym at
// the RIGHT edge, so the range reads right to left:
//   300–384  upper floor      entry; the corpse at x=340 hands over the Cane-Arc
//   200–300  sunken stretch   crouch and cover, a breather between the two
//   0–200    upper floor      the fauna at x=170 tests melee reach, then the
//                             warden on the far end tests the ranged duel
//
// Checkpoints matter here: dying with none would bounce the player all the way
// back to the hub spawn, so the range has one at the entry ledge and one in
// the sunken stretch, before the shooting starts.

import { WIDTH } from '../engine/video.js';

const UPPER_Y = 180;
const LOWER_Y = 196;

export const office = {
  id: 'office',
  tileset: 'office',
  spawn: { x: 40, y: UPPER_Y, facing: 1 },
  platforms: [
    { x0: 0, x1: 200, y: UPPER_Y },
    { x0: 200, x1: 300, y: LOWER_Y },
    { x0: 300, x1: WIDTH, y: UPPER_Y },
  ],
  crouchZones: [[160, 240]],
  coverZones: [[240, 280]],
  checkpoints: [
    { x: 340, y: UPPER_Y },
    { x: 260, y: LOWER_Y },
  ],
  crushers: [],
  triggers: [],
  murals: [
    { x: 80, y: UPPER_Y - 48, tile: 'mural' },
    { x: 250, y: LOWER_Y - 64, tile: 'wallPanel' },
    { x: 320, y: UPPER_Y - 48, tile: 'mural2' },
  ],
  props: [
    { type: 'text', x: 80, y: UPPER_Y, verb: 'read', text: 'PROTOCOL 8: SEVERANCE IS FINAL.' },
    { type: 'text', x: 250, y: LOWER_Y, verb: 'inspect', text: 'FLUORESCENT HUM. ENDLESS CARPET.' },
    { type: 'corpse', x: 340, y: UPPER_Y, item: 'caneArc', looted: false },
  ],
  enemies: [
    { type: 'fauna', x: 170, y: UPPER_Y, range: [140, 195] },
    { type: 'warden', x: 60, y: UPPER_Y, facing: 1, patrol: [20, 130], coverX: 80 },
  ],
  exits: { left: 'redroom', right: 'gym' },
};
