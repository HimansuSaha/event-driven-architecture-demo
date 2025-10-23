# ONE-SHOT STARTUP GUIDE

This guide ensures the application works perfectly on first run.

## ✅ Pre-requisites

1. **Docker Desktop** installed and running
2. **PowerShell** (comes with Windows)
3. **Internet connection** (for first-time image downloads)

## 🚀 One-Shot Start (Windows)

### Option 1: Automated Script (Recommended)

```powershell
# Navigate to project directory
cd event-driven-architecture-demo

# Run validation and start script
.\validate-and-start.ps1
```

This script will:
- ✅ Check all prerequisites
- ✅ Validate project structure  
- ✅ Check for port conflicts
- ✅ Build all Docker images
- ✅ Start all services
- ✅ Verify everything is working

### Option 2: Manual Command

```powershell
# Navigate to project directory
cd event-driven-architecture-demo

# Start everything
docker-compose up --build -d

# Wait 30 seconds for services to be ready
Start-Sleep -Seconds 30

# Check status
docker-compose ps
```

## 🎯 Access the Application

Once started, access:
- **Frontend UI**: http://localhost
- **API Health**: http://localhost:3000/health

## ✅ Verify It's Working

### 1. Check All Services Running

```powershell
docker-compose ps
```

**Expected output:** All services should show "Up" status

### 2. Test API Gateway

```powershell
# PowerShell
Invoke-WebRequest http://localhost:3000/health

# Or open in browser
start http://localhost:3000/health
```

**Expected:** Returns `{"status":"healthy"}`

### 3. Test Frontend

```powershell
# Open frontend
start http://localhost
```

**Expected:** Dashboard loads with statistics

### 4. Create Test Order

1. Open http://localhost
2. Click **"Orders"** tab
3. Click **"Create New Order"**
4. Enter:
   - Customer ID: `test-customer-1`
   - Select product: `Laptop`
   - Quantity: `1`
5. Click **"Create Order"**

**Expected:** 
- Order created successfully
- Status changes to "CONFIRMED"
- Real-time notification appears
- Inventory is reserved

## 🔍 Troubleshooting One-Shot Issues

### Issue: Port Already in Use

```powershell
# Find and kill process on port
$port = 3000  # Change to conflicting port
$process = Get-NetTCPConnection -LocalPort $port -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess
if ($process) {
    Stop-Process -Id $process -Force
}

# Or stop any existing Docker containers
docker-compose down
```

### Issue: Docker Not Running

```powershell
# Start Docker Desktop manually
# Wait for "Docker Desktop is running" notification
# Then run: docker-compose up --build -d
```

### Issue: Services Not Healthy

```powershell
# View all logs
docker-compose logs

# View specific service logs
docker-compose logs order-service
docker-compose logs inventory-service
docker-compose logs redis
docker-compose logs mongodb

# Restart unhealthy service
docker-compose restart <service-name>
```

### Issue: Frontend Shows Errors

```powershell
# Rebuild frontend
docker-compose build frontend
docker-compose up -d frontend

# Check frontend logs
docker-compose logs frontend
```

### Issue: Database Connection Failed

```powershell
# Restart databases
docker-compose restart redis mongodb

# Wait 10 seconds
Start-Sleep -Seconds 10

# Restart services
docker-compose restart order-service inventory-service
```

## 🧹 Clean Restart (Nuclear Option)

If nothing works, do a complete clean restart:

```powershell
# Stop everything
docker-compose down -v

# Remove all Docker containers and images (optional)
docker system prune -a --volumes -f

# Rebuild and start fresh
docker-compose up --build -d

# Wait for services to start
Start-Sleep -Seconds 30

# Check status
docker-compose ps
```

## ✅ Success Checklist

After starting, verify:

- [ ] `docker-compose ps` shows all services "Up"
- [ ] http://localhost loads dashboard
- [ ] http://localhost:3000/health returns healthy
- [ ] Can create an order successfully
- [ ] Notifications appear in Notifications tab
- [ ] Inventory updates when order is created
- [ ] WebSocket shows "🟢 Live" status

## 📊 Expected First Run Behavior

**First time startup:**
- **Build time**: 5-10 minutes (downloads base images)
- **Start time**: 30-60 seconds (services initialize)
- **Sample data**: 5 products automatically created

**Subsequent starts:**
- **Start time**: 10-20 seconds (images cached)

## 🎮 Quick Test Scenario

Once running, test the complete flow:

1. **View Dashboard** → See 5 products, 0 orders
2. **Go to Orders** → Click "Create New Order"
3. **Create Order** → Customer: "test-1", Product: "Laptop", Qty: 1
4. **Watch Events:**
   - ORDER_CREATED event
   - INVENTORY_RESERVED event  
   - ORDER_CONFIRMED event
5. **Check Notifications** → See 3 new notifications
6. **Check Inventory** → Laptop available count decreased
7. **View Order Details** → See complete event history

## 🛠️ Service URLs

All services are accessible:

| Service | URL | Purpose |
|---------|-----|---------|
| Frontend | http://localhost | Web UI |
| API Gateway | http://localhost:3000 | API Entry Point |
| Order Service | http://localhost:3001 | Order Management |
| Inventory Service | http://localhost:3002 | Inventory Management |
| Notification Service | http://localhost:3003 | Notifications |
| Redis | localhost:6379 | Event Bus |
| MongoDB | localhost:27017 | Event Store |

## 📝 Environment Variables

All services use defaults from docker-compose.yml:

- `NODE_ENV=production`
- `REDIS_URL=redis://redis:6379`
- `MONGODB_URI=mongodb://admin:password@mongodb:27017/...`

No `.env` files needed for Docker Compose!

## ✨ One-Shot Success!

If you can:
- ✅ Start with one command
- ✅ See dashboard load
- ✅ Create an order
- ✅ See notifications appear

**Congratulations! Everything is working perfectly!** 🎉

## 📚 Next Steps

- Read [QUICKSTART.md](QUICKSTART.md) for usage guide
- Read [ARCHITECTURE.md](ARCHITECTURE.md) to understand patterns
- Read [README.md](README.md) for full documentation
- Start building your Medium article! ✍️

## 🆘 Still Having Issues?

1. Run the validation script: `.\validate-and-start.ps1`
2. Check [TROUBLESHOOTING.md](TROUBLESHOOTING.md)
3. View logs: `docker-compose logs -f`
4. Try clean restart (see above)

---

**The system is designed to work perfectly on first run with zero configuration!** 🚀
