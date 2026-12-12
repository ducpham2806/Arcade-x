import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import test from 'node:test';
import { chromium, expect } from '@playwright/test';
import { preview } from 'vite';

const path = '/standalone/sky-artillery/index.html';

test('public launcher opens Pháo Đài Gió for a guest and the game can be reopened offline', async t => {
  let origin = process.env.SKY_PUBLIC_URL;
  if (!origin) {
    const server = await preview({
      build: { outDir: resolve(process.env.SKY_PUBLIC_LAUNCHER_DIR ?? 'dist') },
      preview: { host: '127.0.0.1', port: 0 },
    });
    t.after(() => new Promise(resolveClose => { server.httpServer.close(resolveClose); server.httpServer.closeAllConnections(); }));
    origin = 'http://127.0.0.1:' + server.httpServer.address().port;
  }
  origin = new URL(origin).origin;
  const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const errors = [];
  const onlineRequests = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {
    if (new URL(request.url()).pathname === '/api/sky') onlineRequests.push(request.url());
  });
  if (!process.env.SKY_PUBLIC_URL) {
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.origin === origin) return route.continue();
      if (!url.pathname.endsWith('/rpc/launcher_catalog')) return route.abort();
      return route.fulfill({
        status: 200,
        headers: { 'Access-Control-Allow-Origin': origin },
        json: { schemaVersion: 1, games: [], commerceEnabled: false },
      });
    });
  }
  await page.goto(origin, { waitUntil: 'domcontentloaded' });
  await expect(page.locator('#game-library')).toBeVisible({ timeout: 20_000 });
  await page.waitForFunction(() => navigator.serviceWorker.getRegistration().then(registration => registration?.active?.state === 'activated'), undefined, { timeout: 20_000 });
  await page.goto(`${origin}/?qa=sky-public`, { waitUntil: 'domcontentloaded' });
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  await page.getByRole('button', { name: 'Tạm dừng chuyển banner', exact: true }).click();
  await page.getByRole('button', { name: /^Slide \d+: Pháo Đài Gió$/ }).click();
  const featured = page.getByRole('button', { name: 'Mở game nổi bật Pháo Đài Gió', exact: true });
  await expect(featured.locator('img')).toHaveJSProperty('naturalWidth', 1280, { timeout: 20_000 });
  const card = page.locator('#btn-play-sky-artillery');
  await card.scrollIntoViewIfNeeded();
  await expect(page.locator('img[data-art-game="sky-artillery"][data-art-variant="icon"]').first()).toHaveJSProperty('naturalWidth', 512);
  const output = resolve('test-results/sky-artillery');
  await mkdir(output, { recursive: true });
  await page.locator('#btn-detail-card-sky-artillery').click();
  const detail = page.getByRole('dialog', { name: 'Pháo Đài Gió' });
  await expect(detail.locator('img[data-art-variant="banner"]')).toHaveJSProperty('naturalWidth', 1280);
  await page.screenshot({ path: resolve(output, 'sky-public-launcher-390.png') });
  await page.locator('#btn-detail-launch-game').click();
  const iframe = page.locator('iframe[title="Pháo Đài Gió"]');
  await expect(iframe).toHaveAttribute('src', path);
  const game = page.frameLocator('iframe[title="Pháo Đài Gió"]');
  await expect(game.getByRole('heading', { name: 'Pháo Đài Gió', exact: true })).toBeVisible();
  await game.getByRole('button', { name: 'Online', exact: true }).click();
  const size = game.getByLabel('Cỡ phòng riêng');
  await expect(size.locator('option')).toHaveText(['1v1', '2v2', '3v3', '4v4']);
  await size.selectOption('4');
  await expect(game.getByRole('button', { name: 'Tạo phòng', exact: true })).toBeEnabled();
  await page.keyboard.press('Escape');
  await expect(game.locator('#online-dialog')).toBeHidden();
  await game.getByRole('button', { name: 'Bắn', exact: true }).click();
  await expect(game.locator('#shot-status')).not.toBeEmpty();
  await game.getByRole('button', { name: 'Phòng chờ', exact: true }).click();
  await game.getByRole('button', { name: 'Đấu với bot', exact: true }).click();
  await expect(game.locator('#edition')).toContainText('BOT');
  await page.screenshot({ path: resolve(output, 'sky-public-bot-390.png') });
  await page.getByRole('button', { name: 'Về sảnh', exact: true }).click();
  await expect(card).toBeVisible();
  await page.waitForFunction(async path => {
    const cache = await caches.open('standalone-pages');
    return Boolean(await cache.match(path));
  }, path);
  await page.context().setOffline(true);
  await page.reload();
  await card.click();
  await expect(game.getByRole('heading', { name: 'Pháo Đài Gió', exact: true })).toBeVisible();
  await expect(game.getByRole('button', { name: '1v1 chuyền máy', exact: true })).toBeVisible();
  assert.deepEqual(onlineRequests, []);
  assert.deepEqual(errors, []);
});
