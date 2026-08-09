// One headless probe for the whole game. Serves the repo itself, drives the
// browser through a named scenario, and prints the game's own state at each
// beat so a run can be judged without looking at the screenshots.
//
//   node probe.js               # every scenario
//   node probe.js test lobby    # just these
//
//   PORT=8131 OUT=/tmp/shots node probe.js death
//
// From a worktree, where node_modules lives only in the main checkout:
//   NODE_PATH=/path/to/undervault/tools/probe/node_modules node probe.js
//
// Screenshots are written to OUT (a temp dir by default) and are never checked
// in — they go stale the moment a room moves.

const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');
const puppeteer = require('puppeteer');
const { createHarness, wait } = require('./harness.js');

const ROOT = path.resolve(__dirname, '..', '..');
const PORT = Number(process.env.PORT || 8131);
const OUT = process.env.OUT || path.join(os.tmpdir(), 'undervault-probe');

const TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
};

// A plain static server, because that is all the game is allowed to need.
function serve(port) {
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '') || 'index.html';
    const file = path.join(ROOT, rel);
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404).end('not found');
      return;
    }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] ?? 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => server.listen(port, () => resolve(server)));
}

// ── scenarios ────────────────────────────────────────────────────────────────
// Each takes the harness and drives one slice of the game. Coordinates come
// from src/rooms.js — when a room moves, they move with it.

const scenarios = {
  // Boot to the hub and look at the fork. Cheapest smoke test there is.
  async boot(h) {
    console.log('title -> hub');
    await h.tap('KeyZ');
    await wait(500);
    await h.shot('01_hub');
    await h.walkTo(184);
    await h.tap('KeyZ'); // read the Anteroom sign
    await wait(400);
    await h.shot('02_anteroom_sign');
  },

  // The test range, right to left: loot and arm, crouch through the corridor,
  // take cover, fight both enemies, pull the lever, jump the chasm.
  async test(h, p) {
    await h.tap('KeyZ');
    await wait(500);
    await h.goto('test', 'left');
    await h.shot('01_entry');

    console.log('loot the Cane-Arc from the corpse');
    await h.walkTo(352);
    await h.use();
    console.log(`  carrying: ${(await h.probe()).carrying}`);
    await h.tap('KeyX'); // draw, and stay drawn
    await wait(500);
    await h.shot('02_armed');

    // The warden's bolts run the whole length of the screen at chest height,
    // so the entry ledge is not safe cover — cross armed and do not dawdle.
    console.log('crouch through the sunken corridor');
    await h.hold('ArrowLeft', 900, 'ShiftLeft'); // sprint the exposed ledge
    await h.walkTo(270);
    await h.hold('ArrowDown', 300);
    await h.shot('03_crouch');
    await roster(h, 'crouched');

    // Fight from the fight line one tier up: bolts fly level with the shooter,
    // so a shot from the sunken corridor passes under everything above it.
    // Cover comes afterwards — a player in cover cannot shoot back.
    console.log('engage the fauna and the warden');
    await h.walkTo(240);
    await roster(h, 'in position');
    await h.settle();
    await h.tap('KeyZ'); // armed, so Z raises the shield rather than cover
    await wait(200);
    for (let i = 0; i < 12; i += 1) {
      await h.tap('KeyX');
      await wait(150);
      await roster(h, `shot ${i + 1}`);
      await wait(300);
    }
    await h.shot('04_engaged');

    console.log('take cover behind the pillar');
    await h.tap('ArrowDown'); // holster: armed, Z raises a shield instead
    await wait(400);
    await h.walkTo(214);
    await h.use();
    console.log(`  state: ${(await h.probe()).state}`);
    await h.shot('05_cover');
    await h.use(); // leave cover

    console.log('pull the lever to unseal the door');
    await h.walkTo(236);
    await h.use();
    await h.shot('06_lever');

    // 24px of void: a running jump clears it, a standing one does not. Tap Up
    // repeatedly while running rather than timing one jump — headless walk
    // speed drifts, so the launch point cannot be predicted from a duration.
    console.log('run-jump the chasm');
    await h.walkTo(152);
    await h.settle();
    await p.keyboard.down('ShiftLeft');
    await p.keyboard.down('ArrowLeft');
    let state = await h.probe();
    for (let i = 0; i < 20 && state.room === 'test' && state.x > 110; i += 1) {
      await h.tap('ArrowUp', 80);
      await wait(200);
      state = await h.probe();
    }
    await p.keyboard.up('ArrowLeft');
    await p.keyboard.up('ShiftLeft');
    await wait(600);
    await h.shot('07_after_jump');
    console.log(`  landed at x=${(await h.probe()).x}`);

    console.log('reach the door on the far side');
    await h.walkTo(88);
    await h.shot('08_door');
  },

  // Walk the golden path. The lobby speaks first: three message triggers fire
  // unasked as the player crosses it.
  async lobby(h) {
    await h.tap('KeyZ');
    await wait(500);
    await h.goto('lobby', 'right');
    await wait(600);
    await h.shot('01_arrival');
    for (const [i, x] of [90, 200, 320].entries()) {
      await h.walkTo(x);
      await wait(300);
      await h.shot(`0${i + 2}_x${x}`);
      console.log(`  message: ${(await h.probe()).message ?? '-'}`);
    }
    console.log('touch the glyph');
    await h.walkTo(200);
    await h.tap('KeyZ');
    await wait(400);
    await h.shot('05_glyph');
  },

  // Walk into the chasm without running, die, and come back at a checkpoint.
  async death(h) {
    await h.tap('KeyZ');
    await wait(500);
    await h.goto('test', 'left');
    await h.walkTo(320); // light the entry lamp
    await h.walkTo(150);
    await h.hold('ArrowLeft', 1400);
    await wait(1400);
    console.log(`  scene: ${(await h.probe()).scene}`);
    await h.shot('01_death');
    await h.tap('KeyZ');
    await wait(900);
    const state = await h.probe();
    console.log(`  respawned in ${state.room} at x=${state.x} hp=${state.hp}`);
    await h.shot('02_respawn');
  },
};

