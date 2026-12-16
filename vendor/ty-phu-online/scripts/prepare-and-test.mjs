import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const cwd = fileURLToPath(new URL('../',import.meta.url));
for (const script of ['scripts/prepare-cloud.mjs','scripts/room-http.ts']) {
  execFileSync(process.execPath,[script],{cwd,stdio:'inherit'});
}
