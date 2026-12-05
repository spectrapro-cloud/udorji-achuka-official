import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const base=process.env.TEST_URL||'http://127.0.0.1:3000';
let browser;
async function getBrowser(){return browser??=await chromium.launch({headless:true})}
after(async()=>{await browser?.close()});
test('homepage renders the artist identity and preserves the original homepage portrait',async()=>{
 const page=await (await getBrowser()).newPage({viewport:{width:1280,height:800}});
 await page.addInitScript(()=>sessionStorage.setItem('udorji-intro-seen','1'));
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base);
 assert.match(await page.locator('.cinematic-wordmark').innerText(),/UDORJI\\s+ACHUKA/i);
 assert.match(await page.locator('.cinematic-tagline').innerText(),/Music\\. Culture\\. Inspiration\\./i);
 assert.ok(await page.getByRole('link',{name:/BOOK PERFORMANCE/i}).count()>0);
 const portraitSrc=await page.locator('.cinematic-portrait img').getAttribute('src');
 assert.match(portraitSrc||'',/udorji-original\\.jpg/);
 assert.deepEqual(errors,[]);
 await page.close();
 const original=readFileSync(new URL('../uploads/FB_IMG_1796414290870.jpg',import.meta.url));
 const published=readFileSync(new URL('../public/images/udorji-original.jpg',import.meta.url));
 assert.equal(createHash('sha256').update(original).digest('hex'),createHash('sha256').update(published).digest('hex'));
});
test('mobile navigation, gallery lightbox and reduced motion work',async()=>{
 const page=await (await getBrowser()).newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
 await page.addInitScript(()=>sessionStorage.setItem('udorji-intro-seen','1'));
 await page.goto(base);
 const duration=await page.locator('.music-note').first().evaluate(el=>getComputedStyle(el).animationDuration);
 assert.ok(parseFloat(duration)<=0.001, 'decorative motion should be reduced to near-zero duration');
 await page.getByRole('button',{name:'Open menu'}).click();
 await page.getByRole('navigation',{name:'Main navigation'}).getByRole('link',{name:'Gallery'}).click();
 await page.waitForURL('**/gallery');
 await page.locator('.gallery-card').first().click();
 assert.equal(await page.getByRole('dialog').count(),1);
 await page.keyboard.press('Escape');
 assert.equal(await page.getByRole('dialog').count(),0);
 await page.close();
});
test('booking form saves a genuine request and API rejects invalid/cross-site requests',async()=>{
 const page=await (await getBrowser()).newPage();
 await page.goto(base+'/contact');
 await page.locator('[name=name]').fill('Automated Test');
 await page.locator('[name=email]').fill('automated@example.org');
 await page.locator('[name=phone]').fill('+12025550100');
 await page.locator('[name=eventType]').selectOption('Festival');
 await page.locator('[name=eventDate]').fill('2027-08-04');
 await page.locator('[name=location]').fill('Test Venue');
 await page.locator('[name=message]').fill('This is an automated integration test request.');
 await page.getByRole('button',{name:/SEND ENQUIRY/}).click();
 await page.getByRole('status').getByText(/received/i).waitFor();
 const bad=await fetch(base+'/api/booking',{method:'POST',headers:{origin:base,'content-type':'application/json'},body:JSON.stringify({name:'short'})});
 assert.equal(bad.status,400);
 const csrf=await fetch(base+'/api/booking',{method:'POST',headers:{origin:'https://evil.example','content-type':'application/json'},body:'{}'});
 assert.equal(csrf.status,403);
 await page.close();
});
test('admin and social publishing APIs remain protected before owner credentials are configured',async()=>{
 const [content,promotions,upload]=await Promise.all([
  fetch(base+'/api/admin/content'),
  fetch(base+'/api/admin/promotions'),
  fetch(base+'/api/admin/promotion-upload',{method:'POST'})
 ]);
 assert.equal(content.status,401);
 assert.equal(promotions.status,401);
 assert.equal(upload.status,401);
 const login=await fetch(base+'/admin',{redirect:'manual'});
 assert.equal(login.status,307);
 assert.equal(login.headers.get('location'),'/admin/login');
 const studio=await fetch(base+'/admin/studio',{redirect:'manual'});
 assert.equal(studio.status,307);
 assert.equal(studio.headers.get('location'),'/admin/login');
});
