const puppeteer = require('puppeteer');

(async () => {
  const browser = await puppeteer.launch({ headless: "new", args: ['--no-sandbox'] });
  const page = await browser.newPage();
  
  await page.goto('http://localhost:8089');
  await new Promise(r => setTimeout(r, 1000));
  
  await page.keyboard.down('KeyZ');
  await new Promise(r => setTimeout(r, 50));
  await page.keyboard.up('KeyZ');
  await new Promise(r => setTimeout(r, 1000)); // wait for hub load
  
  // Walk right to gallery
  console.log("Walking right to gallery...");
  await page.keyboard.down('ArrowRight');
  await new Promise(r => setTimeout(r, 1500));
  await page.keyboard.up('ArrowRight');
  await new Promise(r => setTimeout(r, 1000)); // wait for gallery load
  
  // Gallery spawn is x=24.
  // Move to x=90 (near edge of chasm at 96)
  await page.keyboard.down('ArrowRight');
  await new Promise(r => setTimeout(r, 800));
  await page.keyboard.up('ArrowRight');
  await new Promise(r => setTimeout(r, 500));
  
  // Run and jump!
  console.log("Jumping chasm...");
  await page.keyboard.down('ShiftLeft');
  await page.keyboard.down('ArrowRight');
  await new Promise(r => setTimeout(r, 100)); // start running
  await page.keyboard.down('ArrowUp'); // JUMP!
  await new Promise(r => setTimeout(r, 100));
  await page.keyboard.up('ArrowUp');
  await new Promise(r => setTimeout(r, 1500)); // wait to land and run past
  await page.keyboard.up('ArrowRight');
  await page.keyboard.up('ShiftLeft');
  
  // Now we should be past x=128. Walk into crusher zone (164-196).
  console.log("Walking to crusher...");
  await page.keyboard.down('ArrowRight');
  await new Promise(r => setTimeout(r, 400));
  await page.keyboard.up('ArrowRight');
  
  console.log("Waiting for death...");
  await new Promise(r => setTimeout(r, 3000)); // crusher period is 2.6s, so 3s ensures death
  
  await page.screenshot({ path: 'death.png' });
  console.log("Saved death.png");
  
  await browser.close();
})();
