// "The gallery" — Phase 2's dangerous room. Every hazard kills instantly and
// teaches by dying: the chasm punishes a careless walk-off, the crusher asks
// for timing, the collapse cuts off retreat, and the machine waits at the end.
//
// Layout, left to right:
//   0–96    entry ledge           checkpoint lamp at x=24
//   96–128  the chasm             bottomless; run-jump clears it, a drop kills
//   128–224 crusher floor         a ram cycles between x=164–196
//   224–256 undermined span       collapses behind you once you cross x≈260
//   272–384 lower stretch         checkpoint at x=300, then the machine takes you

import { WIDTH } from '../engine/video.js';

// Far below the visible screen. Any platform at this depth is a killing fall
// and renders as a black void; the collapse trigger rewrites spans to it.
export const DEEP = 320;

const FLOOR_Y = 180;
const LOW_Y = 196;

export const gallery = {
  id: 'gallery',
  spawn: { x: 24, y: FLOOR_Y, facing: 1 },
  platforms: [
    { x0: 0, x1: 96, y: FLOOR_Y },
    { x0: 96, x1: 128, y: DEEP },
    { x0: 128, x1: 224, y: FLOOR_Y },
    { x0: 224, x1: 256, y: FLOOR_Y },
    { x0: 256, x1: 272, y: FLOOR_Y },
    { x0: 272, x1: WIDTH, y: LOW_Y },
  ],
  crouchZones: [],
  coverZones: [],
  checkpoints: [
    { x: 24, y: FLOOR_Y },
    { x: 300, y: LOW_Y },
  ],
  crushers: [
    { x0: 164, x1: 196, topY: 100, floorY: FLOOR_Y, period: 2.6, offset: 0 },
  ],
  triggers: [
    { x0: 258, x1: 268, type: 'collapse', span: [224, 256] },
    { x0: 344, x1: 360, type: 'interlude' },
  ],
  murals: [
    { x: 48, y: FLOOR_Y - 52, tile: 'mural2' },
    { x: 216, y: FLOOR_Y - 56, tile: 'mural' },
    { x: 312, y: LOW_Y - 56, tile: 'mural2' },
  ],
  props: [
    { type: 'corpse', x: 72, y: FLOOR_Y, item: 'caneArc', looted: false },
    { type: 'text', x: 48, y: FLOOR_Y, verb: 'inspect', text: 'PANEL DEAD. THE STAMPER CYCLES BLINDLY.' },
    { type: 'text', x: 216, y: FLOOR_Y, verb: 'read', text: 'W: WARNING. STRUCTURAL COLLAPSE IMMINENT.' },
    { type: 'text', x: 312, y: LOW_Y, verb: 'inspect', text: 'THE MACHINE AWAITS.' },
  ],
  enemies: [
    { type: 'fauna', x: 140, y: FLOOR_Y, range: [130, 160] },
    { type: 'warden', x: 330, y: LOW_Y, facing: -1, patrol: [290, 370], coverX: 344 },
  ],
  exits: { left: 'hub' },
};
