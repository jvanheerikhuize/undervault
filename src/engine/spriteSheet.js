// Sprite-sheet loader: a PNG plus a JSON manifest mapping animation-state
// names to frame sequences. See docs/SPRITES.md for the manifest format and
// how state names line up with an entity's FSM states.
//
// Loading is async and best-effort: if either file 404s, load() rejects and
// callers fall back to placeholder rendering rather than crashing the game.

export async function loadSpriteSheet(imagePath, manifestPath) {
  const [image, manifest] = await Promise.all([
    loadImage(imagePath),
    loadManifest(manifestPath),
  ]);
  return { image, frameW: manifest.frameW, frameH: manifest.frameH, anchor: manifest.anchor ?? { x: 0.5, y: 1 }, clips: manifest.clips };
}

function loadImage(path) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`failed to load sprite image: ${path}`));
    img.src = path;
  });
}

async function loadManifest(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`failed to load sprite manifest: ${path}`);
  return res.json();
}

// Returns the {sx, sy, sw, sh} source rect for `state` at `timeInState`
// seconds, or null if the sheet has no clip for that state (caller should
// fall back to placeholder art for that state only).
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
