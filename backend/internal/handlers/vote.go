package handlers

import (
	"net/http"
	"polling-system/internal/database"
	"polling-system/internal/models"
	"polling-system/internal/services"
	"polling-system/internal/websocket"
	"strconv"

	"github.com/gin-gonic/gin"
)

// Vote handlers
var voteService = services.NewVoteService(websocket.NewHub())

// SubmitVote handles vote submission
func SubmitVote(c *gin.Context) {
	// Parse poll ID from URL
	pollIDStr := c.Param("id")
	pollID, err := strconv.ParseUint(pollIDStr, 10, 32)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid poll ID"})
		return
	}

	var req models.VoteRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Validate input
	if req.OptionID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Vote option is required"})
		return
	}

	// Get user ID from context (optional for anonymous voting)
	userID, exists := c.Get("user_id")
	var userIDUint uint = 0
	if exists {
		if id, ok := userID.(uint); ok {
			userIDUint = id
		}
	}

	// Get client information
	clientIP := c.ClientIP()
	userAgent := c.GetHeader("User-Agent")

	// Submit vote
	vote, err := voteService.SubmitVote(req, uint(pollID), userIDUint, clientIP, userAgent)
	if err != nil {
		// Handle specific error types
		if err.Error() == "poll not found" {
			c.JSON(http.StatusNotFound, gin.H{"error": "Poll not found"})
			return
		}
		if err.Error() == "poll is not active" {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Poll is not active"})
			return
		}
		if err.Error() == "poll has expired" {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Poll has expired"})
			return
		}
		if err.Error() == "invalid vote option" {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid vote option"})
			return
		}
		if err.Error() == "you have already voted in this poll" ||
		   err.Error() == "you have already voted for this option" {
			c.JSON(http.StatusConflict, gin.H{"error": err.Error()})
			return
		}
		if err.Error() == "rate limit exceeded - too many votes" {
			c.JSON(http.StatusTooManyRequests, gin.H{"error": err.Error()})
			return
		}
		if err.Error() == "suspicious voting activity detected" {
			c.JSON(http.StatusForbidden, gin.H{"error": err.Error()})
			return
		}

		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to submit vote"})
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"message": "Vote submitted successfully",
		"vote": models.VoteResponse{
			ID:        vote.ID,
			PollID:    vote.PollID,
			OptionID:  vote.OptionID,
			Timestamp: vote.Timestamp,
			CreatedAt: vote.CreatedAt,
		},
	})
}

// GetVoteHistory retrieves user's vote history
func GetVoteHistory(c *gin.Context) {
	userID, exists := c.Get("user_id")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "User not authenticated"})
		return
	}

	userIDUint, ok := userID.(uint)
	if !ok {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Invalid user ID"})
		return
	}

	// Parse query parameters
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	limit, _ := strconv.Atoi(c.DefaultQuery("limit", "10"))

	if page < 1 {
		page = 1
	}
	if limit < 1 || limit > 100 {
		limit = 10
	}

	db := database.GetDB()
	var votes []models.Vote
	var total int64

	// Get user's votes with pagination
	query := db.Model(&models.Vote{}).Where("user_id = ?", userIDUint)
	query.Count(&total)

	offset := (page - 1) * limit
	if err := query.Preload("Poll").
		Order("created_at DESC").
		Limit(limit).
		Offset(offset).
		Find(&votes).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to retrieve vote history"})
		return
	}

	// Convert to response format
	var voteResponses []models.VoteResponse
	for _, vote := range votes {
		voteResponses = append(voteResponses, models.VoteResponse{
			ID:        vote.ID,
			PollID:    vote.PollID,
			OptionID:  vote.OptionID,
			Timestamp: vote.Timestamp,
			CreatedAt: vote.CreatedAt,
		})
	}

	c.JSON(http.StatusOK, gin.H{
		"votes": voteResponses,
		"pagination": gin.H{
			"page":  page,
			"limit": limit,
			"total": total,
			"pages": (total + int64(limit) - 1) / int64(limit),
		},
	})
}

// GetUserVoteForPoll retrieves user's vote for a specific poll
func GetUserVoteForPoll(c *gin.Context) {
	userID, exists := c.Get("user_id")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "User not authenticated"})
		return
	}

	userIDUint, ok := userID.(uint)
	if !ok {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Invalid user ID"})
		return
	}

	// Parse poll ID
	pollIDStr := c.Param("id")
	pollID, err := strconv.ParseUint(pollIDStr, 10, 32)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid poll ID"})
		return
	}

	db := database.GetDB()
	var vote models.Vote
	if err := db.Where("poll_id = ? AND user_id = ?", pollID, userIDUint).
		First(&vote).Error; err != nil {
		if err.Error() == "record not found" {
			c.JSON(http.StatusNotFound, gin.H{"error": "Vote not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to retrieve vote"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"vote": models.VoteResponse{
			ID:        vote.ID,
			PollID:    vote.PollID,
			OptionID:  vote.OptionID,
			Timestamp: vote.Timestamp,
			CreatedAt: vote.CreatedAt,
		},
	})
}

// DeleteVote allows users to delete their own vote (if poll allows it)
func DeleteVote(c *gin.Context) {
	userID, exists := c.Get("user_id")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "User not authenticated"})
		return
	}

	userIDUint, ok := userID.(uint)
	if !ok {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Invalid user ID"})
		return
	}

	// Parse poll ID
	pollIDStr := c.Param("id")
	pollID, err := strconv.ParseUint(pollIDStr, 10, 32)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid poll ID"})
		return
	}

	db := database.GetDB()
	var vote models.Vote
	if err := db.Where("poll_id = ? AND user_id = ?", pollID, userIDUint).
		First(&vote).Error; err != nil {
		if err.Error() == "record not found" {
			c.JSON(http.StatusNotFound, gin.H{"error": "Vote not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to retrieve vote"})
		return
	}

	// Delete vote
	if err := db.Delete(&vote).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete vote"})
		return
	}

	// Update poll total votes
	var poll models.Poll
	if err := db.First(&poll, pollID).Error; err == nil {
		poll.TotalVotes--
		db.Save(&poll)
	}

	// Broadcast update
	hub := websocket.NewHub()
	go hub.BroadcastVoteUpdate(uint(pollID), models.PollResults{})

	c.JSON(http.StatusOK, gin.H{
		"message": "Vote deleted successfully",
	})
}