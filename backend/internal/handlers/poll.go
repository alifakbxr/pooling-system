package handlers

import (
	"net/http"
	"polling-system/internal/models"
	"polling-system/internal/services"
	"strconv"

	"github.com/gin-gonic/gin"
)

// Poll handlers
var pollService = services.NewPollService()

// GetPolls retrieves all polls with pagination
func GetPolls(c *gin.Context) {
	// Parse query parameters
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	limit, _ := strconv.Atoi(c.DefaultQuery("limit", "10"))

	if page < 1 {
		page = 1
	}
	if limit < 1 || limit > 100 {
		limit = 10
	}

	// Get user ID from context (optional)
	userID, exists := c.Get("user_id")
	var userIDPtr *uint
	if exists {
		if id, ok := userID.(uint); ok {
			userIDPtr = &id
		}
	}

	// Get polls
	polls, total, err := pollService.GetPolls(page, limit, userIDPtr)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to retrieve polls"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"polls": polls,
		"pagination": gin.H{
			"page":  page,
			"limit": limit,
			"total": total,
			"pages": (total + int64(limit) - 1) / int64(limit),
		},
	})
}

// CreatePoll creates a new poll
func CreatePoll(c *gin.Context) {
	var req models.PollCreateRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Validate input
	if req.Title == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Poll title is required"})
		return
	}

	// Get user ID from context
	userID, exists := c.Get("user_id")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "User not found in context"})
		return
	}

	userIDUint, ok := userID.(uint)
	if !ok {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Invalid user ID"})
		return
	}

	// Create poll
	poll, err := pollService.CreatePoll(req, userIDUint)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	pollResponse := pollService.ConvertPollToResponse(poll)
	c.JSON(http.StatusCreated, gin.H{
		"poll": pollResponse,
	})
}

// GetPoll retrieves a single poll by ID
func GetPoll(c *gin.Context) {
	// Parse poll ID
	pollIDStr := c.Param("id")
	pollID, err := strconv.ParseUint(pollIDStr, 10, 32)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid poll ID"})
		return
	}

	// Get user ID from context (optional)
	userID, exists := c.Get("user_id")
	var userIDPtr *uint
	if exists {
		if id, ok := userID.(uint); ok {
			userIDPtr = &id
		}
	}

	// Get poll
	poll, err := pollService.GetPoll(uint(pollID), userIDPtr)
	if err != nil {
		if err.Error() == "poll not found" {
			c.JSON(http.StatusNotFound, gin.H{"error": "Poll not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to retrieve poll"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"poll": poll,
	})
}

// UpdatePoll updates an existing poll
func UpdatePoll(c *gin.Context) {
	// Parse poll ID
	pollIDStr := c.Param("id")
	pollID, err := strconv.ParseUint(pollIDStr, 10, 32)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid poll ID"})
		return
	}

	var req models.PollUpdateRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Get user ID from context
	userID, exists := c.Get("user_id")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "User not found in context"})
		return
	}

	userIDUint, ok := userID.(uint)
	if !ok {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Invalid user ID"})
		return
	}

	// Update poll
	poll, err := pollService.UpdatePoll(uint(pollID), req, userIDUint)
	if err != nil {
		if err.Error() == "poll not found" {
			c.JSON(http.StatusNotFound, gin.H{"error": "Poll not found"})
			return
		}
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"poll": poll,
	})
}

// DeletePoll deletes a poll
func DeletePoll(c *gin.Context) {
	// Parse poll ID
	pollIDStr := c.Param("id")
	pollID, err := strconv.ParseUint(pollIDStr, 10, 32)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid poll ID"})
		return
	}

	// Get user ID from context
	userID, exists := c.Get("user_id")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "User not found in context"})
		return
	}

	userIDUint, ok := userID.(uint)
	if !ok {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Invalid user ID"})
		return
	}

	// Delete poll
	if err := pollService.DeletePoll(uint(pollID), userIDUint); err != nil {
		if err.Error() == "poll not found" {
			c.JSON(http.StatusNotFound, gin.H{"error": "Poll not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete poll"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message": "Poll deleted successfully",
	})
}

// GetPollResults retrieves poll results
func GetPollResults(c *gin.Context) {
	// Parse poll ID
	pollIDStr := c.Param("id")
	pollID, err := strconv.ParseUint(pollIDStr, 10, 32)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid poll ID"})
		return
	}

	// Get user ID from context (optional)
	userID, exists := c.Get("user_id")
	var userIDPtr *uint
	if exists {
		if id, ok := userID.(uint); ok {
			userIDPtr = &id
		}
	}

	// Get poll results
	results, err := pollService.GetPollResults(uint(pollID), userIDPtr)
	if err != nil {
		if err.Error() == "poll not found" {
			c.JSON(http.StatusNotFound, gin.H{"error": "Poll not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to retrieve poll results"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"results": results,
	})
}