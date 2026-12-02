param([Parameter(Mandatory=$true)][string]$BackupFile, [switch]$ConfirmOverwrite)
$ErrorActionPreference = 'Stop'
if (-not $ConfirmOverwrite) { throw 'Restore overwrites the target database. Re-run with -ConfirmOverwrite after verifying the target and backup.' }
if (-not (Test-Path $BackupFile)) { throw "Backup file not found: $BackupFile" }
$resolved = (Resolve-Path $BackupFile).Path
Write-Host 'WARNING: this replaces data in the configured ClientSphere database.' -ForegroundColor Red
$answer = Read-Host 'Type RESTORE CLIENTSPHERE to continue'
if ($answer -cne 'RESTORE CLIENTSPHERE') { throw 'Restore cancelled.' }
$command = "docker compose exec -T postgres pg_restore -U clientsphere -d clientsphere --clean --if-exists < `"$resolved`""
cmd.exe /c $command
if ($LASTEXITCODE -ne 0) { throw 'Database restore failed. Inspect PostgreSQL logs before retrying.' }
Write-Host 'Restore command completed. Verify application data and health checks.' -ForegroundColor Green
