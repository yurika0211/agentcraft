import { useState } from 'react'
import { useGameStore } from '../store/gameStore'
import { api } from '../services/api'

export default function LoginPage() {
  const [mode, setMode] = useState('login') // login | register
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { addMessage } = useGameStore()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      if (mode === 'register') {
        await api.register(username, password)
        addMessage({ type: 'system', content: `✅ 注册成功！请登录。` })
        setMode('login')
      } else {
        const result = await api.login(username, password)
        if (result.token) {
          localStorage.setItem('agentcraft_token', result.token)
          window.location.reload()
        }
      }
    } catch (err) {
      const msg = err.response?.data?.error || '操作失败，请重试'
      setError(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="text-6xl mb-4">🎮</div>
          <h1 className="text-3xl font-bold text-indigo-400">AgentCraft</h1>
          <p className="text-slate-400 mt-2">多 Agent 协作建造游戏</p>
        </div>

        {/* Form */}
        <div className="panel">
          <h2 className="text-xl font-bold text-white mb-6">
            {mode === 'login' ? '🔑 登录' : '📝 注册'}
          </h2>

          {error && (
            <div className="mb-4 p-3 bg-red-900/50 border border-red-700 rounded text-red-300 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm text-slate-400 mb-1">用户名</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                placeholder="输入用户名"
                required
                minLength={3}
                maxLength={20}
              />
            </div>

            <div>
              <label className="block text-sm text-slate-400 mb-1">密码</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                placeholder="输入密码"
                required
                minLength={6}
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary w-full"
              disabled={loading || !username || !password}
            >
              {loading ? '处理中...' : mode === 'login' ? '登录' : '注册'}
            </button>
          </form>

          <div className="mt-4 text-center text-sm text-slate-400">
            {mode === 'login' ? (
              <>
                还没有账号？
                <button
                  onClick={() => { setMode('register'); setError('') }}
                  className="text-indigo-400 hover:text-indigo-300 ml-1"
                >
                  注册
                </button>
              </>
            ) : (
              <>
                已有账号？
                <button
                  onClick={() => { setMode('login'); setError('') }}
                  className="text-indigo-400 hover:text-indigo-300 ml-1"
                >
                  登录
                </button>
              </>
            )}
          </div>
        </div>

        {/* Features */}
        <div className="mt-8 grid grid-cols-3 gap-4 text-center">
          <div className="text-slate-500">
            <div className="text-2xl mb-1">🤖</div>
            <div className="text-xs">多 Agent</div>
          </div>
          <div className="text-slate-500">
            <div className="text-2xl mb-1">🏗️</div>
            <div className="text-xs">协作建造</div>
          </div>
          <div className="text-slate-500">
            <div className="text-2xl mb-1">💰</div>
            <div className="text-xs">交易系统</div>
          </div>
        </div>
      </div>
    </div>
  )
}
