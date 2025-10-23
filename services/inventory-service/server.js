require('dotenv').config();
const express = require('express');
const cors = require('cors');
const EventBus = require('../../shared/event-bus');
const EventStore = require('../../shared/event-store');
const { EventTypes, AggregateTypes } = require('../../shared/constants');

const app = express();
const PORT = process.env.PORT || 3002;
const REDIS_URL = process.env.REDIS_URL || 'redis://localhost:6379';
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/inventory';

// Middleware
app.use(cors());
app.use(express.json());

// Initialize Event Bus and Event Store
const eventBus = new EventBus(REDIS_URL);
const eventStore = new EventStore(MONGODB_URI);

// In-memory inventory read model
const inventoryReadModel = new Map();

// Inventory Aggregate
class InventoryItem {
  constructor(productId) {
    this.productId = productId;
    this.productName = '';
    this.quantity = 0;
    this.reserved = 0;
    this.available = 0;
    this.lowStockThreshold = 10;
    this.version = 0;
  }

  apply(event) {
    switch (event.eventType) {
      case EventTypes.INVENTORY_UPDATED:
        this.productName = event.eventData.productName || this.productName;
        this.quantity = event.eventData.quantity;
        this.available = this.quantity - this.reserved;
        this.lowStockThreshold = event.eventData.lowStockThreshold || this.lowStockThreshold;
        break;
      
      case EventTypes.INVENTORY_RESERVED:
        this.reserved += event.eventData.quantity;
        this.available = this.quantity - this.reserved;
        break;
      
      case EventTypes.INVENTORY_RELEASED:
        this.reserved -= event.eventData.quantity;
        this.available = this.quantity - this.reserved;
        break;
    }
    
    this.version = event.version;
  }

  toJSON() {
    return {
      productId: this.productId,
      productName: this.productName,
      quantity: this.quantity,
      reserved: this.reserved,
      available: this.available,
      lowStockThreshold: this.lowStockThreshold,
      version: this.version,
    };
  }
}

// Rebuild inventory item from events
async function rebuildInventoryItem(productId) {
  const events = await eventStore.getEvents(productId);
  const item = new InventoryItem(productId);
  
  events.forEach(event => item.apply(event));
  
  return item;
}

// Update read model
function updateReadModel(item) {
  inventoryReadModel.set(item.productId, item.toJSON());
}

// Initialize read model
async function initializeReadModel() {
  try {
    const events = await eventStore.getAllEvents(AggregateTypes.INVENTORY, 1000);
    const itemMap = new Map();
    
    events.forEach(event => {
      if (!itemMap.has(event.aggregateId)) {
        itemMap.set(event.aggregateId, []);
      }
      itemMap.get(event.aggregateId).push(event);
    });
    
    for (const [productId, itemEvents] of itemMap) {
      const item = new InventoryItem(productId);
      itemEvents
        .sort((a, b) => a.version - b.version)
        .forEach(event => item.apply(event));
      updateReadModel(item);
    }
    
    console.log(`Initialized inventory read model with ${inventoryReadModel.size} items`);
  } catch (error) {
    console.error('Error initializing read model:', error);
  }
}

// Subscribe to order events
eventBus.subscribe(EventTypes.ORDER_CREATED, async (event) => {
  console.log('Received ORDER_CREATED event:', event.data);
  
  const { orderId, items } = event.data;
  
  try {
    let allAvailable = true;
    
    // Check availability for all items
    for (const item of items) {
      const inventoryItem = inventoryReadModel.get(item.productId);
      
      if (!inventoryItem || inventoryItem.available < item.quantity) {
        allAvailable = false;
        console.log(`Insufficient inventory for product ${item.productId}`);
        break;
      }
    }
    
    if (allAvailable) {
      // Reserve inventory for each item
      for (const item of items) {
        await eventStore.saveEvent(
          item.productId,
          AggregateTypes.INVENTORY,
          EventTypes.INVENTORY_RESERVED,
          {
            orderId,
            quantity: item.quantity,
          },
          { causationId: event.id }
        );
        
        // Update read model
        const inventoryItem = await rebuildInventoryItem(item.productId);
        updateReadModel(inventoryItem);
        
        // Check for low stock
        if (inventoryItem.available <= inventoryItem.lowStockThreshold) {
          await eventBus.publish(EventTypes.INVENTORY_LOW, {
            productId: item.productId,
            productName: inventoryItem.productName,
            available: inventoryItem.available,
            threshold: inventoryItem.lowStockThreshold,
          });
        }
      }
      
      // Publish inventory reserved event
      await eventBus.publish(EventTypes.INVENTORY_RESERVED, {
        orderId,
        items: items.map(item => ({
          productId: item.productId,
          quantity: item.quantity,
        })),
      });
      
      console.log(`Inventory reserved for order ${orderId}`);
    } else {
      console.log(`Cannot reserve inventory for order ${orderId}`);
    }
  } catch (error) {
    console.error('Error processing order created event:', error);
  }
});

