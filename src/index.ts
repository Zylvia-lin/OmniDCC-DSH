/**
 * DeepSeek Harness host plugin for OmniDCC.
 *
 * Mounts OmniDCC's Houdini, Nuke, and Maya stdio MCP servers through
 * `@deepseek-ai/dsh-mcp-client`, exposes upstream workflow skills through
 * `@deepseek-ai/dsh-skill-filesystem`, and registers the `/omnidcc` status
 * command. Owns only DSH integration and lifecycle wiring; never duplicates
 * upstream OmniDCC Python logic.
 *
 * @module dsh-omnidcc
 */

import { existsSync } from 'node:fs';
import type { Context } from '@deepseek-ai/cordis';
import * as mcpClient from '@deepseek-ai/dsh-mcp-client';
import * as skillFilesystem from '@deepseek-ai/dsh-skill-filesystem';
import { registerOmniDccCommand } from './commands.ts';
import { assertValidOmniDccConfig, Config, type OmniDccConfig } from './config.ts';
import { resolveOmniDccPaths, resolvePackageRoot, resolvePythonRunner } from './paths.ts';
import { buildMcpServerSpecs } from './servers.ts';

/** Cordis plugin name. */
export const name = 'dsh-omnidcc';

/** Required host services. */
export const inject: string[] = ['tools', 'skills'];

/**
 * Mount OmniDCC MCP servers, bundled workflow skills, and the `/omnidcc` command.
 * All child plugins and command registrations are automatically disposed by Cordis
 * when this plugin is unloaded or reloaded.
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

  ctx.inject(['commands'], (commandCtx) => {
    registerOmniDccCommand(commandCtx, paths, runner, specs, mountSkills);
  });
}

export { Config };
export type { OmniDccConfig } from './config.ts';
export type { DccServerKey, McpServerSpec, PythonRunner, ResolvedOmniDccPaths } from './types.ts';
