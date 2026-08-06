import { WIDTH, HEIGHT } from '../engine/video.js';

const RESTART_DELAY = 0.4; // brief beat so the death registers, then instant restart

// `shared.scenes` is assigned after the factories run, so read it lazily.
export function deathScene(shared) {
  const { input } = shared;
  let time = 0;

  return {
    enter() { time = 0; },
    update(dt) {
      time += dt;
      if (time < RESTART_DELAY) return;
      // respawn:true keeps the checkpoint; a fresh title→game start resets it
      if (input.pressed.use || input.pressed.fire || time > 1.2) shared.scenes.switchTo('game', { respawn: true });
    },
    render(ctx) {
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
      ctx.fillStyle = '#6a2a2a';
      ctx.font = '10px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('· · ·', WIDTH / 2, HEIGHT / 2);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
    },
  };
}
