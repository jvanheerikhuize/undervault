// Playtest probe for the lobby, the first screen right of the hub. Walks the
// room left to right, shooting each of the three message beats as the building
// addresses the player and each prop it can be asked about in between. Nothing
// here can kill, so the route is a straight walk with pauses on the marks.
//
//   PORT=8131 OUT=/tmp/shots node probe_lobby.js
//
// From a worktree, where node_modules lives only in the main checkout:
//   NODE_PATH=/path/to/undervault/tools/probe/node_modules node probe_lobby.js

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

  const { shot, tap, hold, probe, walkTo } = createHarness(page, { out: OUT, prefix: 'lobby' });

  console.log('title -> hub');
  await tap('KeyZ');
  await wait(400);
  await shot('01_hub');

  // Out the hub's right side. The room flip drops the player at the lobby's
  // left edge, a few steps short of the first message line.
  console.log('hub -> lobby');
  await hold('ArrowRight', 1500, 'ShiftLeft');
  await wait(300);

  console.log('the lights');
  await walkTo(34);
  await shot('02_entry_message');

  // Each prop answers within 14px, so walk onto its exact x before pressing Z.
  for (const [x, name] of [[64, '03_ledger'], [120, '04_directory']]) {
    await walkTo(x);
    await tap('KeyZ');
    await wait(300);
    await shot(name);
  }

  console.log('the call');
  await walkTo(156);
  await shot('05_called');

  console.log('the seal');
  await walkTo(200);
  await tap('KeyZ');
  await wait(300);
  await shot('06_seal');

  console.log('the clock');
  await walkTo(264);
  await tap('KeyZ');
  await wait(300);
  await shot('07_clock');

  console.log('the vacancy, then the chair');
  await walkTo(308);
  await shot('08_vacancy');

  await walkTo(336);
  await tap('KeyZ');
  await wait(300);
  await shot('09_chair');

  console.log(JSON.stringify(await probe()));
  await browser.close();
  console.log(errors.length ? `\nPAGE ERRORS:\n${errors.join('\n')}` : '\nno page errors');
})();
