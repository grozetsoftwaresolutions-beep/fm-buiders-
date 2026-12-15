import {expect,test} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import type {Page} from '@playwright/test';

async function loadGallery(page:Page){
  const gallery=page.locator('main .photo-story-grid');
  await expect(gallery.locator('img')).toHaveCount(3);
  for (const photo of await gallery.locator('img').all()){
    await photo.scrollIntoViewIfNeeded();
    await photo.evaluate((image:HTMLImageElement)=>image.decode());
  }
  await page.evaluate(()=>window.scrollTo(0,0));
}

test('public routes, optional feature gates and correct quote fallback',async({page,request})=>{
  for(const path of ['/','/about','/services','/services/structural-design','/services/commercial-construction','/pricing','/pricing/design','/pricing/residential','/cost-calculator','/projects','/careers','/contact','/service-areas','/privacy','/terms','/estimate-disclaimer']){
    const response=await request.get(path);
    expect(response.status(),path).toBe(200);
    expect(await response.text(),path).toContain('FM Builders');
  }
  for(const path of ['/joint-venture','/referral','/pricing/commercial','/projects/unpublished','/blog','/blog/no-post']){
    expect((await request.get(path)).status(),path).toBe(404);
  }
  expect((await request.get('/admin',{maxRedirects:0})).status()).toBe(307);
  expect((await request.get('/robots.txt')).headers()['x-robots-tag']).toContain('noindex');
  const rateFallback=await request.get('/pricing/commercial');
  expect(rateFallback.status()).toBe(404);
  await page.goto('/');
  await expect(page.getByRole('heading',{level:1})).toContainText('visionary architecture');
  await expect(page.getByRole('link',{name:'Calculate construction cost'})).toBeVisible();
  await page.getByRole('link',{name:'Explore all services'}).click();
  await expect(page.getByRole('heading',{level:1})).toHaveText('Construction services');
  await page.locator('article').filter({hasText:'Structural design'}).getByRole('link',{name:/Explore scope/i}).first().click();
  await expect(page.getByRole('heading',{level:1})).toHaveText('Structural design');
  await page.getByRole('link',{name:'Request a consultation'}).first().click();
  await expect(page.getByRole('heading',{name:'Request a consultation'})).toBeVisible();
});

test('mobile drawer supports escape and all target widths fit',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  const menu=page.getByRole('button',{name:'Open navigation'});
  await menu.click();
  await expect(page.getByRole('dialog',{name:'Mobile navigation'})).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(menu).toBeFocused();
  await menu.click();
  await page.getByRole('dialog').getByRole('link',{name:'Projects'}).click();
  await expect(page.getByRole('heading',{level:1})).toHaveText('Projects');
  await page.goto('/');
  for(const width of [320,360,390,414,768,1024,1280,1440,1920]){
    await page.setViewportSize({width,height:900});
    const size=await page.evaluate(()=>({view:document.documentElement.clientWidth,body:document.documentElement.scrollWidth}));
    expect(size.body,width+'px').toBeLessThanOrEqual(size.view);
  }
});

test('home and enquiry smoke checks have no axe WCAG A/AA violations',async({page})=>{
  for(const path of ['/','/contact']){
    await page.goto(path);
    await page.waitForTimeout(2000);
    const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
    expect(result.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)}))).toEqual([]);
  }
});

test('loads the brochure branding and distinct hero art on desktop and mobile',async({page})=>{
  await page.setViewportSize({width:1440,height:1000});
  await page.goto('/');
  const hero=page.locator('.hero-photo img').first();
  const estimate=page.getByRole('region',{name:'Get a free estimate'});
  const house=estimate.getByRole('img');
  const checkEstimatePhoto=async()=>{
    await house.scrollIntoViewIfNeeded();
    await house.evaluate((img:HTMLImageElement)=>img.decode());
    await expect(estimate.getByRole('button',{name:'Request free estimate'})).toBeDisabled();
  };
  const logo=page.locator('header .brand-symbol');
  const current=()=>hero.evaluate((img:HTMLImageElement)=>img.currentSrc);
  await hero.evaluate((img:HTMLImageElement)=>img.decode());
  await expect.poll(current).toContain('home-panorama-hero');
  await logo.evaluate((img:HTMLImageElement)=>img.decode());
  await expect(logo).toHaveAttribute('src','/images/fm-builders-symbol.svg');
  await loadGallery(page);
  await checkEstimatePhoto();
  await page.evaluate(()=>window.scrollTo(0,0));
  await page.screenshot({path:'artifacts/home-desktop.png',fullPage:true,animations:'disabled'});

  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  const mobileHero=page.locator('.hero-photo img').last();
  await expect.poll(()=>mobileHero.evaluate((img:HTMLImageElement)=>img.currentSrc)).toContain('hero-mobile-');
  await mobileHero.evaluate((img:HTMLImageElement)=>img.decode());
  await page.evaluate(()=>window.scrollTo(0,0));
  await page.screenshot({path:'artifacts/home-mobile.png',fullPage:true,animations:'disabled'});
});

