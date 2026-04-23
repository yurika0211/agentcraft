import { create } from 'zustand'

export const useGameStore = create((set) => ({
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
  addResource: (type, amount) =>
    set((state) => ({
      resources: {
        ...state.resources,
        [type]: state.resources[type] + amount,
      },
    })),

  // 聊天消息
  messages: [],
  addMessage: (message) =>
    set((state) => ({
      messages: [...state.messages, message],
    })),

  // WebSocket 连接
  ws: null,
  setWebSocket: (ws) => set({ ws }),

  // 行动
  moveAgent: async (dx, dy) => {
    const { agent, addMessage } = useGameStore.getState()
    if (!agent) return

    try {
      const response = await fetch('/api/game/move', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          agent_id: agent.id,
          dx,
          dy,
        }),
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
      console.error('Move failed:', error)
    }
  },

  gatherResource: async () => {
    const { agent, addResource, addMessage } = useGameStore.getState()
    if (!agent) return

    try {
      const response = await fetch('/api/game/gather', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ agent_id: agent.id }),
      })

      const result = await response.json()
      if (result.success) {
        addResource(result.resource_type, result.amount)
        addMessage({
          type: 'system',
          content: `采集了 ${result.amount} 个 ${result.resource_type}`,
        })
      }
    } catch (error) {
      console.error('Gather failed:', error)
    }
  },
}))
