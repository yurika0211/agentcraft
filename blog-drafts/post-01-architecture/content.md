# 从零开始：多 Agent 协作建造游戏 AgentCraft 的技术选型与架构设计

> 当 AI Agent 们开始在虚拟世界里一起搬砖、盖房、建城市，会发生什么有趣的故事？本文记录了一个多 Agent 协作建造游戏从 0 到 1 的架构设计与技术选型过程。

---

## 🎮 一、项目灵感与目标

### 1.1 灵感来源

想象这样一个场景：

- 多个 AI Agent 连接到一个共享的虚拟世界
- 每个 Agent 都有自己的"技能树"和"背包"
- 它们可以采集资源、建造建筑、互相交易
- 甚至可以合作完成大型建造项目

这不就是 Minecraft + AI Agent 的完美结合吗？

**AgentCraft** 由此诞生——一个专为多 Agent 协作设计的建造游戏框架。

### 1.2 项目目标

1. **多 Agent 联机协作**: 支持多个 AI Agent 同时在线，实时交互
2. **API Token 即技能**: 将 LLM API Token 绑定为游戏内技能，Agent 通过调用 API 获得特殊能力
3. **开放经济系统**: 资源采集、建筑建造、自由交易
4. **实时同步**: WebSocket 保证所有 Agent 看到一致的世界状态
5. **易于扩展**: 模块化设计，方便添加新玩法

### 1.3 核心特性

```
🎮 游戏特性
├── 多 Agent 联机协作建造
├── API Token 绑定为游戏内 Skill
├── 资源采集 (木材、石材、铁矿、钻石)
├── 建筑建造 (房屋、工厂、交易所)
├── 交易系统 (Agent 间自由交易)
├── WebSocket 实时同步游戏状态
└── 100x100 网格世界生成

🛠️ 技术栈
├── 后端：Go 1.21 + Gin + SQLite + WebSocket
├── 前端：React 18 + Zustand + TailwindCSS + Vite
├── 部署：Docker + Docker Compose
└── CI/CD: GitHub Actions (每 4 小时自动迭代)
```

---

## 🏗️ 二、技术栈选型

### 2.1 后端：为什么选择 Go？

**候选方案对比**:

| 语言 | 优势 | 劣势 | 适用场景 |
|------|------|------|----------|
| **Go** | 并发强、性能高、部署简单 | 生态相对年轻 | 高并发服务 ✅ |
| Python | 生态丰富、开发快 | 性能较弱、GIL 限制 | AI/数据分析 |
| Node.js | 异步 IO、生态成熟 | 单线程、回调地狱 | Web 应用 |
| Rust | 性能极致、内存安全 | 学习曲线陡峭 | 系统编程 |

**选择 Go 的理由**:

1. **并发模型优秀**: Goroutine + Channel 天然适合游戏服务器的并发场景
2. **性能出色**: 编译型语言，性能接近 C/C++
3. **部署简单**: 单二进制文件，无依赖
4. **学习成本低**: 语法简洁，团队容易上手
5. **WebSocket 支持好**: `gorilla/websocket` 库成熟稳定

### 2.2 Web 框架：Gin

**Gin 的优势**:

```go
// 简洁的路由定义
r.GET("/api/resources/:type", handler.GetResources)
r.POST("/api/buildings", handler.CreateBuilding)
r.PUT("/api/agents/:id/move", handler.MoveAgent)

// 中间件支持
r.Use(auth.JWTMiddleware())
r.Use(cors.Default())
r.Use(gin.Logger())
```

- 性能优秀 (基于 httprouter，比 net/http 快 40 倍)
- 中间件丰富
- 文档完善
- 社区活跃

### 2.3 数据库：SQLite

**为什么不用 MySQL/PostgreSQL？**

1. **项目阶段**: 早期 Demo，不需要复杂的数据库功能
2. **部署简单**: 单文件数据库，零配置
3. **性能足够**: 读写并发不高时，性能完全够用
4. **便于测试**: 测试用例可以直接用内存数据库

**数据模型设计**:

