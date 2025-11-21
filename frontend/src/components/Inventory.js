import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { MATERIALS_CATALOG, getCategories, getMaterialsByCategory } from '../materials';

function Inventory({ user }) {
  const [inventory, setInventory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  
  // Add/Edit form state
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedMaterial, setSelectedMaterial] = useState(null);
  const [quantity, setQuantity] = useState('');
  const [pricePerUnit, setPricePerUnit] = useState('');
  const [editingItem, setEditingItem] = useState(null);

  // Filter and search
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('');

  const categories = getCategories();

  useEffect(() => {
    fetchInventory();
  }, []);

  const fetchInventory = async () => {
    try {
      const token = localStorage.getItem('token');
      
      if (user.role === 'supplier') {
        // Suppliers see their own inventory with prices
        const response = await axios.get('/api/supplier-inventory', {
          headers: { Authorization: `Bearer ${token}` }
        });
        setInventory(response.data);
      } else {
        // Buyers/Admin see general inventory (old system, kept for backward compatibility)
        const response = await axios.get('/api/inventory', {
          headers: { Authorization: `Bearer ${token}` }
        });
        setInventory(response.data);
      }
    } catch (error) {
      if (error.response?.status === 403) {
        setMessage('You do not have permission to view inventory');
      } else {
        console.error('Error fetching inventory:', error);
        setMessage('Error loading inventory');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCategoryChange = (e) => {
    const category = e.target.value;
    setSelectedCategory(category);
    setSelectedMaterial(null);
  };

  const handleMaterialChange = (e) => {
    const materialId = parseInt(e.target.value);
    const material = MATERIALS_CATALOG.find(m => m.id === materialId);
    setSelectedMaterial(material);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!selectedMaterial || !quantity || !pricePerUnit) {
      setMessage('Please fill in all fields');
      return;
    }

    try {
      const token = localStorage.getItem('token');
      
      if (editingItem) {
        // Update existing item
        await axios.put(
          `/api/supplier-inventory/${editingItem.id}`,
          { quantity: parseFloat(quantity), price_per_unit: parseFloat(pricePerUnit) },
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setMessage('Inventory item updated successfully!');
      } else {
        // Add new item
        await axios.post(
          '/api/supplier-inventory',
          {
            material_id: selectedMaterial.id,
            quantity: parseFloat(quantity),
            price_per_unit: parseFloat(pricePerUnit)
          },
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setMessage('Inventory item added successfully!');
      }
      
      resetForm();
      fetchInventory();
    } catch (error) {
      setMessage(error.response?.data?.error || 'Error saving inventory item');
    }
  };

  const handleEdit = (item) => {
    setEditingItem(item);
    const material = MATERIALS_CATALOG.find(m => m.id === item.material_id);
    if (material) {
      setSelectedCategory(material.category);
      setSelectedMaterial(material);
    }
    setQuantity(item.quantity);
    setPricePerUnit(item.price_per_unit);
    setShowAddModal(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this item?')) {
      return;
    }

    try {
      const token = localStorage.getItem('token');
      await axios.delete(`/api/supplier-inventory/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMessage('Inventory item deleted successfully!');
      fetchInventory();
    } catch (error) {
      setMessage(error.response?.data?.error || 'Error deleting inventory item');
    }
  };

  const resetForm = () => {
    setShowAddModal(false);
    setEditingItem(null);
    setSelectedCategory('');
    setSelectedMaterial(null);
    setQuantity('');
    setPricePerUnit('');
  };

  const filteredInventory = inventory.filter(item => {
    const matchesSearch = item.material_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         item.category.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = !filterCategory || item.category === filterCategory;
    return matchesSearch && matchesCategory;
  });

  if (loading) {
    return <div className="container"><div className="loading">Loading...</div></div>;
  }

  if (message && message.includes('permission')) {
    return (
      <div className="container">
        <div className="card">
          <div className="alert alert-error">{message}</div>
        </div>
      </div>
    );
  }

  // For buyers/admin - show old inventory view
  if (user.role !== 'supplier') {
    return (
      <div className="container">
        <div className="card">
          <h2>General Inventory</h2>
          <p style={{ color: '#666', marginBottom: '20px' }}>
            Current inventory items. Inventory is automatically updated when materials are delivered.
          </p>

          {inventory.length === 0 ? (
            <p style={{ textAlign: 'center', padding: '40px', color: '#999' }}>
              No inventory items found.
            </p>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Item Name</th>
                  <th>Quantity</th>
                  <th>Unit</th>
                  <th>Category</th>
                  <th>Last Updated</th>
                </tr>
              </thead>
              <tbody>
                {inventory.map((item) => (
                  <tr key={item.id}>
                    <td><strong>{item.item_name}</strong></td>
                    <td style={{ color: item.quantity < 10 ? '#dc3545' : '#28a745', fontWeight: 'bold' }}>
                      {item.quantity}
                    </td>
                    <td>{item.unit}</td>
                    <td>{item.category || '-'}</td>
                    <td>{new Date(item.last_updated).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    );
  }

  // For suppliers - show new materials-based inventory
  return (
    <div className="container">
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <div>
            <h2>My Inventory</h2>
            <p style={{ color: '#666', margin: 0 }}>
              Manage your materials inventory with prices
            </p>
          </div>
          <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>
            + Add Material
          </button>
        </div>

        {message && (
          <div className={`alert ${message.includes('success') ? 'alert-success' : 'alert-error'}`}>
            {message}
          </div>
        )}

        {/* Filter Controls */}
        <div style={{ display: 'flex', gap: '15px', marginBottom: '20px' }}>
          <input
            type="text"
            placeholder="Search materials..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ flex: 1, padding: '10px', border: '2px solid #e0e0e0', borderRadius: '8px' }}
          />
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            style={{ padding: '10px', border: '2px solid #e0e0e0', borderRadius: '8px', minWidth: '200px' }}
          >
            <option value="">All Categories</option>
            {categories.map(cat => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>

        {/* Inventory Table */}
        {filteredInventory.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px', background: '#f8f9fa', borderRadius: '12px' }}>
            <h3 style={{ color: '#999', marginBottom: '10px' }}>No materials in inventory</h3>
            <p style={{ color: '#999', marginBottom: '20px' }}>
              {searchTerm || filterCategory ? 'No materials match your filters' : 'Start by adding materials to your inventory'}
            </p>
            {!searchTerm && !filterCategory && (
              <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>
                Add Your First Material
              </button>
            )}
          </div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Category</th>
                <th>Material Name</th>
                <th>Quantity</th>
                <th>Unit</th>
                <th>Price/Unit (RM)</th>
                <th>Total Value (RM)</th>
                <th>Last Updated</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredInventory.map((item) => (
                <tr key={item.id}>
                  <td><span className="badge badge-pending">{item.category}</span></td>
                  <td><strong>{item.material_name}</strong></td>
                  <td style={{ 
                    color: item.quantity < 10 ? '#dc3545' : '#28a745',
                    fontWeight: 'bold'
                  }}>
                    {item.quantity}
                  </td>
                  <td>{item.material_unit}</td>
                  <td style={{ fontWeight: '600', color: '#667eea' }}>
                    RM {parseFloat(item.price_per_unit).toFixed(2)}
                  </td>
                  <td style={{ fontWeight: '600' }}>
                    RM {(item.quantity * item.price_per_unit).toFixed(2)}
                  </td>
                  <td>{new Date(item.last_updated).toLocaleDateString()}</td>
                  <td>
                    <div style={{ display: 'flex', gap: '5px' }}>
                      <button
                        className="btn btn-warning"
                        style={{ padding: '4px 8px', fontSize: '12px' }}
                        onClick={() => handleEdit(item)}
                      >
                        Edit
                      </button>
                      <button
                        className="btn btn-danger"
                        style={{ padding: '4px 8px', fontSize: '12px' }}
                        onClick={() => handleDelete(item.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Add/Edit Modal */}
      {showAddModal && (
        <div className="modal-overlay" onClick={resetForm}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{editingItem ? 'Edit Material' : 'Add New Material'}</h3>
              <button className="close-btn" onClick={resetForm}>&times;</button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Category *</label>
                <select
                  value={selectedCategory}
                  onChange={handleCategoryChange}
                  required
                  disabled={!!editingItem}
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
                    disabled={!!editingItem}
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

              <div className="form-group">
                <label>Quantity Available *</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  placeholder="Enter quantity"
                  required
                />
              </div>

              <div className="form-group">
                <label>Price per Unit (RM) *</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={pricePerUnit}
                  onChange={(e) => setPricePerUnit(e.target.value)}
                  placeholder="Enter price"
                  required
                />
              </div>

              {selectedMaterial && quantity && pricePerUnit && (
                <div style={{ 
                  background: '#f0f7ff', 
                  padding: '15px', 
                  borderRadius: '8px',
                  marginBottom: '20px'
                }}>
                  <p style={{ margin: '5px 0', color: '#333' }}>
                    <strong>Material:</strong> {selectedMaterial.name}
                  </p>
                  <p style={{ margin: '5px 0', color: '#333' }}>
                    <strong>Unit:</strong> {selectedMaterial.unit}
                  </p>
                  <p style={{ margin: '5px 0', color: '#667eea', fontSize: '18px', fontWeight: 'bold' }}>
                    <strong>Total Value:</strong> RM {(quantity * pricePerUnit).toFixed(2)}
                  </p>
                </div>
              )}

              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={resetForm}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingItem ? 'Update Material' : 'Add Material'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Inventory;
