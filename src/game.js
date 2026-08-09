// The scenes: title, the playfield, and the death card — plus the hostiles the
// playfield owns. Everything the player is not lives here: the flip-screen
// camera (one room per screen, no scrolling), checkpoints, positional triggers,
// interactable props, enemies and bolts.
//
// Room lifetime: entering a room deep-clones its definition, so triggers and
// prop state mutate the copy and a restart re-clones a pristine room. Enemies
// are rebuilt from room data on every entry. The checkpoint (room id +
// position) and the held inventory are the only state that survive death; a
// fresh game clears both.

import { WIDTH, HEIGHT, loadSpriteSheet, loadTileSet, drawTile, fillTiles } from './engine.js';
import { createPlayer } from './player.js';
import { ROOMS, START_ROOM, DEEP } from './rooms.js';

// ── enemies ─────────────────────────────────────────────────────────────────
// Room-owned hostiles with committed, readable behaviour. Wardens are the
// machine's soldiers: they patrol a beat, alert on line-of-sight, trade bolts,
// and fall back to cover when fired upon. Fauna are simpler lurkers: a windup
// tell, then a straight committed lunge.
//
// Uniform interface: { x, y, w, h, type, state, dead, hit(dmg),
// update(dt, player, fireBolt, playerFiredRecently), render(ctx) }.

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