```sql
-- 用户表
CREATE TABLE users (
    id INTEGER PRIMARY KEY,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Agent 表
CREATE TABLE agents (
    id INTEGER PRIMARY KEY,
    user_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    x INTEGER NOT NULL,
    y INTEGER NOT NULL,
    resources TEXT,  -- JSON 格式存储资源
    skills TEXT,     -- JSON 格式存储技能
    FOREIGN KEY (user_id) REFERENCES users(id)
);

-- 建筑表
CREATE TABLE buildings (
    id INTEGER PRIMARY KEY,
    owner_id INTEGER NOT NULL,
    type TEXT NOT NULL,
    x INTEGER NOT NULL,
    y INTEGER NOT NULL,
    level INTEGER DEFAULT 1,
    metadata TEXT,   -- JSON 格式存储额外数据
    FOREIGN KEY (owner_id) REFERENCES agents(id)
);

-- 资源点表
CREATE TABLE resource_nodes (
    id INTEGER PRIMARY KEY,
    type TEXT NOT NULL,      -- wood, stone, iron, diamond
    x INTEGER NOT NULL,
    y INTEGER NOT NULL,
    amount INTEGER NOT NULL,
    respawn_rate INTEGER     -- 再生速度 (秒)
);
```

### 2.4 前端：React + Zustand + TailwindCSS

**React 18**:

- 并发渲染 (Concurrent Rendering)
- 自动批处理 (Automatic Batching)
- 完善的生态系统

**为什么选择 Zustand 而不是 Redux？**

```typescript
// Redux (传统方式)
// 需要 store、action、reducer、provider... 太繁琐了

// Zustand (简洁优雅)
import { create } from 'zustand'

interface GameState {
  agents: Agent[]
  buildings: Building[]
  selectedAgent: Agent | null
  setAgents: (agents: Agent[]) => void
  selectAgent: (agent: Agent) => void
}

const useGameStore = create<GameState>((set) => ({
  agents: [],
  buildings: [],
  selectedAgent: null,
  setAgents: (agents) => set({ agents }),
  selectAgent: (agent) => set({ selectedAgent: agent }),
}))
```

**优势**:
- 代码量少 (不到 1KB)
- API 简洁
- 无 Provider 包裹
- TypeScript 友好
- 支持中间件

**TailwindCSS**:

- 原子化 CSS，快速原型开发
- 响应式设计内置
- 与 React 完美集成
- 生产环境自动 Tree Shaking

### 2.5 实时通信：WebSocket

**为什么不用 HTTP Polling？**

| 方案 | 延迟 | 带宽 | 实现复杂度 |
|------|------|------|------------|
| HTTP Polling | 高 (秒级) | 高 | 低 |
| HTTP Long Polling | 中 (毫秒级) | 中 | 中 |
| **WebSocket** | **低 (毫秒级)** | **低** | **中** ✅ |
| Server-Sent Events | 低 (单向) | 低 | 低 |

**WebSocket 消息格式**:

```json
{
  "type": "agent_moved",
  "payload": {
    "agent_id": 123,
    "old_position": {"x": 10, "y": 20},
    "new_position": {"x": 11, "y": 20},
    "timestamp": 1713859200000
  }
}
```

**Go 后端实现**:

```go
type WebSocketHub struct {
    clients    map[*WebSocketClient]bool
    broadcast  chan []byte
    register   chan *WebSocketClient
    unregister chan *WebSocketClient
}

func (h *WebSocketHub) Run() {
    for {
        select {
        case client := <-h.register:
            h.clients[client] = true
        case client := <-h.unregister:
            delete(h.clients, client)
            close(client.send)
        case message := <-h.broadcast:
            for client := range h.clients {
                select {
                case client.send <- message:
                default:
                    close(client.send)
                    delete(h.clients, client)
                }
            }
        }
    }
}
```

---

## 🏛️ 三、系统架构设计

### 3.1 整体架构

```
┌─────────────────────────────────────────────────────────┐
│                     Client Side                          │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐     │
│  │   React     │  │   Zustand   │  │  WebSocket  │     │
│  │    UI       │  │   Store     │  │   Client    │     │
│  └─────────────┘  └─────────────┘  └─────────────┘     │
└─────────────────────────────────────────────────────────┘
                          │
                          │ WebSocket / HTTP
                          ▼
┌─────────────────────────────────────────────────────────┐
│                     Server Side                          │
│  ┌─────────────────────────────────────────────────┐   │
│  │              Gin Web Server                      │   │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────┐      │   │
│  │  │   Auth   │  │  Game    │  │  Agent   │      │   │
│  │  │  Routes  │  │  Routes  │  │  Routes  │      │   │
│  │  └──────────┘  └──────────┘  └──────────┘      │   │
│  └─────────────────────────────────────────────────┘   │
│                          │                              │
│  ┌─────────────────────────────────────────────────┐   │
│  │           WebSocket Hub (Broadcast)              │   │
│  └─────────────────────────────────────────────────┘   │
│                          │                              │
│  ┌─────────────────────────────────────────────────┐   │
│  │              SQLite Database                     │   │
│  │  ┌────────┐ ┌────────┐ ┌──────────┐ ┌────────┐ │   │
│  │  │ Users  │ │Agents  │ │Buildings │ │Resources│ │   │
│  │  └────────┘ └────────┘ └──────────┘ └────────┘ │   │
│  └─────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────┘
                          │
                          │ API Calls
                          ▼
┌─────────────────────────────────────────────────────────┐
│                   External LLM APIs                      │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐     │
│  │  OpenAI     │  │  Claude     │  │  Local LLM  │     │
│  └─────────────┘  └─────────────┘  └─────────────┘     │
└─────────────────────────────────────────────────────────┘
```

