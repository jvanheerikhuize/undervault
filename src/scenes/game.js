// "The gym" — Phase 1 movement test room. No hazards, no death: this room
// exists purely to exercise every verb in the movement grammar so a stranger
// can walk through it and judge whether the feel is deliberate.
//
// Layout, left to right:
//   0–140   open floor            walk, run, turn-around
//   140–180 one-tile drop         ledge hang + drop (↓ to commit)
//   180–260 low corridor          crouch (↓ to enter, walk through)
//   260–320 pillar alcove         Blackthorne-style cover (Z to enter/exit)
//   320–384 one-tile climb        ledge climb (↑ to commit)

import { WIDTH, HEIGHT } from '../engine/video.js';
import { createPlayer } from '../entities/player.js';
import { loadSpriteSheet } from '../engine/spriteSheet.js';

// No art assets exist yet (see docs/SPRITES.md) — this 404s today and the
// catch below leaves spriteSheet null, so the player renders placeholder art.
// Drop marek.png + marek.json in assets/sprites/ and it picks up automatically.
let marekSheet = null;
let marekSheetPromise = null;
function loadMarekSheet() {
  if (!marekSheetPromise) {
    marekSheetPromise = loadSpriteSheet('assets/sprites/marek.png', 'assets/sprites/marek.json')
      .then((sheet) => { marekSheet = sheet; })
      .catch(() => { marekSheet = null; });
  }
  return marekSheetPromise;
}

const UPPER_Y = 180;
const LOWER_Y = 196;
const SPAWN = { x: 40, y: UPPER_Y, facing: 1 };

const ROOM = {
  platforms: [
    { x0: 0, x1: 140, y: UPPER_Y },
    { x0: 140, x1: 320, y: LOWER_Y },
    { x0: 320, x1: WIDTH, y: UPPER_Y },
  ],
  crouchZones: [[180, 260]],
  coverZones: [[280, 316]],
};

// `shared.scenes` is assigned after the factories run, so read it lazily.
export function gameScene(shared) {
  const { input } = shared;
  loadMarekSheet();
  let player = createPlayer(SPAWN, () => marekSheet);
  let paused = false;

  return {
    enter() {
      player = createPlayer(SPAWN, () => marekSheet);
      paused = false;
    },

    update(dt) {
      if (input.pressed.pause) paused = !paused;
      if (paused) return;
      player.update(dt, input, ROOM);
    },

    render(ctx, alpha) {
      ctx.fillStyle = '#0a0d12';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // platform floors and the risers between them
      ctx.fillStyle = '#2a3138';
      for (const plat of ROOM.platforms) {
        ctx.fillRect(plat.x0, plat.y, plat.x1 - plat.x0, HEIGHT - plat.y);
      }
      for (let i = 1; i < ROOM.platforms.length; i++) {
        const prev = ROOM.platforms[i - 1];
        const cur = ROOM.platforms[i];
        if (prev.y !== cur.y) {
          const top = Math.min(prev.y, cur.y);
          const bottom = Math.max(prev.y, cur.y);
          ctx.fillRect(cur.x0 - 2, top, 4, bottom - top);
        }
      }

      // crouch corridor overhang
      ctx.fillStyle = '#1c2126';
      for (const [x0, x1] of ROOM.crouchZones) {
        ctx.fillRect(x0, LOWER_Y - 26, x1 - x0, 10);
      }

      // cover pillar
      ctx.fillStyle = '#3a4048';
      for (const [x0, x1] of ROOM.coverZones) {
        ctx.fillRect(x0, LOWER_Y - 40, x1 - x0, 40);
      }

      player.render(ctx, alpha);

      ctx.fillStyle = '#5a6a72';
      ctx.font = '8px monospace';
      ctx.fillText('arrows move · shift runs · down crouch/hang · up jump/climb · Z use/cover · C roll', 8, 12);

      if (paused) {
        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.fillRect(0, 0, WIDTH, HEIGHT);
        ctx.fillStyle = '#c8d3d8';
        ctx.font = '12px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('PAUSED', WIDTH / 2, HEIGHT / 2);
        ctx.textAlign = 'left';
      }
    },
  };
}
