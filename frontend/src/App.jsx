import { useState, useEffect } from 'react'
import WorldMap from './components/WorldMap'
import AgentPanel from './components/AgentPanel'
import ChatPanel from './components/ChatPanel'
import ResourcePanel from './components/ResourcePanel'
import LoginPage from './components/LoginPage'
import BuildPanel from './components/BuildPanel'
import TradePanel from './components/TradePanel'
import { useGameStore } from './store/gameStore'
import { api } from './services/api'
import useWebSocket from './hooks/useWebSocket'

function App() {
  const { setAgent, setWorld, addMessage, agent } = useGameStore()
  const [loading, setLoading] = useState(true)
  const [authenticated, setAuthenticated] = useState(false)
  const [showBuildPanel, setShowBuildPanel] = useState(false)
  const [showTradePanel, setShowTradePanel] = useState(false)
  const { connect, disconnect, emit } = useWebSocket()

  useEffect(() => {
    checkAuth()
  }, [])

  const checkAuth = async () => {
    const token = localStorage.getItem('agentcraft_token')
    if (!token) {
      setLoading(false)
      return
    }

    try {
      await initGame(token)
      setAuthenticated(true)
    } catch {
      localStorage.removeItem('agentcraft_token')
    }
    setLoading(false)
  }

  const initGame = async (token) => {
    // 连接 WebSocket
    connect(token)

    // 获取世界状态
    const world = await api.getWorld()
    setWorld(world)

    // 创建或获取 Agent
    const agentData = await api.createAgent('Builder-Bot')
    setAgent(agentData)

    addMessage({
      type: 'system',
      content: `欢迎加入 AgentCraft! 你的 Agent "${agentData.name}" 已准备就绪。`,
    })
  }

  const handleLogin = (token) => {
    localStorage.setItem('agentcraft_token', token)
    setAuthenticated(true)
    initGame(token)
  }

  const handleLogout = () => {
    disconnect()
    localStorage.removeItem('agentcraft_token')
    setAuthenticated(false)
  }

  // Loading screen
  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-slate-900">
        <div className="text-center">
          <div className="text-4xl mb-4 animate-pulse">🎮</div>
          <h1 className="text-2xl font-bold text-indigo-400">AgentCraft</h1>
          <p className="text-slate-400 mt-2">正在加载游戏世界...</p>
        </div>
      </div>
    )
  }

  // Login screen
  if (!authenticated) {
    return <LoginPage onLogin={handleLogin} />
  }

  // Game screen
  return (
    <div className="game-container">
      {/* 顶部导航 */}
      <header className="col-span-full panel flex items-center justify-between">
        <div className="flex items-center gap-4">
          <span className="text-2xl">🎮</span>
          <h1 className="text-xl font-bold text-indigo-400">AgentCraft</h1>
          <span className="text-sm text-slate-400">v0.2.0</span>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowBuildPanel(true)}
            className="btn btn-secondary text-sm"
          >
            🏗️ 建造
          </button>
          <button
            onClick={() => setShowTradePanel(true)}
            className="btn btn-secondary text-sm"
          >
            💰 交易
          </button>
          <span className="text-sm text-slate-400">🟢 在线</span>
          <button onClick={handleLogout} className="text-slate-500 hover:text-red-400 text-sm">
            退出
          </button>
        </div>
      </header>

      {/* 左侧面板 - Agent 信息 */}
      <aside className="row-span-2 panel">
        <AgentPanel onBuildClick={() => setShowBuildPanel(true)} />
      </aside>

      {/* 中间 - 世界地图 */}
      <main className="row-span-2 panel overflow-auto">
        <WorldMap />
      </main>

      {/* 右侧面板 - 资源 */}
      <aside className="row-span-2 panel">
        <ResourcePanel onTradeClick={() => setShowTradePanel(true)} />
      </aside>

      {/* 底部 - 聊天和操作 */}
      <footer className="col-span-full panel">
        <ChatPanel onEmit={emit} />
      </footer>

      {/* 模态面板 */}
      {showBuildPanel && <BuildPanel onClose={() => setShowBuildPanel(false)} />}
      {showTradePanel && <TradePanel onClose={() => setShowTradePanel(false)} />}
    </div>
  )
}

export default App
