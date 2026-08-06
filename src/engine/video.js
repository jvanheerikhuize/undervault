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
