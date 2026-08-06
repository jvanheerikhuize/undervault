import { WIDTH, HEIGHT } from '../engine/video.js';

// `shared.scenes` is assigned after the factories run, so read it lazily.
export function titleScene(shared) {
  const { input } = shared;
  let time = 0;

  return {
    enter() { time = 0; },
    update(dt) {
      time += dt;
      if (input.pressed.use || input.pressed.fire) shared.scenes.switchTo('game');
    },
    render(ctx) {
      ctx.fillStyle = '#05070a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      ctx.fillStyle = '#c8d3d8';
      ctx.font = '24px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('U N D E R V A U L T', WIDTH / 2, HEIGHT / 2 - 16);

      if (Math.floor(time * 1.5) % 2 === 0) {
        ctx.fillStyle = '#5a6a72';
        ctx.font = '8px monospace';
        ctx.fillText('press Z', WIDTH / 2, HEIGHT / 2 + 24);
      }
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
    },
  };
}
