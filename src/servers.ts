/**
 * MCP stdio server specification builders for Houdini, Nuke, and Maya.
 * Produces pure configuration objects consumed by `@deepseek-ai/dsh-mcp-client`.
 * @module dsh-omnidcc
 */

import type { OmniDccConfig } from './config.ts';
import type { McpServerSpec, PythonRunner, ResolvedOmniDccPaths } from './types.ts';

const NO_PROXY_LOCAL = 'localhost,127.0.0.1,::1';
const CLOSE_TIMEOUT_MS = 5_000;

function baseEnv(
  paths: ResolvedOmniDccPaths,
  runner: PythonRunner,
): Record<string, string> {
  return {
    ...runner.env,
    OMNIDCC_DATA_ROOT: paths.dataRoot,
    NO_PROXY: NO_PROXY_LOCAL,
    PYTHONUTF8: '1',
  };
}

function buildModuleArgs(
  runner: PythonRunner,
  moduleName: string,
  extraModuleArgs: readonly string[] = [],
  uvExtraArgs: readonly string[] = [],
): string[] {
  const prefix = runner.kind === 'uv'
    ? [...runner.prefixArgs, ...uvExtraArgs]
    : [...runner.prefixArgs];
  return [...prefix, '-m', moduleName, ...extraModuleArgs];
}

/**
 * Build the enabled `@deepseek-ai/dsh-mcp-client` stdio specs for OmniDCC.
 * @param paths - resolved OmniDCC directories.
 * @param runner - resolved Python or `uv` launcher.
 * @param config - resolved plugin configuration.
 * @returns ordered list of enabled MCP server specifications.
 */
export function buildMcpServerSpecs(
  paths: ResolvedOmniDccPaths,
  runner: PythonRunner,
  config: OmniDccConfig,
): readonly McpServerSpec[] {
  const specs: McpServerSpec[] = [];
  const shared = {
    transport: 'stdio' as const,
    command: runner.command,
    cwd: paths.omnidccRoot,
    toolCallTimeoutMs: config.toolCallTimeoutMs,
    startupTimeoutMs: config.startupTimeoutMs,
    closeTimeoutMs: CLOSE_TIMEOUT_MS,
    toolLoading: 'eager' as const,
    catalogDescriptionMaxLength: 160,
    expandTemplates: false,
    failOnStartupError: config.failOnStartupError,
  };

  if (config.enableHoudini) {
    specs.push({
      key: 'houdini',
      serverName: 'omnidcc-houdini',
      config: {
        ...shared,
        serverName: 'omnidcc-houdini',
        args: buildModuleArgs(runner, 'omnidcc'),
        env: {
          ...baseEnv(paths, runner),
          HOUDINI_HOST: config.houdiniHost,
          HOUDINI_PORT: String(config.houdiniPort),
          FXHOUDINIMCP_AUTO_LAYOUT: config.houdiniAutoLayout ? '1' : '0',
        },
      },
    });
  }

  if (config.enableNuke) {
    specs.push({
      key: 'nuke',
      serverName: 'omnidcc-nuke',
      config: {
        ...shared,
        serverName: 'omnidcc-nuke',
        args: buildModuleArgs(
          runner,
          'omnidcc.nuke_server',
          ['--port', String(config.nukePort)],
          ['--group', 'nuke'],
        ),
        env: baseEnv(paths, runner),
      },
    });
  }

  if (config.enableMaya) {
    specs.push({
      key: 'maya',
      serverName: 'omnidcc-maya',
      config: {
        ...shared,
        serverName: 'omnidcc-maya',
        args: buildModuleArgs(runner, 'omnidcc.maya.server'),
        env: baseEnv(paths, runner),
      },
    });
  }

  return specs;
}
