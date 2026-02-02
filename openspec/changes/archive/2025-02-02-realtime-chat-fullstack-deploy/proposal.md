# Proposal: 实时对话全栈与远程部署

## Why

需要在本项目中实现「用户输入 content + 选定智能体」的实时对话能力：智能体回复以流式返回，前端以打字机效果展示；所有接口与配置从 YAML 读取、不硬编码；技术栈为 Node.js，并支持将前后端部署到远程服务器（基于现有 config 中的 remote_ssh）。

## What Changes

- **后端**：新增 Node 服务，从 `openspec/config.yaml` 读取 api、server、bots、stream_events、response_parsing、conversation、real_time_chat 等配置，对外提供对话接口与流式接口（如 SSE），无硬编码 URL/路由/端口。
- **前端**：新增 Web 前端，提供输入框与消息展示区，调用后端流式接口，按 `real_time_chat.display` 等配置实现打字机效果；前端调用的 API 路径与基地址从配置或后端下发的 config 获取。
- **部署**：支持通过 SSH 将项目部署到远程服务器（使用 config 中 remote_ssh：host、port、username、password），部署流程可配置化（如远程目录、启动命令），便于一键或脚本化部署。

## Capabilities

### New Capabilities

- **realtime-chat**: 用户输入 content 与选定智能体进行实时对话；后端转发 Coze 流式请求，前端接收流式数据并以打字机效果展示回复；事件类型与内容字段由 YAML 配置驱动。
- **yaml-config**: 后端与前端使用的接口地址、路由、端口、鉴权、流式事件、解析规则等均从 `openspec/config.yaml`（或环境变量覆盖）读取，代码中不硬编码。
- **remote-deploy**: 基于 config 中 remote_ssh 与可选部署配置，将构建后的前后端部署到远程服务器（上传、安装依赖、启动/重启服务），流程可配置。

### Modified Capabilities

- （无：当前无现有 spec 需修改）

## Impact

- **新增**：Node 后端应用（端口等由 server 配置）、前端应用（构建产物可由后端托管或独立部署）、部署脚本或工具（读取 YAML 执行 SSH/上传/启动）。
- **依赖**：Coze API（已有 config）、远程服务器可 SSH 访问（已有 remote_ssh 配置）。
- **配置**：以 `openspec/config.yaml` 为唯一配置源；敏感信息建议支持环境变量覆盖（如 token、password、jwt_secret）。
