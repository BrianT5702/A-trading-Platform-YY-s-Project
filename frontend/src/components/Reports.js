import React, { useState } from 'react';
import axios from 'axios';

function Reports({ user }) {
  const [reportType, setReportType] = useState(
    user.role === 'buyer' ? 'my-requests' :
    user.role === 'supplier' ? 'inventory-sales' :
    'summary'
  );
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const generateReport = async () => {
    setLoading(true);
    setError('');
    try {
      const token = localStorage.getItem('token');
      const params = { type: reportType };
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      const response = await axios.get('/api/reports', {
        params,
        headers: { Authorization: `Bearer ${token}` }
      });
      setReportData(response.data);
    } catch (error) {
      console.error('Error generating report:', error);
      setError(error.response?.data?.error || 'Failed to generate report. Please try again.');
      setReportData(null);
    } finally {
      setLoading(false);
    }
  };

  const renderBuyerReports = () => {
    if (!reportData) return null;

    if (reportType === 'my-requests') {
      return (
        <div>
          <h3 style={{ marginBottom: '20px', color: '#333' }}>My Material Requests Statistics</h3>
          <div className="stats-grid">
            <div className="stat-card">
              <h3>{reportData.totalRequests || 0}</h3>
              <p>Total Requests</p>
            </div>
            <div className="stat-card">
              <h3 style={{ color: '#ffc107' }}>{reportData.pendingRequests || 0}</h3>
              <p>Pending</p>
            </div>
            <div className="stat-card">
              <h3 style={{ color: '#28a745' }}>{reportData.acceptedRequests || 0}</h3>
              <p>Accepted</p>
            </div>
            <div className="stat-card">
              <h3 style={{ color: '#dc3545' }}>{reportData.rejectedRequests || 0}</h3>
              <p>Rejected</p>
            </div>
          </div>

          <h3 style={{ marginTop: '30px', marginBottom: '20px', color: '#333' }}>My Orders Status</h3>
          <div className="stats-grid">
            <div className="stat-card">
              <h3>{reportData.totalOrders || 0}</h3>
              <p>Total Orders</p>
            </div>
            <div className="stat-card">
              <h3 style={{ color: '#ffc107' }}>{reportData.pendingOrders || 0}</h3>
              <p>Preparing</p>
            </div>
            <div className="stat-card">
              <h3 style={{ color: '#17a2b8' }}>{reportData.shippingOrders || 0}</h3>
              <p>Shipping</p>
            </div>
            <div className="stat-card">
              <h3 style={{ color: '#28a745' }}>{reportData.deliveredOrders || 0}</h3>
              <p>Delivered</p>
            </div>
          </div>

          <h3 style={{ marginTop: '30px', marginBottom: '20px', color: '#333' }}>Spending Summary</h3>
          <div className="stats-grid">
            <div className="stat-card">
              <h3 style={{ color: '#667eea' }}>RM {(reportData.totalSpent || 0).toFixed(2)}</h3>
              <p>Total Spent</p>
            </div>
            <div className="stat-card">
              <h3 style={{ color: '#764ba2' }}>RM {(reportData.avgOrderValue || 0).toFixed(2)}</h3>
              <p>Average Order Value</p>
            </div>
            <div className="stat-card">
              <h3 style={{ color: '#28a745' }}>
                {reportData.totalRequests > 0 
                  ? ((reportData.acceptedRequests / reportData.totalRequests) * 100).toFixed(1) 
                  : 0}%
              </h3>
              <p>Acceptance Rate</p>
            </div>
            <div className="stat-card">
              <h3 style={{ color: '#17a2b8' }}>
                {reportData.totalOrders > 0 
                  ? ((reportData.deliveredOrders / reportData.totalOrders) * 100).toFixed(1) 
                  : 0}%
              </h3>
              <p>Delivery Rate</p>
            </div>
          </div>
        </div>
      );
    }

    return null;
  };

  const renderSupplierReports = () => {
    if (!reportData) return null;

    if (reportType === 'inventory-sales') {
      return (
        <div>
          <h3 style={{ marginBottom: '20px', color: '#333' }}>My Inventory Overview</h3>
          <div className="stats-grid">
            <div className="stat-card">
              <h3>{reportData.totalItems || 0}</h3>
              <p>Total Items</p>
            </div>
            <div className="stat-card">
              <h3 style={{ color: '#667eea' }}>{reportData.totalQuantity || 0}</h3>
              <p>Total Quantity</p>
            </div>
            <div className="stat-card">
              <h3 style={{ color: '#28a745' }}>RM {(reportData.totalInventoryValue || 0).toFixed(2)}</h3>
              <p>Total Inventory Value</p>
            </div>
            <div className="stat-card">
              <h3 style={{ color: '#764ba2' }}>RM {(reportData.avgPricePerUnit || 0).toFixed(2)}</h3>
              <p>Avg Price/Unit</p>
            </div>
          </div>

          <h3 style={{ marginTop: '30px', marginBottom: '20px', color: '#333' }}>Sales Performance</h3>
          <div className="stats-grid">
            <div className="stat-card">
              <h3>{reportData.totalSales || 0}</h3>
              <p>Total Sales</p>
            </div>
            <div className="stat-card">
              <h3 style={{ color: '#28a745' }}>RM {(reportData.totalRevenue || 0).toFixed(2)}</h3>
              <p>Total Revenue</p>
            </div>
            <div className="stat-card">
              <h3 style={{ color: '#17a2b8' }}>{reportData.pendingSales || 0}</h3>
              <p>Pending Orders</p>
            </div>
            <div className="stat-card">
              <h3 style={{ color: '#ffc107' }}>{reportData.completedSales || 0}</h3>
              <p>Completed Sales</p>
            </div>
          </div>

          <h3 style={{ marginTop: '30px', marginBottom: '20px', color: '#333' }}>Top Selling Materials</h3>
          {reportData.topMaterials && reportData.topMaterials.length > 0 ? (
            <table className="table">
              <thead>
                <tr>
                  <th>Material</th>
                  <th>Unit</th>
                  <th>Stock Left</th>
                  <th>Price/Unit (RM)</th>
                  <th>Total Value (RM)</th>
                </tr>
              </thead>
              <tbody>
                {reportData.topMaterials.map((item, index) => (
                  <tr key={index}>
                    <td><strong>{item.material_name}</strong></td>
                    <td>{item.material_unit}</td>
                    <td style={{ 
                      color: item.quantity < 10 ? '#dc3545' : '#28a745',
                      fontWeight: 'bold'
                    }}>
                      {item.quantity}
                    </td>
                    <td>RM {parseFloat(item.price_per_unit).toFixed(2)}</td>
                    <td style={{ fontWeight: 'bold' }}>
                      RM {(item.quantity * item.price_per_unit).toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p style={{ textAlign: 'center', color: '#999', padding: '20px' }}>
              No inventory data available
            </p>
          )}
        </div>
      );
    }

    return null;
  };

  const renderAdminReports = () => {
    if (!reportData) return null;

    if (reportType === 'summary') {
      return (
        <div>
          <h3 style={{ marginBottom: '20px', color: '#333' }}>System Overview</h3>
          <div className="stats-grid">
            <div className="stat-card">
              <h3>{reportData.totalRequests || 0}</h3>
              <p>Total Requests</p>
            </div>
            <div className="stat-card">
              <h3 style={{ color: '#ffc107' }}>{reportData.pendingRequests || 0}</h3>
              <p>Pending</p>
            </div>
            <div className="stat-card">
              <h3 style={{ color: '#28a745' }}>{reportData.approvedRequests || 0}</h3>
              <p>Approved</p>
            </div>
            <div className="stat-card">
              <h3 style={{ color: '#dc3545' }}>{reportData.rejectedRequests || 0}</h3>
              <p>Rejected</p>
            </div>
          </div>

          <h3 style={{ marginTop: '30px', marginBottom: '20px', color: '#333' }}>Purchase Orders</h3>
          <div className="stats-grid">
            <div className="stat-card">
              <h3>{reportData.totalPurchaseOrders || 0}</h3>
              <p>Total POs</p>
            </div>
            <div className="stat-card">
              <h3 style={{ color: '#ffc107' }}>{reportData.pendingPurchaseOrders || 0}</h3>
              <p>Pending</p>
            </div>
            <div className="stat-card">
              <h3 style={{ color: '#17a2b8' }}>{reportData.completedPurchaseOrders || 0}</h3>
              <p>Completed</p>
            </div>
            <div className="stat-card">
              <h3 style={{ color: '#28a745' }}>RM {(reportData.totalPurchaseAmount || 0).toFixed(2)}</h3>
              <p>Total Amount</p>
            </div>
          </div>

          <h3 style={{ marginTop: '30px', marginBottom: '20px', color: '#333' }}>Deliveries</h3>
          <div className="stats-grid">
            <div className="stat-card">
              <h3>{reportData.totalDeliveries || 0}</h3>
              <p>Total</p>
            </div>
            <div className="stat-card">
              <h3 style={{ color: '#ffc107' }}>{reportData.pendingDeliveries || 0}</h3>
              <p>Pending</p>
            </div>
            <div className="stat-card">
              <h3 style={{ color: '#28a745' }}>{reportData.deliveredOrders || 0}</h3>
              <p>Delivered</p>
            </div>
            <div className="stat-card">
              <h3 style={{ color: '#667eea' }}>
                {reportData.totalDeliveries > 0 
                  ? ((reportData.deliveredOrders / reportData.totalDeliveries) * 100).toFixed(1) 
                  : 0}%
              </h3>
              <p>Completion Rate</p>
            </div>
          </div>
        </div>
      );
    }

    if (reportType === 'requests' && Array.isArray(reportData)) {
      return (
        <table className="table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Material</th>
              <th>Quantity</th>
              <th>Requester</th>
              <th>Status</th>
              <th>PO Number</th>
              <th>Delivery</th>
              <th>Date</th>
            </tr>
          </thead>
          <tbody>
            {reportData.length === 0 ? (
              <tr>
                <td colSpan="8" style={{ textAlign: 'center', padding: '40px' }}>
                  No data found
                </td>
              </tr>
            ) : (
              reportData.map((item) => (
                <tr key={item.id}>
                  <td>#{item.id}</td>
                  <td>{item.item_name}</td>
                  <td>{item.quantity} {item.unit}</td>
                  <td>{item.username}</td>
                  <td>
                    <span className={`badge badge-${item.status}`}>
                      {item.status}
                    </span>
                  </td>
                  <td>{item.po_number || '-'}</td>
                  <td>
                    {item.delivery_status && (
                      <span className={`badge ${
                        item.delivery_status === 'delivered' ? 'badge-delivered' : 'badge-pending'
                      }`}>
                        {item.delivery_status}
                      </span>
                    )}
                  </td>
                  <td>{new Date(item.created_at).toLocaleDateString()}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      );
    }

    return null;
  };

  const renderReport = () => {
    if (!reportData) {
      return (
        <div style={{ textAlign: 'center', padding: '40px', color: '#666' }}>
          Click "Generate Report" to view data
        </div>
      );
    }

    if (user.role === 'buyer') {
      return renderBuyerReports();
    } else if (user.role === 'supplier') {
      return renderSupplierReports();
    } else if (user.role === 'admin') {
      return renderAdminReports();
    }

    return null;
  };

  const getReportOptions = () => {
    if (user.role === 'buyer') {
      return (
        <>
          <option value="my-requests">My Requests & Orders Statistics</option>
        </>
      );
    } else if (user.role === 'supplier') {
      return (
        <>
          <option value="inventory-sales">Inventory & Sales Report</option>
        </>
      );
    } else if (user.role === 'admin') {
      return (
        <>
          <option value="summary">System Summary</option>
          <option value="requests">All Material Requests</option>
        </>
      );
    }
  };

  return (
    <div className="container">
      <div className="card">
        <h2>Reports & Analytics</h2>
        <p style={{ color: '#666', marginBottom: '20px' }}>
          {user.role === 'buyer' && 'View statistics for your material requests and orders'}
          {user.role === 'supplier' && 'Track your inventory levels, sales, and revenue'}
          {user.role === 'admin' && 'View comprehensive system reports and analytics'}
        </p>
        
        {error && (
          <div className="alert alert-error">
            {error}
          </div>
        )}

        <div className="form-group">
          <label>Report Type</label>
          <select
            value={reportType}
            onChange={(e) => {
              setReportType(e.target.value);
              setReportData(null);
            }}
          >
            {getReportOptions()}
          </select>
        </div>

        {reportType === 'requests' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '20px' }}>
            <div className="form-group">
              <label>Start Date (Optional)</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label>End Date (Optional)</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          </div>
        )}

        <button className="btn btn-primary" onClick={generateReport} disabled={loading}>
          {loading ? 'Generating...' : 'Generate Report'}
        </button>
      </div>

      <div className="card">
        <h2>Report Results</h2>
        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#666' }}>
            Loading report data...
          </div>
        ) : (
          renderReport()
        )}
      </div>
    </div>
  );
}

export default Reports;
