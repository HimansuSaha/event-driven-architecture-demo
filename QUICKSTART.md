# Quick Start Guide

Get the Event-Driven Architecture demo running in **5 minutes**!

## 🚀 Fastest Way (Docker Compose)

### Step 1: Prerequisites
- Install [Docker Desktop](https://www.docker.com/products/docker-desktop)
- Make sure Docker is running

### Step 2: Run Setup Script (Windows)
```powershell
# Run PowerShell as Administrator
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser

# Navigate to project directory
cd event-driven-architecture-demo

# Run setup script
.\setup.ps1
# Choose option 1 (Docker Compose)
```

### Step 3: Access Application
Open your browser: **http://localhost**

That's it! 🎉

---

## 📝 Manual Quick Start

### Option 1: Docker Compose

```bash
# Start everything
docker-compose up -d --build

# View logs
docker-compose logs -f

# Stop everything
docker-compose down
```

**Access:**
- Frontend: http://localhost
- API Gateway: http://localhost:3000

### Option 2: Local Development

**Terminal 1 - Infrastructure:**
```powershell
# Start Redis
docker run -d --name redis -p 6379:6379 redis:7-alpine

# Start MongoDB
docker run -d --name mongodb -p 27017:27017 -e MONGO_INITDB_ROOT_USERNAME=admin -e MONGO_INITDB_ROOT_PASSWORD=password mongo:6
```

**Terminal 2 - Order Service:**
```powershell
cd services\order-service
npm install
npm run dev
```

**Terminal 3 - Inventory Service:**
```powershell
cd services\inventory-service
npm install
npm run dev
```

**Terminal 4 - Notification Service:**
```powershell
cd services\notification-service
npm install
npm run dev
```

**Terminal 5 - API Gateway:**
```powershell
cd services\api-gateway
npm install
npm run dev
```

**Terminal 6 - Frontend:**
```powershell
cd frontend
npm install
npm start
```

**Access:** http://localhost:3000

---

## 🎮 Try It Out!

### 1. View Dashboard
- Go to http://localhost
- See overview of orders and inventory

### 2. Create Your First Order
1. Click **Orders** tab
2. Click **Create New Order**
3. Enter customer ID (e.g., "customer-1")
4. Select products and quantities
5. Click **Create Order**

### 3. Watch Events Flow
- Order is created ✅
- Inventory is automatically reserved ✅
- Order gets confirmed ✅
- Real-time notification appears 🔔

### 4. View Event History
- Click **View** on any order
- See complete event timeline
- Each event shows what changed and when

### 5. Check Inventory
- Click **Inventory** tab
- See real-time stock levels
- Watch reserved quantities update
- Get low stock alerts

### 6. Real-time Notifications
- Click **Notifications** tab
- See live updates as events happen
- Green indicator shows WebSocket connection
- All actions generate notifications

---

## 🔍 What's Happening?

```
You Create Order
    ↓
[ORDER_CREATED event published]
    ↓
Inventory Service receives event
    ↓
Checks stock availability
    ↓
[INVENTORY_RESERVED event published]
    ↓
Order Service receives event
    ↓
[ORDER_CONFIRMED event published]
    ↓
Notification Service receives all events
    ↓
Real-time notifications appear in UI
```

All events are:
- ✅ Stored in Event Store (MongoDB)
- ✅ Published to Event Bus (Redis)
- ✅ Processed by interested services
- ✅ Displayed in real-time

---

## 🛠️ Common Issues

### Port Already in Use
**Problem:** Port 3000, 3001, etc. already in use

**Solution (PowerShell):**
```powershell
# Find process using port
netstat -ano | findstr :3000

# Stop process (replace PID with actual number)
Stop-Process -Id <PID> -Force
```

### Docker Not Running
**Problem:** "Cannot connect to Docker daemon"

**Solution:**
1. Open Docker Desktop
2. Wait for it to fully start
3. Try again

### Services Won't Start
**Problem:** Services fail to connect

**Solution:**
```powershell
# Clean Docker
docker-compose down -v
docker system prune -f

# Restart
docker-compose up --build
```

---

## 📚 Next Steps

### Learn the Architecture
Read [ARCHITECTURE.md](ARCHITECTURE.md) to understand:
- Event Sourcing pattern
- CQRS implementation
- Pub/Sub messaging
- Aggregate design

### Explore the Code
- `shared/` - Event Bus and Event Store
- `services/` - Microservices
- `frontend/` - React application
- `k8s/` - Kubernetes deployments

### Extend the System
Try adding:
- New event types
- New microservices
- New UI features
- Authentication
- More complex business logic

### Deploy to Production
See [DEPLOYMENT.md](DEPLOYMENT.md) for:
- Kubernetes deployment
- Cloud provider setup
- Production checklist
- Monitoring setup

---

## 🎯 Test Scenarios

### Scenario 1: Happy Path
1. Create order → Order confirmed → Ship order
2. Check inventory was reserved and released

### Scenario 2: Cancellation
1. Create order → Order confirmed
2. Cancel order
3. Verify inventory released

### Scenario 3: Low Stock
1. Create large order
2. Watch inventory drop
3. See low stock alert

### Scenario 4: Event Replay
1. Create multiple orders
2. View event history
3. See how state was built from events

---

## 💡 Tips

- **Refresh is automatic** - UI updates every 5 seconds
- **WebSocket for instant updates** - Notifications appear immediately
- **Events are immutable** - Full audit trail preserved
- **Can rebuild from events** - Time-travel debugging enabled
- **Services are independent** - Can scale or update separately

---

## 🆘 Need Help?

1. Check [README.md](README.md) for detailed docs
2. See [DEPLOYMENT.md](DEPLOYMENT.md) for setup help
3. Review logs: `docker-compose logs -f`
4. Open an issue on GitHub

---

## 🎉 Success!

You now have a working event-driven architecture with:
- ✅ Event Sourcing
- ✅ CQRS Pattern
- ✅ Pub/Sub Messaging
- ✅ Real-time Updates
- ✅ Complete Audit Trail

**Enjoy exploring!** 🚀