test('About shows the restored founder portrait, brochure roles and construction scenes',async({page})=>{
  await page.setViewportSize({width:1440,height:1000});
  await page.goto('/about');
  const portrait=page.getByRole('img',{name:'Er. S. A. Farith Ahamed'});
  await portrait.scrollIntoViewIfNeeded();
  await portrait.evaluate((img:HTMLImageElement)=>img.decode());
  await expect(portrait).toHaveAttribute('src',/founder-portrait/);
  await expect(page.getByText(/Project Engineer at Al Bader/)).toBeVisible();
  await expect(page.getByText(/Joint Secretary, 2024/)).toBeVisible();
  await expect(page.getByText('Past Treasurer, 2022')).toBeVisible();
  await page.screenshot({path:'artifacts/about-desktop.png',fullPage:true,animations:'disabled'});
  await page.setViewportSize({width:390,height:844});
  await page.goto('/about');
  await portrait.scrollIntoViewIfNeeded();
  await portrait.evaluate((img:HTMLImageElement)=>img.decode());
  await page.screenshot({path:'artifacts/about-mobile.png',fullPage:true,animations:'disabled'});
});

test('public motion responds to hover, scrolling and the reduced-motion preference',async({page})=>{
  await page.setViewportSize({width:1440,height:900});
  await page.goto('/');
  const heading=page.locator('.hero h1');
  const estimate=page.getByRole('link',{name:'Calculate construction cost',exact:true});
  const gallery=page.locator('.photo-story-grid');
  await expect(heading).toHaveCSS('animation-name','soft-arrival');
  await estimate.hover();
  await expect(estimate).toHaveCSS('transform','matrix(1, 0, 0, 1, 0, -3)');
  await gallery.scrollIntoViewIfNeeded();
  await expect(gallery).toHaveAttribute('data-entered','');
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.reload();
  await expect(heading).toHaveCSS('animation-name','none');
  await estimate.hover();
  await expect(estimate).toHaveCSS('transform','none');
  await gallery.scrollIntoViewIfNeeded();
  await expect(gallery).toBeVisible();
  await expect(gallery).not.toHaveAttribute('data-entered','');
});

test('planning packages generate an estimate at mobile width before rates are published',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/cost-calculator');
  await expect(page.locator('.estimate-stage')).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(390);
  await page.screenshot({path:'artifacts/calculator-mobile.png',fullPage:true,animations:'disabled'});
  const plot=page.getByRole('group',{name:'Plot area in sq.ft (optional) presets'});
  await plot.getByRole('button',{name:'1,200',exact:true}).click();
  await page.getByRole('spinbutton',{name:'Ground floor area in sq.ft',exact:true}).fill('800');
  await expect(page.getByRole('term').filter({hasText:'Square yards'}).first()).toBeVisible();
  await expect(page.getByText('133.33',{exact:true})).toBeVisible();
  await expect(page.getByText('66.67%')).toBeVisible();
  await page.getByRole('button',{name:/^Continue to /}).click();
  await page.getByRole('radio',{name:/Ground \+ 1.*2 floors/i}).check();
  await page.getByLabel('Use the ground floor area for every floor').uncheck();
  await page.getByLabel('Floor 1 area in sq.ft').fill('600');
  await expect(page.getByText('1,400 sq.ft',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:/^Continue to /}).click();
  const packages=page.getByRole('group',{name:'Residential planning packages'});
  await expect(packages.getByRole('radio')).toHaveCount(2);
  for(const [tier,rate] of [['Standard','2,500'],['Premium','3,000']]) {
    await expect(packages.getByRole('radio',{name:new RegExp(tier+'.*'+rate)})).toBeVisible();
  }
  await packages.getByRole('radio',{name:/Premium.*3,000/}).check();
  await expect(packages.getByRole('group',{name:'Specification groups'})).toHaveCount(1);
  await expect(packages.getByText('Allow more room in your budget for upgraded flooring, refined interior details and a wider choice of kitchen and bathroom fixtures.')).toBeVisible();
  await page.getByRole('button',{name:'Continue to extras'}).click();
  const extras=page.locator('.extras-grid');
  await expect(extras.getByRole('checkbox')).toHaveCount(6);
  await extras.getByRole('checkbox',{name:/Headroom.*6,00,000/}).check();
  await extras.getByRole('checkbox',{name:/Concrete Tank.*55/}).check();
  await extras.getByRole('spinbutton',{name:/Concrete Tank quantity/}).fill('1000');
  await page.getByRole('button',{name:'Continue to your details'}).click();
  await page.getByLabel('Your full name').fill('Test Client');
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
  await expect(page.locator('.estimate-total > strong')).toContainText('48,55,000');

});