// The screenshots cannot tell a wounded enemy from a fresh one, so read the
// roster out of the game at each beat that is supposed to change it.
async function roster(h, label) {
  const s = await h.probe();
  if (!s.enemies) { console.log(`  ${label}: not in a room (${s.scene})`); return; }
  console.log(`  ${label}: ${s.x},${s.y} hp=${s.hp} ${s.state}${s.armed ? ' armed' : ''} bolts=${s.bolts} ${s.enemies
    .map((e) => `${e.type}@${e.x} ${e.dead ? 'down' : e.state}`).join(', ')}`);
}

// ── runner ───────────────────────────────────────────────────────────────────

(async () => {
  const names = process.argv.slice(2).filter((a) => !a.startsWith('-'));
  const run = names.length ? names : Object.keys(scenarios);
  const unknown = run.filter((n) => !scenarios[n]);
  if (unknown.length) {
    console.error(`unknown scenario(s): ${unknown.join(', ')}`);
    console.error(`available: ${Object.keys(scenarios).join(' ')}`);
    process.exit(1);
  }

  fs.mkdirSync(OUT, { recursive: true });
  const server = await serve(PORT);
  const browser = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox'] });
  let failed = false;

  for (const name of run) {
    console.log(`\n=== ${name} ===`);
    const p = await browser.newPage();
    await p.setViewport({ width: 768, height: 480 });

    const errors = [];
    p.on('pageerror', (e) => errors.push(String(e)));
    p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

    await p.goto(`http://localhost:${PORT}/index.html`);
    await wait(900);

    try {
      await scenarios[name](createHarness(p, { out: OUT, prefix: name }), p);
    } catch (e) {
      failed = true;
      console.log(`  ! scenario threw: ${e.message}`);
    }
    console.log(`  final: ${JSON.stringify(await p.evaluate(() => window.__uvProbe()))}`);
    if (errors.length) {
      failed = true;
      console.log(`  PAGE ERRORS:\n    ${errors.join('\n    ')}`);
    } else {
      console.log('  no page errors');
    }
    await p.close();
  }

  await browser.close();
  server.close();
  console.log(`\nshots in ${OUT}`);
  process.exit(failed ? 1 : 0);
})();
