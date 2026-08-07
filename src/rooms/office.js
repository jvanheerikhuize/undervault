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
  checkpoints: [],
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
  ],
  exits: { left: 'redroom', right: 'gym' },
};
