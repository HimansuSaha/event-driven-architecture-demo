import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Orders API
export const ordersAPI = {
  getAll: () => api.get('/orders'),
  getById: (id) => api.get(`/orders/${id}`),
  create: (data) => api.post('/orders', data),
  cancel: (id, reason) => api.post(`/orders/${id}/cancel`, { reason }),
  ship: (id, trackingNumber) => api.post(`/orders/${id}/ship`, { trackingNumber }),
  getEvents: (id) => api.get(`/orders/${id}/events`),
};

// Inventory API
export const inventoryAPI = {
  getAll: () => api.get('/inventory'),
  getById: (productId) => api.get(`/inventory/${productId}`),
  update: (productId, data) => api.put(`/inventory/${productId}`, data),
  getEvents: (productId) => api.get(`/inventory/${productId}/events`),
};

// Notifications API
export const notificationsAPI = {
  getAll: (limit) => api.get('/notifications', { params: { limit } }),
  getUnread: () => api.get('/notifications/unread'),
  markAsRead: (id) => api.put(`/notifications/${id}/read`),
  markAllAsRead: () => api.put('/notifications/read-all'),
  clearAll: () => api.delete('/notifications'),
};

export default api;
