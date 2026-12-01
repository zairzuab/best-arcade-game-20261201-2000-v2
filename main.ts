// Ember Moth — the hand-in program for the make.fun bounty.
// Run with Node 22, no flags, no install:
//
//   node main.ts            (writes to /output)
//   MAKEFUN_OUTPUT_DIR=out node main.ts
//
// It copies game/ and screenshots/ from beside this file into the output
// directory and writes /output/dossier.json with the vendored library.
// It writes ONLY under the output directory, never back into the repo.

import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

function copyTree(name) {
  const from = join(here, name);
  const to = join(outDir, name);
  if (!existsSync(from)) throw new Error(`hand-in: ${name}/ is missing beside main.ts`);
  rmSync(to, { recursive: true, force: true });
  cpSync(from, to, { recursive: true });
  return to;
}

mkdirSync(outDir, { recursive: true });
copyTree('game');
copyTree('screenshots');

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);
console.log(`ember-moth hand-in: wrote ${join(outDir, 'dossier.json')} (${dossier.byteLength} bytes)`);
