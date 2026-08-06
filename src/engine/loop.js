// Fixed-timestep game loop: logic at 60 Hz, render interpolated between steps.

const STEP = 1 / 60;
const MAX_FRAME = 0.25; // clamp long frames (tab switch) so we never spiral

export function startLoop({ update, render }) {
  let last = performance.now();
  let accumulator = 0;
  const stats = { fps: 0, frameMs: 0 };
  let fpsCount = 0;
  let fpsTime = 0;

  function frame(now) {
    const start = performance.now();
    let delta = (now - last) / 1000;
    last = now;
    if (delta > MAX_FRAME) delta = MAX_FRAME;

    accumulator += delta;
    while (accumulator >= STEP) {
      update(STEP);
      accumulator -= STEP;
    }
    render(accumulator / STEP);

    stats.frameMs = performance.now() - start;
    fpsCount += 1;
    fpsTime += delta;
    if (fpsTime >= 0.5) {
      stats.fps = Math.round(fpsCount / fpsTime);
      fpsCount = 0;
      fpsTime = 0;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return stats;
}
