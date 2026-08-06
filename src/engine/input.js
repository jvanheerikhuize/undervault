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
