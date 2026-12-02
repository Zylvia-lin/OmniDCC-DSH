/**
 * Registers the `/omnidcc` diagnostic slash command on `ctx.commands`.
 * Reports active paths, runner strategy, enabled MCP servers, and DCC setup hints.
 * @module dsh-omnidcc
 */

import { join } from 'node:path';
import type { Context } from '@deepseek-ai/cordis';
import type { CommandResult } from '@deepseek-ai/dsh-commands';
import type { McpServerSpec, PythonRunner, ResolvedOmniDccPaths } from './types.ts';

/** Slash command name without leading slash. */
export const OMNIDCC_COMMAND_NAME = 'omnidcc';

/**
 * Format a concise diagnostic status summary for `/omnidcc`.
 * @param paths - resolved OmniDCC directories.
 * @param runner - active Python/uv launcher.
 * @param specs - mounted MCP server specifications.
 * @param skillsEnabled - whether bundled workflow skills were mounted.
 * @returns plain-text status report.
 */
export function formatStatusReport(
  paths: ResolvedOmniDccPaths,
  runner: PythonRunner,
  specs: readonly McpServerSpec[],
  skillsEnabled: boolean,
): string {
  const servers = specs.length > 0
    ? specs.map((spec) => spec.serverName).join(', ')
    : '(none enabled)';
  const installerScript = join(paths.omnidccRoot, 'scripts', 'Install-OmniDCC.ps1');

  return [
    'OmniDCC DSH Plugin Status',
    `- OmniDCC root: ${paths.omnidccRoot} (${paths.isExternalCheckout ? 'external checkout' : 'bundled submodule'})`,
    `- Data root: ${paths.dataRoot}`,
    `- Runner: ${runner.kind} (${runner.command})`,
    `- MCP servers: ${servers}`,
    `- Workflow skills: ${skillsEnabled ? paths.skillsDir : 'disabled'}`,
    `- DCC bridge installer: ${installerScript}`,
  ].join('\n');
}

/**
 * Register the `/omnidcc` slash command on a context that has `commands` injected.
 * @param ctx - Cordis context with `ctx.commands` available.
 * @param paths - resolved OmniDCC directories.
 * @param runner - active Python/uv launcher.
 * @param specs - mounted MCP server specifications.
 * @param skillsEnabled - whether bundled workflow skills were mounted.
 */
export function registerOmniDccCommand(
  ctx: Context,
  paths: ResolvedOmniDccPaths,
  runner: PythonRunner,
  specs: readonly McpServerSpec[],
  skillsEnabled: boolean,
): void {
  ctx.effect(
    () =>
      ctx.commands.register({
        name: OMNIDCC_COMMAND_NAME,
        description: 'Show OmniDCC plugin paths, mounted MCP servers, and DCC bridge setup info.',
        handler: (): CommandResult => ({
          kind: 'success',
          text: formatStatusReport(paths, runner, specs, skillsEnabled),
        }),
      }),
    'dsh-omnidcc.commands.register()',
  );
}
