import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { mkdir } from 'node:fs/promises';
import { createServer } from 'node:net';
import { resolve } from 'node:path';
import test from 'node:test';
import { chromium, expect } from '@playwright/test';
import { createBetaServer } from '../beta-server.mjs';

const launcherDir = resolve(process.env.SKY_BETA_LAUNCHER_DIR ?? '.sky-beta');
const invite = () => randomBytes(32).toString('base64url');

async function fixture(t) {
  const portProbe = createServer().listen(0, '127.0.0.1');
  await once(portProbe, 'listening');
  const port = portProbe.address().port;
  await new Promise(resolveClose => portProbe.close(resolveClose));
  const origin = `http://127.0.0.1:${port}`;
  const codes = [invite(), randomBytes(32).toString('base64')];
  const server = await createBetaServer({ launcherDir, origin, inviteCodes: codes.join(','), insecureLocal: true });
  server.listen(port, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolveClose => { server.close(resolveClose); server.closeAllConnections(); }));
  return { origin, codes };
}

test('beta fails closed and protects the app, game files and room API', async t => {
  await assert.rejects(createBetaServer({ launcherDir, origin: 'https://beta.example.com' }), /SKY_BETA_INVITES/);
  await assert.rejects(createBetaServer({ launcherDir, origin: 'http://beta.example.com', inviteCodes: invite(), insecureLocal: true }), /SKY_BETA_ORIGIN/);
  const { origin, codes } = await fixture(t);
  const get = (path, headers) => fetch(origin + path, { headers });
  const request = (path, options) => fetch(origin + path, { method: 'POST', redirect: 'manual', ...options });
  const enter = (inviteCode, next, source = origin) => request('/beta-access', { headers: { Origin: source }, body: new URLSearchParams({ invite: inviteCode, next }) });
  assert.equal((await get('/health')).status, 200);
  for (const path of ['/', '/?game=sky-artillery', '/sky-artillery/?room=AB1234']) {
    const response = await get(path);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.match(await response.text(), /Mã mời beta/);
  }
  for (const path of ['/index.html', '/sky-artillery/online-ui.mjs', '/sky-artillery/pixel/ui/turn-a.png', '/sky-release-art/icon.webp', '/sky-release-art/banner.webp', '/sw.js']) {
    assert.equal((await get(path)).status, 404);
  }
  const command = cookie => request('/api/sky', { headers: { Cookie: cookie, Origin: origin, 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'prepare' }) });
  assert.equal((await command('arcadex-sky-beta=' + invite())).status, 401);
  assert.equal((await enter(invite(), '/')).status, 401);
  assert.equal((await enter(codes[0], '/', 'https://other.example')).status, 403);
  const accepted = await enter(codes[0], '//other.example');
  assert.equal(accepted.status, 303);
  assert.equal(accepted.headers.get('location'), '/');
  const session = accepted.headers.get('set-cookie');
  assert.match(session, /HttpOnly; SameSite=Lax/);
  assert.ok(!session.includes(codes[0]));
  const cookie = session.split(';')[0];
  const checked = await command(cookie);
  assert.equal(checked.status, 200);
  assert.match((await checked.json()).token, /^[a-f0-9]{48}$/);
  const script = await get('/sky-artillery/online-ui.mjs', { Cookie: cookie });
  assert.equal(script.status, 200);
  assert.equal(script.headers.get('cache-control'), 'no-store');
  assert.equal((await get('/sw.js', { Cookie: cookie })).status, 404);
  assert.equal((await enter(codes[1], '/sky-artillery/?room=ab1234')).headers.get('location'), '/sky-artillery/?room=AB1234');
});

test('open the beta from the launcher and join an invited room in another browser session', async t => {
  const { origin, codes } = await fixture(t);
  const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE });
  t.after(() => browser.close());
  const host = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const guest = await browser.newPage({ viewport: { width: 320, height: 568 } });
  for (const page of [host, guest]) {
    await page.route('**/*', route => route.request().url().startsWith(`${origin}/`) ? route.continue() : route.abort());
    page.on('pageerror', error => t.diagnostic(error.message));
    page.on('response', response => {
      if (response.status() >= 400 && response.url().startsWith(origin)) t.diagnostic(`${response.status()} ${new URL(response.url()).pathname}`);
    });
  }
  const enter = async (page, code) => {
    await page.getByLabel('Mã mời beta').fill(code);
    await page.getByRole('button', { name: 'Vào beta' }).click();
  };
  const gamePathRequests = [];
  host.on('request', request => {
    if (new URL(request.url()).pathname === '/sky-artillery/') gamePathRequests.push(request.url());
  });
  await host.goto(origin);
  await enter(host, codes[0]);
  const launcherCard = host.getByRole('button', { name: 'Chơi Pháo Đài Gió', exact: true });
  await expect(launcherCard).toBeVisible();
  await launcherCard.scrollIntoViewIfNeeded();
  const icon = host.locator('img[data-art-game="sky-artillery"][data-art-variant="icon"]').first();
  await expect(icon).toHaveJSProperty('naturalWidth', 512);
  const evidence = resolve('test-results/sky-artillery');
  await mkdir(evidence, { recursive: true });
  await host.locator('#btn-detail-card-sky-artillery').click();
  const detail = host.getByRole('dialog', { name: 'Pháo Đài Gió' });
  await expect(detail.locator('img[data-art-variant="banner"]')).toHaveJSProperty('naturalWidth', 1280);
  await host.screenshot({ path: resolve(evidence, 'beta-art-detail-390.png') });
  await host.keyboard.press('Escape');
  await expect(detail).toBeHidden();
  await expect(host.locator('#btn-header-install-pwa, #mobile-nav-chat')).toHaveCount(0);
  assert.deepEqual(gamePathRequests, []);
  await launcherCard.click();
  const game = host.frameLocator('iframe[title="Pháo Đài Gió"]');
  await game.getByRole('button', { name: 'Online', exact: true }).click();
  await expect(host.locator('.game-chat-bubble')).toHaveCount(0);
  await game.getByRole('button', { name: 'Tạo phòng', exact: true }).click();
  const link = game.locator('#online-link');
  await expect(link).toHaveValue(/\/sky-artillery\/\?room=[A-F0-9]{6}$/);
  const roomUrl = await link.inputValue();
  await guest.goto(roomUrl);
  await expect(guest.getByRole('button', { name: 'Online', exact: true })).toHaveCount(0);
  await enter(guest, codes[1]);
  await expect(guest).toHaveURL(roomUrl);
  await guest.locator('#online-join').getByRole('button', { name: 'Vào phòng' }).click();
  await expect(guest.locator('#online-dialog')).toHaveAttribute('data-phase', 'lobby');
  await game.locator('#online-ready').click();
  await guest.locator('#online-ready').click();
  await expect(game.locator('#online-start')).toHaveAttribute('aria-disabled', 'false');
  await game.locator('#online-start').click();
  await expect(guest.locator('#online-dialog')).toHaveAttribute('data-phase', 'playing', { timeout: 10_000 });
  await host.screenshot({ path: resolve(evidence, 'beta-launcher-390.png') });
  await guest.screenshot({ path: resolve(evidence, 'beta-guest-320.png') });
  await host.getByRole('button', { name: 'Về sảnh', exact: true }).click();
  await expect(launcherCard).toBeVisible();
});
