import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import './Dashboard.css';

function Dashboard({ user }) {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    totalRequests: 0,
    pendingRequests: 0,
    approvedRequests: 0,
    acceptedRequests: 0,
    completedOrders: 0,
    totalInventory: 0,
    pendingDeliveries: 0,
    pendingSuppliers: 0,
    pendingMaterialRequests: 0,
    totalSuppliers: 0,
    approvedSuppliers: 0,
    supplierGroups: 0,
    pendingReports: 0,
    totalReports: 0,
    problematicSuppliers: 0,
    inTransitItems: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get('/api/dashboard', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setStats(response.data);
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="container"><div className="loading">Loading dashboard...</div></div>;
  }

  return (
    <div className="container">
      <div className="dashboard-header">
        <h1>Welcome back, {user.username}! 👋</h1>
        <p>Here's an overview of your inventory management system</p>
      </div>

      <div className="stats-grid">
        {user.role === 'buyer' && (
          <>
            <div 
              className="stat-card clickable-stat" 
              onClick={() => navigate('/requests?filter=pending')}
              title="Click to view requests waiting for supplier acceptance"
            >
              <h3>{stats.pendingRequests || 0}</h3>
              <p>Pending Requests</p>
            </div>
            <div 
              className="stat-card clickable-stat" 
              onClick={() => navigate('/requests?filter=accepted')}
              title="Click to view requests accepted by suppliers"
            >
              <h3>{stats.acceptedRequests || 0}</h3>
              <p>Accepted Requests</p>
            </div>
            <div 
              className="stat-card clickable-stat" 
              onClick={() => navigate('/purchase-orders?filter=shipping')}
              title="Click to view orders currently being shipped"
            >
              <h3>{stats.pendingDeliveries || 0}</h3>
              <p>Pending Deliveries</p>
            </div>
            <div 
              className="stat-card clickable-stat" 
              onClick={() => navigate('/purchase-orders?filter=delivered')}
              title="Click to view completed/delivered orders"
            >
              <h3>{stats.completedOrders || 0}</h3>
              <p>Completed Orders</p>
            </div>
          </>
        )}
        
        {user.role === 'admin' && (
          <>
            <div 
              className="stat-card clickable-stat" 
              onClick={() => navigate('/suppliers')}
              title="Click to manage suppliers"
            >
              <h3>{stats.approvedSuppliers || 0}<span style={{ fontSize: '16px', color: '#999' }}> / {stats.totalSuppliers || 0}</span></h3>
              <p>👥 Approved Suppliers</p>
            </div>
            <div 
              className="stat-card clickable-stat" 
              onClick={() => navigate('/suppliers')}
              title="Click to review pending supplier registrations"
              style={{
                background: (stats.pendingSuppliers || 0) > 0 ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' : undefined,
                color: (stats.pendingSuppliers || 0) > 0 ? 'white' : undefined
              }}
            >
              <h3>{stats.pendingSuppliers || 0}</h3>
              <p>⏳ Pending Suppliers</p>
            </div>
            <div 
              className="stat-card clickable-stat" 
              onClick={() => navigate('/suppliers')}
              title="Click to view suppliers with multiple reports"
              style={{
                background: (stats.problematicSuppliers || 0) > 0 ? 'linear-gradient(135deg, #ff6b6b 0%, #ee5a6f 100%)' : undefined,
                color: (stats.problematicSuppliers || 0) > 0 ? 'white' : undefined,
                position: 'relative'
              }}
            >
              <h3>{stats.problematicSuppliers || 0}</h3>
              <p>⚠️ Problematic Suppliers</p>
              {(stats.problematicSuppliers || 0) > 0 && (
                <div style={{ 
                  position: 'absolute', 
                  top: '10px', 
                  right: '10px', 
                  fontSize: '24px',
                  animation: 'pulse 2s infinite'
                }}>
                  🔔
                </div>
              )}
            </div>
            <div 
              className="stat-card clickable-stat" 
              onClick={() => navigate('/requests?status=approved')}
              title="Click to view approved requests"
            >
              <h3>{stats.approvedRequests || 0}</h3>
              <p>✅ Approved Requests</p>
            </div>
          </>
        )}
        
        {/* Supplier stats */}
        {user.role === 'supplier' && (
          <>
            <div 
              className="stat-card clickable-stat" 
              onClick={() => navigate('/requests')}
              title="Click to view assigned material requests"
              style={{ position: 'relative' }}
            >
              <h3>{stats.totalRequests || 0}</h3>
              <p>Assigned Requests</p>
              {stats.pendingMaterialRequests > 0 && (
                <span className="notification-badge" title={`${stats.pendingMaterialRequests} pending requests`}>
                  {stats.pendingMaterialRequests}
                </span>
              )}
            </div>
            <div 
              className="stat-card clickable-stat" 
              onClick={() => navigate('/requests')}
              title="Click to view pending material requests"
              style={{ 
                position: 'relative',
                background: stats.pendingMaterialRequests > 0 ? 'linear-gradient(135deg, #ff6b6b 0%, #ee5a6f 100%)' : undefined,
                color: stats.pendingMaterialRequests > 0 ? 'white' : undefined
              }}
            >
              <h3>{stats.pendingMaterialRequests || 0}</h3>
              <p>Pending Requests {stats.pendingMaterialRequests > 0 ? '⚠️' : ''}</p>
              {stats.pendingMaterialRequests > 0 && (
                <div style={{ 
                  position: 'absolute', 
                  top: '10px', 
                  right: '10px', 
                  fontSize: '24px',
                  animation: 'pulse 2s infinite'
                }}>
                  🔔
                </div>
              )}
            </div>
            <div 
              className="stat-card clickable-stat" 
              onClick={() => navigate('/requests?status=approved')}
              title="Click to view approved requests"
            >
              <h3>{stats.approvedRequests || 0}</h3>
              <p>Accepted Requests</p>
            </div>
          </>
        )}
        
        {user.role === 'supplier' && (
          <>
            <div 
              className="stat-card clickable-stat" 
              onClick={() => navigate('/inventory')}
              title="Click to view inventory"
            >
              <h3>{stats.totalInventory || 0}</h3>
              <p>Inventory Items</p>
            </div>
            <div 
              className="stat-card clickable-stat" 
              onClick={() => navigate('/purchase-orders?status=pending')}
              title="Click to view pending deliveries"
            >
              <h3>{stats.pendingDeliveries || 0}</h3>
              <p>Pending Deliveries</p>
            </div>
          </>
        )}
        
        {user.role === 'admin' && (
          <>
            <div 
              className="stat-card clickable-stat" 
              onClick={() => navigate('/purchase-orders?filter=shipping')}
              title="Click to view items currently in transit"
              style={{
                background: (stats.inTransitItems || 0) > 0 ? 'linear-gradient(135deg, #17a2b8 0%, #138496 100%)' : undefined,
                color: (stats.inTransitItems || 0) > 0 ? 'white' : undefined
              }}
            >
              <h3>{stats.inTransitItems || 0}</h3>
              <p>🚚 Items In Transit</p>
            </div>
            <div 
              className="stat-card clickable-stat" 
              onClick={() => navigate('/purchase-orders')}
              title="Click to view all deliveries"
            >
              <h3>{stats.pendingDeliveries || 0}</h3>
              <p>📦 Pending Deliveries</p>
            </div>
            <div 
              className="stat-card clickable-stat" 
              onClick={() => navigate('/suppliers')}
              title="Click to view supplier reports"
              style={{
                background: (stats.pendingReports || 0) > 0 ? 'linear-gradient(135deg, #ffc107 0%, #ff9800 100%)' : undefined,
                color: (stats.pendingReports || 0) > 0 ? '#000' : undefined
              }}
            >
              <h3>{stats.pendingReports || 0}<span style={{ fontSize: '16px', color: (stats.pendingReports || 0) > 0 ? '#333' : '#999' }}> / {stats.totalReports || 0}</span></h3>
              <p>📋 Pending Reports</p>
            </div>
            <div 
              className="stat-card clickable-stat" 
              onClick={() => navigate('/requests')}
              title="Click to manage material requests"
            >
              <h3>{stats.pendingRequests || 0}<span style={{ fontSize: '16px', color: '#999' }}> / {stats.totalRequests || 0}</span></h3>
              <p>📝 Material Requests</p>
            </div>
          </>
        )}
      </div>

      <div className="card">
        <h2>Quick Actions</h2>
        <div className="quick-actions">
          {user.role === 'buyer' && (
            <>
              <a href="/requests" className="action-btn">
                ➕ Create Material Request
              </a>
              <a href="/purchase-orders" className="action-btn">
                📋 Track Delivery Orders
              </a>
              <a href="/reports" className="action-btn">
                📊 Generate Reports
              </a>
            </>
          )}
          
          {user.role === 'supplier' && (
            <>
              <a 
                href="/requests" 
                className="action-btn" 
                style={{ position: 'relative' }}
              >
                📨 Material Requests
                {stats.pendingMaterialRequests > 0 && (
                  <span className="notification-badge-action" title={`${stats.pendingMaterialRequests} new requests`}>
                    {stats.pendingMaterialRequests}
                  </span>
                )}
              </a>
              <a href="/purchase-orders" className="action-btn">
                📋 View Purchase Orders
              </a>
              <a href="/inventory" className="action-btn">
                📦 Manage Inventory
              </a>
              <a href="/reports" className="action-btn">
                📊 Generate Reports
              </a>
            </>
          )}
          
          {user.role === 'admin' && (
            <>
              <a href="/requests" className="action-btn">
                ➕ Manage Requests
              </a>
              <a href="/purchase-orders" className="action-btn">
                📋 View Purchase Orders
              </a>
              <a href="/reports" className="action-btn">
                📊 Generate Reports
              </a>
              <a href="/suppliers" className="action-btn">
                👥 Manage Suppliers
              </a>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default Dashboard;

