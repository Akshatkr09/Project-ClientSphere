param([string]$BackupDirectory = '.\backups')
$ErrorActionPreference = 'Stop'
New-Item -ItemType Directory -Force -Path $BackupDirectory | Out-Null
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$backupPath = Join-Path $BackupDirectory "clientsphere-$stamp.dump"
$command = "docker compose exec -T postgres pg_dump -U clientsphere -d clientsphere --format=custom > `"$backupPath`""
cmd.exe /c $command
if ($LASTEXITCODE -ne 0 -or -not (Test-Path $backupPath) -or (Get-Item $backupPath).Length -lt 100) { throw 'Database backup failed. Check Docker Compose and PostgreSQL health.' }
Write-Host "Backup created: $backupPath" -ForegroundColor Green
Write-Host 'Keep this file outside Git and store it securely.' -ForegroundColor Yellow
