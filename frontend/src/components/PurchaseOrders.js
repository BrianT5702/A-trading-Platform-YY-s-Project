import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import axios from 'axios';

function PurchaseOrders({ user }) {
  const [searchParams] = useSearchParams();
  const [orders, setOrders] = useState([]);
  const [filteredOrders, setFilteredOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [showDeliveryModal, setShowDeliveryModal] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [deliveryStatus, setDeliveryStatus] = useState('preparing');
  const [deliveryNotes, setDeliveryNotes] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [estimatedDeliveryDate, setEstimatedDeliveryDate] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reportDescription, setReportDescription] = useState('');

  useEffect(() => {
    fetchOrders();
  }, []);

  useEffect(() => {
    // Apply filter from URL params
    const filter = searchParams.get('filter') || 'all';
    setActiveFilter(filter);
    applyFilter(filter);
  }, [searchParams, orders]);

  const fetchOrders = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get('/api/purchase-orders', {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setOrders(response.data);
    } catch (error) {
      console.error('Error fetching orders:', error);
    } finally {
      setLoading(false);
    }
  };

  const applyFilter = (filter) => {
    let filtered = orders;
    
    switch(filter) {
      case 'shipping':
        // Only orders being actively shipped (ready_to_ship or in_transit)
        filtered = orders.filter(order => 
          order.delivery_status === 'ready_to_ship' || 
          order.delivery_status === 'in_transit'
        );
        break;
      case 'pending':
        // Orders not yet started
        filtered = orders.filter(order => 
          !order.delivery_status || 
          order.delivery_status === 'pending' || 
          order.delivery_status === 'preparing'
        );
        break;
      case 'delivered':
        // Completed orders
        filtered = orders.filter(order => order.delivery_status === 'delivered');
        break;
      default:
        filtered = orders;
    }
    
    setFilteredOrders(filtered);
  };

  const handleDeliveryClick = (order) => {
    setSelectedOrder(order);
    // Set current status or default to next logical step
    const currentStatus = order.delivery_status || 'pending';
    if (currentStatus === 'pending') {
      setDeliveryStatus('preparing');
    } else if (currentStatus === 'preparing') {
      setDeliveryStatus('ready_to_ship');
    } else if (currentStatus === 'ready_to_ship') {
      setDeliveryStatus('in_transit');
    } else if (currentStatus === 'in_transit') {
      setDeliveryStatus('delivered');
    } else {
      setDeliveryStatus(currentStatus);
    }
    setDeliveryNotes(order.delivery_notes || '');
    setTrackingNumber(order.tracking_number || '');
    setEstimatedDeliveryDate(order.estimated_delivery_date ? order.estimated_delivery_date.split('T')[0] : '');
    setShowDeliveryModal(true);
  };

  const handleDeliverySubmit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      await axios.put(`/api/purchase-orders/${selectedOrder.id}/delivery`, 
        { 
          delivery_status: deliveryStatus,
          delivery_date: deliveryStatus === 'delivered' ? new Date().toISOString() : null, 
          notes: deliveryNotes,
          tracking_number: trackingNumber,
          estimated_delivery_date: estimatedDeliveryDate ? new Date(estimatedDeliveryDate).toISOString() : null
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setMessage(`Delivery status updated to ${deliveryStatus.replace('_', ' ')}!`);
      setShowDeliveryModal(false);
      setSelectedOrder(null);
      setDeliveryNotes('');
      setTrackingNumber('');
      setEstimatedDeliveryDate('');
      fetchOrders();
    } catch (error) {
      setMessage(error.response?.data?.error || 'Error updating delivery status');
    }
  };

  const handleMarkReceived = async (id) => {
    try {
      const token = localStorage.getItem('token');
      await axios.put(`/api/purchase-orders/${id}/receive`, 
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setMessage('Item marked as received!');
      fetchOrders();
    } catch (error) {
      setMessage(error.response?.data?.error || 'Error marking item as received');
    }
  };

  const handleReportSupplier = (order) => {
    setSelectedOrder(order);
    setReportReason('');
    setReportDescription('');
    setShowReportModal(true);
  };

  const handleReportSubmit = async (e) => {
    e.preventDefault();
    if (!reportReason.trim()) {
      setMessage('Please select a reason for the report');
      return;
    }

    try {
      const token = localStorage.getItem('token');
      await axios.post('/api/supplier-reports', 
        {
          supplier_id: selectedOrder.supplier_id,
          purchase_order_id: selectedOrder.id,
          reason: reportReason,
          description: reportDescription
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setMessage('Supplier report submitted successfully. An admin will review it.');
      setShowReportModal(false);
      setSelectedOrder(null);
      setReportReason('');
      setReportDescription('');
    } catch (error) {
      setMessage(error.response?.data?.error || 'Error submitting report');
    }
  };

  if (loading) {
    return <div className="container"><div className="loading">Loading...</div></div>;
  }

  return (
    <div className="container">
      <div className="card">
        <h2>{user.role === 'buyer' ? 'Delivery Orders' : 'Purchase Orders'}</h2>
        <p style={{ color: '#666', marginBottom: '20px' }}>
          {user.role === 'supplier' 
            ? 'View and process purchase orders assigned to you'
            : user.role === 'buyer'
            ? 'Track your material orders and deliveries'
            : 'Manage all purchase orders'}
        </p>

        {message && (
          <div className={`alert ${message.includes('success') || message.includes('confirmed') || message.includes('received') ? 'alert-success' : 'alert-error'}`}>
            {message}
          </div>
        )}

        {/* Filter Buttons for Buyers */}
        {user.role === 'buyer' && orders.length > 0 && (
          <div style={{ display: 'flex', gap: '10px', marginBottom: '20px', flexWrap: 'wrap' }}>
            <button
              className={`btn ${activeFilter === 'all' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => {
                setActiveFilter('all');
                applyFilter('all');
              }}
              style={{ padding: '8px 16px', fontSize: '14px' }}
            >
              All Orders ({orders.length})
            </button>
            <button
              className={`btn ${activeFilter === 'pending' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => {
                setActiveFilter('pending');
                applyFilter('pending');
              }}
              style={{ padding: '8px 16px', fontSize: '14px' }}
            >
              ⏸️ Not Started ({orders.filter(o => !o.delivery_status || o.delivery_status === 'pending' || o.delivery_status === 'preparing').length})
            </button>
            <button
              className={`btn ${activeFilter === 'shipping' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => {
                setActiveFilter('shipping');
                applyFilter('shipping');
              }}
              style={{ padding: '8px 16px', fontSize: '14px' }}
            >
              🚚 Shipping ({orders.filter(o => o.delivery_status === 'ready_to_ship' || o.delivery_status === 'in_transit').length})
            </button>
            <button
              className={`btn ${activeFilter === 'delivered' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => {
                setActiveFilter('delivered');
                applyFilter('delivered');
              }}
              style={{ padding: '8px 16px', fontSize: '14px' }}
            >
              ✅ Delivered ({orders.filter(o => o.delivery_status === 'delivered').length})
            </button>
          </div>
        )}

        {(user.role === 'buyer' ? filteredOrders : orders).length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px', background: '#f8f9fa', borderRadius: '12px' }}>
            <h3 style={{ color: '#999', marginBottom: '10px' }}>
              {user.role === 'buyer' && activeFilter !== 'all'
                ? `No ${activeFilter === 'shipping' ? 'orders being shipped' : activeFilter + ' orders'}`
                : user.role === 'buyer'
                ? 'No delivery orders'
                : 'No purchase orders'}
            </h3>
            <p style={{ color: '#999' }}>
              {user.role === 'supplier' 
                ? 'No orders assigned to you yet'
                : user.role === 'buyer' && activeFilter !== 'all'
                ? `You don't have any ${activeFilter === 'shipping' ? 'orders being shipped' : activeFilter + ' orders'}`
                : user.role === 'buyer'
                ? 'No delivery orders available yet. Place a material request to get started!'
                : 'No purchase orders available'}
            </p>
          </div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>PO Number</th>
                <th>Material</th>
                <th>Quantity</th>
                <th>Unit</th>
                {user.role === 'supplier' && <th>Buyer</th>}
                {user.role === 'buyer' && <th>Supplier</th>}
                {user.role !== 'admin' && <th>Price/Unit (RM)</th>}
                {user.role !== 'admin' && <th>Total Amount (RM)</th>}
                <th>Delivery Status</th>
                {user.role === 'buyer' && <th>Received</th>}
                <th>Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {(user.role === 'buyer' ? filteredOrders : orders).map((order) => (
                <tr key={order.id}>
                  <td><strong style={{ color: '#667eea' }}>{order.po_number}</strong></td>
                  <td><strong>{order.item_name}</strong></td>
                  <td>{order.quantity}</td>
                  <td>{order.unit}</td>
                  {user.role === 'supplier' && (
                    <td>{order.buyer_name || 'N/A'}</td>
                  )}
                  {user.role === 'buyer' && (
                    <td>{order.supplier_name || 'N/A'}</td>
                  )}
                  {user.role !== 'admin' && (
                    <td style={{ fontWeight: '600', color: '#667eea' }}>
                      {order.total_amount && order.quantity 
                        ? `RM ${(order.total_amount / order.quantity).toFixed(2)}`
                        : '-'}
                    </td>
                  )}
                  {user.role !== 'admin' && (
                    <td style={{ fontWeight: 'bold', fontSize: '16px', color: '#28a745' }}>
                      {order.total_amount 
                        ? `RM ${parseFloat(order.total_amount).toFixed(2)}`
                        : '-'}
                    </td>
                  )}
                  <td>
                    <span className={`badge ${
                      order.delivery_status === 'delivered' ? 'badge-delivered' :
                      order.delivery_status === 'in_transit' ? 'badge-approved' :
                      order.delivery_status === 'ready_to_ship' ? 'badge-approved' :
                      order.delivery_status === 'preparing' ? 'badge-pending' :
                      'badge-pending'
                    }`}>
                      {order.delivery_status ? order.delivery_status.replace('_', ' ').toUpperCase() : 'PENDING'}
                    </span>
                    {order.tracking_number && (
                      <div style={{ fontSize: '11px', color: '#666', marginTop: '4px' }}>
                        Track: {order.tracking_number}
                      </div>
                    )}
                  </td>
                  {user.role === 'buyer' && (
                    <td>
                      {order.delivery_status === 'delivered' ? (
                        order.received_status === 'received' ? (
                          <span className="badge badge-approved">✓ Received</span>
                        ) : (
                          <button
                            className="btn btn-success"
                            style={{ padding: '4px 12px', fontSize: '12px' }}
                            onClick={() => handleMarkReceived(order.id)}
                          >
                            Mark Received
                          </button>
                        )
                      ) : (
                        <span style={{ color: '#999', fontSize: '12px' }}>-</span>
                      )}
                    </td>
                  )}
                  <td>{new Date(order.created_at).toLocaleDateString()}</td>
                  <td>
                    {user.role === 'supplier' && (
                      order.delivery_status !== 'delivered' ? (
                        <button
                          className="btn btn-primary"
                          style={{ padding: '6px 12px', fontSize: '12px' }}
                          onClick={() => handleDeliveryClick(order)}
                        >
                          {order.delivery_status === 'in_transit' ? 'Mark Delivered' :
                           order.delivery_status === 'ready_to_ship' ? 'Ship Order' :
                           order.delivery_status === 'preparing' ? 'Ready to Ship' :
                           'Start Preparing'}
                        </button>
                      ) : (
                        <div>
                          <span style={{ color: '#28a745', fontWeight: 'bold', fontSize: '12px' }}>
                            ✓ Delivered
                          </span>
                          {order.delivery_date && (
                            <div style={{ fontSize: '10px', color: '#999', marginTop: '2px' }}>
                              {new Date(order.delivery_date).toLocaleDateString()}
                            </div>
                          )}
                        </div>
                      )
                    )}
                    {user.role !== 'supplier' && (
                      <div style={{ fontSize: '12px' }}>
                        {order.delivery_status === 'delivered' ? (
                          <span style={{ color: '#28a745' }}>
                            ✓ Delivered on {new Date(order.delivery_date).toLocaleDateString()}
                          </span>
                        ) : order.estimated_delivery_date ? (
                          <span style={{ color: '#667eea' }}>
                            Est: {new Date(order.estimated_delivery_date).toLocaleDateString()}
                          </span>
                        ) : (
                          <span style={{ color: '#999' }}>In progress</span>
                        )}
                        {user.role === 'buyer' && order.supplier_id && (
                          <div style={{ marginTop: '8px' }}>
                            <button
                              className="btn btn-danger"
                              style={{ padding: '4px 12px', fontSize: '11px' }}
                              onClick={() => handleReportSupplier(order)}
                            >
                              ⚠️ Report Supplier
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Report Supplier Modal */}
      {showReportModal && selectedOrder && (
        <div className="modal-overlay" onClick={() => setShowReportModal(false)}>
          <div className="modal-content" style={{ maxWidth: '600px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Report Supplier Issue</h3>
              <button className="close-btn" onClick={() => setShowReportModal(false)}>&times;</button>
            </div>

            <div style={{ background: '#fff3cd', padding: '15px', borderRadius: '8px', marginBottom: '20px', border: '1px solid #ffc107' }}>
              <p style={{ margin: 0, color: '#856404', fontSize: '14px' }}>
                ℹ️ This report will be reviewed by administrators. Please provide accurate information about the issue.
              </p>
            </div>

            <div style={{ background: '#f0f7ff', padding: '15px', borderRadius: '8px', marginBottom: '20px' }}>
              <h4 style={{ marginBottom: '10px', color: '#667eea' }}>Order Information</h4>
              <p style={{ margin: '5px 0', fontSize: '14px' }}><strong>PO Number:</strong> {selectedOrder.po_number}</p>
              <p style={{ margin: '5px 0', fontSize: '14px' }}><strong>Supplier:</strong> {selectedOrder.supplier_name}</p>
              <p style={{ margin: '5px 0', fontSize: '14px' }}><strong>Material:</strong> {selectedOrder.item_name}</p>
            </div>

            <form onSubmit={handleReportSubmit}>
              <div className="form-group">
                <label>Reason for Report: *</label>
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  required
                  style={{ fontSize: '14px' }}
                >
                  <option value="">-- Select a reason --</option>
                  <option value="Late Delivery">Late Delivery</option>
                  <option value="Wrong Item">Wrong Item Delivered</option>
                  <option value="Damaged Goods">Damaged Goods</option>
                  <option value="Incomplete Order">Incomplete Order</option>
                  <option value="Poor Quality">Poor Quality</option>
                  <option value="Poor Communication">Poor Communication</option>
                  <option value="Unprofessional Behavior">Unprofessional Behavior</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="form-group">
                <label>Description (optional):</label>
                <textarea
                  value={reportDescription}
                  onChange={(e) => setReportDescription(e.target.value)}
                  placeholder="Provide additional details about the issue..."
                  rows="4"
                  style={{ fontSize: '14px' }}
                />
                <p style={{ fontSize: '12px', color: '#666', marginTop: '5px' }}>
                  Please describe the issue in detail to help us investigate
                </p>
              </div>

              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowReportModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-danger">
                  Submit Report
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delivery Update Modal */}
      {showDeliveryModal && selectedOrder && (
        <div className="modal-overlay" onClick={() => setShowDeliveryModal(false)}>
          <div className="modal-content" style={{ maxWidth: '600px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Update Delivery Status</h3>
              <button className="close-btn" onClick={() => setShowDeliveryModal(false)}>&times;</button>
            </div>

            <div style={{ background: '#f0f7ff', padding: '15px', borderRadius: '8px', marginBottom: '20px' }}>
              <h4 style={{ marginBottom: '15px', color: '#667eea' }}>Order Details</h4>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <p style={{ margin: '5px 0', color: '#666', fontSize: '14px' }}>PO Number:</p>
                  <p style={{ margin: '5px 0', fontWeight: 'bold' }}>{selectedOrder.po_number}</p>
                </div>
                <div>
                  <p style={{ margin: '5px 0', color: '#666', fontSize: '14px' }}>Material:</p>
                  <p style={{ margin: '5px 0', fontWeight: 'bold' }}>{selectedOrder.item_name}</p>
                </div>
                <div>
                  <p style={{ margin: '5px 0', color: '#666', fontSize: '14px' }}>Quantity:</p>
                  <p style={{ margin: '5px 0', fontWeight: 'bold' }}>
                    {selectedOrder.quantity} {selectedOrder.unit}
                  </p>
                </div>
                <div>
                  <p style={{ margin: '5px 0', color: '#666', fontSize: '14px' }}>Buyer:</p>
                  <p style={{ margin: '5px 0', fontWeight: 'bold' }}>{selectedOrder.buyer_name || 'N/A'}</p>
                </div>
                {selectedOrder.total_amount && (
                  <div style={{ gridColumn: '1 / -1' }}>
                    <p style={{ margin: '5px 0', color: '#666', fontSize: '14px' }}>Total Amount:</p>
                    <p style={{ margin: '5px 0', fontWeight: 'bold', fontSize: '20px', color: '#28a745' }}>
                      RM {parseFloat(selectedOrder.total_amount).toFixed(2)}
                    </p>
                  </div>
                )}
                <div style={{ gridColumn: '1 / -1' }}>
                  <p style={{ margin: '5px 0', color: '#666', fontSize: '14px' }}>Current Status:</p>
                  <p style={{ margin: '5px 0', fontWeight: 'bold', color: '#667eea', textTransform: 'uppercase' }}>
                    {selectedOrder.delivery_status ? selectedOrder.delivery_status.replace('_', ' ') : 'PENDING'}
                  </p>
                </div>
              </div>
            </div>

            <form onSubmit={handleDeliverySubmit}>
              <div className="form-group">
                <label>Update Status To: *</label>
                <select
                  value={deliveryStatus}
                  onChange={(e) => setDeliveryStatus(e.target.value)}
                  required
                  style={{ fontSize: '16px', fontWeight: '600' }}
                >
                  <option value="pending">⏸️ Pending</option>
                  <option value="preparing">📦 Preparing Order</option>
                  <option value="ready_to_ship">✅ Ready to Ship</option>
                  <option value="in_transit">🚚 In Transit</option>
                  <option value="delivered">✓ Delivered</option>
                </select>
                <p style={{ fontSize: '12px', color: '#666', marginTop: '5px' }}>
                  Select the current status of this order
                </p>
              </div>

              {(deliveryStatus === 'in_transit' || deliveryStatus === 'ready_to_ship' || deliveryStatus === 'delivered') && (
                <div className="form-group">
                  <label>Tracking Number (optional)</label>
                  <input
                    type="text"
                    value={trackingNumber}
                    onChange={(e) => setTrackingNumber(e.target.value)}
                    placeholder="e.g., TRK123456789"
                  />
                </div>
              )}

              {(deliveryStatus === 'in_transit' || deliveryStatus === 'ready_to_ship') && (
                <div className="form-group">
                  <label>Estimated Delivery Date (optional)</label>
                  <input
                    type="date"
                    value={estimatedDeliveryDate}
                    onChange={(e) => setEstimatedDeliveryDate(e.target.value)}
                    min={new Date().toISOString().split('T')[0]}
                  />
                </div>
              )}

              <div className="form-group">
                <label>Notes (optional)</label>
                <textarea
                  value={deliveryNotes}
                  onChange={(e) => setDeliveryNotes(e.target.value)}
                  placeholder="Add any notes about this status update..."
                  rows="3"
                />
              </div>

              {deliveryStatus === 'delivered' && (
                <div style={{ 
                  background: '#d4edda', 
                  padding: '15px', 
                  borderRadius: '8px',
                  marginBottom: '20px',
                  border: '2px solid #28a745'
                }}>
                  <p style={{ margin: 0, color: '#155724', fontWeight: 'bold' }}>
                    ⚠️ Marking as delivered will update the inventory automatically
                  </p>
                </div>
              )}

              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowDeliveryModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Status
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default PurchaseOrders;
