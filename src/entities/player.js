// Committed-animation movement, Flashback-style: once a state starts, it plays
// to completion. Positions live on a half-tile grid; only step/roll/ledge/jump
// motions interpolate between grid points, everything else is a held pose.
//
// Room contract: { platforms: [{x0,x1,y}], crouchZones: [[x0,x1]], coverZones: [[x0,x1]] }
// Platforms are contiguous in x; a y-change at a shared edge is a ledge boundary.
//
// Sprite contract: createPlayer's optional second argument is a sheet loaded
// via engine/spriteSheet.js (see docs/SPRITES.md). States without a matching
// clip fall back to the placeholder rectangle art below, so a partial sheet
// (e.g. only 'idle' and 'walkStep' drawn so far) still renders cleanly.

import { drawSprite } from '../engine/spriteSheet.js';

export const TILE = 16;
export const HALF = TILE / 2;

const WALK_STEP_DIST = HALF;
const WALK_STEP_TIME = 0.18;
const RUN_STEP_DIST = TILE;
const RUN_STEP_TIME = 0.12;
const CROUCH_SPEED = 30;

const TURN_TIME = 0.15;
const STOP_TIME = 0.12;
const CROUCH_ENTER_TIME = 0.12;
const CROUCH_EXIT_TIME = 0.12;
const ROLL_TIME = 0.32;
const ROLL_DIST = TILE * 2;

const JUMP_SQUAT_TIME = 0.1;
const AIRBORNE_TIME = 0.4;
const LANDING_TIME = 0.1;
const STAND_JUMP_DIST = TILE;
const RUN_JUMP_DIST = TILE * 3;

const LEDGE_HANG_ATTACH_TIME = 0.15;
const LEDGE_CLIMB_TIME = 0.35;
const LEDGE_DROP_TIME = 0.3;

const COVER_ENTER_TIME = 0.25;
const COVER_EXIT_TIME = 0.25;

function findPlatform(platforms, x) {
  return platforms.find((p) => x >= p.x0 && x <= p.x1) ?? null;
}

function inZone(zones, x) {
  return zones.some(([x0, x1]) => x >= x0 && x <= x1);
}

