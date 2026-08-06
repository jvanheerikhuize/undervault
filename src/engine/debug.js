// Debug overlay, toggled with backtick. Drawn last, over everything.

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
