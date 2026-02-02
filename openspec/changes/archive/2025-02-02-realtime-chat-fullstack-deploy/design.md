# Design: 实时对话全栈与远程部署

## Context

- 项目当前仅有 `openspec/config.yaml`，已包含 Coze API、智能体、流式事件、response_parsing、conversation、real_time_chat、remote_ssh、server 等配置；无后端与前端代码。
- 技术栈为 Node.js；要求所有接口与配置从 YAML 读取、不硬编码。
- 部署目标为远程服务器，SSH 连接信息已在 config 中（remote_ssh：host、port、username、password）。

## Goals / Non-Goals

**Goals:**

- 实现 Node 后端：读 YAML 启动服务，提供对话/流式接口，转发 Coze 流式响应。
- 实现 Web 前端：输入 content、选择智能体，调用后端流式接口，以打字机效果展示回复。
- 支持基于 YAML 的远程部署：通过 SSH 上传、安装、启动，部署路径与命令可配置。

**Non-Goals:**

- 不实现 Coze 平台本身；不实现用户注册/登录（若需鉴权，仅使用 config 中 server.jwt_secret 等已有约定）。
- 不实现多租户或复杂会话持久化；首版以单次对话流为主。
- 部署不要求 Kubernetes/容器；以单机 SSH + Node 进程（或 PM2）为主。

## Decisions

### 1. 流式协议：SSE（Server-Sent Events）

- **选择**：后端接收 Coze 流式响应后，以 SSE 向前端推送事件（如 message.delta、done）。
- **理由**：浏览器原生支持、单向流足够、实现简单；前端用 EventSource 或 fetch + ReadableStream 消费。
- **备选**：WebSocket（双向、复杂度更高，首版不采用）；裸 HTTP chunked（可行，但 SSE 语义更清晰）。

### 2. 配置源与敏感信息

- **选择**：后端启动时加载 `openspec/config.yaml`（或通过环境变量指定路径）；敏感字段（api.authorization.token、remote_ssh.password、server.jwt_secret）支持环境变量覆盖（如 `${COZE_API_TOKEN}` 在运行时替换为 process.env）。
- **理由**：满足「接口从 YAML 读」的同时，避免将生产密钥提交进仓库。
- **备选**：仅用环境变量、不读 YAML（违背「全部从 YAML 读」）；仅用 YAML（不利于生产安全）。

### 3. 后端框架

- **选择**：使用轻量 Node 框架（如 Express 或 Fastify）提供 HTTP + SSE；路由路径从 config 的 server.routes（或等价键）读取，不硬编码。
- **理由**：与现有「YAML 驱动」一致；生态成熟、便于流式响应与中间件（CORS、静态托管）。
- **备选**：原生 http 模块（可行但开发效率低）。

### 4. 前端获取 API 路径与基地址

- **选择**：后端提供「前端用配置」接口（如 GET /api/config），返回从 YAML 派生的 routes、api_base 等；前端首次加载时请求该接口并缓存，用于调用对话/流式接口。
- **理由**：单一数据源（YAML），前端零硬编码路径；便于多环境（dev/prod）切换。
- **备选**：构建时注入（需额外构建配置，且与环境强相关）。

### 5. 部署方式

- **选择**：部署脚本（Node 或 Shell）读取 config 中 remote_ssh 与可选 deploy 段（如 remote_dir、start_command）；通过 SSH 执行：上传构建产物与必要文件、远程 npm install、执行启动/重启命令（如 pm2 restart 或 node server.js）。
- **理由**：与「YAML 驱动」一致；满足「直接/opsx:ff 自动实现」时可由实现阶段产出可执行脚本。
- **备选**：CI 流水线（如 GitHub Actions）调用同一脚本，参数仍从 YAML 来。

## Risks / Trade-offs

| 风险 | 缓解 |
|------|------|
| YAML 中密码/ token 泄露 | 使用环境变量占位（如 `${VAR}`）并在文档中明确生产环境必须设置 env。 |
| Coze API 变更导致解析失败 | 已用 config 中 stream_events、response_parsing 抽象；事件名与字段路径可仅改 YAML。 |
| 远程部署 SSH 失败或权限问题 | 部署脚本需明确错误信息；可选支持 SSH 密钥替代密码（config 中增加 key 路径）。 |
| 打字机与流式节奏不一致 | 前端使用 real_time_chat.display.stream_flush_interval 等配置调节；必要时后端可做简单节流。 |

## Migration Plan

- **部署步骤**：本地构建前端 → 打包后端与依赖 → 按 YAML 通过 SSH 上传到远程目录 → 远程安装依赖 → 启动/重启服务。
- **回滚**：保留上一版构建产物或远程备份目录；部署脚本支持指定「回滚版本」或重新上传上一版并重启。

## Open Questions

- server 下是否在 YAML 中正式增加 routes、static、cors 等键（当前仅 port、jwt_secret）；若增加，实现阶段将严格按此结构读取。
- 远程是否使用 PM2/systemd：若采用，可在 config 的 deploy 段增加 process_manager 与 app_name，供部署脚本使用。