// `sheetSource` may be a sheet object (from loadSpriteSheet), null, or a
// zero-arg function returning either — the function form lets callers start
// an async sheet load before the player exists and have it pick up the sheet
// the moment it resolves, without recreating the player.
export function createPlayer(spawn, sheetSource = null) {
  const resolveSheet = () => (typeof sheetSource === 'function' ? sheetSource() : sheetSource);
  const p = {
    x: spawn.x,
    y: spawn.y,
    prevX: spawn.x,
    prevY: spawn.y,
    facing: spawn.facing ?? 1,
    w: 10,
    h: 20,
    state: 'idle',
    timer: 0,
    stateTime: 0,
    // per-state scratch: motion start/end points, flags
    from: { x: spawn.x, y: spawn.y },
    to: { x: spawn.x, y: spawn.y },
    lastRun: false,
  };

  function enter(state, duration = 0) {
    p.state = state;
    p.timer = duration;
    p.stateTime = 0;
  }

  function snapToGround(room) {
    const plat = findPlatform(room.platforms, p.x);
    if (plat) p.y = plat.y;
  }

  function tryStep(room, input, dir, run) {
    const plat = findPlatform(room.platforms, p.x);
    if (!plat) return;
    const dist = run ? RUN_STEP_DIST : WALK_STEP_DIST;
    const nextX = p.x + dir * dist;
    const clampedNextX = Math.max(0, Math.min(3840, nextX));
    const targetPlat = findPlatform(room.platforms, clampedNextX);

    if (targetPlat && targetPlat.y === plat.y) {
      p.from.x = p.x; p.from.y = p.y;
      p.to.x = clampedNextX; p.to.y = plat.y;
      enter(run ? 'runStep' : 'walkStep', run ? RUN_STEP_TIME : WALK_STEP_TIME);
      p.lastRun = run;
      return;
    }

    // Crossing a ledge boundary: stop exactly at the edge and wait for a
    // deliberate up/down commitment rather than sliding into the gap.
    const edgeX = dir > 0 ? plat.x1 : plat.x0;
    if (Math.abs(p.x - edgeX) < 0.5) {
      const beyond = findPlatform(room.platforms, edgeX + dir * 1);
      if (beyond && beyond.y > plat.y && input.held.down) {
        p.from.x = p.x; p.from.y = p.y;
        p.to.x = edgeX; p.to.y = plat.y;
        p.ledgeTarget = beyond;
        p.ledgeDir = dir;
        enter('ledgeHang', LEDGE_HANG_ATTACH_TIME);
        return;
      }
      if (beyond && beyond.y < plat.y && input.held.up) {
        p.from.x = p.x; p.from.y = p.y;
        p.to.x = edgeX + dir * WALK_STEP_DIST * 2;
        p.to.y = beyond.y;
        enter('ledgeClimb', LEDGE_CLIMB_TIME);
        return;
      }
      // careful step-off: no commitment offered, hold position at the edge
      enter('idle');
      return;
    }
    p.x = edgeX;
    enter('idle');
  }

  function startRoll(dir) {
    p.from.x = p.x; p.from.y = p.y;
    p.to.x = p.x + dir * ROLL_DIST;
    p.to.y = p.y;
    enter('roll', ROLL_TIME);
  }

  function startJump(room, dir, running) {
    const dist = running ? RUN_JUMP_DIST : STAND_JUMP_DIST;
    p.from.x = p.x; p.from.y = p.y;
    const targetX = p.x + dir * dist;
    const plat = findPlatform(room.platforms, targetX) ?? findPlatform(room.platforms, p.x);
    p.to.x = targetX;
    p.to.y = plat.y;
    enter('jumpSquat', JUMP_SQUAT_TIME);
  }

  function update(dt, input, room) {
    p.prevX = p.x;
    p.prevY = p.y;
    p.stateTime += dt;

    const dir = input.held.left ? -1 : input.held.right ? 1 : 0;
    const run = !!input.held.run;

    switch (p.state) {
      case 'idle':
      case 'stopping': {
        if (p.state === 'stopping') {
          p.timer -= dt;
          if (p.timer > 0) break;
          p.state = 'idle';
        }
        const inCover = inZone(room.coverZones, p.x);
        const inCrouch = inZone(room.crouchZones, p.x);

        if (input.pressed.roll) { startRoll(dir || p.facing); break; }
        if (inCover && input.pressed.use) { enter('coverEnter', COVER_ENTER_TIME); break; }
        if (input.held.down && !inCover) { enter('crouchEnter', CROUCH_ENTER_TIME); break; }
        if (input.pressed.up || (input.held.up && !dir)) {
          const atClimb = findPlatform(room.platforms, p.x) &&
            (input.held.up && p.state === 'idle');
          if (atClimb && !inCover) { startJump(room, p.facing, false); break; }
        }
        if (dir && !inCrouch) {
          if (dir !== p.facing) { enter('turn', TURN_TIME); p.pendingDir = dir; break; }
          tryStep(room, input, dir, run);
        }
        break;
      }

      case 'turn': {
        p.timer -= dt;
        if (p.timer <= 0) {
          p.facing = p.pendingDir ?? -p.facing;
          enter('idle');
        }
        break;
      }

      case 'walkStep':
      case 'runStep': {
        p.timer -= dt;
        const total = p.state === 'runStep' ? RUN_STEP_TIME : WALK_STEP_TIME;
        const t = Math.min(1, 1 - p.timer / total);
        p.x = p.from.x + (p.to.x - p.from.x) * t;
        p.y = p.from.y + (p.to.y - p.from.y) * t;
        if (p.timer <= 0) {
          p.x = p.to.x; p.y = p.to.y;
          const nextDir = input.held.left ? -1 : input.held.right ? 1 : 0;
          if (nextDir === p.facing) {
            tryStep(room, input, nextDir, !!input.held.run);
          } else {
            enter('stopping', STOP_TIME);
          }
        }
        break;
      }

      case 'crouchEnter': {
        p.timer -= dt;
        if (p.timer <= 0) enter('crouch');
        break;
      }
      case 'crouch': {
        if (!input.held.down) { enter('crouchExit', CROUCH_EXIT_TIME); break; }
        if (input.pressed.roll) { startRoll(dir || p.facing); break; }
        if (dir) {
          if (dir !== p.facing) p.facing = dir;
          const plat = findPlatform(room.platforms, p.x);
          const nextX = Math.max(0, p.x + dir * CROUCH_SPEED * dt);
          const targetPlat = findPlatform(room.platforms, nextX);
          if (targetPlat && targetPlat.y === plat.y) { p.x = nextX; p.y = plat.y; }
        }
        break;
      }
      case 'crouchExit': {
        p.timer -= dt;
        if (p.timer <= 0) enter('idle');
        break;
      }

      case 'roll': {
        p.timer -= dt;
        const t = Math.min(1, 1 - p.timer / ROLL_TIME);
        p.x = p.from.x + (p.to.x - p.from.x) * t;
        p.y = p.from.y;
        if (p.timer <= 0) {
          p.x = p.to.x;
          snapToGround(room);
          enter(input.held.down ? 'crouchEnter' : 'idle', input.held.down ? CROUCH_ENTER_TIME : 0);
        }
        break;
      }

      case 'jumpSquat': {
        p.timer -= dt;
        if (p.timer <= 0) enter('airborne', AIRBORNE_TIME);
        break;
      }
      case 'airborne': {
        p.timer -= dt;
        const t = Math.min(1, 1 - p.timer / AIRBORNE_TIME);
        p.x = p.from.x + (p.to.x - p.from.x) * t;
        p.y = p.from.y + (p.to.y - p.from.y) * t - Math.sin(t * Math.PI) * TILE;
        if (p.timer <= 0) {
          p.x = p.to.x; p.y = p.to.y;
          enter('landing', LANDING_TIME);
        }
        break;
      }
      case 'landing': {
        p.timer -= dt;
        if (p.timer <= 0) enter('idle');
        break;
      }

      case 'ledgeHang': {
        p.timer -= dt;
        if (p.timer > 0) break;
        if (input.pressed.up) { enter('idle'); break; }
        if (input.pressed.down || input.held.down) {
          const beyond = p.ledgeTarget;
          p.from.x = p.x; p.from.y = p.y;
          p.to.x = p.x + p.ledgeDir * WALK_STEP_DIST * 2;
          p.to.y = beyond.y;
          enter('ledgeDrop', LEDGE_DROP_TIME);
        }
        break;
      }
      case 'ledgeDrop': {
        p.timer -= dt;
        const t = Math.min(1, 1 - p.timer / LEDGE_DROP_TIME);
        p.x = p.from.x + (p.to.x - p.from.x) * t;
        p.y = p.from.y + (p.to.y - p.from.y) * t;
        if (p.timer <= 0) { p.x = p.to.x; p.y = p.to.y; enter('idle'); }
        break;
      }
      case 'ledgeClimb': {
        p.timer -= dt;
        const t = Math.min(1, 1 - p.timer / LEDGE_CLIMB_TIME);
        p.x = p.from.x + (p.to.x - p.from.x) * t;
        p.y = p.from.y + (p.to.y - p.from.y) * t;
        if (p.timer <= 0) { p.x = p.to.x; p.y = p.to.y; enter('idle'); }
        break;
      }

      case 'coverEnter': {
        p.timer -= dt;
        if (p.timer <= 0) enter('cover');
        break;
      }
      case 'cover': {
        if (!inZone(room.coverZones, p.x) || input.held.down) { enter('coverExit', COVER_EXIT_TIME); break; }
        if (dir) {
          const plat = findPlatform(room.platforms, p.x);
          const nextX = p.x + dir * CROUCH_SPEED * dt;
          if (inZone(room.coverZones, nextX)) { p.x = nextX; p.facing = dir; p.y = plat.y; }
        }
        break;
      }
      case 'coverExit': {
        p.timer -= dt;
        if (p.timer <= 0) enter('idle');
        break;
      }

      default:
        enter('idle');
    }
  }

  return {
    get x() { return p.x; },
    get y() { return p.y; },
    get state() { return p.state; },
    get facing() { return p.facing; },
    w: p.w,
    h: p.h,
    update(dt, input, room) { update(dt, input, room); },
    interpolated(alpha) {
      return {
        x: p.prevX + (p.x - p.prevX) * alpha,
        y: p.prevY + (p.y - p.prevY) * alpha,
      };
    },
    render(ctx, alpha) {
      renderPlayer(ctx, p, alpha, resolveSheet());
    },
  };
}

