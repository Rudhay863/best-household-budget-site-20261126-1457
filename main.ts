// main.ts — the entry's program: copies app/ and screenshots/ from this
// repository into the output directory and writes output/dossier.json with
// buildDossier from vendor/makefun-frontend.ts. Node 24 runs it directly.
// The output directory is MAKEFUN_OUTPUT_DIR, or /output in the grader.

import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

for (const name of ['app', 'screenshots']) {
  const source = join(repoRoot, name);
  if (!existsSync(source)) throw new Error(`main.ts: missing ${name}/ in the repository`);
  cpSync(source, join(outDir, name), { recursive: true });
}

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
  app_path_max_bytes: 1000,
});

writeFileSync(join(outDir, 'dossier.json'), dossier);
console.log(`dossier written: ${dossier.length} bytes`);
