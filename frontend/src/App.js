import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import MaterialRequests from './components/MaterialRequests';
import PurchaseOrders from './components/PurchaseOrders';
import Inventory from './components/Inventory';
import Reports from './components/Reports';
import SupplierManagement from './components/SupplierManagement';
import SupplierReports from './components/SupplierReports';
import Navbar from './components/Navbar';
import useInactivityTimeout from './hooks/useInactivityTimeout';
import './App.css';

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showInactivityWarning, setShowInactivityWarning] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');
    if (token && userData) {
      setUser(JSON.parse(userData));
    }
    setLoading(false);
  }, []);

  const handleLogin = (userData, token) => {
    setUser(userData);
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(userData));
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setShowInactivityWarning(false);
  };

  // Handle inactivity timeout - logout after 1 hour of inactivity
  const handleInactivityTimeout = () => {
    setShowInactivityWarning(true);
    // Show warning for 3 seconds before logging out
    setTimeout(() => {
      handleLogout();
    }, 3000);
  };

  // Enable inactivity timeout only when user is logged in
  useInactivityTimeout(handleInactivityTimeout, 3600000, !!user); // 3600000 ms = 1 hour

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  return (
    <Router>
      <div className="App">
        {user && <Navbar user={user} onLogout={handleLogout} />}
        
        {/* Inactivity Warning Notification */}
        {showInactivityWarning && (
          <div className="inactivity-warning">
            <div className="inactivity-warning-content">
              <h3>⏰ Session Timeout</h3>
              <p>You have been logged out due to inactivity (1 hour).</p>
              <p>Redirecting to login page...</p>
            </div>
          </div>
        )}
        
        <Routes>
          <Route 
            path="/login" 
            element={user ? <Navigate to="/dashboard" /> : <Login onLogin={handleLogin} />} 
          />
          <Route 
            path="/dashboard" 
            element={user ? <Dashboard user={user} /> : <Navigate to="/login" />} 
          />
          <Route 
            path="/requests" 
            element={user ? <MaterialRequests user={user} /> : <Navigate to="/login" />} 
          />
          <Route 
            path="/purchase-orders" 
            element={user ? <PurchaseOrders user={user} /> : <Navigate to="/login" />} 
          />
          <Route 
            path="/inventory" 
            element={user && user.role !== 'buyer' ? <Inventory user={user} /> : <Navigate to="/login" />} 
          />
          <Route 
            path="/reports" 
            element={user ? <Reports user={user} /> : <Navigate to="/login" />} 
          />
          <Route 
            path="/suppliers" 
            element={user ? <SupplierManagement user={user} /> : <Navigate to="/login" />} 
          />
          <Route 
            path="/my-reports" 
            element={user && user.role === 'supplier' ? <SupplierReports user={user} /> : <Navigate to="/login" />} 
          />
          <Route 
            path="/" 
            element={<Navigate to={user ? "/dashboard" : "/login"} />} 
          />
        </Routes>
      </div>
    </Router>
  );
}

export default App;

