// Shared driving helpers for the headless probes.
//
// The important one is walkTo. Timed key-holds are a bad way to reach a prop:
// walk speed, acceleration and the frame budget all shift under headless
// Chrome, and a prop only answers within PROP_REACH (14px), so a hold tuned by
// eye lands the player a step past the thing it meant to touch. walkTo instead
// pulses the arrow key and re-reads window.__uvProbe() until the player is
// actually where the room author put the prop.

const path = require('path');

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function createHarness(page, { out, prefix }) {
  const shot = async (name) => {
    await page.screenshot({ path: path.join(out, `${prefix}_${name}.png`) });
    console.log(`  shot: ${prefix}_${name}.png`);
  };

  const tap = async (code, ms = 60) => {
    await page.keyboard.down(code);
    await wait(ms);
    await page.keyboard.up(code);
  };

  const hold = async (code, ms, ...also) => {
    for (const c of also) await page.keyboard.down(c);
    await page.keyboard.down(code);
    await wait(ms);
    await page.keyboard.up(code);
    for (const c of also) await page.keyboard.up(c);
  };

  const probe = () => page.evaluate(() => window.__uvProbe());

  // Pulse toward targetX until within tol, then let momentum settle. Gives up
  // rather than looping forever if the player is walled in or the room flips.
  const walkTo = async (targetX, { tol = 5, pulse = 90, tries = 60 } = {}) => {
    let state = await probe();
    const room = state.room;
    for (let i = 0; i < tries; i += 1) {
      const dx = targetX - state.x;
      if (Math.abs(dx) <= tol) break;
      // Long pulses while far out, short ones on approach, so the last step
      // does not carry the player past a prop on momentum alone.
      const ms = Math.abs(dx) > 40 ? pulse * 3 : Math.abs(dx) > 15 ? pulse : 40;
      await hold(dx > 0 ? 'ArrowRight' : 'ArrowLeft', ms);
      await wait(70);
      state = await probe();
      // Death drops out of the game scene entirely; stop rather than pulse
      // arrows at a scene that has no player.
      if (!state || state.room !== room) {
        console.log(`  ! left ${room} for ${state.room} while walking to ${targetX}`);
        break;
      }
    }
    await wait(120);
    state = await probe();
    console.log(`  at x=${state?.x} (wanted ${targetX}) in ${state.room}`);
    return state;
  };

  // Wait for the player to come to rest. The state machine commits to an
  // animation, so a Z pressed while still stopping is swallowed — every
  // interaction has to wait its turn.
  const settle = async (tries = 25) => {
    let state = await probe();
    for (let i = 0; i < tries; i += 1) {
      if (!state?.state || state.state === 'idle' || state.state === 'crouch') break;
      await wait(60);
      state = await probe();
    }
    return state;
  };

  // Settle, then interact, then give the prompt time to answer.
  const use = async () => {
    await settle();
    await tap('KeyZ');
    await wait(350);
  };

  // Cross screens until the probe reports the room actually flipped. One hold
  // does not span a screen at the real walk speed, so run at the edge and
  // re-check rather than guessing a duration.
  const goto = async (id, dir, tries = 10) => {
    const key = dir === 'left' ? 'ArrowLeft' : 'ArrowRight';
    for (let i = 0; i < tries; i += 1) {
      if ((await probe()).room === id) break;
      await hold(key, 1200, 'ShiftLeft');
      await wait(400);
    }
    const state = await probe();
    console.log(`  in ${state.room} (wanted ${id})`);
    return state;
  };

  return { wait, shot, tap, hold, probe, settle, use, walkTo, goto };
}

module.exports = { createHarness, wait };
