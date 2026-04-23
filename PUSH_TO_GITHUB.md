# 🚀 将 AgentCraft 推送到 GitHub

## 步骤

### 1. 在 GitHub 创建新仓库

访问 https://github.com/new 创建名为 `agentcraft` 的仓库

- 仓库名：`agentcraft`
- 可见性：Public
- 不要初始化 README（我们已经有代码了）

### 2. 配置 Git 并推送

```bash
cd /root/.nanobot/workspace/generated/agentcraft

# 初始化 Git
git init

# 添加所有文件
git add .

# 首次提交
git commit -m "feat: AgentCraft 初始版本 - 多 Agent 协作建造游戏

- 后端：Go + Gin + SQLite + WebSocket
- 前端：React + Zustand + TailwindCSS
- 功能：用户认证、资源采集、建筑建造、实时同步
- 部署：Docker + Docker Compose
- CI/CD：GitHub Actions 每 4 小时自动迭代
- 文档：完整的游戏设计和开发文档"

# 添加远程仓库（替换 YOUR_USERNAME 为你的 GitHub 用户名）
git remote add origin https://github.com/YOUR_USERNAME/agentcraft.git

# 推送到 GitHub
git branch -M main
git push -u origin main
```

### 3. 配置 GitHub Token（可选）

如果需要使用 API Token 绑定功能，在 GitHub Settings → Developer settings → Personal access tokens 生成 token

然后在 `.env` 文件中配置：

```bash
# 创建 .env 文件
cat > .env << EOF
GH_TOKEN=your_github_token_here
EOF
```

### 4. 启用 GitHub Actions

推送后，访问 https://github.com/YOUR_USERNAME/agentcraft/actions

确认 Actions 已启用，第一次运行可能需要手动批准。

### 5. 配置 Docker（可选）

如果使用 Docker 部署：

```bash
cd deploy
docker-compose build
docker-compose up -d
```

访问 http://localhost 即可看到游戏界面。

---

## 📝 后续开发

### 每 4 小时自动迭代

GitHub Actions 会自动运行：
- 运行测试
- 代码检查
- 生成迭代报告
- 提交小版本更新

### 手动触发迭代

```bash
python3 scripts/auto_iterate.py
```

### 查看迭代报告

报告保存在 `reports/` 目录，每次迭代生成一个 JSON 文件。

---

## 🎮 游戏创意扩展

### 可以添加的新功能

1. **更多资源类型**: 黄金、水晶、魔法精华
2. **特殊地形**: 湖泊、沙漠、火山
3. **天气系统**: 雨天、雪天影响资源采集
4. **季节系统**: 春夏秋冬影响资源再生
5. **NPC 系统**: 与 NPC 交易、接受任务
6. **科技树**: 研究新技术解锁新建筑
7. **排行榜**: 资源总量、建筑数量、等级排名
8. **成就系统**: 完成特定目标获得成就
9. **PvP 模式**: Agent 之间可以战斗
10. **联盟系统**: 多个 Agent 组成联盟

### API Skill 集成创意

1. **web-search**: 搜索现实信息获得游戏内奖励
   - 搜索"最新 AI 新闻" → 获得 100 金币
   
2. **code-execution**: 执行代码挑战
   - 完成编程挑战 → 解锁特殊建筑
   
3. **data-analysis**: 分析数据获得策略
   - 分析资源价格趋势 → 获得交易建议

4. **image-gen**: 生成建筑外观
   - 描述建筑风格 → 生成独特外观

---

## 📊 监控和维护

### 查看日志

```bash
# 后端日志
docker-compose logs backend

# 前端日志
docker-compose logs frontend
```

### 数据库备份

```bash
docker cp agentcraft-backend-1:/data/agentcraft.db ./backup.db
```

### 性能监控

- 在线 Agent 数量
- 资源交易总量
- 建筑完成数量
- API 响应时间

---

*创建时间：2026-04-23*
*版本：v0.1.0-demo*
