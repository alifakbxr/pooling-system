package websocket

import (
	"encoding/json"
	"log"
	"polling-system/internal/models"
)

// Hub maintains the set of active clients and broadcasts messages to the clients.
type Hub struct {
	// Registered clients.
	clients map[*Client]bool

	// Inbound messages from the clients.
	broadcast chan []byte

	// Register requests from the clients.
	register chan *Client

	// Unregister requests from clients.
	unregister chan *Client

	// Poll-specific client groups
	pollClients map[uint]map[*Client]bool
}

func NewHub() *Hub {
	return &Hub{
		broadcast:   make(chan []byte),
		register:    make(chan *Client),
		unregister:  make(chan *Client),
		clients:     make(map[*Client]bool),
		pollClients: make(map[uint]map[*Client]bool),
	}
}

func (h *Hub) Run() {
	for {
		select {
		case client := <-h.register:
			h.clients[client] = true

			// Add client to poll-specific group if poll ID is set
			if client.pollID != 0 {
				if h.pollClients[client.pollID] == nil {
					h.pollClients[client.pollID] = make(map[*Client]bool)
				}
				h.pollClients[client.pollID][client] = true
			}

		case client := <-h.unregister:
			if _, ok := h.clients[client]; ok {
				delete(h.clients, client)
				close(client.send)
			}

			// Remove client from poll-specific group
			if client.pollID != 0 {
				if h.pollClients[client.pollID] != nil {
					delete(h.pollClients[client.pollID], client)
					// Clean up empty poll group
					if len(h.pollClients[client.pollID]) == 0 {
						delete(h.pollClients, client.pollID)
					}
				}
			}

		case message := <-h.broadcast:
			// Broadcast to all connected clients
			for client := range h.clients {
				select {
				case client.send <- message:
				default:
					close(client.send)
					delete(h.clients, client)
				}
			}
		}
	}
}

// BroadcastToPoll broadcasts a message to all clients subscribed to a specific poll
func (h *Hub) BroadcastToPoll(pollID uint, message interface{}) {
	data, err := json.Marshal(message)
	if err != nil {
		log.Printf("Error marshaling WebSocket message: %v", err)
		return
	}

	// Broadcast to clients subscribed to this poll
	if clients, ok := h.pollClients[pollID]; ok {
		for client := range clients {
			select {
			case client.send <- data:
			default:
				close(client.send)
				delete(clients, client)
			}
		}
	}
}

// BroadcastVoteUpdate broadcasts vote updates to poll subscribers
func (h *Hub) BroadcastVoteUpdate(pollID uint, results models.PollResults) {
	message := map[string]interface{}{
		"type":    "vote_update",
		"poll_id": pollID,
		"data":    results,
	}

	h.BroadcastToPoll(pollID, message)
}

// BroadcastPollUpdate broadcasts poll updates to poll subscribers
func (h *Hub) BroadcastPollUpdate(pollID uint, poll models.PollResponse) {
	message := map[string]interface{}{
		"type":    "poll_update",
		"poll_id": pollID,
		"data":    poll,
	}

	h.BroadcastToPoll(pollID, message)
}

// BroadcastSystemMessage broadcasts system-wide messages
func (h *Hub) BroadcastSystemMessage(messageType string, data interface{}) {
	message := map[string]interface{}{
		"type": messageType,
		"data": data,
	}

	messageBytes, err := json.Marshal(message)
	if err != nil {
		log.Printf("Error marshaling system message: %v", err)
		return
	}

	h.broadcast <- messageBytes
}

// GetClientCount returns the total number of connected clients
func (h *Hub) GetClientCount() int {
	return len(h.clients)
}

// GetPollClientCount returns the number of clients subscribed to a specific poll
func (h *Hub) GetPollClientCount(pollID uint) int {
	if clients, ok := h.pollClients[pollID]; ok {
		return len(clients)
	}
	return 0
}

// GetStats returns hub statistics
func (h *Hub) GetStats() map[string]interface{} {
	stats := make(map[string]interface{})
	stats["total_clients"] = len(h.clients)
	stats["polls_tracked"] = len(h.pollClients)

	pollStats := make(map[uint]int)
	for pollID, clients := range h.pollClients {
		pollStats[pollID] = len(clients)
	}
	stats["poll_clients"] = pollStats

	return stats
}