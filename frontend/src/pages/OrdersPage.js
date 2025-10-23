import React, { useState, useEffect } from 'react';
import { ordersAPI, inventoryAPI } from '../api';

function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 5000); // Refresh every 5 seconds
    return () => clearInterval(interval);
  }, []);

  const loadData = async () => {
    try {
      const [ordersRes, inventoryRes] = await Promise.all([
        ordersAPI.getAll(),
        inventoryAPI.getAll(),
      ]);
      setOrders(ordersRes.data.orders || []);
      setInventory(inventoryRes.data.items || []);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateOrder = async (orderData) => {
    try {
      await ordersAPI.create(orderData);
      setShowCreateModal(false);
      loadData();
    } catch (error) {
      console.error('Error creating order:', error);
      alert('Failed to create order');
    }
  };

  const handleCancelOrder = async (orderId) => {
    if (window.confirm('Are you sure you want to cancel this order?')) {
      try {
        await ordersAPI.cancel(orderId, 'Customer request');
        loadData();
      } catch (error) {
        console.error('Error cancelling order:', error);
        alert('Failed to cancel order');
      }
    }
  };

  const handleShipOrder = async (orderId) => {
    const trackingNumber = prompt('Enter tracking number:');
    if (trackingNumber) {
      try {
        await ordersAPI.ship(orderId, trackingNumber);
        loadData();
      } catch (error) {
        console.error('Error shipping order:', error);
        alert('Failed to ship order');
      }
    }
  };

  if (loading) {
    return <div className="loading">Loading orders...</div>;
  }

  return (
    <div>
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h2>Orders ({orders.length})</h2>
          <button className="button button-primary" onClick={() => setShowCreateModal(true)}>
            Create New Order
          </button>
        </div>

        {orders.length === 0 ? (
          <div className="empty-state">
            <p>No orders yet. Create your first order to get started!</p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table>
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Customer ID</th>
                  <th>Items</th>
                  <th>Total Amount</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {orders.map(order => (
                  <tr key={order.id}>
                    <td>{order.id}</td>
                    <td>{order.customerId}</td>
                    <td>{order.items.length} items</td>
                    <td>${order.totalAmount.toFixed(2)}</td>
                    <td>
                      <span className={`status-badge status-${order.status.toLowerCase()}`}>
                        {order.status}
                      </span>
                    </td>
                    <td>{new Date(order.createdAt).toLocaleString()}</td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button
                          className="button"
                          onClick={() => setSelectedOrder(order)}
                          style={{ padding: '0.5rem 1rem', fontSize: '0.875rem' }}
                        >
                          View
                        </button>
                        {order.status === 'CONFIRMED' && (
                          <button
                            className="button button-success"
                            onClick={() => handleShipOrder(order.id)}
                            style={{ padding: '0.5rem 1rem', fontSize: '0.875rem' }}
                          >
                            Ship
                          </button>
                        )}
                        {(order.status === 'PENDING' || order.status === 'CONFIRMED') && (
                          <button
                            className="button button-danger"
                            onClick={() => handleCancelOrder(order.id)}
                            style={{ padding: '0.5rem 1rem', fontSize: '0.875rem' }}
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showCreateModal && (
        <CreateOrderModal
          inventory={inventory}
          onClose={() => setShowCreateModal(false)}
          onCreate={handleCreateOrder}
        />
      )}

      {selectedOrder && (
        <OrderDetailsModal
          order={selectedOrder}
          onClose={() => setSelectedOrder(null)}
        />
      )}
    </div>
  );
}

function CreateOrderModal({ inventory, onClose, onCreate }) {
  const [customerId, setCustomerId] = useState('');
  const [selectedItems, setSelectedItems] = useState([]);

  const addItem = () => {
    setSelectedItems([...selectedItems, { productId: '', quantity: 1 }]);
  };

  const removeItem = (index) => {
    setSelectedItems(selectedItems.filter((_, i) => i !== index));
  };

  const updateItem = (index, field, value) => {
    const updated = [...selectedItems];
    updated[index][field] = value;
    setSelectedItems(updated);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    const items = selectedItems.map(item => {
      const product = inventory.find(p => p.productId === item.productId);
      return {
        productId: item.productId,
        productName: product?.productName || '',
        quantity: parseInt(item.quantity),
        price: 99.99, // In real app, get from product
      };
    });

    onCreate({ customerId, items });
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2>Create New Order</h2>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Customer ID</label>
            <input
              type="text"
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
              required
              placeholder="Enter customer ID"
            />
          </div>

          <h3 style={{ marginTop: '1.5rem', marginBottom: '1rem' }}>Order Items</h3>
          {selectedItems.map((item, index) => (
            <div key={index} style={{ display: 'flex', gap: '1rem', marginBottom: '1rem' }}>
              <div className="form-group" style={{ flex: 1, marginBottom: 0 }}>
                <select
                  value={item.productId}
                  onChange={(e) => updateItem(index, 'productId', e.target.value)}
                  required
                >
                  <option value="">Select product</option>
                  {inventory.map(product => (
                    <option key={product.productId} value={product.productId}>
                      {product.productName} (Available: {product.available})
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group" style={{ width: '100px', marginBottom: 0 }}>
                <input
                  type="number"
                  min="1"
                  value={item.quantity}
                  onChange={(e) => updateItem(index, 'quantity', e.target.value)}
                  required
                />
              </div>
              <button
                type="button"
                className="button button-danger"
                onClick={() => removeItem(index)}
                style={{ height: '48px' }}
              >
                Remove
              </button>
            </div>
          ))}

          <button
            type="button"
            className="button"
            onClick={addItem}
            style={{ marginBottom: '1.5rem' }}
          >
            Add Item
          </button>

          <div className="modal-actions">
            <button type="button" className="button" onClick={onClose}>
              Cancel
            </button>
            <button
              type="submit"
              className="button button-primary"
              disabled={!customerId || selectedItems.length === 0}
            >
              Create Order
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function OrderDetailsModal({ order, onClose }) {
  const [events, setEvents] = useState([]);
  const [loadingEvents, setLoadingEvents] = useState(true);

  useEffect(() => {
    loadEvents();
  }, [order.id]);

  const loadEvents = async () => {
    try {
      const response = await ordersAPI.getEvents(order.id);
      setEvents(response.data.events || []);
    } catch (error) {
      console.error('Error loading events:', error);
    } finally {
      setLoadingEvents(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2>Order Details</h2>
        <div style={{ marginBottom: '1.5rem' }}>
          <p><strong>Order ID:</strong> {order.id}</p>
          <p><strong>Customer ID:</strong> {order.customerId}</p>
          <p><strong>Status:</strong> <span className={`status-badge status-${order.status.toLowerCase()}`}>{order.status}</span></p>
          <p><strong>Total:</strong> ${order.totalAmount.toFixed(2)}</p>
          <p><strong>Created:</strong> {new Date(order.createdAt).toLocaleString()}</p>
        </div>

        <h3>Items</h3>
        <table style={{ marginBottom: '1.5rem' }}>
          <thead>
            <tr>
              <th>Product</th>
              <th>Quantity</th>
              <th>Price</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((item, index) => (
              <tr key={index}>
                <td>{item.productName}</td>
                <td>{item.quantity}</td>
                <td>${item.price.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <h3>Event History</h3>
        {loadingEvents ? (
          <p>Loading events...</p>
        ) : (
          <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
            {events.map((event, index) => (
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
            ))}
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

export default OrdersPage;
