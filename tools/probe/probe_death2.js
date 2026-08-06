const puppeteer = require('puppeteer');

(async () => {
  const browser = await puppeteer.launch({ headless: "new", args: ['--no-sandbox'] });
  const page = await browser.newPage();
  
  await page.goto('http://localhost:8089');
  await new Promise(r => setTimeout(r, 1000));
  
  await page.keyboard.down('KeyZ');
  await new Promise(r => setTimeout(r, 50));
  await page.keyboard.up('KeyZ');
  await new Promise(r => setTimeout(r, 1000));
  
  await page.keyboard.down('ArrowRight');
  await new Promise(r => setTimeout(r, 1500));
  await page.keyboard.up('ArrowRight');
  await new Promise(r => setTimeout(r, 1000));
  
  await page.keyboard.down('ArrowRight');
  await new Promise(r => setTimeout(r, 800));
  await page.keyboard.up('ArrowRight');
  await new Promise(r => setTimeout(r, 500));
  
  await page.keyboard.down('ShiftLeft');
  await page.keyboard.down('ArrowRight');
  await new Promise(r => setTimeout(r, 100)); 
  await page.keyboard.down('ArrowUp');
  await new Promise(r => setTimeout(r, 100));
  await page.keyboard.up('ArrowUp');
  await new Promise(r => setTimeout(r, 1500)); 
  await page.keyboard.up('ArrowRight');
  await page.keyboard.up('ShiftLeft');
  
  // Walk into crusher zone (x=164 - 196)
  await page.keyboard.down('ArrowRight');
  await new Promise(r => setTimeout(r, 600)); // walk further!
  await page.keyboard.up('ArrowRight');
  
  // Now take multiple screenshots during the 3 seconds to catch the death!
  for(let i=0; i<15; i++) {
    await page.screenshot({ path: `death_${i}.png` });
    await new Promise(r => setTimeout(r, 200)); 
  }
  
  await browser.close();
})();
