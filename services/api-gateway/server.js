require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { createProxyMiddleware } = require('http-proxy-middleware');

const app = express();
const PORT = process.env.PORT || 3000;

const ORDER_SERVICE_URL = process.env.ORDER_SERVICE_URL || 'http://localhost:3001';
const INVENTORY_SERVICE_URL = process.env.INVENTORY_SERVICE_URL || 'http://localhost:3002';
const NOTIFICATION_SERVICE_URL = process.env.NOTIFICATION_SERVICE_URL || 'http://localhost:3003';

// Middleware
app.use(cors());
app.use(express.json());

// Request logging
app.use((req, res, next) => {
  console.log(`${req.method} ${req.path}`);
  next();
});

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    service: 'api-gateway',
    timestamp: new Date().toISOString(),
  });
});

// API info
app.get('/api', (req, res) => {
  res.json({
    name: 'Event-Driven Architecture API Gateway',
    version: '1.0.0',
    endpoints: {
      orders: '/api/orders',
      inventory: '/api/inventory',
      notifications: '/api/notifications',
    },
    services: {
      orderService: ORDER_SERVICE_URL,
      inventoryService: INVENTORY_SERVICE_URL,
      notificationService: NOTIFICATION_SERVICE_URL,
    },
  });
});

// Proxy to Order Service
app.use('/api/orders', createProxyMiddleware({
  target: ORDER_SERVICE_URL,
  changeOrigin: true,
  pathRewrite: {
    '^/api/orders': '/orders',
  },
  onError: (err, req, res) => {
    console.error('Order Service proxy error:', err);
    res.status(503).json({ 
      error: 'Order Service unavailable',
      message: err.message,
    });
  },
}));

// Proxy to Inventory Service
app.use('/api/inventory', createProxyMiddleware({
  target: INVENTORY_SERVICE_URL,
  changeOrigin: true,
  pathRewrite: {
    '^/api/inventory': '/inventory',
  },
  onError: (err, req, res) => {
    console.error('Inventory Service proxy error:', err);
    res.status(503).json({ 
      error: 'Inventory Service unavailable',
      message: err.message,
    });
  },
}));

// Proxy to Notification Service
app.use('/api/notifications', createProxyMiddleware({
  target: NOTIFICATION_SERVICE_URL,
  changeOrigin: true,
  pathRewrite: {
    '^/api/notifications': '/notifications',
  },
  onError: (err, req, res) => {
    console.error('Notification Service proxy error:', err);
    res.status(503).json({ 
      error: 'Notification Service unavailable',
      message: err.message,
    });
  },
}));

// WebSocket proxy for notifications
app.use('/ws', createProxyMiddleware({
  target: NOTIFICATION_SERVICE_URL,
  changeOrigin: true,
  ws: true,
  onError: (err, req, res) => {
    console.error('WebSocket proxy error:', err);
  },
}));

// 404 handler
app.use((req, res) => {
  res.status(404).json({ 
    error: 'Not Found',
    path: req.path,
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('Gateway error:', err);
  res.status(500).json({ 
    error: 'Internal Server Error',
    message: err.message,
  });
});

// Start server
const server = app.listen(PORT, () => {
  console.log(`API Gateway listening on port ${PORT}`);
  console.log(`Order Service: ${ORDER_SERVICE_URL}`);
  console.log(`Inventory Service: ${INVENTORY_SERVICE_URL}`);
  console.log(`Notification Service: ${NOTIFICATION_SERVICE_URL}`);
});

// Handle WebSocket upgrade
server.on('upgrade', (request, socket, head) => {
  if (request.url.startsWith('/ws')) {
    console.log('WebSocket upgrade request');
  }
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, closing server...');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});
