package services

import (
	"errors"
	"fmt"
	"polling-system/internal/database"
	"polling-system/internal/models"
	"time"

	"gorm.io/gorm"
)

type PollService struct {
	db *gorm.DB
}

func NewPollService() *PollService {
	return &PollService{
		db: database.GetDB(),
	}
}

// CreatePoll creates a new poll
func (s *PollService) CreatePoll(req models.PollCreateRequest, userID uint) (*models.Poll, error) {
	// Validate poll options
	if len(req.Options) < 2 {
		return nil, errors.New("poll must have at least 2 options")
	}

	// Validate each option
	for i, option := range req.Options {
		if option.Text == "" {
			return nil, errors.New("poll option text cannot be empty")
		}
		// Set default option ID if not provided
		if option.ID == "" {
			option.ID = generateOptionID(i)
		}
		req.Options[i] = option
	}

	// Set expiration time if provided
	var expiresAt *time.Time
	if req.ExpiresAt != nil {
		expiresAt = req.ExpiresAt
	}

	// Create poll
	poll := models.Poll{
		Title:              req.Title,
		Description:        req.Description,
		Options:            req.Options,
		CreatedBy:          userID,
		IsActive:           true,
		IsAnonymous:        req.IsAnonymous,
		AllowMultipleVotes: req.AllowMultipleVotes,
		ExpiresAt:          expiresAt,
		TotalVotes:         0,
	}

	if err := s.db.Create(&poll).Error; err != nil {
		return nil, err
	}

	return &poll, nil
}

// GetPolls retrieves polls with pagination
func (s *PollService) GetPolls(page, limit int, userID *uint) ([]models.PollResponse, int64, error) {
	var polls []models.Poll
	var total int64

	query := s.db.Model(&models.Poll{}).Where("is_active = ?", true)

	// If userID is provided, get only user's polls
	if userID != nil {
		query = query.Where("created_by = ?", *userID)
	}

	// Count total
	query.Count(&total)

	// Apply pagination
	offset := (page - 1) * limit
	if err := query.Preload("CreatedByUser").
		Order("created_at DESC").
		Limit(limit).
		Offset(offset).
		Find(&polls).Error; err != nil {
		return nil, 0, err
	}

	// Convert to response format
	var pollResponses []models.PollResponse
	for _, poll := range polls {
		pollResponses = append(pollResponses, s.ConvertPollToResponse(&poll))
	}

	return pollResponses, total, nil
}

// GetPoll retrieves a single poll by ID
func (s *PollService) GetPoll(pollID uint, userID *uint) (*models.PollResponse, error) {
	var poll models.Poll

	query := s.db.Preload("CreatedByUser").Where("id = ?", pollID)

	if err := query.First(&poll).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, errors.New("poll not found")
		}
		return nil, err
	}

	// Check if poll is active (unless user is the creator)
	if !poll.IsActive && (userID == nil || *userID != poll.CreatedBy) {
		return nil, errors.New("poll not found")
	}

	pollResponse := s.ConvertPollToResponse(&poll)
	return &pollResponse, nil
}

// UpdatePoll updates an existing poll
func (s *PollService) UpdatePoll(pollID uint, req models.PollUpdateRequest, userID uint) (*models.PollResponse, error) {
	var poll models.Poll

	// Check if poll exists and user is the creator
	if err := s.db.Where("id = ? AND created_by = ?", pollID, userID).First(&poll).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, errors.New("poll not found")
		}
		return nil, err
	}

	// Update fields if provided
	if req.Title != "" {
		poll.Title = req.Title
	}
	if req.Description != "" {
		poll.Description = req.Description
	}
	if req.Options != nil && len(req.Options) >= 2 {
		// Validate options
		for i, option := range req.Options {
			if option.Text == "" {
				return nil, errors.New("poll option text cannot be empty")
			}
			if option.ID == "" {
				option.ID = generateOptionID(i)
			}
			req.Options[i] = option
		}
		poll.Options = req.Options
	}
	if req.IsActive != nil {
		poll.IsActive = *req.IsActive
	}
	if req.IsAnonymous != nil {
		poll.IsAnonymous = *req.IsAnonymous
	}
	if req.AllowMultipleVotes != nil {
		poll.AllowMultipleVotes = *req.AllowMultipleVotes
	}
	if req.ExpiresAt != nil {
		poll.ExpiresAt = req.ExpiresAt
	}

	if err := s.db.Save(&poll).Error; err != nil {
		return nil, err
	}

	pollResponse := s.ConvertPollToResponse(&poll)
	return &pollResponse, nil
}

// DeletePoll soft deletes a poll
func (s *PollService) DeletePoll(pollID uint, userID uint) error {
	var poll models.Poll

	// Check if poll exists and user is the creator
	if err := s.db.Where("id = ? AND created_by = ?", pollID, userID).First(&poll).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return errors.New("poll not found")
		}
		return err
	}

	// Soft delete
	return s.db.Delete(&poll).Error
}

// GetPollResults retrieves poll results with vote counts
func (s *PollService) GetPollResults(pollID uint, userID *uint) (*models.PollResults, error) {
	poll, err := s.GetPoll(pollID, userID)
	if err != nil {
		return nil, err
	}

	// Get vote counts for each option
	var results []models.OptionResult
	for _, option := range poll.Options {
		var count int64
		s.db.Model(&models.Vote{}).Where("poll_id = ? AND option_id = ?", pollID, option.ID).Count(&count)

		percentage := 0.0
		if poll.TotalVotes > 0 {
			percentage = float64(count) / float64(poll.TotalVotes) * 100
		}

		results = append(results, models.OptionResult{
			OptionID:   option.ID,
			Text:       option.Text,
			Votes:      count,
			Percentage: percentage,
		})
	}

	return &models.PollResults{
		PollID:      poll.ID,
		Title:       poll.Title,
		TotalVotes:  poll.TotalVotes,
		Results:     results,
		LastUpdated: time.Now(),
	}, nil
}

// ConvertPollToResponse converts a Poll model to PollResponse
func (s *PollService) ConvertPollToResponse(poll *models.Poll) models.PollResponse {
	return models.PollResponse{
		ID:                 poll.ID,
		Title:              poll.Title,
		Description:        poll.Description,
		Options:            poll.Options,
		CreatedBy:          poll.CreatedBy,
		CreatedByUser:      poll.CreatedByUser,
		IsActive:           poll.IsActive,
		IsAnonymous:        poll.IsAnonymous,
		AllowMultipleVotes: poll.AllowMultipleVotes,
		ExpiresAt:          poll.ExpiresAt,
		TotalVotes:         poll.TotalVotes,
		CreatedAt:          poll.CreatedAt,
		UpdatedAt:          poll.UpdatedAt,
	}
}

// generateOptionID generates a unique ID for poll options
func generateOptionID(index int) string {
	return fmt.Sprintf("option_%d", index+1)
}