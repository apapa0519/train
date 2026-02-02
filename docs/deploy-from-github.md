# 从 GitHub 部署到远程服务器

## 方式一：在远程服务器上从 GitHub 拉取（推荐）

适合：希望服务器直接跟 GitHub 同步，以后用 `git pull` 更新。

### 1. SSH 登录远程服务器

```bash
ssh your_username@your_server_ip
```

（默认端口 22；若使用其他 SSH 端口，加 `-p 端口`）

### 2. 在服务器上克隆仓库

```bash
cd ~
git clone https://github.com/apapa0519/train.git
cd train
```

### 3. 在服务器上创建 .env

**方法 A：从本机上传 .env（推荐，密钥不手输）**

在本机执行（在**本机**新开终端）：

```bash
scp e:\train\.env your_username@your_server_ip:~/train/.env
```

**方法 B：在服务器上新建 .env**

```bash
cd ~/train
cp .env.example .env
nano .env   # 或 vi .env，把占位值改成真实值后保存
```

### 4. 安装依赖并构建

```bash
cd ~/train
npm install
cd frontend && npm install && npm run build && cd ..
```

### 5. 启动服务

**临时运行（关掉终端会停）：**

```bash
node backend/server.js
```

**用 PM2 常驻（推荐）：**

```bash
npm install -g pm2
pm2 start backend/server.js --name realtime-chat
pm2 save
pm2 startup   # 按提示执行，实现开机自启
```

### 6. 开放端口（若服务器有防火墙）

确保放行应用端口 7762：

```bash
# 示例：firewalld
sudo firewall-cmd --permanent --add-port=7762/tcp
sudo firewall-cmd --reload
```

---

## 方式二：从本机用部署脚本上传

适合：本机已有完整代码和 .env，希望一键上传并启动。

### 1. 本机准备

- 已拉取最新代码：`cd e:\train && git pull`
- 根目录存在 `.env`（已填好真实值）

### 2. 执行部署

```bash
cd e:\train
npm run deploy
```

脚本会：连接远程 → 构建前端 → 上传代码和 .env → 远程 npm install → 远程启动/重启服务（PM2 或 node）。

---

## 更新代码（已用方式一部署时）

在**远程服务器**上：

```bash
cd ~/train
git pull
npm install
cd frontend && npm run build && cd ..
pm2 restart realtime-chat
```

若 .env 有改动，需重新上传或编辑服务器上的 `.env` 后再重启。
