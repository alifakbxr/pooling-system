import React from 'react';
import { Chip, Tooltip } from '@mui/material';
import {
  Wifi as WifiIcon,
  WifiOff as WifiOffIcon,
  Error as ErrorIcon,
  Sync as SyncIcon,
} from '@mui/icons-material';
import { useGlobalWebSocket } from '../../hooks/useWebSocket';

interface WebSocketStatusProps {
  showLabel?: boolean;
  size?: 'small' | 'medium';
}

const WebSocketStatus: React.FC<WebSocketStatusProps> = ({
  showLabel = true,
  size = 'small'
}) => {
  const { connectionStatus } = useGlobalWebSocket();

  const getStatusConfig = () => {
    switch (connectionStatus) {
      case 'connected':
        return {
          icon: <WifiIcon />,
          label: showLabel ? 'Live' : '',
          color: 'success' as const,
          tooltip: 'Connected to real-time updates',
        };
      case 'connecting':
        return {
          icon: <SyncIcon />,
          label: showLabel ? 'Connecting...' : '',
          color: 'warning' as const,
          tooltip: 'Connecting to real-time updates...',
        };
      case 'error':
        return {
          icon: <ErrorIcon />,
          label: showLabel ? 'Error' : '',
          color: 'error' as const,
          tooltip: 'Connection error - real-time updates unavailable',
        };
      case 'disconnected':
      default:
        return {
          icon: <WifiOffIcon />,
          label: showLabel ? 'Offline' : '',
          color: 'default' as const,
          tooltip: 'Disconnected from real-time updates',
        };
    }
  };

  const config = getStatusConfig();

  return (
    <Tooltip title={config.tooltip}>
      <Chip
        icon={config.icon}
        label={config.label}
        color={config.color}
        variant="outlined"
        size={size}
        sx={{
          '& .MuiChip-icon': {
            fontSize: size === 'small' ? 16 : 20,
          },
        }}
      />
    </Tooltip>
  );
};

export default WebSocketStatus;