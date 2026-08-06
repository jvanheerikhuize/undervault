const puppeteer = require('puppeteer');

(async () => {
  const browser = await puppeteer.launch({ headless: "new", args: ['--no-sandbox'] });
  const page = await browser.newPage();
  
  await page.goto('http://localhost:8089');
  await new Promise(r => setTimeout(r, 1000));
  
  await page.keyboard.down('KeyZ');
  await new Promise(r => setTimeout(r, 50));
  await page.keyboard.up('KeyZ');
  await new Promise(r => setTimeout(r, 1000)); // hub
  
  // walk left into gym
  await page.keyboard.down('ArrowLeft');
  await new Promise(r => setTimeout(r, 1500));
  await page.keyboard.up('ArrowLeft');
  await new Promise(r => setTimeout(r, 1000)); // gym loaded
  
  // walk right to lever (spawn is x=360 in gym coming from right? Wait, hub is right. So spawn is near right edge).
  // Ah, gym.js: `exits: { left: 'office', right: 'hub' }`. So when entering from hub, we spawn near right edge!
  // Right edge is x=384. We need to walk left to x=104!
  
  console.log("Walking left to lever...");
  await page.keyboard.down('ArrowLeft');
  await new Promise(r => setTimeout(r, 4500)); // walk left for 4.5s
  await page.keyboard.up('ArrowLeft');
  
  await new Promise(r => setTimeout(r, 500));
  
  // pull lever!
  await page.keyboard.down('KeyZ');
  await new Promise(r => setTimeout(r, 50));
  await page.keyboard.up('KeyZ');
  
  await new Promise(r => setTimeout(r, 1000));
  
  await page.screenshot({ path: 'door_open.png' });
  console.log("Saved door_open.png");
  
  await browser.close();
})();
