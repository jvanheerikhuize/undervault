// Playtest probe for the gallery's combat staging: loot the Cane-Arc from the
// corpse on the entry ledge, clear the chasm, meet the fauna on the crusher
// floor, then the warden on the lower stretch. Shoots a screenshot after each
// beat so the encounter pacing can be judged without a visible browser.
//
//   node probe_combat.js            # serves nothing; expects a server already up
//   PORT=8129 OUT=/tmp/shots node probe_combat.js
//
// From a worktree, where node_modules lives only in the main checkout:
//   NODE_PATH=/path/to/undervault/tools/probe/node_modules node probe_combat.js

const puppeteer = require('puppeteer');
const path = require('path');

const PORT = process.env.PORT || 8129;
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

  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const shot = async (name) => {
    await page.screenshot({ path: path.join(OUT, `combat_${name}.png`) });
    console.log(`  shot: combat_${name}.png`);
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

  await page.goto(`http://localhost:${PORT}/index.html`);
  await wait(900);

  console.log('title -> hub');
  await tap('KeyZ');
  await wait(400);
  await shot('01_hub');

  // A run carries too much momentum through the transition and lands past the
  // corpse; walk the last stretch so the entry ledge is where we stop.
  console.log('hub -> gallery');
  await hold('ArrowRight', 1500, 'ShiftLeft');
  await wait(400);
  await shot('02_gallery_entry');

  console.log('approach the corpse on the entry ledge');
  await hold('ArrowRight', 1400);
  await wait(300);
  await shot('03_corpse_prompt');

  console.log('loot the Cane-Arc');
  await tap('KeyZ');
  await wait(400);
  await shot('04_looted');

  console.log('arm the Cane-Arc');
  await tap('KeyX');
  await wait(500);
  await shot('05_armed');

  console.log('holster, run-jump the chasm');
  await tap('ArrowDown');
  await wait(400);
  await page.keyboard.down('ShiftLeft');
  await page.keyboard.down('ArrowRight');
  await wait(500);
  await tap('ArrowUp');
  await wait(900);
  await page.keyboard.up('ArrowRight');
  await page.keyboard.up('ShiftLeft');
  await wait(300);
  await shot('06_after_chasm');

  console.log('meet the fauna on the crusher floor');
  await wait(900);
  await shot('07_fauna');

  await browser.close();
  console.log(errors.length ? `\nPAGE ERRORS:\n${errors.join('\n')}` : '\nno page errors');
})();
