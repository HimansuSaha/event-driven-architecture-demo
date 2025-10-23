# Deployment Guide

## Local Development Setup

### 1. Prerequisites

Ensure you have the following installed:
- Node.js 18 or higher
- Docker Desktop
- Git
- A code editor (VS Code recommended)

### 2. Clone and Setup

```bash
# Clone the repository
git clone <your-repo-url>
cd event-driven-architecture-demo

# Install all dependencies
npm run install-all
```

### 3. Start Infrastructure

```bash
# Start Redis and MongoDB using Docker
docker run -d --name redis -p 6379:6379 redis:7-alpine
docker run -d --name mongodb -p 27017:27017 \
  -e MONGO_INITDB_ROOT_USERNAME=admin \
  -e MONGO_INITDB_ROOT_PASSWORD=password \
  mongo:6
```

### 4. Configure Environment Variables

Create `.env` files in each service directory:

**services/order-service/.env**
```env
NODE_ENV=development
PORT=3001
REDIS_URL=redis://localhost:6379
MONGODB_URI=mongodb://admin:password@localhost:27017/orders?authSource=admin
```

**services/inventory-service/.env**
```env
NODE_ENV=development
PORT=3002
REDIS_URL=redis://localhost:6379
MONGODB_URI=mongodb://admin:password@localhost:27017/inventory?authSource=admin
```

**services/notification-service/.env**
```env
NODE_ENV=development
PORT=3003
REDIS_URL=redis://localhost:6379
```

**services/api-gateway/.env**
```env
NODE_ENV=development
PORT=3000
REDIS_URL=redis://localhost:6379
ORDER_SERVICE_URL=http://localhost:3001
INVENTORY_SERVICE_URL=http://localhost:3002
NOTIFICATION_SERVICE_URL=http://localhost:3003
```

**frontend/.env**
```env
REACT_APP_API_URL=http://localhost:3000/api
REACT_APP_WS_URL=ws://localhost:3003
```

### 5. Start Services

Open 5 terminal windows and run:

```bash
# Terminal 1 - Order Service
cd services/order-service
npm run dev

# Terminal 2 - Inventory Service
cd services/inventory-service
npm run dev

# Terminal 3 - Notification Service
cd services/notification-service
npm run dev

# Terminal 4 - API Gateway
cd services/api-gateway
npm run dev

# Terminal 5 - Frontend
cd frontend
npm start
```

### 6. Verify

- Frontend: http://localhost:3000
- API Gateway: http://localhost:3000/health
- Services: Check each service's /health endpoint

---

## Docker Compose Deployment

### 1. Build and Start

```bash
# Build all images and start containers
docker-compose up --build

# Or run in detached mode
docker-compose up -d --build
```

### 2. View Logs

```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f order-service
```

### 3. Stop Services

```bash
# Stop and remove containers
docker-compose down

# Stop and remove volumes (delete data)
docker-compose down -v
```

### 4. Rebuild Single Service

```bash
# Rebuild and restart specific service
docker-compose up -d --build order-service
```

### 5. Access Services

- Frontend: http://localhost
- API Gateway: http://localhost:3000
- Redis: localhost:6379
- MongoDB: localhost:27017

---

## Kubernetes Deployment

### Prerequisites

- Kubernetes cluster (Docker Desktop, Minikube, or cloud provider)
- kubectl configured
- Docker images built

### 1. Build Docker Images

```bash
# Build all images
docker build -t order-service:latest ./services/order-service
docker build -t inventory-service:latest ./services/inventory-service
docker build -t notification-service:latest ./services/notification-service
docker build -t api-gateway:latest ./services/api-gateway
docker build -t frontend:latest ./frontend
```

### 2. Push to Registry (if using remote cluster)

```bash
# Tag images
docker tag order-service:latest <registry>/order-service:latest
docker tag inventory-service:latest <registry>/inventory-service:latest
docker tag notification-service:latest <registry>/notification-service:latest
docker tag api-gateway:latest <registry>/api-gateway:latest
docker tag frontend:latest <registry>/frontend:latest

# Push to registry
docker push <registry>/order-service:latest
docker push <registry>/inventory-service:latest
docker push <registry>/notification-service:latest
docker push <registry>/api-gateway:latest
docker push <registry>/frontend:latest
```

