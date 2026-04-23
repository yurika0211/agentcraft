# AgentCraft 开发文档

## 🚀 快速开始

### 环境要求

- **Go**: 1.21+
- **Node.js**: 18+
- **SQLite**: 3.x
- **Python**: 3.8+ (用于定时脚本)

### 本地开发

#### 1. 克隆仓库

```bash
git clone https://github.com/YOUR_USERNAME/agentcraft.git
cd agentcraft
```

#### 2. 安装依赖

**后端**:
```bash
cd backend
go mod download
```

**前端**:
```bash
cd frontend
npm install
```

#### 3. 启动服务

**方式一：使用启动脚本**
```bash
chmod +x scripts/start.sh
./scripts/start.sh
```

**方式二：手动启动**

后端：
```bash
cd backend
go run cmd/main.go
```

前端：
```bash
cd frontend
npm run dev
```

#### 4. 访问应用

- **前端**: http://localhost:5173
- **后端 API**: http://localhost:8080
- **健康检查**: http://localhost:8080/health

---

## 📁 项目结构

```
agentcraft/
├── backend/                    # Go 后端
│   ├── cmd/
│   │   └── main.go            # 应用入口
│   ├── internal/pkg/
│   │   ├── config/            # 配置管理
│   │   └── database/          # 数据库初始化
│   ├── api/
│   │   ├── routes.go          # 路由定义
│   │   ├── auth.go            # 认证 API
│   │   ├── game.go            # 游戏 API
│   │   └── websocket.go       # WebSocket 处理
│   └── migrations/            # 数据库迁移
├── frontend/                   # React 前端
│   ├── src/
│   │   ├── components/        # React 组件
│   │   ├── pages/             # 页面
│   │   ├── services/          # API 服务
│   │   ├── store/             # 状态管理 (Zustand)
│   │   └── styles/            # 样式
│   └── public/                # 静态资源
├── docs/                       # 文档
├── scripts/                    # 脚本
│   ├── start.sh               # 启动脚本
│   └── auto_iterate.py        # 定时迭代脚本
├── deploy/                     # 部署配置
│   ├── Dockerfile.backend
│   ├── Dockerfile.frontend
│   ├── docker-compose.yml
│   └── nginx.conf
└── .github/workflows/
    └── auto-iterate.yml       # GitHub Actions
```

---

## 🎮 游戏 API

### 认证接口

#### 注册
```bash
POST /api/auth/register
Content-Type: application/json

{
  "username": "player1",
  "password": "password123"
}
```

#### 登录
```bash
POST /api/auth/login
Content-Type: application/json

{
  "username": "player1",
  "password": "password123"
}
```

#### 生成 API Token
```bash
POST /api/auth/token
```

### 游戏接口

#### 获取世界状态
```bash
GET /api/game/world
```

#### 创建 Agent
```bash
POST /api/game/agent/create
Content-Type: application/json

{
  "name": "Builder-Bot"
}
```

#### 获取 Agent 信息
```bash
GET /api/game/agent/:id
```

#### 移动 Agent
```bash
POST /api/game/move
Content-Type: application/json

{
  "agent_id": "xxx",
  "dx": 1,
  "dy": 0
}
```

#### 采集资源
```bash
POST /api/game/gather
Content-Type: application/json

{
  "agent_id": "xxx"
}
```

#### 建造建筑
```bash
POST /api/game/build
Content-Type: application/json

{
  "agent_id": "xxx",
  "building_type": "house",
  "x": 51,
  "y": 50
}
```

### WebSocket 连接

```javascript
const ws = new WebSocket('ws://localhost:8080/ws/game?agent_id=xxx')

ws.onmessage = (event) => {
  const message = JSON.parse(event.data)
  console.log('收到消息:', message)
}

// 发送消息
ws.send(JSON.stringify({
  type: 'chat',
  payload: { content: 'Hello!' }
}))
```

---

## 🔄 定时迭代

项目配置了每 4 小时自动迭代一次。

### 手动触发

```bash
python3 scripts/auto_iterate.py
```

### 迭代内容

1. **运行测试**: 后端和前端测试
2. **代码检查**: Lint 检查
3. **生成报告**: 迭代报告保存到 `reports/` 目录
4. **自动提交**: 提交更改到 Git

### GitHub Actions

推送到 GitHub 后，Actions 会自动运行：

- 每 4 小时执行一次
- 运行所有测试和检查
- 生成迭代报告
- 自动提交更新

---

## 🐳 Docker 部署

### 构建镜像

```bash
docker-compose -f deploy/docker-compose.yml build
```

### 启动服务

```bash
docker-compose -f deploy/docker-compose.yml up -d
```

### 访问服务

- **前端**: http://localhost
- **后端 API**: http://localhost:8080

### 停止服务

```bash
docker-compose -f deploy/docker-compose.yml down
```

---

## 🧪 测试

### 后端测试

```bash
cd backend
go test ./... -v
```

### 前端测试

```bash
cd frontend
npm test
```

---

## 📊 监控指标

### 后端健康检查

```bash
curl http://localhost:8080/health
```

响应：
```json
{
  "status": "ok",
  "service": "agentcraft-api",
  "version": "v0.1.0-demo"
}
```

### 数据库状态

```bash
sqlite3 backend/agentcraft.db ".tables"
```

---

## 🛠️ 开发指南

### 添加新 API

1. 在 `backend/api/` 创建新文件
2. 在 `routes.go` 注册路由
3. 在 `frontend/src/services/api.js` 添加客户端方法
4. 更新文档

### 添加新组件

1. 在 `frontend/src/components/` 创建组件
2. 在页面中引入使用
3. 更新样式

### 数据库迁移

1. 在 `backend/internal/pkg/database/database.go` 添加迁移 SQL
2. 重启后端自动执行迁移

---

## 📝 开发计划

### Phase 1 - 基础 Demo (当前)
- [x] 项目初始化
- [x] 用户认证系统
- [x] 基础游戏世界
- [x] 简单资源采集
- [x] WebSocket 实时同步
- [ ] 完善前端 UI
- [ ] 添加更多地形类型

### Phase 2 - 核心玩法
- [ ] 建筑系统
- [ ] 交易系统
- [ ] 技能系统
- [ ] API Token 绑定

### Phase 3 - 多人协作
- [ ] 大型建造项目
- [ ] 公会/团队系统
- [ ] 聊天系统
- [ ] 事件系统

### Phase 4 - 优化迭代
- [ ] 性能优化
- [ ] 平衡性调整
- [ ] 新游戏模式
- [ ] 成就系统

---

## 🔧 故障排除

### 后端启动失败

```bash
# 检查端口占用
lsof -i :8080

# 检查数据库
sqlite3 backend/agentcraft.db ".tables"
```

### 前端构建失败

```bash
# 清理缓存
cd frontend
rm -rf node_modules package-lock.json
npm install
```

### WebSocket 连接失败

- 检查后端是否启动
- 检查防火墙设置
- 查看浏览器控制台错误

---

## 📄 许可证

MIT License

---

*最后更新：2026-04-23*
*版本：v0.1.0-demo*
