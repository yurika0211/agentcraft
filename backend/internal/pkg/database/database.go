package database

import (
	"database/sql"
	"fmt"

	_ "github.com/mattn/go-sqlite3"
)

// Init 初始化 SQLite 数据库
func Init(dbPath string) (*sql.DB, error) {
	db, err := sql.Open("sqlite3", dbPath)
	if err != nil {
		return nil, fmt.Errorf("failed to open database: %w", err)
	}

	// 测试连接
	if err := db.Ping(); err != nil {
		return nil, fmt.Errorf("failed to ping database: %w", err)
	}

	// 设置连接池
	db.SetMaxOpenConns(25)
	db.SetMaxIdleConns(5)

	return db, nil
}

// Migrate 运行数据库迁移
func Migrate(db *sql.DB) error {
	migrations := []string{
		// 用户表
		`CREATE TABLE IF NOT EXISTS users (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			username TEXT UNIQUE NOT NULL,
			password_hash TEXT NOT NULL,
			api_token TEXT UNIQUE,
			created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
			updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
		)`,

		// Agent 表
		`CREATE TABLE IF NOT EXISTS agents (
			id TEXT PRIMARY KEY,
			user_id INTEGER NOT NULL,
			name TEXT NOT NULL,
			level INTEGER DEFAULT 1,
			exp INTEGER DEFAULT 0,
			position_x INTEGER DEFAULT 50,
			position_y INTEGER DEFAULT 50,
			energy INTEGER DEFAULT 100,
			created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
			FOREIGN KEY (user_id) REFERENCES users(id)
		)`,

		// 物品表
		`CREATE TABLE IF NOT EXISTS inventory (
			agent_id TEXT NOT NULL,
			resource_type TEXT NOT NULL,
			quantity INTEGER DEFAULT 0,
			PRIMARY KEY (agent_id, resource_type),
			FOREIGN KEY (agent_id) REFERENCES agents(id)
		)`,

		// 世界状态表
		`CREATE TABLE IF NOT EXISTS world (
			x INTEGER NOT NULL,
			y INTEGER NOT NULL,
			terrain_type TEXT DEFAULT 'plain',
			resource_type TEXT,
			resource_amount INTEGER DEFAULT 0,
			building_id TEXT,
			updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
			PRIMARY KEY (x, y)
		)`,

		// 建筑表
		`CREATE TABLE IF NOT EXISTS buildings (
			id TEXT PRIMARY KEY,
			name TEXT NOT NULL,
			owner_id TEXT,
			x INTEGER NOT NULL,
			y INTEGER NOT NULL,
			type TEXT NOT NULL,
			completion INTEGER DEFAULT 0,
			max_completion INTEGER DEFAULT 100,
			created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
			FOREIGN KEY (owner_id) REFERENCES agents(id)
		)`,

		// 交易订单表
		`CREATE TABLE IF NOT EXISTS trade_orders (
			id TEXT PRIMARY KEY,
			seller_id TEXT NOT NULL,
			resource_type TEXT NOT NULL,
			quantity INTEGER NOT NULL,
			price INTEGER NOT NULL,
			status TEXT DEFAULT 'active',
			created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
			FOREIGN KEY (seller_id) REFERENCES agents(id)
		)`,

		// 技能表
		`CREATE TABLE IF NOT EXISTS skills (
			agent_id TEXT NOT NULL,
			skill_name TEXT NOT NULL,
			level INTEGER DEFAULT 1,
			PRIMARY KEY (agent_id, skill_name),
			FOREIGN KEY (agent_id) REFERENCES agents(id)
		)`,
	}

	for _, migration := range migrations {
		if _, err := db.Exec(migration); err != nil {
			return fmt.Errorf("migration failed: %w", err)
		}
	}

	// 初始化世界地图
	if err := initializeWorld(db); err != nil {
		return fmt.Errorf("failed to initialize world: %w", err)
	}

	return nil
}

// initializeWorld 初始化世界地图
func initializeWorld(db *sql.DB) error {
	// 检查是否已初始化
	var count int
	err := db.QueryRow("SELECT COUNT(*) FROM world").Scan(&count)
	if err != nil {
		return err
	}

	if count > 0 {
		return nil // 已初始化
	}

	// 生成 100x100 的世界
	stmt, err := db.Prepare("INSERT OR REPLACE INTO world (x, y, terrain_type, resource_type, resource_amount) VALUES (?, ?, ?, ?, ?)")
	if err != nil {
		return err
	}
	defer stmt.Close()

	for x := 0; x < 100; x++ {
		for y := 0; y < 100; y++ {
			terrain, resource, amount := generateTerrain(x, y)
			if _, err := stmt.Exec(x, y, terrain, resource, amount); err != nil {
				return err
			}
		}
	}

	return nil
}

// generateTerrain 根据坐标生成地形和资源
func generateTerrain(x, y int) (terrain, resource string, amount int) {
	// 简单地形生成算法
	if x < 20 || x > 80 {
		terrain = "mountain"
		resource = "stone"
		amount = 50 + (x % 50)
	} else if y < 20 || y > 80 {
		terrain = "forest"
		resource = "wood"
		amount = 50 + (y % 50)
	} else {
		terrain = "plain"
		resource = ""
		amount = 0
	}

	// 稀有资源
	if x%33 == 0 && y%33 == 0 {
		terrain = "mine"
		resource = "iron"
		amount = 100
	}

	if x == 50 && y == 50 {
		terrain = "center"
		resource = ""
		amount = 0
	}

	return
}
