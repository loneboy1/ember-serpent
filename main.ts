// main.ts — EMBER SERPENT's hand-in program.
//
// The grader runs this file twice in a sandbox with no network, a read-only
// copy of the repository, and a writable output directory. It copies game/
// and screenshots/ into the output directory and writes dossier.json with
// buildDossier from the kit's library (vendor/makefun-game.ts, unchanged).
// Both runs must write the same bytes.
//
// Output goes to MAKEFUN_OUTPUT_DIR when the kit sets it, and to /output
// otherwise: the grader's sandbox is read-only outside that directory, so
// no path inside the repository is ever written.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';

const REPO_ROOT = new URL('.', import.meta.url).pathname;
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR || '/output';

function copyTree(name: string): void {
  const from = join(REPO_ROOT, name);
  const to = join(OUTPUT_DIR, name);
  if (!existsSync(from)) {
    throw new Error(`missing ${name}/ in the repository`);
  }
  rmSync(to, { recursive: true, force: true });
  // Sorted, recursive copy: the same repository always writes the same
  // bytes, so the grader's two runs agree.
  cpSync(from, to, { recursive: true, dereference: false });
  void readdirSync(to);
}

function main(): void {
  mkdirSync(OUTPUT_DIR, { recursive: true });
  copyTree('game');
  copyTree('screenshots');
  const dossier = buildDossier(OUTPUT_DIR, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
  });
  writeFileSync(join(OUTPUT_DIR, 'dossier.json'), dossier);
}

main();
