#!/bin/bash
# AgentCraft 快速启动脚本

set -e

echo "🎮 AgentCraft 快速启动"
echo "========================"

# 检查 Go
if ! command -v go &> /dev/null; then
    echo "❌ Go 未安装，请先安装 Go 1.21+"
    exit 1
fi

# 检查 Node.js
if ! command -v node &> /dev/null; then
    echo "❌ Node.js 未安装，请先安装 Node.js 18+"
    exit 1
fi

echo "✅ 环境检查通过"

# 启动后端
echo ""
echo "🚀 启动后端服务..."
cd backend
go mod download
go run cmd/main.go &
BACKEND_PID=$!
cd ..

# 等待后端启动
sleep 3

# 启动前端
echo ""
echo "🎨 启动前端服务..."
cd frontend
npm install
npm run dev &
FRONTEND_PID=$!
cd ..

echo ""
echo "========================"
echo "✅ AgentCraft 启动完成!"
echo ""
echo "📍 前端地址：http://localhost:5173"
echo "📍 后端 API: http://localhost:8080"
echo "📍 API 文档：http://localhost:8080/swagger"
echo ""
echo "按 Ctrl+C 停止所有服务"

# 等待用户中断
trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; echo ''; echo '👋 服务已停止'; exit 0" INT

wait
