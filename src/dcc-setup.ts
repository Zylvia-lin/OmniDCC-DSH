/**
 * Local DCC bridge status detection and installer execution for Houdini, Nuke, and Maya.
 * Delegates file generation to `scripts/install-dcc-bridges.py`, which reuses upstream OmniDCC.
 * @module dsh-omnidcc
 */

import { execFile } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import type { OmniDccConfig } from './config.ts';
import type {
  DccBridgeEntryStatus,
  DccBridgeStatusReport,
  DccInstallResult,
  DccInstallTarget,
  PythonRunner,
  ResolvedOmniDccPaths,
} from './types.ts';

/** 5 minutes: accommodates first-time `uv sync` and pinned Nuke addon download. */
export const DCC_INSTALL_TIMEOUT_MS = 300_000;
const NUKE_MARKER = '# BEGIN OMNIDCC NUKE';

function collectDocumentsDirs(homeDir: string, env: NodeJS.ProcessEnv): readonly string[] {
  const raw = [join(homeDir, 'Documents')];
  if (env.OneDrive) {
    raw.push(join(env.OneDrive, 'Documents'));
  }
  return raw.filter((dir, index) => raw.indexOf(dir) === index && existsSync(dir));
}

function findHoudiniPrefDir(docDirs: readonly string[], env: NodeJS.ProcessEnv): string | undefined {
  const fromEnv = env.HOUDINI_USER_PREF_DIR?.trim();
  if (fromEnv && existsSync(fromEnv)) {
    return fromEnv;
  }

  const matches: Array<{ major: number; minor: number; dir: string }> = [];
  for (const docDir of docDirs) {
    let entries: string[];
    try {
      entries = readdirSync(docDir);
    } catch {
      continue;
    }
    for (const entry of entries) {
      const hit = /^houdini(\d+)\.(\d+)$/i.exec(entry);
      if (hit) {
        matches.push({
          major: Number(hit[1]),
          minor: Number(hit[2]),
          dir: join(docDir, entry),
        });
      }
    }
  }

  matches.sort((a, b) => b.major - a.major || b.minor - a.minor);
  return matches[0]?.dir;
}

function checkHoudiniBridge(docDirs: readonly string[], env: NodeJS.ProcessEnv): DccBridgeEntryStatus {
  const prefDir = findHoudiniPrefDir(docDirs, env);
  if (!prefDir) {
    return { dcc: 'houdini', installed: false };
  }
  const pkgPath = join(prefDir, 'packages', 'omnidcc.json');
  return { dcc: 'houdini', installed: existsSync(pkgPath), configPath: pkgPath };
}

function checkNukeBridge(homeDir: string): DccBridgeEntryStatus {
  const menuPath = join(homeDir, '.nuke', 'menu.py');
  if (!existsSync(menuPath)) {
    return { dcc: 'nuke', installed: false, configPath: menuPath };
  }
  try {
    const content = readFileSync(menuPath, 'utf8');
    return { dcc: 'nuke', installed: content.includes(NUKE_MARKER), configPath: menuPath };
  } catch {
    return { dcc: 'nuke', installed: false, configPath: menuPath };
  }
}

function checkMayaBridge(docDirs: readonly string[]): DccBridgeEntryStatus {
  for (const docDir of docDirs) {
    const modPath = join(docDir, 'maya', 'modules', 'omnidcc_maya.mod');
    if (existsSync(modPath)) {
      return { dcc: 'maya', installed: true, configPath: modPath };
    }
  }
  return { dcc: 'maya', installed: false };
}

/**
 * Inspect whether Houdini, Nuke, and Maya DCC-side OmniDCC bridges are installed locally.
 * @param options - optional overrides for deterministic tests.
 * @returns local installation status for all three DCCs.
 */
export function inspectDccBridgeStatus(
  options: { readonly homeDir?: string; readonly env?: NodeJS.ProcessEnv } = {},
): DccBridgeStatusReport {
  const home = options.homeDir ?? homedir();
  const env = options.env ?? process.env;
  const docDirs = collectDocumentsDirs(home, env);

  return {
    houdini: checkHoudiniBridge(docDirs, env),
    nuke: checkNukeBridge(home),
    maya: checkMayaBridge(docDirs),
  };
}

/**
 * Parse a user-supplied target argument for `/omnidcc install-dcc <target>`.
 * @param raw - raw token after `install-dcc` (may be empty).
 * @returns normalized target, or `undefined` when invalid.
 */
