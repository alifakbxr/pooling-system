import { PollResults } from '../types/poll';

export interface WebSocketMessage {
  type: string;
  poll_id?: number;
  data: any;
}

export interface WebSocketHook {
  connect: (pollId?: number) => void;
  disconnect: () => void;
  isConnected: boolean;
  lastMessage: WebSocketMessage | null;
  sendMessage: (message: any) => void;
}

class WebSocketService {
  private ws: WebSocket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectInterval = 3000; // 3 seconds
  private listeners: Map<string, ((data: any) => void)[]> = new Map();
  private isConnected = false;
  private lastMessage: WebSocketMessage | null = null;

  constructor() {
    this.listeners.set('connect', []);
    this.listeners.set('disconnect', []);
    this.listeners.set('message', []);
    this.listeners.set('error', []);
    this.listeners.set('vote_update', []);
    this.listeners.set('poll_update', []);
  }

  connect(pollId?: number): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      console.log('WebSocket already connected');
      return;
    }

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws${pollId ? `?poll_id=${pollId}` : ''}`;

    console.log('Connecting to WebSocket:', wsUrl);

    try {
      this.ws = new WebSocket(wsUrl);

      this.ws.onopen = (event) => {
        console.log('WebSocket connected');
        this.isConnected = true;
        this.reconnectAttempts = 0;
        this.notifyListeners('connect', event);
      };

      this.ws.onmessage = (event) => {
        try {
          const message: WebSocketMessage = JSON.parse(event.data);
          this.lastMessage = message;
          console.log('WebSocket message received:', message);

          // Notify general message listeners
          this.notifyListeners('message', message);

          // Notify specific message type listeners
          if (message.type) {
            this.notifyListeners(message.type, message.data);
          }
        } catch (error) {
          console.error('Failed to parse WebSocket message:', error);
        }
      };

      this.ws.onclose = (event) => {
        console.log('WebSocket disconnected:', event.code, event.reason);
        this.isConnected = false;
        this.notifyListeners('disconnect', event);

        // Attempt to reconnect if not intentionally closed
        if (event.code !== 1000 && this.reconnectAttempts < this.maxReconnectAttempts) {
          this.attemptReconnect(pollId);
        }
      };

      this.ws.onerror = (error) => {
        console.error('WebSocket error:', error);
        this.notifyListeners('error', error);
      };
    } catch (error) {
      console.error('Failed to create WebSocket connection:', error);
    }
  }

  disconnect(): void {
    if (this.ws) {
      console.log('Disconnecting WebSocket');
      this.ws.close(1000, 'Client disconnect');
      this.ws = null;
    }
    this.isConnected = false;
  }

  sendMessage(message: any): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message));
    } else {
      console.warn('WebSocket not connected, cannot send message');
    }
  }

  private attemptReconnect(pollId?: number): void {
    this.reconnectAttempts++;
    console.log(`Attempting to reconnect (${this.reconnectAttempts}/${this.maxReconnectAttempts})...`);

    setTimeout(() => {
      this.connect(pollId);
    }, this.reconnectInterval);
  }

  private notifyListeners(eventType: string, data: any): void {
    const eventListeners = this.listeners.get(eventType);
    if (eventListeners) {
      eventListeners.forEach(listener => listener(data));
    }
  }

  // Public API methods
  on(eventType: string, callback: (data: any) => void): () => void {
    if (!this.listeners.has(eventType)) {
      this.listeners.set(eventType, []);
    }

    const eventListeners = this.listeners.get(eventType)!;
    eventListeners.push(callback);

    // Return unsubscribe function
    return () => {
      const index = eventListeners.indexOf(callback);
      if (index > -1) {
        eventListeners.splice(index, 1);
      }
    };
  }

  off(eventType: string, callback: (data: any) => void): void {
    const eventListeners = this.listeners.get(eventType);
    if (eventListeners) {
      const index = eventListeners.indexOf(callback);
      if (index > -1) {
        eventListeners.splice(index, 1);
      }
    }
  }

  getIsConnected(): boolean {
    return this.isConnected;
  }

  getLastMessage(): WebSocketMessage | null {
    return this.lastMessage;
  }

  // Specific event handlers for poll updates
  onVoteUpdate(callback: (results: PollResults) => void): () => void {
    return this.on('vote_update', callback);
  }

  onPollUpdate(callback: (poll: any) => void): () => void {
    return this.on('poll_update', callback);
  }

  onConnect(callback: () => void): () => void {
    return this.on('connect', callback);
  }

  onDisconnect(callback: () => void): () => void {
    return this.on('disconnect', callback);
  }

  onError(callback: (error: any) => void): () => void {
    return this.on('error', callback);
  }
}

// Create and export singleton instance
export const webSocketService = new WebSocketService();
export default webSocketService;