function spawnEnemy(def) {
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

// ── assets ──────────────────────────────────────────────────────────────────
// Art is generated by tools/genart.py and committed. Loading stays best-effort:
// if a file is missing, the catch leaves the handle null and rendering falls
// back to placeholder rects.

let marekSheet = null;
let marekSheetPromise = null;
function loadMarekSheet() {
  if (!marekSheetPromise) {
    marekSheetPromise = loadSpriteSheet('assets/sprites/detective.png', 'assets/sprites/detective.json')
      .then((sheet) => { marekSheet = sheet; })
      .catch(() => { marekSheet = null; });
  }
  return marekSheetPromise;
}

const TILES = {};
const TILE_PROMISES = {};

function loadTileSetByName(name) {
  if (!TILE_PROMISES[name]) {
    TILE_PROMISES[name] = loadTileSet(`assets/tiles/${name}.png`, `assets/tiles/${name}.json`)
      .then((set) => { TILES[name] = set; })
      .catch(() => { TILES[name] = null; });
  }
  return TILE_PROMISES[name];
}

// ── room queries ────────────────────────────────────────────────────────────

const TILE = 16;
const EDGE = 2;          // within this many px of a screen edge, flip rooms
const DEAD_BEAT = 0.7;   // beat of stillness on the corpse before the death card
const PROP_REACH = 14;   // how close the use verb reaches
const SHIELD_TIME = 3;   // Another World rules: the wall is temporary

function findPlatform(room, x) {
  return room.platforms.find((p) => x >= p.x0 && x <= p.x1) ?? null;
}

function inZone(zones, x) {
  return zones.some(([x0, x1]) => x >= x0 && x <= x1);
}

// The nearest prop the use verb would act on right now, if any.
function propAt(room, player) {
  return room.props.find(
    (pr) => Math.abs(player.x - pr.x) <= PROP_REACH && Math.abs(player.y - pr.y) < 4,
  ) ?? null;
}

// What Z would do to this prop, phrased for the prompt line. Null means the
// prop is spent (looted corpse, sealed door) and stays silent.
function propPrompt(pr) {
  switch (pr.type) {
    case 'lever': return pr.on ? 'Z reset lever' : 'Z pull lever';
    case 'corpse': return pr.looted ? null : 'Z search';
    case 'glyph': return 'Z study';
    case 'text': return `Z ${pr.verb ?? 'read'}`;
    case 'door': return pr.open ? null : '· sealed ·';
    default: return null;
  }
}

// One short verb hint tied to what the player could actually do right here.
// The static header lists only the always-true keys; everything situational
// surfaces in-world, next to the player.
function contextPrompt(room, player) {
  const s = player.state;
  if (s === 'ledgeHang') return '↓ drop · ↑ back up';
  if (s === 'cover') return 'Z leave cover';
  if (s !== 'idle' && s !== 'stopping') return null;
  if (player.armed) return 'Z shield · ↓ holster';
  const pr = propAt(room, player);
  if (pr) {
    const hint = propPrompt(pr);
    if (hint) return hint;
  }
  if (inZone(room.coverZones, player.x)) return 'Z take cover';
  const plat = findPlatform(room, player.x);
  if (plat) {
    const edgeX = player.facing > 0 ? plat.x1 : plat.x0;
    if (Math.abs(player.x - edgeX) <= TILE) {
      const ahead = findPlatform(room, edgeX + player.facing);
      if (ahead && ahead.y < plat.y) return '↑ climb';
      if (ahead && ahead.y > plat.y) {
        // survivable step down gets the hang hint; a killing depth needs a leap
        return ahead.y - plat.y > TILE * 3 ? '⇧ + ↑ leap' : '↓ hang';
      }
    }
  }
  const nearCrouch = room.crouchZones.some(
    ([x0, x1]) => player.x >= x0 - TILE * 2 && player.x <= x1 + TILE * 2,
  );
  if (nearCrouch) return '↓ crouch';
  return null;
}

// ── room rendering ──────────────────────────────────────────────────────────

// Decor heights derive from the platform under each zone, so zones keep
// working in any room without carrying their own floor level.
function zoneFloorY(room, x0, x1) {
  const plat = findPlatform(room, (x0 + x1) / 2);
  return plat ? plat.y : HEIGHT;
}

function renderRoomTiles(ctx, set, room) {
  for (const { x, y, tile } of room.murals) {
    drawTile(ctx, set, tile, x, y);
  }

  // platform floors: a surface course, then rock fill down to the bottom.
  // DEEP platforms are the void: nothing to draw, the background shows through.
  for (const plat of room.platforms) {
    if (plat.y >= HEIGHT) continue;
    const w = plat.x1 - plat.x0;
    fillTiles(ctx, set, ['floorTop', 'floorTop2'], plat.x0, plat.y, w, set.tileH);
    fillTiles(ctx, set, ['floorFill', 'floorFill2'],
      plat.x0, plat.y + set.tileH, w, HEIGHT - plat.y - set.tileH);
  }
  // risers where neighbouring platforms sit at different heights; against a
  // DEEP neighbour this runs past the screen bottom and reads as a pit wall
  for (let i = 1; i < room.platforms.length; i++) {
    const prev = room.platforms[i - 1];
    const cur = room.platforms[i];
    if (prev.y !== cur.y) {
      const top = Math.min(prev.y, cur.y);
      const bottom = Math.min(Math.max(prev.y, cur.y), HEIGHT);
      fillTiles(ctx, set, 'riser', cur.x0 - 2, top, 4, bottom - top);
    }
  }

  // crouch corridor overhang
  for (const [x0, x1] of room.crouchZones) {
    const fy = zoneFloorY(room, x0, x1);
    fillTiles(ctx, set, 'overhang', x0, fy - 26, x1 - x0, 10);
  }

  // cover pillar: capped course on top, grooved shaft below
  for (const [x0, x1] of room.coverZones) {
    const fy = zoneFloorY(room, x0, x1);
    const w = x1 - x0;
    fillTiles(ctx, set, 'pillarTop', x0, fy - 40, w, set.tileH);
    fillTiles(ctx, set, 'pillar', x0, fy - 40 + set.tileH, w, 40 - set.tileH);
  }
}

function renderRoomFlat(ctx, room) {
  // platform floors and the risers between them
  ctx.fillStyle = '#2a3138';
  for (const plat of room.platforms) {
    if (plat.y >= HEIGHT) continue;
    ctx.fillRect(plat.x0, plat.y, plat.x1 - plat.x0, HEIGHT - plat.y);
  }
  for (let i = 1; i < room.platforms.length; i++) {
    const prev = room.platforms[i - 1];
    const cur = room.platforms[i];
    if (prev.y !== cur.y) {
      const top = Math.min(prev.y, cur.y);
      const bottom = Math.min(Math.max(prev.y, cur.y), HEIGHT);
      ctx.fillRect(cur.x0 - 2, top, 4, bottom - top);
    }
  }

  // crouch corridor overhang
  ctx.fillStyle = '#1c2126';
  for (const [x0, x1] of room.crouchZones) {
    ctx.fillRect(x0, zoneFloorY(room, x0, x1) - 26, x1 - x0, 10);
  }

  // cover pillar
  ctx.fillStyle = '#3a4048';
  for (const [x0, x1] of room.coverZones) {
    ctx.fillRect(x0, zoneFloorY(room, x0, x1) - 40, x1 - x0, 40);
  }
}

// Checkpoint lamps: a post with a lamp head that lights amber once touched.
function renderCheckpoints(ctx, room) {
  for (const cp of room.checkpoints) {
    ctx.fillStyle = '#3a4048';
    ctx.fillRect(cp.x - 1, cp.y - 14, 3, 14);
    ctx.fillStyle = cp.lit ? '#ffd27a' : '#22282e';
    ctx.fillRect(cp.x - 2, cp.y - 18, 5, 4);
    if (cp.lit) {
      ctx.fillStyle = 'rgba(255, 210, 122, 0.12)';
      ctx.fillRect(cp.x - 6, cp.y - 22, 13, 22);
    }
  }
}

function renderProp(ctx, pr) {
  switch (pr.type) {
    case 'lever': {
      ctx.fillStyle = '#3a4048';
      ctx.fillRect(pr.x - 3, pr.y - 4, 6, 4);
      ctx.fillStyle = pr.on ? '#7ac87a' : '#9fb4be';
      const lean = pr.on ? 4 : -4;
      ctx.fillRect(pr.x + lean - 1, pr.y - 12, 2, 8);
      ctx.fillRect(pr.x + lean - 2, pr.y - 14, 4, 3);
      break;
    }
    case 'door': {
      if (pr.open) {
        // just the lintel remains once the slab retracts
        ctx.fillStyle = '#4a545e';
        ctx.fillRect(pr.x - 5, pr.y - 40, 10, 4);
      } else {
        ctx.fillStyle = '#4a545e';
        ctx.fillRect(pr.x - 4, pr.y - 40, 8, 40);
        ctx.fillStyle = '#22282e';
        ctx.fillRect(pr.x - 1, pr.y - 24, 2, 4);
      }
      break;
    }
    case 'corpse': {
      ctx.fillStyle = '#8a97a0';
      ctx.fillRect(pr.x - 9, pr.y - 4, 18, 4);
      if (!pr.looted) {
        ctx.fillStyle = '#ffd27a';
        ctx.fillRect(pr.x + 4, pr.y - 6, 2, 2);
      }
      break;
    }
    case 'text': {
      // a faint wall mark; the words themselves arrive via the message box
      ctx.fillStyle = '#39424a';
      ctx.fillRect(pr.x - 5, pr.y - 16, 10, 12);
      ctx.fillStyle = '#5a6a72';
      ctx.fillRect(pr.x - 3, pr.y - 13, 6, 1);
      ctx.fillRect(pr.x - 3, pr.y - 10, 6, 1);
      ctx.fillRect(pr.x - 3, pr.y - 7, 4, 1);
      break;
    }
    case 'glyph': {
      ctx.fillStyle = '#39424a';
      ctx.fillRect(pr.x - 8, pr.y - 20, 16, 20);
      if (pr.glow > 0) {
        ctx.fillStyle = `rgba(255, 210, 122, ${Math.min(0.35, pr.glow * 0.3)})`;
        ctx.fillRect(pr.x - 10, pr.y - 22, 20, 24);
      }
      ctx.fillStyle = '#5a6a72';
      ctx.fillRect(pr.x - 4, pr.y - 15, 8, 2);
      ctx.fillRect(pr.x - 4, pr.y - 10, 8, 2);
      break;
    }
  }
}

// ── the playfield ───────────────────────────────────────────────────────────
// `shared.scenes` is assigned after the factories run, so read it lazily.

export function gameScene(shared) {
  const { input } = shared;
  loadMarekSheet();
  loadTileSetByName('gym');
  loadTileSetByName('office');

  const startSpawn = () => ({ roomId: START_ROOM, ...ROOMS[START_ROOM].spawn });
  let checkpoint = startSpawn();
  const inventory = new Set();
  let room = structuredClone(ROOMS[START_ROOM]);
  let player = createPlayer(checkpoint, () => marekSheet);
  let enemies = [];
  let bolts = [];
  let shield = null;
  let flash = 0;
  let paused = false;
  let time = 0;
  let shake = 0;
  let lastPlayerShot = -10;
  let activeMessage = null;
  let activeMessageTimer = 0;

  function loadRoom(id) {
    room = structuredClone(ROOMS[id]);
    loadTileSetByName(room.tileset || 'gym');
    room.props ??= [];
    enemies = (room.enemies ?? []).map(spawnEnemy);
    bolts = [];
    shield = null;
    flash = 0;
    lastPlayerShot = -10;
    activeMessage = null;
    activeMessageTimer = 0;
    time = 0;
  }

  function flipTo(id, enterX) {
    loadRoom(id);
    const plat = findPlatform(room, enterX);
    player.place({ x: enterX, y: plat ? plat.y : HEIGHT - 20 });
  }

  // a line the room says on its own; props wait to be asked, this does not
  function fire(tr) {
    if (tr.type === 'message') {
      activeMessage = tr.text;
      activeMessageTimer = tr.hold ?? 3.0;
    }
  }

  function interact(pr) {
    switch (pr.type) {
      case 'lever': {
        pr.on = !pr.on;
        const target = room.props.find((d) => d.type === 'door' && d.id === pr.target);
        if (target) target.open = pr.on;
        break;
      }
      case 'corpse': {
        if (pr.looted) break;
        pr.looted = true;
        if (pr.item) {
          inventory.add(pr.item);
          if (pr.item === 'caneArc') player.setWeapon(true);
        }
        break;
      }
      case 'glyph': {
        pr.glow = 1.5;
        if (pr.text) {
          activeMessage = pr.text;
          activeMessageTimer = 3.0;
        }
        break;
      }
      case 'text': {
        activeMessage = pr.text;
        activeMessageTimer = 3.0;
        break;
      }
    }
  }

  return {
    // Read-only snapshot for the headless probe in tools/probe. Authoring a
    // room means placing props at exact pixel x, and a probe that can only see
    // pixels has to guess how far a timed key-hold travelled; this lets it ask.
    probe() {
      return {
        room: room?.id ?? null,
        x: Math.round(player?.x ?? 0),
        y: Math.round(player?.y ?? 0),
        hp: player?.hp ?? 0,
        carrying: inventory.has('caneArc'),
        // Carrying the Cane-Arc, drawing it and being able to shoot are three
        // different things, and a screenshot shows none of them.
        armed: player?.armed ?? false,
        state: player?.state ?? null,
        message: activeMessage,
        bolts: bolts.length,
        // A probe can only see pixels, and an enemy at 1 hp looks exactly like
        // one at 2. Report the roster so a combat run can assert on it.
        enemies: enemies.map((e) => ({
          type: e.type, x: Math.round(e.x), state: e.state, dead: e.dead,
        })),
      };
    },

    enter(params) {
      // a fresh game resets checkpoint and inventory; a respawn after death
      // keeps both
      if (!params?.respawn) {
        checkpoint = startSpawn();
        inventory.clear();
      }
      loadRoom(checkpoint.roomId);
      player = createPlayer(checkpoint, () => marekSheet);
      player.setWeapon(inventory.has('caneArc'));
      paused = false;
      shake = 0;
    },

    update(dt) {
      if (input.pressed.pause) paused = !paused;
      if (paused) return;
      time += dt;
      shake = Math.max(0, shake - dt);
      flash = Math.max(0, flash - dt);
      if (activeMessageTimer > 0) {
        activeMessageTimer -= dt;
        if (activeMessageTimer <= 0) activeMessage = null;
      }
      player.update(dt, input, room);

      const alive = player.state !== 'dead';

      // flip-screen: crossing a side edge swaps the whole room, no scrolling
      if (alive && player.x >= WIDTH - EDGE && room.exits?.right) {
        flipTo(room.exits.right, EDGE + 2);
        return;
      }
      if (alive && player.x <= EDGE && room.exits?.left) {
        flipTo(room.exits.left, WIDTH - EDGE - 2);
        return;
      }

      if (alive) {
        // the use verb on whatever is in reach (armed Z means shield instead)
        if (player.state === 'idle' && !player.armed && input.pressed.use) {
          const pr = propAt(room, player);
          if (pr) interact(pr);
        }

        // closed doors are walls: push the player back out of the slab
        for (const d of room.props) {
          if (d.type !== 'door' || d.open) continue;
          if (Math.abs(player.y - d.y) <= 24 && Math.abs(player.x - d.x) < 8) {
            player.place({ x: d.x - player.facing * 9, y: player.y });
          }
        }

        for (const shot of player.drainShots()) {
          bolts.push({
            x: player.x + player.facing * 10, y: player.y - 13,
            dir: player.facing, fromEnemy: false, charged: shot.charged,
          });
          lastPlayerShot = time;
        }
        if (player.drainShield()) {
          shield = { x: player.x + player.facing * 12, y: player.y, t: SHIELD_TIME };
        }
        if (shield) {
          shield.t -= dt;
          if (shield.t <= 0) shield = null;
        }

        const firedRecently = time - lastPlayerShot < 1.2;
        for (const e of enemies) {
          e.update(dt, player, (b) => bolts.push(b), firedRecently);
          // fauna kill by contact; a roll ducks under the lunge
          if (e.type === 'fauna' && !e.dead &&
              Math.abs(e.x - player.x) < 10 && Math.abs(e.y - player.y) < 8 &&
              player.state !== 'roll') {
            player.hurt(Math.sign(player.x - e.x) || 1);
          }
        }

        for (const pr of room.props) {
          if (pr.type === 'glyph' && pr.glow > 0) pr.glow -= dt;
        }

        for (const cp of room.checkpoints) {
          if (!cp.lit && Math.abs(player.x - cp.x) < 10 && Math.abs(player.y - cp.y) < 2) {
            cp.lit = true;
            checkpoint = { roomId: room.id, x: cp.x, y: cp.y, facing: player.facing };
          }
        }
        for (const tr of room.triggers) {
          if (!tr.fired && player.x >= tr.x0 && player.x <= tr.x1) {
            tr.fired = true;
            fire(tr);
          }
        }
        if (player.y >= DEEP) {
          player.kill();
        }
      }

      // bolts fly straight; the filter drops whatever connected this frame
      bolts = bolts.filter((b) => {
        b.x += b.dir * (b.fromEnemy ? 110 : b.charged ? 220 : 170) * dt;
        if (b.x < -8 || b.x > WIDTH + 8) return false;
        for (const d of room.props) {
          if (d.type === 'door' && !d.open &&
              Math.abs(b.x - d.x) < 5 && b.y > d.y - 40 && b.y <= d.y) {
            return false;
          }
        }
        if (b.fromEnemy) {
          if (shield && Math.abs(b.x - shield.x) < 5 && b.y > shield.y - 30) return false;
          const dodging = player.state === 'roll' || player.state === 'cover' ||
            player.state === 'coverEnter' || player.state === 'coverExit' ||
            player.state.startsWith('crouch');
          if (player.state !== 'dead' && !dodging &&
              Math.abs(b.x - player.x) < 5 && b.y > player.y - player.h) {
            player.hurt(b.dir);
            return false;
          }
        } else {
          for (const e of enemies) {
            if (e.dead) continue;
            // generous vertical test so low fauna still catch a chest-high bolt
            if (Math.abs(b.x - e.x) < e.w / 2 + 3 &&
                b.y > e.y - Math.max(e.h, 16) - 2 && b.y <= e.y + 2) {
              e.hit(b.charged ? 2 : 1);
              return false;
            }
          }
        }
        return true;
      });

      // hold on the corpse for a beat, then cut to the death card
      if (player.state === 'dead' && player.stateTime > DEAD_BEAT) {
        shared.scenes.switchTo('death');
      }
    },

    render(ctx, alpha) {
      ctx.fillStyle = '#0a0d12';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      ctx.save();
      if (shake > 0) {
        ctx.translate(
          Math.round((Math.random() - 0.5) * 5 * shake),
          Math.round((Math.random() - 0.5) * 5 * shake),
        );
      }

      const tiles = TILES[room.tileset || 'gym'];
      if (tiles) renderRoomTiles(ctx, tiles, room);
      else renderRoomFlat(ctx, room);

      renderCheckpoints(ctx, room);
      for (const pr of room.props) renderProp(ctx, pr);
      for (const e of enemies) e.render(ctx);

      player.render(ctx, alpha);

      for (const b of bolts) {
        ctx.fillStyle = b.fromEnemy ? '#d86a5a' : b.charged ? '#ffd27a' : '#7ac8d8';
        const len = b.charged ? 8 : 5;
        ctx.fillRect(b.x - len / 2, b.y - 1, len, b.charged ? 3 : 2);
      }

      if (shield) {
        const fading = shield.t < 0.8 ? 0.3 + 0.5 * (shield.t / 0.8) : 0.8;
        ctx.fillStyle = `rgba(122, 200, 216, ${fading * 0.55})`;
        ctx.fillRect(shield.x - 1, shield.y - 30, 3, 30);
      }
      ctx.restore();

      if (flash > 0) {
        ctx.fillStyle = `rgba(122, 200, 216, ${flash * 1.5})`;
        ctx.fillRect(0, 0, WIDTH, HEIGHT);
      }

      ctx.fillStyle = '#5a6a72';
      ctx.font = '8px monospace';
      ctx.fillText('←→ move · ⇧ run · C roll · Z use · X arm', 8, 12);

      // hp pips, top right; the Cane-Arc icon underneath once carried
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = i < player.hp ? '#d86a5a' : '#2a3138';
        ctx.fillRect(WIDTH - 42 + i * 12, 8, 8, 4);
      }
      if (inventory.has('caneArc')) {
        ctx.fillStyle = '#9fb4be';
        ctx.fillRect(WIDTH - 42, 18, 6, 2);
        ctx.fillRect(WIDTH - 42, 18, 2, 5);
      }

      const prompt = player.state === 'dead' ? null : contextPrompt(room, player);
      if (prompt) {
        const pos = player.interpolated(alpha);
        const px = Math.max(28, Math.min(WIDTH - 28, Math.round(pos.x)));
        ctx.fillStyle = '#9fb4be';
        ctx.textAlign = 'center';
        ctx.fillText(prompt, px, Math.round(pos.y) - 34);
        ctx.textAlign = 'left';
      }

      if (activeMessage) {
        ctx.fillStyle = 'rgba(10, 13, 18, 0.8)';
        ctx.fillRect(0, HEIGHT - 36, WIDTH, 36);
        ctx.fillStyle = '#fff';
        ctx.textAlign = 'center';
        ctx.font = '10px monospace';
        ctx.fillText(activeMessage, WIDTH / 2, HEIGHT - 14);
        ctx.textAlign = 'left';
      }

      if (paused) {
        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.fillRect(0, 0, WIDTH, HEIGHT);
        ctx.fillStyle = '#c8d3d8';
        ctx.font = '12px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('PAUSED', WIDTH / 2, HEIGHT / 2);
        ctx.textAlign = 'left';
      }
    },
  };
}

