# Project Structure

```
event-driven-architecture-demo/
│
├── shared/                          # Shared libraries
│   ├── event-bus.js                 # Redis Pub/Sub event bus
│   ├── event-store.js               # MongoDB event store
│   └── constants.js                 # Event types and constants
│
├── services/                        # Microservices
│   │
│   ├── order-service/               # Order management service
│   │   ├── server.js                # Express server with event sourcing
│   │   ├── package.json             # Dependencies
│   │   ├── Dockerfile               # Container image
│   │   └── .env.example             # Environment template
│   │
│   ├── inventory-service/           # Inventory management service
│   │   ├── server.js                # Express server with CQRS
│   │   ├── package.json             # Dependencies
│   │   ├── Dockerfile               # Container image
│   │   └── .env.example             # Environment template
│   │
│   ├── notification-service/        # Real-time notification service
│   │   ├── server.js                # Express + WebSocket server
│   │   ├── package.json             # Dependencies
│   │   └── Dockerfile               # Container image
│   │
│   └── api-gateway/                 # API Gateway
│       ├── server.js                # Request routing
│       ├── package.json             # Dependencies
│       └── Dockerfile               # Container image
│
├── frontend/                        # React frontend
│   ├── public/                      # Static assets
│   │   └── index.html               # HTML template
│   │
│   ├── src/                         # React source code
│   │   ├── components/              # Reusable components
│   │   │   ├── Header.js            # App header
│   │   │   └── Navigation.js        # Navigation bar
│   │   │
│   │   ├── pages/                   # Page components
│   │   │   ├── DashboardPage.js     # Dashboard overview
│   │   │   ├── OrdersPage.js        # Order management
│   │   │   ├── InventoryPage.js     # Inventory management
│   │   │   └── NotificationsPage.js # Real-time notifications
│   │   │
│   │   ├── App.js                   # Main app component
│   │   ├── index.js                 # Entry point
│   │   ├── index.css                # Global styles
│   │   └── api.js                   # API client
│   │
│   ├── package.json                 # Dependencies
│   ├── Dockerfile                   # Multi-stage build
│   └── nginx.conf                   # Nginx configuration
│
├── k8s/                             # Kubernetes manifests
│   ├── namespace.yaml               # Namespace definition
│   ├── redis.yaml                   # Redis deployment
│   ├── mongodb.yaml                 # MongoDB deployment
│   ├── order-service.yaml           # Order service deployment
│   ├── inventory-service.yaml       # Inventory service deployment
│   ├── notification-service.yaml    # Notification service deployment
│   ├── api-gateway.yaml             # API Gateway deployment
│   └── frontend.yaml                # Frontend deployment
│
├── docker-compose.yml               # Docker Compose configuration
├── package.json                     # Root package.json with scripts
├── .gitignore                       # Git ignore rules
│
├── README.md                        # Main documentation
├── QUICKSTART.md                    # Quick start guide
├── ARCHITECTURE.md                  # Architecture deep dive
├── DEPLOYMENT.md                    # Deployment guide
│
└── setup.ps1                        # Windows setup script
```

## File Descriptions

### Shared Libraries

**event-bus.js**
- Redis-based Pub/Sub implementation
- Event publishing and subscription
- Connection management
- Error handling

**event-store.js**
- MongoDB-based event store
- Event persistence
- Event retrieval and replay
- Aggregate rebuild functionality

**constants.js**
- Event type definitions
- Aggregate type definitions
- Order status constants

### Services

#### Order Service (Port 3001)
- Manages order lifecycle
- Implements event sourcing
- CQRS read/write separation
- Subscribes to inventory events
- Publishes order events

**Key Features:**
- Create orders
- Cancel orders
- Ship orders
- View order history
- Event sourcing for full audit trail

#### Inventory Service (Port 3002)
- Manages product inventory
- Tracks reservations
- Implements event sourcing
- Subscribes to order events
- Publishes inventory events

**Key Features:**
- Update inventory
- Reserve stock
- Release stock
- Low stock alerts
- Event-driven updates

