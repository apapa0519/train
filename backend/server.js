import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { loadConfig } from './config-loader.js';

// 加载配置
const config = loadConfig();

const app = express();

// 中间件
app.use(express.json());

// CORS 配置（从 config 读取）
if (config.server?.cors?.enabled) {
  app.use(cors({
    origin: config.server.cors.origins || '*',
    methods: config.server.cors.methods || ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: config.server.cors.allowed_headers || ['Content-Type', 'Authorization']
  }));
}

// 静态资源托管（从 config 读取）
if (config.server?.static?.enabled) {
  const staticDir = config.server.static.directory || 'frontend/dist';
  app.use(express.static(staticDir));
  
  // SPA fallback
  const fallback = config.server.static.fallback || 'index.html';
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) {
      return next();
    }
    res.sendFile(fallback, { root: staticDir });
  });
}

// 健康检查
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// 导入路由（在 app 定义后）
import('./routes.js');

// 启动服务
const port = config.server?.port || 3002;
const host = config.server?.host || '0.0.0.0';

app.listen(port, host, () => {
  console.log(`Server running on http://${host}:${port}`);
  console.log(`Routes configured from YAML:`);
  console.log(`  - Chat: ${config.server?.routes?.chat || '/api/chat'}`);
  console.log(`  - Stream: ${config.server?.routes?.chat_stream || '/api/chat/stream'}`);
  console.log(`  - Config: ${config.server?.routes?.config || '/api/config'}`);
});

// 导出 app 和 config 供路由使用
export { app, config };
