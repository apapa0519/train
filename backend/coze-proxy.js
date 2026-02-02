import fetch from 'node-fetch';

/**
 * 向 Coze API 发起流式对话请求
 * @param {object} config - 完整配置对象
 * @param {string} content - 用户输入内容
 * @param {string} botId - 智能体 ID（可选，默认从 config 读取）
 * @returns {Promise<Response>} fetch Response 对象（流式）
 */
export async function createCozeStream(config, content, botId) {
  const api = config.api;
  const bots = config.bots;
  const conversation = config.conversation;
  
  // 确定使用的 bot_id
  const selectedBotId = botId || bots?.agile_training?.bot_id;
  if (!selectedBotId) {
    throw new Error('bot_id is required');
  }
  
  // 构建请求体（从 conversation.template 或对应 bot 配置）
  const payload = {
    bot_id: selectedBotId,
    user_id: conversation?.template?.user_id || '123',
    stream: true,
    additional_messages: [
      {
        role: config.real_time_chat?.messages?.user?.role || 'user',
        type: config.real_time_chat?.messages?.user?.type || 'question',
        content_type: config.real_time_chat?.messages?.user?.content_type || 'text',
        content: content
      }
    ]
  };
  
  // 构建请求头（从 config.api.authorization 和 headers）
  const headers = {
    'Content-Type': api.headers?.['Content-Type'] || 'application/json'
  };
  
  if (api.authorization) {
    const authType = api.authorization.type || 'Bearer';
    const token = api.authorization.token;
    headers['Authorization'] = `${authType} ${token}`;
  }
  
  // 发起流式请求
  const response = await fetch(api.url, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload)
  });
  
  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Coze API error: ${response.status} ${errorText}`);
  }
  
  return response;
}

/**
 * 解析 Coze 流式响应并提取内容
 * @param {string} line - SSE 数据行
 * @param {object} config - 配置对象（用于 response_parsing）
 * @returns {object|null} { event, content, isDone, isError }
 */
export function parseCozeStreamLine(line, config) {
  if (!line || line.trim() === '') {
    return null;
  }
  
  // SSE 格式：event: xxx 或 data: {...}
  let eventType = null;
  let data = null;
  
  const lines = line.split('\n');
  for (const l of lines) {
    if (l.startsWith('event:')) {
      eventType = l.substring(6).trim();
    } else if (l.startsWith('data:')) {
      const dataStr = l.substring(5).trim();
      try {
        data = JSON.parse(dataStr);
      } catch (e) {
        // 忽略非 JSON 数据
      }
    }
  }
  
  if (!eventType && !data) {
    return null;
  }
  
  // 从 config 读取事件类型与字段映射
  const streamEvents = config.stream_events || {};
  const responseParsing = config.response_parsing || {};
  
  // 判断是否为增量内容事件
  const deltaEvent = streamEvents.message_delta?.event || 'conversation.message.delta';
  const isDelta = eventType === deltaEvent || (data && data.type === 'answer');
  
  // 判断是否为结束事件
  const endMarkers = responseParsing.end_markers || ['event: done', 'event: conversation.chat.completed'];
  const isDone = endMarkers.some(marker => {
    if (marker.startsWith('event:')) {
      const markerEvent = marker.substring(6).trim();
      return eventType === markerEvent;
    }
    return false;
  });
  
  // 判断是否为错误事件
  const errorDetect = responseParsing.error_handling?.detect || ['event: error', 'event: conversation.chat.failed'];
  const isError = errorDetect.some(marker => {
    if (marker.startsWith('event:')) {
      const markerEvent = marker.substring(6).trim();
      return eventType === markerEvent;
    }
    return false;
  });
  
  // 提取内容
  let content = null;
  
  // Coze 实际返回格式：直接在 data 对象中有 content 字段
  if (data && data.content && data.type === 'answer') {
    content = data.content;
  }
  
  return {
    event: eventType,
    content,
    isDone,
    isError,
    rawData: data
  };
}
