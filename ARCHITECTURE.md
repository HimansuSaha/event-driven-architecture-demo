# Architecture Deep Dive

## Event Sourcing Implementation

### What is Event Sourcing?

Event Sourcing is a pattern where all changes to application state are stored as a sequence of events. Instead of storing just the current state, we store all the events that led to that state.

### Benefits

1. **Complete Audit Trail**: Every change is recorded
2. **Time Travel**: Rebuild state at any point in time
3. **Bug Analysis**: Replay events to reproduce issues
4. **Business Intelligence**: Analyze historical data
5. **Event Replay**: Reprocess events with new logic

### Implementation in This Project

```javascript
// Event Store saves every state change
await eventStore.saveEvent(
  aggregateId,      // Entity ID (order ID, product ID)
  aggregateType,    // Entity type (Order, Inventory)
  eventType,        // What happened (ORDER_CREATED)
  eventData,        // Data about the event
  metadata          // Context (user, correlation ID)
);

// Rebuild state from events
const events = await eventStore.getEvents(orderId);
const order = new Order(orderId);
events.forEach(event => order.apply(event));
```

## CQRS Pattern

### What is CQRS?

Command Query Responsibility Segregation separates read and write operations into different models.

### Why Use CQRS?

1. **Performance**: Optimize reads and writes independently
2. **Scalability**: Scale read and write sides differently
3. **Flexibility**: Different data models for different needs
4. **Security**: Separate permissions for commands and queries

### Implementation

**Write Side (Commands)**
```javascript
// Command creates events
app.post('/orders', async (req, res) => {
  // Validate command
  // Save event to event store
  await eventStore.saveEvent(...);
  // Publish to event bus
  await eventBus.publish(...);
});
```

**Read Side (Queries)**
```javascript
// Query uses optimized read model
app.get('/orders', (req, res) => {
  // Query from in-memory read model (fast)
  const orders = Array.from(ordersReadModel.values());
  res.json({ orders });
});
```

**Read Model Projection**
```javascript
// Update read model when events occur
function updateReadModel(order) {
  ordersReadModel.set(order.id, order.toJSON());
}
```

## Pub/Sub Messaging

### Event Bus Pattern

The event bus enables loosely coupled communication between services.

### How It Works

