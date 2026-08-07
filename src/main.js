import { createVideo } from './engine/video.js';
import { startLoop } from './engine/loop.js';
import { createInput } from './engine/input.js';
import { createScenes } from './engine/scenes.js';
import { createDebug } from './engine/debug.js';
import { titleScene } from './scenes/title.js';
import { gameScene } from './scenes/game.js';
import { deathScene } from './scenes/death.js';
import { interludeScene } from './scenes/interlude.js';

const { ctx } = createVideo('screen');
const input = createInput();

const shared = { input, scenes: null };
const scenes = createScenes({
  title: titleScene(shared),
  game: gameScene(shared),
  death: deathScene(shared),
  interlude: interludeScene(shared),
});
shared.scenes = scenes;
scenes.switchTo('title');

// Hook for the headless probes in tools/probe. Read-only, and null in every
// scene that does not offer a snapshot, so nothing in the game depends on it.
window.__uvProbe = () => ({ scene: scenes.name, ...(scenes.probe() ?? {}) });

// startLoop returns its stats object synchronously; callbacks first fire on the
// next animation frame, by which time debug below is assigned.
let debug;
const stats = startLoop({
  update(dt) {
    input.poll();
    debug.update();
    scenes.update(dt);
    input.endStep();
  },
  render(alpha) {
    scenes.render(ctx, alpha);
    debug.render(ctx);
  },
});
debug = createDebug({ input, scenes, stats });