#### Notification Service (Port 3003)
- Real-time notifications
- WebSocket connections
- Event subscriptions
- In-memory notification store

**Key Features:**
- Live notifications
- WebSocket broadcast
- Notification history
- Mark as read/unread
- Clear notifications

#### API Gateway (Port 3000)
- Single entry point
- Request routing
- Service discovery
- WebSocket proxy

**Key Features:**
- Proxy to microservices
- Centralized error handling
- CORS configuration
- Health checks

### Frontend

**React Application**
- Modern, responsive UI
- Real-time updates
- WebSocket integration
- RESTful API consumption

**Pages:**
1. **Dashboard** - Overview and statistics
2. **Orders** - Order management and creation
3. **Inventory** - Stock management
4. **Notifications** - Real-time event notifications

### Docker Configuration

**docker-compose.yml**
- Multi-service orchestration
- Redis and MongoDB
- All microservices
- Frontend with Nginx
- Networking and volumes

### Kubernetes Configuration

**Deployments:**
- Multi-replica services
- Resource limits
- Health checks (liveness/readiness)
- Environment configuration

**Services:**
- ClusterIP for internal services
- LoadBalancer for frontend

**Storage:**
- PersistentVolumeClaims for Redis and MongoDB
- Data persistence

## Technology Stack

### Backend
- **Node.js 18+** - Runtime
- **Express.js** - Web framework
- **MongoDB** - Event store database
- **Mongoose** - MongoDB ODM
- **Redis** - Event bus (Pub/Sub)
- **ioredis** - Redis client
- **WebSocket (ws)** - Real-time communication

### Frontend
- **React 18** - UI framework
- **React Router** - Routing
- **Axios** - HTTP client
- **WebSocket API** - Real-time updates

### Infrastructure
- **Docker** - Containerization
- **Docker Compose** - Local orchestration
- **Kubernetes** - Production orchestration
- **Nginx** - Frontend web server

## Architecture Patterns

### Event Sourcing
- All state changes stored as events
- Immutable event log
- Event replay for state rebuild
- Complete audit trail

### CQRS (Command Query Responsibility Segregation)
- Separate read and write models
- Optimized read models
- Event-driven projections
- Eventual consistency

### Pub/Sub Messaging
- Redis-based event bus
- Loosely coupled services
- Asynchronous communication
- Event-driven architecture

### Microservices
- Independent services
- Single responsibility
- Separate deployment
- Technology flexibility

## Data Flow

### Order Creation Flow
```
1. User creates order (Frontend)
   ↓
2. POST /api/orders (API Gateway)
   ↓
3. Order Service creates ORDER_CREATED event
   ↓
4. Event saved to Event Store (MongoDB)
   ↓
5. Event published to Event Bus (Redis)
   ↓
6. Inventory Service receives event
   ↓
7. Checks availability, reserves stock
   ↓
8. Publishes INVENTORY_RESERVED event
   ↓
9. Order Service receives event
   ↓
10. Updates order status to CONFIRMED
    ↓
11. Notification Service receives all events
    ↓
12. Sends real-time WebSocket notification
    ↓
13. Frontend displays updates
```

### Event Store Structure
```javascript
{
  aggregateId: "order-123",       // Entity ID
  aggregateType: "Order",         // Entity type
  eventType: "ORDER_CREATED",     // Event name
  eventData: { ... },             // Event payload
  metadata: {
    userId: "user-456",
    correlationId: "req-789"
  },
  version: 1,                     // Event version
  timestamp: "2024-01-01T00:00:00Z"
}
```

## API Endpoints

### Order Service
- `POST /orders` - Create order
- `GET /orders` - List orders
- `GET /orders/:id` - Get order
- `GET /orders/:id/events` - Get order events
- `POST /orders/:id/cancel` - Cancel order
- `POST /orders/:id/ship` - Ship order

### Inventory Service
- `GET /inventory` - List inventory
- `GET /inventory/:id` - Get product
- `PUT /inventory/:id` - Update inventory
- `GET /inventory/:id/events` - Get events

