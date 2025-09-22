package models

import (
	"encoding/json"
	"time"
)

type Poll struct {
	ID          uint      `json:"id" gorm:"primaryKey"`
	Title       string    `json:"title" gorm:"not null;size:255"`
	Description string    `json:"description" gorm:"type:text"`
	Options     PollOptions `json:"options" gorm:"type:jsonb;not null"`
	CreatedBy   uint      `json:"created_by" gorm:"not null"`
	CreatedByUser *User    `json:"created_by_user,omitempty" gorm:"foreignKey:CreatedBy"`
	IsActive    bool      `json:"is_active" gorm:"default:true"`
	IsAnonymous bool      `json:"is_anonymous" gorm:"default:false"`
	AllowMultipleVotes bool `json:"allow_multiple_votes" gorm:"default:false"`
	ExpiresAt   *time.Time `json:"expires_at"`
	TotalVotes  int64     `json:"total_votes" gorm:"default:0"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
}

// PollOptions represents the voting options as JSON
type PollOptions []PollOption

type PollOption struct {
	ID    string `json:"id"`
	Text  string `json:"text"`
	Color string `json:"color,omitempty"`
}

// Poll creation request
type PollCreateRequest struct {
	Title       string      `json:"title" binding:"required,max=255"`
	Description string      `json:"description" binding:"max=2000"`
	Options     PollOptions `json:"options" binding:"required,min=2,dive"`
	IsAnonymous bool        `json:"is_anonymous"`
	AllowMultipleVotes bool `json:"allow_multiple_votes"`
	ExpiresAt   *time.Time  `json:"expires_at"`
}

// Poll update request
type PollUpdateRequest struct {
	Title       string      `json:"title" binding:"max=255"`
	Description string      `json:"description" binding:"max=2000"`
	Options     PollOptions `json:"options" binding:"min=2,dive"`
	IsActive    *bool       `json:"is_active"`
	IsAnonymous *bool       `json:"is_anonymous"`
	AllowMultipleVotes *bool `json:"allow_multiple_votes"`
	ExpiresAt   *time.Time  `json:"expires_at"`
}

// Poll response
type PollResponse struct {
	ID          uint        `json:"id"`
	Title       string      `json:"title"`
	Description string      `json:"description"`
	Options     PollOptions `json:"options"`
	CreatedBy   uint        `json:"created_by"`
	CreatedByUser *User     `json:"created_by_user,omitempty"`
	IsActive    bool        `json:"is_active"`
	IsAnonymous bool        `json:"is_anonymous"`
	AllowMultipleVotes bool `json:"allow_multiple_votes"`
	ExpiresAt   *time.Time  `json:"expires_at"`
	TotalVotes  int64       `json:"total_votes"`
	CreatedAt   time.Time   `json:"created_at"`
	UpdatedAt   time.Time   `json:"updated_at"`
}

// Poll results with vote counts
type PollResults struct {
	PollID      uint                 `json:"poll_id"`
	Title       string               `json:"title"`
	TotalVotes  int64                `json:"total_votes"`
	Results     []OptionResult       `json:"results"`
	LastUpdated time.Time            `json:"last_updated"`
}

type OptionResult struct {
	OptionID string `json:"option_id"`
	Text     string `json:"text"`
	Votes    int64  `json:"votes"`
	Percentage float64 `json:"percentage"`
}

// Custom JSON marshaling for PollOptions
func (po PollOptions) MarshalJSON() ([]byte, error) {
	return json.Marshal([]PollOption(po))
}

func (po *PollOptions) UnmarshalJSON(data []byte) error {
	var options []PollOption
	if err := json.Unmarshal(data, &options); err != nil {
		return err
	}
	*po = PollOptions(options)
	return nil
}