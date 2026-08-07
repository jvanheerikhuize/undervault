// Playtest probe for the office's combat range. The office is the test
// environment, two screens LEFT of the hub through the gym, so the player
// enters at its right edge and the range reads right to left: loot the
// Cane-Arc from the corpse on the entry ledge, arm it, drop into the sunken
// stretch, meet the fauna in the middle, then duel the warden on the far end.
// Shoots a screenshot after each beat so pacing can be judged headlessly.
//
//   PORT=8131 OUT=/tmp/shots node probe_combat.js
//
// From a worktree, where node_modules lives only in the main checkout:
//   NODE_PATH=/path/to/undervault/tools/probe/node_modules node probe_combat.js

const puppeteer = require('puppeteer');
const { createHarness, wait } = require('./harness.js');

const PORT = process.env.PORT || 8131;
const OUT = process.env.OUT || __dirname;

(async () => {
  const browser = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 768, height: 480 });

  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });

  await page.goto(`http://localhost:${PORT}/index.html`);
  await wait(900);

  const { shot, tap, hold, probe, walkTo } = createHarness(page, { out: OUT, prefix: 'combat' });

  // The screenshots cannot tell a wounded enemy from a fresh one, so read the
  // roster out of the game at each beat that is supposed to change it.
  const roster = async (label) => {
    const state = await probe();
    if (!state.enemies) { console.log(`  ${label}: not in a room (${state.scene})`); return; }
    console.log(`  ${label}: hp=${state.hp} ${state.state}${state.armed ? ' armed' : ''} bolts=${state.bolts} ${state.enemies
      .map((e) => `${e.type}@${e.x} ${e.dead ? 'down' : e.state}`).join(', ')}`);
  };

  console.log('title -> hub');
  await tap('KeyZ');
  await wait(400);
  await shot('01_hub');

  // One hold does not cross a screen at the real walk speed, so run at the
  // edge until the probe reports the room actually flipped.
  const goto = async (id, tries = 10) => {
    for (let i = 0; i < tries; i += 1) {
      if ((await probe()).room === id) break;
      await hold('ArrowLeft', 1200, 'ShiftLeft');
      await wait(400);
    }
    console.log(`  in ${(await probe()).room} (wanted ${id})`);
  };

  console.log('hub -> gym');
  await goto('gym');

  // The gym's door at x=144 is shut, and its far lever is behind it. Pull the
  // near one first, or the office is unreachable from this side.
  console.log('open the gym door from the near side');
  await walkTo(160);
  await tap('KeyZ');
  await wait(400);
  await shot('01b_gym_door');

  console.log('gym -> office');
  await goto('office');
  await shot('02_office_entry');

  console.log('approach the corpse on the entry ledge');
  await walkTo(340);
  await shot('03_corpse_prompt');

  console.log('loot the Cane-Arc');
  await tap('KeyZ');
  await wait(400);
  await shot('04_looted');
  console.log(`  carrying the Cane-Arc: ${(await probe()).carrying}`);

  console.log('arm the Cane-Arc');
  await tap('KeyX');
  await wait(500);
  await shot('05_armed');

  // Holster before travelling: the draw locks movement, and the sunken
  // stretch between the corpse and the fauna is meant to be a breather.
  console.log('holster, cross the sunken stretch');
  await tap('ArrowDown');
  await wait(400);
  await walkTo(260);
  await shot('06_sunken');

  // Climb out of the sunken stretch first — bolts fly level with the player, so
  // firing on the fauna from a tier below sends every shot under it — and get
  // behind the pillar before drawing. The warden can already see this far.
  // Engage from just outside the pillar zone at [168,196]: inside it, Z takes
  // cover instead of raising the shield, and a player in cover cannot shoot.
  // The pillar is there for a human who wants to break the warden's line — the
  // probe's job is to prove the guns work, so it stays out in the open.
  console.log('meet the fauna');
  await walkTo(198);
  await tap('KeyX');
  await wait(600);
  await shot('07_fauna');

  console.log('fire on the fauna');
  for (let i = 0; i < 4; i += 1) {
    await tap('KeyX');
    await wait(150);
    await roster(`shot ${i + 1}`);
    await wait(300);
  }
  await shot('08_fauna_engaged');
  await roster('after the fauna volley');

  // The warden opens up from across the tier the moment the player is up here,
  // so the duel is fought from the pillar rather than in the open.
  console.log('duel the warden');
  await walkTo(198);
  await shot('09_warden_alert');
  for (let i = 0; i < 6; i += 1) {
    await tap('KeyX');
    await wait(150);
    await roster(`warden shot ${i + 1}`);
    await wait(350);
  }
  await shot('10_warden_duel');
  await roster('after the warden volley');

  console.log(JSON.stringify(await probe()));
  await browser.close();
  console.log(errors.length ? `\nPAGE ERRORS:\n${errors.join('\n')}` : '\nno page errors');
})();
