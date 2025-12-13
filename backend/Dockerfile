# Build stage
FROM golang:1.23-alpine AS builder

WORKDIR /app

# Install git for downloading dependencies
RUN apk add --no-cache git

# Copy go mod and sum files
COPY go.mod go.sum ./

# Download all dependencies
RUN go mod download

# Copy the source code
COPY . .

# Build the Go app
RUN go build -o main .

# Run stage
FROM alpine:latest

WORKDIR /app

# Install ca-certificates for external API calls if any
RUN apk --no-cache add ca-certificates

# Copy the binary from the builder stage
COPY --from=builder /app/main .

# Copy environment file
# COPY .env . # We will not copy .env, we will use docker-compose to inject env vars

# Expose the port
EXPOSE 8080

# Command to run the executable
CMD ["./main"]
