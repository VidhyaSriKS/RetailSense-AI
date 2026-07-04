import React, { useState } from 'react';
import { HashRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Demographics from './pages/Demographics';
import Heatmap from './pages/Heatmap';
import Customers from './pages/Customers';
import Offers from './pages/Offers';
import Reports from './pages/Reports';
import Settings from './pages/Settings';

export default function App() {
  // Read auth state from localStorage to maintain login session on refresh
  const [isLoggedIn, setIsLoggedIn] = useState(() => {
    return localStorage.getItem('retailsense_auth') === 'true';
  });

  const handleLogin = () => {
    setIsLoggedIn(true);
    localStorage.setItem('retailsense_auth', 'true');
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    localStorage.removeItem('retailsense_auth');
  };

  return (
    <Router>
      <Routes>
        {/* Public Route: Login */}
        <Route 
          path="/login" 
          element={
            isLoggedIn ? <Navigate to="/" replace /> : <Login onLogin={handleLogin} />
          } 
        />

        {/* Protected Routes wrapped in Dashboard Layout */}
        <Route
          path="/*"
          element={
            isLoggedIn ? (
              <Layout onLogout={handleLogout}>
                <Routes>
                  <Route path="/" element={<Dashboard />} />
                  <Route path="/demographics" element={<Demographics />} />
                  <Route path="/heatmap" element={<Heatmap />} />
                  <Route path="/customers" element={<Customers />} />
                  <Route path="/offers" element={<Offers />} />
                  <Route path="/reports" element={<Reports />} />
                  <Route path="/settings" element={<Settings />} />
                  {/* Fallback route */}
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </Layout>
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
      </Routes>
    </Router>
  );
}
