import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { describe, test } from 'node:test';
import { Config as McpConfig } from '@deepseek-ai/dsh-mcp-client';
import { assertValidOmniDccConfig, Config } from './config.ts';
import { resolveOmniDccPaths, resolvePythonRunner } from './paths.ts';
import { buildMcpServerSpecs } from './servers.ts';

describe('buildMcpServerSpecs', () => {
  const pkgRoot = resolve('/repo/dsh-omnidcc');
  const dshHome = resolve('/home/user/.dsh');

  test('默认配置：启用 Houdini 与 Nuke，关闭 Maya，端口与环境变量符合上游约定', () => {
    const cfg = Config({});
    const paths = resolveOmniDccPaths(pkgRoot, cfg, { dshHome });
    const runner = resolvePythonRunner(paths, cfg, {
      platform: 'win32',
      pathExists: () => false,
    });

    const specs = buildMcpServerSpecs(paths, runner, cfg);

    assert.deepEqual(
      specs.map((spec) => spec.serverName),
      ['omnidcc-houdini', 'omnidcc-nuke'],
    );

    const houdini = specs[0];
    assert.equal(houdini.config.transport, 'stdio');
    assert.equal(houdini.config.env.HOUDINI_PORT, '18186');
    assert.equal(houdini.config.env.HOUDINI_HOST, '127.0.0.1');
    assert.equal(houdini.config.env.FXHOUDINIMCP_AUTO_LAYOUT, '0');
    assert.equal(houdini.config.env.OMNIDCC_DATA_ROOT, paths.dataRoot);
    assert.deepEqual(houdini.config.args.slice(-2), ['-m', 'omnidcc']);

    const nuke = specs[1];
    assert.ok(nuke.config.args.includes('--group'));
    assert.ok(nuke.config.args.includes('nuke'));
    assert.deepEqual(nuke.config.args.slice(-4), ['-m', 'omnidcc.nuke_server', '--port', '8187']);
  });

  test('启用 Maya 与直接 Python 模式：不附加 --group nuke 且正确挂载三台服务', () => {
    const cfg = Config({
      enableMaya: true,
      pythonPath: '/venv/python.exe',
      houdiniAutoLayout: true,
    });
    const paths = resolveOmniDccPaths(pkgRoot, cfg, { dshHome });
    const runner = resolvePythonRunner(paths, cfg, { platform: 'win32' });

    const specs = buildMcpServerSpecs(paths, runner, cfg);

    assert.deepEqual(
      specs.map((spec) => spec.serverName),
      ['omnidcc-houdini', 'omnidcc-nuke', 'omnidcc-maya'],
    );
    for (const { config } of specs) {
      const parsed = McpConfig(config);
      assert.equal(parsed.toolLoading, 'eager');
      assert.equal(parsed.catalogDescriptionMaxLength, 160);
    }
    assert.equal(specs[0].config.env.FXHOUDINIMCP_AUTO_LAYOUT, '1');
    assert.deepEqual(specs[1].config.args, ['-m', 'omnidcc.nuke_server', '--port', '8187']);
    assert.deepEqual(specs[2].config.args, ['-m', 'omnidcc.maya.server']);
  });
});

describe('assertValidOmniDccConfig', () => {
  test('端口冲突：Houdini 与 Nuke 共享端口时抛出 RangeError', () => {
    const cfg = Config({ houdiniPort: 9000, nukePort: 9000 });
    assert.throws(() => assertValidOmniDccConfig(cfg), RangeError);
  });

  test('单边禁用：禁用 Nuke 时允许端口相同', () => {
    const cfg = Config({ enableNuke: false, houdiniPort: 9000, nukePort: 9000 });
    assert.doesNotThrow(() => assertValidOmniDccConfig(cfg));
  });
});
