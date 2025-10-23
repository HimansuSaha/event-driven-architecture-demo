# Event-Driven Architecture Demo

A production-ready, scalable event-driven microservices architecture demonstration featuring **Event Sourcing**, **CQRS**, and **Pub/Sub patterns** built with Express.js and React.

![Architecture](https://img.shields.io/badge/Architecture-Microservices-blue)
![Event Sourcing](https://img.shields.io/badge/Pattern-Event%20Sourcing-green)
![CQRS](https://img.shields.io/badge/Pattern-CQRS-orange)
![Docker](https://img.shields.io/badge/Container-Docker-2496ED)
![Kubernetes](https://img.shields.io/badge/Orchestration-Kubernetes-326CE5)

## ⚡ ONE-SHOT START (Windows)

**Get running in 60 seconds:**

```powershell
cd event-driven-architecture-demo
docker-compose up --build -d
```

**Then open:** http://localhost

That's it! See [ONE-SHOT-START.md](ONE-SHOT-START.md) for detailed validation.

---

## 🎯 Overview

This project is a complete, working example of modern event-driven architecture patterns that can be used as a foundation for building scalable, real-time applications. It demonstrates:

- **Event Sourcing**: All state changes are stored as immutable events
- **CQRS (Command Query Responsibility Segregation)**: Separate read and write models
- **Pub/Sub Messaging**: Loosely coupled microservices using Redis
- **Real-time Updates**: WebSocket connections for live notifications
- **Full Audit Trail**: Complete event history for every aggregate
- **Time-Travel Debugging**: Rebuild any state at any point in time

## 🏗️ Architecture

```
┌─────────────────┐
│   React Frontend │
│   (Port 80/3001) │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  API Gateway     │
│   (Port 3000)    │
└────────┬────────┘
         │
    ┌────┴────┬──────────┬──────────────┐
    ▼         ▼          ▼              ▼
┌─────────┐ ┌───────────┐ ┌──────────┐ ┌──────────────┐
│ Order   │ │Inventory  │ │Notification│ │  Event Bus   │
│Service  │ │ Service   │ │  Service   │ │   (Redis)    │
│(3001)   │ │  (3002)   │ │   (3003)   │ │   (6379)     │
└────┬────┘ └─────┬─────┘ └─────┬──────┘ └──────┬───────┘
     │            │              │               │
     │            │              │               │
     ▼            ▼              ▼               ▼
┌────────────────────────────────────────────────────┐
│           Event Store (MongoDB)                     │
│     Orders DB  │  Inventory DB  │  Events          │
└────────────────────────────────────────────────────┘
```

## ✨ Key Features

### Event Sourcing
- All state changes captured as immutable events
- Complete audit trail for compliance
- Ability to rebuild state from events
- Time-travel debugging capabilities

### CQRS Pattern
- Optimized read models for queries
- Event-driven write operations
- Scalable read/write separation
- Eventual consistency

### Microservices
- **Order Service**: Manages order lifecycle with event sourcing
- **Inventory Service**: Tracks product inventory and reservations
- **Notification Service**: Real-time notifications via WebSocket
- **API Gateway**: Single entry point with request routing

### Real-time Features
- Live notifications using WebSocket
- Auto-refreshing dashboards
- Instant event propagation
- Connected client tracking

## 🚀 Quick Start

### Prerequisites

- **Node.js** 18+ and npm
- **Docker** and Docker Compose
- **Git**

### Option 1: Docker Compose (Recommended)

1. **Clone the repository**
```bash
git clone <your-repo-url>
cd event-driven-architecture-demo
```

2. **Start all services**
```bash
docker-compose up --build
```

3. **Access the application**
- Frontend: http://localhost
- API Gateway: http://localhost:3000
- Order Service: http://localhost:3001
- Inventory Service: http://localhost:3002
- Notification Service: http://localhost:3003

### Option 2: Local Development

1. **Install dependencies**
```bash
npm run install-all
```

2. **Start Redis and MongoDB**
```bash
docker run -d -p 6379:6379 redis:7-alpine
docker run -d -p 27017:27017 -e MONGO_INITDB_ROOT_USERNAME=admin -e MONGO_INITDB_ROOT_PASSWORD=password mongo:6
```

3. **Start services in separate terminals**
```bash
# Terminal 1 - Order Service
npm run dev:order

# Terminal 2 - Inventory Service
npm run dev:inventory

# Terminal 3 - Notification Service
npm run dev:notification

# Terminal 4 - API Gateway
npm run dev:gateway

# Terminal 5 - Frontend
npm run dev:frontend
```

### Option 3: Kubernetes Deployment

1. **Build Docker images**
```bash
# Build all images
cd services/order-service && docker build -t order-service:latest .
cd ../inventory-service && docker build -t inventory-service:latest .
cd ../notification-service && docker build -t notification-service:latest .
cd ../api-gateway && docker build -t api-gateway:latest .
cd ../../frontend && docker build -t frontend:latest .
```

2. **Deploy to Kubernetes**
```bash
kubectl apply -f k8s/
```

3. **Check deployment status**
```bash
kubectl get pods -n event-driven-demo
kubectl get services -n event-driven-demo
```

4. **Access the application**
```bash
# Get the LoadBalancer IP
kubectl get service frontend -n event-driven-demo
```

## 📚 Usage Guide

### Creating an Order

1. Navigate to the **Orders** page
2. Click **Create New Order**
3. Enter customer ID and select products
4. Submit the order

**What happens behind the scenes:**
- Order service creates `ORDER_CREATED` event
- Event is published to Redis event bus
- Inventory service receives event and checks availability
- If available, inventory is reserved (`INVENTORY_RESERVED`)
- Order status changes to `CONFIRMED`
- Notification service sends real-time notification
- All events are stored in event store

### Viewing Event History

1. Click **View** on any order or inventory item
2. See the complete event history
3. Each event shows:
   - Event type
   - Version number
   - Timestamp
   - Event data

### Real-time Notifications

- Notifications appear instantly via WebSocket
- Green indicator shows live connection
- Click **Mark Read** on individual notifications
- Use **Mark All Read** or **Clear All** for bulk actions

## 🔧 Configuration

### Environment Variables

Each service can be configured via environment variables:

**Order Service** (`.env`)
```env
NODE_ENV=development
PORT=3001
REDIS_URL=redis://localhost:6379
MONGODB_URI=mongodb://localhost:27017/orders
```

**Inventory Service** (`.env`)
```env
NODE_ENV=development
PORT=3002
REDIS_URL=redis://localhost:6379
MONGODB_URI=mongodb://localhost:27017/inventory
```

**Notification Service** (`.env`)
```env
NODE_ENV=development
PORT=3003
REDIS_URL=redis://localhost:6379
```

**API Gateway** (`.env`)
```env
NODE_ENV=development
PORT=3000
ORDER_SERVICE_URL=http://localhost:3001
INVENTORY_SERVICE_URL=http://localhost:3002
NOTIFICATION_SERVICE_URL=http://localhost:3003
```

**Frontend** (`.env`)
```env
REACT_APP_API_URL=http://localhost:3000/api
REACT_APP_WS_URL=ws://localhost:3003
```

## 🧪 Testing the System

### Test Scenario 1: Successful Order Flow

1. Create an order with available inventory
2. Watch inventory get reserved automatically
3. Confirm order status changes to `CONFIRMED`
4. Ship the order (adds tracking number)
5. View complete event history

### Test Scenario 2: Order Cancellation

1. Create an order
2. Wait for confirmation
3. Cancel the order
4. Watch inventory get released
5. Check event history shows cancellation

### Test Scenario 3: Low Inventory Alert

1. Update inventory to low quantity
2. Create order that brings stock below threshold
3. Receive low inventory notification
4. View alert on inventory page

### Test Scenario 4: Event Sourcing

1. Create multiple orders
2. View event history for an order
3. Note the version numbers
4. Service can rebuild state from events at any version

## 📊 API Documentation

### Order Service API

**Create Order**
```http
POST /orders
Content-Type: application/json

{
  "customerId": "customer-123",
  "items": [
    {
      "productId": "prod-1",
      "productName": "Laptop",
      "quantity": 1,
      "price": 999.99
    }
  ]
}
```

**Get All Orders**
```http
GET /orders
```

**Get Order by ID**
```http
GET /orders/:id
```

**Get Order Events**
```http
GET /orders/:id/events
```

**Cancel Order**
```http
POST /orders/:id/cancel
Content-Type: application/json

{
  "reason": "Customer request"
}
```

**Ship Order**
```http
POST /orders/:id/ship
Content-Type: application/json

{
  "trackingNumber": "TRK-123456"
}
```

### Inventory Service API

**Get All Inventory**
```http
GET /inventory
```

**Get Inventory by Product ID**
```http
GET /inventory/:productId
```

**Update Inventory**
```http
PUT /inventory/:productId
Content-Type: application/json

{
  "productName": "Laptop",
  "quantity": 100,
  "lowStockThreshold": 10
}
```

**Get Inventory Events**
```http
GET /inventory/:productId/events
```

### Notification Service API

**Get All Notifications**
```http
GET /notifications?limit=50
```

**Get Unread Notifications**
```http
GET /notifications/unread
```

**Mark as Read**
```http
PUT /notifications/:id/read
```

**Mark All as Read**
```http
PUT /notifications/read-all
```

**Clear All Notifications**
```http
DELETE /notifications
```

**WebSocket Connection**
```javascript
const ws = new WebSocket('ws://localhost:3003');

ws.onmessage = (event) => {
  const data = JSON.parse(event.data);
  // Handle notification
};
```

## 🔌 Event Types

### Order Events
- `ORDER_CREATED`: New order placed
- `ORDER_CONFIRMED`: Inventory reserved successfully
- `ORDER_CANCELLED`: Order cancelled by user
- `ORDER_SHIPPED`: Order shipped with tracking
- `ORDER_DELIVERED`: Order delivered to customer

### Inventory Events
- `INVENTORY_UPDATED`: Stock quantity updated
- `INVENTORY_RESERVED`: Stock reserved for order
- `INVENTORY_RELEASED`: Stock released (order cancelled)
- `INVENTORY_LOW`: Stock below threshold

### Notification Events
- `NOTIFICATION_SENT`: Notification delivered
- `EMAIL_SENT`: Email notification sent

## 🎨 Extending the System

### Adding a New Service

1. **Create service directory**
```bash
mkdir services/payment-service
cd services/payment-service
npm init -y
```

2. **Install dependencies**
```bash
npm install express cors dotenv
npm install ../../shared/event-bus.js
```

3. **Create server.js**
```javascript
const EventBus = require('../../shared/event-bus');
const eventBus = new EventBus(process.env.REDIS_URL);

// Subscribe to events
eventBus.subscribe('ORDER_CONFIRMED', async (event) => {
  // Process payment
});

// Publish events
await eventBus.publish('PAYMENT_COMPLETED', { orderId, amount });
```

4. **Add to docker-compose.yml**
```yaml
payment-service:
  build: ./services/payment-service
  ports:
    - "3004:3004"
  environment:
    - REDIS_URL=redis://redis:6379
```

### Adding a New Event Type

1. **Update shared/constants.js**
```javascript
const EventTypes = {
  // ... existing events
  PAYMENT_COMPLETED: 'PAYMENT_COMPLETED',
  PAYMENT_FAILED: 'PAYMENT_FAILED',
};
```

2. **Subscribe in relevant services**
```javascript
eventBus.subscribe(EventTypes.PAYMENT_COMPLETED, handlePayment);
```

3. **Update notification service** to handle new events

### Adding a New Aggregate

1. **Create aggregate class**
```javascript
class Payment {
  constructor(id) {
    this.id = id;
    this.amount = 0;
    this.status = 'PENDING';
  }

  apply(event) {
    switch (event.eventType) {
      case 'PAYMENT_COMPLETED':
        this.status = 'COMPLETED';
        break;
    }
  }
}
```

2. **Use event store**
```javascript
await eventStore.saveEvent(
  paymentId,
  'Payment',
  'PAYMENT_COMPLETED',
  { amount, orderId }
);
```

## 🔐 Production Considerations

### Security
- Add authentication (JWT, OAuth)
- Implement rate limiting
- Use HTTPS/WSS in production
- Secure MongoDB with authentication
- Use secrets management (Kubernetes Secrets, AWS Secrets Manager)

### Scalability
- Horizontal scaling of microservices
- Redis Cluster for high availability
- MongoDB replica sets
- Load balancing with Nginx/Ingress
- CDN for static assets

### Monitoring
- Add logging (Winston, Pino)
- Implement distributed tracing (Jaeger, Zipkin)
- Use monitoring tools (Prometheus, Grafana)
- Set up alerts for failures
- Track event processing metrics

### Reliability
- Implement circuit breakers
- Add retry mechanisms with exponential backoff
- Use message queues for guaranteed delivery
- Implement idempotency
- Add health checks for all services

## 🤝 Contributing

Contributions are welcome! This is a learning project designed to demonstrate event-driven architecture patterns.

## 📝 License

MIT License - feel free to use this as a foundation for your projects!

## 🎓 Learning Resources

- **Event Sourcing**: [Martin Fowler - Event Sourcing](https://martinfowler.com/eaaDev/EventSourcing.html)
- **CQRS**: [Microsoft - CQRS Pattern](https://docs.microsoft.com/en-us/azure/architecture/patterns/cqrs)
- **Microservices**: [Microservices.io](https://microservices.io/)
- **Redis Pub/Sub**: [Redis Documentation](https://redis.io/topics/pubsub)

## 📞 Support

For questions or issues:
- Open an issue on GitHub
- Check existing documentation
- Review the code comments

---

**Built with ❤️ to demonstrate modern event-driven architecture patterns**
