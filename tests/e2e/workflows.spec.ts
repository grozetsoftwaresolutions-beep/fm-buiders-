import {randomUUID} from 'node:crypto';
import {writeFile} from 'node:fs/promises';
import {expect,test,type APIRequestContext} from '@playwright/test';
import {PDFDocument} from 'pdf-lib';
import {catalog} from '../fixtures';
import {defaultCompany} from '../../src/lib/content-schema';
import {residentialPlanningRates} from '../../src/lib/planning-rates';

const origin='http://127.0.0.1:'+(process.env.FM_TEST_PORT||'3210');
const send=(request:APIRequestContext,path:string,data:unknown)=>request.post(path,{headers:{origin},data});
const input={unit:'sqft',floors:['1000'],tier:'demo-tier',extras:[]};
const rates='/api/admin/rates';
const estimate='/api/public/estimate';
const enquiry='/api/public/enquiry';
const contact={name:'Fictional Test Customer',phone:'9876543210',locality:'QA Village',consent:true,key:randomUUID(),type:'SERVICE'};
const stage=new Date(Date.now()-120000).toISOString();
const later=new Date(Date.now()-1000).toISOString();
const isAccepted=async(response:Awaited<ReturnType<typeof send>>,code:number)=>{
  const raw=await response.text();
  expect(response.status(),raw).toBe(code);
  return JSON.parse(raw);
};

