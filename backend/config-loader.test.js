/**
 * Scenario 自动化测试 - yaml-config spec
 */
import { describe, it } from 'node:test';
import assert from 'node:assert';
import { fileURLToPath } from 'url';
import { resolve, dirname } from 'path';
import { loadConfig } from './config-loader.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

describe('yaml-config: 服务端口与 API 地址来自配置', () => {
  it('WHEN 后端启动 THEN 使用 config.server.port、api.url、api.authorization、api.headers', () => {
    const config = loadConfig(resolve(__dirname, '../openspec/config.yaml'));
    assert.ok(config.server, 'config.server 存在');
    assert.strictEqual(typeof config.server.port, 'number', 'server.port 来自配置');
    assert.ok(config.api, 'config.api 存在');
    assert.ok(config.api.url, 'api.url 来自配置');
    assert.ok(config.api.authorization, 'api.authorization 来自配置');
    assert.ok(config.api.headers, 'api.headers 来自配置');
  });
});

describe('yaml-config: 路由路径来自配置', () => {
  it('WHEN 注册对话或流式接口 THEN 路由路径从 config.server.routes 读取', () => {
    const config = loadConfig(resolve(__dirname, '../openspec/config.yaml'));
    const routes = config.server?.routes;
    assert.ok(routes, 'server.routes 存在');
    assert.ok(routes.chat, 'routes.chat 存在');
    assert.ok(routes.chat_stream, 'routes.chat_stream 存在');
    assert.ok(routes.config, 'routes.config 存在');
    assert.match(routes.chat, /^\/api\//, 'chat 为 API 路径');
    assert.match(routes.chat_stream, /stream/, 'chat_stream 包含 stream');
  });
});

describe('yaml-config: 生产环境使用环境变量覆盖 token', () => {
  it('WHEN api.authorization.token 为 ${COZE_API_TOKEN} 且环境变量已设置 THEN 使用 process.env 的值', () => {
    const fixturePath = resolve(__dirname, '../test/fixtures/config-env.yaml');
    const orig = process.env.COZE_API_TOKEN;
    process.env.COZE_API_TOKEN = 'test-secret-token-123';
    try {
      const config = loadConfig(fixturePath);
      assert.strictEqual(config.api.authorization.token, 'test-secret-token-123', 'token 被环境变量替换');
    } finally {
      if (orig !== undefined) process.env.COZE_API_TOKEN = orig;
      else delete process.env.COZE_API_TOKEN;
    }
  });
});
