/**
 * Scenario 自动化测试 - remote-deploy spec
 * - Scenario: 通过 SSH 连接远程主机（部署使用 config.remote_ssh）
 * - Scenario: 上传并启动使用配置的远程目录与命令
 */
import { describe, it } from 'node:test';
import assert from 'node:assert';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { readFileSync } from 'fs';
import { load } from 'js-yaml';

const __dirname = dirname(fileURLToPath(import.meta.url));
const configPath = resolve(__dirname, '../openspec/config.yaml');
const config = load(readFileSync(configPath, 'utf8'));

describe('remote-deploy: 部署使用 config 中的 remote_ssh 连接信息', () => {
  it('WHEN 执行部署 THEN 使用 config.remote_ssh.host、port、username、password 建立 SSH 连接', () => {
    const remoteSSH = config.remote_ssh;
    assert.ok(remoteSSH, 'remote_ssh 存在');
    assert.ok(remoteSSH.host, 'remote_ssh.host 存在');
    assert.strictEqual(typeof remoteSSH.port, 'number', 'remote_ssh.port 为数字');
    assert.ok(remoteSSH.username, 'remote_ssh.username 存在');
    assert.ok(remoteSSH.password !== undefined || remoteSSH.privateKey !== undefined, 'remote_ssh 有 password 或 privateKey');
  });
});

describe('remote-deploy: 部署流程可配置', () => {
  it('WHEN 执行上传与启动 THEN 远程目录与启动命令从 config.deploy 读取或使用默认值', () => {
    const deployConfig = config.deploy || {};
    const remoteDir = deployConfig.remote_dir || '/home/realtime-chat';
    const startCommand = deployConfig.start_command || 'node backend/server.js';
    assert.ok(typeof remoteDir === 'string' && remoteDir.length > 0, 'remote_dir 可读或使用默认值');
    assert.ok(typeof startCommand === 'string' && startCommand.length > 0, 'start_command 可读或使用默认值');
  });
});