### 3. Deploy to Kubernetes

```bash
# Apply all manifests
kubectl apply -f k8s/

# Or apply individually
kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/redis.yaml
kubectl apply -f k8s/mongodb.yaml
kubectl apply -f k8s/order-service.yaml
kubectl apply -f k8s/inventory-service.yaml
kubectl apply -f k8s/notification-service.yaml
kubectl apply -f k8s/api-gateway.yaml
kubectl apply -f k8s/frontend.yaml
```

### 4. Check Status

```bash
# Check all resources
kubectl get all -n event-driven-demo

# Check pods
kubectl get pods -n event-driven-demo

# Check services
kubectl get services -n event-driven-demo

# Check deployments
kubectl get deployments -n event-driven-demo
```

### 5. View Logs

```bash
# Get pod name
kubectl get pods -n event-driven-demo

# View logs
kubectl logs <pod-name> -n event-driven-demo

# Follow logs
kubectl logs -f <pod-name> -n event-driven-demo

# Logs from all pods of a deployment
kubectl logs -f deployment/order-service -n event-driven-demo
```

### 6. Access Application

**Using LoadBalancer (cloud providers):**
```bash
# Get external IP
kubectl get service frontend -n event-driven-demo
# Access at: http://<EXTERNAL-IP>
```

**Using Port Forward (local):**
```bash
# Forward frontend port
kubectl port-forward service/frontend 8080:80 -n event-driven-demo
# Access at: http://localhost:8080
```

### 7. Scale Services

```bash
# Scale order service to 3 replicas
kubectl scale deployment order-service --replicas=3 -n event-driven-demo

# Check scaling
kubectl get pods -n event-driven-demo -l app=order-service
```

### 8. Update Services

```bash
# Update image
kubectl set image deployment/order-service \
  order-service=order-service:v2 \
  -n event-driven-demo

# Check rollout status
kubectl rollout status deployment/order-service -n event-driven-demo

# Rollback if needed
kubectl rollout undo deployment/order-service -n event-driven-demo
```

### 9. Clean Up

```bash
# Delete all resources
kubectl delete -f k8s/

# Or delete namespace (removes everything)
kubectl delete namespace event-driven-demo
```

---

## Production Deployment Checklist

### Security

- [ ] Enable HTTPS/TLS for all services
- [ ] Configure CORS properly
- [ ] Add authentication (JWT, OAuth2)
- [ ] Use secrets management (Kubernetes Secrets, AWS Secrets Manager)
- [ ] Enable MongoDB authentication
- [ ] Use Redis password
- [ ] Implement rate limiting
- [ ] Add API keys for service-to-service communication
- [ ] Enable Pod Security Policies
- [ ] Use Network Policies to restrict traffic

### Reliability

- [ ] Set up health checks
- [ ] Configure readiness probes
- [ ] Configure liveness probes
- [ ] Set resource limits and requests
- [ ] Enable horizontal pod autoscaling
- [ ] Configure pod disruption budgets
- [ ] Use multiple replicas (3+ for production)
- [ ] Set up Redis Sentinel or Cluster
- [ ] Configure MongoDB replica set
- [ ] Implement circuit breakers
- [ ] Add retry logic with exponential backoff

### Monitoring

- [ ] Set up logging (ELK, Fluentd, CloudWatch)
- [ ] Configure metrics collection (Prometheus)
- [ ] Add dashboards (Grafana)
- [ ] Set up alerts (PagerDuty, Slack)
- [ ] Implement distributed tracing (Jaeger, Zipkin)
- [ ] Monitor event processing lag
- [ ] Track error rates
- [ ] Monitor resource usage

### Performance

- [ ] Configure caching appropriately
- [ ] Optimize database indexes
- [ ] Use CDN for frontend assets
- [ ] Enable gzip compression
- [ ] Optimize Docker images (multi-stage builds)
- [ ] Configure connection pooling
- [ ] Set up load balancing
- [ ] Configure proper timeout values

