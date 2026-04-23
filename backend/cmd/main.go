package main

import (
	"agentcraft/backend/internal/pkg/config"
	"agentcraft/backend/internal/pkg/database"
	"agentcraft/backend/api"
	"log"
	"os"
	"os/signal"
	"syscall"

	"github.com/gin-gonic/gin"
)

func main() {
	// 加载配置
	cfg := config.Load()

	// 初始化数据库
	db, err := database.Init(cfg.DatabasePath)
	if err != nil {
		log.Fatalf("Failed to initialize database: %v", err)
	}
	defer db.Close()

	// 运行数据库迁移
	if err := database.Migrate(db); err != nil {
		log.Fatalf("Failed to run migrations: %v", err)
	}

	// 创建 Gin 引擎
	r := gin.Default()

	// 初始化 WebSocket Hub
	hub := api.NewHub()
	go hub.Run()

	// 设置全局变量
	api.SetHub(hub)
	api.SetDB(db)

	// 注册路由
	api.SetupRoutes(r)

	// 优雅关闭
	go func() {
		sigChan := make(chan os.Signal, 1)
		signal.Notify(sigChan, syscall.SIGINT, syscall.SIGTERM)
		<-sigChan
		log.Println("Shutting down server...")
		os.Exit(0)
	}()

	// 启动服务器
	addr := ":" + cfg.Port
	log.Printf("🚀 AgentCraft API Server starting on %s", addr)
	if err := r.Run(addr); err != nil {
		log.Fatalf("Failed to start server: %v", err)
	}
}
