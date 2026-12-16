// Stage only the room server. Never upload local saves, credentials or the launcher.
import {copyFileSync, mkdirSync, mkdtempSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';

const dir = mkdtempSync(join(tmpdir(), 'typhu-rooms-'));
for (const group of ['scripts','src']) mkdirSync(join(dir,group));
for (const file of [
  'scripts/serve.mjs','scripts/api.mjs','scripts/rooms.ts',
  'src/board.ts','src/game.ts','src/choices.ts','src/policy.ts',
]) copyFileSync(new URL('../'+file, import.meta.url), join(dir,file));
writeFileSync(join(dir,'Dockerfile'),`FROM node:24-alpine
WORKDIR /app
COPY scripts ./scripts
COPY src ./src
ENV TYPHU_HOST=0.0.0.0 TYPHU_DB=/data/rooms.sqlite
CMD ["node", "scripts/serve.mjs"]
`);
writeFileSync(join(dir,'railway.toml'),`[deploy]
healthcheckPath = "/api/version"
healthcheckTimeout = 60
numReplicas = 1
`);
console.log(dir);