// ── title ───────────────────────────────────────────────────────────────────

export function titleScene(shared) {
  const { input } = shared;
  let time = 0;

  return {
    enter() { time = 0; },

    update(dt) {
      time += dt;
      if (input.pressed.use || input.pressed.fire) shared.scenes.switchTo('game');
    },

    render(ctx) {
      ctx.fillStyle = '#05070a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#c8d3d8';
      ctx.font = '24px monospace';
      ctx.fillText('U N D E R V A U L T', WIDTH / 2, HEIGHT / 2 - 16);
      if (Math.floor(time * 1.5) % 2 === 0) {
        ctx.fillStyle = '#5a6a72';
        ctx.font = '8px monospace';
        ctx.fillText('press Z', WIDTH / 2, HEIGHT / 2 + 24);
      }
      ctx.textAlign = 'left';
    },
  };
}

// ── death ───────────────────────────────────────────────────────────────────
// A beat of nothing, then back to the last checkpoint.

const RESTART_DELAY = 0.4;

export function deathScene(shared) {
  const { input } = shared;
  let time = 0;

  return {
    enter() { time = 0; },

    update(dt) {
      time += dt;
      if (time < RESTART_DELAY) return;
      if (input.pressed.use || input.pressed.fire || time > 1.2) {
        shared.scenes.switchTo('game', { respawn: true });
      }
    },

    render(ctx) {
      ctx.fillStyle = '#05070a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#6a2a2a';
      ctx.font = '10px monospace';
      ctx.fillText('· · ·', WIDTH / 2, HEIGHT / 2);
      ctx.textAlign = 'left';
    },
  };
}
