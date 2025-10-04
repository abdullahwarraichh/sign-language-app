import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useAppStore } from './store/useAppStore';
import { apiService } from './services/api';

// Components
import Layout from './components/Layout';
import Login from './components/auth/Login';
import Register from './components/auth/Register';
import Dashboard from './components/Dashboard';
import Transcripts from './components/Transcripts';
import Glossary from './components/Glossary';
import Settings from './components/Settings';
import LoadingSpinner from './components/ui/LoadingSpinner';
import ErrorBoundary from './components/ui/ErrorBoundary';

function App() {
  const { 
    isAuthenticated, 
    isLoading, 
    error, 
    setLoading, 
    setError, 
    clearError,
    token 
  } = useAppStore();

  // Initialize app
  useEffect(() => {
    const initializeApp = async () => {
      setLoading(true);
      clearError();
      
      try {
        // Skip backend check for guest token or when no backend
        if (token && token !== 'guest-token') {
          const user = await apiService.getCurrentUser();
          useAppStore.getState().setUser(user);
        }
      } catch (error) {
        console.error('Failed to initialize app:', error);
        // If we're in guest mode, keep the session
        if (useAppStore.getState().token === 'guest-token') {
          // no-op: stay logged in as guest
        } else {
          // Clear invalid token for real sessions
          useAppStore.getState().logout();
        }
      } finally {
        setLoading(false);
      }
    };

    initializeApp();
  }, [token, setLoading, clearError]);

  // Show loading spinner while initializing
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <Router>
        <div className="min-h-screen bg-gray-50">
          {error && (
            <div className="bg-red-50 border-l-4 border-red-400 p-4">
              <div className="flex">
                <div className="ml-3">
                  <p className="text-sm text-red-700">{error}</p>
                  <button
                    onClick={clearError}
                    className="mt-2 text-sm text-red-600 hover:text-red-500"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            </div>
          )}
          
          <Routes>
            {/* Public routes */}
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
            
            {/* Protected routes */}
            <Route 
              path="/" 
              element={
                isAuthenticated ? <Layout /> : <Navigate to="/login" replace />
              }
            >
              <Route index element={<Navigate to="/dashboard" replace />} />
              <Route path="dashboard" element={<Dashboard />} />
              <Route path="transcripts" element={<Transcripts />} />
              <Route path="glossary" element={<Glossary />} />
              <Route path="settings" element={<Settings />} />
            </Route>
            
            {/* Catch all route */}
            <Route 
              path="*" 
              element={
                <Navigate to={isAuthenticated ? "/dashboard" : "/login"} replace />
              } 
            />
          </Routes>
        </div>
      </Router>
    </ErrorBoundary>
  );
}

export default App;
