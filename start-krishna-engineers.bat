@echo off
setlocal

:: ==========================================
:: Krishna Engineers - Server Startup
:: ==========================================

:: Detect project directory
set "PROJECT_DIR=%~dp0"
if "%PROJECT_DIR:~-1%"=="\" set "PROJECT_DIR=%PROJECT_DIR:~0,-1%"

:: Pass project path to PowerShell safely
set "KRISHNA_PROJECT_DIR=%PROJECT_DIR%"

:: Start servers in background
powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "$ErrorActionPreference='Stop'; $project=$env:KRISHNA_PROJECT_DIR; $logs=Join-Path $project 'logs'; New-Item -ItemType Directory -Path $logs -Force | Out-Null; if (!(Test-Path (Join-Path $project 'artisan')) -or !(Test-Path (Join-Path $project 'vendor\autoload.php')) -or !(Test-Path (Join-Path $project 'Caddyfile'))) { throw 'Laravel files or Caddyfile are missing.' }; if (!(Test-Path (Join-Path $project 'certificates\krishna-engineers.pem')) -or !(Test-Path (Join-Path $project 'certificates\krishna-engineers-key.pem'))) { throw 'SSL certificates are missing.' }; if (!(Get-Command php -ErrorAction SilentlyContinue)) { throw 'PHP not found in PATH. Start Herd first.' }; if (!(Get-Command caddy -ErrorAction SilentlyContinue)) { throw 'Caddy not found in PATH.' }; function Test-Port($port) { return [bool](Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction SilentlyContinue) }; if (!(Test-Port 8080)) { Start-Process -FilePath $env:ComSpec -ArgumentList @('/d','/c','php artisan serve --host=0.0.0.0 --port=8080') -WorkingDirectory $project -WindowStyle Hidden -RedirectStandardOutput (Join-Path $logs 'laravel.log') -RedirectStandardError (Join-Path $logs 'laravel-error.log'); 'Laravel startup requested.' | Out-File (Join-Path $logs 'startup.log') -Append } else { 'Port 8080 already in use. Laravel not started again.' | Out-File (Join-Path $logs 'startup.log') -Append }; if (!(Test-Port 8443)) { $caddy=(Get-Command caddy).Source; Start-Process -FilePath $caddy -ArgumentList @('run','--config',(Join-Path $project 'Caddyfile')) -WorkingDirectory $project -WindowStyle Hidden -RedirectStandardOutput (Join-Path $logs 'caddy.log') -RedirectStandardError (Join-Path $logs 'caddy-error.log'); 'Caddy startup requested.' | Out-File (Join-Path $logs 'startup.log') -Append } else { 'Port 8443 already in use. Caddy not started again.' | Out-File (Join-Path $logs 'startup.log') -Append }"

if errorlevel 1 (
    echo.
    echo ERROR: Server startup failed. Check the message above.
    exit /b 1
)

echo.
echo Krishna Engineers startup commands submitted.
echo Logs: %PROJECT_DIR%\logs
echo.

endlocal
