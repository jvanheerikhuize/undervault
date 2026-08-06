// Tile-set loader: a PNG strip of uniform tiles plus a JSON manifest mapping
// tile names to indices. Same best-effort contract as spriteSheet.js — if
// either file 404s, load() rejects and callers keep their flat-rect fallback.

export async function loadTileSet(imagePath, manifestPath) {
  const [image, manifest] = await Promise.all([
    loadImage(imagePath),
    loadManifest(manifestPath),
  ]);
  return { image, tileW: manifest.tileW, tileH: manifest.tileH, tiles: manifest.tiles };
}

function loadImage(path) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`failed to load tile image: ${path}`));
    img.src = path;
  });
}

async function loadManifest(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`failed to load tile manifest: ${path}`);
  return res.json();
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
