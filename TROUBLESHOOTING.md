# Troubleshooting Guide

Common issues and their solutions when running the Event-Driven Architecture demo.

## Table of Contents
- [Installation Issues](#installation-issues)
- [Docker Issues](#docker-issues)
- [Service Connection Issues](#service-connection-issues)
- [Port Conflicts](#port-conflicts)
- [Database Issues](#database-issues)
- [WebSocket Issues](#websocket-issues)
- [Frontend Issues](#frontend-issues)
- [Kubernetes Issues](#kubernetes-issues)

---

## Installation Issues

### Node.js Version Mismatch

**Problem:** Error about Node.js version

**Solution:**
```powershell
# Check your Node.js version
node --version

# Should be 18 or higher
# If not, download from https://nodejs.org/
```

### npm Install Fails

**Problem:** `npm install` fails with EACCES or permission errors

**Solution (Windows PowerShell as Admin):**
```powershell
# Clear npm cache
npm cache clean --force

# Try install again
npm install
```

### Module Not Found

**Problem:** `Error: Cannot find module 'express'` or similar

**Solution:**
```powershell
# Navigate to the service directory
cd services/order-service

# Reinstall dependencies
Remove-Item node_modules -Recurse -Force
Remove-Item package-lock.json -Force
npm install
```

---

## Docker Issues

### Docker Daemon Not Running

**Problem:** `Cannot connect to the Docker daemon`

**Solution:**
1. Open Docker Desktop
2. Wait for "Docker Desktop is running" message
3. Try command again

### Port Already Allocated

**Problem:** `Bind for 0.0.0.0:3000 failed: port is already allocated`

**Solution:**
```powershell
# Find what's using the port
netstat -ano | findstr :3000

# Kill the process (replace <PID> with actual number)
Stop-Process -Id <PID> -Force

# Or change the port in docker-compose.yml
```

### Out of Disk Space

**Problem:** `no space left on device`

**Solution:**
```powershell
# Clean up Docker
docker system prune -a --volumes

# This removes:
# - Stopped containers
# - Unused networks
# - Dangling images
# - Build cache
# - Volumes
```

### Container Won't Start

**Problem:** Container exits immediately

**Solution:**
```powershell
# Check logs
docker-compose logs <service-name>

# Common issues:
# 1. Environment variables missing
# 2. Port conflict
# 3. Database not ready
```

### Build Fails

**Problem:** `docker-compose build` fails

**Solution:**
```powershell
# Build without cache
docker-compose build --no-cache

# If still fails, check Dockerfile syntax
# Verify all COPY paths are correct
```

---

## Service Connection Issues

### Service Can't Connect to Redis

**Problem:** `Error: Redis connection refused`

**Solution:**

**For Docker Compose:**
```powershell
# Check if Redis is running
docker-compose ps redis

# View Redis logs
docker-compose logs redis

# Restart Redis
docker-compose restart redis
```

**For Local Development:**
```powershell
# Check if Redis container is running
docker ps | findstr redis

# Start Redis if not running
docker run -d --name redis -p 6379:6379 redis:7-alpine

# Test connection
docker exec -it redis redis-cli ping
# Should return "PONG"
```

### Service Can't Connect to MongoDB

**Problem:** `MongoServerError: Authentication failed`

**Solution:**

**Check credentials:**
```javascript
// MongoDB URI should be:
mongodb://admin:password@mongodb:27017/orders?authSource=admin

// For local:
mongodb://admin:password@localhost:27017/orders?authSource=admin
```

**Test connection:**
```powershell
# Connect to MongoDB
docker exec -it mongodb mongosh -u admin -p password

# Should connect successfully
```

**If authentication fails:**
```powershell
# Remove MongoDB container and volume
docker-compose down -v
docker volume rm event-driven-architecture-demo_mongo-data

# Recreate
docker-compose up -d mongodb
```

### Services Can't Communicate

**Problem:** Services can't reach each other

**For Docker Compose:**
- Use service names (e.g., `redis`, `mongodb`, not `localhost`)
- Check `docker-compose.yml` network configuration

**For Local Development:**
- Use `localhost` for all connections
- Ensure all services are running

---

## Port Conflicts

### Find What's Using a Port

**PowerShell:**
```powershell
# Find process using port 3000
netstat -ano | findstr :3000

# Output shows PID in last column
# Example: TCP 0.0.0.0:3000 0.0.0.0:0 LISTENING 12345
```

### Kill Process on Port

**PowerShell (as Admin):**
```powershell
# Kill by PID
Stop-Process -Id <PID> -Force

# Or kill all Node processes
Stop-Process -Name node -Force
```

### Change Ports

**Edit `.env` files:**
```env
# Change PORT variable
PORT=3005  # Instead of 3001
```

**Edit `docker-compose.yml`:**
```yaml
ports:
  - "3005:3001"  # external:internal
```

---

## Database Issues

### MongoDB Connection Timeout

**Problem:** `MongoServerSelectionError: connect ETIMEDOUT`

**Solution:**
```powershell
# Check if MongoDB is running
docker ps | findstr mongodb

# Check MongoDB logs
docker logs mongodb

# Restart MongoDB
docker restart mongodb

# Wait 10 seconds and try again
```

### Redis Connection Refused

**Problem:** `Error: Redis connection to localhost:6379 failed`

**Solution:**
```powershell
# Check if Redis is accessible
docker exec -it redis redis-cli ping

# If not running, start it
docker start redis

# Or create new container
docker run -d --name redis -p 6379:6379 redis:7-alpine
```

### Data Not Persisting

**Problem:** Data disappears when containers restart

**For Docker Compose:**
```yaml
# Ensure volumes are defined in docker-compose.yml
volumes:
  redis-data:
  mongo-data:

# And used in services
volumes:
  - redis-data:/data
```

**Check volumes:**
```powershell
# List volumes
docker volume ls

# Inspect volume
docker volume inspect event-driven-architecture-demo_mongo-data
```

---

## WebSocket Issues

### WebSocket Connection Failed

**Problem:** Frontend shows "Disconnected" status

**Check notification service:**
```powershell
# Is it running?
docker-compose ps notification-service

# Check logs
docker-compose logs notification-service

# Test WebSocket endpoint
# Open browser console and run:
# ws = new WebSocket('ws://localhost:3003')
```

**CORS issues:**
```javascript
// In notification service, ensure CORS is configured
app.use(cors({
  origin: '*',  // For development
  credentials: true
}));
```

### WebSocket Connects But No Messages

**Problem:** Connection works but no notifications appear

**Check:**
1. Are events being published?
   ```powershell
   docker-compose logs order-service | findstr "Published"
   ```

2. Is notification service subscribed?
   ```powershell
   docker-compose logs notification-service | findstr "Subscribed"
   ```

3. Check browser console for errors

---

## Frontend Issues

### Frontend Won't Start

**Problem:** `npm start` fails in frontend directory

**Solution:**
```powershell
cd frontend

# Clear and reinstall
Remove-Item node_modules -Recurse -Force
Remove-Item package-lock.json -Force
npm install

# Clear React cache
Remove-Item .cache -Recurse -Force -ErrorAction SilentlyContinue

# Try again
npm start
```

### API Calls Failing

**Problem:** Frontend shows "Failed to load data"

**Check API Gateway:**
```powershell
# Is it running?
curl http://localhost:3000/health

# Check if it can reach services
curl http://localhost:3000/api/orders
```

**Check browser console:**
- F12 → Console tab
- Look for CORS or network errors

**CORS issues:**
```javascript
// API Gateway should have:
app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost'],
  credentials: true
}));
```

### Frontend Shows Old Data

**Problem:** UI doesn't update with new data

**Solution:**
1. Hard refresh: `Ctrl + Shift + R`
2. Clear browser cache
3. Check if WebSocket is connected (green indicator)
4. Verify auto-refresh is working (check console)

---

## Kubernetes Issues

### Pods Not Starting

**Problem:** `kubectl get pods` shows pods in `Pending` or `CrashLoopBackOff`

**Check pod status:**
```bash
# Describe pod to see events
kubectl describe pod <pod-name> -n event-driven-demo

# Check logs
kubectl logs <pod-name> -n event-driven-demo

# Check previous logs if crashed
kubectl logs <pod-name> -n event-driven-demo --previous
```

**Common issues:**
1. **Image not found** - Build and tag images correctly
2. **Resource limits** - Adjust resource requests/limits
3. **Configuration errors** - Check environment variables
4. **Volume issues** - Verify PVCs are bound

### Service Not Accessible

**Problem:** Can't access service from outside cluster

**Check service:**
```bash
# Get services
kubectl get svc -n event-driven-demo

# Check if LoadBalancer has external IP
kubectl get svc frontend -n event-driven-demo

# If <pending>, may need to:
# 1. Use port-forward for local testing
kubectl port-forward svc/frontend 8080:80 -n event-driven-demo

# 2. Or use NodePort instead of LoadBalancer
```

### Database Connection Issues

**Problem:** Services can't connect to MongoDB/Redis

**Check:**
```bash
# Are database pods running?
kubectl get pods -n event-driven-demo | findstr mongo
kubectl get pods -n event-driven-demo | findstr redis

# Can services resolve DNS?
kubectl exec <pod-name> -n event-driven-demo -- nslookup mongodb
kubectl exec <pod-name> -n event-driven-demo -- nslookup redis

# Test connection
kubectl exec <pod-name> -n event-driven-demo -- curl mongodb:27017
```

---

## General Debugging Tips

### Enable Debug Logging

**Add to service `.env`:**
```env
DEBUG=*
LOG_LEVEL=debug
```

**Or in code:**
```javascript
console.log('Debug info:', { variable, state });
```

### Check All Services Status

**Docker Compose:**
```powershell
# List all containers
docker-compose ps

# Follow all logs
docker-compose logs -f

# Specific service logs
docker-compose logs -f order-service
```

**Kubernetes:**
```bash
# All resources
kubectl get all -n event-driven-demo

# Pods status
kubectl get pods -n event-driven-demo -o wide

# Events
kubectl get events -n event-driven-demo --sort-by='.lastTimestamp'
```

### Restart Everything

**Docker Compose:**
```powershell
# Stop and remove everything
docker-compose down -v

# Rebuild and start
docker-compose up --build -d
```

**Kubernetes:**
```bash
# Delete deployment (will recreate)
kubectl rollout restart deployment/<name> -n event-driven-demo

# Or delete and reapply
kubectl delete -f k8s/
kubectl apply -f k8s/
```

### Clean Slate

**Complete reset:**
```powershell
# Stop everything
docker-compose down -v

# Remove all containers
docker rm -f $(docker ps -aq)

# Remove all volumes
docker volume prune -f

# Remove all images
docker image prune -a -f

# Rebuild
docker-compose up --build
```

---

## Getting Help

If you're still stuck:

1. **Check logs thoroughly**
   - Look for error messages
   - Note the exact error text

2. **Verify configuration**
   - Environment variables correct?
   - Ports not conflicting?
   - Services can reach each other?

3. **Test components individually**
   - Can you connect to Redis directly?
   - Can you connect to MongoDB directly?
   - Does each service start alone?

4. **Check documentation**
   - README.md
   - ARCHITECTURE.md
   - DEPLOYMENT.md

5. **Create an issue**
   - Include error messages
   - Include logs
   - Include steps to reproduce

---

## Quick Fixes Cheatsheet

| Problem | Quick Fix |
|---------|-----------|
| Port in use | `Stop-Process -Id <PID> -Force` |
| Redis won't connect | `docker restart redis` |
| MongoDB auth fails | `docker-compose down -v; docker-compose up -d` |
| Service crashes | Check logs: `docker-compose logs <service>` |
| Frontend won't load | Hard refresh: `Ctrl + Shift + R` |
| WebSocket disconnected | Restart notification-service |
| Kubernetes pod pending | `kubectl describe pod <name>` |
| Out of disk space | `docker system prune -a --volumes` |
| Everything broken | `docker-compose down -v; docker-compose up --build` |

---

**Remember:** Most issues are related to:
1. Services not running
2. Port conflicts
3. Configuration errors
4. Network connectivity

Check these first! 🔍
