package main

import (
	"log"
	"time"

	"polling-system/internal/config"
	"polling-system/internal/database"
	"polling-system/internal/handlers"
	"polling-system/internal/middleware"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
)

func main() {
	// Load configuration
	cfg := config.Load()

	// Initialize database
	db := database.InitDB(cfg)
	defer database.CloseDB(db)

	// Initialize Redis
	database.InitRedis(cfg)

	// Set Gin mode
	gin.SetMode(cfg.App.Env)

	// Initialize router
	r := gin.Default()

	// Configure CORS
	r.Use(cors.New(cors.Config{
		AllowOrigins:     []string{"*"}, // In production, replace with specific origins
		AllowMethods:     []string{"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"},
		AllowHeaders:     []string{"Origin", "Content-Type", "Accept", "Authorization"},
		ExposeHeaders:    []string{"Content-Length"},
		AllowCredentials: true,
		MaxAge:           12 * time.Hour,
	}))

	// Public routes
	api := r.Group("/api")
	{
		// Auth routes
		auth := api.Group("/auth")
		{
			auth.POST("/signup", handlers.Signup)
			auth.POST("/login", handlers.Login)
			auth.POST("/refresh-token", handlers.RefreshToken)
		}
		
		// Poll routes (public read)
		polls := api.Group("/polls")
		{
			polls.GET("", handlers.GetPolls)
			polls.GET("/:id", handlers.GetPoll)
			polls.GET("/:id/results", handlers.GetPollResults)
		}
	}

	// Protected routes
	protected := api.Group("/")
	protected.Use(middleware.JWTAuth())
	{
		// Auth user routes
		auth := protected.Group("/auth")
		{
			auth.GET("/profile", handlers.GetProfile)
			auth.PUT("/profile", handlers.UpdateProfile)
			auth.POST("/logout", handlers.Logout)
		}

		// Poll management routes
		polls := protected.Group("/polls")
		{
			polls.POST("", handlers.CreatePoll)
			polls.PUT("/:id", handlers.UpdatePoll)
			polls.DELETE("/:id", handlers.DeletePoll)
			// polls.POST("/:id/vote", handlers.CastVote) // Assuming Vote handler exists, likely in vote.go
		}
	}

	// Start server
	log.Printf("Server starting on port %s", cfg.App.Port)
	if err := r.Run(":" + cfg.App.Port); err != nil {
		log.Fatalf("Failed to start server: %v", err)
	}
}
