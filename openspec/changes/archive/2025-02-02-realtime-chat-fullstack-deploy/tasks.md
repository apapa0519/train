## 1. 项目与配置基础

- [x] 1.1 初始化 Node 项目（package.json、后端与前端目录结构）
- [x] 1.2 实现 YAML 配置加载：从 openspec/config.yaml 或环境变量指定路径加载，支持 `${VAR}` 替换为 process.env
- [x] 1.3 在 config.yaml 中补充 server.routes（如 chat、chat_stream、config）、可选 static、cors，供后端读取

## 2. 后端服务

- [x] 2.1 使用 Express/Fastify 创建 HTTP 服务，监听 config.server.port
- [x] 2.2 按 config.server.routes 注册路由：对话入口（如 POST /api/chat）、流式入口（如 GET/POST /api/chat/stream）、前端配置接口（如 GET /api/config）
- [x] 2.3 实现 Coze 流式代理：读 config.api、bots、conversation，向 Coze 发起 stream=true 请求，按 response_parsing 与 stream_events 解析并转发
- [x] 2.4 将 Coze 流式响应以 SSE 推送给前端（事件类型与内容字段来自 config）
- [x] 2.5 实现 GET /api/config：返回从前端可用的 routes、api_base 等（从 YAML 派生）

## 3. 前端应用

- [x] 3.1 创建前端项目（如 Vite + 简单 HTML/JS 或 React），包含输入框与消息展示区
- [x] 3.2 前端首次加载时请求 /api/config（或从 config 约定的路径）获取 API 基地址与流式路径
- [x] 3.3 实现提交 content 与智能体选择，调用后端流式接口（SSE 或 fetch + ReadableStream）
- [x] 3.4 实现打字机效果：按 config.real_time_chat.display（如 stream_flush_interval）逐段展示增量内容，直至结束事件

## 4. 静态与跨域（可选）

- [x] 4.1 若 config 中启用 static：后端托管前端构建产物（directory、fallback 来自 config）
- [x] 4.2 若前后端分离：按 config.cors 配置 CORS 中间件（origins、methods、allowed_headers）

## 5. 远程部署

- [x] 5.1 在 config 中增加可选 deploy 段（如 remote_dir、start_command），与 remote_ssh 并列
- [x] 5.2 实现部署脚本：读取 config.remote_ssh 与 config.deploy，建立 SSH 连接（host、port、username、password 或密钥）
- [x] 5.3 部署脚本：上传构建后的前端与后端到远程目录，远程执行安装依赖与启动/重启命令（从 config 读取或使用约定默认值）
