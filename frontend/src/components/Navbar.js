import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import './Navbar.css';

function Navbar({ user, onLogout }) {
  const location = useLocation();

  return (
    <nav className="navbar">
      <div className="navbar-container">
        <Link to="/dashboard" className="navbar-brand">
          📦 Inventory Management
        </Link>
        <div className="navbar-menu">
          <Link 
            to="/dashboard" 
            className={location.pathname === '/dashboard' ? 'active' : ''}
          >
            Dashboard
          </Link>
          {(user.role === 'buyer' || user.role === 'supplier' || user.role === 'admin') && (
            <Link 
              to="/requests" 
              className={location.pathname === '/requests' ? 'active' : ''}
            >
              {user.role === 'buyer' ? 'Requests' : 'Material Requests'}
            </Link>
          )}
          <Link 
            to="/purchase-orders" 
            className={location.pathname === '/purchase-orders' ? 'active' : ''}
          >
            {user.role === 'buyer' ? 'Delivery Orders' : 'Purchase Orders'}
          </Link>
          {user.role === 'supplier' && (
            <Link 
              to="/inventory" 
              className={location.pathname === '/inventory' ? 'active' : ''}
            >
              Inventory
            </Link>
          )}
          {user.role === 'supplier' && (
            <Link 
              to="/my-reports" 
              className={location.pathname === '/my-reports' ? 'active' : ''}
            >
              Reports From Buyers
            </Link>
          )}
          {user.role === 'admin' && (
            <Link 
              to="/suppliers" 
              className={location.pathname === '/suppliers' ? 'active' : ''}
            >
              Suppliers
            </Link>
          )}
          {(user.role === 'admin' || user.role === 'buyer' || user.role === 'supplier') && (
            <Link 
              to="/reports" 
              className={location.pathname === '/reports' ? 'active' : ''}
            >
              Reports
            </Link>
          )}
        </div>
        <div className="navbar-user">
          <span>👤 {user.username}</span>
          {user.role === 'admin' && <span className="badge-admin">Admin</span>}
          {user.role === 'buyer' && <span className="badge-admin" style={{background: '#17a2b8'}}>Buyer</span>}
          {user.role === 'supplier' && <span className="badge-admin" style={{background: '#28a745'}}>Supplier</span>}
          <button onClick={onLogout} className="btn-logout">Logout</button>
        </div>
      </div>
    </nav>
  );
}

export default Navbar;

