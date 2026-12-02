/**
 * Filesystem path and Python runner resolution for `dsh-omnidcc`.
 * Keeps user data and managed virtualenvs under `$DSH_HOME/omnidcc` so plugin
 * upgrades never wipe local knowledge bases or write inside `node_modules`.
 * @module dsh-omnidcc
 */

import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { dshHomePath, expandHomePath } from '@deepseek-ai/dsh-home-paths';
import type { OmniDccConfig } from './config.ts';
import type { PathProbeOptions, PythonRunner, ResolvedOmniDccPaths } from './types.ts';

/** Relative path of the upstream OmniDCC git submodule inside the package root. */
export const UPSTREAM_SUBMODULE_REL_PATH = join('upstream', 'omnidcc');

/**
 * Resolve the package root directory from a module URL located in `src/` or `lib/`.
 * @param moduleUrl - `import.meta.url` of a top-level source/built module.
 * @returns normalized absolute package root path.
 */
export function resolvePackageRoot(moduleUrl: string): string {
  return resolve(dirname(fileURLToPath(moduleUrl)), '..');
}

function venvPythonPath(venvDir: string, platform: NodeJS.Platform): string {
  return platform === 'win32'
    ? join(venvDir, 'Scripts', 'python.exe')
    : join(venvDir, 'bin', 'python');
}

function resolveUserPath(rawPath: string): string {
  return resolve(expandHomePath(rawPath.trim()));
}

/**
 * Resolve OmniDCC project, skill, data, and virtualenv directories.
 * @param packageRoot - absolute directory containing `package.json`.
 * @param config - resolved plugin configuration.
 * @param options - optional overrides for deterministic tests.
 * @returns immutable path bundle for runtime mounting.
 */
export function resolveOmniDccPaths(
  packageRoot: string,
  config: Pick<OmniDccConfig, 'omnidccRoot' | 'dataRoot'>,
  options: PathProbeOptions = {},
): ResolvedOmniDccPaths {
  const configuredRoot = config.omnidccRoot?.trim();
  const isExternalCheckout = Boolean(configuredRoot);
  const omnidccRoot = configuredRoot
    ? resolveUserPath(configuredRoot)
    : join(packageRoot, UPSTREAM_SUBMODULE_REL_PATH);

  const dshBase = options.dshHome
    ? join(resolve(options.dshHome), 'omnidcc')
    : dshHomePath('omnidcc');

  const configuredData = config.dataRoot?.trim();
  const dataRoot = configuredData ? resolveUserPath(configuredData) : join(dshBase, 'data');

  return {
    packageRoot,
    omnidccRoot,
    skillsDir: join(omnidccRoot, 'skills'),
    dataRoot,
    managedVenvDir: join(dshBase, '.venv'),
    isExternalCheckout,
  };
}

/**
 * Choose how to spawn OmniDCC Python MCP servers.
 * Priority: explicit `pythonPath` → checkout `.venv` → managed `$DSH_HOME/omnidcc/.venv` → `uv run`.
 * @param paths - resolved OmniDCC directories.
 * @param config - resolved plugin configuration.
 * @param options - optional platform and filesystem probes for testing.
 * @returns resolved runner command, prefix arguments, and runner-specific env vars.
 */
export function resolvePythonRunner(
  paths: ResolvedOmniDccPaths,
  config: Pick<OmniDccConfig, 'pythonPath' | 'uvCommand'>,
  options: PathProbeOptions = {},
): PythonRunner {
  const platform = options.platform ?? process.platform;
  const pathExists = options.pathExists ?? existsSync;

  const explicitPython = config.pythonPath?.trim();
  if (explicitPython) {
    return {
      kind: 'python',
      command: resolveUserPath(explicitPython),
      prefixArgs: [],
      env: {},
    };
  }

  const checkoutPython = venvPythonPath(join(paths.omnidccRoot, '.venv'), platform);
  if (pathExists(checkoutPython)) {
    return {
      kind: 'python',
      command: checkoutPython,
      prefixArgs: [],
      env: {},
    };
  }

  const managedPython = venvPythonPath(paths.managedVenvDir, platform);
  if (pathExists(managedPython)) {
    return {
      kind: 'python',
      command: managedPython,
      prefixArgs: [],
      env: {},
    };
  }

  return {
    kind: 'uv',
    command: config.uvCommand,
    prefixArgs: ['run', '--directory', paths.omnidccRoot, '--frozen', '--no-dev'],
    env: paths.isExternalCheckout ? {} : { UV_PROJECT_ENVIRONMENT: paths.managedVenvDir },
  };
}
