// Packager for NOCTURNE OF THE DROWNED BELL.
//
// Copies the static game (game/) and its screenshots (screenshots/) into
// the output directory named by MAKEFUN_OUTPUT_DIR (falling back to
// /output), then writes dossier.json describing exactly what was copied,
// using the vendored buildDossier from make.fun.
//
// Runs under plain `node main.ts`: Node standard library only, erasable
// TypeScript, no build step and no dependencies. The copy is byte-for-
// byte and sorted, so two runs over the same inputs produce identical
// output trees.

import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here: string = dirname(fileURLToPath(import.meta.url));
const outputDir: string = process.env.MAKEFUN_OUTPUT_DIR || '/output';

// The caps this bounty grades against. Passing them here means a local
// run fails in exactly the places the scorer would refuse the entry.
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

// Empty the output directory's contents. The directory itself is left
// standing: the grader owns it, and removing it is both rude and, under
// the grader's unprivileged user, impossible.
function clearContents(dir: string): void {
  mkdirSync(dir, { recursive: true });
  for (const entry of readdirSync(dir)) {
    rmSync(join(dir, entry), { recursive: true, force: true });
  }
}

// Every file under `dir`, as paths relative to it, in sorted order so
// the copy (and any error) is deterministic.
function listFiles(dir: string): string[] {
  const found: string[] = [];
  const walk = (current: string): void => {
    const entries = readdirSync(current, { withFileTypes: true })
      .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    for (const entry of entries) {
      const full = join(current, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile()) found.push(relative(dir, full));
      else throw new Error(`refusing to copy special file: ${full}`);
    }
  };
  walk(dir);
  return found;
}

function copyTree(sourceDir: string, destDir: string): number {
  if (!existsSync(sourceDir) || !statSync(sourceDir).isDirectory()) {
    throw new Error(`missing input directory: ${sourceDir}`);
  }
  const files = listFiles(sourceDir);
  for (const rel of files) {
    const dest = join(destDir, rel);
    mkdirSync(dirname(dest), { recursive: true });
    copyFileSync(join(sourceDir, rel), dest);
  }
  return files.length;
}

function main(): void {
  clearContents(outputDir);
  const gameFiles = copyTree(join(here, 'game'), join(outputDir, 'game'));
  const shotFiles = copyTree(join(here, 'screenshots'), join(outputDir, 'screenshots'));
  const dossier: Uint8Array = buildDossier(outputDir, CAPS);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  console.log(
    `drowned-bell: copied ${gameFiles} game file(s), ${shotFiles} screenshot(s), ` +
    `wrote dossier.json (${dossier.length} bytes) to ${outputDir}`,
  );
}

main();
