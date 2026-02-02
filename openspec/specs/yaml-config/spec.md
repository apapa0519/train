# Spec: yaml-config

**Purpose:** 后端与前端使用的接口地址、路由、端口、鉴权、流式事件、解析规则等均从 openspec/config.yaml（或环境变量覆盖）读取，代码中不硬编码。

## Requirements

### Requirement: 后端从 YAML 读取所有接口与运行配置

后端 SHALL 在启动时从 `openspec/config.yaml`（或由环境变量指定的配置文件路径）加载配置；api.url、api.authorization、api.headers、server.port、server.jwt_secret、bots、stream_events、response_parsing、conversation、real_time_chat 等 MUST 从该配置读取，不在代码中硬编码 URL、端口、路由路径、事件名或字段路径。

#### Scenario: 服务端口与 API 地址来自配置

- **WHEN** 后端启动
- **THEN** 后端 SHALL 使用 config 中 server.port 监听 HTTP，使用 config 中 api.url 与 api.authorization、api.headers 向 Coze 发起请求，且上述值均来自 YAML 或环境变量覆盖

#### Scenario: 路由路径来自配置

- **WHEN** 后端注册对话或流式接口
- **THEN** 路由路径（如 /api/chat、/api/chat/stream）SHALL 从 config 中 server.routes 或等价键读取；若 config 中未定义 routes，则允许使用约定默认值但 MUST 在文档中说明

### Requirement: 敏感配置支持环境变量覆盖

对于 api.authorization.token、remote_ssh.password、server.jwt_secret 等敏感字段，系统 SHALL 支持在 YAML 中使用占位符（如 `${COZE_API_TOKEN}`）并在运行时从 process.env 替换，以便生产环境不将明文密钥写入配置文件。

#### Scenario: 生产环境使用环境变量覆盖 token

- **WHEN** 配置中 api.authorization.token 为 `${COZE_API_TOKEN}` 且环境变量 COZE_API_TOKEN 已设置
- **THEN** 后端发起 Coze 请求时 SHALL 使用 process.env.COZE_API_TOKEN 的值作为 Bearer token
