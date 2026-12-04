import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describe, test } from 'node:test';
import { Config } from './config.ts';
import {
  buildDccInstallInvocation,
  formatDccInstallReport,
  inspectDccBridgeStatus,
  parseDccInstallTarget,
} from './dcc-setup.ts';
import { resolveOmniDccPaths, resolvePythonRunner } from './paths.ts';

describe('inspectDccBridgeStatus', () => {
  test('空主目录：未检测到任何 DCC 桥接时全部返回 installed=false', () => {
    const tempHome = mkdtempSync(join(tmpdir(), 'dsh-omnidcc-empty-'));
    try {
      const report = inspectDccBridgeStatus({ homeDir: tempHome, env: {} });
      assert.equal(report.houdini.installed, false);
      assert.equal(report.nuke.installed, false);
      assert.equal(report.maya.installed, false);
    } finally {
      rmSync(tempHome, { recursive: true, force: true });
    }
  });

  test('已安装三端桥接：正确识别 Houdini/Nuke/Maya 配置文件与标记', () => {
    const tempHome = mkdtempSync(join(tmpdir(), 'dsh-omnidcc-full-'));
    try {
      const houdiniPkgDir = join(tempHome, 'Documents', 'houdini20.5', 'packages');
      mkdirSync(houdiniPkgDir, { recursive: true });
      writeFileSync(join(houdiniPkgDir, 'omnidcc.json'), '{}', 'utf8');

      const nukeDir = join(tempHome, '.nuke');
      mkdirSync(nukeDir, { recursive: true });
      writeFileSync(join(nukeDir, 'menu.py'), '# BEGIN OMNIDCC NUKE\n# END OMNIDCC NUKE\n', 'utf8');

      const mayaModDir = join(tempHome, 'Documents', 'maya', 'modules');
      mkdirSync(mayaModDir, { recursive: true });
      writeFileSync(join(mayaModDir, 'omnidcc_maya.mod'), '+ MAYAVERSION:2025 ...\n', 'utf8');

      const report = inspectDccBridgeStatus({ homeDir: tempHome, env: {} });
      assert.equal(report.houdini.installed, true);
      assert.equal(report.nuke.installed, true);
      assert.equal(report.maya.installed, true);
    } finally {
      rmSync(tempHome, { recursive: true, force: true });
    }
  });
});

describe('parseDccInstallTarget', () => {
  test('合法与非法目标解析', () => {
    assert.equal(parseDccInstallTarget(''), 'auto');
    assert.equal(parseDccInstallTarget('  AUTO '), 'auto');
    assert.equal(parseDccInstallTarget('houdini'), 'houdini');
    assert.equal(parseDccInstallTarget('nuke'), 'nuke');
    assert.equal(parseDccInstallTarget('maya'), 'maya');
    assert.equal(parseDccInstallTarget('all'), 'all');
    assert.equal(parseDccInstallTarget('blender'), undefined);
  });
});

describe('buildDccInstallInvocation', () => {
  test('uv 模式下 auto 目标自动附加 --group nuke 并传入端口与数据根', () => {
    const pkgRoot = resolve('/repo/dsh-omnidcc');
    const dshHome = resolve('/home/user/.dsh');
    const cfg = Config({ houdiniPort: 18190, nukePort: 8190 });
    const paths = resolveOmniDccPaths(pkgRoot, cfg, { dshHome });
    const runner = resolvePythonRunner(paths, cfg, { platform: 'win32', pathExists: () => false });

    const invocation = buildDccInstallInvocation(paths, runner, cfg, 'auto');

    assert.equal(invocation.command, 'uv');
    assert.ok(invocation.args.includes('--group'));
    assert.ok(invocation.args.includes('nuke'));
    assert.ok(invocation.args.includes(join(pkgRoot, 'scripts', 'install-dcc-bridges.py')));
    assert.ok(invocation.args.includes('18190'));
    assert.ok(invocation.args.includes('8190'));
    assert.equal(invocation.env.OMNIDCC_DATA_ROOT, paths.dataRoot);
  });
});

describe('formatDccInstallReport', () => {
  test('格式化安装、跳过与错误条目', () => {
    const text = formatDccInstallReport({
      ok: true,
      results: [
        { dcc: 'houdini', status: 'installed', path: 'C:/houdini20.5/packages/omnidcc.json', port: 18186 },
        { dcc: 'maya', status: 'skipped', reason: 'Maya user directory not found' },
      ],
    });
    assert.match(text, /houdini: installed \(port 18186\)/);
    assert.match(text, /maya: skipped/);
  });
});
