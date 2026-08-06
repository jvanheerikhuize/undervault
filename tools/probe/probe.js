const puppeteer = require('puppeteer');

(async () => {
  const browser = await puppeteer.launch({ headless: "new", args: ['--no-sandbox'] });
  const page = await browser.newPage();
  
  await page.goto('http://localhost:8089');
  await new Promise(r => setTimeout(r, 1000));
  
  // Title -> Game
  await page.keyboard.down('KeyZ');
  await new Promise(r => setTimeout(r, 50));
  await page.keyboard.up('KeyZ');
  await new Promise(r => setTimeout(r, 1000));
  
  // Actually wait for it to process the new frame...
  
  // Interact
  await page.keyboard.down('KeyZ');
  await new Promise(r => setTimeout(r, 100)); // Hold Z a bit longer
  await page.keyboard.up('KeyZ');
  
  await new Promise(r => setTimeout(r, 100)); // Wait for render
  await page.screenshot({ path: 'gym_read2.png' });
  
  await browser.close();
  console.log("Probe complete.");
})();
