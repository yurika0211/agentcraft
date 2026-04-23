package api

import (
	"encoding/json"
	"log"
	"sync"

	"github.com/gorilla/websocket"
	"github.com/gin-gonic/gin"
)

// Hub 维护所有活跃的 WebSocket 连接
type Hub struct {
	clients    map[*Client]bool
	broadcast  chan []byte
	register   chan *Client
	unregister chan *Client
	mu         sync.RWMutex
}

// Client 代表一个 WebSocket 客户端
type Client struct {
	hub      *Hub
	conn     *websocket.Conn
	send     chan []byte
	agentID  string
}

// Message WebSocket 消息
type Message struct {
	Type    string      `json:"type"`
	Payload interface{} `json:"payload"`
}

// NewHub 创建新的 Hub
func NewHub() *Hub {
	return &Hub{
		clients:    make(map[*Client]bool),
		broadcast:  make(chan []byte),
		register:   make(chan *Client),
		unregister: make(chan *Client),
	}
}

// Run 运行 Hub
func (h *Hub) Run() {
	for {
		select {
		case client := <-h.register:
			h.mu.Lock()
			h.clients[client] = true
			h.mu.Unlock()
			log.Printf("Client connected: %s", client.agentID)

		case client := <-h.unregister:
			h.mu.Lock()
			if _, ok := h.clients[client]; ok {
				delete(h.clients, client)
				close(client.send)
			}
			h.mu.Unlock()
			log.Printf("Client disconnected: %s", client.agentID)

		case message := <-h.broadcast:
			h.mu.RLock()
			for client := range h.clients {
				select {
				case client.send <- message:
				default:
					close(client.send)
					delete(h.clients, client)
				}
			}
			h.mu.RUnlock()
		}
	}
}

// Broadcast 广播消息到所有客户端
func (h *Hub) Broadcast(message Message) {
	data, err := json.Marshal(message)
	if err != nil {
		log.Printf("Failed to marshal message: %v", err)
		return
	}
	h.broadcast <- data
}

// BroadcastToAgent 发送消息到特定 Agent
func (h *Hub) BroadcastToAgent(agentID string, message Message) {
	data, err := json.Marshal(message)
	if err != nil {
		log.Printf("Failed to marshal message: %v", err)
		return
	}

	h.mu.RLock()
	defer h.mu.RUnlock()

	for client := range h.clients {
		if client.agentID == agentID {
			select {
			case client.send <- data:
			default:
				// Client buffer full, skip
			}
		}
	}
}

// HandleWebSocket 处理 WebSocket 连接
func HandleWebSocket(c *gin.Context) {
	conn, err := (&websocket.Upgrader{
		CheckOrigin: func(r *gin.Context) bool {
			return true // 允许所有来源，生产环境需要限制
		},
	}).Upgrade(c.Writer, c.Request, nil)
	
	if err != nil {
		log.Printf("Failed to upgrade connection: %v", err)
		return
	}

	client := &Client{
		hub:      hub,
		conn:     conn,
		send:     make(chan []byte, 256),
		agentID:  c.Query("agent_id"),
	}

	client.hub.register <- client

	// 发送欢迎消息
	welcomeMsg := Message{
		Type: "welcome",
		Payload: gin.H{
			"message": "Connected to AgentCraft",
			"agent_id": client.agentID,
		},
	}
	data, _ := json.Marshal(welcomeMsg)
	client.send <- data

	go client.writePump()
	go client.readPump()
}

// writePump 向客户端发送消息
func (c *Client) writePump() {
	defer func() {
		c.conn.Close()
	}()

	for {
		select {
		case message, ok := <-c.send:
			if !ok {
				c.conn.WriteMessage(websocket.CloseMessage, []byte{})
				return
			}

			w, err := c.conn.NextWriter(websocket.TextMessage)
			if err != nil {
				return
			}
			w.Write(message)

			if err := w.Close(); err != nil {
				return
			}
		}
	}
}

// readPump 从客户端读取消息
func (c *Client) readPump() {
	defer func() {
		c.hub.unregister <- c
		c.conn.Close()
	}()

	for {
		_, message, err := c.conn.ReadMessage()
		if err != nil {
			if websocket.IsUnexpectedCloseError(err, websocket.CloseGoingAway, websocket.CloseAbnormalClosure) {
				log.Printf("WebSocket error: %v", err)
			}
			break
		}

		// 处理接收到的消息
		var msg Message
		if err := json.Unmarshal(message, &msg); err != nil {
			log.Printf("Failed to parse message: %v", err)
			continue
		}

		// 根据消息类型处理
		c.handleMessage(msg)
	}
}

// handleMessage 处理客户端消息
func (c *Client) handleMessage(msg Message) {
	log.Printf("Received message from %s: %s", c.agentID, msg.Type)

	// 广播到所有客户端（除了自己）
	msg.Payload.(map[string]interface{})["from"] = c.agentID
	data, _ := json.Marshal(msg)
	
	c.hub.mu.RLock()
	defer c.hub.mu.RUnlock()
	
	for client := range c.hub.clients {
		if client != c {
			select {
			case client.send <- data:
			default:
			}
		}
	}
}
