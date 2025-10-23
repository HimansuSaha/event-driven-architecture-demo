require('dotenv').config();
const express = require('express');
const cors = require('cors');
const EventBus = require('../../shared/event-bus');
const EventStore = require('../../shared/event-store');
const { EventTypes, AggregateTypes, OrderStatus } = require('../../shared/constants');

const app = express();
const PORT = process.env.PORT || 3001;
const REDIS_URL = process.env.REDIS_URL || 'redis://localhost:6379';
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/orders';

// Middleware
app.use(cors());
app.use(express.json());

// Initialize Event Bus and Event Store
const eventBus = new EventBus(REDIS_URL);
const eventStore = new EventStore(MONGODB_URI);

// In-memory read model (CQRS Read side)
const ordersReadModel = new Map();

// Order Aggregate
class Order {
  constructor(id) {
    this.id = id;
    this.customerId = null;
    this.items = [];
    this.totalAmount = 0;
    this.status = OrderStatus.PENDING;
    this.version = 0;
    this.createdAt = null;
    this.updatedAt = null;
  }

  // Apply events to rebuild state (Event Sourcing)
  apply(event) {
    switch (event.eventType) {
      case EventTypes.ORDER_CREATED:
        this.customerId = event.eventData.customerId;
        this.items = event.eventData.items;
        this.totalAmount = event.eventData.totalAmount;
        this.status = OrderStatus.PENDING;
        this.createdAt = event.timestamp;
        this.updatedAt = event.timestamp;
        break;
      
      case EventTypes.ORDER_CONFIRMED:
        this.status = OrderStatus.CONFIRMED;
        this.updatedAt = event.timestamp;
        break;
      
      case EventTypes.ORDER_CANCELLED:
        this.status = OrderStatus.CANCELLED;
        this.updatedAt = event.timestamp;
        break;
      
      case EventTypes.ORDER_SHIPPED:
        this.status = OrderStatus.SHIPPED;
        this.updatedAt = event.timestamp;
        break;
      
      case EventTypes.ORDER_DELIVERED:
        this.status = OrderStatus.DELIVERED;
        this.updatedAt = event.timestamp;
        break;
    }
    
    this.version = event.version;
  }

  toJSON() {
    return {
      id: this.id,
      customerId: this.customerId,
      items: this.items,
      totalAmount: this.totalAmount,
      status: this.status,
      version: this.version,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }
}

// Rebuild order from events
async function rebuildOrder(orderId) {
  const events = await eventStore.getEvents(orderId);
  const order = new Order(orderId);
  
  events.forEach(event => order.apply(event));
  
  return order;
}

// Update read model
function updateReadModel(order) {
  ordersReadModel.set(order.id, order.toJSON());
}

// Initialize read model from event store
async function initializeReadModel() {
  try {
    const events = await eventStore.getAllEvents(AggregateTypes.ORDER, 1000);
    const orderMap = new Map();
    
    // Group events by aggregateId
    events.forEach(event => {
      if (!orderMap.has(event.aggregateId)) {
        orderMap.set(event.aggregateId, []);
      }
      orderMap.get(event.aggregateId).push(event);
    });
    
    // Rebuild each order and update read model
    for (const [orderId, orderEvents] of orderMap) {
      const order = new Order(orderId);
      orderEvents
        .sort((a, b) => a.version - b.version)
        .forEach(event => order.apply(event));
      updateReadModel(order);
    }
    
    console.log(`Initialized read model with ${ordersReadModel.size} orders`);
  } catch (error) {
    console.error('Error initializing read model:', error);
  }
}

// Subscribe to inventory events
eventBus.subscribe(EventTypes.INVENTORY_RESERVED, async (event) => {
  console.log('Received INVENTORY_RESERVED event:', event.data);
  
  const { orderId } = event.data;
  
  try {
    // Save confirmation event
    await eventStore.saveEvent(
      orderId,
      AggregateTypes.ORDER,
      EventTypes.ORDER_CONFIRMED,
      { confirmedAt: new Date().toISOString() },
      { causationId: event.id }
    );
    
    // Publish order confirmed event
    await eventBus.publish(EventTypes.ORDER_CONFIRMED, {
      orderId,
      confirmedAt: new Date().toISOString(),
    });
    
    // Update read model
    const order = await rebuildOrder(orderId);
    updateReadModel(order);
    
    console.log(`Order ${orderId} confirmed`);
  } catch (error) {
    console.error('Error confirming order:', error);
  }
});

// API Routes

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'healthy', service: 'order-service' });
});

