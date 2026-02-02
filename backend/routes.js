import { app, config } from './server.js';
import { createCozeStream, parseCozeStreamLine } from './coze-proxy.js';

// 从 config 读取路由路径
const routes = config.server?.routes || {};
const chatRoute = routes.chat || '/api/chat';
const streamRoute = routes.chat_stream || '/api/chat/stream';
const configRoute = routes.config || '/api/config';

/**
 * POST /api/chat - 对话入口（非流式）
 */
app.post(chatRoute, async (req, res) => {
  try {
    const { content, bot_id } = req.body;
    
    if (!content) {
      return res.status(400).json({ error: 'content is required' });
    }
    
    // TODO: 实现 Coze 对话逻辑（任务 2.3）
    res.json({ message: 'Chat endpoint - to be implemented' });
  } catch (error) {
    console.error('Chat error:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/chat/stream - 流式对话入口（SSE）
 */
app.post(streamRoute, async (req, res) => {
  let streamEnded = false;
  
  try {
    const { content, bot_id } = req.body;
    
    if (!content) {
      return res.status(400).json({ error: 'content is required' });
    }
    
    // 设置 SSE 响应头
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    
    // 调用 Coze 流式 API
    const cozeResponse = await createCozeStream(config, content, bot_id);
    
    // 逐行读取 Coze 流式响应并转发给前端
    let buffer = '';
    
    cozeResponse.body.on('data', (chunk) => {
      if (streamEnded) return;
      
      buffer += chunk.toString();
      const lines = buffer.split('\n');
      buffer = lines.pop() || ''; // 保留不完整的行
      
      for (const line of lines) {
        if (streamEnded) break;
        
        const parsed = parseCozeStreamLine(line, config);
        
        if (parsed) {
          try {
            // 转发事件给前端（SSE 格式）
            if (parsed.event && !streamEnded) {
              res.write(`event: ${parsed.event}\n`);
            }
            
            // 发送数据
            const eventData = {
              content: parsed.content,
              isDone: parsed.isDone,
              isError: parsed.isError
            };
            
            if (!streamEnded) {
              res.write(`data: ${JSON.stringify(eventData)}\n\n`);
            }
            
            // 如果是结束或错误事件，关闭连接
            if (parsed.isDone || parsed.isError) {
              streamEnded = true;
              res.end();
            }
          } catch (writeError) {
            console.error('Write error:', writeError);
            streamEnded = true;
          }
        }
      }
    });
    
    cozeResponse.body.on('end', () => {
      if (streamEnded) return;
      
      try {
        // 处理剩余 buffer
        if (buffer.trim()) {
          const parsed = parseCozeStreamLine(buffer, config);
          if (parsed) {
            if (parsed.event) {
              res.write(`event: ${parsed.event}\n`);
            }
            res.write(`data: ${JSON.stringify({ content: parsed.content, isDone: true })}\n\n`);
          }
        }
        streamEnded = true;
        res.end();
      } catch (error) {
        console.error('End handler error:', error);
        streamEnded = true;
      }
    });
    
    cozeResponse.body.on('error', (error) => {
      if (streamEnded) return;
      
      console.error('Coze stream error:', error);
      try {
        res.write(`event: error\n`);
        res.write(`data: ${JSON.stringify({ error: error.message })}\n\n`);
        streamEnded = true;
        res.end();
      } catch (writeError) {
        console.error('Error handler write error:', writeError);
        streamEnded = true;
      }
    });
    
    // 客户端断开连接
    req.on('close', () => {
      streamEnded = true;
    });
    
  } catch (error) {
    console.error('Stream error:', error);
    if (!streamEnded && !res.headersSent) {
      res.status(500).json({ error: error.message });
    }
  }
});

/**
 * GET /api/config - 前端配置接口
 */
app.get(configRoute, (req, res) => {
  // 返回前端需要的配置（从 YAML 派生）
  const frontendConfig = {
    api_base: '', // 相对路径，前端用同源
    routes: {
      chat: chatRoute,
      chat_stream: streamRoute
    },
    bots: config.bots || {},
    real_time_chat: {
      display: config.real_time_chat?.display || {}
    }
  };
  
  res.json(frontendConfig);
});

console.log('Routes registered:');
console.log(`  POST ${chatRoute}`);
console.log(`  POST ${streamRoute}`);
console.log(`  GET ${configRoute}`);
