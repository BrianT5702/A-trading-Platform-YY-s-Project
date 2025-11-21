import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { MATERIALS_CATALOG, getCategories, getMaterialsByCategory } from '../materials';

function MaterialRequests({ user }) {
  const [searchParams] = useSearchParams();
  const [requests, setRequests] = useState([]);
  const [filteredRequests, setFilteredRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [message, setMessage] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');

  // Form state
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedMaterial, setSelectedMaterial] = useState(null);
  const [quantity, setQuantity] = useState('');
  const [description, setDescription] = useState('');
  
  // Available suppliers state
  const [availableSuppliers, setAvailableSuppliers] = useState([]);
  const [loadingSuppliers, setLoadingSuppliers] = useState(false);
  const [selectedSupplier, setSelectedSupplier] = useState(null);

  // Supplier action states
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');

  const categories = getCategories();

  useEffect(() => {
    fetchRequests();
  }, [user]);

  useEffect(() => {
    // Apply filter from URL params
    const filter = searchParams.get('filter') || 'all';
    setActiveFilter(filter);
    applyFilter(filter);
  }, [searchParams, requests]);

  const fetchRequests = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get('/api/requests', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setRequests(response.data);
    } catch (error) {
      console.error('Error fetching requests:', error);
    } finally {
      setLoading(false);
    }
  };

  const applyFilter = (filter) => {
    let filtered = requests;
    
    switch(filter) {
      case 'pending':
        filtered = requests.filter(req => req.status === 'pending');
        break;
      case 'accepted':
        filtered = requests.filter(req => req.status === 'approved');
        break;
      case 'rejected':
        filtered = requests.filter(req => req.status === 'rejected');
        break;
      default:
        filtered = requests;
    }
    
    setFilteredRequests(filtered);
  };

  const handleCategoryChange = (e) => {
    const category = e.target.value;
    setSelectedCategory(category);
    setSelectedMaterial(null);
    setAvailableSuppliers([]);
    setSelectedSupplier(null);
  };

  const handleMaterialChange = (e) => {
    const materialId = parseInt(e.target.value);
    const material = MATERIALS_CATALOG.find(m => m.id === materialId);
    setSelectedMaterial(material);
    setAvailableSuppliers([]);
    setSelectedSupplier(null);
    
    // Auto-fetch suppliers if quantity is already set
    if (material && quantity) {
      fetchAvailableSuppliers(materialId, quantity);
    }
  };

  const handleQuantityChange = (e) => {
    const qty = e.target.value;
    setQuantity(qty);
    
    // Fetch suppliers when quantity changes
    if (selectedMaterial && qty) {
      fetchAvailableSuppliers(selectedMaterial.id, qty);
    } else {
      setAvailableSuppliers([]);
      setSelectedSupplier(null);
    }
  };

  const fetchAvailableSuppliers = async (materialId, requestedQuantity) => {
    setLoadingSuppliers(true);
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(
        `/api/materials/${materialId}/suppliers?quantity=${requestedQuantity}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setAvailableSuppliers(response.data);
      if (response.data.length > 0) {
        // Auto-select first (cheapest) supplier
        setSelectedSupplier(response.data[0]);
      }
    } catch (error) {
      console.error('Error fetching suppliers:', error);
      setAvailableSuppliers([]);
    } finally {
      setLoadingSuppliers(false);
    }
  };

  const handleSupplierSelect = (supplier) => {
    setSelectedSupplier(supplier);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');

    if (!selectedMaterial || !quantity || !selectedSupplier) {
      setMessage('Please fill in all fields and select a supplier');
      return;
    }

    try {
      const token = localStorage.getItem('token');
      await axios.post('/api/requests', {
        material_id: selectedMaterial.id,
        quantity: parseFloat(quantity),
        description,
        supplier_id: selectedSupplier.supplier_id,
        price_per_unit: selectedSupplier.price_per_unit
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setMessage('Material request created successfully!');
      resetForm();
      fetchRequests();
    } catch (error) {
      setMessage(error.response?.data?.error || 'Error creating request');
    }
  };

  const resetForm = () => {
    setShowForm(false);
    setSelectedCategory('');
    setSelectedMaterial(null);
    setQuantity('');
    setDescription('');
    setAvailableSuppliers([]);
    setSelectedSupplier(null);
  };

  const getTotalPrice = () => {
    if (selectedSupplier && quantity) {
      return (selectedSupplier.price_per_unit * parseFloat(quantity)).toFixed(2);
    }
    return '0.00';
  };

  const handleAcceptRequest = async (requestId) => {
    if (!window.confirm('Accept this material request? A purchase order will be generated.')) {
      return;
    }

    try {
      const token = localStorage.getItem('token');
      await axios.put(`/api/requests/${requestId}/accept`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMessage('Request accepted successfully! Purchase order has been generated.');
      fetchRequests();
    } catch (error) {
      setMessage(error.response?.data?.error || 'Error accepting request');
    }
  };

  const handleRejectClick = (request) => {
    setSelectedRequest(request);
    setRejectionReason('');
    setShowRejectModal(true);
  };

  const handleRejectSubmit = async (e) => {
    e.preventDefault();
    
    try {
      const token = localStorage.getItem('token');
      await axios.put(`/api/requests/${selectedRequest.id}/reject-supplier`, 
        { rejection_reason: rejectionReason },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setMessage('Request rejected');
      setShowRejectModal(false);
      setSelectedRequest(null);
      setRejectionReason('');
      fetchRequests();
    } catch (error) {
      setMessage(error.response?.data?.error || 'Error rejecting request');
    }
  };

  if (loading) {
    return <div className="container"><div className="loading">Loading...</div></div>;
  }

  return (
    <div className="container">
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <div>
            <h2>Material Requests</h2>
            <p style={{ color: '#666', margin: 0 }}>
              {user.role === 'buyer' 
                ? 'Request construction materials from available suppliers'
                : user.role === 'supplier'
                ? 'View and manage material requests'
                : 'Manage all material requests'}
            </p>
          </div>
          {user.role === 'buyer' && (
            <button className="btn btn-primary" onClick={() => setShowForm(true)}>
              + New Request
            </button>
          )}
        </div>

        {message && (
          <div className={`alert ${message.includes('success') ? 'alert-success' : 'alert-error'}`}>
            {message}
          </div>
        )}

        {/* Filter Buttons for Buyers */}
        {user.role === 'buyer' && (
          <div style={{ display: 'flex', gap: '10px', marginBottom: '20px', flexWrap: 'wrap' }}>
            <button
              className={`btn ${activeFilter === 'all' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => {
                setActiveFilter('all');
                applyFilter('all');
              }}
              style={{ padding: '8px 16px', fontSize: '14px' }}
            >
              All ({requests.length})
            </button>
            <button
              className={`btn ${activeFilter === 'pending' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => {
                setActiveFilter('pending');
                applyFilter('pending');
              }}
              style={{ padding: '8px 16px', fontSize: '14px' }}
            >
              ⏳ Pending ({requests.filter(r => r.status === 'pending').length})
            </button>
            <button
              className={`btn ${activeFilter === 'accepted' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => {
                setActiveFilter('accepted');
                applyFilter('accepted');
              }}
              style={{ padding: '8px 16px', fontSize: '14px' }}
            >
              ✅ Accepted ({requests.filter(r => r.status === 'approved').length})
            </button>
            <button
              className={`btn ${activeFilter === 'rejected' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => {
                setActiveFilter('rejected');
                applyFilter('rejected');
              }}
              style={{ padding: '8px 16px', fontSize: '14px' }}
            >
              ❌ Rejected ({requests.filter(r => r.status === 'rejected').length})
            </button>
          </div>
        )}

        {/* Requests Table */}
        {(user.role === 'buyer' ? filteredRequests : requests).length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px', background: '#f8f9fa', borderRadius: '12px' }}>
            <h3 style={{ color: '#999', marginBottom: '10px' }}>
              {user.role === 'buyer' && activeFilter !== 'all' 
                ? `No ${activeFilter} requests` 
                : 'No material requests'}
            </h3>
            <p style={{ color: '#999' }}>
              {user.role === 'buyer' 
                ? activeFilter !== 'all' 
                  ? `You don't have any ${activeFilter} requests`
                  : 'Create your first material request' 
                : 'No requests assigned to you'}
            </p>
          </div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>ID</th>
                {user.role === 'supplier' && <th>Buyer</th>}
                <th>Material</th>
                <th>Quantity</th>
                <th>Unit</th>
                {user.role === 'buyer' && <th>Supplier</th>}
                <th>Price/Unit (RM)</th>
                <th>Total Price (RM)</th>
                <th>Status</th>
                <th>Date</th>
                {user.role === 'supplier' && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {(user.role === 'buyer' ? filteredRequests : requests).map((request) => (
                <tr key={request.id}>
                  <td><strong style={{ color: '#667eea' }}>#{request.id}</strong></td>
                  {user.role === 'supplier' && (
                    <td><strong>{request.requester_name || 'N/A'}</strong></td>
                  )}
                  <td>{request.item_name}</td>
                  <td><strong>{request.quantity}</strong></td>
                  <td>{request.unit}</td>
                  {user.role === 'buyer' && (
                    <td>{request.selected_supplier_name || 'N/A'}</td>
                  )}
                  <td>
                    {request.price_per_unit ? `RM ${parseFloat(request.price_per_unit).toFixed(2)}` : '-'}
                  </td>
                  <td style={{ fontWeight: 'bold', fontSize: '16px', color: '#667eea' }}>
                    {request.total_price ? `RM ${parseFloat(request.total_price).toFixed(2)}` : '-'}
                  </td>
                  <td>
                    <span className={`badge badge-${request.status}`}>
                      {request.status}
                    </span>
                  </td>
                  <td>{new Date(request.created_at).toLocaleDateString()}</td>
                  {user.role === 'supplier' && (
                    <td>
                      {request.status === 'pending' ? (
                        <div style={{ display: 'flex', gap: '5px' }}>
                          <button
                            className="btn btn-success"
                            style={{ padding: '6px 12px', fontSize: '12px' }}
                            onClick={() => handleAcceptRequest(request.id)}
                          >
                            Accept
                          </button>
                          <button
                            className="btn btn-danger"
                            style={{ padding: '6px 12px', fontSize: '12px' }}
                            onClick={() => handleRejectClick(request)}
                          >
                            Reject
                          </button>
                        </div>
                      ) : request.status === 'approved' ? (
                        <span style={{ color: '#28a745', fontWeight: 'bold', fontSize: '12px' }}>
                          ✓ Accepted
                        </span>
                      ) : (
                        <span style={{ color: '#999', fontSize: '12px' }}>
                          {request.status}
                        </span>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Reject Modal */}
      {showRejectModal && selectedRequest && (
        <div className="modal-overlay" onClick={() => setShowRejectModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Reject Material Request</h3>
              <button className="close-btn" onClick={() => setShowRejectModal(false)}>&times;</button>
            </div>

            <div style={{ background: '#fff3cd', padding: '15px', borderRadius: '8px', marginBottom: '20px' }}>
              <p><strong>Request ID:</strong> #{selectedRequest.id}</p>
              <p><strong>Material:</strong> {selectedRequest.item_name}</p>
              <p><strong>Quantity:</strong> {selectedRequest.quantity} {selectedRequest.unit}</p>
              <p><strong>Buyer:</strong> {selectedRequest.requester_name}</p>
            </div>

            <form onSubmit={handleRejectSubmit}>
              <div className="form-group">
                <label>Rejection Reason *</label>
                <textarea
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="Please provide a reason for rejection..."
                  rows="4"
                  required
                />
              </div>

              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowRejectModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-danger">
                  Confirm Rejection
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      

      {/* New Request Form Modal */}
      {showForm && (
        <div className="modal-overlay" onClick={resetForm}>
          <div className="modal-content" style={{ maxWidth: '700px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>New Material Request</h3>
              <button className="close-btn" onClick={resetForm}>&times;</button>
            </div>

            <form onSubmit={handleSubmit}>
              {/* Step 1: Select Material */}
              <div style={{ background: '#f8f9fa', padding: '15px', borderRadius: '8px', marginBottom: '20px' }}>
                <h4 style={{ marginBottom: '15px', color: '#667eea' }}>Step 1: Select Material</h4>
                
                <div className="form-group">
                  <label>Category *</label>
                  <select
                    value={selectedCategory}
                    onChange={handleCategoryChange}
                    required
                  >
                    <option value="">Select a category</option>
                    {categories.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                {selectedCategory && (
                  <div className="form-group">
                    <label>Material *</label>
                    <select
                      value={selectedMaterial?.id || ''}
                      onChange={handleMaterialChange}
                      required
                    >
                      <option value="">Select a material</option>
                      {getMaterialsByCategory(selectedCategory).map(mat => (
                        <option key={mat.id} value={mat.id}>
                          {mat.name} ({mat.unit})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {selectedMaterial && (
                  <div className="form-group">
                    <label>Quantity Required *</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      value={quantity}
                      onChange={handleQuantityChange}
                      placeholder={`Enter quantity in ${selectedMaterial.unit}`}
                      required
                    />
                  </div>
                )}

                <div className="form-group">
                  <label>Description (optional)</label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Add any special requirements or notes..."
                    rows="3"
                  />
                </div>
              </div>

              {/* Step 2: Select Supplier */}
              {selectedMaterial && quantity && (
                <div style={{ background: '#fff3cd', padding: '15px', borderRadius: '8px', marginBottom: '20px' }}>
                  <h4 style={{ marginBottom: '15px', color: '#856404' }}>Step 2: Select Supplier</h4>
                  
                  {loadingSuppliers ? (
                    <p style={{ textAlign: 'center', padding: '20px', color: '#666' }}>
                      Finding available suppliers...
                    </p>
                  ) : availableSuppliers.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '20px', background: '#fff', borderRadius: '8px' }}>
                      <p style={{ color: '#dc3545', fontWeight: 'bold', marginBottom: '10px' }}>
                        ⚠️ No suppliers have this material in stock
                      </p>
                      <p style={{ color: '#666', fontSize: '14px' }}>
                        Requested: {quantity} {selectedMaterial.unit} of {selectedMaterial.name}
                      </p>
                    </div>
                  ) : (
                    <div>
                      <p style={{ marginBottom: '15px', color: '#666' }}>
                        {availableSuppliers.length} supplier(s) available with sufficient stock:
                      </p>
                      
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        {availableSuppliers.map((supplier, index) => (
                          <div
                            key={supplier.id}
                            onClick={() => handleSupplierSelect(supplier)}
                            style={{
                              border: selectedSupplier?.id === supplier.id ? '3px solid #667eea' : '2px solid #e0e0e0',
                              borderRadius: '8px',
                              padding: '15px',
                              cursor: 'pointer',
                              background: selectedSupplier?.id === supplier.id ? '#f0f7ff' : '#fff',
                              transition: 'all 0.2s'
                            }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <div>
                                <div style={{ fontWeight: 'bold', fontSize: '16px', marginBottom: '5px' }}>
                                  {supplier.supplier_name}
                                  {index === 0 && (
                                    <span style={{ 
                                      marginLeft: '10px', 
                                      color: '#28a745', 
                                      fontSize: '12px',
                                      background: '#d4edda',
                                      padding: '2px 8px',
                                      borderRadius: '4px'
                                    }}>
                                      BEST PRICE
                                    </span>
                                  )}
                                </div>
                                <div style={{ fontSize: '14px', color: '#666' }}>
                                  Available: <strong>{supplier.quantity} {supplier.material_unit}</strong>
                                </div>
                              </div>
                              <div style={{ textAlign: 'right' }}>
                                <div style={{ fontSize: '18px', fontWeight: 'bold', color: '#667eea' }}>
                                  RM {parseFloat(supplier.price_per_unit).toFixed(2)}
                                </div>
                                <div style={{ fontSize: '12px', color: '#999' }}>
                                  per {supplier.material_unit}
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Step 3: Summary */}
              {selectedSupplier && selectedMaterial && quantity && (
                <div style={{ background: '#d4edda', padding: '15px', borderRadius: '8px', marginBottom: '20px' }}>
                  <h4 style={{ marginBottom: '15px', color: '#155724' }}>Step 3: Order Summary</h4>
                  
                  <div style={{ background: '#fff', padding: '15px', borderRadius: '8px' }}>
                    <div style={{ marginBottom: '10px', display: 'flex', justifyContent: 'space-between' }}>
                      <span>Material:</span>
                      <strong>{selectedMaterial.name}</strong>
                    </div>
                    <div style={{ marginBottom: '10px', display: 'flex', justifyContent: 'space-between' }}>
                      <span>Quantity:</span>
                      <strong>{quantity} {selectedMaterial.unit}</strong>
                    </div>
                    <div style={{ marginBottom: '10px', display: 'flex', justifyContent: 'space-between' }}>
                      <span>Supplier:</span>
                      <strong>{selectedSupplier.supplier_name}</strong>
                    </div>
                    <div style={{ marginBottom: '10px', display: 'flex', justifyContent: 'space-between' }}>
                      <span>Price per Unit:</span>
                      <strong>RM {parseFloat(selectedSupplier.price_per_unit).toFixed(2)}</strong>
                    </div>
                    <hr style={{ margin: '15px 0' }} />
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '20px', fontWeight: 'bold', color: '#667eea' }}>
                      <span>TOTAL PRICE:</span>
                      <span>RM {getTotalPrice()}</span>
                    </div>
                  </div>
                </div>
              )}

              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={resetForm}>
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary"
                  disabled={!selectedMaterial || !quantity || !selectedSupplier}
                >
                  Submit Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default MaterialRequests;
