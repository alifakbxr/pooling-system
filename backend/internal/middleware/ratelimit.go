package middleware

import (
	"net/http"
	"sync"
	"time"

	"github.com/gin-gonic/gin"
)

// RateLimiter implements a simple in-memory rate limiter
func RateLimiter() gin.HandlerFunc {
	type client struct {
		count     int64
		lastReset time.Time
	}

	var clients = make(map[string]*client)
	var mu sync.RWMutex

	return func(c *gin.Context) {
		clientIP := c.ClientIP()
		window := 15 * time.Minute // 15-minute window
		maxRequests := int64(100) // 100 requests per window

		mu.Lock()
		defer mu.Unlock()

		// Get or create client
		cl, exists := clients[clientIP]
		if !exists {
			cl = &client{
				count:     0,
				lastReset: time.Now(),
			}
			clients[clientIP] = cl
		}

		// Reset counter if window has passed
		if time.Since(cl.lastReset) > window {
			cl.count = 0
			cl.lastReset = time.Now()
		}

		// Check rate limit
		if cl.count >= maxRequests {
			c.JSON(http.StatusTooManyRequests, gin.H{
				"error": "Rate limit exceeded. Please try again later.",
				"retry_after": int(window.Seconds()),
			})
			c.Abort()
			return
		}

		// Increment counter
		cl.count++

		c.Next()
	}
}