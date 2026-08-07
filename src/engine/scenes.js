// Minimal scene state machine. A scene is { enter(params), exit, update(dt), render(ctx, alpha) }.

export function createScenes(defs) {
  let current = null;
  let name = null;

  const manager = {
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
  return manager;
}