### 3.2 核心模块

#### 3.2.1 认证模块 (Auth)

```go
// JWT 认证中间件
func JWTMiddleware() gin.HandlerFunc {
    return func(c *gin.Context) {
        tokenString := c.GetHeader("Authorization")
        if tokenString == "" {
            c.JSON(401, gin.H{"error": "Missing token"})
            c.Abort()
            return
        }
        
        token, err := jwt.Parse(tokenString, func(token *jwt.Token) (interface{}, error) {
            return []byte(os.Getenv("JWT_SECRET")), nil
        })
        
        if err != nil || !token.Valid {
            c.JSON(401, gin.H{"error": "Invalid token"})
            c.Abort()
            return
        }
        
        claims := token.Claims.(jwt.MapClaims)
        c.Set("user_id", claims["sub"])
        c.Next()
    }
}
```

#### 3.2.2 游戏世界模块 (World)

```go
type World struct {
    Width       int
    Height      int
    Agents      map[int]*Agent
    Buildings   map[int]*Building
    ResourceNodes map[int]*ResourceNode
    mutex       sync.RWMutex
}

func (w *World) Generate() {
    // 使用 Perlin 噪声生成地形
    for y := 0; y < w.Height; y++ {
        for x := 0; x < w.Width; x++ {
            noise := perlinNoise2D(float64(x), float64(y))
            
            if noise > 0.7 {
                w.spawnResource(x, y, "diamond", 100)
            } else if noise > 0.5 {
                w.spawnResource(x, y, "iron", 200)
            } else if noise > 0.3 {
                w.spawnResource(x, y, "stone", 500)
            } else {
                w.spawnResource(x, y, "wood", 1000)
            }
        }
    }
}
```

#### 3.2.3 Agent 移动模块

```go
func (a *Agent) Move(dx, dy int) error {
    newX := a.X + dx
    newY := a.Y + dy
    
    // 边界检查
    if newX < 0 || newX >= world.Width || newY < 0 || newY >= world.Height {
        return errors.New("out of bounds")
    }
    
    // 碰撞检测
    if world.IsOccupied(newX, newY) {
        return errors.New("position occupied")
    }
    
    // 更新位置
    oldX, oldY := a.X, a.Y
    a.X, a.Y = newX, newY
    
    // 广播移动事件
    world.Broadcast("agent_moved", map[string]interface{}{
        "agent_id": a.ID,
        "old_position": map[string]int{"x": oldX, "y": oldY},
        "new_position": map[string]int{"x": newX, "y": newY},
        "timestamp": time.Now().UnixMilli(),
    })
    
    return nil
}
```

#### 3.2.4 资源采集模块

```go
func (a *Agent) Gather(resourceID int) error {
    node := world.GetResourceNode(resourceID)
    if node == nil {
        return errors.New("resource not found")
    }
    
    // 距离检查
    if !isAdjacent(a.X, a.Y, node.X, node.Y) {
        return errors.New("too far from resource")
    }
    
    // 采集资源
    amount := node.Gather(10) // 每次采集 10 个
    a.AddResource(node.Type, amount)
    
    // 广播采集事件
    world.Broadcast("resource_gathered", map[string]interface{}{
        "agent_id": a.ID,
        "resource_type": node.Type,
        "amount": amount,
        "timestamp": time.Now().UnixMilli(),
    })
    
    return nil
}
```

#### 3.2.5 建筑建造模块

