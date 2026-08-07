// Room-owned hostiles with committed, readable behaviour. Wardens are the
// machine's soldiers: they patrol a beat, alert on line-of-sight, trade bolts,
// and fall back to cover when fired upon. Fauna are simpler lurkers: a windup
// tell, then a straight committed lunge.
//
// The game scene owns the lifecycle: enemies are rebuilt from room data on
// every room entry, so a retry always faces a pristine room. Uniform enemy
// interface: { x, y, w, h, type, state, dead, hit(dmg), update(dt, player,
// fireBolt, playerFiredRecently), render(ctx) }.

const WARDEN_WALK = 22;
const WARDEN_SEEK = 45;
const WARDEN_SIGHT = 150;
const WARDEN_LOSE = 175;
const WARDEN_AIM_TIME = 0.45;
const WARDEN_COOLDOWN = 1.5;
const WARDEN_COVER_TIME = 1.0;

const FAUNA_SIGHT = 90;
const FAUNA_WINDUP = 0.4;
const FAUNA_LUNGE_DIST = 60;
const FAUNA_LUNGE_TIME = 0.35;
const FAUNA_RECOVER = 0.7;

export function spawnEnemy(def) {
  return def.type === 'warden' ? createWarden(def) : createFauna(def);
}

function createWarden(def) {
  const w = {
    x: def.x, y: def.y, facing: def.facing ?? -1,
    hp: 2, dead: false, state: 'patrol', timer: 0, cooldown: 0,
    patrol: def.patrol ?? [def.x - 40, def.x + 40],
    coverX: def.coverX ?? null,
    w: 12, h: 22,
  };

  // On patrol a Warden only sees what it faces; once alerted it tracks.
  // Blackthorne rules: a player pressed into cover is invisible.
  function sees(player) {
    if (player.state === 'dead' || player.state === 'cover') return false;
    const dx = player.x - w.x;
    if (Math.abs(player.y - w.y) > 6) return false;
    if (Math.abs(dx) > WARDEN_SIGHT) return false;
    if (w.state === 'patrol' && Math.sign(dx) !== w.facing) return false;
    return true;
  }

  return {
    get x() { return w.x; },
    get y() { return w.y; },
    get state() { return w.state; },
    get dead() { return w.dead; },
    w: w.w, h: w.h, type: 'warden',

    hit(dmg) {
      if (w.dead || w.state === 'inCover') return; // tucked behind the pillar
      w.hp -= dmg;
      if (w.hp <= 0) { w.dead = true; w.state = 'down'; return; }
      if (w.state === 'patrol') { w.state = 'alert'; w.timer = 0.2; }
    },

    update(dt, player, fireBolt, playerFiredRecently) {
      if (w.dead) return;
      w.cooldown = Math.max(0, w.cooldown - dt);

      switch (w.state) {
        case 'patrol': {
          w.x += w.facing * WARDEN_WALK * dt;
          if (w.x <= w.patrol[0]) { w.x = w.patrol[0]; w.facing = 1; }
          if (w.x >= w.patrol[1]) { w.x = w.patrol[1]; w.facing = -1; }
          if (sees(player)) { w.state = 'alert'; w.timer = 0.4; }
          break;
        }
        case 'alert': { // the surprise beat before it opens fire
          w.facing = Math.sign(player.x - w.x) || w.facing;
          w.timer -= dt;
          if (w.timer <= 0) w.state = 'track';
          break;
        }
        case 'track': {
          if (player.state === 'dead' || Math.abs(player.x - w.x) > WARDEN_LOSE) {
            w.state = 'patrol';
            break;
          }
          w.facing = Math.sign(player.x - w.x) || w.facing;
          if (playerFiredRecently && w.coverX !== null && Math.abs(w.x - w.coverX) > 4) {
            w.state = 'seekCover';
            break;
          }
          if (player.state === 'cover') break; // holds, waiting you out
          if (w.cooldown <= 0) { w.state = 'aim'; w.timer = WARDEN_AIM_TIME; }
          break;
        }
        case 'aim': { // levelled cannon telegraphs the shot
          w.timer -= dt;
          if (w.timer <= 0) {
            fireBolt({ x: w.x + w.facing * 9, y: w.y - 13, dir: w.facing, fromEnemy: true });
            w.cooldown = WARDEN_COOLDOWN;
            w.state = 'track';
          }
          break;
        }
        case 'seekCover': {
          const dir = Math.sign(w.coverX - w.x);
          w.x += dir * WARDEN_SEEK * dt;
          if (Math.abs(w.x - w.coverX) <= 3) {
            w.x = w.coverX;
            w.state = 'inCover';
            w.timer = WARDEN_COVER_TIME;
          }
          break;
        }
        case 'inCover': {
          w.timer -= dt;
          if (w.timer <= 0) { w.state = 'track'; w.cooldown = 0.3; }
          break;
        }
      }
    },

    render(ctx) {
      if (w.dead) {
        ctx.fillStyle = '#5a4444';
        ctx.fillRect(w.x - w.h / 2, w.y - 4, w.h, 4);
        return;
      }
      ctx.save();
      ctx.globalAlpha = w.state === 'inCover' ? 0.55 : 1;
      ctx.fillStyle = '#7a4a4a';
      ctx.fillRect(w.x - w.w / 2, w.y - w.h, w.w, w.h);
      // visor: dark on patrol, lit amber once it has you
      ctx.fillStyle = w.state === 'patrol' ? '#2a1c1c' : '#ffd27a';
      const vx = w.facing > 0 ? w.x + w.w / 2 - 4 : w.x - w.w / 2 + 1;
      ctx.fillRect(vx, w.y - w.h + 4, 3, 2);
      // arm cannon out whenever it's engaging
      if (w.state === 'aim' || w.state === 'track') {
        ctx.fillStyle = '#4a3434';
        const ax = w.facing > 0 ? w.x + w.w / 2 : w.x - w.w / 2 - 7;
        ctx.fillRect(ax, w.y - 14, 7, 3);
      }
      ctx.restore();
    },
  };
}

