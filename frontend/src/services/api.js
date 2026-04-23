import axios from 'axios'

const API_BASE = '/api'

export const api = {
  // 认证
  register: async (username, password) => {
    const response = await axios.post(`${API_BASE}/auth/register`, { username, password })
    return response.data
  },

  login: async (username, password) => {
    const response = await axios.post(`${API_BASE}/auth/login`, { username, password })
    return response.data
  },

  generateToken: async () => {
    const response = await axios.post(`${API_BASE}/auth/token`)
    return response.data
  },

  // 游戏
  getWorld: async () => {
    const response = await axios.get(`${API_BASE}/game/world`)
    return response.data
  },

  getAgent: async (agentId) => {
    const response = await axios.get(`${API_BASE}/game/agent/${agentId}`)
    return response.data
  },

  createAgent: async (name) => {
    const response = await axios.post(`${API_BASE}/game/agent/create`, { name })
    return response.data
  },

  moveAgent: async (agentId, dx, dy) => {
    const response = await axios.post(`${API_BASE}/game/move`, { agent_id: agentId, dx, dy })
    return response.data
  },

  gatherResource: async (agentId) => {
    const response = await axios.post(`${API_BASE}/game/gather`, { agent_id: agentId })
    return response.data
  },

  buildStructure: async (agentId, buildingType, x, y) => {
    const response = await axios.post(`${API_BASE}/game/build`, {
      agent_id: agentId,
      building_type: buildingType,
      x,
      y,
    })
    return response.data
  },

  // 交易
  getMarkets: async () => {
    const response = await axios.get(`${API_BASE}/trade/markets`)
    return response.data
  },

  createTradeOffer: async (agentId, resourceType, quantity, price) => {
    const response = await axios.post(`${API_BASE}/trade/offer`, {
      agent_id: agentId,
      resource_type: resourceType,
      quantity,
      price,
    })
    return response.data
  },

  // 技能
  getSkills: async (agentId) => {
    const response = await axios.get(`${API_BASE}/skills/${agentId}`)
    return response.data
  },

  bindSkill: async (agentId, apiToken) => {
    const response = await axios.post(`${API_BASE}/skills/bind`, {
      agent_id: agentId,
      api_token: apiToken,
    })
    return response.data
  },
}