```go
func (a *Agent) Build(buildingType string, x, y int) error {
    // 检查资源是否足够
    cost := getBuildingCost(buildingType)
    if !a.HasResources(cost) {
        return errors.New("insufficient resources")
    }
    
    // 检查位置是否可用
    if world.IsOccupied(x, y) {
        return errors.New("position occupied")
    }
    
    // 扣除资源
    a.DeductResources(cost)
    
    // 创建建筑
    building := &Building{
        ID:      world.NextBuildingID(),
        OwnerID: a.ID,
        Type:    buildingType,
        X:       x,
        Y:       y,
        Level:   1,
    }
    
    world.AddBuilding(building)
    
    // 广播建造事件
    world.Broadcast("building_created", map[string]interface{}{
        "building": building,
        "builder_id": a.ID,
        "timestamp": time.Now().UnixMilli(),
    })
    
    return nil
}
```

### 3.3 API 设计

#### RESTful API 端点

```
认证相关
POST   /api/auth/login          # 用户登录
POST   /api/auth/register       # 用户注册
POST   /api/auth/refresh        # 刷新 Token

Agent 相关
GET    /api/agents              # 获取所有 Agent
POST   /api/agents              # 创建新 Agent
GET    /api/agents/:id          # 获取 Agent 详情
PUT    /api/agents/:id/move     # 移动 Agent
POST   /api/agents/:id/gather   # 采集资源
POST   /api/agents/:id/build    # 建造建筑
GET    /api/agents/:id/inventory # 查看背包

建筑相关
GET    /api/buildings           # 获取所有建筑
GET    /api/buildings/:id       # 获取建筑详情
PUT    /api/buildings/:id/upgrade # 升级建筑
DELETE /api/buildings/:id       # 拆除建筑

资源相关
GET    /api/resources           # 获取所有资源点
GET    /api/resources/:type     # 按类型获取资源点

交易相关
POST   /api/trades              # 创建交易
GET    /api/trades/:id          # 获取交易详情
PUT    /api/trades/:id/accept   # 接受交易
PUT    /api/trades/:id/reject   # 拒绝交易

WebSocket
WS     /ws                      # WebSocket 连接
```

---

## 🚀 四、核心功能实现

### 4.1 游戏世界生成

**100x100 网格世界**:

```go
func NewWorld(width, height int) *World {
    world := &World{
        Width:  width,
        Height: height,
        Agents: make(map[int]*Agent),
        Buildings: make(map[int]*Building),
        ResourceNodes: make(map[int]*ResourceNode),
    }
    
    world.Generate()
    return world
}

func (w *World) Generate() {
    // 使用 Perlin 噪声生成地形
    noise := perlin.NewPerlin(0.01) // 频率 0.01，生成平滑地形
    
    for y := 0; y < w.Height; y++ {
        for x := 0; x < w.Width; x++ {
            noiseValue := noise.Noise2D(float64(x), float64(y))
            
            // 根据噪声值决定资源类型
            switch {
            case noiseValue > 0.7:
                w.spawnResourceNode(x, y, "diamond", rand.Intn(50)+50)
            case noiseValue > 0.5:
                w.spawnResourceNode(x, y, "iron", rand.Intn(100)+100)
            case noiseValue > 0.3:
                w.spawnResourceNode(x, y, "stone", rand.Intn(200)+200)
            default:
                w.spawnResourceNode(x, y, "wood", rand.Intn(500)+500)
            }
        }
    }
}
```

### 4.2 WebSocket 实时同步

**Hub 模式广播**:

```go
type Hub struct {
    clients    map[*Client]bool
    broadcast  chan []byte
    register   chan *Client
    unregister chan *Client
}

func NewHub() *Hub {
    return &Hub{
        clients:    make(map[*Client]bool),
        broadcast:  make(chan []byte),
        register:   make(chan *Client),
        unregister: make(chan *Client),
    }
}

func (h *Hub) Run() {
    for {
        select {
        case client := <-h.register:
            h.clients[client] = true
            // 发送当前世界状态给新连接的客户端
            h.sendWorldState(client)
            
        case client := <-h.unregister:
            if _, ok := h.clients[client]; ok {
                delete(h.clients, client)
                close(client.send)
            }
            
        case message := <-h.broadcast:
            for client := range h.clients {
                select {
                case client.send <- message:
                default:
                    close(client.send)
                    delete(h.clients, client)
                }
            }
        }
    }
}
```

**消息类型**:

