# Polling System

A modern, real-time polling system with Go backend and React frontend.

## 🚀 Features

- Real-time voting with WebSocket support
- JWT authentication
- Poll creation and management
- Anonymous and public voting options
- Multiple vote selections
- Vote expiration
- Admin panel
- Responsive Material-UI interface

## 🛠️ Tech Stack

**Backend:** Go, Gin, PostgreSQL, Redis, JWT, WebSocket
**Frontend:** React, TypeScript, Material-UI, Redux Toolkit

## 📋 Prerequisites

- Go 1.23+
- Node.js 20.0.0+
- PostgreSQL 13+
- Redis 6+


## 🐳 Docker Quick Start (Recommended)

The easiest way to run the application is using Docker Compose.

1. Ensure you have Docker and Docker Compose installed.
2. Run the application:

```bash
docker-compose up --build
```
This will start:
- Frontend at http://localhost:3000
- Backend at http://localhost:8080
- PostgreSQL database
- Redis cache

## 🔧 Manual Setup

### Backend Setup
```bash
cd backend
go mod download
cp .env.example .env
# Edit .env with your configuration
go run main.go
```

### Frontend Setup
```bash
cd frontend
npm install
# npm run build # for production build
npm start
```

### Access
- Frontend: http://localhost:3000
- Backend API: http://localhost:8080

## 📝 License

MIT License - see [LICENSE](LICENSE) file for details.

---

**Made with ❤️ by Alif AKbar**