### Data Management

- [ ] Set up automated backups
- [ ] Test backup restoration
- [ ] Configure data retention policies
- [ ] Plan for data migration
- [ ] Document event schemas
- [ ] Version control event schemas
- [ ] Set up data archiving

### CI/CD

- [ ] Set up automated testing
- [ ] Configure CI pipeline (GitHub Actions, Jenkins)
- [ ] Implement automated deployments
- [ ] Use GitOps (ArgoCD, Flux)
- [ ] Configure staging environment
- [ ] Set up canary deployments
- [ ] Implement blue-green deployments
- [ ] Add smoke tests

---

## Cloud Provider Specific

### AWS EKS

```bash
# Create EKS cluster
eksctl create cluster \
  --name event-driven-demo \
  --region us-east-1 \
  --nodegroup-name standard-workers \
  --node-type t3.medium \
  --nodes 3

# Deploy application
kubectl apply -f k8s/

# Use Application Load Balancer
kubectl apply -f https://raw.githubusercontent.com/kubernetes-sigs/aws-load-balancer-controller/v2.4.0/docs/install/v2_4_0_full.yaml
```

### Google GKE

```bash
# Create GKE cluster
gcloud container clusters create event-driven-demo \
  --num-nodes=3 \
  --machine-type=n1-standard-2 \
  --region=us-central1

# Get credentials
gcloud container clusters get-credentials event-driven-demo \
  --region=us-central1

# Deploy application
kubectl apply -f k8s/
```

### Azure AKS

```bash
# Create resource group
az group create --name event-driven-demo --location eastus

# Create AKS cluster
az aks create \
  --resource-group event-driven-demo \
  --name event-driven-cluster \
  --node-count 3 \
  --node-vm-size Standard_D2s_v3

# Get credentials
az aks get-credentials \
  --resource-group event-driven-demo \
  --name event-driven-cluster

# Deploy application
kubectl apply -f k8s/
```

---

## Troubleshooting

### Service Not Starting

```bash
# Check logs
docker-compose logs <service-name>
kubectl logs <pod-name> -n event-driven-demo

# Check environment variables
docker-compose exec <service-name> env
kubectl exec <pod-name> -n event-driven-demo -- env

# Check connectivity
docker-compose exec <service-name> ping redis
kubectl exec <pod-name> -n event-driven-demo -- curl redis:6379
```

### Database Connection Issues

```bash
# Test Redis connection
docker exec -it redis redis-cli ping

# Test MongoDB connection
docker exec -it mongodb mongosh -u admin -p password

# In Kubernetes
kubectl exec -it <redis-pod> -n event-driven-demo -- redis-cli ping
kubectl exec -it <mongodb-pod> -n event-driven-demo -- mongosh
```

### Port Conflicts

```bash
# Check ports in use (Windows PowerShell)
netstat -ano | findstr :3000

# Stop process using port
Stop-Process -Id <PID> -Force
```

### Docker Issues

```bash
# Clean up
docker system prune -a

# Remove all containers
docker rm -f $(docker ps -aq)

# Remove all volumes
docker volume rm $(docker volume ls -q)
```

### Kubernetes Issues

```bash
# Describe pod for events
kubectl describe pod <pod-name> -n event-driven-demo

# Check events
kubectl get events -n event-driven-demo --sort-by='.lastTimestamp'

# Delete and recreate
kubectl delete pod <pod-name> -n event-driven-demo
```

---

## Maintenance

### Backup

```bash
# Backup MongoDB
docker exec mongodb mongodump --out /backup

# Backup Redis
docker exec redis redis-cli BGSAVE
```

### Update

```bash
# Pull latest changes
git pull

# Rebuild and restart
docker-compose up -d --build

# In Kubernetes
kubectl set image deployment/<name> <container>=<new-image> -n event-driven-demo
```

### Monitor

```bash
# Check resource usage
docker stats

# In Kubernetes
kubectl top nodes
kubectl top pods -n event-driven-demo
```

---

## Support

For issues or questions:
1. Check logs first
2. Review documentation
3. Search existing issues
4. Create new issue with details