// Subscribe to order cancelled events
eventBus.subscribe(EventTypes.ORDER_CANCELLED, async (event) => {
  console.log('Received ORDER_CANCELLED event:', event.data);
  
  const { orderId } = event.data;
  
  try {
    // Find all reserved inventory for this order
    const events = await eventStore.getAllEvents(AggregateTypes.INVENTORY, 1000);
    const reservedItems = events.filter(
      e => e.eventType === EventTypes.INVENTORY_RESERVED && e.eventData.orderId === orderId
    );
    
    // Release inventory for each item
    for (const reservedEvent of reservedItems) {
      await eventStore.saveEvent(
        reservedEvent.aggregateId,
        AggregateTypes.INVENTORY,
        EventTypes.INVENTORY_RELEASED,
        {
          orderId,
          quantity: reservedEvent.eventData.quantity,
        },
        { causationId: event.id }
      );
      
      // Update read model
      const inventoryItem = await rebuildInventoryItem(reservedEvent.aggregateId);
      updateReadModel(inventoryItem);
    }
    
    // Publish inventory released event
    await eventBus.publish(EventTypes.INVENTORY_RELEASED, {
      orderId,
    });
    
    console.log(`Inventory released for cancelled order ${orderId}`);
  } catch (error) {
    console.error('Error releasing inventory:', error);
  }
});

// API Routes

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'healthy', service: 'inventory-service' });
});

// Get all inventory items
app.get('/inventory', (req, res) => {
  const items = Array.from(inventoryReadModel.values());
  res.json({ items });
});

// Get inventory item by product ID
app.get('/inventory/:productId', async (req, res) => {
  try {
    const { productId } = req.params;
    
    if (inventoryReadModel.has(productId)) {
      return res.json({ item: inventoryReadModel.get(productId) });
    }
    
    const item = await rebuildInventoryItem(productId);
    
    if (item.version === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }
    
    res.json({ item: item.toJSON() });
  } catch (error) {
    console.error('Error fetching inventory:', error);
    res.status(500).json({ error: 'Failed to fetch inventory' });
  }
});

// Update inventory (Command)
app.put('/inventory/:productId', async (req, res) => {
  try {
    const { productId } = req.params;
    const { productName, quantity, lowStockThreshold } = req.body;
    
    if (quantity === undefined || quantity < 0) {
      return res.status(400).json({ error: 'Invalid quantity' });
    }
    
    // Save update event
    const event = await eventStore.saveEvent(
      productId,
      AggregateTypes.INVENTORY,
      EventTypes.INVENTORY_UPDATED,
      {
        productName,
        quantity,
        lowStockThreshold,
      }
    );
    
    // Publish event
    await eventBus.publish(EventTypes.INVENTORY_UPDATED, {
      productId,
      productName,
      quantity,
    });
    
    // Update read model
    const item = await rebuildInventoryItem(productId);
    updateReadModel(item);
    
    res.json({
      success: true,
      item: item.toJSON(),
    });
  } catch (error) {
    console.error('Error updating inventory:', error);
    res.status(500).json({ error: 'Failed to update inventory' });
  }
});

// Get inventory events
app.get('/inventory/:productId/events', async (req, res) => {
  try {
    const { productId } = req.params;
    const events = await eventStore.getEvents(productId);
    res.json({ events });
  } catch (error) {
    console.error('Error fetching inventory events:', error);
    res.status(500).json({ error: 'Failed to fetch inventory events' });
  }
});

// Start server
async function startServer() {
  try {
    await eventStore.connect();
    await initializeReadModel();
    
    // Initialize some sample inventory if empty
    if (inventoryReadModel.size === 0) {
      console.log('Initializing sample inventory...');
      const sampleProducts = [
        { productId: 'prod-1', productName: 'Laptop', quantity: 50, lowStockThreshold: 10 },
        { productId: 'prod-2', productName: 'Mouse', quantity: 200, lowStockThreshold: 20 },
        { productId: 'prod-3', productName: 'Keyboard', quantity: 150, lowStockThreshold: 15 },
        { productId: 'prod-4', productName: 'Monitor', quantity: 75, lowStockThreshold: 10 },
        { productId: 'prod-5', productName: 'Headphones', quantity: 100, lowStockThreshold: 15 },
      ];
      
      for (const product of sampleProducts) {
        const event = await eventStore.saveEvent(
          product.productId,
          AggregateTypes.INVENTORY,
          EventTypes.INVENTORY_UPDATED,
          product
        );
        
        const item = new InventoryItem(product.productId);
        item.apply(event);
        updateReadModel(item);
      }
      
      console.log('Sample inventory initialized');
    }
    
    app.listen(PORT, () => {
      console.log(`Inventory Service listening on port ${PORT}`);
      console.log(`MongoDB: ${MONGODB_URI}`);
      console.log(`Redis: ${REDIS_URL}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();
