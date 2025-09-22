import { useState, useEffect, useCallback, useRef } from 'react';
import { PollResults } from '../types/poll';
import webSocketService, { WebSocketMessage } from '../services/websocket';

interface UseWebSocketOptions {
  pollId?: number;
  autoConnect?: boolean;
  onVoteUpdate?: (results: PollResults) => void;
  onPollUpdate?: (poll: any) => void;
  onConnect?: () => void;
  onDisconnect?: () => void;
  onError?: (error: any) => void;
}

interface UseWebSocketReturn {
  isConnected: boolean;
  lastMessage: WebSocketMessage | null;
  connect: () => void;
  disconnect: () => void;
  sendMessage: (message: any) => void;
  connectionStatus: 'connecting' | 'connected' | 'disconnected' | 'error';
}

export const useWebSocket = (options: UseWebSocketOptions = {}): UseWebSocketReturn => {
  const {
    pollId,
    autoConnect = true,
    onVoteUpdate,
    onPollUpdate,
    onConnect,
    onDisconnect,
    onError,
  } = options;

  const [isConnected, setIsConnected] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<'connecting' | 'connected' | 'disconnected' | 'error'>('disconnected');
  const [lastMessage, setLastMessage] = useState<WebSocketMessage | null>(null);

  const unsubscribeRefs = useRef<(() => void)[]>([]);

  const connect = useCallback(() => {
    setConnectionStatus('connecting');
    webSocketService.connect(pollId);
  }, [pollId]);

  const disconnect = useCallback(() => {
    setConnectionStatus('disconnected');
    webSocketService.disconnect();
  }, []);

  const sendMessage = useCallback((message: any) => {
    webSocketService.sendMessage(message);
  }, []);

  useEffect(() => {
    // Set up event listeners
    const unsubscribers: (() => void)[] = [];

    // Connection status listeners
    unsubscribers.push(
      webSocketService.onConnect(() => {
        setIsConnected(true);
        setConnectionStatus('connected');
        onConnect?.();
      })
    );

    unsubscribers.push(
      webSocketService.onDisconnect(() => {
        setIsConnected(false);
        setConnectionStatus('disconnected');
        onDisconnect?.();
      })
    );

    unsubscribers.push(
      webSocketService.onError((error) => {
        setConnectionStatus('error');
        onError?.(error);
      })
    );

    // Message listeners
    unsubscribers.push(
      webSocketService.on('message', (message: WebSocketMessage) => {
        setLastMessage(message);
      })
    );

    // Specific event listeners
    if (onVoteUpdate) {
      unsubscribers.push(
        webSocketService.onVoteUpdate(onVoteUpdate)
      );
    }

    if (onPollUpdate) {
      unsubscribers.push(
        webSocketService.onPollUpdate(onPollUpdate)
      );
    }

    // Store unsubscribe functions for cleanup
    unsubscribeRefs.current = unsubscribers;

    // Auto-connect if enabled
    if (autoConnect) {
      connect();
    }

    // Cleanup function
    return () => {
      unsubscribers.forEach(unsubscribe => unsubscribe());
      if (autoConnect) {
        disconnect();
      }
    };
  }, [autoConnect, connect, disconnect, onVoteUpdate, onPollUpdate, onConnect, onDisconnect, onError]);

  // Update connection status when service connection state changes
  useEffect(() => {
    const checkConnection = () => {
      const connected = webSocketService.getIsConnected();
      setIsConnected(connected);

      if (connected && connectionStatus === 'connecting') {
        setConnectionStatus('connected');
      }
    };

    const interval = setInterval(checkConnection, 1000);
    return () => clearInterval(interval);
  }, [connectionStatus]);

  return {
    isConnected,
    lastMessage,
    connect,
    disconnect,
    sendMessage,
    connectionStatus,
  };
};

// Specialized hook for poll real-time updates
export const usePollWebSocket = (pollId: number) => {
  return useWebSocket({
    pollId,
    autoConnect: true,
  });
};

// Hook for global WebSocket connection (for system-wide updates)
export const useGlobalWebSocket = () => {
  return useWebSocket({
    autoConnect: true,
  });
};