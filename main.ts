import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const dossierCaps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function stageDirectory(src: string, dest: string, required: boolean): void {
  if (!existsSync(src)) {
    if (required) throw new Error(`Required directory missing: ${src}`);
    mkdirSync(dest, { recursive: true });
    return;
  }
  mkdirSync(dest, { recursive: true });
  cpSync(src, dest, { recursive: true });
}

function packageSubmission(): void {
  mkdirSync(outputDir, { recursive: true });
  stageDirectory(join(repoRoot, 'game'), join(outputDir, 'game'), true);
  stageDirectory(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), false);
  const payload = buildDossier(outputDir, dossierCaps);
  writeFileSync(join(outputDir, 'dossier.json'), payload);
}

try {
  packageSubmission();
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`Dossier build refused [${err.limit ?? 'invalid'}]: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
