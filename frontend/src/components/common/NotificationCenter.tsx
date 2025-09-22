import React, { useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import {
  Snackbar,
  Alert,
  Slide,
  IconButton,
  Box,
} from '@mui/material';
import {
  Close as CloseIcon,
  CheckCircle as SuccessIcon,
  Error as ErrorIcon,
  Warning as WarningIcon,
  Info as InfoIcon,
} from '@mui/icons-material';
import { RootState, AppDispatch } from '../../store';
import { removeNotification } from '../../store/slices/uiSlice';

interface NotificationCenterProps {
  maxNotifications?: number;
}

const NotificationCenter: React.FC<NotificationCenterProps> = ({
  maxNotifications = 3,
}) => {
  const dispatch = useDispatch<AppDispatch>();
  const notifications = useSelector((state: RootState) => state.ui.notifications);

  // Auto-remove notifications after their duration
  useEffect(() => {
    notifications.forEach((notification) => {
      if (notification.duration && notification.duration > 0) {
        const timer = setTimeout(() => {
          dispatch(removeNotification(notification.id));
        }, notification.duration);

        return () => clearTimeout(timer);
      }
    });
  }, [notifications, dispatch]);

  const handleClose = (id: string) => {
    dispatch(removeNotification(id));
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'success':
        return <SuccessIcon />;
      case 'error':
        return <ErrorIcon />;
      case 'warning':
        return <WarningIcon />;
      case 'info':
        return <InfoIcon />;
      default:
        return <InfoIcon />;
    }
  };

  const getSeverity = (type: string) => {
    switch (type) {
      case 'success':
        return 'success';
      case 'error':
        return 'error';
      case 'warning':
        return 'warning';
      case 'info':
        return 'info';
      default:
        return 'info';
    }
  };

  // Show only the most recent notifications
  const visibleNotifications = notifications.slice(-maxNotifications);

  return (
    <Box
      sx={{
        position: 'fixed',
        top: 24,
        right: 24,
        zIndex: 9999,
        display: 'flex',
        flexDirection: 'column',
        gap: 1,
        maxWidth: 400,
      }}
    >
      {visibleNotifications.map((notification, index) => (
        <Slide
          key={notification.id}
          direction="left"
          in={true}
          mountOnEnter
          unmountOnExit
          timeout={300}
        >
          <Snackbar
            open={true}
            anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
            sx={{
              transform: `translateY(${index * 70}px)`,
            }}
          >
            <Alert
              severity={getSeverity(notification.type)}
              variant="filled"
              icon={getIcon(notification.type)}
              action={
                <IconButton
                  size="small"
                  aria-label="close"
                  color="inherit"
                  onClick={() => handleClose(notification.id)}
                >
                  <CloseIcon fontSize="small" />
                </IconButton>
              }
              sx={{
                width: '100%',
                boxShadow: 3,
                '& .MuiAlert-message': {
                  width: '100%',
                },
              }}
            >
              <Box>
                <Box sx={{ fontWeight: 'bold', mb: notification.message ? 0.5 : 0 }}>
                  {notification.title}
                </Box>
                {notification.message && (
                  <Box sx={{ fontSize: '0.875rem', opacity: 0.9 }}>
                    {notification.message}
                  </Box>
                )}
              </Box>
            </Alert>
          </Snackbar>
        </Slide>
      ))}
    </Box>
  );
};

export default NotificationCenter;