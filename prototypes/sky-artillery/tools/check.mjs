import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { createOnlineServer } from '../online-server.mjs';

const source = fileURLToPath(new URL('../', import.meta.url));
const output = resolve('test-results/sky-artillery');
const html = resolve(output, 'phao-dai-gio.html');
const mode = process.argv[2] ?? 'all';
if (!['all', 'modules', 'offline', 'browser', 'online', 'build'].includes(mode)) throw new Error('Unknown Sky Artillery check');
await mkdir(output, { recursive: true });
const env = { ...process.env, SKY_GUIDE_OFFLINE: html, SKY_FIRE_FOCUS_OFFLINE: html, SKY_EVIDENCE_DIR: output };
async function run(args, extraEnv = {}) {
  const child = spawn(process.execPath, args, { stdio: 'inherit', env: { ...env, ...extraEnv } });
  const [code, signal] = await once(child, 'exit');
  if (code !== 0) throw new Error(`Sky Artillery check failed (${code ?? signal}): ${args.join(' ')}`);
}
await run([resolve(source, 'tools/build-pixel-offline.mjs'), source, html]);
if (mode === 'all' || mode === 'modules') {
  const tests = (await readdir(source)).filter(name => name.endsWith('.test.mjs')).sort().map(name => resolve(source, name));
  await run(['--test', ...tests]);
}
if (mode === 'all' || mode === 'offline') {
  const withSource = new Set(['verify-charge-art-13h.cjs', 'verify-defeat-sprite.cjs', 'verify-impact-atlas.cjs',
    'verify-launch-seam.cjs', 'verify-mode-vfx-reset.cjs', 'verify-wind-raster.cjs', 'verify-wind-vfx-handoff.cjs']);
  const scripts = (await readdir(resolve(source, 'tools'))).filter(name => /^verify-.*\.cjs$/.test(name)).sort();
  for (const name of scripts) await run([resolve(source, 'tools', name), html, ...(withSource.has(name) ? [source] : [])]);
}
if (mode === 'all' || mode === 'browser') {
  const server = createOnlineServer().listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    await run(['--test', resolve(source, 'tools/verify-browser.mjs')], { SKY_PREVIEW: `http://127.0.0.1:${server.address().port}/` });
  } finally {
    server.closeAllConnections();
    await new Promise((done, fail) => server.close(error => error ? fail(error) : done()));
  }
}
if (mode === 'all' || mode === 'online') await run(['--test', resolve(source, 'tools/verify-online.mjs')]);
console.log(`PASS Sky Artillery ${mode}; offline package: ${html}`);
