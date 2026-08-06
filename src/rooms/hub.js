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
  interactables: [
    { x: 112, verb: 'read', type: 'text', text: 'MNEMONIC GLYPH: FLUID REALITY. THE TESTING GROUND.' },
    { x: 184, verb: 'inspect', type: 'text', text: 'THE ANTEROOM. CHOOSE YOUR DESCENT.' },
    { x: 256, verb: 'read', type: 'text', text: 'WAKE GLYPH: THE GOLDEN PATH. THE EIDOLON AWAITS.' },
  ],
  exits: { left: 'gym', right: 'gallery' },
};
