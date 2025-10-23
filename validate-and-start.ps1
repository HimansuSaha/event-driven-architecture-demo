# Validation and Start Script for Event-Driven Architecture Demo
# Run this to ensure everything works correctly

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Event-Driven Architecture Demo" -ForegroundColor Cyan
Write-Host "Validation & Startup Script" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

$ErrorCount = 0

# Function to check command existence
function Test-Command {
    param($Command)
    try {
        if (Get-Command $Command -ErrorAction Stop) {
            return $true
        }
    } catch {
        return $false
    }
}

# Check Docker
Write-Host "Checking Docker..." -ForegroundColor Yellow
if (Test-Command "docker") {
    $dockerVersion = docker --version
    Write-Host "✓ Docker found: $dockerVersion" -ForegroundColor Green
} else {
    Write-Host "✗ Docker not found" -ForegroundColor Red
    Write-Host "  Install from: https://www.docker.com/products/docker-desktop" -ForegroundColor Yellow
    $ErrorCount++
}

# Check Docker Compose
Write-Host "Checking Docker Compose..." -ForegroundColor Yellow
if (Test-Command "docker-compose") {
    $composeVersion = docker-compose --version
    Write-Host "✓ Docker Compose found: $composeVersion" -ForegroundColor Green
} else {
    Write-Host "✗ Docker Compose not found" -ForegroundColor Red
    $ErrorCount++
}

# Check if Docker is running
Write-Host "Checking Docker daemon..." -ForegroundColor Yellow
try {
    docker ps | Out-Null
    Write-Host "✓ Docker daemon is running" -ForegroundColor Green
} catch {
    Write-Host "✗ Docker daemon not running" -ForegroundColor Red
    Write-Host "  Please start Docker Desktop" -ForegroundColor Yellow
    $ErrorCount++
}

# Check project structure
Write-Host ""
Write-Host "Validating project structure..." -ForegroundColor Yellow

$requiredFiles = @(
    "docker-compose.yml",
    "shared\event-bus.js",
    "shared\event-store.js",
    "shared\constants.js",
    "services\order-service\server.js",
    "services\order-service\package.json",
    "services\order-service\Dockerfile",
    "services\inventory-service\server.js",
    "services\inventory-service\package.json",
    "services\inventory-service\Dockerfile",
    "services\notification-service\server.js",
    "services\notification-service\package.json",
    "services\notification-service\Dockerfile",
    "services\api-gateway\server.js",
    "services\api-gateway\package.json",
    "services\api-gateway\Dockerfile",
    "frontend\package.json",
    "frontend\Dockerfile",
    "frontend\src\App.js",
    "frontend\src\index.js"
)

$missingFiles = @()
foreach ($file in $requiredFiles) {
    if (-not (Test-Path $file)) {
        $missingFiles += $file
    }
}

if ($missingFiles.Count -eq 0) {
    Write-Host "✓ All required files present" -ForegroundColor Green
} else {
    Write-Host "✗ Missing files:" -ForegroundColor Red
    foreach ($file in $missingFiles) {
        Write-Host "  - $file" -ForegroundColor Red
    }
    $ErrorCount++
}

# Check for port conflicts
Write-Host ""
Write-Host "Checking for port conflicts..." -ForegroundColor Yellow
$ports = @(80, 3000, 3001, 3002, 3003, 6379, 27017)
$conflicts = 0

foreach ($port in $ports) {
    $connection = Get-NetTCPConnection -LocalPort $port -ErrorAction SilentlyContinue
    if ($connection) {
        Write-Host "⚠ Port $port is in use" -ForegroundColor Yellow
        $conflicts++
    }
}