export function parseDccInstallTarget(raw: string): DccInstallTarget | undefined {
  const normalized = raw.trim().toLowerCase();
  if (normalized === '' || normalized === 'auto') return 'auto';
  if (normalized === 'all' || normalized === 'houdini' || normalized === 'nuke' || normalized === 'maya') {
    return normalized;
  }
  return undefined;
}

/**
 * Build the command and argv used to execute `scripts/install-dcc-bridges.py`.
 * @param paths - resolved OmniDCC directories.
 * @param runner - active Python or `uv` launcher.
 * @param config - resolved plugin configuration.
 * @param target - which DCC bridges to install.
 * @returns executable, argument vector, and extra environment variables.
 */
export function buildDccInstallInvocation(
  paths: ResolvedOmniDccPaths,
  runner: PythonRunner,
  config: Pick<OmniDccConfig, 'houdiniPort' | 'nukePort'>,
  target: DccInstallTarget,
): { readonly command: string; readonly args: readonly string[]; readonly env: Readonly<Record<string, string>> } {
  const scriptPath = join(paths.packageRoot, 'scripts', 'install-dcc-bridges.py');
  const needsNukeGroup = runner.kind === 'uv' && (target === 'auto' || target === 'all' || target === 'nuke');
  const prefix = needsNukeGroup ? [...runner.prefixArgs, '--group', 'nuke'] : [...runner.prefixArgs];

  return {
    command: runner.command,
    args: [
      ...prefix,
      scriptPath,
      '--omnidcc-root',
      paths.omnidccRoot,
      '--data-root',
      paths.dataRoot,
      '--target',
      target,
      '--houdini-port',
      String(config.houdiniPort),
      '--nuke-port',
      String(config.nukePort),
    ],
    env: {
      ...runner.env,
      OMNIDCC_DATA_ROOT: paths.dataRoot,
      PYTHONUTF8: '1',
    },
  };
}

/**
 * Execute `scripts/install-dcc-bridges.py` to install DCC-side bridges.
 * @param paths - resolved OmniDCC directories.
 * @param runner - active Python or `uv` launcher.
 * @param config - resolved plugin configuration.
 * @param target - which DCC bridges to install.
 * @param signal - optional cancellation signal.
 * @returns structured installation results per DCC.
 */
export function installDccBridges(
  paths: ResolvedOmniDccPaths,
  runner: PythonRunner,
  config: Pick<OmniDccConfig, 'houdiniPort' | 'nukePort'>,
  target: DccInstallTarget,
  signal?: AbortSignal,
): Promise<DccInstallResult> {
  const invocation = buildDccInstallInvocation(paths, runner, config, target);

  return new Promise((resolvePromise) => {
    execFile(
      invocation.command,
      [...invocation.args],
      {
        cwd: paths.omnidccRoot,
        env: { ...process.env, ...invocation.env },
        timeout: DCC_INSTALL_TIMEOUT_MS,
        signal,
        windowsHide: true,
      },
      (error, stdout, stderr) => {
        const lastLine = stdout.trim().split(/\r?\n/).pop() ?? '';
        try {
          const parsed = JSON.parse(lastLine) as DccInstallResult;
          if (parsed && Array.isArray(parsed.results)) {
            resolvePromise({
              ok: Boolean(parsed.ok) && !error,
              results: parsed.results,
              ...(stderr.trim() ? { stderr: stderr.trim() } : {}),
            });
            return;
          }
        } catch {
          // Fall through to structured error reporting below.
        }

        const detail = stderr.trim() || error?.message || 'Unknown installer failure';
        resolvePromise({
          ok: false,
          results: [{ dcc: 'houdini', status: 'error', error: detail }],
          ...(stderr.trim() ? { stderr: stderr.trim() } : {}),
        });
      },
    );
  });
}

/**
 * Format structured DCC bridge installation results into readable text for `/omnidcc`.
 * @param result - outcome returned by `installDccBridges`.
 * @returns human-readable summary.
 */
export function formatDccInstallReport(result: DccInstallResult): string {
  const lines = [result.ok ? 'OmniDCC DCC Bridge Installation Complete' : 'OmniDCC DCC Bridge Installation Finished with Errors'];
  for (const item of result.results) {
    if (item.status === 'installed') {
      const portNote = item.port ? ` (port ${item.port})` : '';
      lines.push(`- ${item.dcc}: installed${portNote} -> ${item.path ?? ''}`);
    } else if (item.status === 'skipped') {
      lines.push(`- ${item.dcc}: skipped (${item.reason ?? 'not detected'})`);
    } else {
      lines.push(`- ${item.dcc}: error (${item.error ?? 'failed'})`);
    }
  }
  lines.push('Restart any updated DCC software (Houdini / Nuke / Maya) for the bridge to load.');
  return lines.join('\n');
}