test('owner publishes rates, keeps the original estimate, and controls access',async({page,browser,request})=>{
  await page.goto('/admin/login');
  await page.getByLabel('Email').fill(process.env.FM_TEST_OWNER||'owner@example.test');
  await page.getByLabel('Password').fill(process.env.FM_TEST_PASSWORD||'local-fixture-only-previously-unused');
  await page.getByRole('button',{name:'Sign in'}).click();
  await expect(page.getByRole('heading',{name:'FM Builders workspace'})).toBeVisible();
  await page.getByRole('link',{name:'Construction Calculator Rates'}).click();
  await expect(page.getByRole('heading',{level:1})).toHaveText('Construction Calculator Rates');
  const owner=page.request;
  const first=await isAccepted(await send(owner,rates,{family:'residential',action:'publish',config:catalog(),effective:stage,approved:true}),200);
  const firstEstimate=await isAccepted(await send(request,estimate,{version:first.id,input}),201);
  expect(firstEstimate.report.totalPaise).toBe(200_000_000);

  const payload={...contact,type:'ESTIMATE',estimateToken:firstEstimate.token,source:'calculator'};
  const lead=await isAccepted(await send(request,enquiry,payload),201);
  const retry=await isAccepted(await send(request,enquiry,payload),201);
  expect(retry.reference).toBe(lead.reference);
  expect((await send(request,enquiry,{...payload,locality:'Different Place'})).status()).toBe(409);
  expect((await send(request,enquiry,{...contact,key:randomUUID(),locality:''})).status()).toBe(422);
  expect((await request.post(enquiry,{data:payload,headers:{origin:'https://example.test'}})).status()).toBe(403);

  const rated=catalog(220_000);
  rated.specs=[{id:'frame',group:'Structure',name:'Frame'},{id:'floor-finish',group:'Finishes',name:'Floor finish'}];
  rated.tiers[0].specs={frame:'Fixture frame', 'floor-finish':'Fixture tile'};
  rated.extras=[{id:'covered-parking',name:'Covered parking',description:'Fixture rate',area:'parking',unit:'sqft',
    min:'100',max:'500',ratePaise:100_000,brackets:[],overrides:{},included:[],free:false,tax:{mode:'unknown',bps:0}}];
  rated.duration={min:120,max:150,perAdditionalFloor:30};
  rated.phase=[{name:'Foundation',bps:3500,scheduleBps:2500},{name:'Build-out',bps:6500,scheduleBps:7500}];
  rated.materials=[{name:'Fixture floor tiles',unit:'boxes',quantityPer100Sqft:'5'}];
  const second=await isAccepted(await send(owner,rates,{family:'residential',action:'save',config:catalog(220_000),effective:later}),200);
  await page.goto('/admin/calculator/rates/'+second.id);
  await expect(page.getByRole('heading',{name:'Edit draft'})).toBeVisible();
  expect((await isAccepted(await send(request,estimate,{version:first.id,input}),201)).report.totalPaise).toBe(200_000_000);
  const preview=await isAccepted(await send(owner,rates,{family:'residential',action:'preview',config:catalog(220_000),input}),200);
  expect(preview.report.totalPaise).toBe(220_000_000);
  await isAccepted(await send(owner,rates,{...second,family:'residential',action:'publish',config:rated,effective:later,approved:true}),200);
  expect((await send(owner,rates,{...second,family:'residential',action:'save',config:catalog(),effective:later})).status()).toBe(409);
  expect((await send(request,estimate,{version:first.id,input})).status()).toBe(409);
  expect((await isAccepted(await send(request,estimate,{version:second.id,input}),201)).report.totalPaise).toBe(220_000_000);

  await page.goto('/pricing/residential');
  await expect(page.getByText('₹2,200 / sq.ft',{exact:true})).toBeVisible();
  await page.goto('/cost-calculator');
  await page.getByRole('spinbutton',{name:'Ground floor area in sq.ft',exact:true}).fill('1000');
  await page.getByRole('button',{name:/^Continue to /}).click();
  await page.getByRole('button',{name:'Back'}).click();
  await expect(page.getByRole('spinbutton',{name:'Ground floor area in sq.ft',exact:true})).toHaveValue('1000');
  await page.getByRole('button',{name:/^Continue to /}).click();
  await page.getByRole('button',{name:/^Continue to /}).click();
  await expect(page.getByRole('button',{name:'Structure',exact:true})).toHaveAttribute('aria-pressed','true');
  await expect(page.getByText('Fixture frame',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Finishes',exact:true}).click();
  await expect(page.getByText('Fixture tile',{exact:true})).toBeVisible();
  await page.evaluate(()=>window.scrollTo(0,0));
  await page.screenshot({path:'artifacts/calculator-package.png',fullPage:true,animations:'disabled'});
  await page.getByRole('button',{name:/^Continue to /}).click();
  await page.getByRole('button',{name:'Continue to your details'}).click();
  await page.getByLabel('Your full name').fill('Fixture Owner Client');
  await page.getByLabel('Mobile / WhatsApp number').fill('9876543210');
  await page.getByLabel('Site location / Town / District').selectOption('Thanjavur');
  await page.getByRole('button',{name:/Send via WhatsApp/}).click();
  await expect(page.getByRole('button',{name:'Waiting for WhatsApp…'})).toBeVisible();
  await page.evaluate(()=>{
    Object.defineProperty(document,'visibilityState',{configurable:true,value:'hidden'});
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.waitForTimeout(1250);
  await page.evaluate(()=>{
    Object.defineProperty(document,'visibilityState',{configurable:true,value:'visible'});
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(page.getByRole('heading',{name:'Your construction estimate'})).toBeVisible();
  await expect(page.locator('.estimate-total strong')).toHaveText('₹22,00,000');
  await page.evaluate(()=>window.scrollTo(0,0));
  await page.screenshot({path:'artifacts/calculator-desktop.png',fullPage:true,animations:'disabled'});

  await expect(page.getByRole('meter',{name:'Foundation share of base cost'})).toBeVisible();
  await expect(page.getByText('Day 30–150')).toBeVisible();
  await expect(page.getByText('50 boxes')).toBeVisible();
  await page.getByRole('button',{name:'Edit estimate'}).click();
  await page.getByRole('checkbox',{name:'Covered parking'}).check();
  await expect(page.getByLabel('Covered parking quantity (sq.ft)',{exact:true})).toHaveValue('100');
  await expect(page.getByRole('group',{name:'Covered parking quantity (sq.ft) presets'}).getByRole('button',{name:'1 car (200 sq.ft)'})).toBeVisible();
  for(let step=0;step<3;step++)await page.getByRole('button',{name:/^Continue to /}).click();
  await expect(page.locator('.estimate-preview strong')).toHaveText('1 step away to unlock');
  await page.getByRole('button',{name:'Continue to your details'}).click();
  await page.getByLabel('Your full name').fill('Fixture Owner Client');
  await page.getByLabel('Mobile / WhatsApp number').fill('9876543210');
  await page.getByLabel('Site location / Town / District').selectOption('Thanjavur');
  await page.getByRole('button',{name:/Send via WhatsApp/}).click();
  await expect(page.getByRole('button',{name:'Waiting for WhatsApp…'})).toBeVisible();
  await page.evaluate(()=>{
    Object.defineProperty(document,'visibilityState',{configurable:true,value:'hidden'});
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.waitForTimeout(1250);
  await page.evaluate(()=>{
    Object.defineProperty(document,'visibilityState',{configurable:true,value:'visible'});
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(page.locator('.estimate-total strong')).toHaveText('₹23,00,000');

  await page.getByRole('button',{name:'Request a detailed quote'}).click();
  await page.getByLabel('Full name').fill('Synthetic Form Customer');
  await page.getByLabel('Phone number').fill('+12025550103');
  await page.getByLabel('Project locality').fill('Form Fixture Village');
  await page.getByRole('checkbox').check();
  await page.getByRole('button',{name:'Send enquiry'}).click();
  await expect(page.getByRole('status')).toContainText('Your enquiry has been received.');
  await page.goto('/admin/enquiries?q=Form+Fixture');
  await expect(page.getByRole('link',{name:'Synthetic Form Customer'})).toBeVisible();
  await page.goto('/admin/enquiries');
  await page.getByRole('link',{name:contact.name}).click();
  await expect(page.getByRole('heading',{name:contact.name})).toBeVisible();
  await expect(page.getByText('₹20,00,000',{exact:true})).toBeVisible();
  await expect(page.getByText('₹2,000 / sq.ft',{exact:true})).toBeVisible();
  await expect(page.getByText(contact.locality,{exact:true})).toBeVisible();
  await page.getByLabel('New private note').fill('Synthetic follow-up');
  await page.getByRole('button',{name:'Save enquiry'}).click();
  await expect(page.getByText(/Synthetic follow-up/)).toBeVisible();
  await page.evaluate(()=>window.scrollTo(0,0));
  await page.screenshot({path:'artifacts/admin-enquiry.png',fullPage:true,animations:'disabled'});
  const pdf=await send(request,'/api/public/pdf',{id:firstEstimate.id,token:firstEstimate.token});
  expect(pdf.ok()).toBe(true);
  expect(pdf.headers()['cache-control']).toContain('no-store');
  const bytes=await pdf.body();
  await writeFile('artifacts/estimate-fixture.pdf',bytes);
  const doc=await PDFDocument.load(bytes);
  expect(doc.getPageCount()).toBeGreaterThan(0);
  expect((await send(request,'/api/public/pdf',{id:firstEstimate.id,token:'x'.repeat(43)})).status()).toBe(404);
  expect((await request.get('/api/admin/export')).status()).toBe(401);

  const team=await isAccepted(await send(owner,'/api/admin/staff',{action:'invite',email:'editor@example.test',role:'CONTENT_EDITOR'}),200);
  const context=await browser.newContext();
  const editor=context.request;
  await isAccepted(await send(editor,'/api/admin/accept-invite',{token:team.token,password:'only-a-fictional-editor-pass'}),200);
  await isAccepted(await send(editor,'/api/admin/login',{email:'editor@example.test',password:'only-a-fictional-editor-pass'}),200);
  expect((await send(editor,rates,{family:'residential',action:'save',config:catalog(),effective:later})).status()).toBe(403);
  expect((await editor.get('/api/admin/export')).status()).toBe(403);
  expect((await editor.get('/api/admin/resume?id='+randomUUID())).status()).toBe(403);
  const data={title:'Fixture planning guide',summary:'This title is synthetic.',blocks:[{heading:'Planning',body:'QA body content.'}],approved:true};
  const post=await isAccepted(await send(editor,'/api/admin/content',{kind:'post',slug:'fixture-planning',action:'save',data}),200);
  expect((await request.get('/blog/fixture-planning')).status()).toBe(404);
  expect((await send(editor,'/api/admin/content',{...post,kind:'post',slug:'fixture-planning',action:'publish',data})).status()).toBe(403);
  const published=await isAccepted(await send(owner,'/api/admin/content',{...post,kind:'post',slug:'fixture-planning',action:'publish',data}),200);
  await isAccepted(await send(owner,'/api/admin/content',{...published,kind:'post',slug:'fixture-planning-reviewed',action:'publish',data}),200);
  expect((await request.get('/blog/fixture-planning',{maxRedirects:0})).status()).toBe(404);
  expect((await request.get('/blog/fixture-planning-reviewed')).status()).toBe(404);
  const home=await request.get('/');
  expect(await home.text()).not.toContain(data.title);
  await page.goto('/admin/content/post');
  await expect(page.getByRole('link',{name:data.title})).toBeVisible();

  const company={...defaultCompany,phone:'+12025550101',whatsapp:'+12025550102',approved:true};
  await isAccepted(await send(owner,'/api/admin/content',{kind:'company',slug:'company',action:'publish',data:company}),200);
  await page.goto('/contact');
  await expect(page.locator('main a[href="tel:+12025550101"]').first()).toBeVisible();
  await page.goto('/');
  await page.route('https://wa.me/**',route=>route.fulfill({status:200,body:'WhatsApp draft intercepted by test'}));
  const quickEstimate=page.getByRole('region',{name:'Get a free estimate'});
  await quickEstimate.getByLabel('Full name').fill('Fixture Customer');
  await quickEstimate.getByLabel('Phone').fill('9876543210');
  await quickEstimate.getByLabel('Plot location').fill('Kumbakonam & nearby');
  await quickEstimate.getByLabel('Plot area').fill('1200');
  await quickEstimate.getByLabel('Additional notes').fill('Two floors, with parking.');
  const draftRequest=page.waitForRequest(request=>request.url().startsWith('https://wa.me/'));
  await quickEstimate.getByRole('button',{name:'Request free estimate'}).click();
  const draft=new URL((await draftRequest).url());
  expect(draft.pathname).toBe('/12025550102');
  expect(draft.searchParams.get('text')).toBe([
    '*Free construction estimate request*',
    '',
    "Hello FM Builders, I'd like a free estimate for my construction project.",
    '',
    'Name: Fixture Customer',
    'Phone: +919876543210',
    'Plot location: Kumbakonam & nearby',
    'Plot area: 1,200 sq.ft',
    '',
    '*Additional notes*',
    'Two floors, with parking.',
    '',
    'Thank you!',
  ].join('\n'));
  await page.setViewportSize({width:390,height:844});
  await page.goto('/admin/calculator/rates');
  await expect(page.getByRole('heading',{name:'Construction Calculator Rates'})).toBeVisible();
  const size=await page.evaluate(()=>({view:document.documentElement.clientWidth,body:document.documentElement.scrollWidth}));
  expect(size.body).toBeLessThanOrEqual(size.view);
  await page.screenshot({path:'artifacts/admin-rates-mobile.png',fullPage:true,animations:'disabled'});
  await context.close();
});


test('homeowner videos play and reflect admin publishing',async({page,request})=>{
  const title='Fixture homeowner video';
  const stories=page.getByRole('region',{name:'House owner stories & construction insights'});
  await page.goto('/');
  await expect(stories.getByRole('listitem')).toHaveCount(5);
  await expect(stories.getByRole('link',{name:'Watch on YouTube'}).first()).toHaveAttribute('href',/youtube\.com/);
  await expect(stories.getByRole('link',{name:'Watch on Instagram'})).toHaveAttribute('href','https://www.instagram.com/reel/Db5yXWNvr3O/?knvt=OWtrdmFtdDYyOXJz');
  await expect(stories.getByRole('link',{name:'Watch on Facebook'})).toHaveAttribute('href','https://www.facebook.com/share/v/1AJeA1URiU/');
  await stories.getByRole('button',{name:'Play FM Builders project showcase'}).click();
  await expect(page.getByRole('dialog',{name:'FM Builders project showcase'})).toBeVisible();
  await expect.poll(()=>stories.locator('video').evaluate((video:HTMLVideoElement)=>video.currentTime)).toBeGreaterThan(0);
  await page.keyboard.press('Escape');
  await expect(stories.locator('video')).toHaveCount(0);

  await page.goto('/admin/login');
  await page.getByLabel('Email').fill(process.env.FM_TEST_OWNER||'owner@example.test');
  await page.getByLabel('Password').fill(process.env.FM_TEST_PASSWORD||'local-fixture-only-previously-unused');
  await page.getByRole('button',{name:'Sign in'}).click();
  await expect(page.getByRole('heading',{name:'FM Builders workspace'})).toBeVisible();
  await page.goto('/admin/content/testimonial/new');
  await expect(page.getByLabel('Homeowner video HTTPS link (optional)')).toBeVisible();

  const testimony={kind:'testimonial',slug:'fixture-homeowner-video',data:{
    title,summary:'Fictional video entry for verification.',consent:'Local QA fixture',
    approved:true,link:'https://youtu.be/ABCDEFGHIJK',
  }};
  const draft=await isAccepted(await send(page.request,'/api/admin/content',{...testimony,action:'save'}),200);
  expect(await (await request.get('/')).text()).not.toContain(title);
  const published=await isAccepted(await send(page.request,'/api/admin/content',{...testimony,...draft,action:'publish'}),200);
  await page.route('https://www.youtube-nocookie.com/**',route=>route.fulfill({body:'Fixture player'}));
  await page.goto('/');
  await expect(stories.getByRole('listitem')).toHaveCount(6);
  await stories.getByRole('button',{name:'Play '+title}).click();
  await expect(page.getByRole('dialog',{name:title}).locator('iframe')).toHaveAttribute('src','https://www.youtube-nocookie.com/embed/ABCDEFGHIJK?autoplay=1');
  await isAccepted(await send(page.request,'/api/admin/content',{...testimony,...published,action:'unpublish'}),200);
  await page.reload();
  await expect(stories.getByRole('listitem')).toHaveCount(5);
});

test('owner can edit extras, remove extras and change package rates',async({page})=>{
  await page.goto('/admin/login');
  await page.getByLabel('Email').fill(process.env.FM_TEST_OWNER||'owner@example.test');
  await page.getByLabel('Password').fill(process.env.FM_TEST_PASSWORD||'local-fixture-only-previously-unused');
  await page.getByRole('button',{name:'Sign in'}).click();
  await expect(page.getByRole('heading',{name:'FM Builders workspace'})).toBeVisible();
  const draft=await isAccepted(await send(page.request,rates,{
    family:'residential',action:'save',config:residentialPlanningRates,
    effective:new Date(Date.now()-3000).toISOString(),
  }),200);
  await page.goto('/admin/calculator/rates/'+draft.id);
  await expect(page.getByLabel('Rate in INR',{exact:true})).toHaveCount(2);
  await page.getByLabel('Rate in INR',{exact:true}).first().fill('2700');
  const extras=page.getByRole('group',{name:'Construction extras',exact:true});
  const tank=extras.locator('.panel').nth(1);
  await expect(tank.getByLabel('Extra name',{exact:true})).toHaveValue('Concrete Tank');
  await tank.getByLabel('Extra name',{exact:true}).fill('Overhead Concrete Water Tank');
  await tank.getByLabel('Default rate in INR (blank for custom quote)').fill('60');
  await extras.getByRole('button',{name:'Remove extra',exact:true}).last().click();
  await page.getByLabel('Engineering, scope, tax and client terms approved for publication').check();
  page.once('dialog',dialog=>dialog.accept());
  await page.getByRole('button',{name:'Publish Rates',exact:true}).click();
  await expect(page.getByText('Rates published.',{exact:true})).toBeVisible();
  await page.goto('/cost-calculator');
  await page.getByRole('spinbutton',{name:'Ground floor area in sq.ft',exact:true}).fill('1000');
  await page.getByRole('button',{name:'Continue to floors'}).click();
  await page.getByRole('button',{name:'Continue to packages'}).click();
  await expect(page.getByRole('radio',{name:/Standard.*2,700/})).toBeChecked();
  await page.getByRole('button',{name:'Continue to extras'}).click();
  await expect(page.locator('.extras-grid').getByRole('checkbox')).toHaveCount(5);
  await expect(page.getByRole('checkbox',{name:/Overhead Concrete Water Tank.*60/})).toBeVisible();
  await expect(page.getByRole('checkbox',{name:/Compound Wall/})).toHaveCount(0);
  await page.getByRole('checkbox',{name:/Headroom.*5,40,000/}).check();
  await page.getByRole('button',{name:'Continue to your details'}).click();
  await page.getByLabel('Your full name').fill('Fixture Owner Client');
  await page.getByLabel('Mobile / WhatsApp number').fill('9876543210');
  await page.getByLabel('Site location / Town / District').selectOption('Thanjavur');
  await page.getByRole('button',{name:/Send via WhatsApp/}).click();
  await expect(page.getByRole('button',{name:'Waiting for WhatsApp…'})).toBeVisible();
  await page.evaluate(()=>{
    Object.defineProperty(document,'visibilityState',{configurable:true,value:'hidden'});
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.waitForTimeout(1250);
  await page.evaluate(()=>{
    Object.defineProperty(document,'visibilityState',{configurable:true,value:'visible'});
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(page.locator('.estimate-total > strong')).toContainText('32,40,000');
});
