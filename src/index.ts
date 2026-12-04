/**
 * DeepSeek Harness host plugin for OmniDCC.
 *
 * Mounts OmniDCC's Houdini, Nuke, and Maya stdio MCP servers through
 * `@deepseek-ai/dsh-mcp-client`, exposes upstream workflow skills through
 * `@deepseek-ai/dsh-skill-filesystem`, auto-installs missing DCC bridges when
 * enabled, and registers the `/omnidcc` status & setup command. Owns only DSH
 * integration and lifecycle wiring; never duplicates upstream OmniDCC Python logic.
 *
 * @module dsh-omnidcc
 */

import { existsSync } from 'node:fs';
import type { Context } from '@deepseek-ai/cordis';
import * as mcpClient from '@deepseek-ai/dsh-mcp-client';
import * as skillFilesystem from '@deepseek-ai/dsh-skill-filesystem';
import { registerOmniDccCommand } from './commands.ts';
import { assertValidOmniDccConfig, Config, type OmniDccConfig } from './config.ts';
import { inspectDccBridgeStatus, installDccBridges } from './dcc-setup.ts';
import { resolveOmniDccPaths, resolvePackageRoot, resolvePythonRunner } from './paths.ts';
import { buildMcpServerSpecs } from './servers.ts';
import type { PythonRunner, ResolvedOmniDccPaths } from './types.ts';

/** Cordis plugin name. */
export const name = 'dsh-omnidcc';

/** Required host services. */
export const inject: string[] = ['tools', 'skills'];

function hasMissingEnabledBridge(config: OmniDccConfig): boolean {
  const status = inspectDccBridgeStatus();
  return (
    (config.enableHoudini && !status.houdini.installed) ||
    (config.enableNuke && !status.nuke.installed) ||
    (config.enableMaya && !status.maya.installed)
  );
}

function scheduleAutoInstallDccBridges(
  ctx: Context,
  paths: ResolvedOmniDccPaths,
  runner: PythonRunner,
  config: OmniDccConfig,
): void {
  if (!config.autoInstallDccBridges || !hasMissingEnabledBridge(config)) {
    return;
  }

  const controller = new AbortController();
  ctx.effect(() => () => controller.abort(), 'dsh-omnidcc.auto-install-dcc');

  const logger = ctx.logger(name);
  // Intentional fire-and-forget startup task; cancelled via ctx.effect on plugin unload.
  void installDccBridges(paths, runner, config, 'auto', controller.signal)
    .then((result) => {
      if (controller.signal.aborted) return;
      const installed = result.results
        .filter((item) => item.status === 'installed')
        .map((item) => item.dcc);
      if (installed.length > 0) {
        logger.info('Auto-installed OmniDCC bridges: %s. Restart those DCC apps to load them.', installed.join(', '));
      }
      if (!result.ok) {
        logger.warn('Auto-install OmniDCC bridges finished with warnings; run `/omnidcc install-dcc` for details.');
      }
    })
    .catch((err: unknown) => {
      if (!controller.signal.aborted) {
        logger.warn('Auto-install OmniDCC bridges failed: %s', err instanceof Error ? err.message : String(err));
      }
    });
}

/**
 * Mount OmniDCC MCP servers, bundled workflow skills, optional DCC bridge auto-install,
 * and the `/omnidcc` command. All child plugins and registrations are disposed by Cordis.
 * @param ctx - Cordis host context.
 * @param config - resolved plugin configuration from `Config` schema.
 */
export function apply(ctx: Context, config: OmniDccConfig): void {
  assertValidOmniDccConfig(config);

  const packageRoot = resolvePackageRoot(import.meta.url);
  const paths = resolveOmniDccPaths(packageRoot, config);
  const runner = resolvePythonRunner(paths, config);
  const specs = buildMcpServerSpecs(paths, runner, config);

  if (!existsSync(paths.omnidccRoot)) {
    ctx.logger(name).warn(
      'OmniDCC root does not exist (%s). Run `git submodule update --init --recursive` or configure `omnidccRoot`.',
      paths.omnidccRoot,
    );
  }

  for (const spec of specs) {
    ctx.plugin(mcpClient, spec.config);
  }

  const mountSkills = config.enableSkills && existsSync(paths.skillsDir);
  if (mountSkills) {
    ctx.plugin(skillFilesystem, {
      providerName: name,
      includeDefaultRoots: false,
      bundledSkillDir: paths.skillsDir,
      watch: false,
    });
  }

  scheduleAutoInstallDccBridges(ctx, paths, runner, config);

  ctx.inject(['commands'], (commandCtx) => {
    registerOmniDccCommand(commandCtx, paths, runner, config, specs, mountSkills);
  });
}

export { Config };
export type { OmniDccConfig } from './config.ts';
export type {
  DccBridgeEntryStatus,
  DccBridgeStatusReport,
  DccInstallItemResult,
  DccInstallResult,
  DccInstallTarget,
  DccServerKey,
  McpServerSpec,
  PythonRunner,
  ResolvedOmniDccPaths,
} from './types.ts';
