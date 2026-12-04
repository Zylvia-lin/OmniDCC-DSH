/**
 * Shared readonly types for the dsh-omnidcc host plugin.
 * @module dsh-omnidcc
 */

import type { Config as McpClientConfig } from '@deepseek-ai/dsh-mcp-client';

/** Supported OmniDCC MCP bridge server keys. */
export type DccServerKey = 'houdini' | 'nuke' | 'maya';

/** Target selector accepted by `/omnidcc install-dcc`. */
export type DccInstallTarget = 'auto' | 'all' | DccServerKey;

/** Local installation status of one DCC-side bridge. */
export interface DccBridgeEntryStatus {
  readonly dcc: DccServerKey;
  readonly installed: boolean;
  readonly configPath?: string;
}

/** Aggregated local status for Houdini, Nuke, and Maya bridges. */
export interface DccBridgeStatusReport {
  readonly houdini: DccBridgeEntryStatus;
  readonly nuke: DccBridgeEntryStatus;
  readonly maya: DccBridgeEntryStatus;
}

/** Per-DCC outcome returned by `scripts/install-dcc-bridges.py`. */
export interface DccInstallItemResult {
  readonly dcc: DccServerKey;
  readonly status: 'installed' | 'skipped' | 'error';
  readonly path?: string;
  readonly port?: number;
  readonly reason?: string;
  readonly error?: string;
}

/** Aggregate result returned by `installDccBridges`. */
export interface DccInstallResult {
  readonly ok: boolean;
  readonly results: readonly DccInstallItemResult[];
  readonly stderr?: string;
}

/** Resolved command strategy for launching OmniDCC Python MCP modules. */
export interface PythonRunner {
  /** Whether OmniDCC runs directly via a Python binary or through `uv run`. */
  readonly kind: 'python' | 'uv';
  /** Executable name or absolute path. */
  readonly command: string;
  /** Arguments prepended before `-m <module>`. */
  readonly prefixArgs: readonly string[];
  /** Extra environment variables required by this runner strategy. */
  readonly env: Readonly<Record<string, string>>;
}

/** Resolved filesystem locations used by the plugin at runtime. */
export interface ResolvedOmniDccPaths {
  /** Root directory of the installed `dsh-omnidcc` package. */
  readonly packageRoot: string;
  /** Root directory of the OmniDCC Python project (bundled submodule or external checkout). */
  readonly omnidccRoot: string;
  /** Directory containing OmniDCC workflow skills (`SKILL.md` bundles). */
  readonly skillsDir: string;
  /** Persistent `OMNIDCC_DATA_ROOT` directory for SQLite memory and module manuals. */
  readonly dataRoot: string;
  /** Managed virtual environment path under `$DSH_HOME/omnidcc/.venv`. */
  readonly managedVenvDir: string;
  /** True when `omnidccRoot` was explicitly pointed at an external local checkout. */
  readonly isExternalCheckout: boolean;
}

/** One configured MCP server instance to mount through `@deepseek-ai/dsh-mcp-client`. */
export interface McpServerSpec {
  readonly key: DccServerKey;
  readonly serverName: string;
  readonly config: Extract<McpClientConfig, { transport: 'stdio' }>;
}

/** Filesystem probe hooks injected for deterministic unit testing. */
export interface PathProbeOptions {
  readonly platform?: NodeJS.Platform;
  readonly pathExists?: (targetPath: string) => boolean;
  readonly dshHome?: string;
}
