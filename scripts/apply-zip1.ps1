$ErrorActionPreference = 'Stop'
$destination = 'C:\ClientSphere'
$source = Split-Path -Parent $PSScriptRoot

if (-not (Test-Path (Join-Path $source 'package.json'))) {
    throw "Project root not found at $source. Run this script from the extracted Project-ClientSphere\scripts folder."
}
if (-not (Test-Path $destination)) {
    New-Item -ItemType Directory -Path $destination | Out-Null
}

Write-Host "Copying ClientSphere Phase 1 files into $destination ..." -ForegroundColor Cyan
robocopy $source $destination /E /XD node_modules .next dist /XF .env
$code = $LASTEXITCODE
if ($code -ge 8) { throw "Robocopy failed with exit code $code" }
Write-Host "Phase 1 files copied. Existing .env and generated dependency folders were preserved." -ForegroundColor Green
Write-Host "Next: open $destination in VS Code and follow README.md."