1. **Publisher**: Service publishes events (doesn't know who subscribes)
2. **Event Bus**: Redis Pub/Sub distributes events
3. **Subscribers**: Services subscribe to event types they care about

### Benefits

1. **Loose Coupling**: Services don't depend on each other
2. **Scalability**: Easy to add new services
3. **Flexibility**: Change subscribers without affecting publishers
4. **Resilience**: Service failures don't cascade

### Example Flow

```
Order Service (Publisher)
    │
    ├─→ Publishes: ORDER_CREATED
    │
Redis Event Bus
    │
    ├─→ Inventory Service (Subscriber)
    │   └─→ Reserves inventory
    │   └─→ Publishes: INVENTORY_RESERVED
    │
    └─→ Notification Service (Subscriber)
        └─→ Sends notification
```

## Event Store Design

### Schema

```javascript
{
  aggregateId: "order-123",        // Entity ID
  aggregateType: "Order",          // Entity type
  eventType: "ORDER_CREATED",      // Event name
  eventData: {                     // Event payload
    customerId: "cust-456",
    items: [...]
  },
  metadata: {                      // Context
    userId: "user-789",
    correlationId: "req-abc",
    causationId: "event-xyz"
  },
  version: 1,                      // Optimistic locking
  timestamp: "2024-01-01T00:00:00Z"
}
```

### Indexes

- `aggregateId + version`: Fast aggregate rebuild
- `aggregateType + timestamp`: Query by type
- `eventType`: Event type analytics

## Aggregate Pattern

### What is an Aggregate?

An aggregate is a cluster of domain objects that can be treated as a single unit for data changes.

### Characteristics

1. **Consistency Boundary**: Changes are atomic within aggregate
2. **Event Application**: State changes by applying events
3. **Versioning**: Optimistic concurrency control
4. **Identity**: Unique identifier (aggregate ID)

### Example: Order Aggregate

```javascript
class Order {
  constructor(id) {
    this.id = id;
    this.status = 'PENDING';
    this.version = 0;
  }

  // Apply event to change state
  apply(event) {
    switch (event.eventType) {
      case 'ORDER_CREATED':
        this.customerId = event.eventData.customerId;
        this.items = event.eventData.items;
        break;
      case 'ORDER_CONFIRMED':
        this.status = 'CONFIRMED';
        break;
    }
    this.version = event.version;
  }

  // Rebuild from history
  static async rebuild(id, eventStore) {
    const events = await eventStore.getEvents(id);
    const order = new Order(id);
    events.forEach(event => order.apply(event));
    return order;
  }
}
```

## Service Communication Patterns

### 1. Event-Driven Communication

**When to use**: Asynchronous, eventual consistency acceptable

```javascript
// Service A publishes
await eventBus.publish('ORDER_CREATED', { orderId });

// Service B subscribes
eventBus.subscribe('ORDER_CREATED', async (event) => {
  // React to event
});
```

### 2. Request/Response (via API Gateway)

**When to use**: Synchronous queries, immediate response needed

```javascript
// Frontend → API Gateway → Service
const response = await axios.get('/api/orders');
```

### 3. Choreography vs Orchestration

**Choreography** (used in this project):
- Services react to events independently
- No central coordinator
- Better for complex workflows
- Used: Order → Inventory → Notification

**Orchestration** (alternative):
- Central service coordinates
- Better for simple workflows
- More control over flow

## Data Consistency

### Eventual Consistency

This system uses **eventual consistency**:

1. Event published to bus
2. Subscribers process asynchronously
3. Read models updated eventually
4. System converges to consistent state

### Handling Inconsistencies

1. **Idempotency**: Process same event multiple times safely
2. **Event Ordering**: Version numbers ensure correct order
3. **Compensation**: Cancel events can undo actions
4. **Monitoring**: Track event processing lag

## Scalability Patterns

### Horizontal Scaling

- Multiple instances of each service
- Load balancer distributes requests
- Stateless services (state in event store)

### Partitioning

- Shard by aggregate ID
- Different services handle different aggregates
- Parallel processing

### Caching

- Read models cache event store data
- In-memory for fast access
- Refresh from events

## Error Handling

### Retry Strategies

```javascript
async function withRetry(fn, maxRetries = 3) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error) {
      if (i === maxRetries - 1) throw error;
      await sleep(Math.pow(2, i) * 1000);
    }
  }
}
```

### Dead Letter Queue

For failed events:
1. Retry processing
2. If still fails, move to DLQ
3. Alert operations team
4. Manual intervention or replay

### Circuit Breaker

Prevent cascading failures:
```javascript
const breaker = new CircuitBreaker(serviceCall, {
  timeout: 3000,
  errorThreshold: 50,
  resetTimeout: 30000
});
```

## Testing Strategies

### Unit Tests

Test aggregate logic:
```javascript
test('order applies created event', () => {
  const order = new Order('order-1');
  order.apply({
    eventType: 'ORDER_CREATED',
    eventData: { customerId: 'cust-1' }
  });
  expect(order.customerId).toBe('cust-1');
});
```

### Integration Tests

Test event flow:
```javascript
test('order creation reserves inventory', async () => {
  await createOrder({ items: [...] });
  await waitForEvent('INVENTORY_RESERVED');
  const inventory = await getInventory(productId);
  expect(inventory.reserved).toBeGreaterThan(0);
});
```

### Event Replay Tests

Test event sourcing:
```javascript
test('rebuild order from events', async () => {
  const events = await eventStore.getEvents(orderId);
  const order = rebuildOrder(orderId, events);
  expect(order.status).toBe('CONFIRMED');
});
```

## Performance Optimization

### Read Model Optimization

1. **In-Memory Cache**: Fast queries
2. **Denormalization**: Optimize for query patterns
3. **Indexing**: Fast lookups
4. **Materialized Views**: Pre-computed aggregations

### Event Processing

1. **Batching**: Process multiple events together
2. **Parallel Processing**: Multiple consumers
3. **Compression**: Reduce event size
4. **Sampling**: Only process sample for analytics

### Connection Pooling

```javascript
const redis = new Redis({
  maxRetriesPerRequest: 3,
  enableReadyCheck: true,
  lazyConnect: true
});
```

## Monitoring and Observability

### Metrics to Track

1. **Event Metrics**:
   - Events published per second
   - Event processing latency
   - Failed events count

2. **Service Metrics**:
   - Request rate
   - Error rate
   - Response time

3. **Business Metrics**:
   - Orders per hour
   - Inventory turnover
   - Cancellation rate

### Logging Strategy

```javascript
logger.info('Event published', {
  eventType: event.type,
  aggregateId: event.aggregateId,
  timestamp: event.timestamp
});
```

### Distributed Tracing

Track requests across services:
```javascript
const correlationId = generateId();
metadata.correlationId = correlationId;
// Pass through all service calls
```

## Security Considerations

### Authentication

```javascript
// Add JWT middleware
app.use(authenticateJWT);

// Check permissions
if (!user.can('create:order')) {
  return res.status(403).json({ error: 'Forbidden' });
}
```

### Event Validation

```javascript
function validateEvent(event) {
  if (!event.type || !event.data) {
    throw new Error('Invalid event');
  }
  // Additional validation
}
```

### Data Privacy

1. **PII Masking**: Mask sensitive data in logs
2. **Encryption**: Encrypt data at rest
3. **Access Control**: Role-based permissions
4. **Audit Trail**: Log all access

## Migration Strategies

### Adding Event Sourcing to Existing System

1. **Phase 1**: Add event store alongside existing DB
2. **Phase 2**: Write to both (dual write)
3. **Phase 3**: Migrate data to events
4. **Phase 4**: Switch to event store
5. **Phase 5**: Remove old DB

### Schema Evolution

Handle event schema changes:

```javascript
function migrateEvent(event) {
  if (event.version === 1) {
    // Upgrade v1 to v2
    return { ...event, version: 2, newField: 'default' };
  }
  return event;
}
```

## Conclusion

This architecture provides:
- ✅ Scalability through microservices
- ✅ Reliability through event sourcing
- ✅ Flexibility through loose coupling
- ✅ Observability through event trails
- ✅ Extensibility through event-driven design

Perfect foundation for building modern, distributed systems!
