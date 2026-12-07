import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFileSync} from 'node:fs';
const base=process.env.TEST_URL||'http://127.0.0.1:3000';
let browser;
async function getBrowser(){return browser??=await chromium.launch({headless:true})}
after(async()=>{await browser?.close()});
test('new editorial homepage renders the approved identity and managed portrait',async()=>{
 const page=await (await getBrowser()).newPage({viewport:{width:1280,height:800}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base);
 const identity=await page.locator('.pm-header .pm-wordmark').innerText();
 assert.ok(identity.includes('PRINCE')&&identity.includes('Udorji Achuka')&&identity.includes('EZENWANTA'));
 assert.ok((await page.locator('.pm-hero-copy>p').innerText()).includes('A sound rooted in home'));
 assert.ok(await page.getByRole('link',{name:/BOOK THE ARTIST/i}).count()>0);
 const portraitSrc=await page.locator('.pm-hero-visual img').getAttribute('src');
 assert.ok((portraitSrc||'').includes('udorji-original.jpg'));
 assert.deepEqual(errors,[]);
 await page.close();
 const published=readFileSync(new URL('../public/images/udorji-original.jpg',import.meta.url));
 assert.ok(published.length>10000,'the supplied portrait asset should be present');
 assert.equal(published[0],0xff);assert.equal(published[1],0xd8);
});
test('mobile navigation, gallery lightbox and reduced motion work',async()=>{
 const page=await (await getBrowser()).newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
 await page.goto(base);
 const display=await page.locator('.ocean-stage-video').first().evaluate(el=>getComputedStyle(el).display);
 assert.equal(display,'none','ocean video must be disabled under reduced motion');
 await page.getByRole('button',{name:'Open navigation'}).click();
 await page.getByRole('navigation',{name:'Mobile navigation'}).getByRole('link',{name:'Gallery'}).click();
 await page.waitForURL('**/gallery');
 await page.locator('.pm-gallery-item').first().click();
 assert.equal(await page.getByRole('dialog').count(),1);
 await page.keyboard.press('Escape');
 assert.equal(await page.getByRole('dialog').count(),0);
 await page.close();
});
test('booking form saves a genuine request and API rejects invalid/cross-site requests',async()=>{
 const page=await (await getBrowser()).newPage();
 await page.goto(base+'/booking');
 await page.locator('[name=name]').fill('Automated Test');
 await page.locator('[name=email]').fill('automated@example.org');
 await page.locator('[name=phone]').fill('+12025550100');
 await page.locator('[name=eventType]').fill('Festival');
 await page.locator('[name=eventDate]').fill('2027-08-04');
 await page.locator('[name=location]').fill('Test Venue');
 await page.locator('[name=message]').fill('This is an automated integration test request.');
 await page.getByRole('button',{name:/SUBMIT BOOKING ENQUIRY/}).click();
 await page.getByRole('status').getByText(/received/i).waitFor();
 const bad=await fetch(base+'/api/booking',{method:'POST',headers:{origin:base,'content-type':'application/json'},body:JSON.stringify({name:'short'})});
 assert.equal(bad.status,400);
 const csrf=await fetch(base+'/api/booking',{method:'POST',headers:{origin:'https://evil.example','content-type':'application/json'},body:'{}'});
 assert.equal(csrf.status,403);
 await page.close();
});
test('all eleven public sections render on the new editorial template',async()=>{const page=await (await getBrowser()).newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));for(const path of ['/','/biography','/music','/releases','/videos','/gallery','/events','/news','/press','/booking','/contact']){const response=await page.goto(base+path);assert.equal(response?.status(),200,'route '+path+' should return 200');assert.equal(await page.locator('.promax-site').count(),1,'route '+path+' should use the new editorial shell');assert.equal(await page.locator('main').count(),1,'route '+path+' should expose a main landmark')}assert.deepEqual(errors,[]);await page.close()});
test('site background manifest is public but disabled by default and admin settings stay protected',async()=>{const publicResponse=await fetch(base+'/api/site-backgrounds');assert.equal(publicResponse.status,200);const manifest=await publicResponse.json();assert.ok(manifest.backgrounds);assert.equal(Object.values(manifest.backgrounds).every(value=>value===null),true);const privateResponse=await fetch(base+'/api/admin/settings');assert.equal(privateResponse.status,401);const update=await fetch(base+'/api/admin/settings',{method:'PUT',headers:{origin:base,'content-type':'application/json'},body:JSON.stringify({})});assert.equal(update.status,401);});
test('general contact form stores a validated private message',async()=>{const page=await (await getBrowser()).newPage();await page.goto(base+'/contact');await page.locator('[name=name]').fill('Contact Test');await page.locator('[name=email]').fill('contact@example.org');await page.locator('[name=subject]').fill('General website enquiry');await page.locator('[name=message]').fill('This is a valid automated general contact message.');await page.getByRole('button',{name:/SEND MESSAGE/}).click();await page.getByRole('status').getByText(/sent to the private management inbox/i).waitFor();const bad=await fetch(base+'/api/contact',{method:'POST',headers:{origin:base,'content-type':'application/json'},body:JSON.stringify({name:'A',email:'invalid',subject:'x',message:'short'})});assert.equal(bad.status,400);const cron=await fetch(base+'/api/cron/social-publish',{method:'POST',headers:{origin:base,'content-type':'application/json'},body:'{}'});assert.equal(cron.status,401);const csrf=await fetch(base+'/api/contact',{method:'POST',headers:{origin:'https://evil.example','content-type':'application/json'},body:'{}'});assert.equal(csrf.status,403);await page.close();});
test('press kit endpoint returns a valid ZIP download',async()=>{const response=await fetch(base+'/api/press-kit');assert.equal(response.status,200);assert.match(response.headers.get('content-type')||'',/application\/zip/);const bytes=Buffer.from(await response.arrayBuffer());assert.equal(bytes[0],0x50);assert.equal(bytes[1],0x4b);});
test('admin and social publishing APIs remain protected before owner credentials are configured',async()=>{
 const [content,promotions,upload,mediaUpload,readiness,aiAssist,publishHistory,publish,tiktokInfo,tiktokStatus]=await Promise.all([
  fetch(base+'/api/admin/content'),
  fetch(base+'/api/admin/promotions'),
  fetch(base+'/api/admin/promotion-upload',{method:'POST'}),
  fetch(base+'/api/admin/upload',{method:'POST'}),
  fetch(base+'/api/admin/studio-readiness'),
  fetch(base+'/api/admin/ai/promotion-assist',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({title:'Test release',kind:'music',targets:['facebook']})}),
  fetch(base+'/api/admin/publish-history'),
  fetch(base+'/api/admin/promotions/publish',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({promotionId:'00000000-0000-0000-0000-000000000000',provider:'facebook',approve:true})}),
  fetch(base+'/api/admin/social/tiktok/creator-info'),
  fetch(base+'/api/admin/publish-history/00000000-0000-0000-0000-000000000000/status')
 ]);
 assert.equal(content.status,401);
 assert.equal(promotions.status,401);
 assert.equal(upload.status,401);
 assert.equal(mediaUpload.status,401);
 assert.equal(readiness.status,401);
 assert.equal(aiAssist.status,401);
 assert.equal(publishHistory.status,401);
 assert.equal(publish.status,401);
 assert.equal(tiktokInfo.status,401);
 assert.equal(tiktokStatus.status,401);
 const login=await fetch(base+'/admin',{redirect:'manual'});
 assert.equal(login.status,307);
 assert.equal(login.headers.get('location'),'/admin/login');
 const studio=await fetch(base+'/admin/studio',{redirect:'manual'});
 assert.equal(studio.status,307);
 assert.equal(studio.headers.get('location'),'/admin/login');
});
