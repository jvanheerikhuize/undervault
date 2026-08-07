// Committed-animation movement, Flashback-style: once a state starts, it plays
// to completion. Positions live on a half-tile grid; only step/roll/ledge/jump
// motions interpolate between grid points, everything else is a held pose.
//
// Input grammar is contextual rather than period-accurate: walking into a rise
// climbs it and walking into a drop hangs from the lip (movement is king);
// Up means climb when a climb is available and jump otherwise; Down means hang
// at a drop edge and crouch elsewhere.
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

// Fall tolerance, Flashback rules: a controlled hang-drop lowers you a body
// length first, so it survives one tile more than landing from a raw jump.
// Anything past these on touchdown is instant death.
const SAFE_DROP_HANG = TILE * 3;
const SAFE_DROP_JUMP = TILE * 2;

const COVER_ENTER_TIME = 0.25;
const COVER_EXIT_TIME = 0.25;

// Health, Blackthorne rules: environmental hazards kill outright, combat
// chips a small hit budget. Invulnerability after a hit keeps a bolt from
// double-counting across frames.
const MAX_HP = 3;
const HURT_TIME = 0.3;
const HURT_KNOCKBACK = TILE;
const INVULN_TIME = 1.2;

// Cane-Arc grammar (Another World pistol): tap fires a bolt, holding past
// CHARGE_TIME primes a heavy shot released on letting go.
const CHARGE_TIME = 0.6;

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
    hp: MAX_HP,
    invuln: 0,
    weapon: false,     // owns the Cane-Arc at all
    armed: false,      // drawn and levelled
    chargeT: 0,
    justDrew: false,      // suppress the release-fire of the draw press itself
    justHolstered: false, // keep the holster ↓ from also meaning hang/crouch
    pendingShots: [],
    pendingShield: false,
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
    
    if (room.props) {
      for (const d of room.props) {
        if (d.type !== 'door' || d.open) continue;
        if ((dir > 0 && p.x <= d.x && clampedNextX > d.x) ||
            (dir < 0 && p.x >= d.x && clampedNextX < d.x)) {
          enter('idle');
          return;
        }
      }
    }

    const targetPlat = findPlatform(room.platforms, clampedNextX);

    if (targetPlat && targetPlat.y === plat.y) {
      p.from.x = p.x; p.from.y = p.y;
      p.to.x = clampedNextX; p.to.y = plat.y;
      enter(run ? 'runStep' : 'walkStep', run ? RUN_STEP_TIME : WALK_STEP_TIME);
      p.lastRun = run;
      return;
    }

    // Ledge boundary ahead. Movement is king: walking into a rise climbs it,
    // walking into a drop hangs from the lip (running clears it in stride) —
    // no modifier key required.
    const edgeX = dir > 0 ? plat.x1 : plat.x0;
    if (Math.abs(p.x - edgeX) < 0.5) {
      const beyond = findPlatform(room.platforms, edgeX + dir * 1);
      if (beyond && beyond.y < plat.y) {
        startLedgeClimb(beyond, dir, edgeX);
        return;
      }
      if (beyond && beyond.y > plat.y) {
        if (run) { startJump(room, dir, true); return; }
        startLedgeHang(beyond, dir, edgeX);
        return;
      }
      enter('idle');
      return;
    }
    p.x = edgeX;
    enter('idle');
  }

  function startLedgeClimb(beyond, dir, edgeX = p.x) {
    p.from.x = p.x; p.from.y = p.y;
    p.to.x = edgeX + dir * WALK_STEP_DIST * 2;
    p.to.y = beyond.y;
    enter('ledgeClimb', LEDGE_CLIMB_TIME);
  }

  function startLedgeHang(beyond, dir, edgeX = p.x) {
    p.x = edgeX;
    p.from.x = edgeX; p.from.y = p.y;
    p.to.x = edgeX; p.to.y = p.y;
    p.ledgeTarget = beyond;
    p.ledgeDir = dir;
    enter('ledgeHang', LEDGE_HANG_ATTACH_TIME);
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
    let targetX = p.x + dir * dist;
    
    if (room.props) {
      for (const d of room.props) {
        if (d.type !== 'door' || d.open) continue;
        if ((dir > 0 && p.x <= d.x && targetX > d.x) ||
            (dir < 0 && p.x >= d.x && targetX < d.x)) {
          targetX = d.x + (dir < 0 ? 4 : -4); // hit the slab and drop short
        }
      }
    }

    const plat = findPlatform(room.platforms, targetX) ?? findPlatform(room.platforms, p.x);
    p.to.x = targetX;
    p.to.y = plat.y;
    enter('jumpSquat', JUMP_SQUAT_TIME);
  }

  function update(dt, input, room) {
    p.prevX = p.x;
    p.prevY = p.y;
    p.stateTime += dt;
    p.invuln = Math.max(0, p.invuln - dt);
    p.justHolstered = false;

    const dir = input.held.left ? -1 : input.held.right ? 1 : 0;
    const run = !!input.held.run && !p.armed; // no sprinting with the weapon out

    // The Cane-Arc rides as an overlay on the grounded states: X draws it,
    // ↓ holsters, and while armed X becomes tap-fire / hold-charge and Z
    // raises the shield instead of taking cover. It never interrupts a
    // committed motion — airborne, rolls, and ledges ignore it entirely.
    const grounded = p.state === 'idle' || p.state === 'stopping' ||
      p.state === 'walkStep' || p.state === 'turn';
    if (p.weapon && grounded) {
      if (!p.armed) {
        if (input.pressed.fire) { p.armed = true; p.justDrew = true; p.chargeT = 0; }
      } else if (input.pressed.down) {
        p.armed = false; p.chargeT = 0; p.justDrew = false; p.justHolstered = true;
      } else {
        if (input.held.fire) {
          if (!p.justDrew) p.chargeT += dt;
        } else if (p.justDrew) {
          p.justDrew = false;
        } else if (p.chargeT > 0) {
          p.pendingShots.push({ charged: p.chargeT >= CHARGE_TIME });
          p.chargeT = 0;
        }
        if (input.pressed.use) p.pendingShield = true;
      }
    }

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

        // What's across the edge the player is facing, if they're near one —
        // drives the contextual meaning of Up (climb vs jump) and Down
        // (hang vs crouch).
        const plat = findPlatform(room.platforms, p.x);
        const edgeX = plat ? (p.facing > 0 ? plat.x1 : plat.x0) : 0;
        const nearEdge = plat && Math.abs(p.x - edgeX) <= TILE;
        const ahead = nearEdge ? findPlatform(room.platforms, edgeX + p.facing * 1) : null;

        if (input.pressed.roll && !p.armed) { startRoll(dir || p.facing); break; }
        if (!p.armed && inCover && input.pressed.use) { enter('coverEnter', COVER_ENTER_TIME); break; }
        if (input.pressed.down && !p.justHolstered && ahead && ahead.y > plat.y) {
          startLedgeHang(ahead, p.facing, edgeX);
          break;
        }
        // A crouch zone is a low ceiling: you can't stand here at all, so
        // walking in (or standing up mid-corridor) folds straight back into
        // a crouch instead of leaving a stranded standing pose that ignores
        // direction input.
        if (inCrouch) { p.armed = false; enter('crouchEnter', CROUCH_ENTER_TIME); break; }
        if (input.held.down && !p.justHolstered && !inCover) { enter('crouchEnter', CROUCH_ENTER_TIME); break; }
        if (input.pressed.up && !p.armed && !inCover && plat) {
          if (ahead && ahead.y < plat.y) startLedgeClimb(ahead, p.facing, edgeX);
          else startJump(room, p.facing, run);
          break;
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
        if (input.pressed.up) p.pendingJump = true;
        p.timer -= dt;
        const total = p.state === 'runStep' ? RUN_STEP_TIME : WALK_STEP_TIME;
        const t = Math.min(1, 1 - p.timer / total);
        p.x = p.from.x + (p.to.x - p.from.x) * t;
        p.y = p.from.y + (p.to.y - p.from.y) * t;
        if (p.timer <= 0) {
          p.x = p.to.x; p.y = p.to.y;
          if (p.pendingJump || input.held.up) {
            p.pendingJump = false;
            startJump(room, p.facing, p.state === 'runStep');
            break;
          }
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

      case 'crouch':
      case 'crouchWalk': {
        // Releasing Down under a low ceiling keeps you crouched; the stand-up
        // only happens once you're clear of the zone.
        if (!input.held.down && !inZone(room.crouchZones, p.x)) {
          enter('crouchExit', CROUCH_EXIT_TIME);
          break;
        }
        if (input.pressed.roll) { startRoll(dir || p.facing); break; }
        // Moving and holding still are distinct states so the sprite system
        // picks an animated shuffle clip instead of the static hold pose.
        if (!dir) {
          if (p.state !== 'crouch') enter('crouch');
          break;
        }
        if (p.state !== 'crouchWalk') { enter('crouchWalk'); break; }
        if (dir !== p.facing) p.facing = dir;
        const plat = findPlatform(room.platforms, p.x);
        const nextX = Math.max(0, p.x + dir * CROUCH_SPEED * dt);
        const targetPlat = findPlatform(room.platforms, nextX);
        if (plat && targetPlat && targetPlat.y === plat.y) { p.x = nextX; p.y = plat.y; }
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

      // Combat hit: a short committed knockback slide, never off a ledge.
      case 'hurt': {
        p.timer -= dt;
        const t = Math.min(1, 1 - p.timer / HURT_TIME);
        const nx = p.from.x + (p.to.x - p.from.x) * t;
        const here = findPlatform(room.platforms, p.x);
        const there = findPlatform(room.platforms, nx);
        if (here && there && there.y === here.y) p.x = nx;
        if (p.timer <= 0) enter('idle');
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
          if (p.to.y - p.from.y > SAFE_DROP_JUMP) enter('dead');
          else enter('landing', LANDING_TIME);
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
        if (input.pressed.up || input.held.up) { enter('idle'); break; }
        // Still moving toward the drop (or pressing down) commits it, so a
        // walk off a ledge flows hang -> drop without a modifier key.
        if (input.pressed.down || input.held.down || dir === p.ledgeDir) {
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
        if (p.timer <= 0) {
          p.x = p.to.x; p.y = p.to.y;
          if (p.to.y - p.from.y > SAFE_DROP_HANG) enter('dead');
          else enter('idle');
        }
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
        if (input.pressed.use || !inZone(room.coverZones, p.x) || input.held.down) {
          enter('coverExit', COVER_EXIT_TIME);
          break;
        }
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

      // Terminal: no input revives him. The scene watches stateTime and cuts
      // to the death card after a beat.
      case 'dead':
        break;

      default:
        enter('idle');
    }
  }

  return {
    get x() { return p.x; },
    get y() { return p.y; },
    get state() { return p.state; },
    get stateTime() { return p.stateTime; },
    get facing() { return p.facing; },
    w: p.w,
    h: p.h,
    update(dt, input, room) { update(dt, input, room); },
    // Hazards call this; landing rules above call enter('dead') themselves.
    kill() {
      if (p.state !== 'dead') enter('dead');
    },
    // Combat damage: knockback away from the hit, brief invulnerability.
    // Running out of budget is the same terminal 'dead' as any hazard.
    hurt(dir) {
      if (p.state === 'dead' || p.invuln > 0) return;
      p.hp -= 1;
      p.invuln = INVULN_TIME;
      if (p.hp <= 0) { enter('dead'); return; }
      p.from.x = p.x; p.from.y = p.y;
      p.to.x = p.x + dir * HURT_KNOCKBACK;
      p.to.y = p.y;
      enter('hurt', HURT_TIME);
    },
    get hp() { return p.hp; },
    get armed() { return p.armed; },
    setWeapon(v) { p.weapon = !!v; },
    // The scene drains fire/shield intents each step and owns the bolts.
    drainShots() { const s = p.pendingShots; p.pendingShots = []; return s; },
    drainShield() { const s = p.pendingShield; p.pendingShield = false; return s; },
    // Teleport for room transitions: clears motion scratch so nothing
    // interpolates across the flip.
    place(pos) {
      p.x = p.prevX = p.from.x = p.to.x = pos.x;
      p.y = p.prevY = p.from.y = p.to.y = pos.y;
      if (pos.facing) p.facing = pos.facing;
      enter('idle');
    },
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

  // invulnerability flicker
  if (p.invuln > 0 && p.state !== 'dead' && Math.floor(p.invuln * 14) % 2 === 0) return;

  if (spriteSheet) {
    ctx.save();
    ctx.globalAlpha = inBackground ? 0.55 : 1;
    const drew = drawSprite(ctx, spriteSheet, p.state, p.stateTime, x, y, p.facing);
    ctx.restore();
    if (drew) { renderArm(ctx, p, x, y); return; }
  }

  ctx.save();
  ctx.globalAlpha = inBackground ? 0.55 : 1;
  ctx.fillStyle = p.state === 'hurt' ? '#e8a0a0' : '#c8d3d8';

  if (p.state === 'dead') {
    // fallen flat along the ground
    ctx.fillRect(x - p.h / 2, y - 4, p.h, 4);
    ctx.restore();
    return;
  }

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
  renderArm(ctx, p, x, y);
}

// Levelled Cane-Arc, drawn over whichever body art rendered. The muzzle
// glow doubles as the charge meter: cool blue building, amber when primed.
function renderArm(ctx, p, x, y) {
  if (!p.armed || p.state === 'dead') return;
  const armY = y - p.h + 7;
  ctx.fillStyle = '#9fb4be';
  const ax = p.facing > 0 ? x + p.w / 2 : x - p.w / 2 - 8;
  ctx.fillRect(ax, armY, 8, 2);
  if (p.chargeT > 0.15) {
    const full = p.chargeT >= CHARGE_TIME;
    ctx.fillStyle = full ? '#ffd27a' : '#7ac8d8';
    const mx = p.facing > 0 ? x + p.w / 2 + 8 : x - p.w / 2 - 11;
    ctx.fillRect(mx, armY - (full ? 2 : 1), 3, full ? 6 : 4);
  }
}
