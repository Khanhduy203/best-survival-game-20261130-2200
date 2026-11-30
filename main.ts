// main.ts — entrypoint for the Emberfall Isle survival game.
// Copies game/ and screenshots/ from this repository into the output
// directory, then writes the make.fun dossier (dossier.json) for them with
// buildDossier from vendor/makefun-game.ts. Node standard library only.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648
};

function copyEntryDir(name: string): void {
  const src = join(repoRoot, name);
  const dst = join(out, name);
  if (!existsSync(src)) throw new Error(`main.ts: ${name}/ is missing from the repository`);
  cpSync(src, dst, { recursive: true });
}

function checkScreenshots(): void {
  // Fail fast with a clear message if the screenshots are missing or the
  // count is outside the 3–4 the gate allows, instead of letting the
  // dossier builder fail later with a less obvious error.
  const dir = join(repoRoot, 'screenshots');
  if (!existsSync(dir)) throw new Error('main.ts: screenshots/ is missing from the repository');
  const files = readdirSync(dir).filter((f) => !f.startsWith('.'));
  if (files.length < 3 || files.length > 4) {
    throw new Error(`main.ts: screenshots/ must hold 3 or 4 images, found ${files.length}`);
  }
}

function main(): void {
  mkdirSync(out, { recursive: true });
  checkScreenshots();
  // Start clean so a stale file from an earlier run can never leak in.
  for (const name of ['game', 'screenshots']) {
    const dst = join(out, name);
    if (existsSync(dst)) rmSync(dst, { recursive: true, force: true });
  }
  copyEntryDir('game');
  copyEntryDir('screenshots');
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`main.ts: wrote ${join(out, 'dossier.json')} (${dossier.length} bytes)`);
}

try {
  main();
} catch (err) {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
}