// Create order (Command)
app.post('/orders', async (req, res) => {
  try {
    const { customerId, items } = req.body;
    
    if (!customerId || !items || items.length === 0) {
      return res.status(400).json({ error: 'Invalid order data' });
    }
    
    // Calculate total
    const totalAmount = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    
    // Generate order ID
    const orderId = `order-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    // Save event to event store
    const event = await eventStore.saveEvent(
      orderId,
      AggregateTypes.ORDER,
      EventTypes.ORDER_CREATED,
      {
        customerId,
        items,
        totalAmount,
      },
      { userId: customerId }
    );
    
    // Publish event to event bus
    await eventBus.publish(EventTypes.ORDER_CREATED, {
      orderId,
      customerId,
      items,
      totalAmount,
    });
    
    // Update read model
    const order = new Order(orderId);
    order.apply(event);
    updateReadModel(order);
    
    res.status(201).json({
      success: true,
      order: order.toJSON(),
    });
  } catch (error) {
    console.error('Error creating order:', error);
    res.status(500).json({ error: 'Failed to create order' });
  }
});

// Get all orders (Query - CQRS Read side)
app.get('/orders', (req, res) => {
  const orders = Array.from(ordersReadModel.values());
  res.json({ orders });
});

// Get order by ID (Query)
app.get('/orders/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    // Try read model first (fast)
    if (ordersReadModel.has(id)) {
      return res.json({ order: ordersReadModel.get(id) });
    }
    
    // Rebuild from events if not in read model
    const order = await rebuildOrder(id);
    
    if (order.version === 0) {
      return res.status(404).json({ error: 'Order not found' });
    }
    
    res.json({ order: order.toJSON() });
  } catch (error) {
    console.error('Error fetching order:', error);
    res.status(500).json({ error: 'Failed to fetch order' });
  }
});

// Get order events (Event History)
app.get('/orders/:id/events', async (req, res) => {
  try {
    const { id } = req.params;
    const events = await eventStore.getEvents(id);
    res.json({ events });
  } catch (error) {
    console.error('Error fetching order events:', error);
    res.status(500).json({ error: 'Failed to fetch order events' });
  }
});

// Cancel order (Command)
app.post('/orders/:id/cancel', async (req, res) => {
  try {
    const { id } = req.params;
    
    // Rebuild current state
    const order = await rebuildOrder(id);
    
    if (order.version === 0) {
      return res.status(404).json({ error: 'Order not found' });
    }
    
    if (order.status === OrderStatus.CANCELLED) {
      return res.status(400).json({ error: 'Order already cancelled' });
    }
    
    if (order.status === OrderStatus.SHIPPED || order.status === OrderStatus.DELIVERED) {
      return res.status(400).json({ error: 'Cannot cancel shipped or delivered order' });
    }
    
    // Save cancellation event
    const event = await eventStore.saveEvent(
      id,
      AggregateTypes.ORDER,
      EventTypes.ORDER_CANCELLED,
      { reason: req.body.reason || 'Customer request' }
    );
    
    // Publish event
    await eventBus.publish(EventTypes.ORDER_CANCELLED, {
      orderId: id,
      reason: req.body.reason || 'Customer request',
    });
    
    // Update read model
    order.apply(event);
    updateReadModel(order);
    
    res.json({
      success: true,
      order: order.toJSON(),
    });
  } catch (error) {
    console.error('Error cancelling order:', error);
    res.status(500).json({ error: 'Failed to cancel order' });
  }
});

// Ship order (Command)
app.post('/orders/:id/ship', async (req, res) => {
  try {
    const { id } = req.params;
    
    const order = await rebuildOrder(id);
    
    if (order.version === 0) {
      return res.status(404).json({ error: 'Order not found' });
    }
    
    if (order.status !== OrderStatus.CONFIRMED) {
      return res.status(400).json({ error: 'Can only ship confirmed orders' });
    }
    
    // Save shipped event
    const event = await eventStore.saveEvent(
      id,
      AggregateTypes.ORDER,
      EventTypes.ORDER_SHIPPED,
      { 
        trackingNumber: req.body.trackingNumber || `TRK-${Date.now()}`,
        shippedAt: new Date().toISOString(),
      }
    );
    
    // Publish event
    await eventBus.publish(EventTypes.ORDER_SHIPPED, {
      orderId: id,
      trackingNumber: event.eventData.trackingNumber,
    });
    
    // Update read model
    order.apply(event);
    updateReadModel(order);
    
    res.json({
      success: true,
      order: order.toJSON(),
    });
  } catch (error) {
    console.error('Error shipping order:', error);
    res.status(500).json({ error: 'Failed to ship order' });
  }
});

// Start server
async function startServer() {
  try {
    // Connect to event store
    await eventStore.connect();
    
    // Initialize read model
    await initializeReadModel();
    
    // Start Express server
    app.listen(PORT, () => {
      console.log(`Order Service listening on port ${PORT}`);
      console.log(`MongoDB: ${MONGODB_URI}`);
      console.log(`Redis: ${REDIS_URL}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();
