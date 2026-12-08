# Manu Companion - Installation Script (PowerShell)
# Run this in PowerShell to set up the project

$ErrorActionPreference = "Stop"

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Manu Companion - Setup Script" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan

$scriptsDir = Split-Path -Parent $MyInvocation.MyCommand.Definition
$projectRoot = Split-Path -Parent $scriptsDir
$backendDir = Join-Path $projectRoot "backend"
$extensionDir = Join-Path $projectRoot "extension"

# Step 1: Check Node.js
Write-Host "`n[1/5] Checking Node.js..." -ForegroundColor Yellow
$nodeVersion = node --version 2>$null
if (-not $nodeVersion) {
    Write-Error "Node.js not found. Please install Node.js 20+ from https://nodejs.org/"
    exit 1
}
Write-Host "Node.js version: $nodeVersion" -ForegroundColor Green

# Step 2: Setup Backend
Write-Host "`n[2/5] Setting up backend..." -ForegroundColor Yellow
if (-not (Test-Path (Join-Path $backendDir ".env"))) {
    if (Test-Path (Join-Path $backendDir ".env.example")) {
        Copy-Item (Join-Path $backendDir ".env.example") (Join-Path $backendDir ".env")
        Write-Host "Created backend/.env from template" -ForegroundColor Green
        Write-Host "IMPORTANT: Edit backend/.env and set your XAI_API_KEY!" -ForegroundColor Red
    } else {
        Write-Warning ".env.example not found, skipping .env creation"
    }
} else {
    Write-Host "backend/.env already exists" -ForegroundColor Green
}

# Step 3: Install Backend Dependencies
Write-Host "`n[3/5] Installing backend dependencies..." -ForegroundColor Yellow
Push-Location $backendDir
npm install 2>$null
if ($LASTEXITCODE -eq 0) {
    Write-Host "Backend dependencies installed" -ForegroundColor Green
} else {
    Write-Warning "npm install had warnings (this is usually OK for zero-dependency projects)"
}
Pop-Location

# Step 4: Generate Icons
Write-Host "`n[4/5] Generating extension icons..." -ForegroundColor Yellow
$scriptPath = Join-Path $projectRoot "scripts\generate-icons.js"
if (Test-Path $scriptPath) {
    node $scriptPath
    Write-Host "Icons generated (SVG sources created)" -ForegroundColor Green
} else {
    Write-Warning "Icon generator script not found"
}

# Step 5: Final Instructions
Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "  Setup Complete!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Yellow
Write-Host "  1. Edit backend/.env and set your XAI_API_KEY" -ForegroundColor White
Write-Host "  2. Start the backend: cd backend && node src/server.js" -ForegroundColor White
Write-Host "  3. Load extension in Chrome: chrome://extensions -> Load unpacked -> select extension folder" -ForegroundColor White
Write-Host "  4. Copy extension ID and add to ALLOWED_ORIGINS in backend/.env" -ForegroundColor White
Write-Host "  5. Restart backend and start using Manu!" -ForegroundColor White
Write-Host ""
Write-Host "For more info, see README.md" -ForegroundColor Gray
Write-Host ""