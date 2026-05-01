import { useState } from 'react'
import { useGameStore } from '../store/gameStore'
import { api } from '../services/api'

const BUILDING_TYPES = [
  { id: 'house', name: '房屋', icon: '🏠', cost: { wood: 10, stone: 5 }, description: '提供居住空间' },
  { id: 'warehouse', name: '仓库', icon: '🏭', cost: { wood: 20, stone: 15 }, description: '增加资源存储上限' },
  { id: 'workshop', name: '工坊', icon: '⚒️', cost: { wood: 15, stone: 10, iron: 5 }, description: '解锁高级建造' },
  { id: 'market', name: '市场', icon: '🏪', cost: { wood: 10, stone: 10, iron: 5 }, description: '允许资源交易' },
  { id: 'tower', name: '瞭望塔', icon: '🗼', cost: { stone: 20, iron: 10 }, description: '扩大视野范围' },
]

export default function BuildPanel({ onClose }) {
  const { agent, resources, addMessage } = useGameStore()
  const [selectedBuilding, setSelectedBuilding] = useState(null)
  const [building, setBuilding] = useState(false)

  const canAfford = (cost) => {
    return Object.entries(cost).every(([type, amount]) => (resources[type] || 0) >= amount)
  }

  const handleBuild = async () => {
    if (!agent || !selectedBuilding) return

    setBuilding(true)
    try {
      const result = await api.buildStructure(
        agent.id,
        selectedBuilding.id,
        agent.position_x,
        agent.position_y
      )

      if (result.success) {
        addMessage({
          type: 'system',
          content: `🏗️ 开始建造 ${selectedBuilding.name}！消耗: ${formatCost(selectedBuilding.cost)}`,
        })
        onClose()
      }
    } catch (err) {
      addMessage({
        type: 'system',
        content: `❌ 建造失败: ${err.response?.data?.error || '未知错误'}`,
      })
    } finally {
      setBuilding(false)
    }
  }

  const formatCost = (cost) => {
    return Object.entries(cost)
      .map(([type, amount]) => {
        const icons = { wood: '🌲', stone: '🪨', iron: '⛏️', diamond: '💎' }
        return `${icons[type] || ''} ${amount}`
      })
      .join(' ')
  }

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="panel max-w-lg w-full max-h-[80vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-indigo-400">🏗️ 建造建筑</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white text-xl">✕</button>
        </div>

        <div className="space-y-3">
          {BUILDING_TYPES.map((b) => {
            const affordable = canAfford(b.cost)
            const isSelected = selectedBuilding?.id === b.id

            return (
              <div
                key={b.id}
                onClick={() => affordable && setSelectedBuilding(b)}
                className={`p-3 rounded-lg border cursor-pointer transition-all ${
                  isSelected
                    ? 'border-indigo-500 bg-indigo-900/30'
                    : affordable
                    ? 'border-slate-700 bg-slate-800/50 hover:border-slate-600'
                    : 'border-slate-800 bg-slate-900/50 opacity-50 cursor-not-allowed'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{b.icon}</span>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-white font-semibold">{b.name}</span>
                      {!affordable && (
                        <span className="text-xs text-red-400">资源不足</span>
                      )}
                    </div>
                    <div className="text-sm text-slate-400">{b.description}</div>
                    <div className="text-xs text-slate-500 mt-1">
                      费用: {formatCost(b.cost)}
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {selectedBuilding && (
          <div className="mt-4 flex gap-3">
            <button onClick={onClose} className="btn btn-secondary flex-1">
              取消
            </button>
            <button
              onClick={handleBuild}
              className="btn btn-primary flex-1"
              disabled={building}
            >
              {building ? '建造中...' : `建造 ${selectedBuilding.name}`}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
