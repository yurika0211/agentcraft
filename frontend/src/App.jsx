import { useState, useEffect } from 'react'
import WorldMap from './components/WorldMap'
import AgentPanel from './components/AgentPanel'
import ChatPanel from './components/ChatPanel'
import ResourcePanel from './components/ResourcePanel'
import { useGameStore } from './store/gameStore'
import { api } from './services/api'

function App() {
  const { setAgent, setWorld, addMessage } = useGameStore()
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    initGame()
  }, [])

  const initGame = async () => {
    try {
      // 获取世界状态
      const world = await api.getWorld()
      setWorld(world)

      // 创建或获取 Agent
      const agent = await api.createAgent('Builder-Bot')
      setAgent(agent)

      addMessage({
        type: 'system',
        content: `欢迎加入 AgentCraft! 你的 Agent "${agent.name}" 已准备就绪。`
      })

      setLoading(false)
    } catch (error) {
      console.error('Failed to initialize game:', error)
      addMessage({
        type: 'system',
        content: '游戏初始化失败，请刷新重试。'
      })
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-slate-900">
        <div className="text-center">
          <div className="text-4xl mb-4">🎮</div>
          <h1 className="text-2xl font-bold text-indigo-400">AgentCraft</h1>
          <p className="text-slate-400 mt-2">正在加载游戏世界...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="game-container">
      {/* 顶部导航 */}
      <header className="col-span-full panel flex items-center justify-between">
        <div className="flex items-center gap-4">
          <span className="text-2xl">🎮</span>
          <h1 className="text-xl font-bold text-indigo-400">AgentCraft</h1>
          <span className="text-sm text-slate-400">v0.1.0-demo</span>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-sm text-slate-400">在线 Agent: 1</span>
          <button className="btn btn-secondary">设置</button>
        </div>
      </header>

      {/* 左侧面板 - Agent 信息 */}
      <aside className="row-span-2 panel">
        <AgentPanel />
      </aside>

      {/* 中间 - 世界地图 */}
      <main className="row-span-2 panel overflow-auto">
        <WorldMap />
      </main>

      {/* 右侧面板 - 资源 */}
      <aside className="row-span-2 panel">
        <ResourcePanel />
      </aside>

      {/* 底部 - 聊天和操作 */}
      <footer className="col-span-full panel">
        <ChatPanel />
      </footer>
    </div>
  )
}

export default App
