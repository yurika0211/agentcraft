package api

import (
	"database/sql"
	"encoding/json"
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

// GetWorld 获取世界状态
func GetWorld(c *gin.Context) {
	rows, err := db.Query("SELECT x, y, terrain_type, resource_type, resource_amount, building_id FROM world ORDER BY x, y")
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	defer rows.Close()

	world := make([][]map[string]interface{}, 100)
	for i := range world {
		world[i] = make([]map[string]interface{}, 100)
	}

	for rows.Next() {
		var x, y, amount int
		var terrain, resource string
		var buildingID sql.NullString

		if err := rows.Scan(&x, &y, &terrain, &resource, &amount, &buildingID); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}

		world[x][y] = map[string]interface{}{
			"x":           x,
			"y":           y,
			"terrain_type": terrain,
			"resource_type": resource,
			"resource_amount": amount,
			"building_id":   buildingID.String,
		}
	}

	c.JSON(http.StatusOK, gin.H{"world": world})
}

// GetAgent 获取 Agent 信息
func GetAgent(c *gin.Context) {
	agentID := c.Param("id")

	var id string
	var name string
	var level, exp, posX, posY, energy int

	err := db.QueryRow(
		"SELECT id, name, level, exp, position_x, position_y, energy FROM agents WHERE id = ?",
		agentID,
	).Scan(&id, &name, &level, &exp, &posX, &posY, &energy)

	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "Agent not found"})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	// 获取技能
	skills := []string{}
	skillRows, _ := db.Query("SELECT skill_name FROM skills WHERE agent_id = ?", agentID)
	defer skillRows.Close()

	for skillRows.Next() {
		var skillName string
		skillRows.Scan(&skillName)
		skills = append(skills, skillName)
	}

	// 获取物品
	inventory := make(map[string]int)
	invRows, _ := db.Query("SELECT resource_type, quantity FROM inventory WHERE agent_id = ?", agentID)
	defer invRows.Close()

	for invRows.Next() {
		var resourceType string
		var quantity int
		invRows.Scan(&resourceType, &quantity)
		inventory[resourceType] = quantity
	}

	c.JSON(http.StatusOK, gin.H{
		"id":         id,
		"name":       name,
		"level":      level,
		"exp":        exp,
		"position_x": posX,
		"position_y": posY,
		"energy":     energy,
		"skills":     skills,
		"inventory":  inventory,
	})
}

// CreateAgent 创建 Agent
func CreateAgent(c *gin.Context) {
	var req struct {
		Name string `json:"name" binding:"required"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	agentID := uuid.New().String()

	// 插入数据库
	_, err := db.Exec(
		`INSERT INTO agents (id, name, user_id) VALUES (?, ?, ?)`,
		agentID, req.Name, 1, // 默认用户 ID 1
	)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	// 初始化物品
	resources := []string{"wood", "stone", "iron", "diamond"}
	for _, resource := range resources {
		db.Exec(
			"INSERT INTO inventory (agent_id, resource_type, quantity) VALUES (?, ?, ?)",
			agentID, resource, 0,
		)
	}

	// 广播新 Agent 加入
	if hub != nil {
		hub.Broadcast(Message{
			Type: "agent_joined",
			Payload: gin.H{
				"agent_id": agentID,
				"name":     req.Name,
			},
		})
	}

	c.JSON(http.StatusCreated, gin.H{
		"id":         agentID,
		"name":       req.Name,
		"level":      1,
		"exp":        0,
		"position_x": 50,
		"position_y": 50,
		"energy":     100,
		"skills":     []string{},
		"inventory": map[string]int{
			"wood":    0,
			"stone":   0,
			"iron":    0,
			"diamond": 0,
		},
	})
}

// MoveAgent 移动 Agent
func MoveAgent(c *gin.Context) {
	var req struct {
		AgentID string `json:"agent_id" binding:"required"`
		DX      int    `json:"dx" binding:"required"`
		DY      int    `json:"dy" binding:"required"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// 检查移动距离（只能移动 1 格）
	if abs(req.DX)+abs(req.DY) != 1 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Can only move to adjacent cells"})
		return
	}

	// 获取当前位置
	var posX, posY, energy int
	err := db.QueryRow(
		"SELECT position_x, position_y, energy FROM agents WHERE id = ?",
		req.AgentID,
	).Scan(&posX, &posY, &energy)

	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "Agent not found"})
		return
	}

	// 检查能量
	if energy < 5 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Not enough energy"})
		return
	}

	// 计算新位置
	newX := posX + req.DX
	newY := posY + req.DY

	// 检查边界
	if newX < 0 || newX >= 100 || newY < 0 || newY >= 100 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Out of bounds"})
		return
	}

	// 更新位置
	_, err = db.Exec(
		"UPDATE agents SET position_x = ?, position_y = ?, energy = ? WHERE id = ?",
		newX, newY, energy-5, req.AgentID,
	)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	// 广播位置更新
	if hub != nil {
		hub.Broadcast(Message{
			Type: "agent_moved",
			Payload: gin.H{
				"agent_id":   req.AgentID,
				"position_x": newX,
				"position_y": newY,
				"energy":     energy - 5,
			},
		})
	}

	c.JSON(http.StatusOK, gin.H{
		"success":    true,
		"agent_id":   req.AgentID,
		"position_x": newX,
		"position_y": newY,
		"energy":     energy - 5,
	})
}

