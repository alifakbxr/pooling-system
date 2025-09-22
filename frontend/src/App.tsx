import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { Container, Box } from '@mui/material';
import { Helmet } from 'react-helmet-async';
import Header from './components/layout/Header';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import PollDetail from './pages/PollDetail';
import CreatePoll from './pages/CreatePoll';
import AdminPanel from './pages/AdminPanel';
import { RootState } from './store';
import NotificationCenter from './components/common/NotificationCenter';

function App() {
  const { isAuthenticated, user } = useSelector((state: RootState) => state.auth);

  return (
    <>
      <Helmet>
        <title>Polling System</title>
        <meta name="description" content="Real-time polling system" />
      </Helmet>

      <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
        <Header />

        <Container component="main" sx={{ mt: 4, mb: 4, flexGrow: 1 }}>
          <Routes>
            <Route
              path="/"
              element={
                isAuthenticated ? (
                  <Navigate to="/dashboard" replace />
                ) : (
                  <Navigate to="/login" replace />
                )
              }
            />

            <Route
              path="/login"
              element={
                isAuthenticated ? <Navigate to="/dashboard" replace /> : <Login />
              }
            />

            <Route
              path="/register"
              element={
                isAuthenticated ? <Navigate to="/dashboard" replace /> : <Register />
              }
            />

            <Route
              path="/dashboard"
              element={
                isAuthenticated ? <Dashboard /> : <Navigate to="/login" replace />
              }
            />

            <Route
              path="/poll/:id"
              element={
                isAuthenticated ? <PollDetail /> : <Navigate to="/login" replace />
              }
            />

            <Route
              path="/create-poll"
              element={
                isAuthenticated ? <CreatePoll /> : <Navigate to="/login" replace />
              }
            />

            <Route
              path="/admin"
              element={
                isAuthenticated && user?.role === 'admin' ? (
                  <AdminPanel />
                ) : (
                  <Navigate to="/dashboard" replace />
                )
              }
            />
          </Routes>
        </Container>
      </Box>

      <NotificationCenter />
    </>
  );
}

export default App;