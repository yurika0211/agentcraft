import { useGameStore } from '../store/gameStore'

const TERRAIN_COLORS = {
  plain: 'plain',
  forest: 'forest',
  mountain: 'mountain',
  mine: 'mine',
  center: 'center',
}

export default function WorldMap() {
  const { world, agent, moveAgent } = useGameStore()

  const handleCellClick = (x, y) => {
    if (!agent) return

    const dx = x - agent.position_x
    const dy = y - agent.position_y

    // 只允许移动到相邻格子
    if (Math.abs(dx) + Math.abs(dy) === 1) {
      moveAgent(dx, dy)
    }
  }

  const getCellClass = (x, y) => {
    if (!world || !world[x] || !world[x][y]) return 'plain'

    const cell = world[x][y]

    // 检查是否有 Agent
    if (agent && agent.position_x === x && agent.position_y === y) {
      return 'agent'
    }

    // 检查是否有建筑
    if (cell.building_id) {
      return 'building'
    }

    return TERRAIN_COLORS[cell.terrain_type] || 'plain'
  }

  if (!world || world.length === 0) {
    return <div className="text-center text-slate-400">加载世界地图中...</div>
  }

  return (
    <div className="world-map">
      {world.map((row, x) =>
        row.map((cell, y) => (
          <div
            key={`${x}-${y}`}
            className={`cell ${getCellClass(x, y)}`}
            onClick={() => handleCellClick(x, y)}
            title={`(${x}, ${y}) - ${cell.terrain_type}${cell.resource_type ? ` - ${cell.resource_type}: ${cell.resource_amount}` : ''}`}
          />
        ))
      )}
    </div>
  )
}
