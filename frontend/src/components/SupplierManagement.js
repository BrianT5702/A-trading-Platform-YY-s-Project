import React, { useState, useEffect } from 'react';
import axios from 'axios';

function SupplierManagement({ user }) {
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [selectedSupplier, setSelectedSupplier] = useState(null);
  const [showReportsModal, setShowReportsModal] = useState(false);
  const [selectedSupplierReports, setSelectedSupplierReports] = useState([]);
  const [showContactSupplierModal, setShowContactSupplierModal] = useState(false);
  const [selectedReport, setSelectedReport] = useState(null);
  const [adminMessage, setAdminMessage] = useState('');
  const [compensationAmount, setCompensationAmount] = useState('');
  const [showResolveModal, setShowResolveModal] = useState(false);

  useEffect(() => {
    if (user && user.role === 'admin') {
      fetchSuppliers();
    }
  }, [user]);

  const fetchSuppliers = async () => {
    try {
      const response = await axios.get('/api/suppliers', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setSuppliers(response.data);
    } catch (err) {
      console.error('Error fetching suppliers:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchSupplierReports = async (supplierId) => {
    try {
      const response = await axios.get(`/api/suppliers/${supplierId}/reports`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setSelectedSupplierReports(response.data);
      setShowReportsModal(true);
    } catch (err) {
      console.error('Error fetching supplier reports:', err);
      alert('Error loading supplier reports');
    }
  };

  const handleContactSupplier = (report) => {
    setSelectedReport(report);
    setAdminMessage('');
    setShowReportsModal(false); // Close reports modal first
    setShowContactSupplierModal(true);
  };

  const handleSendInquiry = async (e) => {
    e.preventDefault();
    try {
      await axios.put(`/api/supplier-reports/${selectedReport.id}/inquiry`,
        { admin_message: adminMessage },
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      alert('Inquiry sent to supplier. They will be notified to respond.');
      setShowContactSupplierModal(false);
      setAdminMessage('');
      
      // Refresh and reopen reports modal
      const response = await axios.get(`/api/suppliers/${selectedReport.supplier_id}/reports`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setSelectedSupplierReports(response.data);
      setShowReportsModal(true);
    } catch (err) {
      alert(err.response?.data?.error || 'Error sending inquiry');
    }
  };

  const handleMarkResolved = (report) => {
    setSelectedReport(report);
    setCompensationAmount('');
    setShowReportsModal(false); // Close reports modal first
    setShowResolveModal(true);
  };

  const handleResolveReport = async (e) => {
    e.preventDefault();
    try {
      await axios.put(`/api/supplier-reports/${selectedReport.id}/resolve`,
        { 
          resolution_notes: `Compensation: RM ${compensationAmount}. ${selectedReport.supplier_response || 'No response'}`,
          compensation_amount: compensationAmount
        },
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      alert('Report marked as resolved');
      setShowResolveModal(false);
      setCompensationAmount('');
      
      // Refresh and reopen reports modal
      const response = await axios.get(`/api/suppliers/${selectedReport.supplier_id}/reports`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setSelectedSupplierReports(response.data);
      setShowReportsModal(true);
    } catch (err) {
      alert(err.response?.data?.error || 'Error resolving report');
    }
  };

  const handleApprove = async (id) => {
    try {
      await axios.put(`/api/suppliers/${id}/approve`, {}, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      alert('Supplier approved successfully');
      fetchSuppliers();
    } catch (err) {
      alert(err.response?.data?.error || 'Error approving supplier');
    }
  };

  const handleReject = async (id) => {
    if (window.confirm('Are you sure you want to reject this supplier?')) {
      try {
        await axios.put(`/api/suppliers/${id}/reject`, {}, {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        });
        alert('Supplier rejected successfully');
        fetchSuppliers();
      } catch (err) {
        alert(err.response?.data?.error || 'Error rejecting supplier');
      }
    }
  };

  const handleDelete = async () => {
    if (!selectedSupplier) return;
    
    try {
      await axios.delete(`/api/suppliers/${selectedSupplier.id}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      alert('Supplier removed successfully');
      setShowDeleteConfirm(false);
      setSelectedSupplier(null);
      fetchSuppliers();
    } catch (err) {
      alert(err.response?.data?.error || 'Error removing supplier');
    }
  };

  const getStatusBadge = (status) => {
    const badges = {
      pending: { class: 'badge-pending', text: 'Pending' },
      approved: { class: 'badge-delivered', text: 'Approved' },
      rejected: { class: 'badge-rejected', text: 'Rejected' }
    };
    const badge = badges[status] || badges.pending;
    return <span className={`badge ${badge.class}`}>{badge.text}</span>;
  };

  const getWarningBadge = (supplier) => {
    const pendingReports = supplier.pending_reports_count || 0;
    const totalReports = supplier.total_reports_count || 0;

    // Show warning if there are 2 or more pending reports
    if (pendingReports >= 2) {
      return (
        <span 
          className="badge" 
          style={{ 
            backgroundColor: '#dc3545', 
            color: 'white', 
            marginLeft: '8px',
            cursor: 'pointer'
          }}
          onClick={() => fetchSupplierReports(supplier.id)}
          title="Click to view reports"
        >
          ⚠️ {pendingReports} Report{pendingReports > 1 ? 's' : ''}
        </span>
      );
    }
    // Show info badge if there are resolved reports
    if (totalReports > 0) {
      return (
        <span 
          className="badge" 
          style={{ 
            backgroundColor: '#ffc107', 
            color: '#000', 
            marginLeft: '8px',
            cursor: 'pointer'
          }}
          onClick={() => fetchSupplierReports(supplier.id)}
          title="Click to view reports"
        >
          ℹ️ {totalReports} Total Report{totalReports > 1 ? 's' : ''}
        </span>
      );
    }
    return null;
  };

  if (user?.role !== 'admin') {
    return <div className="container">Access denied. Admin only.</div>;
  }

  if (loading) {
    return <div className="container">Loading suppliers...</div>;
  }

  const pendingSuppliers = suppliers.filter(s => s.status === 'pending');
  const approvedSuppliers = suppliers.filter(s => s.status === 'approved');
  const rejectedSuppliers = suppliers.filter(s => s.status === 'rejected');
  const problematicSuppliers = suppliers.filter(s => s.pending_reports_count >= 2);

  return (
    <div className="container">
      <div className="page-header">
        <h1>📋 Supplier Management</h1>
        <p>Manage supplier registrations and approvals</p>
      </div>

      {/* Statistics */}
      <div className="stats-grid" style={{ marginBottom: '30px' }}>
        <div className="stat-card">
          <h3>{pendingSuppliers.length}</h3>
          <p>Pending Approval</p>
        </div>
        <div className="stat-card">
          <h3>{approvedSuppliers.length}</h3>
          <p>Approved Suppliers</p>
        </div>
        <div className="stat-card">
          <h3>{rejectedSuppliers.length}</h3>
          <p>Rejected</p>
        </div>
        <div className="stat-card" style={{ backgroundColor: problematicSuppliers.length > 0 ? '#fff3cd' : 'white' }}>
          <h3 style={{ color: problematicSuppliers.length > 0 ? '#dc3545' : 'inherit' }}>
            {problematicSuppliers.length}
          </h3>
          <p>⚠️ Problematic Suppliers</p>
        </div>
      </div>

      {/* Problematic Suppliers Warning Section */}
      {problematicSuppliers.length > 0 && (
        <div className="card" style={{ marginBottom: '40px', border: '2px solid #dc3545', backgroundColor: '#fff5f5' }}>
          <div style={{ marginBottom: '24px' }}>
            <h2 style={{ marginBottom: '8px', color: '#dc3545' }}>⚠️ Problematic Suppliers ({problematicSuppliers.length})</h2>
            <p style={{ color: '#721c24', fontSize: '14px', margin: 0 }}>
              These suppliers have received multiple reports from buyers and may require attention
            </p>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table supplier-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Username</th>
                  <th>Email</th>
                  <th>Status</th>
                  <th>Reports</th>
                  <th style={{ textAlign: 'center', minWidth: '200px' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {problematicSuppliers.map((supplier) => (
                  <tr key={supplier.id} style={{ backgroundColor: '#ffe0e0' }}>
                    <td><strong style={{ fontSize: '16px' }}>{supplier.id}</strong></td>
                    <td style={{ fontSize: '15px', fontWeight: '500' }}>{supplier.username}</td>
                    <td style={{ fontSize: '14px', color: '#666' }}>{supplier.email}</td>
                    <td>{getStatusBadge(supplier.status)}</td>
                    <td>
                      <button 
                        className="btn btn-danger"
                        onClick={() => fetchSupplierReports(supplier.id)}
                        style={{ padding: '6px 12px', fontSize: '13px' }}
                      >
                        ⚠️ {supplier.pending_reports_count} Pending
                      </button>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
                        <button
                          className="btn btn-primary"
                          onClick={() => fetchSupplierReports(supplier.id)}
                          style={{ padding: '10px 20px', fontSize: '14px' }}
                        >
                          View Reports
                        </button>
                        <button
                          className="btn btn-danger"
                          onClick={() => {
                            setSelectedSupplier(supplier);
                            setShowDeleteConfirm(true);
                          }}
                          style={{ padding: '10px 20px', fontSize: '14px' }}
                        >
                          Remove
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Pending Suppliers */}
      {pendingSuppliers.length > 0 && (
        <div className="card" style={{ marginBottom: '40px' }}>
          <div style={{ marginBottom: '24px' }}>
            <h2 style={{ marginBottom: '8px' }}>⏳ Pending Approval ({pendingSuppliers.length})</h2>
            <p style={{ color: '#666', fontSize: '14px', margin: 0 }}>Review and approve or reject supplier registration requests</p>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table supplier-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Username</th>
                  <th>Email</th>
                  <th>Status</th>
                  <th>Registered</th>
                  <th style={{ textAlign: 'center', minWidth: '200px' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {pendingSuppliers.map((supplier) => (
                  <tr key={supplier.id}>
                    <td><strong style={{ fontSize: '16px' }}>{supplier.id}</strong></td>
                    <td style={{ fontSize: '15px', fontWeight: '500' }}>{supplier.username}</td>
                    <td style={{ fontSize: '14px', color: '#666' }}>{supplier.email}</td>
                    <td>{getStatusBadge(supplier.status)}</td>
                    <td style={{ fontSize: '14px', color: '#666' }}>{new Date(supplier.created_at).toLocaleDateString()}</td>
                    <td>
                      <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
                        <button
                          className="btn btn-primary"
                          onClick={() => handleApprove(supplier.id)}
                          style={{ padding: '10px 20px', fontSize: '14px', minWidth: '100px' }}
                        >
                          Approve
                        </button>
                        <button
                          className="btn btn-danger"
                          onClick={() => handleReject(supplier.id)}
                          style={{ padding: '10px 20px', fontSize: '14px', minWidth: '100px' }}
                        >
                          Reject
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Approved Suppliers */}
      <div className="card" style={{ marginBottom: '40px' }}>
        <div style={{ marginBottom: '24px' }}>
          <h2 style={{ marginBottom: '8px' }}>✅ Approved Suppliers ({approvedSuppliers.length})</h2>
          <p style={{ color: '#666', fontSize: '14px', margin: 0 }}>Active suppliers who can receive purchase orders</p>
        </div>
        {approvedSuppliers.length === 0 ? (
          <div style={{ padding: '60px 20px', textAlign: 'center', color: '#666' }}>
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>📭</div>
            <p style={{ fontSize: '16px', margin: 0 }}>No approved suppliers yet</p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table supplier-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Username</th>
                  <th>Email</th>
                  <th>Status</th>
                  <th>Registered</th>
                  <th style={{ textAlign: 'center', minWidth: '120px' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {approvedSuppliers.map((supplier) => (
                  <tr key={supplier.id}>
                    <td><strong style={{ fontSize: '16px' }}>{supplier.id}</strong></td>
                    <td style={{ fontSize: '15px', fontWeight: '500' }}>
                      {supplier.username}
                      {getWarningBadge(supplier)}
                    </td>
                    <td style={{ fontSize: '14px', color: '#666' }}>{supplier.email}</td>
                    <td>{getStatusBadge(supplier.status)}</td>
                    <td style={{ fontSize: '14px', color: '#666' }}>{new Date(supplier.created_at).toLocaleDateString()}</td>
                    <td>
                      <div style={{ display: 'flex', justifyContent: 'center' }}>
                        <button
                          className="btn btn-danger"
                          onClick={() => {
                            setSelectedSupplier(supplier);
                            setShowDeleteConfirm(true);
                          }}
                          style={{ padding: '10px 20px', fontSize: '14px', minWidth: '100px' }}
                        >
                          Remove
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Rejected Suppliers */}
      {rejectedSuppliers.length > 0 && (
        <div className="card">
          <div style={{ marginBottom: '24px' }}>
            <h2 style={{ marginBottom: '8px' }}>❌ Rejected Suppliers ({rejectedSuppliers.length})</h2>
            <p style={{ color: '#666', fontSize: '14px', margin: 0 }}>Suppliers whose registration requests were rejected</p>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table supplier-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Username</th>
                  <th>Email</th>
                  <th>Status</th>
                  <th>Registered</th>
                  <th style={{ textAlign: 'center', minWidth: '200px' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rejectedSuppliers.map((supplier) => (
                  <tr key={supplier.id}>
                    <td><strong style={{ fontSize: '16px' }}>{supplier.id}</strong></td>
                    <td style={{ fontSize: '15px', fontWeight: '500' }}>{supplier.username}</td>
                    <td style={{ fontSize: '14px', color: '#666' }}>{supplier.email}</td>
                    <td>{getStatusBadge(supplier.status)}</td>
                    <td style={{ fontSize: '14px', color: '#666' }}>{new Date(supplier.created_at).toLocaleDateString()}</td>
                    <td>
                      <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
                        <button
                          className="btn btn-primary"
                          onClick={() => handleApprove(supplier.id)}
                          style={{ padding: '10px 20px', fontSize: '14px', minWidth: '100px' }}
                        >
                          Approve
                        </button>
                        <button
                          className="btn btn-danger"
                          onClick={() => {
                            setSelectedSupplier(supplier);
                            setShowDeleteConfirm(true);
                          }}
                          style={{ padding: '10px 20px', fontSize: '14px', minWidth: '100px' }}
                        >
                          Remove
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="modal-overlay" onClick={() => setShowDeleteConfirm(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '500px' }}>
            <div style={{ marginBottom: '24px' }}>
              <h2 style={{ marginBottom: '16px', fontSize: '24px', color: '#333' }}>Confirm Removal</h2>
              <p style={{ fontSize: '16px', lineHeight: '1.6', color: '#555', marginBottom: '12px' }}>
                Are you sure you want to remove supplier <strong style={{ color: '#333' }}>{selectedSupplier?.username}</strong>?
              </p>
              <div style={{ 
                padding: '12px 16px', 
                backgroundColor: '#fff3cd', 
                borderRadius: '8px',
                border: '1px solid #ffc107',
                marginTop: '16px'
              }}>
                <p style={{ color: '#856404', fontSize: '14px', margin: 0, lineHeight: '1.5' }}>
                  ⚠️ Note: Suppliers with items in transit or pending delivery cannot be removed. All deliveries must be completed first.
                </p>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '32px' }}>
              <button 
                className="btn btn-secondary" 
                onClick={() => setShowDeleteConfirm(false)}
                style={{ padding: '12px 24px', fontSize: '15px', minWidth: '100px' }}
              >
                Cancel
              </button>
              <button 
                className="btn btn-danger" 
                onClick={handleDelete}
                style={{ padding: '12px 24px', fontSize: '15px', minWidth: '100px' }}
              >
                Remove
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Contact Supplier Modal */}
      {showContactSupplierModal && selectedReport && (
        <div className="modal-overlay" onClick={() => {
          setShowContactSupplierModal(false);
          setShowReportsModal(true);
        }}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '600px' }}>
            <div style={{ marginBottom: '24px' }}>
              <h2 style={{ marginBottom: '16px', fontSize: '24px', color: '#333' }}>Contact Supplier</h2>
              <p style={{ fontSize: '14px', color: '#666' }}>
                Send inquiry to <strong>{selectedReport.supplier_name}</strong> about the report
              </p>
            </div>
            <form onSubmit={handleSendInquiry}>
              <div className="form-group">
                <label>Report Details:</label>
                <div style={{ padding: '12px', backgroundColor: '#f8f9fa', borderRadius: '8px', marginBottom: '16px' }}>
                  <p style={{ margin: '5px 0', fontSize: '14px' }}><strong>Reason:</strong> {selectedReport.reason}</p>
                  <p style={{ margin: '5px 0', fontSize: '14px' }}><strong>Reported by:</strong> {selectedReport.reporter_name}</p>
                  {selectedReport.description && (
                    <p style={{ margin: '5px 0', fontSize: '14px' }}><strong>Description:</strong> {selectedReport.description}</p>
                  )}
                </div>
              </div>
              <div className="form-group">
                <label>Your Message to Supplier: *</label>
                <textarea
                  value={adminMessage}
                  onChange={(e) => setAdminMessage(e.target.value)}
                  placeholder="Ask the supplier to explain the issue and provide compensation details..."
                  rows="5"
                  required
                  style={{ fontSize: '14px' }}
                />
              </div>
              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '24px' }}>
                <button 
                  type="button"
                  className="btn btn-secondary" 
                  onClick={() => {
                    setShowContactSupplierModal(false);
                    setShowReportsModal(true);
                  }}
                  style={{ padding: '12px 24px', fontSize: '15px' }}
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="btn btn-primary" 
                  style={{ padding: '12px 24px', fontSize: '15px' }}
                >
                  Send Inquiry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Resolve Report Modal */}
      {showResolveModal && selectedReport && (
        <div className="modal-overlay" onClick={() => {
          setShowResolveModal(false);
          setShowReportsModal(true);
        }}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '600px' }}>
            <div style={{ marginBottom: '24px' }}>
              <h2 style={{ marginBottom: '16px', fontSize: '24px', color: '#333' }}>Resolve Report</h2>
            </div>
            <form onSubmit={handleResolveReport}>
              <div className="form-group">
                <label>Supplier Response:</label>
                <div style={{ padding: '12px', backgroundColor: '#f8f9fa', borderRadius: '8px', marginBottom: '16px' }}>
                  <p style={{ margin: 0, fontSize: '14px' }}>
                    {selectedReport.supplier_response || 'No response provided yet'}
                  </p>
                </div>
              </div>
              <div className="form-group">
                <label>Compensation Amount (RM): *</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={compensationAmount}
                  onChange={(e) => setCompensationAmount(e.target.value)}
                  placeholder="e.g., 150.00"
                  required
                  style={{ fontSize: '14px' }}
                />
                <p style={{ fontSize: '12px', color: '#666', marginTop: '5px' }}>
                  Enter the compensation amount agreed upon with the supplier
                </p>
              </div>
              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '24px' }}>
                <button 
                  type="button"
                  className="btn btn-secondary" 
                  onClick={() => {
                    setShowResolveModal(false);
                    setShowReportsModal(true);
                  }}
                  style={{ padding: '12px 24px', fontSize: '15px' }}
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="btn btn-success" 
                  style={{ padding: '12px 24px', fontSize: '15px' }}
                >
                  Mark as Resolved
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Supplier Reports Modal */}
      {showReportsModal && (
        <div className="modal-overlay" onClick={() => setShowReportsModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '800px', maxHeight: '80vh', overflowY: 'auto' }}>
            <div style={{ marginBottom: '24px' }}>
              <h2 style={{ marginBottom: '16px', fontSize: '24px', color: '#333' }}>
                Supplier Reports
              </h2>
              <p style={{ fontSize: '14px', color: '#666', margin: 0 }}>
                {selectedSupplierReports.length} report(s) found
              </p>
            </div>
            
            {selectedSupplierReports.length === 0 ? (
              <div style={{ padding: '40px', textAlign: 'center', color: '#666' }}>
                <p>No reports found for this supplier</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {selectedSupplierReports.map((report) => (
                  <div 
                    key={report.id}
                    style={{
                      padding: '16px',
                      border: '1px solid #ddd',
                      borderRadius: '8px',
                      backgroundColor: report.status === 'pending' ? '#fff3cd' : '#f8f9fa'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                      <div>
                        <strong style={{ fontSize: '16px' }}>{report.reason}</strong>
                        <span 
                          className={`badge ${report.status === 'pending' ? 'badge-pending' : 'badge-delivered'}`}
                          style={{ marginLeft: '8px' }}
                        >
                          {report.status}
                        </span>
                      </div>
                      <div style={{ fontSize: '13px', color: '#666' }}>
                        {new Date(report.created_at).toLocaleDateString()}
                      </div>
                    </div>
                    <div style={{ fontSize: '14px', color: '#666', marginBottom: '8px' }}>
                      <strong>Reported by:</strong> {report.reporter_name}
                      {report.po_number && ` | PO: ${report.po_number}`}
                    </div>
                    {report.description && (
                      <div style={{ fontSize: '14px', color: '#333', marginBottom: '8px' }}>
                        <strong>Description:</strong> {report.description}
                      </div>
                    )}
                    {report.admin_message && (
                      <div style={{ fontSize: '13px', backgroundColor: '#e3f2fd', padding: '10px', borderRadius: '6px', marginTop: '8px' }}>
                        <strong>Admin Inquiry:</strong> {report.admin_message}
                      </div>
                    )}
                    {report.supplier_response && (
                      <div style={{ fontSize: '13px', backgroundColor: '#fff3cd', padding: '10px', borderRadius: '6px', marginTop: '8px' }}>
                        <strong>Supplier Response:</strong> {report.supplier_response}
                      </div>
                    )}
                    {report.status === 'resolved' && (
                      <div style={{ fontSize: '13px', color: '#28a745', marginTop: '8px', paddingTop: '8px', borderTop: '1px solid #ddd' }}>
                        <strong>✓ Resolved by:</strong> {report.resolved_by_name} on {new Date(report.resolved_at).toLocaleDateString()}
                        {report.resolution_notes && <div style={{ marginTop: '5px' }}><strong>Resolution:</strong> {report.resolution_notes}</div>}
                      </div>
                    )}
                    {report.status === 'pending' && (
                      <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
                        <button
                          className="btn btn-primary"
                          onClick={() => handleContactSupplier(report)}
                          style={{ padding: '6px 12px', fontSize: '13px' }}
                        >
                          📧 Contact Supplier
                        </button>
                        {report.supplier_response && (
                          <button
                            className="btn btn-success"
                            onClick={() => handleMarkResolved(report)}
                            style={{ padding: '6px 12px', fontSize: '13px' }}
                          >
                            ✓ Mark Resolved
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
            
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '24px' }}>
              <button 
                className="btn btn-secondary" 
                onClick={() => setShowReportsModal(false)}
                style={{ padding: '12px 24px', fontSize: '15px' }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default SupplierManagement;