function renderPlayer(ctx, p, alpha, spriteSheet) {
  const x = Math.round(p.prevX + (p.x - p.prevX) * alpha);
  const y = Math.round(p.prevY + (p.y - p.prevY) * alpha);
  const inBackground = p.state === 'coverEnter' || p.state === 'cover' || p.state === 'coverExit';
  const crouched = p.state.startsWith('crouch') || p.state === 'roll';

  if (spriteSheet) {
    ctx.save();
    ctx.globalAlpha = inBackground ? 0.55 : 1;
    const drew = drawSprite(ctx, spriteSheet, p.state, p.stateTime, x, y, p.facing);
    ctx.restore();
    if (drew) return;
  }

  ctx.save();
  ctx.globalAlpha = inBackground ? 0.55 : 1;
  ctx.fillStyle = '#c8d3d8';

  const bodyH = crouched ? p.h * 0.6 : p.h;
  const bodyY = y - bodyH;

  if (p.state === 'ledgeHang' || p.state === 'ledgeDrop') {
    // arms-up hanging pose
    ctx.fillRect(x - p.w / 2, bodyY - 6, p.w, bodyH);
    ctx.fillRect(x - p.w / 2 - 2, bodyY - 8, 3, 6);
    ctx.fillRect(x + p.w / 2 - 1, bodyY - 8, 3, 6);
  } else if (p.state === 'airborne' || p.state === 'jumpSquat') {
    ctx.fillRect(x - p.w / 2, bodyY, p.w, bodyH * 0.9);
  } else {
    ctx.fillRect(x - p.w / 2, bodyY, p.w, bodyH);
  }

  // facing tick
  ctx.fillStyle = '#0a0d12';
  const tickX = p.facing > 0 ? x + p.w / 2 - 3 : x - p.w / 2;
  ctx.fillRect(tickX, bodyY + 3, 3, 3);

  // stride line during steps, for a sense of gait
  if (p.state === 'walkStep' || p.state === 'runStep') {
    ctx.strokeStyle = '#5a6a72';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - p.facing * 6, y + 4);
    ctx.stroke();
  }

  ctx.restore();
}
