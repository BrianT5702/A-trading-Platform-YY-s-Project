import React, { useState, useEffect } from 'react';
import axios from 'axios';

function SupplierReports({ user }) {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showResponseModal, setShowResponseModal] = useState(false);
  const [selectedReport, setSelectedReport] = useState(null);
  const [responseText, setResponseText] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (user && user.role === 'supplier') {
      fetchReports();
    }
  }, [user]);

  const fetchReports = async () => {
    try {
      const response = await axios.get('/api/my-reports', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setReports(response.data);
    } catch (err) {
      console.error('Error fetching reports:', err);
      setMessage('Error loading reports');
    } finally {
      setLoading(false);
    }
  };

  const handleRespond = (report) => {
    setSelectedReport(report);
    setResponseText(report.supplier_response || '');
    setShowResponseModal(true);
  };

  const handleSubmitResponse = async (e) => {
    e.preventDefault();
    try {
      await axios.put(`/api/supplier-reports/${selectedReport.id}/respond`,
        { supplier_response: responseText },
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      setMessage('Response submitted successfully! Admin will review and resolve the report.');
      setShowResponseModal(false);
      fetchReports();
    } catch (err) {
      setMessage(err.response?.data?.error || 'Error submitting response');
    }
  };

  const getStatusBadge = (status) => {
    const badges = {
      pending: { class: 'badge-pending', text: 'Pending' },
      resolved: { class: 'badge-delivered', text: 'Resolved' }
    };
    const badge = badges[status] || badges.pending;
    return <span className={`badge ${badge.class}`}>{badge.text}</span>;
  };

  if (user?.role !== 'supplier') {
    return <div className="container">Access denied. Suppliers only.</div>;
  }

  if (loading) {
    return <div className="container">Loading reports...</div>;
  }

  const pendingReports = reports.filter(r => r.status === 'pending');
  const resolvedReports = reports.filter(r => r.status === 'resolved');

  return (
    <div className="container">
      <div className="page-header">
        <h1>📋 Buyer Reports</h1>
        <p>View and respond to reports submitted by buyers</p>
      </div>

      {message && (
        <div className={`alert ${message.includes('success') ? 'alert-success' : 'alert-error'}`} style={{ marginBottom: '20px' }}>
          {message}
        </div>
      )}

      {/* Statistics */}
      <div className="stats-grid" style={{ marginBottom: '30px' }}>
        <div className="stat-card" style={{ backgroundColor: pendingReports.length > 0 ? '#fff3cd' : 'white' }}>
          <h3 style={{ color: pendingReports.length > 0 ? '#dc3545' : 'inherit' }}>{pendingReports.length}</h3>
          <p>⚠️ Pending Reports</p>
        </div>
        <div className="stat-card">
          <h3>{resolvedReports.length}</h3>
          <p>✅ Resolved Reports</p>
        </div>
        <div className="stat-card">
          <h3>{reports.length}</h3>
          <p>📊 Total Reports</p>
        </div>
      </div>

      {/* Pending Reports */}
      {pendingReports.length > 0 && (
        <div className="card" style={{ marginBottom: '40px', border: '2px solid #ffc107' }}>
          <div style={{ marginBottom: '24px' }}>
            <h2 style={{ marginBottom: '8px', color: '#856404' }}>⚠️ Pending Reports ({pendingReports.length})</h2>
            <p style={{ color: '#856404', fontSize: '14px', margin: 0 }}>
              These reports require your response. Please address each issue and provide compensation details.
            </p>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {pendingReports.map((report) => (
              <div 
                key={report.id}
                style={{
                  padding: '20px',
                  border: '1px solid #ffc107',
                  borderRadius: '8px',
                  backgroundColor: '#fffbf0'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                  <div>
                    <h3 style={{ marginBottom: '8px', fontSize: '18px', color: '#333' }}>{report.reason}</h3>
                    {getStatusBadge(report.status)}
                  </div>
                  <div style={{ fontSize: '13px', color: '#666' }}>
                    {new Date(report.created_at).toLocaleDateString()}
                  </div>
                </div>
                
                <div style={{ fontSize: '14px', marginBottom: '12px' }}>
                  <div style={{ marginBottom: '8px' }}>
                    <strong>Reported by:</strong> {report.reporter_name}
                    {report.po_number && <span> | <strong>PO:</strong> {report.po_number}</span>}
                  </div>
                  {report.description && (
                    <div style={{ marginBottom: '8px', color: '#555' }}>
                      <strong>Issue Description:</strong> {report.description}
                    </div>
                  )}
                </div>

                {report.admin_message && (
                  <div style={{ 
                    padding: '12px', 
                    backgroundColor: '#e3f2fd', 
                    borderRadius: '6px',
                    marginBottom: '12px'
                  }}>
                    <strong style={{ color: '#1976d2' }}>📧 Admin Inquiry:</strong>
                    <p style={{ margin: '8px 0 0 0', fontSize: '14px' }}>{report.admin_message}</p>
                  </div>
                )}

                {report.supplier_response ? (
                  <div style={{ 
                    padding: '12px', 
                    backgroundColor: '#d4edda', 
                    borderRadius: '6px',
                    marginBottom: '12px'
                  }}>
                    <strong style={{ color: '#155724' }}>✓ Your Response:</strong>
                    <p style={{ margin: '8px 0 0 0', fontSize: '14px' }}>{report.supplier_response}</p>
                    <p style={{ margin: '8px 0 0 0', fontSize: '12px', color: '#666' }}>
                      Waiting for admin to mark as resolved...
                    </p>
                  </div>
                ) : (
                  <button
                    className="btn btn-primary"
                    onClick={() => handleRespond(report)}
                    style={{ padding: '10px 20px', fontSize: '14px' }}
                  >
                    📝 Respond to Report
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Resolved Reports */}
      <div className="card">
        <div style={{ marginBottom: '24px' }}>
          <h2 style={{ marginBottom: '8px' }}>✅ Resolved Reports ({resolvedReports.length})</h2>
          <p style={{ color: '#666', fontSize: '14px', margin: 0 }}>Reports that have been resolved by the administrator</p>
        </div>
        
        {resolvedReports.length === 0 ? (
          <div style={{ padding: '60px 20px', textAlign: 'center', color: '#666' }}>
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>✅</div>
            <p style={{ fontSize: '16px', margin: 0 }}>No resolved reports</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {resolvedReports.map((report) => (
              <div 
                key={report.id}
                style={{
                  padding: '20px',
                  border: '1px solid #ddd',
                  borderRadius: '8px',
                  backgroundColor: '#f8f9fa'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                  <div>
                    <h3 style={{ marginBottom: '8px', fontSize: '18px', color: '#333' }}>{report.reason}</h3>
                    {getStatusBadge(report.status)}
                  </div>
                  <div style={{ fontSize: '13px', color: '#666' }}>
                    {new Date(report.created_at).toLocaleDateString()}
                  </div>
                </div>
                
                <div style={{ fontSize: '14px', marginBottom: '12px' }}>
                  <div style={{ marginBottom: '8px' }}>
                    <strong>Reported by:</strong> {report.reporter_name}
                    {report.po_number && <span> | <strong>PO:</strong> {report.po_number}</span>}
                  </div>
                  {report.description && (
                    <div style={{ marginBottom: '8px', color: '#555' }}>
                      <strong>Issue:</strong> {report.description}
                    </div>
                  )}
                </div>

                {report.supplier_response && (
                  <div style={{ 
                    padding: '12px', 
                    backgroundColor: '#fff3cd', 
                    borderRadius: '6px',
                    marginBottom: '12px'
                  }}>
                    <strong>Your Response:</strong>
                    <p style={{ margin: '8px 0 0 0', fontSize: '14px' }}>{report.supplier_response}</p>
                  </div>
                )}

                <div style={{ 
                  padding: '12px', 
                  backgroundColor: '#d4edda', 
                  borderRadius: '6px',
                  borderLeft: '4px solid #28a745'
                }}>
                  <strong style={{ color: '#155724' }}>✓ Resolved</strong>
                  <p style={{ margin: '8px 0 0 0', fontSize: '13px', color: '#155724' }}>
                    Resolved by {report.resolved_by_name} on {new Date(report.resolved_at).toLocaleDateString()}
                  </p>
                  {report.resolution_notes && (
                    <p style={{ margin: '8px 0 0 0', fontSize: '14px' }}>
                      <strong>Resolution:</strong> {report.resolution_notes}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Response Modal */}
      {showResponseModal && selectedReport && (
        <div className="modal-overlay" onClick={() => setShowResponseModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '700px' }}>
            <div style={{ marginBottom: '24px' }}>
              <h2 style={{ marginBottom: '16px', fontSize: '24px', color: '#333' }}>Respond to Report</h2>
            </div>

            <div style={{ marginBottom: '20px' }}>
              <div style={{ padding: '16px', backgroundColor: '#f8f9fa', borderRadius: '8px', marginBottom: '16px' }}>
                <h3 style={{ marginBottom: '12px', fontSize: '16px', color: '#333' }}>Report Details</h3>
                <p style={{ margin: '5px 0', fontSize: '14px' }}><strong>Reason:</strong> {selectedReport.reason}</p>
                <p style={{ margin: '5px 0', fontSize: '14px' }}><strong>Reported by:</strong> {selectedReport.reporter_name}</p>
                {selectedReport.po_number && (
                  <p style={{ margin: '5px 0', fontSize: '14px' }}><strong>PO Number:</strong> {selectedReport.po_number}</p>
                )}
                {selectedReport.description && (
                  <p style={{ margin: '5px 0', fontSize: '14px' }}><strong>Description:</strong> {selectedReport.description}</p>
                )}
              </div>

              {selectedReport.admin_message && (
                <div style={{ padding: '16px', backgroundColor: '#e3f2fd', borderRadius: '8px', marginBottom: '16px' }}>
                  <strong style={{ color: '#1976d2' }}>📧 Admin Message:</strong>
                  <p style={{ margin: '8px 0 0 0', fontSize: '14px' }}>{selectedReport.admin_message}</p>
                </div>
              )}

              <div style={{ padding: '16px', backgroundColor: '#fff3cd', borderRadius: '8px', border: '1px solid #ffc107' }}>
                <p style={{ margin: 0, fontSize: '14px', color: '#856404' }}>
                  ℹ️ <strong>Important:</strong> Please explain what happened, apologize if necessary, and provide details about compensation you will offer to the buyer (if applicable).
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmitResponse}>
              <div className="form-group">
                <label>Your Response: *</label>
                <textarea
                  value={responseText}
                  onChange={(e) => setResponseText(e.target.value)}
                  placeholder="Explain the situation, provide compensation details (e.g., 'We apologize for the late delivery. We will provide RM 100 compensation to the buyer and ensure timely delivery in the future.')..."
                  rows="8"
                  required
                  style={{ fontSize: '14px' }}
                />
                <p style={{ fontSize: '12px', color: '#666', marginTop: '8px' }}>
                  Be professional and specific about how you will resolve the issue. Include compensation amount if applicable.
                </p>
              </div>

              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '24px' }}>
                <button 
                  type="button"
                  className="btn btn-secondary" 
                  onClick={() => setShowResponseModal(false)}
                  style={{ padding: '12px 24px', fontSize: '15px' }}
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="btn btn-primary" 
                  style={{ padding: '12px 24px', fontSize: '15px' }}
                >
                  Submit Response
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default SupplierReports;

