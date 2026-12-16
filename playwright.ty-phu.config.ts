import {defineConfig} from '@playwright/test';
import base from './playwright.config';

const url = 'http://127.0.0.1:4372';
export default defineConfig({
  ...base, testMatch:'**/ty-phu/launcher.browser.ts', timeout:150000,
  use:{...base.use,baseURL:url,launchOptions:{...base.use?.launchOptions,
    args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']}},
  webServer:{command:'node node_modules/vite/bin/vite.js --mode ty-phu --host 127.0.0.1 --port 4372 --strictPort',url},
});
