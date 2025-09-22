package services

import (
	"errors"
	"polling-system/internal/config"
	"polling-system/internal/database"
	"polling-system/internal/models"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"golang.org/x/crypto/bcrypt"
	"gorm.io/gorm"
)

type AuthService struct {
	db  *gorm.DB
	cfg *config.Config
}

func NewAuthService() *AuthService {
	return &AuthService{
		db:  database.GetDB(),
		cfg: config.Load(),
	}
}

// RegisterUser creates a new user account
func (s *AuthService) RegisterUser(req models.UserRegistrationRequest) (*models.User, error) {
	// Check if user already exists
	var existingUser models.User
	if err := s.db.Where("username = ? OR email = ?", req.Username, req.Email).First(&existingUser).Error; err == nil {
		return nil, errors.New("user with this username or email already exists")
	}

	// Hash password
	hashedPassword, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
	if err != nil {
		return nil, err
	}

	// Create user
	user := models.User{
		Username:  req.Username,
		Email:     req.Email,
		Password:  string(hashedPassword),
		FirstName: req.FirstName,
		LastName:  req.LastName,
		Role:      models.RoleVoter,
		IsActive:  true,
	}

	if err := s.db.Create(&user).Error; err != nil {
		return nil, err
	}

	return &user, nil
}

// AuthenticateUser verifies user credentials and returns user
func (s *AuthService) AuthenticateUser(req models.UserLoginRequest) (*models.User, error) {
	var user models.User

	// Find user by username or email
	if err := s.db.Where("username = ? OR email = ?", req.Username, req.Username).First(&user).Error; err != nil {
		return nil, errors.New("invalid credentials")
	}

	// Check if user is active
	if !user.IsActive {
		return nil, errors.New("account is inactive")
	}

	// Verify password
	if err := bcrypt.CompareHashAndPassword([]byte(user.Password), []byte(req.Password)); err != nil {
		return nil, errors.New("invalid credentials")
	}

	// Update last login
	now := time.Now()
	user.LastLoginAt = &now
	s.db.Save(&user)

	return &user, nil
}

// GenerateTokenPair generates access and refresh tokens
func (s *AuthService) GenerateTokenPair(user *models.User) (*models.TokenPair, error) {
	// Generate access token
	accessToken, err := s.generateAccessToken(user)
	if err != nil {
		return nil, err
	}

	// Generate refresh token
	refreshToken, err := s.generateRefreshToken(user)
	if err != nil {
		return nil, err
	}

	return &models.TokenPair{
		AccessToken:  accessToken,
		RefreshToken: refreshToken,
		TokenType:    "Bearer",
		ExpiresIn:    int64(s.cfg.JWT.AccessTokenTTL.Seconds()),
	}, nil
}

// generateAccessToken creates a JWT access token
func (s *AuthService) generateAccessToken(user *models.User) (string, error) {
	claims := jwt.MapClaims{
		"user_id": user.ID,
		"username": user.Username,
		"role":     user.Role,
		"type":     "access",
		"exp":      time.Now().Add(s.cfg.JWT.AccessTokenTTL).Unix(),
		"iat":      time.Now().Unix(),
		"iss":      s.cfg.JWT.Issuer,
	}

	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	return token.SignedString([]byte(s.cfg.JWT.Secret))
}

// generateRefreshToken creates a refresh token and stores session
func (s *AuthService) generateRefreshToken(user *models.User) (string, error) {
	// Create new session
	session, err := models.NewSession(user.ID, "web", "", "")
	if err != nil {
		return "", err
	}

	// Save session to database
	if err := s.db.Create(session).Error; err != nil {
		return "", err
	}

	return session.RefreshToken, nil
}

// RefreshAccessToken generates new access token using refresh token
func (s *AuthService) RefreshAccessToken(refreshToken string) (*models.TokenPair, error) {
	// Find session by refresh token hash
	var session models.Session
	tokenHash := models.HashToken(refreshToken)

	if err := s.db.Where("token_hash = ? AND is_active = ?", tokenHash, true).First(&session).Error; err != nil {
		return nil, errors.New("invalid refresh token")
	}

	// Check if session is expired
	if session.IsExpired() {
		// Deactivate expired session
		session.IsActive = false
		s.db.Save(&session)
		return nil, errors.New("refresh token expired")
	}

	// Get user
	var user models.User
	if err := s.db.First(&user, session.UserID).Error; err != nil {
		return nil, errors.New("user not found")
	}

	// Check if user is active
	if !user.IsActive {
		return nil, errors.New("user account is inactive")
	}

	// Generate new token pair
	return s.GenerateTokenPair(&user)
}

// RevokeSession revokes a refresh token
func (s *AuthService) RevokeSession(refreshToken string) error {
	tokenHash := models.HashToken(refreshToken)

	return s.db.Model(&models.Session{}).
		Where("token_hash = ?", tokenHash).
		Update("is_active", false).Error
}

// RevokeAllUserSessions revokes all sessions for a user
func (s *AuthService) RevokeAllUserSessions(userID uint) error {
	return s.db.Model(&models.Session{}).
		Where("user_id = ?", userID).
		Update("is_active", false).Error
}

// ValidateToken validates a JWT token string
func (s *AuthService) ValidateToken(tokenString string) (*jwt.Token, error) {
	return jwt.Parse(tokenString, func(token *jwt.Token) (interface{}, error) {
		if _, ok := token.Method.(*jwt.SigningMethodHMAC); !ok {
			return nil, jwt.ErrSignatureInvalid
		}
		return []byte(s.cfg.JWT.Secret), nil
	})
}

// GetUserFromToken extracts user information from a valid token
func (s *AuthService) GetUserFromToken(tokenString string) (*models.User, error) {
	token, err := s.ValidateToken(tokenString)
	if err != nil {
		return nil, err
	}

	if !token.Valid {
		return nil, errors.New("invalid token")
	}

	claims, ok := token.Claims.(jwt.MapClaims)
	if !ok {
		return nil, errors.New("invalid token claims")
	}

	userIDFloat, ok := claims["user_id"].(float64)
	if !ok {
		return nil, errors.New("invalid user ID in token")
	}

	userID := uint(userIDFloat)

	var user models.User
	if err := s.db.First(&user, userID).Error; err != nil {
		return nil, errors.New("user not found")
	}

	return &user, nil
}