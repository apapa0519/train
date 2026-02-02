# Spec: remote-deploy

**Purpose:** 基于 config 中 remote_ssh 与可选 deploy 配置，将构建后的前后端部署到远程服务器（上传、安装依赖、启动/重启服务），流程可配置。

## Requirements

### Requirement: 部署使用 config 中的 remote_ssh 连接信息

部署脚本或工具 SHALL 从 `openspec/config.yaml` 读取 remote_ssh（host、port、username、password 或密钥路径）建立 SSH 连接，不在脚本中硬编码远程主机、端口或凭据。

#### Scenario: 通过 SSH 连接远程主机

- **WHEN** 执行部署
- **THEN** 部署逻辑 SHALL 使用 config.remote_ssh.host、config.remote_ssh.port、config.remote_ssh.username、config.remote_ssh.password（或等效密钥配置）建立 SSH 连接

### Requirement: 部署流程可配置

部署 SHALL 支持从 config 中可选的 deploy 或 remote_ssh 下配置项读取：远程目标目录、安装依赖命令、启动/重启命令（如 pm2 restart、node server.js）等；若未配置则使用合理默认值，且默认行为 SHALL 在文档中说明。

#### Scenario: 上传并启动使用配置的远程目录与命令

- **WHEN** 部署脚本执行上传与启动
- **THEN** 上传目标路径与远程执行的安装/启动命令 SHALL 优先从 config 中读取；若存在 config.deploy.remote_dir、config.deploy.start_command 等键则使用其值，否则使用约定默认值
