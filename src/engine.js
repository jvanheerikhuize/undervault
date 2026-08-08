// Engine: everything that is not the game itself — the virtual canvas, the
// fixed-timestep loop, input mapping, the scene switch, the debug overlay, and
// the two asset loaders. No build step: this file is loaded as-is by the
// browser, so keep it dependency-free.

// ── video ───────────────────────────────────────────────────────────────────
// Virtual 384×216 (16:9) canvas, integer-scaled and letterboxed into the window.

export const WIDTH = 384;
export const HEIGHT = 216;

export function createVideo(mountId) {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  document.getElementById(mountId).appendChild(canvas);

  function resize() {
    const scale = Math.max(1, Math.floor(Math.min(
      window.innerWidth / WIDTH,
      window.innerHeight / HEIGHT,
    )));
    canvas.style.width = `${WIDTH * scale}px`;
    canvas.style.height = `${HEIGHT * scale}px`;
  }
  window.addEventListener('resize', resize);
  resize();

  return { canvas, ctx };
}

// ── loop ────────────────────────────────────────────────────────────────────
// Logic at 60 Hz, render interpolated between steps.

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

// ── input ───────────────────────────────────────────────────────────────────
// Action-mapped input: keyboard + first connected gamepad merged into one state.
// `held` is level-triggered; `pressed` is edge-triggered and cleared each step.

const KEY_MAP = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
  ArrowDown: 'down',
  ShiftLeft: 'run',
  ShiftRight: 'run',
  KeyZ: 'use',
  KeyX: 'fire',
  KeyC: 'roll',
  Escape: 'pause',
  Backquote: 'debug',
};

// Standard-mapping gamepad: d-pad + left stick to directions, face buttons to verbs.
const PAD_BUTTONS = {
  0: 'use', // A
  1: 'roll', // B
  2: 'fire', // X
  5: 'run', // RB
  9: 'pause', // start
  12: 'up',
  13: 'down',
  14: 'left',
  15: 'right',
};
const STICK_DEADZONE = 0.5;

export function createInput() {
  const held = {};
  const pressed = {};
  const keyHeld = {};

  window.addEventListener('keydown', (e) => {
    const action = KEY_MAP[e.code];
    if (!action) return;
    e.preventDefault();
    if (!keyHeld[action]) pressed[action] = true;
    keyHeld[action] = true;
  });
  window.addEventListener('keyup', (e) => {
    const action = KEY_MAP[e.code];
    if (action) keyHeld[action] = false;
  });
  window.addEventListener('blur', () => {
    for (const action of Object.keys(keyHeld)) keyHeld[action] = false;
  });

  const padHeld = {};

  // Called once per logic step, before scene updates.
  function poll() {
    const pad = navigator.getGamepads?.()[0];
    if (pad) {
      const down = {};
      for (const [index, action] of Object.entries(PAD_BUTTONS)) {
        if (pad.buttons[index]?.pressed) down[action] = true;
      }
      if (pad.axes[0] < -STICK_DEADZONE) down.left = true;
      if (pad.axes[0] > STICK_DEADZONE) down.right = true;
      if (pad.axes[1] < -STICK_DEADZONE) down.up = true;
      if (pad.axes[1] > STICK_DEADZONE) down.down = true;
      for (const action of new Set([...Object.keys(down), ...Object.keys(padHeld)])) {
        if (down[action] && !padHeld[action]) pressed[action] = true;
        padHeld[action] = !!down[action];
      }
    }
    for (const action of new Set([...Object.keys(keyHeld), ...Object.keys(padHeld)])) {
      held[action] = !!(keyHeld[action] || padHeld[action]);
    }
  }

  function endStep() {
    for (const action of Object.keys(pressed)) pressed[action] = false;
  }

  return { held, pressed, poll, endStep };
}

// ── scenes ──────────────────────────────────────────────────────────────────
// A scene is { enter(params), exit, update(dt), render(ctx, alpha), probe() }.

export function createScenes(defs) {
  let current = null;
  let name = null;

  return {
    get name() { return name; },
    switchTo(next, params) {
      current?.exit?.();
      name = next;
      current = defs[next];
      if (!current) throw new Error(`unknown scene: ${next}`);
      current.enter?.(params);
    },
    update(dt) { current?.update?.(dt); },
    render(ctx, alpha) { current?.render?.(ctx, alpha); },
    probe() { return current?.probe?.() ?? null; },
  };
}

// ── debug overlay ───────────────────────────────────────────────────────────
// Toggled with backtick. Drawn last, over everything.

