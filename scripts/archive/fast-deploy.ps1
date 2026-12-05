$ErrorActionPreference = "Stop"
$env:Path = [System.Environment]::GetEnvironmentVariable("Path","Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path","User")
Set-Location "c:\Users\lenovo\Downloads\itnavideo company"

Write-Host ""
Write-Host "=== Itnavideo Fast Cloud Deploy ===" -ForegroundColor Cyan
Write-Host "Project: geometric-hull-501707-m2 | Region: us-central1" -ForegroundColor Gray
Write-Host ""

gcloud builds submit --config cloudbuild.yaml . --async

Write-Host ""
Write-Host "Deploy submitted! Cloud Build is deploying in the background." -ForegroundColor Green
Write-Host "Check status anytime: https://console.cloud.google.com/cloud-build/builds?project=geometric-hull-501707-m2" -ForegroundColor Yellow