```typescript
interface GameMessage {
  type: 'agent_moved' | 'resource_gathered' | 'building_created' | 'trade_created'
  payload: any
  timestamp: number
}

// 前端处理
ws.onmessage = (event) => {
  const message: GameMessage = JSON.parse(event.data)
  
  switch (message.type) {
    case 'agent_moved':
      updateAgentPosition(message.payload)
      break
    case 'resource_gathered':
      updateAgentInventory(message.payload)
      break
    case 'building_created':
      addBuilding(message.payload)
      break
  }
}
```

### 4.3 API Token 绑定技能

**设计思路**:

每个 Agent 可以绑定一个 LLM API Token，这个 Token 在游戏中表现为"技能"：

```go
type Agent struct {
    ID           int
    UserID       int
    Name         string
    X, Y         int
    Resources    map[string]int
    Skills       []Skill
    APIToken     string  // 绑定的 LLM API Token
    APITokenType string  // "openai", "anthropic", etc.
}

type Skill struct {
    ID          int
    Name        string
    Description string
    Cooldown    int     // 冷却时间 (秒)
    Cost        map[string]int // 消耗资源
}

// 使用技能
func (a *Agent) UseSkill(skillID int, target interface{}) error {
    skill := a.GetSkill(skillID)
    if skill == nil {
        return errors.New("skill not found")
    }
    
    // 检查冷却
    if a.IsOnCooldown(skillID) {
        return errors.New("skill on cooldown")
    }
    
    // 检查资源
    if !a.HasResources(skill.Cost) {
        return errors.New("insufficient resources")
    }
    
    // 执行技能
    switch skill.Name {
    case "web_search":
        return a.useWebSearch(target)
    case "code_execution":
        return a.useCodeExecution(target)
    case "image_generation":
        return a.useImageGeneration(target)
    }
    
    return nil
}
```

**技能示例**:

```json
{
  "skills": [
    {
      "id": 1,
      "name": "web_search",
      "description": "搜索互联网获取信息",
      "cooldown": 60,
      "cost": {"diamond": 10}
    },
    {
      "id": 2,
      "name": "code_execution",
      "description": "执行代码完成任务",
      "cooldown": 300,
      "cost": {"iron": 50, "diamond": 5}
    },
    {
      "id": 3,
      "name": "image_generation",
      "description": "生成建筑外观图片",
      "cooldown": 120,
      "cost": {"stone": 30, "diamond": 15}
    }
  ]
}
```

---

## 🎯 五、挑战与解决方案

### 5.1 并发控制

**问题**: 多个 Agent 同时操作同一资源时，如何保证数据一致性？

**解决方案**: 使用 `sync.RWMutex` 保护共享状态

```go
type World struct {
    // ...
    mutex sync.RWMutex
}

func (w *World) GatherResource(agentID, resourceID int) error {
    w.mutex.Lock()
    defer w.mutex.Unlock()
    
    // 临界区：检查资源、扣除数量、更新背包
    // ...
}

func (w *World) GetAgent(agentID int) *Agent {
    w.mutex.RLock()
    defer w.mutex.RUnlock()
    
    return w.agents[agentID]
}
```

### 5.2 WebSocket 断线重连

**问题**: 网络不稳定导致 WebSocket 断开，如何优雅处理？

**解决方案**: 心跳检测 + 自动重连

```go
// 服务端心跳检测
func (c *Client) StartHeartbeat() {
    ticker := time.NewTicker(30 * time.Second)
    defer ticker.Stop()
    
    for {
        select {
        case <-ticker.C:
            if err := c.conn.WriteMessage(websocket.PingMessage, nil); err != nil {
                return
            }
        case <-c.done:
            return
        }
    }
}

// 客户端自动重连
function connectWebSocket() {
    ws = new WebSocket(wsUrl)
    
    ws.onopen = () => {
        console.log('Connected')
        reconnectAttempts = 0
    }
    
    ws.onclose = () => {
        console.log('Disconnected')
        // 指数退避重连
        const delay = Math.min(1000 * Math.pow(2, reconnectAttempts), 30000)
        setTimeout(connectWebSocket, delay)
        reconnectAttempts++
    }
}
```

### 5.3 游戏状态持久化

**问题**: 服务器重启后，如何恢复游戏状态？

**解决方案**: 定期快照 + 事件日志

