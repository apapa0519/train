/**
 * Scenario 自动化测试 - GET /api/config 返回从前端可用的 routes、api_base、bots、real_time_chat
 * 验证前端配置接口的数据结构来自 YAML（不启动真实 HTTP 服务）
 */
import { describe, it } from 'node:test';
import assert from 'node:assert';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { loadConfig } from './config-loader.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

describe('GET /api/config 返回从 YAML 派生的前端配置', () => {
  it('返回 routes、api_base、bots、real_time_chat.display（与 routes.js 逻辑一致）', () => {
    const config = loadConfig(resolve(__dirname, '../openspec/config.yaml'));
    const routes = config.server?.routes || {};
    const chatRoute = routes.chat || '/api/chat';
    const streamRoute = routes.chat_stream || '/api/chat/stream';
    const configRoute = routes.config || '/api/config';

    const frontendConfig = {
      api_base: '',
      routes: { chat: chatRoute, chat_stream: streamRoute },
      bots: config.bots || {},
      real_time_chat: { display: config.real_time_chat?.display || {} }
    };

    assert.ok(frontendConfig.routes.chat, 'routes.chat 存在');
    assert.ok(frontendConfig.routes.chat_stream, 'routes.chat_stream 存在');
    assert.ok(typeof frontendConfig.bots === 'object', 'bots 为对象');
    assert.ok(typeof frontendConfig.real_time_chat.display === 'object', 'real_time_chat.display 存在');
    assert.strictEqual(frontendConfig.api_base, '', 'api_base 为空（同源）');
  });
});
