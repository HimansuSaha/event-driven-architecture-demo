import React, { useState, useEffect } from 'react';
import { inventoryAPI } from '../api';

function InventoryPage() {
  const [inventory, setInventory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [showUpdateModal, setShowUpdateModal] = useState(false);

  useEffect(() => {
    loadInventory();
    const interval = setInterval(loadInventory, 5000);
    return () => clearInterval(interval);
  }, []);

  const loadInventory = async () => {
    try {
      const response = await inventoryAPI.getAll();
      setInventory(response.data.items || []);
    } catch (error) {
      console.error('Error loading inventory:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async (productId, data) => {
    try {
      await inventoryAPI.update(productId, data);
      setShowUpdateModal(false);
      setSelectedProduct(null);
      loadInventory();
    } catch (error) {
      console.error('Error updating inventory:', error);
      alert('Failed to update inventory');
    }
  };

  if (loading) {
    return <div className="loading">Loading inventory...</div>;
  }

  const lowStockItems = inventory.filter(item => item.available <= item.lowStockThreshold);

  return (
    <div>
      {lowStockItems.length > 0 && (
        <div className="card" style={{ borderLeft: '4px solid #f44336' }}>
          <h2>⚠️ Low Stock Alerts</h2>
          <p>{lowStockItems.length} product(s) are running low on stock:</p>
          <ul style={{ marginTop: '1rem', marginLeft: '1.5rem' }}>
            {lowStockItems.map(item => (
              <li key={item.productId}>
                <strong>{item.productName}</strong> - Only {item.available} available
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="card">
        <h2>Inventory ({inventory.length})</h2>
        <div style={{ overflowX: 'auto' }}>
          <table>
            <thead>
              <tr>
                <th>Product ID</th>
                <th>Product Name</th>
                <th>Total Quantity</th>
                <th>Reserved</th>
                <th>Available</th>
                <th>Low Stock Threshold</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {inventory.map(item => (
                <tr key={item.productId}>
                  <td>{item.productId}</td>
                  <td><strong>{item.productName}</strong></td>
                  <td>{item.quantity}</td>
                  <td>{item.reserved}</td>
                  <td>
                    <strong style={{ 
                      color: item.available <= item.lowStockThreshold ? '#f44336' : '#4caf50'
                    }}>
                      {item.available}
                    </strong>
                  </td>
                  <td>{item.lowStockThreshold}</td>
                  <td>
                    {item.available <= item.lowStockThreshold ? (
                      <span className="status-badge" style={{ background: '#ffebee', color: '#f44336' }}>
                        Low Stock
                      </span>
                    ) : (
                      <span className="status-badge" style={{ background: '#e8f5e9', color: '#4caf50' }}>
                        In Stock
                      </span>
                    )}
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button
                        className="button"
                        onClick={() => setSelectedProduct(item)}
                        style={{ padding: '0.5rem 1rem', fontSize: '0.875rem' }}
                      >
                        View Events
                      </button>
                      <button
                        className="button button-primary"
                        onClick={() => {
                          setSelectedProduct(item);
                          setShowUpdateModal(true);
                        }}
                        style={{ padding: '0.5rem 1rem', fontSize: '0.875rem' }}
                      >
                        Update
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showUpdateModal && selectedProduct && (
        <UpdateInventoryModal
          product={selectedProduct}
          onClose={() => {
            setShowUpdateModal(false);
            setSelectedProduct(null);
          }}
          onUpdate={handleUpdate}
        />
      )}

      {selectedProduct && !showUpdateModal && (
        <ProductEventsModal
          product={selectedProduct}
          onClose={() => setSelectedProduct(null)}
        />
      )}
    </div>
  );
}

function UpdateInventoryModal({ product, onClose, onUpdate }) {
  const [productName, setProductName] = useState(product.productName);
  const [quantity, setQuantity] = useState(product.quantity);
  const [lowStockThreshold, setLowStockThreshold] = useState(product.lowStockThreshold);

  const handleSubmit = (e) => {
    e.preventDefault();
    onUpdate(product.productId, {
      productName,
      quantity: parseInt(quantity),
      lowStockThreshold: parseInt(lowStockThreshold),
    });
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2>Update Inventory</h2>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Product ID</label>
            <input type="text" value={product.productId} disabled />
          </div>

          <div className="form-group">
            <label>Product Name</label>
            <input
              type="text"
              value={productName}
              onChange={(e) => setProductName(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label>Total Quantity</label>
            <input
              type="number"
              min="0"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label>Low Stock Threshold</label>
            <input
              type="number"
              min="0"
              value={lowStockThreshold}
              onChange={(e) => setLowStockThreshold(e.target.value)}
              required
            />
          </div>

          <div style={{ marginTop: '1rem', padding: '1rem', background: '#f9fafb', borderRadius: '8px' }}>
            <p><strong>Current Status:</strong></p>
            <p>Reserved: {product.reserved}</p>
            <p>Available: {product.available}</p>
            <p style={{ marginTop: '0.5rem', color: '#666', fontSize: '0.875rem' }}>
              Note: Reserved quantity is managed automatically by orders
            </p>
          </div>

          <div className="modal-actions">
            <button type="button" className="button" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="button button-primary">
              Update Inventory
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function ProductEventsModal({ product, onClose }) {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadEvents();
  }, [product.productId]);

  const loadEvents = async () => {
    try {
      const response = await inventoryAPI.getEvents(product.productId);
      setEvents(response.data.events || []);
    } catch (error) {
      console.error('Error loading events:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2>Event History - {product.productName}</h2>
        
        <div style={{ marginBottom: '1.5rem' }}>
          <p><strong>Product ID:</strong> {product.productId}</p>
          <p><strong>Current Quantity:</strong> {product.quantity}</p>
          <p><strong>Reserved:</strong> {product.reserved}</p>
          <p><strong>Available:</strong> {product.available}</p>
        </div>

        {loading ? (
          <p>Loading events...</p>
        ) : (
          <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
            {events.length === 0 ? (
              <p>No events found</p>
            ) : (
              events.map((event, index) => (
                <div key={index} style={{
                  padding: '1rem',
                  background: '#f9fafb',
                  marginBottom: '0.5rem',
                  borderRadius: '4px'
                }}>
                  <div><strong>{event.eventType}</strong></div>
                  <div style={{ fontSize: '0.875rem', color: '#666' }}>
                    Version: {event.version} | {new Date(event.timestamp).toLocaleString()}
                  </div>
                  <pre style={{
                    marginTop: '0.5rem',
                    fontSize: '0.875rem',
                    overflow: 'auto',
                    background: 'white',
                    padding: '0.5rem',
                    borderRadius: '4px'
                  }}>
                    {JSON.stringify(event.eventData, null, 2)}
                  </pre>
                </div>
              ))
            )}
          </div>
        )}

        <div className="modal-actions">
          <button className="button button-primary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export default InventoryPage;
