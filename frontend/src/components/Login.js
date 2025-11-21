import React, { useState } from 'react';
import axios from 'axios';
import './Login.css';

function Login({ onLogin }) {
  const [isRegister, setIsRegister] = useState(false);
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    role: 'buyer'
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const endpoint = isRegister ? '/api/auth/register' : '/api/auth/login';
      const payload = isRegister 
        ? formData 
        : { username: formData.username, password: formData.password };

      const response = await axios.post(endpoint, payload);
      
      // Handle supplier registration - requires approval
      if (isRegister && response.data.requiresApproval) {
        setError('SUCCESS_PENDING');
        setTimeout(() => {
          setIsRegister(false);
          setError('');
          setFormData({ username: '', email: '', password: '', role: 'buyer' });
        }, 3000);
        return;
      }
      
      // Handle successful login/registration
      if (response.data.token && response.data.user) {
        onLogin(response.data.user, response.data.token);
      }
    } catch (err) {
      const errorCode = err.response?.data?.error;
      const errorMessage = err.response?.data?.message;
      
      if (errorCode === 'WAITING_APPROVAL') {
        setError('WAITING_APPROVAL');
      } else if (errorCode === 'REJECTED') {
        setError('REJECTED');
      } else {
        setError(errorMessage || err.response?.data?.error || 'An error occurred');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <h1>📦 Inventory Management System</h1>
        <p className="subtitle">YingYing's Item Management System</p>
        
        <div className="auth-tabs">
          <button 
            className={!isRegister ? 'active' : ''} 
            onClick={() => setIsRegister(false)}
          >
            Login
          </button>
          <button 
            className={isRegister ? 'active' : ''} 
            onClick={() => setIsRegister(true)}
          >
            Register
          </button>
        </div>

          {error && (
            <div className={`alert ${
              error === 'SUCCESS_PENDING' ? 'alert-success' : 
              error === 'WAITING_APPROVAL' ? 'alert-warning' : 
              error === 'REJECTED' ? 'alert-error' : 
              'alert-error'
            }`}>
              {error === 'SUCCESS_PENDING' && (
                <div>
                  <strong>✓ Registration Successful!</strong><br />
                  Please wait for admin approval. You will be redirected to login page...
                </div>
              )}
              {error === 'WAITING_APPROVAL' && (
                <div>
                  <strong>⏳ Waiting for Approval</strong><br />
                  Your supplier account is waiting for admin approval. Please try again after admin approves your request.
                </div>
              )}
              {error === 'REJECTED' && (
                <div>
                  <strong>❌ Request Rejected</strong><br />
                  Your supplier registration request has been rejected. Please register again.
                </div>
              )}
              {error !== 'SUCCESS_PENDING' && error !== 'WAITING_APPROVAL' && error !== 'REJECTED' && error}
            </div>
          )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Username</label>
            <input
              type="text"
              name="username"
              value={formData.username}
              onChange={handleChange}
              required
              placeholder="Enter username"
            />
          </div>

          {isRegister && (
            <>
              <div className="form-group">
                <label>Email</label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  placeholder="Enter email"
                />
              </div>
              <div className="form-group">
                <label>Role</label>
                <select
                  name="role"
                  value={formData.role}
                  onChange={handleChange}
                  required
                >
                  <option value="buyer">Buyer</option>
                  <option value="supplier">Supplier</option>
                </select>
                <p style={{ fontSize: '12px', color: '#666', marginTop: '5px' }}>
                  Note: Admin accounts can only be created by existing admins
                </p>
              </div>
            </>
          )}

          <div className="form-group">
            <label>Password</label>
            <input
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              required
              placeholder="Enter password"
              minLength="6"
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Processing...' : (isRegister ? 'Register' : 'Login')}
          </button>
        </form>

        {/* <div className="login-info">
          <p><strong>Default Admin:</strong> username: admin, password: admin123</p>
        </div> */}
      </div>
    </div>
  );
}

export default Login;