// GatherResource 采集资源
func GatherResource(c *gin.Context) {
	var req struct {
		AgentID string `json:"agent_id" binding:"required"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// 获取 Agent 位置
	var posX, posY, energy int
	err := db.QueryRow(
		"SELECT position_x, position_y, energy FROM agents WHERE id = ?",
		req.AgentID,
	).Scan(&posX, &posY, &energy)

	if err == sql.ErrNoRows {
		c.JSON(http.StatusNotFound, gin.H{"error": "Agent not found"})
		return
	}

	// 检查能量
	if energy < 10 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Not enough energy"})
		return
	}

	// 获取当前位置资源
	var resourceType string
	var resourceAmount int
	db.QueryRow(
		"SELECT resource_type, resource_amount FROM world WHERE x = ? AND y = ?",
		posX, posY,
	).Scan(&resourceType, &resourceAmount)

	if resourceType == "" || resourceAmount <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "No resources here"})
		return
	}

	// 采集量
	gatherAmount := 5
	if gatherAmount > resourceAmount {
		gatherAmount = resourceAmount
	}

	// 更新世界资源
	_, err = db.Exec(
		"UPDATE world SET resource_amount = ? WHERE x = ? AND y = ?",
		resourceAmount-gatherAmount, posX, posY,
	)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	// 更新 Agent 物品
	_, err = db.Exec(
		`INSERT INTO inventory (agent_id, resource_type, quantity) 
		 VALUES (?, ?, ?)
		 ON CONFLICT (agent_id, resource_type) 
		 DO UPDATE SET quantity = quantity + ?`,
		req.AgentID, resourceType, gatherAmount, gatherAmount,
	)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	// 更新能量
	_, err = db.Exec(
		"UPDATE agents SET energy = ? WHERE id = ?",
		energy-10, req.AgentID,
	)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	// 广播采集事件
	if hub != nil {
		hub.Broadcast(Message{
			Type: "resource_gathered",
			Payload: gin.H{
				"agent_id":     req.AgentID,
				"resource_type": resourceType,
				"amount":       gatherAmount,
			},
		})
	}

	c.JSON(http.StatusOK, gin.H{
		"success":       true,
		"resource_type": resourceType,
		"amount":        gatherAmount,
		"energy":        energy - 10,
	})
}

// BuildStructure 建造建筑
func BuildStructure(c *gin.Context) {
	var req struct {
		AgentID     string `json:"agent_id" binding:"required"`
		BuildingType string `json:"building_type" binding:"required"`
		X           int    `json:"x" binding:"required"`
		Y           int    `json:"y" binding:"required"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// 检查是否在 Agent 旁边
	var posX, posY int
	db.QueryRow(
		"SELECT position_x, position_y FROM agents WHERE id = ?",
		req.AgentID,
	).Scan(&posX, &posY)

	if abs(posX-req.X)+abs(posY-req.Y) > 1 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Can only build adjacent to agent"})
		return
	}

	buildingID := uuid.New().String()

	// 创建建筑
	_, err := db.Exec(
		`INSERT INTO buildings (id, name, owner_id, x, y, type) 
		 VALUES (?, ?, ?, ?, ?, ?)`,
		buildingID, req.BuildingType, req.AgentID, req.X, req.Y, req.BuildingType,
	)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	// 更新世界
	_, err = db.Exec(
		"UPDATE world SET building_id = ? WHERE x = ? AND y = ?",
		buildingID, req.X, req.Y,
	)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	// 广播建造事件
	if hub != nil {
		hub.Broadcast(Message{
			Type: "building_created",
			Payload: gin.H{
				"building_id":   buildingID,
				"building_type": req.BuildingType,
				"x":             req.X,
				"y":             req.Y,
				"owner_id":      req.AgentID,
			},
		})
	}

	c.JSON(http.StatusCreated, gin.H{
		"success":     true,
		"building_id": buildingID,
		"building_type": req.BuildingType,
	})
}

