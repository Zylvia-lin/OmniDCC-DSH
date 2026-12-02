/**
 * Pre-build check & clean script for `dsh-omnidcc`:
 * 1. Verifies the upstream OmniDCC submodule is populated.
 * 2. Verifies `assets/icon.png` meets DSH's 256 KiB icon size limit.
 * 3. Cleans `lib/` before tsdown and tsc emit fresh artifacts.
 */

import { existsSync, rmSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const MAX_ICON_BYTES = 256 * 1024;
const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const upstreamPyproject = join(rootDir, 'upstream', 'omnidcc', 'pyproject.toml');
const iconPath = join(rootDir, 'assets', 'icon.png');
const libDir = join(rootDir, 'lib');

if (!existsSync(upstreamPyproject)) {
  console.error(
    'Missing upstream/omnidcc/pyproject.toml. Run `git submodule update --init --recursive` first.',
  );
  process.exit(1);
}

if (!existsSync(iconPath)) {
  console.error('Missing assets/icon.png.');
  process.exit(1);
}

const iconSize = statSync(iconPath).size;
if (iconSize > MAX_ICON_BYTES) {
  console.error(
    `assets/icon.png is ${iconSize} bytes, exceeding DSH limit of ${MAX_ICON_BYTES} bytes.`,
  );
  process.exit(1);
}

rmSync(libDir, { recursive: true, force: true });
