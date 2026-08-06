const puppeteer = require('puppeteer');
const fs = require('fs');

(async () => {
  const browser = await puppeteer.launch({ headless: "new", args: ['--no-sandbox'] });
  const page = await browser.newPage();
  
  await page.goto('http://localhost:8089');
  await new Promise(r => setTimeout(r, 1000));
  
  await page.keyboard.down('KeyZ');
  await new Promise(r => setTimeout(r, 50));
  await page.keyboard.up('KeyZ');
  await new Promise(r => setTimeout(r, 1000));
  
  const room = process.argv[2] || 'office';
  await page.screenshot({ path: `${room}.png` });
  console.log(`Saved ${room}.png`);
  
  await browser.close();
})();