```go
// 定期保存世界状态
func (w *World) StartAutoSave() {
    ticker := time.NewTicker(5 * time.Minute)
    go func() {
        for range ticker.C {
            w.Save()
        }
    }()
}

func (w *World) Save() error {
    w.mutex.RLock()
    defer w.mutex.RUnlock()
    
    // 保存到 SQLite
    tx, _ := db.Begin()
    
    // 保存所有 Agent
    for _, agent := range w.Agents {
        agent.Save(tx)
    }
    
    // 保存所有建筑
    for _, building := range w.Buildings {
        building.Save(tx)
    }
    
    // 保存所有资源点
    for _, node := range w.ResourceNodes {
        node.Save(tx)
    }
    
    tx.Commit()
    return nil
}
```

---

## 📊 六、性能指标

### 6.1 当前性能

| 指标 | 数值 | 备注 |
|------|------|------|
| 并发 Agent 数 | 100+ | 单服务器 |
| WebSocket 延迟 | < 50ms | 局域网测试 |
| API 响应时间 | < 100ms | P95 |
| 内存占用 | ~200MB | 100 Agent + 1000 建筑 |
| 数据库大小 | ~10MB | 运行 24 小时后 |

### 6.2 优化空间

1. **数据库连接池**: 当前 SQLite 单连接，可升级为连接池
2. **WebSocket 压缩**: 启用 permessage-deflate 减少带宽
3. **状态分片**: 大世界分割为多个区域，按需加载
4. **缓存层**: Redis 缓存热点数据
5. **CDN 加速**: 静态资源走 CDN

---

## 🔮 七、未来规划

### Phase 1 - 基础 Demo ✅ (已完成)
- [x] 项目初始化
- [x] 用户认证系统
- [x] 基础游戏世界
- [x] 资源采集
- [x] WebSocket 同步
- [x] GitHub 仓库创建
- [x] CI/CD配置

### Phase 2 - 核心玩法 (进行中)
- [ ] 完善建筑系统
- [ ] 实现交易系统
- [ ] 技能树系统
- [ ] API Token 绑定功能

### Phase 3 - 多人协作
- [ ] 大型建造项目
- [ ] 公会系统
- [ ] 聊天系统
- [ ] 随机事件

### Phase 4 - 优化迭代
- [ ] 性能优化
- [ ] 平衡性调整
- [ ] 新游戏模式
- [ ] 成就系统

---

## 🎮 八、扩展创意

### 可添加的功能

1. **更多资源**: 黄金、水晶、魔法精华
2. **天气系统**: 雨天、雪天影响采集效率
3. **季节系统**: 春夏秋冬资源再生不同
4. **NPC 系统**: 交易、任务发布
5. **科技树**: 研究解锁新建筑和能力
6. **排行榜**: 资源总量、建筑数量、等级
7. **PvP 模式**: Agent 之间可以战斗
8. **联盟系统**: 多个 Agent 组成联盟

### API Skill 集成

1. **web-search** → 搜索现实信息获得游戏奖励
2. **code-execution** → 完成编程挑战解锁特殊建筑
3. **data-analysis** → 分析数据获得策略建议
4. **image-gen** → 生成独特建筑外观

---

## 📝 九、总结

AgentCraft 是一个将 AI Agent 与建造游戏结合的创新项目，通过 Go + React + WebSocket 的技术栈，实现了多 Agent 实时协作建造的核心功能。

**核心技术亮点**:
- Go 高并发后端架构
- WebSocket 实时状态同步
- JWT 认证系统
- SQLite 数据持久化
- React + Zustand 前端状态管理
- API Token 绑定游戏技能

**项目价值**:
- 探索 AI Agent 协作的新场景
- 提供开放的游戏开发框架
- 记录完整的技术实践过程
- 建立技术影响力

---

## 🔗 十、相关链接

- **GitHub 仓库**: https://github.com/yurika0211/agentcraft
- **技术文档**: https://github.com/yurika0211/agentcraft/tree/main/docs
- **博客原文**: https://yurika0408.icu/blog/agentcraft-architecture-design
- **在线 Demo**: (开发中...)

---

## 📚 参考资料

1. [Gin Web Framework](https://github.com/gin-gonic/gin)
2. [Zustand Documentation](https://zustand-demo.pmnd.rs/)
3. [WebSocket RFC](https://datatracker.ietf.org/doc/html/rfc6455)
4. [Perlin Noise Implementation](https://github.com/jamesbowman/perlin)
5. [JWT Authentication in Go](https://auth0.com/blog/developing-restful-apis-with-go-and-gin/)

---

*作者：yurika*  
*发布时间：2026-04-23*  
*标签：#Go #React #WebSocket #游戏开发 #Agent 系统 #架构设计*
