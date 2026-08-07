import { WIDTH } from '../engine/video.js';

const GROUND = 196;

export const hub = {
  id: 'hub',
  tileset: 'gym',
  spawn: { x: WIDTH / 2, y: GROUND, facing: 1 },
  platforms: [
    { x0: 0, x1: WIDTH, y: GROUND },
  ],
  crouchZones: [],
  coverZones: [],
  checkpoints: [],
  crushers: [],
  triggers: [],
  murals: [
    { x: WIDTH / 2 - 80, y: GROUND - 48, tile: 'mural' }, // The M (Mnemonic)
    { x: WIDTH / 2 - 8, y: GROUND - 48, tile: 'wallPanel' }, // Central Terminal
    { x: WIDTH / 2 + 64, y: GROUND - 48, tile: 'mural2' }, // The W (Wake)
  ],
  props: [
    { type: 'text', x: 112, y: GROUND, verb: 'read', text: 'MNEMONIC GLYPH: FLUID REALITY. THE TESTING GROUND.' },
    { type: 'text', x: 184, y: GROUND, verb: 'inspect', text: 'THE ANTEROOM. CHOOSE YOUR DESCENT.' },
    { type: 'text', x: 256, y: GROUND, verb: 'read', text: 'WAKE GLYPH: THE GOLDEN PATH. THE CHOIR AWAITS.' },
  ],
  exits: { left: 'gym', right: 'gallery' },
};
