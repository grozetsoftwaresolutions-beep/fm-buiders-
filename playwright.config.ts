import {defineConfig,devices} from '@playwright/test';
import {existsSync} from 'node:fs';
const installedChrome='C:/Program Files/Google/Chrome/Application/chrome.exe';
const port=process.env.FM_TEST_PORT||'3210';
const url='http://127.0.0.1:'+port;
export default defineConfig({
  testDir:'./tests/e2e',fullyParallel:false,workers:1,timeout:45_000,
  use:{baseURL:url,trace:'retain-on-failure',launchOptions:{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH||(existsSync(installedChrome)?installedChrome:undefined)}},
  projects:[{name:'chromium',use:{...devices['Desktop Chrome']}}],
  webServer:{command:'node scripts/test-web.mjs',url,timeout:75_000,reuseExistingServer:false},
});