export function createDebug({ input, scenes, stats }) {
  let visible = false;

  function update() {
    if (input.pressed.debug) visible = !visible;
  }

  function render(ctx) {
    if (!visible) return;
    const heldActions = Object.keys(input.held).filter((a) => input.held[a]).join(' ') || '-';
    const lines = [
      `fps ${stats.fps}  frame ${stats.frameMs.toFixed(1)}ms`,
      `scene ${scenes.name}`,
      `held ${heldActions}`,
    ];
    ctx.save();
    ctx.globalAlpha = 0.75;
    ctx.fillStyle = '#000';
    ctx.fillRect(2, 2, 150, 8 * lines.length + 6);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#7fdc9a';
    ctx.font = '7px monospace';
    ctx.textBaseline = 'top';
    lines.forEach((line, i) => ctx.fillText(line, 6, 6 + i * 8));
    ctx.restore();
  }

  return { update, render };
}

// ── asset loading ───────────────────────────────────────────────────────────
// Both loaders are best-effort: if a file 404s the promise rejects and callers
// fall back to placeholder rendering rather than crashing the game.

function loadImage(path) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`failed to load image: ${path}`));
    img.src = path;
  });
}

async function loadManifest(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`failed to load manifest: ${path}`);
  return res.json();
}

// A sprite sheet is a PNG plus a JSON manifest mapping animation-state names to
// frame sequences: { frameW, frameH, anchor?, clips: { state: { frames, fps?, loop?, row? } } }.
export async function loadSpriteSheet(imagePath, manifestPath) {
  const [image, manifest] = await Promise.all([loadImage(imagePath), loadManifest(manifestPath)]);
  return {
    image,
    frameW: manifest.frameW,
    frameH: manifest.frameH,
    anchor: manifest.anchor ?? { x: 0.5, y: 1 },
    clips: manifest.clips,
  };
}

// Returns the {sx, sy, sw, sh} source rect for `state` at `timeInState`
// seconds, or null if the sheet has no clip for that state.
export function getFrameRect(sheet, state, timeInState) {
  const clip = sheet.clips[state];
  if (!clip) return null;
  const frameCount = clip.frames.length;
  const fps = clip.fps ?? 10;
  let index = Math.floor(timeInState * fps);
  index = clip.loop ? index % frameCount : Math.min(index, frameCount - 1);
  const frame = clip.frames[index];
  return {
    sx: frame * sheet.frameW,
    sy: (clip.row ?? 0) * sheet.frameH,
    sw: sheet.frameW,
    sh: sheet.frameH,
  };
}

// Draws one frame of `state` at `timeInState`, flipped when facing < 0.
// Returns false (and draws nothing) if the sheet has no clip for the state.
export function drawSprite(ctx, sheet, state, timeInState, x, y, facing) {
  const rect = getFrameRect(sheet, state, timeInState);
  if (!rect) return false;

  const dw = sheet.frameW;
  const dh = sheet.frameH;
  const dx = -sheet.anchor.x * dw;
  const dy = -sheet.anchor.y * dh;

  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  if (facing < 0) ctx.scale(-1, 1);
  ctx.drawImage(sheet.image, rect.sx, rect.sy, rect.sw, rect.sh, dx, dy, dw, dh);
  ctx.restore();
  return true;
}

// A tile set is a PNG strip of uniform tiles plus a manifest of name → index.
export async function loadTileSet(imagePath, manifestPath) {
  const [image, manifest] = await Promise.all([loadImage(imagePath), loadManifest(manifestPath)]);
  return { image, tileW: manifest.tileW, tileH: manifest.tileH, tiles: manifest.tiles };
}

// Draws one tile by name at (x, y). Returns false if the set has no such tile.
export function drawTile(ctx, set, name, x, y) {
  const index = set.tiles[name];
  if (index == null) return false;
  ctx.drawImage(
    set.image,
    index * set.tileW, 0, set.tileW, set.tileH,
    Math.round(x), Math.round(y), set.tileW, set.tileH,
  );
  return true;
}

// Fills the rect with the named tile(s), grid-aligned to (x, y) and clipped to
// the rect — callers don't need tile-multiple dimensions. `names` may be one
// name or an array; arrays alternate deterministically to break up repetition.
export function fillTiles(ctx, set, names, x, y, w, h) {
  const list = Array.isArray(names) ? names : [names];
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  const cols = Math.ceil(w / set.tileW);
  const rows = Math.ceil(h / set.tileH);
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const name = list[(col * 7 + row * 3) % list.length];
      drawTile(ctx, set, name, x + col * set.tileW, y + row * set.tileH);
    }
  }
  ctx.restore();
}
