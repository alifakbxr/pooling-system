# Polling System

[![Go Version](https://img.shields.io/badge/Go-1.23+-blue.svg)](https://golang.org)
[![React](https://img.shields.io/badge/React-18.3.1-blue.svg)](https://reactjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6.3-blue.svg)](https://www.typescriptlang.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-13+-blue.svg)](https://postgresql.org)
[![Redis](https://img.shields.io/badge/Redis-6+-red.svg)](https://redis.io)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

A modern, real-time polling system built with Go backend and React frontend, featuring WebSocket support for live vote updates, JWT authentication, and a responsive Material-UI interface.

## 🚀 Features

- **Real-time Voting**: Live updates using WebSocket connections
- **User Authentication**: Secure JWT-based authentication system
- **Poll Management**: Create, edit, and manage polls with multiple options
- **Anonymous & Public Voting**: Support for both anonymous and identified voting
- **Multiple Vote Options**: Allow users to select multiple options per poll
- **Vote Expiration**: Set expiration dates for polls
- **Admin Panel**: Administrative interface for system management
- **Responsive Design**: Mobile-friendly Material-UI interface
- **Rate Limiting**: Built-in protection against abuse
- **CORS Support**: Cross-origin resource sharing enabled
- **Comprehensive Logging**: Structured logging with Logrus

## 🏗️ Architecture

### Backend Architecture

The backend is built with Go using the Gin framework and follows a clean architecture pattern:

```
backend/
├── cmd/server/          # Application entry point
├── internal/
│   ├── config/          # Configuration management
│   ├── database/        # Database connection and setup
│   ├── handlers/        # HTTP request handlers
│   ├── middleware/      # Custom middleware (auth, CORS, logging, rate limiting)
│   ├── models/          # Data models and structs
│   ├── services/        # Business logic layer
│   └── websocket/       # WebSocket hub and client management
└── go.mod              # Go module dependencies
```

### Frontend Architecture

The frontend is built with React and TypeScript using modern development practices:

```
frontend/
├── public/             # Static assets
├── src/
│   ├── components/     # Reusable UI components
│   │   ├── charts/     # Chart components for poll results
│   │   ├── common/     # Common components (notifications, etc.)
│   │   └── layout/     # Layout components (header, etc.)
│   ├── pages/          # Page components
│   ├── hooks/          # Custom React hooks
│   ├── services/       # API service layer
│   ├── store/          # Redux store and slices
│   ├── types/          # TypeScript type definitions
│   └── utils/          # Utility functions
├── package.json        # Node.js dependencies
└── tsconfig.json       # TypeScript configuration
```

### Technology Stack

#### Backend
- **Language**: Go 1.23+
- **Framework**: Gin Web Framework
- **Database**: PostgreSQL with GORM
- **Cache**: Redis
- **Authentication**: JWT (JSON Web Tokens)
- **WebSocket**: Gorilla WebSocket
- **Logging**: Logrus
- **Configuration**: Environment-based with godotenv

#### Frontend
- **Language**: TypeScript
- **Framework**: React 18.3.1
- **UI Library**: Material-UI (MUI) v6
- **State Management**: Redux Toolkit
- **Routing**: React Router v6
- **HTTP Client**: Axios
- **Forms**: Formik with Yup validation
- **Charts**: Recharts
- **WebSocket**: react-use-websocket
- **Notifications**: Notistack

## 📋 Prerequisites

- Go 1.23 or higher
- Node.js 20.0.0 or higher
- npm 10.0.0 or higher
- PostgreSQL 13 or higher
- Redis 6 or higher

## 🛠️ Installation

### Backend Setup

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd polling-system/backend
   ```

2. **Install Go dependencies**
   ```bash
   go mod download
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   ```

   Edit `.env` with your configuration:
   ```env
   # Database
   DB_HOST=localhost
   DB_PORT=5432
   DB_USER=your_db_user
   DB_PASSWORD=your_db_password
   DB_NAME=polling_system

   # Redis
   REDIS_HOST=localhost
   REDIS_PORT=6379
   REDIS_PASSWORD=

   # JWT
   JWT_SECRET=your_jwt_secret_key

   # Application
   APP_PORT=8080
   APP_ENV=development
   ```

4. **Set up PostgreSQL database**
   ```sql
   CREATE DATABASE polling_system;
   ```

5. **Run database migrations**
   ```bash
   go run cmd/server/main.go migrate
   ```

### Frontend Setup

1. **Navigate to frontend directory**
   ```bash
   cd ../frontend
   ```

2. **Install Node.js dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   ```

   Edit `.env` with your configuration:
   ```env
   REACT_APP_API_BASE_URL=http://localhost:8080/api/v1
   REACT_APP_WS_BASE_URL=ws://localhost:8080
   ```

## 🚀 Running the Application

### Development Mode

1. **Start the backend server**
   ```bash
   cd backend
   go run cmd/server/main.go
   ```

2. **Start the frontend development server**
   ```bash
   cd frontend
   npm start
   ```

3. **Access the application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:8080
   - API Documentation: http://localhost:8080/swagger/index.html (if enabled)

### Production Mode

1. **Build the frontend**
   ```bash
   cd frontend
   npm run build
   ```

2. **Build the backend**
   ```bash
   cd backend
   go build -o server cmd/server/main.go
   ```

3. **Run the backend**
   ```bash
   ./server
   ```

4. **Serve the built frontend** (using nginx, Apache, or any static file server)

## 📚 API Documentation

### Authentication Endpoints

#### Register User
```http
POST /api/v1/auth/signup
Content-Type: application/json

{
  "username": "string",
  "email": "string",
  "password": "string"
}
```

#### Login
```http
POST /api/v1/auth/login
Content-Type: application/json

{
  "email": "string",
  "password": "string"
}
```

#### Refresh Token
```http
POST /api/v1/auth/refresh
Authorization: Bearer <refresh_token>
```

### Poll Endpoints

#### Get All Polls
```http
GET /api/v1/polls
Authorization: Bearer <access_token>
```

#### Create Poll
```http
POST /api/v1/polls
Authorization: Bearer <access_token>
Content-Type: application/json

{
  "title": "string",
  "description": "string",
  "options": [
    {
      "id": "option1",
      "text": "Option 1",
      "color": "#ff0000"
    }
  ],
  "is_anonymous": false,
  "allow_multiple_votes": false,
  "expires_at": "2024-12-31T23:59:59Z"
}
```

#### Get Poll Details
```http
GET /api/v1/polls/{id}
Authorization: Bearer <access_token>
```

#### Update Poll
```http
PUT /api/v1/polls/{id}
Authorization: Bearer <access_token>
Content-Type: application/json

{
  "title": "Updated Title",
  "description": "Updated Description",
  "is_active": true
}
```

#### Delete Poll
```http
DELETE /api/v1/polls/{id}
Authorization: Bearer <access_token>
```

#### Submit Vote
```http
POST /api/v1/polls/{id}/vote
Authorization: Bearer <access_token>
Content-Type: application/json

{
  "option_ids": ["option1", "option2"]
}
```

#### Get Poll Results
```http
GET /api/v1/polls/{id}/results
Authorization: Bearer <access_token>
```

### WebSocket Endpoint

#### Real-time Updates
```javascript
const ws = new WebSocket('ws://localhost:8080/ws');

// Subscribe to poll updates
ws.send(JSON.stringify({
  type: 'subscribe',
  poll_id: 'poll_id_here'
}));

// Handle incoming messages
ws.onmessage = (event) => {
  const data = JSON.parse(event.data);
  // Handle real-time poll updates
};
```

## 💡 Usage Examples

### Creating a Poll

```javascript
import axios from 'axios';

const createPoll = async (pollData) => {
  const token = localStorage.getItem('access_token');
  const response = await axios.post('/api/v1/polls', pollData, {
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  });
  return response.data;
};

// Usage
const pollData = {
  title: "What's your favorite programming language?",
  description: "Vote for your preferred programming language",
  options: [
    { id: "js", text: "JavaScript", color: "#f7df1e" },
    { id: "py", text: "Python", color: "#3776ab" },
    { id: "go", text: "Go", color: "#00add8" },
    { id: "rs", text: "Rust", color: "#dea584" }
  ],
  is_anonymous: false,
  allow_multiple_votes: false
};

createPoll(pollData).then(poll => console.log('Poll created:', poll));
```

### Real-time Vote Updates

```javascript
import useWebSocket from 'react-use-websocket';

const PollResults = ({ pollId }) => {
  const { lastMessage } = useWebSocket(`ws://localhost:8080/ws`, {
    onOpen: () => {
      // Subscribe to poll updates
      const subscription = {
        type: 'subscribe',
        poll_id: pollId
      };
      ws.send(JSON.stringify(subscription));
    }
  });

  const pollData = lastMessage ? JSON.parse(lastMessage.data) : null;

  return (
    <div>
      {pollData && (
        <div>
          <h3>{pollData.title}</h3>
          <p>Total Votes: {pollData.total_votes}</p>
          {pollData.results.map(result => (
            <div key={result.option_id}>
              <span>{result.text}: {result.votes} ({result.percentage}%)</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
```

## 🧪 Testing

### Backend Testing

```bash
# Run all tests
go test ./...

# Run tests with coverage
go test -cover ./...

# Run specific package tests
go test ./internal/handlers/...
```

### Frontend Testing

```bash
# Run unit tests
npm test

# Run tests with coverage
npm test -- --coverage

# Run Cypress E2E tests
npm run cypress:run

# Open Cypress test runner
npm run cypress:open
```

## 🔧 Configuration

### Backend Configuration

The backend supports the following environment variables:

| Variable | Description | Default |
|----------|-------------|---------|
| `DB_HOST` | PostgreSQL host | localhost |
| `DB_PORT` | PostgreSQL port | 5432 |
| `DB_USER` | Database username | - |
| `DB_PASSWORD` | Database password | - |
| `DB_NAME` | Database name | polling_system |
| `REDIS_HOST` | Redis host | localhost |
| `REDIS_PORT` | Redis port | 6379 |
| `REDIS_PASSWORD` | Redis password | - |
| `JWT_SECRET` | JWT signing secret | - |
| `APP_PORT` | Server port | 8080 |
| `APP_ENV` | Environment (development/production) | development |

### Frontend Configuration

The frontend supports the following environment variables:

| Variable | Description | Default |
|----------|-------------|---------|
| `REACT_APP_API_BASE_URL` | Backend API base URL | http://localhost:8080/api/v1 |
| `REACT_APP_WS_BASE_URL` | WebSocket base URL | ws://localhost:8080 |

## 🚨 Security Features

- **JWT Authentication**: Secure token-based authentication
- **Rate Limiting**: Protection against brute force attacks
- **CORS**: Configurable cross-origin resource sharing
- **Input Validation**: Comprehensive request validation
- **SQL Injection Prevention**: GORM parameterized queries
- **XSS Protection**: React's built-in XSS protection
- **CSRF Protection**: Token-based CSRF prevention

## 📊 Monitoring and Logging

### Backend Logging

The application uses structured logging with Logrus:

```go
// Example log entries
logrus.WithFields(logrus.Fields{
    "user_id": userID,
    "poll_id": pollID,
}).Info("Vote submitted successfully")

logrus.WithError(err).Error("Failed to create poll")
```

### Health Check Endpoint

```http
GET /health
```

Response:
```json
{
  "status": "healthy",
  "time": "2024-01-01T00:00:00Z"
}
```

## 🤝 Contributing

We welcome contributions! Please see our [Contributing Guidelines](CONTRIBUTING.md) for details.

### Development Setup

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Code Style

- **Backend**: Follow Go conventions and use `gofmt`
- **Frontend**: Use ESLint and Prettier configurations
- **Commits**: Use conventional commit format

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- [Gin Web Framework](https://gin-gonic.com/)
- [React](https://reactjs.org/)
- [Material-UI](https://mui.com/)
- [PostgreSQL](https://postgresql.org/)
- [Redis](https://redis.io/)

## 📞 Support

If you have any questions or need help, please:

1. Check the [Issues](https://github.com/your-username/polling-system/issues) page
2. Create a new issue if your problem isn't already reported
3. Join our [Discord community](https://discord.gg/polling-system) (if available)

## 🔄 Changelog

See [CHANGELOG.md](CHANGELOG.md) for a list of changes and version history.

---

**Made with ❤️ by the Polling System Team**