function createFauna(def) {
  const f = {
    x: def.x, y: def.y, facing: -1, dead: false,
    state: 'idle', timer: 0, fromX: def.x, toX: def.x,
    range: def.range ?? null, // lunges never leave this span
    w: 14, h: 8,
  };

  return {
    get x() { return f.x; },
    get y() { return f.y; },
    get state() { return f.state; },
    get dead() { return f.dead; },
    w: f.w, h: f.h, type: 'fauna',

    hit() {
      if (!f.dead) { f.dead = true; f.state = 'down'; }
    },

    update(dt, player) {
      if (f.dead) return;
      switch (f.state) {
        case 'idle': {
          if (player.state !== 'dead' && Math.abs(player.y - f.y) < 6 &&
              Math.abs(player.x - f.x) < FAUNA_SIGHT) {
            f.facing = Math.sign(player.x - f.x) || f.facing;
            f.state = 'windup';
            f.timer = FAUNA_WINDUP;
          }
          break;
        }
        case 'windup': {
          f.timer -= dt;
          if (f.timer <= 0) {
            f.fromX = f.x;
            let target = f.x + f.facing * FAUNA_LUNGE_DIST;
            if (f.range) target = Math.max(f.range[0], Math.min(f.range[1], target));
            f.toX = target;
            f.state = 'lunge';
            f.timer = FAUNA_LUNGE_TIME;
          }
          break;
        }
        case 'lunge': { // committed: no steering once launched
          f.timer -= dt;
          const t = Math.max(0, Math.min(1, 1 - f.timer / FAUNA_LUNGE_TIME));
          f.x = f.fromX + (f.toX - f.fromX) * t;
          if (f.timer <= 0) { f.state = 'recover'; f.timer = FAUNA_RECOVER; }
          break;
        }
        case 'recover': {
          f.timer -= dt;
          if (f.timer <= 0) f.state = 'idle';
          break;
        }
      }
    },

    render(ctx) {
      if (f.dead) {
        ctx.fillStyle = '#38443a';
        ctx.fillRect(f.x - 7, f.y - 2, 14, 2);
        return;
      }
      const squat = f.state === 'windup';
      const h = squat ? 5 : f.h;
      ctx.fillStyle = '#4a5a48';
      ctx.fillRect(f.x - f.w / 2, f.y - h, f.w, h);
      // eyes light through the tell and the lunge
      ctx.fillStyle = (f.state === 'windup' || f.state === 'lunge') ? '#d86a5a' : '#222c24';
      const ex = f.facing > 0 ? f.x + f.w / 2 - 3 : f.x - f.w / 2 + 1;
      ctx.fillRect(ex, f.y - h + 1, 2, 2);
    },
  };
}
