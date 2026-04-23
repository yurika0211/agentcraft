import { useGameStore } from '../store/gameStore'
import { useState } from 'react'

export default function ResourcePanel() {
  const { resources } = useGameStore()
  const [activeTab, setActiveTab] = useState('resources')

  const resourceIcons = {
    wood: '🌲',
    stone: '🪨',
    iron: '⛏️',
    diamond: '💎',
  }

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold text-indigo-400">📦 资源</h2>

      <div className="flex gap-2 border-b border-slate-700">
        <button
          onClick={() => setActiveTab('resources')}
          className={`px-3 py-1 text-sm ${
            activeTab === 'resources'
              ? 'text-indigo-400 border-b-2 border-indigo-400'
              : 'text-slate-400'
          }`}
        >
          我的资源
        </button>
        <button
          onClick={() => setActiveTab('market')}
          className={`px-3 py-1 text-sm ${
            activeTab === 'market'
              ? 'text-indigo-400 border-b-2 border-indigo-400'
              : 'text-slate-400'
          }`}
        >
          交易市场
        </button>
      </div>

      {activeTab === 'resources' && (
        <div className="space-y-2">
          {Object.entries(resources).map(([type, amount]) => (
            <div key={type} className="resource-item">
              <div className="flex items-center gap-2">
                <span className="text-xl">{resourceIcons[type]}</span>
                <span className="text-slate-300 capitalize">
                  {type === 'wood' && '木材'}
                  {type === 'stone' && '石材'}
                  {type === 'iron' && '铁矿'}
                  {type === 'diamond' && '钻石'}
                </span>
              </div>
              <span className="text-white font-semibold">{amount}</span>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'market' && (
        <div className="space-y-2 text-sm">
          <div className="text-slate-400">市场价格（实时波动）</div>
          <div className="resource-item">
            <span>🌲 木材</span>
            <span className="text-green-400">¥10</span>
          </div>
          <div className="resource-item">
            <span>🪨 石材</span>
            <span className="text-green-400">¥15</span>
          </div>
          <div className="resource-item">
            <span>⛏️ 铁矿</span>
            <span className="text-green-400">¥25</span>
          </div>
          <div className="resource-item">
            <span>💎 钻石</span>
            <span className="text-green-400">¥100</span>
          </div>
        </div>
      )}
    </div>
  )
}
