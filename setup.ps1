# Event-Driven Architecture Demo - Setup Script
# This script helps set up the development environment on Windows

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Event-Driven Architecture Demo Setup" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Check Node.js
Write-Host "Checking Node.js installation..." -ForegroundColor Yellow
try {
    $nodeVersion = node --version
    Write-Host "✓ Node.js found: $nodeVersion" -ForegroundColor Green
} catch {
    Write-Host "✗ Node.js not found. Please install Node.js 18+ from https://nodejs.org/" -ForegroundColor Red
    exit 1
}

# Check npm
Write-Host "Checking npm installation..." -ForegroundColor Yellow
try {
    $npmVersion = npm --version
    Write-Host "✓ npm found: $npmVersion" -ForegroundColor Green
} catch {
    Write-Host "✗ npm not found." -ForegroundColor Red
    exit 1
}

# Check Docker
Write-Host "Checking Docker installation..." -ForegroundColor Yellow
try {
    $dockerVersion = docker --version
    Write-Host "✓ Docker found: $dockerVersion" -ForegroundColor Green
} catch {
    Write-Host "⚠ Docker not found. Docker is optional but recommended." -ForegroundColor Yellow
    Write-Host "  Install from https://www.docker.com/products/docker-desktop" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Choose Installation Method:" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "1. Docker Compose (Recommended - Easiest)"
Write-Host "2. Local Development (All services on local machine)"
Write-Host "3. Exit"
Write-Host ""

$choice = Read-Host "Enter your choice (1-3)"

switch ($choice) {
    "1" {
        Write-Host ""
        Write-Host "Starting Docker Compose setup..." -ForegroundColor Cyan
        Write-Host ""
        
        # Check if Docker is running
        try {
            docker ps | Out-Null
            Write-Host "✓ Docker is running" -ForegroundColor Green
        } catch {
            Write-Host "✗ Docker is not running. Please start Docker Desktop." -ForegroundColor Red
            exit 1
        }
        
        Write-Host ""
        Write-Host "Building and starting all services..." -ForegroundColor Yellow
        Write-Host "This may take a few minutes on first run..." -ForegroundColor Yellow
        Write-Host ""
        
        docker-compose up --build -d
        
        if ($LASTEXITCODE -eq 0) {
            Write-Host ""
            Write-Host "========================================" -ForegroundColor Green
            Write-Host "✓ Services started successfully!" -ForegroundColor Green
            Write-Host "========================================" -ForegroundColor Green
            Write-Host ""
            Write-Host "Access the application:" -ForegroundColor Cyan
            Write-Host "  Frontend:     http://localhost" -ForegroundColor White
            Write-Host "  API Gateway:  http://localhost:3000" -ForegroundColor White
            Write-Host ""
            Write-Host "View logs:" -ForegroundColor Cyan
            Write-Host "  docker-compose logs -f" -ForegroundColor White
            Write-Host ""
            Write-Host "Stop services:" -ForegroundColor Cyan
            Write-Host "  docker-compose down" -ForegroundColor White
            Write-Host ""
        } else {
            Write-Host "✗ Failed to start services. Check the logs above." -ForegroundColor Red
        }
    }
    
    "2" {
        Write-Host ""
        Write-Host "Starting Local Development setup..." -ForegroundColor Cyan
        Write-Host ""
        
        # Install dependencies
        Write-Host "Installing dependencies for all services..." -ForegroundColor Yellow
        Write-Host "This may take a few minutes..." -ForegroundColor Yellow
        Write-Host ""
        
        # Order Service
        Write-Host "Installing Order Service dependencies..." -ForegroundColor Yellow
        Set-Location services\order-service
        npm install
        Set-Location ..\..
        
        # Inventory Service
        Write-Host "Installing Inventory Service dependencies..." -ForegroundColor Yellow
        Set-Location services\inventory-service
        npm install
        Set-Location ..\..
        
        # Notification Service
        Write-Host "Installing Notification Service dependencies..." -ForegroundColor Yellow
        Set-Location services\notification-service
        npm install
        Set-Location ..\..
        
        # API Gateway
        Write-Host "Installing API Gateway dependencies..." -ForegroundColor Yellow
        Set-Location services\api-gateway
        npm install
        Set-Location ..\..
        
        # Frontend
        Write-Host "Installing Frontend dependencies..." -ForegroundColor Yellow
        Set-Location frontend
        npm install
        Set-Location ..
        
        Write-Host ""
        Write-Host "========================================" -ForegroundColor Green
        Write-Host "✓ Dependencies installed successfully!" -ForegroundColor Green
        Write-Host "========================================" -ForegroundColor Green
        Write-Host ""
        Write-Host "Next steps:" -ForegroundColor Cyan
        Write-Host ""
        Write-Host "1. Start Redis and MongoDB:" -ForegroundColor Yellow
        Write-Host "   docker run -d --name redis -p 6379:6379 redis:7-alpine" -ForegroundColor White
        Write-Host "   docker run -d --name mongodb -p 27017:27017 -e MONGO_INITDB_ROOT_USERNAME=admin -e MONGO_INITDB_ROOT_PASSWORD=password mongo:6" -ForegroundColor White
        Write-Host ""
        Write-Host "2. Open 5 terminal windows and run:" -ForegroundColor Yellow
        Write-Host "   Terminal 1: cd services\order-service && npm run dev" -ForegroundColor White
        Write-Host "   Terminal 2: cd services\inventory-service && npm run dev" -ForegroundColor White
        Write-Host "   Terminal 3: cd services\notification-service && npm run dev" -ForegroundColor White
        Write-Host "   Terminal 4: cd services\api-gateway && npm run dev" -ForegroundColor White
        Write-Host "   Terminal 5: cd frontend && npm start" -ForegroundColor White
        Write-Host ""
        Write-Host "3. Access the application:" -ForegroundColor Yellow
        Write-Host "   http://localhost:3000" -ForegroundColor White
        Write-Host ""
    }
    
    "3" {
        Write-Host "Exiting setup..." -ForegroundColor Yellow
        exit 0
    }
    
    default {
        Write-Host "Invalid choice. Exiting..." -ForegroundColor Red
        exit 1
    }
}

Write-Host ""
Write-Host "For more information, see README.md" -ForegroundColor Cyan
Write-Host ""
