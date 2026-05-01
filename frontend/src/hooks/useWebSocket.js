import { useEffect, useRef, useCallback } from 'react'
import { io } from 'socket.io-client'
import { useGameStore } from '../store/gameStore'

export default function useWebSocket() {
  const { setWebSocket, setAgent, setWorld, addResource, addMessage } = useGameStore()
  const socketRef = useRef(null)

  const connect = useCallback((token) => {
    if (socketRef.current?.connected) return

    const socket = io('/', {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 2000,
    })

    socket.on('connect', () => {
      addMessage({ type: 'system', content: '🔌 已连接到游戏服务器' })
    })

    socket.on('disconnect', (reason) => {
      addMessage({ type: 'system', content: `⚠️ 与服务器断开连接: ${reason}` })
    })

    socket.on('reconnect', (attempt) => {
      addMessage({ type: 'system', content: `🔄 重新连接成功 (第 ${attempt} 次)` })
    })

    // 世界更新
    socket.on('world:update', (data) => {
      setWorld(data.world)
    })

    // Agent 更新
    socket.on('agent:update', (data) => {
      setAgent(data.agent)
    })

    // 资源采集通知
    socket.on('resource:gathered', (data) => {
      addResource(data.resource_type, data.amount)
      addMessage({
        type: 'system',
        content: `⛏️ 采集了 ${data.amount} 个 ${getResourceName(data.resource_type)}`,
      })
    })

    // 建筑完成通知
    socket.on('building:completed', (data) => {
      addMessage({
        type: 'system',
        content: `🏗️ ${data.building_type} 建造完成！位置: (${data.x}, ${data.y})`,
      })
    })

    // 其他 Agent 消息
    socket.on('agent:message', (data) => {
      addMessage({
        type: 'agent',
        content: `[${data.agent_name}]: ${data.message}`,
      })
    })

    // 交易通知
    socket.on('trade:completed', (data) => {
      addMessage({
        type: 'system',
        content: `💰 交易完成: ${data.description}`,
      })
    })

    // 错误
    socket.on('error', (data) => {
      addMessage({
        type: 'system',
        content: `❌ 错误: ${data.message}`,
      })
    })

    socketRef.current = socket
    setWebSocket(socket)
  }, [setWebSocket, setAgent, setWorld, addResource, addMessage])

  const disconnect = useCallback(() => {
    if (socketRef.current) {
      socketRef.current.disconnect()
      socketRef.current = null
    }
  }, [])

  const emit = useCallback((event, data) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit(event, data)
    }
  }, [])

  // 清理
  useEffect(() => {
    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect()
      }
    }
  }, [])

  return { connect, disconnect, emit }
}

function getResourceName(type) {
  const names = { wood: '木材', stone: '石材', iron: '铁矿', diamond: '钻石' }
  return names[type] || type
}
