/**
 * Sync the `upstream/omnidcc` git submodule to the latest commit on upstream `main`.
 * Usage: `npm run sync:upstream`
 */

import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const upstreamDir = join(rootDir, 'upstream', 'omnidcc');

function git(args, cwd = rootDir) {
  return execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
}

function listSkillNames(skillsDir) {
  if (!existsSync(skillsDir)) return [];
  return readdirSync(skillsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(join(skillsDir, entry.name, 'SKILL.md')))
    .map((entry) => entry.name)
    .sort();
}

const beforeRev = existsSync(join(upstreamDir, '.git'))
  ? git(['rev-parse', '--short', 'HEAD'], upstreamDir)
  : '(uninitialized)';

console.log(`[sync:upstream] Current upstream/omnidcc commit: ${beforeRev}`);
execFileSync('git', ['submodule', 'update', '--init', '--recursive'], {
  cwd: rootDir,
  stdio: 'inherit',
});
execFileSync('git', ['submodule', 'update', '--remote', '--merge', 'upstream/omnidcc'], {
  cwd: rootDir,
  stdio: 'inherit',
});

const afterRev = git(['rev-parse', '--short', 'HEAD'], upstreamDir);
const upstreamLicense = join(upstreamDir, 'LICENSE');
if (existsSync(upstreamLicense)) {
  copyFileSync(upstreamLicense, join(rootDir, 'LICENSE'));
}

const skills = listSkillNames(join(upstreamDir, 'skills'));
console.log(`[sync:upstream] Updated upstream/omnidcc commit: ${afterRev}`);
console.log(`[sync:upstream] Discovered skills (${skills.length}): ${skills.join(', ') || '(none)'}`);

if (beforeRev === afterRev) {
  console.log('[sync:upstream] Already up to date.');
} else {
  console.log('\n[sync:upstream] Upstream commits pulled:');
  const log = git(['log', '--oneline', `${beforeRev}..${afterRev}`], upstreamDir);
  console.log(log || '(no commit summary)');
  console.log('\nNext steps: run `npm run build && npm test`, then commit the updated `upstream/omnidcc` pointer.');
}
