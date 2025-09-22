package models

import (
	"crypto/rand"
	"crypto/sha256"
	"fmt"
	"time"

	"gorm.io/gorm"
)

type Session struct {
	ID           uint      `json:"id" gorm:"primaryKey"`
	UserID       uint      `json:"user_id" gorm:"not null"`
	User         *User     `json:"user,omitempty" gorm:"foreignKey:UserID"`
	TokenHash    string    `json:"-" gorm:"uniqueIndex;not null;size:64"` // Don't serialize token hash
	RefreshToken string    `json:"-" gorm:"size:64"`                      // Don't serialize refresh token
	DeviceInfo   string    `json:"device_info" gorm:"type:text"`
	IPAddress    string    `json:"-" gorm:"size:45"` // Don't serialize IP
	UserAgent    string    `json:"-" gorm:"type:text"`
	IsActive     bool      `json:"is_active" gorm:"default:true"`
	ExpiresAt    time.Time `json:"expires_at" gorm:"not null"`
	CreatedAt    time.Time `json:"created_at"`
	UpdatedAt    time.Time `json:"updated_at"`
}

// Session creation request
type SessionCreateRequest struct {
	UserID     uint   `json:"user_id"`
	DeviceInfo string `json:"device_info"`
	IPAddress  string `json:"ip_address"`
	UserAgent  string `json:"user_agent"`
}

// Session response
type SessionResponse struct {
	ID        uint      `json:"id"`
	UserID    uint      `json:"user_id"`
	DeviceInfo string   `json:"device_info"`
	IsActive  bool      `json:"is_active"`
	ExpiresAt time.Time `json:"expires_at"`
	CreatedAt time.Time `json:"created_at"`
}

// Token pair response
type TokenPair struct {
	AccessToken  string `json:"access_token"`
	RefreshToken string `json:"refresh_token"`
	TokenType    string `json:"token_type"`
	ExpiresIn    int64  `json:"expires_in"`
}

// Refresh token request
type RefreshTokenRequest struct {
	RefreshToken string `json:"refresh_token" binding:"required"`
}

// Generate a secure refresh token
func GenerateRefreshToken() (string, error) {
	bytes := make([]byte, 32)
	if _, err := rand.Read(bytes); err != nil {
		return "", err
	}
	return fmt.Sprintf("%x", bytes), nil
}

// Hash token for storage
func HashToken(token string) string {
	hash := sha256.Sum256([]byte(token))
	return fmt.Sprintf("%x", hash)
}

// Create new session
func NewSession(userID uint, deviceInfo, ipAddress, userAgent string) (*Session, error) {
	refreshToken, err := GenerateRefreshToken()
	if err != nil {
		return nil, err
	}

	session := &Session{
		UserID:     userID,
		TokenHash:  HashToken(refreshToken),
		RefreshToken: refreshToken,
		DeviceInfo: deviceInfo,
		IPAddress:  ipAddress,
		UserAgent:  userAgent,
		IsActive:   true,
		ExpiresAt:  time.Now().Add(24 * 7 * time.Hour), // 7 days
	}

	return session, nil
}

// BeforeCreate hook to hash IP address
func (s *Session) BeforeCreate(tx *gorm.DB) error {
	if s.IPAddress != "" {
		s.IPAddress = HashIP(s.IPAddress)
	}
	return nil
}

// IsExpired checks if the session has expired
func (s *Session) IsExpired() bool {
	return time.Now().After(s.ExpiresAt)
}

// IsValid checks if the session is valid
func (s *Session) IsValid() bool {
	return s.IsActive && !s.IsExpired()
}