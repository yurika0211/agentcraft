package api

import (
	"database/sql"
	"github.com/gin-gonic/gin"
)

var (
	hub *Hub
	db  *sql.DB
)

// SetHub 设置全局 WebSocket Hub
func SetHub(h *Hub) {
	hub = h
}

// SetDB 设置全局数据库连接
func SetDB(database *sql.DB) {
	db = database
}

// SetupRoutes 设置所有路由
func SetupRoutes(r *gin.Engine) {
	// 健康检查
	r.GET("/health", HealthCheck)

	// API 路由组
	api := r.Group("/api")
	{
		// 认证
		auth := api.Group("/auth")
		{
			auth.POST("/register", Register)
			auth.POST("/login", Login)
			auth.POST("/token", GenerateToken)
		}

		// 游戏
		game := api.Group("/game")
		{
			game.GET("/world", GetWorld)
			game.GET("/agent/:id", GetAgent)
			game.POST("/agent/create", CreateAgent)
			game.POST("/move", MoveAgent)
			game.POST("/gather", GatherResource)
			game.POST("/build", BuildStructure)
		}

		// 交易
		trade := api.Group("/trade")
		{
			trade.GET("/markets", GetMarkets)
			trade.POST("/offer", CreateTradeOffer)
			trade.POST("/execute", ExecuteTrade)
		}

		// 技能
		skills := api.Group("/skills")
		{
			skills.GET("/:agent_id", GetSkills)
			skills.POST("/bind", BindSkill)
		}
	}

	// WebSocket
	r.GET("/ws/game", HandleWebSocket)
}

// HealthCheck 健康检查
func HealthCheck(c *gin.Context) {
	c.JSON(200, gin.H{
		"status": "ok",
		"service": "agentcraft-api",
		"version": "v0.1.0-demo",
	})
}
