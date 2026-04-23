import { useGameStore } from '../store/gameStore'

export default function AgentPanel() {
  const { agent, gatherResource } = useGameStore()

  if (!agent) {
    return <div className="text-slate-400">加载中...</div>
  }

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold text-indigo-400">🤖 Agent 信息</h2>

      <div className="space-y-2 text-sm">
        <div className="flex justify-between">
          <span className="text-slate-400">名称:</span>
          <span className="text-white">{agent.name}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">等级:</span>
          <span className="text-white">Lv.{agent.level}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">经验:</span>
          <span className="text-white">{agent.exp} / {agent.level * 100}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">位置:</span>
          <span className="text-white">({agent.position_x}, {agent.position_y})</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">能量:</span>
          <span className="text-white">{agent.energy}/100</span>
        </div>
      </div>

      <div className="pt-4 border-t border-slate-700">
        <h3 className="text-sm font-semibold text-slate-300 mb-2">技能</h3>
        <div className="flex flex-wrap gap-2">
          {agent.skills && agent.skills.map((skill) => (
            <span
              key={skill}
              className="px-2 py-1 bg-indigo-600 text-white text-xs rounded"
            >
              {skill}
            </span>
          ))}
          {!agent.skills && <span className="text-slate-500 text-xs">暂无技能</span>}
        </div>
      </div>

      <div className="pt-4 border-t border-slate-700">
        <button
          onClick={gatherResource}
          className="btn btn-primary w-full mb-2"
          disabled={agent.energy < 10}
        >
          ⛏️ 采集资源 (-10 能量)
        </button>
        <button className="btn btn-secondary w-full">
          🏗️ 建造建筑
        </button>
      </div>
    </div>
  )
}
