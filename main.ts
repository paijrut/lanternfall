// Lanternfall's hand-in program: the entry is this directory's game/ folder and its screenshots/,
// copied to the grader's output directory, then summarised into dossier.json — the one file the
// judge reads, holding the pictures and a text of the game's own source.
//
// Run it yourself with the output pointed somewhere local:
//   MAKEFUN_OUTPUT_DIR=out node main.ts
// and serve the game from game/ with `node serve.ts` (or any static server) to play it.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

/** The directory holding this program, game/ and screenshots/. */
const entryRoot = fileURLToPath(new URL('.', import.meta.url));

/** Where the grader wants the entry: /output inside its sandbox, or MAKEFUN_OUTPUT_DIR here. */
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** The scorer's own caps: the dossier keeps 160 KiB of source text and 4 pictures up to 256 KiB. */
const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** Copy a directory of the entry into the output, or make an empty one when it is absent. */
function handOver(folder: string, required: boolean): void {
  const from = join(entryRoot, folder);
  const to = join(outputDir, folder);
  if (existsSync(from)) {
    cpSync(from, to, { recursive: true });
    return;
  }
  if (required) throw new Error(`${folder}/ is missing from the entry`);
  mkdirSync(to, { recursive: true });
}

mkdirSync(outputDir, { recursive: true });
handOver('game', true);
handOver('screenshots', false);

try {
  writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, CAPS));
  console.log(`dossier.json written: ${join(outputDir, 'dossier.json')}`);
} catch (error) {
  if (!(error instanceof DossierError)) throw error;
  // The grader keeps a failed run's output to itself, so say plainly, here, what it would refuse.
  console.error(`main.ts: the entry was refused while building its dossier: ${error.message}`);
  console.error('main.ts: fix the file named above, then run this program again.');
  process.exitCode = 1;
}
