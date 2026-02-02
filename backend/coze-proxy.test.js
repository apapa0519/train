/**
 * Scenario 自动化测试 - realtime-chat spec
 * - Scenario: 根据配置解析增量内容
 */
import { describe, it } from 'node:test';
import assert from 'node:assert';
import { parseCozeStreamLine } from './coze-proxy.js';

const mockConfig = {
  stream_events: {
    message_delta: { event: 'conversation.message.delta' }
  },
  response_parsing: {
    content_fields: ['data.content'],
    end_markers: ['event: done', 'event: conversation.chat.completed'],
    error_handling: {
      detect: ['event: error', 'event: conversation.chat.failed']
    }
  }
};

describe('realtime-chat: 流式事件与内容解析由配置驱动', () => {
  it('Scenario: 根据配置解析增量内容 - WHEN 收到 Coze 流式数据 THEN 按 response_parsing 与 stream_events 解析 content、isDone、isError', () => {
    // 增量内容事件 (type: answer)
    const lineAnswer = 'data:{"event":"conversation.message.delta","type":"answer","content":"你好"}';
    const parsedAnswer = parseCozeStreamLine(lineAnswer, mockConfig);
    assert.ok(parsedAnswer, '解析结果存在');
    assert.strictEqual(parsedAnswer.content, '你好', 'content 从 data.content 解析');
    assert.strictEqual(parsedAnswer.isDone, false, '非结束事件');
    assert.strictEqual(parsedAnswer.isError, false, '非错误事件');

    // 结束事件
    const lineDone = 'event: done\ndata:{}';
    const parsedDone = parseCozeStreamLine(lineDone, mockConfig);
    assert.ok(parsedDone, '解析结果存在');
    assert.strictEqual(parsedDone.event, 'done', 'event 来自配置 end_markers');
    assert.strictEqual(parsedDone.isDone, true, 'isDone 为 true');

    // 错误事件
    const lineError = 'event: error\ndata:{"msg":"api error"}';
    const parsedError = parseCozeStreamLine(lineError, mockConfig);
    assert.ok(parsedError, '解析结果存在');
    assert.strictEqual(parsedError.event, 'error', 'event 来自配置 error_handling.detect');
    assert.strictEqual(parsedError.isError, true, 'isError 为 true');
  });

  it('空行或无效行返回 null', () => {
    assert.strictEqual(parseCozeStreamLine('', mockConfig), null);
    assert.strictEqual(parseCozeStreamLine('  \n  ', mockConfig), null);
  });
});
