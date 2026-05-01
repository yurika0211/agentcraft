import { create } from 'zustand'

export const useGameStore = create((set, get) => ({
  // Agent 状态
  agent: null,
  setAgent: (agent) => set({ agent }),

  // 世界状态
  world: [],
  setWorld: (world) => set({ world }),

  // 资源
  resources: {
    wood: 0,
    stone: 0,
    iron: 0,
    diamond: 0,
  },
  setResources: (resources) => set({ resources }),
  addResource: (type, amount) =>
    set((state) => ({
      resources: {
        ...state.resources,
        [type]: Math.max(0, (state.resources[type] || 0) + amount),
      },
    })),
  removeResource: (type, amount) =>
    set((state) => ({
      resources: {
        ...state.resources,
        [type]: Math.max(0, (state.resources[type] || 0) - amount),
      },
    })),

  // 聊天消息
  messages: [],
  addMessage: (message) =>
    set((state) => ({
      messages: [
        ...state.messages,
        { ...message, timestamp: Date.now() },
      ].slice(-200), // 保留最近 200 条
    })),

  // WebSocket 连接
  ws: null,
  setWebSocket: (ws) => set({ ws }),

  // 建筑
  buildings: [],
  setBuildings: (buildings) => set({ buildings }),

  // 行动
  moveAgent: async (dx, dy) => {
    const { agent, addMessage } = get()
    if (!agent) return

    try {
      const response = await fetch('/api/game/move', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('agentcraft_token')}`,
        },
        body: JSON.stringify({ agent_id: agent.id, dx, dy }),
      })

      const result = await response.json()
      if (result.success) {
        set({ agent: result.agent })
        addMessage({
          type: 'system',
          content: `移动到了 (${result.agent.position_x}, ${result.agent.position_y})`,
        })
      }
    } catch (error) {
      addMessage({ type: 'system', content: `❌ 移动失败: ${error.message}` })
    }
  },

  gatherResource: async () => {
    const { agent, addResource, addMessage } = get()
    if (!agent) return

    try {
      const response = await fetch('/api/game/gather', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('agentcraft_token')}`,
        },
        body: JSON.stringify({ agent_id: agent.id }),
      })

      const result = await response.json()
      if (result.success) {
        addResource(result.resource_type, result.amount)
        set({ agent: result.agent })
        const names = { wood: '木材', stone: '石材', iron: '铁矿', diamond: '钻石' }
        addMessage({
          type: 'system',
          content: `⛏️ 采集了 ${result.amount} 个 ${names[result.resource_type] || result.resource_type}`,
        })
      }
    } catch (error) {
      addMessage({ type: 'system', content: `❌ 采集失败: ${error.message}` })
    }
  },

  buildStructure: async (buildingType, x, y) => {
    const { agent, addMessage } = get()
    if (!agent) return

    try {
      const response = await fetch('/api/game/build', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('agentcraft_token')}`,
        },
        body: JSON.stringify({
          agent_id: agent.id,
          building_type: buildingType,
          x,
          y,
        }),
      })

      const result = await response.json()
      if (result.success) {
        addMessage({
          type: 'system',
          content: `🏗️ ${buildingType} 建造中...`,
        })
      }
    } catch (error) {
      addMessage({ type: 'system', content: `❌ 建造失败: ${error.message}` })
    }
  },
}))
