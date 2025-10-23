require('dotenv').config();
const express = require('express');
const cors = require('cors');
const http = require('http');
const WebSocket = require('ws');
const EventBus = require('../../shared/event-bus');
const { EventTypes } = require('../../shared/constants');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

const PORT = process.env.PORT || 3003;
const REDIS_URL = process.env.REDIS_URL || 'redis://localhost:6379';

// Middleware
app.use(cors());
app.use(express.json());

// Initialize Event Bus
const eventBus = new EventBus(REDIS_URL);

// Store notifications
const notifications = [];
const MAX_NOTIFICATIONS = 100;

// WebSocket connections
const clients = new Set();

// Broadcast to all connected clients
function broadcast(data) {
  const message = JSON.stringify(data);
  clients.forEach(client => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  });
}

// Add notification and broadcast
function addNotification(type, title, message, data = {}) {
  const notification = {
    id: `notif-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    type,
    title,
    message,
    data,
    timestamp: new Date().toISOString(),
    read: false,
  };
  
  notifications.unshift(notification);
  
  // Keep only the last MAX_NOTIFICATIONS
  if (notifications.length > MAX_NOTIFICATIONS) {
    notifications.length = MAX_NOTIFICATIONS;
  }
  
  // Broadcast to all connected clients
  broadcast({
    type: 'NOTIFICATION',
    notification,
  });
  
  console.log(`Notification created: ${title}`);
  return notification;
}

// Subscribe to all relevant events
eventBus.subscribe(EventTypes.ORDER_CREATED, (event) => {
  const { orderId, customerId, totalAmount } = event.data;
  addNotification(
    'info',
    'New Order Created',
    `Order ${orderId} has been created for customer ${customerId}`,
    { orderId, customerId, totalAmount }
  );
});

eventBus.subscribe(EventTypes.ORDER_CONFIRMED, (event) => {
  const { orderId } = event.data;
  addNotification(
    'success',
    'Order Confirmed',
    `Order ${orderId} has been confirmed and inventory reserved`,
    { orderId }
  );
});

eventBus.subscribe(EventTypes.ORDER_CANCELLED, (event) => {
  const { orderId, reason } = event.data;
  addNotification(
    'warning',
    'Order Cancelled',
    `Order ${orderId} has been cancelled. Reason: ${reason}`,
    { orderId, reason }
  );
});

eventBus.subscribe(EventTypes.ORDER_SHIPPED, (event) => {
  const { orderId, trackingNumber } = event.data;
  addNotification(
    'success',
    'Order Shipped',
    `Order ${orderId} has been shipped. Tracking: ${trackingNumber}`,
    { orderId, trackingNumber }
  );
});

eventBus.subscribe(EventTypes.INVENTORY_LOW, (event) => {
  const { productId, productName, available, threshold } = event.data;
  addNotification(
    'error',
    'Low Inventory Alert',
    `Product ${productName} (${productId}) is running low. Available: ${available}, Threshold: ${threshold}`,
    { productId, productName, available, threshold }
  );
});

eventBus.subscribe(EventTypes.INVENTORY_RESERVED, (event) => {
  const { orderId, items } = event.data;
  addNotification(
    'info',
    'Inventory Reserved',
    `Inventory reserved for order ${orderId}`,
    { orderId, itemCount: items.length }
  );
});

eventBus.subscribe(EventTypes.INVENTORY_RELEASED, (event) => {
  const { orderId } = event.data;
  addNotification(
    'info',
    'Inventory Released',
    `Inventory released for order ${orderId}`,
    { orderId }
  );
});

// WebSocket connection handling
wss.on('connection', (ws) => {
  console.log('New WebSocket client connected');
  clients.add(ws);
  
  // Send recent notifications to new client
  ws.send(JSON.stringify({
    type: 'INITIAL_NOTIFICATIONS',
    notifications: notifications.slice(0, 20),
  }));
  
  ws.on('close', () => {
    console.log('WebSocket client disconnected');
    clients.delete(ws);
  });
  
  ws.on('error', (error) => {
    console.error('WebSocket error:', error);
    clients.delete(ws);
  });
});

// API Routes

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    service: 'notification-service',
    connectedClients: clients.size,
  });
});

// Get all notifications
app.get('/notifications', (req, res) => {
  const limit = parseInt(req.query.limit) || 50;
  res.json({ 
    notifications: notifications.slice(0, limit),
    total: notifications.length,
  });
});

// Get unread notifications
app.get('/notifications/unread', (req, res) => {
  const unread = notifications.filter(n => !n.read);
  res.json({ 
    notifications: unread,
    count: unread.length,
  });
});

// Mark notification as read
app.put('/notifications/:id/read', (req, res) => {
  const { id } = req.params;
  const notification = notifications.find(n => n.id === id);
  
  if (!notification) {
    return res.status(404).json({ error: 'Notification not found' });
  }
  
  notification.read = true;
  
  broadcast({
    type: 'NOTIFICATION_READ',
    notificationId: id,
  });
  
  res.json({ success: true, notification });
});

// Mark all as read
app.put('/notifications/read-all', (req, res) => {
  notifications.forEach(n => n.read = true);
  
  broadcast({
    type: 'ALL_NOTIFICATIONS_READ',
  });
  
  res.json({ success: true, count: notifications.length });
});

// Clear all notifications
app.delete('/notifications', (req, res) => {
  const count = notifications.length;
  notifications.length = 0;
  
  broadcast({
    type: 'NOTIFICATIONS_CLEARED',
  });
  
  res.json({ success: true, cleared: count });
});

// Start server
server.listen(PORT, () => {
  console.log(`Notification Service listening on port ${PORT}`);
  console.log(`WebSocket server ready`);
  console.log(`Redis: ${REDIS_URL}`);
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM received, closing connections...');
  
  clients.forEach(client => client.close());
  await eventBus.close();
  
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});
