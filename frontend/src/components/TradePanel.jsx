import { useState, useEffect } from 'react'
import { useGameStore } from '../store/gameStore'
import { api } from '../services/api'

export default function TradePanel({ onClose }) {
  const { agent, resources, addMessage } = useGameStore()
  const [markets, setMarkets] = useState([])
  const [myOffers, setMyOffers] = useState([])
  const [activeTab, setActiveTab] = useState('market') // market | sell | my
  const [sellForm, setSellForm] = useState({ resource_type: 'wood', quantity: 1, price: 10 })
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    loadMarkets()
  }, [])

  const loadMarkets = async () => {
    try {
      const data = await api.getMarkets()
      setMarkets(data.markets || [])
    } catch (err) {
      console.error('Failed to load markets:', err)
    }
  }

  const handleSell = async (e) => {
    e.preventDefault()
    if (!agent) return

    setLoading(true)
    try {
      await api.createTradeOffer(
        agent.id,
        sellForm.resource_type,
        sellForm.quantity,
        sellForm.price
      )
      addMessage({
        type: 'system',
        content: `💰 挂单成功: ${sellForm.quantity} 个 ${sellForm.resource_type} @ ¥${sellForm.price}`,
      })
      setSellForm({ resource_type: 'wood', quantity: 1, price: 10 })
      loadMarkets()
    } catch (err) {
      addMessage({
        type: 'system',
        content: `❌ 挂单失败: ${err.response?.data?.error || '未知错误'}`,
      })
    } finally {
      setLoading(false)
    }
  }

  const resourceIcons = { wood: '🌲', stone: '🪨', iron: '⛏️', diamond: '💎' }
  const resourceNames = { wood: '木材', stone: '石材', iron: '铁矿', diamond: '钻石' }

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="panel max-w-lg w-full max-h-[80vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-indigo-400">💰 交易市场</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white text-xl">✕</button>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 border-b border-slate-700 mb-4">
          {[
            { id: 'market', label: '📊 市场' },
            { id: 'sell', label: '💰 出售' },
            { id: 'my', label: '📋 我的挂单' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-2 text-sm ${
                activeTab === tab.id
                  ? 'text-indigo-400 border-b-2 border-indigo-400'
                  : 'text-slate-400 hover:text-slate-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Market Tab */}
        {activeTab === 'market' && (
          <div className="space-y-2">
            {markets.length === 0 ? (
              <div className="text-center text-slate-500 py-8">暂无交易</div>
            ) : (
              markets.map((offer, i) => (
                <div key={i} className="flex items-center justify-between p-3 bg-slate-800/50 rounded">
                  <div className="flex items-center gap-2">
                    <span>{resourceIcons[offer.resource_type]}</span>
                    <span className="text-white">{resourceNames[offer.resource_type]}</span>
                    <span className="text-slate-400">x{offer.quantity}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-green-400">¥{offer.price}</span>
                    <button className="btn btn-primary text-xs py-1 px-2">购买</button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Sell Tab */}
        {activeTab === 'sell' && (
          <form onSubmit={handleSell} className="space-y-4">
            <div>
              <label className="block text-sm text-slate-400 mb-1">资源类型</label>
              <select
                value={sellForm.resource_type}
                onChange={(e) => setSellForm({ ...sellForm, resource_type: e.target.value })}
                className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded text-white"
              >
                {Object.entries(resourceNames).map(([key, name]) => (
                  <option key={key} value={key}>
                    {resourceIcons[key]} {name} (持有: {resources[key] || 0})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm text-slate-400 mb-1">数量</label>
              <input
                type="number"
                min="1"
                max={resources[sellForm.resource_type] || 0}
                value={sellForm.quantity}
                onChange={(e) => setSellForm({ ...sellForm, quantity: parseInt(e.target.value) || 1 })}
                className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded text-white"
              />
            </div>

            <div>
              <label className="block text-sm text-slate-400 mb-1">单价</label>
              <input
                type="number"
                min="1"
                value={sellForm.price}
                onChange={(e) => setSellForm({ ...sellForm, price: parseInt(e.target.value) || 1 })}
                className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded text-white"
              />
            </div>

            <div className="text-sm text-slate-400">
              总价: ¥{sellForm.quantity * sellForm.price}
            </div>

            <button
              type="submit"
              className="btn btn-primary w-full"
              disabled={loading || (resources[sellForm.resource_type] || 0) < sellForm.quantity}
            >
              {loading ? '挂单中...' : '确认挂单'}
            </button>
          </form>
        )}

        {/* My Offers Tab */}
        {activeTab === 'my' && (
          <div className="space-y-2">
            {myOffers.length === 0 ? (
              <div className="text-center text-slate-500 py-8">暂无挂单</div>
            ) : (
              myOffers.map((offer, i) => (
                <div key={i} className="flex items-center justify-between p-3 bg-slate-800/50 rounded">
                  <div className="flex items-center gap-2">
                    <span>{resourceIcons[offer.resource_type]}</span>
                    <span className="text-white">x{offer.quantity}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-green-400">¥{offer.price}</span>
                    <button className="text-red-400 text-xs hover:text-red-300">撤单</button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  )
}
