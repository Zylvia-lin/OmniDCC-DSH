/**
 * Runtime configuration schema for `dsh-omnidcc`.
 * Single source of truth for defaults, bounds, and inferred TypeScript types.
 * @module dsh-omnidcc
 */

import z from '@deepseek-ai/schemastery';

/** Default Houdini bridge TCP port (matches upstream OmniDCC). */
export const DEFAULT_HOUDINI_PORT = 18186;
/** Default Nuke bridge TCP port (matches upstream OmniDCC). */
export const DEFAULT_NUKE_PORT = 8187;
/** Default per-tool call timeout: 1 hour for long FX simulations and renders. */
export const DEFAULT_TOOL_CALL_TIMEOUT_MS = 3_600_000;
/** Default MCP server startup budget in milliseconds. */
export const DEFAULT_STARTUP_TIMEOUT_MS = 30_000;

/** Runtime configuration for the OmniDCC DSH plugin. */
export interface OmniDccConfig {
  /** Optional path to a local OmniDCC git checkout; defaults to the bundled upstream submodule. */
  readonly omnidccRoot?: string;
  /** Optional persistent `OMNIDCC_DATA_ROOT`; defaults to `$DSH_HOME/omnidcc/data`. */
  readonly dataRoot?: string;
  /** Optional explicit Python executable; defaults to `.venv` auto-detection, then `uv run`. */
  readonly pythonPath?: string;
  /** `uv` executable name or path used when no prebuilt `.venv` is found. */
  readonly uvCommand: string;
  /** Mount the Houdini MCP server (`omnidcc-houdini`). */
  readonly enableHoudini: boolean;
  /** Mount the Nuke MCP server (`omnidcc-nuke`). */
  readonly enableNuke: boolean;
  /** Mount the Maya MCP server (`omnidcc-maya`). */
  readonly enableMaya: boolean;
  /** Register OmniDCC's bundled workflow skills (`skills/`) on `ctx.skills`. */
  readonly enableSkills: boolean;
  /** Loopback host for the Houdini bridge. */
  readonly houdiniHost: string;
  /** TCP port for the Houdini bridge. */
  readonly houdiniPort: number;
  /** TCP port for the Nuke bridge. */
  readonly nukePort: number;
  /** Tool call timeout in milliseconds. */
  readonly toolCallTimeoutMs: number;
  /** Initial MCP connection and tool discovery timeout in milliseconds. */
  readonly startupTimeoutMs: number;
  /** Whether plugin activation fails if an MCP server fails to start. */
  readonly failOnStartupError: boolean;
  /** Value for `FXHOUDINIMCP_AUTO_LAYOUT` (disabled by default to preserve artist layout). */
  readonly houdiniAutoLayout: boolean;
  /** Automatically install missing DCC-side bridges for enabled DCCs on plugin startup. */
  readonly autoInstallDccBridges: boolean;
}

/** Schemastery schema for `dsh-omnidcc` configuration. */
export const Config: z<Partial<OmniDccConfig>, OmniDccConfig> = z.object({
  omnidccRoot: z.string().description('Optional path to a local OmniDCC git checkout.'),
  dataRoot: z.string().description('Persistent OMNIDCC_DATA_ROOT directory (defaults to ~/.dsh/omnidcc/data).'),
  pythonPath: z.string().description('Explicit Python executable path (optional).'),
  uvCommand: z.string().default('uv').description('uv executable name or path used for fallback execution.'),
  enableHoudini: z.boolean().default(true).description('Enable the omnidcc-houdini MCP server.'),
  enableNuke: z.boolean().default(true).description('Enable the omnidcc-nuke MCP server.'),
  enableMaya: z.boolean().default(false).description('Enable the omnidcc-maya MCP server.'),
  enableSkills: z.boolean().default(true).description('Register OmniDCC workflow skills with DSH.'),
  houdiniHost: z.string().default('127.0.0.1').description('Houdini bridge host.'),
  houdiniPort: z
    .number()
    .min(1)
    .max(65535)
    .default(DEFAULT_HOUDINI_PORT)
    .description('Houdini bridge TCP port.'),
  nukePort: z
    .number()
    .min(1)
    .max(65535)
    .default(DEFAULT_NUKE_PORT)
    .description('Nuke bridge TCP port.'),
  toolCallTimeoutMs: z
    .number()
    .min(1_000)
    .default(DEFAULT_TOOL_CALL_TIMEOUT_MS)
    .description('MCP tool call timeout in milliseconds.'),
  startupTimeoutMs: z
    .number()
    .min(1_000)
    .default(DEFAULT_STARTUP_TIMEOUT_MS)
    .description('MCP server startup timeout in milliseconds.'),
  failOnStartupError: z
    .boolean()
    .default(false)
    .description('Fail plugin activation if an OmniDCC MCP server fails to start.'),
  houdiniAutoLayout: z
    .boolean()
    .default(false)
    .description('Enable FXHOUDINIMCP_AUTO_LAYOUT inside Houdini.'),
  autoInstallDccBridges: z
    .boolean()
    .default(true)
    .description('Automatically install missing Houdini/Nuke/Maya bridges on startup.'),
});

/**
 * Validate cross-field configuration invariants that schema bounds alone cannot express.
 * @param config - resolved plugin configuration.
 * @throws RangeError when Houdini and Nuke are both enabled on the same TCP port.
 */
export function assertValidOmniDccConfig(config: OmniDccConfig): void {
  if (config.enableHoudini && config.enableNuke && config.houdiniPort === config.nukePort) {
    throw new RangeError(
      `houdiniPort and nukePort cannot both be ${config.houdiniPort}; choose distinct ports.`,
    );
  }
}
