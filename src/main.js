// Boot: wire video, input, scenes and the loop, then start on the title.

import { createVideo, createInput, createScenes, createDebug, startLoop } from './engine.js';
import { titleScene, gameScene, deathScene } from './game.js';

const { ctx } = createVideo('screen');
const input = createInput();

// Scene factories need the switcher, which needs the scenes — so hand them a
// shared object and fill in `scenes` once it exists.
const shared = { input, scenes: null };
const scenes = createScenes({
  title: titleScene(shared),
  game: gameScene(shared),
  death: deathScene(shared),
});
shared.scenes = scenes;

scenes.switchTo('title');

// Read-only state for the headless probe in tools/probe.
window.__uvProbe = () => ({ scene: scenes.name, ...(scenes.probe() ?? {}) });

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
