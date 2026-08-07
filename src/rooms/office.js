// "The office" — the test environment. Everything left of the hub is the
// testing branch, and this is where new mechanics get staged before any of
// them are allowed onto the golden path to the right.
//
// It currently holds the combat staging. The player arrives from the gym at
// the RIGHT edge, so the range reads right to left:
//   300–384  upper floor      entry; the corpse at x=340 hands over the Cane-Arc
//   200–300  sunken stretch   crouch and cover, a breather between the two
//   0–200    upper floor      the fauna at x=140 tests melee reach, then the
//                             warden on the far end tests the ranged duel,
//                             fought from the pillar the climb comes up beside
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
  // Both zones stay strictly inside the sunken stretch. A crouch zone is a low
  // ceiling, and one that reaches over the step at x=200 pins the player in a
  // crouch on the exact tile where the climb out has to start — a soft-lock.
  crouchZones: [[212, 250]],
  // The second pillar is the one the range needs. The warden's sight reaches
  // 150px down a flat tier, so a player who climbs out of the sunken stretch is
  // already being shot at while the fauna closes — with nothing to stand behind
  // it is not a duel, it is a crossfire. It sits right beside the climb and
  // clear of the fauna's patrol, so arriving is not the same as being in reach.
  // Cover is opt-in (Z), so unlike a crouch zone it cannot pin anyone.
  coverZones: [[256, 292], [168, 196]],
  checkpoints: [
    { x: 340, y: UPPER_Y },
    { x: 260, y: LOWER_Y },
    // Dying to the warden should cost the duel, not the climb.
    { x: 196, y: UPPER_Y },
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
    { type: 'fauna', x: 140, y: UPPER_Y, range: [108, 160] },
    { type: 'warden', x: 56, y: UPPER_Y, facing: 1, patrol: [20, 92], coverX: 44 },
  ],
  exits: { left: 'redroom', right: 'gym' },
};
