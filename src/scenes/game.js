// Phase 0 test room: a walkable rectangle, a lethal pit, pause, and death → restart.
// Real movement grammar replaces this in Phase 1 — this scene only proves the
// loop, input, and scene machine work end to end.

import { WIDTH, HEIGHT } from '../engine/video.js';

const GROUND_Y = 180;
const WALK_SPEED = 60;
const RUN_SPEED = 110;
const PIT = { x: 220, w: 40 };
const SPAWN_X = 40;

// `shared.scenes` is assigned after the factories run, so read it lazily.
export function gameScene(shared) {
  const { input } = shared;
  const player = { x: SPAWN_X, prevX: SPAWN_X, w: 8, h: 20, facing: 1 };
  let paused = false;
  let falling = 0;

  return {
    enter() {
      player.x = SPAWN_X;
      player.prevX = SPAWN_X;
      player.facing = 1;
      paused = false;
      falling = 0;
    },

    update(dt) {
      if (input.pressed.pause) paused = !paused;
      if (paused) return;

      player.prevX = player.x;

      if (falling > 0) {
        falling += dt;
        if (falling > 0.4) shared.scenes.switchTo('death');
        return;
      }

      const speed = input.held.run ? RUN_SPEED : WALK_SPEED;
      if (input.held.left) { player.x -= speed * dt; player.facing = -1; }
      if (input.held.right) { player.x += speed * dt; player.facing = 1; }
      player.x = Math.max(player.w / 2, Math.min(WIDTH - player.w / 2, player.x));

      const overPit = player.x > PIT.x && player.x < PIT.x + PIT.w;
      if (overPit) falling = 0.001;
    },

    render(ctx, alpha) {
      ctx.fillStyle = '#0a0d12';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // ground with a pit gap
      ctx.fillStyle = '#2a3138';
      ctx.fillRect(0, GROUND_Y, PIT.x, HEIGHT - GROUND_Y);
      ctx.fillRect(PIT.x + PIT.w, GROUND_Y, WIDTH - PIT.x - PIT.w, HEIGHT - GROUND_Y);

      // player, render-interpolated between logic steps
      const x = player.prevX + (player.x - player.prevX) * alpha;
      const sink = falling > 0 ? Math.min(falling * 160, 40) : 0;
      ctx.fillStyle = '#c8d3d8';
      ctx.fillRect(Math.round(x - player.w / 2), GROUND_Y - player.h + sink, player.w, player.h);

      ctx.fillStyle = '#5a6a72';
      ctx.font = '8px monospace';
      ctx.fillText('arrows walk · shift runs · mind the gap', 8, 12);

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