// GetMarkets 获取市场信息
func GetMarkets(c *gin.Context) {
	markets := []gin.H{
		{"resource": "wood", "price": 10, "change": "+2.5%"},
		{"resource": "stone", "price": 15, "change": "-1.2%"},
		{"resource": "iron", "price": 25, "change": "+5.0%"},
		{"resource": "diamond", "price": 100, "change": "+0.8%"},
	}

	c.JSON(http.StatusOK, gin.H{"markets": markets})
}

// CreateTradeOffer 创建交易订单
func CreateTradeOffer(c *gin.Context) {
	var req struct {
		AgentID     string `json:"agent_id" binding:"required"`
		ResourceType string `json:"resource_type" binding:"required"`
		Quantity    int    `json:"quantity" binding:"required"`
		Price       int    `json:"price" binding:"required"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	orderID := uuid.New().String()

	_, err := db.Exec(
		`INSERT INTO trade_orders (id, seller_id, resource_type, quantity, price) 
		 VALUES (?, ?, ?, ?, ?)`,
		orderID, req.AgentID, req.ResourceType, req.Quantity, req.Price,
	)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"success": true,
		"order_id": orderID,
	})
}

// ExecuteTrade 执行交易
func ExecuteTrade(c *gin.Context) {
	var req struct {
		OrderID string `json:"order_id" binding:"required"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// 更新订单状态
	_, err := db.Exec(
		"UPDATE trade_orders SET status = 'completed' WHERE id = ?",
		req.OrderID,
	)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"success": true})
}

// GetSkills 获取技能
func GetSkills(c *gin.Context) {
	agentID := c.Param("agent_id")

	skills := []gin.H{}
	rows, err := db.Query("SELECT skill_name, level FROM skills WHERE agent_id = ?", agentID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	defer rows.Close()

	for rows.Next() {
		var skillName string
		var level int
		rows.Scan(&skillName, &level)
		skills = append(skills, gin.H{
			"name":  skillName,
			"level": level,
		})
	}

	c.JSON(http.StatusOK, gin.H{"skills": skills})
}

// BindSkill 绑定技能（通过 API Token）
func BindSkill(c *gin.Context) {
	var req struct {
		AgentID string `json:"agent_id" binding:"required"`
		APIToken string `json:"api_token" binding:"required"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// 验证 API Token
	var userID int
	err := db.QueryRow(
		"SELECT id FROM users WHERE api_token = ?",
		req.APIToken,
	).Scan(&userID)

	if err == sql.ErrNoRows {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid API token"})
		return
	}

	// 绑定技能（这里简化为添加一个通用技能）
	skillName := "api_integration"
	
	_, err = db.Exec(
		`INSERT INTO skills (agent_id, skill_name, level) 
		 VALUES (?, ?, ?)
		 ON CONFLICT (agent_id, skill_name) 
		 DO UPDATE SET level = level + 1`,
		req.AgentID, skillName, 1,
	)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"skill":   skillName,
		"level":   1,
	})
}

// 辅助函数
func abs(x int) int {
	if x < 0 {
		return -x
	}
	return x
}
