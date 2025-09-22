package models

import (
	"crypto/sha256"
	"fmt"
	"time"

	"gorm.io/gorm"
)

type Vote struct {
	ID        uint      `json:"id" gorm:"primaryKey"`
	PollID    uint      `json:"poll_id" gorm:"not null"`
	Poll      *Poll     `json:"poll,omitempty" gorm:"foreignKey:PollID"`
	UserID    uint      `json:"user_id" gorm:"not null"`
	User      *User     `json:"user,omitempty" gorm:"foreignKey:UserID"`
	OptionID  string    `json:"option_id" gorm:"not null;size:100"`
	IPAddress string    `json:"-" gorm:"size:45"` // Don't serialize IP
	UserAgent string    `json:"-" gorm:"type:text"`
	Timestamp time.Time `json:"timestamp"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

// Vote submission request
type VoteRequest struct {
	OptionID string `json:"option_id" binding:"required"`
}

// Vote response
type VoteResponse struct {
	ID        uint      `json:"id"`
	PollID    uint      `json:"poll_id"`
	OptionID  string    `json:"option_id"`
	Timestamp time.Time `json:"timestamp"`
	CreatedAt time.Time `json:"created_at"`
}

// IP hash for fraud prevention
type IPHash [32]byte

// Hash IP address for storage
func HashIP(ip string) string {
	hash := sha256.Sum256([]byte(ip))
	return fmt.Sprintf("%x", hash)
}

// BeforeCreate hook to hash IP address
func (v *Vote) BeforeCreate(tx *gorm.DB) error {
	if v.IPAddress != "" {
		v.IPAddress = HashIP(v.IPAddress)
	}
	return nil
}

// Vote validation methods
func (v *Vote) IsValid() bool {
	return v.PollID > 0 && v.UserID > 0 && v.OptionID != ""
}

func (v *Vote) CanVote(poll *Poll) bool {
	if poll == nil {
		return false
	}

	// Check if poll is active
	if !poll.IsActive {
		return false
	}

	// Check if poll has expired
	if poll.ExpiresAt != nil && time.Now().After(*poll.ExpiresAt) {
		return false
	}

	// Check if option exists in poll
	for _, option := range poll.Options {
		if option.ID == v.OptionID {
			return true
		}
	}

	return false
}