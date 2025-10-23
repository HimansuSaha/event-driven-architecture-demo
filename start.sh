#!/bin/bash

# Color codes
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

echo -e "${CYAN}========================================${NC}"
echo -e "${CYAN}Event-Driven Architecture Demo${NC}"
echo -e "${CYAN}Pre-flight Check${NC}"
echo -e "${CYAN}========================================${NC}"
echo ""

# Check Docker
echo -e "${YELLOW}Checking Docker...${NC}"
if ! command -v docker &> /dev/null; then
    echo -e "${RED}✗ Docker not found. Please install Docker.${NC}"
    exit 1
fi
echo -e "${GREEN}✓ Docker found: $(docker --version)${NC}"

# Check Docker Compose
echo -e "${YELLOW}Checking Docker Compose...${NC}"
if ! command -v docker-compose &> /dev/null; then
    echo -e "${RED}✗ Docker Compose not found. Please install Docker Compose.${NC}"
    exit 1
fi
echo -e "${GREEN}✓ Docker Compose found: $(docker-compose --version)${NC}"

# Check if Docker daemon is running
echo -e "${YELLOW}Checking Docker daemon...${NC}"
if ! docker ps &> /dev/null; then
    echo -e "${RED}✗ Docker daemon not running. Please start Docker.${NC}"
    exit 1
fi
echo -e "${GREEN}✓ Docker daemon is running${NC}"

# Check for required files
echo ""
echo -e "${YELLOW}Checking project structure...${NC}"

required_files=(
    "docker-compose.yml"
    "shared/event-bus.js"
    "shared/event-store.js"
    "shared/constants.js"
    "services/order-service/server.js"
    "services/inventory-service/server.js"
    "services/notification-service/server.js"
    "services/api-gateway/server.js"
    "frontend/package.json"
)

for file in "${required_files[@]}"; do
    if [ ! -f "$file" ]; then
        echo -e "${RED}✗ Missing file: $file${NC}"
        exit 1
    fi
done
echo -e "${GREEN}✓ All required files present${NC}"

# Check for port conflicts
echo ""
echo -e "${YELLOW}Checking for port conflicts...${NC}"
ports=(80 3000 3001 3002 3003 6379 27017)
conflicts=0

for port in "${ports[@]}"; do
    if lsof -Pi :$port -sTCP:LISTEN -t >/dev/null 2>&1; then
        echo -e "${RED}✗ Port $port is already in use${NC}"
        conflicts=$((conflicts + 1))
    fi
done

if [ $conflicts -gt 0 ]; then
    echo -e "${YELLOW}Warning: $conflicts port(s) in use. Docker Compose may fail to start.${NC}"
    echo -e "${YELLOW}Stop the services using these ports or run: docker-compose down${NC}"
else
    echo -e "${GREEN}✓ All required ports are available${NC}"
fi

echo ""
echo -e "${CYAN}========================================${NC}"
echo -e "${GREEN}✓ Pre-flight check complete!${NC}"
echo -e "${CYAN}========================================${NC}"
echo ""
echo -e "${CYAN}Starting services...${NC}"
echo ""

# Start Docker Compose
docker-compose up --build -d

if [ $? -eq 0 ]; then
    echo ""
    echo -e "${CYAN}========================================${NC}"
    echo -e "${GREEN}✓ Services started successfully!${NC}"
    echo -e "${CYAN}========================================${NC}"
    echo ""
    echo -e "${CYAN}Waiting for services to be healthy...${NC}"
    sleep 10
    
    echo ""
    echo -e "${CYAN}Service Status:${NC}"
    docker-compose ps
    
    echo ""
    echo -e "${GREEN}Access the application:${NC}"
    echo -e "  ${CYAN}Frontend:${NC}     http://localhost"
    echo -e "  ${CYAN}API Gateway:${NC}  http://localhost:3000/health"
    echo ""
    echo -e "${YELLOW}View logs:${NC}"
    echo -e "  docker-compose logs -f"
    echo ""
    echo -e "${YELLOW}Stop services:${NC}"
    echo -e "  docker-compose down"
    echo ""
else
    echo -e "${RED}✗ Failed to start services${NC}"
    echo -e "${YELLOW}Check logs with: docker-compose logs${NC}"
    exit 1
fi
