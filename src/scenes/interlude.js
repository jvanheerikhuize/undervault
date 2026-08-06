// First cinematic interlude: caught by the machine, pulled below. Wordless
// and in-engine — a claw descends from the dark, closes around Marek, and
// drags him through the floor. Skippable with Z/X after the first second;
// either way it ends on the title.

import { WIDTH, HEIGHT } from '../engine/video.js';

const END_TIME = 6;

export function interludeScene(shared) {
  const { input } = shared;
  let t = 0;
  let px = WIDTH / 2;
  let py = 196;

  function clamp(v) { return Math.max(0, Math.min(1, v)); }
  function ease(v) { return v * v * (3 - 2 * v); }

  return {
    enter(params) {
      t = 0;
      px = params?.x ?? WIDTH / 2;
      py = params?.y ?? 196;
    },

    update(dt) {
      t += dt;
      if (t > END_TIME || (t > 1 && (input.pressed.use || input.pressed.fire))) {
        shared.scenes.switchTo('title');
      }
    },

    render(ctx) {
      ctx.fillStyle = '#050608';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      const fadeIn = clamp(t / 0.4);
      const grabT = clamp((t - 0.4) / 1.2);   // claw descends
      const closeT = clamp((t - 1.6) / 0.4);  // prongs close
      const pullT = clamp((t - 2.0) / 1.4);   // dragged below
      const fadeOut = clamp((t - 3.4) / 1.2);

      const dropY = pullT * pullT * 140;
      const clawY = -60 + (py - 54 + 60) * ease(grabT) + dropY;

      ctx.save();
      ctx.globalAlpha = fadeIn;

      // Marek, held
      ctx.fillStyle = '#c8d3d8';
      ctx.fillRect(px - 5, py - 20 + dropY, 10, 20);

      // the machine: cable and claw
      ctx.fillStyle = '#3a4048';
      ctx.fillRect(px - 2, 0, 4, Math.max(0, clawY));
      const spread = 10 - 6 * closeT;
      ctx.fillRect(px - spread - 3, clawY, 3, 16);
      ctx.fillRect(px + spread, clawY, 3, 16);
      ctx.fillRect(px - spread - 3, clawY - 4, spread * 2 + 6, 4);

      // ground band drawn last so he is occluded as he's pulled through it
      ctx.fillStyle = '#2a3138';
      ctx.fillRect(0, py, WIDTH, HEIGHT - py);

      ctx.restore();

      if (t > 1.75 && t < 1.85) {
        ctx.fillStyle = '#e8f0f4';
        ctx.fillRect(0, 0, WIDTH, HEIGHT);
      }

      if (fadeOut > 0) {
        ctx.fillStyle = `rgba(5, 6, 8, ${fadeOut})`;
        ctx.fillRect(0, 0, WIDTH, HEIGHT);
      }
    },
  };
}
