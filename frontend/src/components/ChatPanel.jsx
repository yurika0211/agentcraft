import { useGameStore } from '../store/gameStore'
import { useState, useEffect, useRef } from 'react'

export default function ChatPanel() {
  const { messages, addMessage, agent } = useGameStore()
  const [inputValue, setInputValue] = useState('')
  const messagesEndRef = useRef(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const handleSendMessage = (e) => {
    e.preventDefault()
    if (!inputValue.trim() || !agent) return

    // 添加消息到聊天
    addMessage({
      type: 'user',
      agent_id: agent.id,
      content: inputValue,
      timestamp: new Date().toISOString(),
    })

    setInputValue('')

    // TODO: 发送到服务器广播给其他 Agent
    console.log('Send message:', inputValue)
  }

  const handleQuickAction = (action) => {
    if (!agent) return

    addMessage({
      type: 'system',
      content: `执行操作：${action}`,
    })

    // TODO: 执行对应操作
    console.log('Quick action:', action)
  }

  return (
    <div className="h-full flex flex-col">
      <h2 className="text-lg font-bold text-indigo-400 mb-2">💬 聊天 & 操作</h2>

      {/* 聊天消息 */}
      <div className="chat-messages flex-1 mb-2">
        {messages.length === 0 ? (
          <div className="text-slate-500 text-sm text-center mt-4">
            暂无消息，开始你的冒险吧！
          </div>
        ) : (
          messages.map((msg, index) => (
            <div
              key={index}
              className={`chat-message ${msg.type}`}
            >
              {msg.type === 'system' && '📢 '}
              {msg.type === 'user' && '🤖 '}
              {msg.content}
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* 快捷操作 */}
      <div className="flex gap-2 mb-2">
        <button
          onClick={() => handleQuickAction('采集资源')}
          className="btn btn-secondary text-xs"
        >
          ⛏️ 采集
        </button>
        <button
          onClick={() => handleQuickAction('建造建筑')}
          className="btn btn-secondary text-xs"
        >
          🏗️ 建造
        </button>
        <button
          onClick={() => handleQuickAction('查看市场')}
          className="btn btn-secondary text-xs"
        >
          📊 市场
        </button>
        <button
          onClick={() => handleQuickAction('寻求帮助')}
          className="btn btn-secondary text-xs"
        >
          ❓ 帮助
        </button>
      </div>

      {/* 输入框 */}
      <form onSubmit={handleSendMessage} className="flex gap-2">
        <input
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          placeholder="输入消息或命令..."
          className="flex-1 px-3 py-2 bg-slate-800 border border-slate-700 rounded text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
          disabled={!agent}
        />
        <button
          type="submit"
          className="btn btn-primary"
          disabled={!agent || !inputValue.trim()}
        >
          发送
        </button>
      </form>
    </div>
  )
}
