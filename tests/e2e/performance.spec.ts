import {writeFile,mkdir} from 'node:fs/promises';
import {devices,expect,test} from '@playwright/test';

test('records throttled mobile homepage paint and layout shift',async({browser})=>{
  const context=await browser.newContext({...devices['Pixel 7']});
  const page=await context.newPage();
  const session=await context.newCDPSession(page);
  await session.send('Network.enable');
  await session.send('Network.emulateNetworkConditions',{offline:false,downloadThroughput:200000,uploadThroughput:93750,latency:150,connectionType:'cellular4g'});
  await session.send('Emulation.setCPUThrottlingRate',{rate:4});
  await page.addInitScript(()=>{
    const metrics={lcp:0,cls:0};
    Object.assign(window,{fmMetrics:metrics});
    new PerformanceObserver(list=>{for(const entry of list.getEntries())metrics.lcp=entry.startTime;}).observe({type:'largest-contentful-paint',buffered:true});
    new PerformanceObserver(list=>{for(const entry of list.getEntries()){const shift=entry as PerformanceEntry&{hadRecentInput:boolean;value:number};if(!shift.hadRecentInput)metrics.cls+=shift.value;}}).observe({type:'layout-shift',buffered:true});
  });
  await page.goto('/',{waitUntil:'networkidle'});
  await page.locator('.hero-photo img').first().evaluate((img:HTMLImageElement)=>img.decode());
  const metrics=await page.evaluate(()=> (window as unknown as {fmMetrics:{lcp:number;cls:number}}).fmMetrics);
  expect(metrics.lcp).toBeGreaterThan(0);
  const artifact={...metrics,viewport:devices['Pixel 7'].viewport,network:{latencyMs:150,downloadKbps:1600,uploadKbps:750},cpuSlowdown:4,browser:browser.version()};
  await mkdir('artifacts',{recursive:true});
  await writeFile('artifacts/home-performance.json',JSON.stringify(artifact,null,2));
  await context.close();
});
