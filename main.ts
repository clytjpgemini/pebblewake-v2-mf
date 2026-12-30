// PEBBLEWAKE: Grand Highland Curling — entry bundler for make.fun.
// Copies game/ and screenshots/ into the output directory and writes dossier.json
// using the unmodified vendored makefun-game.ts library.

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DossierError,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const ROOT_DIR = fileURLToPath(new URL('.', import.meta.url));
const OUTPUT_DIR = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

const DOSSIER_CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: {
    max: 4,
    max_bytes: 262144,
  },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyDirectory(src: string, dest: string): void {
  mkdirSync(dest, { recursive: true });
  cpSync(src, dest, { recursive: true, verbatimSymlinks: true });
}

function summarizeGameDir(gameDir: string): { files: number; bytes: number } {
  let files = 0;
  let bytes = 0;
  const stack = [gameDir];
  while (stack.length > 0) {
    const current = stack.pop()!;
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const fullPath = join(current, entry.name);
      const st = lstatSync(fullPath);
      if (st.isDirectory()) {
        stack.push(fullPath);
      } else if (st.isFile()) {
        files++;
        bytes += st.size;
      }
    }
  }
  return { files, bytes };
}

function main(): void {
  const gameSrc = join(ROOT_DIR, 'game');
  const shotsSrc = join(ROOT_DIR, 'screenshots');
  const gameDest = join(OUTPUT_DIR, 'game');
  const shotsDest = join(OUTPUT_DIR, 'screenshots');
  const dossierPath = join(OUTPUT_DIR, 'dossier.json');

  mkdirSync(OUTPUT_DIR, { recursive: true });
  copyDirectory(gameSrc, gameDest);

  if (existsSync(shotsSrc)) {
    copyDirectory(shotsSrc, shotsDest);
  } else {
    mkdirSync(shotsDest, { recursive: true });
  }

  try {
    const dossierBytes = buildDossier(OUTPUT_DIR, DOSSIER_CAPS);
    writeFileSync(dossierPath, dossierBytes);
    const stats = summarizeGameDir(gameDest);
    if (process.env.PEBBLEWAKE_VERBOSE === '1') {
      console.log(`pebblewake dossier written: ${dossierBytes.length} bytes (${stats.files} game files, ${stats.bytes} bytes)`);
    }
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`dossier rejected (${err.limit ?? 'input'}): ${err.message}`);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
}

main();