### Notification Service
- `GET /notifications` - List notifications
- `GET /notifications/unread` - Unread count
- `PUT /notifications/:id/read` - Mark read
- `PUT /notifications/read-all` - Mark all read
- `DELETE /notifications` - Clear all
- `WS /` - WebSocket connection

### API Gateway
- `/api/orders/*` - Proxy to Order Service
- `/api/inventory/*` - Proxy to Inventory Service
- `/api/notifications/*` - Proxy to Notification Service
- `/ws` - WebSocket proxy

## Environment Variables

### All Services
- `NODE_ENV` - Environment (development/production)
- `PORT` - Service port
- `REDIS_URL` - Redis connection URL

### Services with MongoDB
- `MONGODB_URI` - MongoDB connection string

### API Gateway
- `ORDER_SERVICE_URL` - Order service URL
- `INVENTORY_SERVICE_URL` - Inventory service URL
- `NOTIFICATION_SERVICE_URL` - Notification service URL

### Frontend
- `REACT_APP_API_URL` - API Gateway URL
- `REACT_APP_WS_URL` - WebSocket URL

## Development Scripts

### Root
- `npm run install-all` - Install all dependencies
- `npm run dev:order` - Start Order Service
- `npm run dev:inventory` - Start Inventory Service
- `npm run dev:notification` - Start Notification Service
- `npm run dev:gateway` - Start API Gateway
- `npm run dev:frontend` - Start Frontend
- `npm run docker:build` - Build Docker images
- `npm run docker:up` - Start with Docker Compose
- `npm run docker:down` - Stop Docker Compose
- `npm run k8s:deploy` - Deploy to Kubernetes
- `npm run k8s:delete` - Delete from Kubernetes

### Individual Services
- `npm start` - Production mode
- `npm run dev` - Development mode with nodemon

### Frontend
- `npm start` - Development server
- `npm run build` - Production build
- `npm test` - Run tests

## Ports

- **80** - Frontend (production)
- **3000** - API Gateway / Frontend (dev)
- **3001** - Order Service
- **3002** - Inventory Service
- **3003** - Notification Service
- **6379** - Redis
- **27017** - MongoDB

## Key Features

1. **Event Sourcing** - Complete audit trail
2. **CQRS** - Optimized reads and writes
3. **Pub/Sub** - Loosely coupled services
4. **Real-time** - WebSocket notifications
5. **Scalable** - Horizontal scaling ready
6. **Observable** - Full event history
7. **Resilient** - Service independence
8. **Extensible** - Easy to add services
9. **Dockerized** - Container-ready
10. **Kubernetes-ready** - Production deployment

## Security Considerations

⚠️ **This is a demo project. For production:**
- Add authentication (JWT, OAuth)
- Implement authorization
- Use HTTPS/WSS
- Secure MongoDB with auth
- Use Redis password
- Implement rate limiting
- Add input validation
- Use environment secrets
- Enable CORS selectively
- Add API keys

## Performance Optimizations

- In-memory read models (CQRS)
- Connection pooling
- Event batching
- Horizontal scaling
- Caching strategies
- Indexed queries
- Async event processing

## Monitoring & Observability

**Recommended additions:**
- Structured logging (Winston, Pino)
- Distributed tracing (Jaeger)
- Metrics (Prometheus)
- Dashboards (Grafana)
- Alerts (PagerDuty)
- Health checks
- Error tracking (Sentry)

## Testing Strategy

**Recommended tests:**
- Unit tests (aggregate logic)
- Integration tests (event flow)
- E2E tests (full workflows)
- Load tests (performance)
- Event replay tests (sourcing)

## Future Enhancements

**Potential additions:**
- Payment service
- Shipping service
- User authentication
- Email notifications
- SMS notifications
- Advanced reporting
- Analytics dashboard
- Machine learning insights
- A/B testing framework
- Feature flags

## License

MIT License - Free to use and modify

## Support

- Read documentation files
- Check issue tracker
- Review code comments
- Test with examples

---

**Built as a learning project to demonstrate modern event-driven architecture patterns** 🚀
