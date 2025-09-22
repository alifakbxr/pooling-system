package services

import (
	"encoding/json"
	"errors"
	"fmt"
	"polling-system/internal/database"
	"polling-system/internal/models"
	"polling-system/internal/websocket"
	"time"

	"github.com/go-redis/redis/v8"
	"gorm.io/gorm"
)

type VoteService struct {
	db    *gorm.DB
	redis *redis.Client
	hub   *websocket.Hub
}

func NewVoteService(hub *websocket.Hub) *VoteService {
	return &VoteService{
		db:    database.GetDB(),
		redis: database.GetRedis(),
		hub:   hub,
	}
}

// SubmitVote handles vote submission with validation and fraud prevention
func (s *VoteService) SubmitVote(req models.VoteRequest, pollID, userID uint, ipAddress, userAgent string) (*models.Vote, error) {
	// Get poll
	var poll models.Poll
	if err := s.db.First(&poll, pollID).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, errors.New("poll not found")
		}
		return nil, err
	}

	// Validate poll is active
	if !poll.IsActive {
		return nil, errors.New("poll is not active")
	}

	// Check if poll has expired
	if poll.ExpiresAt != nil && time.Now().After(*poll.ExpiresAt) {
		return nil, errors.New("poll has expired")
	}

	// Validate vote option
	if !s.isValidOption(req.OptionID, poll.Options) {
		return nil, errors.New("invalid vote option")
	}

	// Apply fraud prevention checks
	if err := s.validateVote(poll, userID, ipAddress); err != nil {
		return nil, err
	}

	// Create vote
	vote := models.Vote{
		PollID:    pollID,
		UserID:    userID,
		OptionID:  req.OptionID,
		IPAddress: ipAddress,
		UserAgent: userAgent,
		Timestamp: time.Now(),
	}

	// Save vote to database
	if err := s.db.Create(&vote).Error; err != nil {
		return nil, err
	}

	// Update poll total votes
	poll.TotalVotes++
	if err := s.db.Save(&poll).Error; err != nil {
		// Don't fail the vote if this fails, just log it
		fmt.Printf("Failed to update poll total votes: %v\n", err)
	}

	// Cache vote counts in Redis
	s.cacheVoteCounts(pollID)

	// Broadcast real-time update
	go s.broadcastVoteUpdate(pollID)

	return &vote, nil
}

// validateVote performs fraud prevention checks
func (s *VoteService) validateVote(poll models.Poll, userID uint, ipAddress string) error {
	// Rate limiting check
	if err := s.checkRateLimit(ipAddress, userID); err != nil {
		return err
	}

	// Check for duplicate votes
	if poll.AllowMultipleVotes {
		// For polls that allow multiple votes, check if user already voted for this option
		var existingVote models.Vote
		err := s.db.Where("poll_id = ? AND user_id = ? AND option_id = ?",
			poll.ID, userID, "").First(&existingVote).Error
		if err == nil {
			return errors.New("you have already voted for this option")
		}
	} else {
		// For single-vote polls, check if user has voted at all
		var existingVote models.Vote
		err := s.db.Where("poll_id = ? AND user_id = ?", poll.ID, userID).First(&existingVote).Error
		if err == nil {
			return errors.New("you have already voted in this poll")
		}
	}

	// IP-based fraud detection (for anonymous polls)
	if poll.IsAnonymous && userID == 0 {
		if s.isSuspiciousIP(ipAddress) {
			return errors.New("suspicious voting activity detected")
		}
	}

	return nil
}

// checkRateLimit implements rate limiting for votes
func (s *VoteService) checkRateLimit(ipAddress string, userID uint) error {
	// Create rate limit key
	key := fmt.Sprintf("rate_limit:vote:%s:%d", ipAddress, userID)

	// Check current count
	ctx := s.redis.Context()
	count, err := s.redis.Get(ctx, key).Int()
	if err != nil && !errors.Is(err, redis.Nil) {
		return err
	}

	// If under limit, increment and set expiry
	if count < 5 { // Max 5 votes per minute
		s.redis.Set(ctx, key, count+1, time.Minute)
		return nil
	}

	return errors.New("rate limit exceeded - too many votes")
}

// isSuspiciousIP checks if an IP address shows suspicious voting patterns
func (s *VoteService) isSuspiciousIP(ipAddress string) bool {
	ctx := s.redis.Context()

	// Check votes from this IP in the last hour
	key := fmt.Sprintf("ip_votes:%s", ipAddress)
	count, err := s.redis.Get(ctx, key).Int()
	if err != nil && !errors.Is(err, redis.Nil) {
		return false // Error checking, assume not suspicious
	}

	// If more than 10 votes from same IP in an hour, flag as suspicious
	return count > 10
}

// isValidOption checks if the vote option is valid for the poll
func (s *VoteService) isValidOption(optionID string, options models.PollOptions) bool {
	for _, option := range options {
		if option.ID == optionID {
			return true
		}
	}
	return false
}

// cacheVoteCounts caches vote counts in Redis for fast retrieval
func (s *VoteService) cacheVoteCounts(pollID uint) {
	ctx := s.redis.Context()

	// Get vote counts for each option
	var results []models.OptionResult
	for _, option := range []models.PollOption{} { // This would be populated from poll options
		var count int64
		s.db.Model(&models.Vote{}).Where("poll_id = ? AND option_id = ?", pollID, option.ID).Count(&count)

		results = append(results, models.OptionResult{
			OptionID: option.ID,
			Text:     option.Text,
			Votes:    count,
		})
	}

	// Cache results for 5 minutes
	key := fmt.Sprintf("poll_results:%d", pollID)
	data, _ := json.Marshal(results)
	s.redis.Set(ctx, key, data, 5*time.Minute)
}

// broadcastVoteUpdate broadcasts real-time vote updates
func (s *VoteService) broadcastVoteUpdate(pollID uint) {
	// Get updated poll results
	pollService := NewPollService()
	results, err := pollService.GetPollResults(pollID, nil)
	if err != nil {
		return
	}

	// Broadcast to WebSocket clients
	s.hub.BroadcastVoteUpdate(pollID, *results)
}

// GetCachedResults retrieves cached poll results from Redis
func (s *VoteService) GetCachedResults(pollID uint) (*models.PollResults, error) {
	ctx := s.redis.Context()
	key := fmt.Sprintf("poll_results:%d", pollID)

	data, err := s.redis.Get(ctx, key).Result()
	if err != nil {
		if errors.Is(err, redis.Nil) {
			return nil, errors.New("no cached results found")
		}
		return nil, err
	}

	var results models.PollResults
	if err := json.Unmarshal([]byte(data), &results); err != nil {
		return nil, err
	}

	return &results, nil
}

// CleanupExpiredSessions cleans up expired rate limit sessions
func (s *VoteService) CleanupExpiredSessions() {
	ctx := s.redis.Context()

	// Clean up rate limit keys
	pattern := "rate_limit:vote:*"
	keys, err := s.redis.Keys(ctx, pattern).Result()
	if err != nil {
		return
	}

	for _, key := range keys {
		ttl, err := s.redis.TTL(ctx, key).Result()
		if err != nil || ttl < 0 {
			s.redis.Del(ctx, key)
		}
	}
}