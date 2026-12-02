import assert from 'node:assert/strict';
import { join, resolve } from 'node:path';
import { describe, test } from 'node:test';
import { Config } from './config.ts';
import { resolveOmniDccPaths, resolvePythonRunner } from './paths.ts';

describe('resolveOmniDccPaths', () => {
  test('默认路径：未配置覆盖项 → 使用内置 submodule 与 $DSH_HOME/omnidcc', () => {
    const pkgRoot = resolve('/repo/dsh-omnidcc');
    const dshHome = resolve('/home/user/.dsh');
    const cfg = Config({});

    const paths = resolveOmniDccPaths(pkgRoot, cfg, { dshHome });

    assert.equal(paths.isExternalCheckout, false);
    assert.equal(paths.omnidccRoot, join(pkgRoot, 'upstream', 'omnidcc'));
    assert.equal(paths.skillsDir, join(pkgRoot, 'upstream', 'omnidcc', 'skills'));
    assert.equal(paths.dataRoot, join(dshHome, 'omnidcc', 'data'));
    assert.equal(paths.managedVenvDir, join(dshHome, 'omnidcc', '.venv'));
  });

  test('外部覆盖：指定 omnidccRoot 与 dataRoot → 标记为外部检出并使用覆盖路径', () => {
    const pkgRoot = resolve('/repo/dsh-omnidcc');
    const customRoot = resolve('/work/OmniDCC');
    const customData = resolve('/work/omnidcc-data');
    const cfg = Config({ omnidccRoot: customRoot, dataRoot: customData });

    const paths = resolveOmniDccPaths(pkgRoot, cfg, { dshHome: resolve('/home/user/.dsh') });

    assert.equal(paths.isExternalCheckout, true);
    assert.equal(paths.omnidccRoot, customRoot);
    assert.equal(paths.skillsDir, join(customRoot, 'skills'));
    assert.equal(paths.dataRoot, customData);
  });
});

describe('resolvePythonRunner', () => {
  const pkgRoot = resolve('/repo/dsh-omnidcc');
  const dshHome = resolve('/home/user/.dsh');

  test('显式 pythonPath：优先使用用户指定的 Python 解释器', () => {
    const cfg = Config({ pythonPath: '/custom/python.exe' });
    const paths = resolveOmniDccPaths(pkgRoot, cfg, { dshHome });

    const runner = resolvePythonRunner(paths, cfg, {
      platform: 'win32',
      pathExists: () => false,
    });

    assert.equal(runner.kind, 'python');
    assert.equal(runner.command, resolve('/custom/python.exe'));
    assert.deepEqual(runner.prefixArgs, []);
    assert.deepEqual(runner.env, {});
  });

  test('检出 .venv 优先：存在 omnidccRoot/.venv 时直接调用该虚拟环境 Python', () => {
    const cfg = Config({});
    const paths = resolveOmniDccPaths(pkgRoot, cfg, { dshHome });
    const expectedPython = join(paths.omnidccRoot, '.venv', 'Scripts', 'python.exe');

    const runner = resolvePythonRunner(paths, cfg, {
      platform: 'win32',
      pathExists: (target) => target === expectedPython,
    });

    assert.equal(runner.kind, 'python');
    assert.equal(runner.command, expectedPython);
  });

  test('托管 .venv 兜底：检出目录无 .venv 但 $DSH_HOME/omnidcc/.venv 存在时使用托管环境', () => {
    const cfg = Config({});
    const paths = resolveOmniDccPaths(pkgRoot, cfg, { dshHome });
    const managedPython = join(paths.managedVenvDir, 'bin', 'python');

    const runner = resolvePythonRunner(paths, cfg, {
      platform: 'linux',
      pathExists: (target) => target === managedPython,
    });

    assert.equal(runner.kind, 'python');
    assert.equal(runner.command, managedPython);
  });

  test('uv 回退：无现成 .venv 时回退到 uv run 并为内置包隔离 UV_PROJECT_ENVIRONMENT', () => {
    const cfg = Config({});
    const paths = resolveOmniDccPaths(pkgRoot, cfg, { dshHome });

    const runner = resolvePythonRunner(paths, cfg, {
      platform: 'win32',
      pathExists: () => false,
    });

    assert.equal(runner.kind, 'uv');
    assert.equal(runner.command, 'uv');
    assert.deepEqual(runner.prefixArgs, [
      'run',
      '--directory',
      paths.omnidccRoot,
      '--frozen',
      '--no-dev',
    ]);
    assert.equal(runner.env.UV_PROJECT_ENVIRONMENT, paths.managedVenvDir);
  });
});
