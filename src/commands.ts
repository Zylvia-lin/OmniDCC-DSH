/**
 * Registers the `/omnidcc` diagnostic and DCC bridge setup slash command on `ctx.commands`.
 * Supports `/omnidcc` (status) and `/omnidcc install-dcc [auto|houdini|nuke|maya|all]`.
 * @module dsh-omnidcc
 */

import type { Context } from '@deepseek-ai/cordis';
import type { CommandInvocation, CommandResult } from '@deepseek-ai/dsh-commands';
import type { OmniDccConfig } from './config.ts';
import {
  formatDccInstallReport,
  inspectDccBridgeStatus,
  installDccBridges,
  parseDccInstallTarget,
} from './dcc-setup.ts';
import type {
  DccBridgeStatusReport,
  McpServerSpec,
  PythonRunner,
  ResolvedOmniDccPaths,
} from './types.ts';

/** Slash command name without leading slash. */
export const OMNIDCC_COMMAND_NAME = 'omnidcc';

function formatBridgeFlag(installed: boolean): string {
  return installed ? 'installed' : 'missing';
}

/**
 * Format a concise diagnostic status summary for `/omnidcc`.
 * @param paths - resolved OmniDCC directories.
 * @param runner - active Python/uv launcher.
 * @param specs - mounted MCP server specifications.
 * @param skillsEnabled - whether bundled workflow skills were mounted.
 * @param bridges - optional precomputed DCC bridge status report.
 * @returns plain-text status report.
 */
export function formatStatusReport(
  paths: ResolvedOmniDccPaths,
  runner: PythonRunner,
  specs: readonly McpServerSpec[],
  skillsEnabled: boolean,
  bridges: DccBridgeStatusReport = inspectDccBridgeStatus(),
): string {
  const servers = specs.length > 0
    ? specs.map((spec) => spec.serverName).join(', ')
    : '(none enabled)';

  return [
    'OmniDCC DSH Plugin Status',
    `- OmniDCC root: ${paths.omnidccRoot} (${paths.isExternalCheckout ? 'external checkout' : 'bundled submodule'})`,
    `- Data root: ${paths.dataRoot}`,
    `- Runner: ${runner.kind} (${runner.command})`,
    `- MCP servers: ${servers}`,
    `- Workflow skills: ${skillsEnabled ? paths.skillsDir : 'disabled'}`,
    `- DCC bridges: houdini=${formatBridgeFlag(bridges.houdini.installed)}, nuke=${formatBridgeFlag(bridges.nuke.installed)}, maya=${formatBridgeFlag(bridges.maya.installed)}`,
    '- Tip: run `/omnidcc install-dcc [auto|houdini|nuke|maya|all]` to install or repair DCC-side bridges.',
  ].join('\n');
}

async function handleOmniDccCommand(
  invocation: CommandInvocation,
  paths: ResolvedOmniDccPaths,
  runner: PythonRunner,
  config: OmniDccConfig,
  specs: readonly McpServerSpec[],
  skillsEnabled: boolean,
): Promise<CommandResult> {
  const raw = (invocation?.rawInput ?? '').trim();
  if (!raw || raw.toLowerCase() === 'status') {
    return {
      kind: 'success',
      text: formatStatusReport(paths, runner, specs, skillsEnabled),
    };
  }

  const [subcommand, ...rest] = raw.split(/\s+/);
  if (subcommand.toLowerCase() === 'install-dcc') {
    const target = parseDccInstallTarget(rest.join(' '));
    if (!target) {
      return {
        kind: 'error',
        text: `Unknown DCC target "${rest.join(' ')}". Expected one of: auto, houdini, nuke, maya, all.`,
      };
    }
    const result = await installDccBridges(paths, runner, config, target, invocation?.signal);
    return {
      kind: result.ok ? 'success' : 'error',
      text: formatDccInstallReport(result),
    };
  }

  return {
    kind: 'error',
    text: `Unknown subcommand "${subcommand}". Use "/omnidcc" or "/omnidcc install-dcc [auto|houdini|nuke|maya|all]".`,
  };
}

/**
 * Register the `/omnidcc` slash command on a context that has `commands` injected.
 * @param ctx - Cordis context with `ctx.commands` available.
 * @param paths - resolved OmniDCC directories.
 * @param runner - active Python/uv launcher.
 * @param config - resolved plugin configuration.
 * @param specs - mounted MCP server specifications.
 * @param skillsEnabled - whether bundled workflow skills were mounted.
 */
export function registerOmniDccCommand(
  ctx: Context,
  paths: ResolvedOmniDccPaths,
  runner: PythonRunner,
  config: OmniDccConfig,
  specs: readonly McpServerSpec[],
  skillsEnabled: boolean,
): void {
  ctx.effect(
    () =>
      ctx.commands.register({
        name: OMNIDCC_COMMAND_NAME,
        description: 'Show OmniDCC status or install DCC bridges (/omnidcc install-dcc).',
        input: { hint: 'install-dcc [auto|houdini|nuke|maya|all]' },
        handler: (invocation) =>
          handleOmniDccCommand(invocation, paths, runner, config, specs, skillsEnabled),
      }),
    'dsh-omnidcc.commands.register()',
  );
}
