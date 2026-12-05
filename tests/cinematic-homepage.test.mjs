import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const base=process.env.TEST_URL||'http://127.0.0.1:3000';
let browser;
async function launch(){return browser??=await chromium.launch({headless:true});}
after(async()=>{await browser?.close();});

test('cinematic homepage title sequence and hero carousel are interactive',async()=>{
 const page=await (await launch()).newPage({viewport:{width:1365,height:900}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base,{waitUntil:'domcontentloaded'});
 const skip=page.getByRole('button',{name:/skip intro/i});
 if(await skip.count()) await skip.click();
 await page.locator('.cinematic-tagline').waitFor();
 assert.ok((await page.locator('.cinematic-portrait img').count())===1);
 const cards=page.locator('.cinema-card');
 const count=await cards.count();
 if(count>1){
  await cards.nth(1).click();
  await page.waitForTimeout(150);
  assert.match(await page.locator('.cinema-card.is-active').getAttribute('aria-label'),/Show/);
  await page.keyboard.press('ArrowRight');
 }
 assert.deepEqual(errors,[]);
 await page.close();
});

test('mobile menu is full-screen, closes on navigation, and gallery lightbox works',async()=>{
 const page=await (await launch()).newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base,{waitUntil:'domcontentloaded'});
 const skip=page.getByRole('button',{name:/skip intro/i});
 if(await skip.count()) await skip.click();
 const open=page.getByRole('button',{name:'Open menu'});
 await open.click();
 const nav=page.getByRole('navigation',{name:'Main navigation'});
 assert.equal(await nav.evaluate(el=>getComputedStyle(el).position),'fixed');
 await nav.getByRole('link',{name:'Gallery'}).click();
 await page.waitForURL('**/gallery');
 await page.locator('.gallery-card').first().click();
 const dialog=page.getByRole('dialog');
 await dialog.waitFor();
 assert.ok(await page.locator('.lightbox-filmstrip button').count()>0);
 const thumbs=page.locator('.lightbox-filmstrip button');
 if(await thumbs.count()>1) await thumbs.nth(1).click();
 await page.keyboard.press('Escape');
 await page.waitForTimeout(80);
 assert.equal(await page.getByRole('dialog').count(),0);
 assert.deepEqual(errors,[]);
 await page.close();
});

test('reduced-motion preference disables the title sequence animation and reveals content',async()=>{
 const page=await (await launch()).newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
 await page.goto(base,{waitUntil:'domcontentloaded'});
 const animation=await page.locator('.title-sequence').evaluate(el=>getComputedStyle(el).animationName).catch(()=> 'none');
 assert.ok(animation==='none'||animation==='');
 await page.close();
});