if ($conflicts -eq 0) {
    Write-Host "✓ All required ports are available" -ForegroundColor Green
} else {
    Write-Host "⚠ $conflicts port(s) in use" -ForegroundColor Yellow
    Write-Host "  You may need to stop existing services" -ForegroundColor Yellow
    Write-Host "  Or run: docker-compose down" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan

if ($ErrorCount -gt 0) {
    Write-Host "✗ Validation failed with $ErrorCount error(s)" -ForegroundColor Red
    Write-Host "========================================" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "Please fix the errors above before continuing." -ForegroundColor Yellow
    exit 1
}

Write-Host "✓ Validation passed!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Ask user if they want to start
$response = Read-Host "Start the application now? (Y/N)"

if ($response -eq 'Y' -or $response -eq 'y') {
    Write-Host ""
    Write-Host "Starting Docker Compose..." -ForegroundColor Cyan
    Write-Host "This will take a few minutes on first run..." -ForegroundColor Yellow
    Write-Host ""
    
    # Stop any existing containers
    Write-Host "Cleaning up existing containers..." -ForegroundColor Yellow
    docker-compose down 2>$null
    
    # Start services
    docker-compose up --build -d
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host ""
        Write-Host "========================================" -ForegroundColor Green
        Write-Host "✓ Services started successfully!" -ForegroundColor Green
        Write-Host "========================================" -ForegroundColor Green
        Write-Host ""
        
        Write-Host "Waiting for services to be healthy..." -ForegroundColor Yellow
        Start-Sleep -Seconds 15
        
        Write-Host ""
        Write-Host "Service Status:" -ForegroundColor Cyan
        docker-compose ps
        
        Write-Host ""
        Write-Host "========================================" -ForegroundColor Cyan
        Write-Host "Access the application:" -ForegroundColor Green
        Write-Host "========================================" -ForegroundColor Cyan
        Write-Host ""
        Write-Host "  Frontend:     http://localhost" -ForegroundColor White
        Write-Host "  API Gateway:  http://localhost:3000" -ForegroundColor White
        Write-Host ""
        Write-Host "========================================" -ForegroundColor Cyan
        Write-Host "Useful Commands:" -ForegroundColor Green
        Write-Host "========================================" -ForegroundColor Cyan
        Write-Host ""
        Write-Host "  View logs (all):        docker-compose logs -f" -ForegroundColor White
        Write-Host "  View logs (service):    docker-compose logs -f order-service" -ForegroundColor White
        Write-Host "  Stop services:          docker-compose down" -ForegroundColor White
        Write-Host "  Restart services:       docker-compose restart" -ForegroundColor White
        Write-Host "  View service status:    docker-compose ps" -ForegroundColor White
        Write-Host ""
        
        # Test API Gateway
        Write-Host "Testing API Gateway..." -ForegroundColor Yellow
        Start-Sleep -Seconds 5
        try {
            $response = Invoke-WebRequest -Uri "http://localhost:3000/health" -UseBasicParsing -TimeoutSec 5
            if ($response.StatusCode -eq 200) {
                Write-Host "✓ API Gateway is responding" -ForegroundColor Green
            }
        } catch {
            Write-Host "⚠ API Gateway not responding yet. It may still be starting up." -ForegroundColor Yellow
            Write-Host "  Wait a minute and check: http://localhost:3000/health" -ForegroundColor Yellow
        }
        
        Write-Host ""
        Write-Host "========================================" -ForegroundColor Cyan
        Write-Host "Next Steps:" -ForegroundColor Green
        Write-Host "========================================" -ForegroundColor Cyan
        Write-Host ""
        Write-Host "1. Open browser: http://localhost" -ForegroundColor White
        Write-Host "2. Go to Orders page" -ForegroundColor White
        Write-Host "3. Create a new order" -ForegroundColor White
        Write-Host "4. Watch the events flow in real-time!" -ForegroundColor White
        Write-Host ""
        Write-Host "📚 See README.md for full documentation" -ForegroundColor Cyan
        Write-Host "🚀 See QUICKSTART.md for usage guide" -ForegroundColor Cyan
        Write-Host ""
        
    } else {
        Write-Host ""
        Write-Host "✗ Failed to start services" -ForegroundColor Red
        Write-Host ""
        Write-Host "Check logs with: docker-compose logs" -ForegroundColor Yellow
        Write-Host ""
    }
} else {
    Write-Host ""
    Write-Host "Setup validation complete." -ForegroundColor Green
    Write-Host "Run 'docker-compose up --build -d' when ready to start." -ForegroundColor Cyan
    Write-Host ""
}
