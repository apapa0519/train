# Spec: realtime-chat

**Purpose:** 用户与选定智能体进行实时对话；后端转发 Coze 流式请求，前端以打字机效果展示；事件与解析由 YAML 配置驱动。

## Requirements

### Requirement: 用户可与选定智能体进行实时对话

系统 SHALL 允许用户输入 content 并选择智能体（如 agile_training），后端 SHALL 使用 config 中 api、bots、conversation 等配置向 Coze 发起流式对话请求，并将流式响应转发给前端。

#### Scenario: 用户提交一条消息并收到流式回复

- **WHEN** 用户在前端输入 content、选择智能体并提交
- **THEN** 后端从 config 读取对应 bot_id、user_id、api.url、authorization 等，向 Coze 发起 stream=true 的请求，并将 Coze 的流式响应以 SSE 或等效方式推送给前端

#### Scenario: 前端以打字机效果展示回复

- **WHEN** 前端收到后端推送的增量内容（对应 conversation.message.delta 或等效事件）
- **THEN** 前端 SHALL 按 config 中 real_time_chat.display 的配置（如 stream_flush_interval）以打字机效果逐段或逐字展示内容，直至收到结束事件（如 done、conversation.chat.completed）

### Requirement: 流式事件与内容解析由配置驱动

后端 SHALL 使用 config 中 stream_events、response_parsing、real_time_chat.streaming 等配置解析 Coze 流式响应（事件类型、内容字段、结束标记、错误检测），不在代码中硬编码事件名或字段路径。

#### Scenario: 根据配置解析增量内容

- **WHEN** 后端收到 Coze 流式数据
- **THEN** 后端 SHALL 根据 response_parsing.content_fields（如 data.content）与 stream_events 中定义的事件名解析增量内容并转发给前端，结束与错误处理 SHALL 依据 response_parsing.end_markers 与 error_handling 配置
