$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot

Push-Location $root

try {
    Write-Host ""
    Write-Host "=================================="
    Write-Host "     MDMS AUTOMATED TESTING"
    Write-Host "=================================="

    Write-Host ""
    Write-Host "Running backend tests..." -ForegroundColor Cyan

    dotnet test backend/MDMS.Tests

    if ($LASTEXITCODE -ne 0) {
        throw "Backend tests failed."
    }

    Write-Host ""
    Write-Host "Backend tests passed." -ForegroundColor Green

    Write-Host ""
    Write-Host "Running frontend tests..." -ForegroundColor Cyan

    npm run test

    if ($LASTEXITCODE -ne 0) {
        throw "Frontend tests failed."
    }

    Write-Host ""
    Write-Host "Frontend tests passed." -ForegroundColor Green

    Write-Host ""
    Write-Host "=================================="
    Write-Host "ALL MDMS TESTS PASSED" -ForegroundColor Green
    Write-Host "=================================="
}
finally {
    Pop-Location
}