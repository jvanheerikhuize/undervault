import { WIDTH } from '../engine/video.js';

const UPPER_Y = 180;
const LOWER_Y = 200;

export const redroom = {
  id: 'redroom',
  tileset: 'redroom',
  spawn: { x: 40, y: UPPER_Y, facing: 1 },
  platforms: [
    { x0: 0, x1: 150, y: UPPER_Y },
    { x0: 150, x1: WIDTH, y: LOWER_Y },
  ],
  crouchZones: [],
  coverZones: [[160, 220], [240, 300]], // The curtains?
  checkpoints: [],
  crushers: [],
  triggers: [],
  murals: [
    { x: 100, y: UPPER_Y - 48, tile: 'mural2' },
    { x: 200, y: LOWER_Y - 64, tile: 'wallPanel' },
    { x: 280, y: LOWER_Y - 64, tile: 'mural' },
  ],
  interactables: [
    { x: 100, verb: 'read', type: 'text', text: 'FIRE WALK WITH ME.' },
    { x: 200, verb: 'touch', type: 'text', text: 'THE CURTAINS ARE VELVET. IT IS COLD.' },
  ],
  exits: { right: 'office' },
};
