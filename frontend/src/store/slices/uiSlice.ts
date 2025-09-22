import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface Notification {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  message?: string;
  duration?: number;
  timestamp: number;
}

interface Modal {
  type: string;
  props?: Record<string, any>;
}

interface UIState {
  notifications: Notification[];
  modals: Modal[];
  loading: {
    [key: string]: boolean;
  };
  sidebar: {
    open: boolean;
  };
  theme: 'light' | 'dark' | 'system';
  language: string;
}

const initialState: UIState = {
  notifications: [],
  modals: [],
  loading: {},
  sidebar: {
    open: false,
  },
  theme: 'system',
  language: 'en',
};

// Helper function to generate unique IDs
let notificationId = 0;
const generateId = () => `notification_${++notificationId}`;

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    // Notification management
    addNotification: (state, action: PayloadAction<Omit<Notification, 'id' | 'timestamp'>>) => {
      const notification: Notification = {
        ...action.payload,
        id: generateId(),
        timestamp: Date.now(),
      };
      state.notifications.push(notification);
    },
    removeNotification: (state, action: PayloadAction<string>) => {
      state.notifications = state.notifications.filter(
        notification => notification.id !== action.payload
      );
    },
    clearNotifications: (state) => {
      state.notifications = [];
    },

    // Modal management
    openModal: (state, action: PayloadAction<Modal>) => {
      state.modals.push(action.payload);
    },
    closeModal: (state, action: PayloadAction<string>) => {
      state.modals = state.modals.filter(modal => modal.type !== action.payload);
    },
    closeAllModals: (state) => {
      state.modals = [];
    },

    // Loading states
    setLoading: (state, action: PayloadAction<{ key: string; loading: boolean }>) => {
      const { key, loading } = action.payload;
      state.loading[key] = loading;
    },
    clearLoading: (state, action: PayloadAction<string>) => {
      delete state.loading[action.payload];
    },

    // Sidebar
    toggleSidebar: (state) => {
      state.sidebar.open = !state.sidebar.open;
    },
    setSidebarOpen: (state, action: PayloadAction<boolean>) => {
      state.sidebar.open = action.payload;
    },

    // Theme
    setTheme: (state, action: PayloadAction<UIState['theme']>) => {
      state.theme = action.payload;
    },

    // Language
    setLanguage: (state, action: PayloadAction<string>) => {
      state.language = action.payload;
    },
  },
});

// Action creators for common notifications
export const showSuccess = (title: string, message?: string, duration = 5000) =>
  uiSlice.actions.addNotification({
    type: 'success',
    title,
    message,
    duration,
  });

export const showError = (title: string, message?: string, duration = 7000) =>
  uiSlice.actions.addNotification({
    type: 'error',
    title,
    message,
    duration,
  });

export const showWarning = (title: string, message?: string, duration = 6000) =>
  uiSlice.actions.addNotification({
    type: 'warning',
    title,
    message,
    duration,
  });

export const showInfo = (title: string, message?: string, duration = 5000) =>
  uiSlice.actions.addNotification({
    type: 'info',
    title,
    message,
    duration,
  });

export const {
  removeNotification,
  clearNotifications,
  openModal,
  closeModal,
  closeAllModals,
  setLoading,
  clearLoading,
  toggleSidebar,
  setSidebarOpen,
  setTheme,
  setLanguage,
} = uiSlice.actions;

export default uiSlice.reducer;