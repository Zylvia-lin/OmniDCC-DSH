import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import * as plugin from './index.ts';

describe('dsh-omnidcc plugin contract', () => {
  test('Loader 契约：函数式插件只用命名导出且包含四件套', () => {
    assert.equal('default' in plugin, false, '函数式插件不得导出 default，否则 Loader 会丢失 inject');
    assert.equal(plugin.name, 'dsh-omnidcc');
    assert.deepEqual(plugin.inject, ['tools', 'skills']);
    assert.equal(typeof plugin.apply, 'function');
    assert.equal(typeof plugin.Config, 'function');
  });

  test('挂载与清理：按配置挂载 MCP 子插件、技能提供方与 /omnidcc 命令，卸载时释放命令', async () => {
    const mountedPlugins: Array<{ mod: unknown; config: unknown }> = [];
    const registeredCommands: Array<{
      name: string;
      handler: (invocation: { rawInput: string }) => Promise<unknown>;
    }> = [];
    let disposedCount = 0;

    const fakeCtx = {
      plugin(mod: unknown, config: unknown) {
        mountedPlugins.push({ mod, config });
      },
      logger() {
        return { info() {}, warn() {} };
      },
      effect(fn: () => () => void) {
        disposers.push(fn());
      },
      inject(_deps: string[], callback: (subCtx: unknown) => void) {
        callback({
          effect(fn: () => () => void) {
            const dispose = fn();
            disposers.push(dispose);
          },
          commands: {
            register(def: {
              name: string;
              handler: (invocation: { rawInput: string }) => Promise<unknown>;
            }) {
              registeredCommands.push(def);
              return () => {
                disposedCount += 1;
              };
            },
          },
        });
      },
    };
    const disposers: Array<() => void> = [];

    const cfg = plugin.Config({
      enableHoudini: true,
      enableNuke: true,
      enableMaya: false,
      autoInstallDccBridges: false,
    });
    plugin.apply(fakeCtx as never, cfg);

    // 2 MCP servers + 1 filesystem skill provider (upstream/omnidcc/skills exists in repo)
    assert.equal(mountedPlugins.length, 3);
    assert.equal(registeredCommands.length, 1);
    assert.equal(registeredCommands[0].name, 'omnidcc');

    const statusResult = (await registeredCommands[0].handler({ rawInput: '' })) as {
      kind: string;
      text: string;
    };
    assert.equal(statusResult.kind, 'success');
    assert.match(statusResult.text, /omnidcc-houdini/);
    assert.match(statusResult.text, /omnidcc-nuke/);
    assert.match(statusResult.text, /DCC bridges:/);

    for (const dispose of disposers) dispose();
    assert.equal(disposedCount, 1);
  });
});
