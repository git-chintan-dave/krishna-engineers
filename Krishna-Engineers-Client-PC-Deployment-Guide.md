# Krishna Engineers — Client PC Deployment Guide

> **Document status:** Deployment manual — preparation and installation procedure  
> **Application:** Krishna Engineers CNC Production Management System  
> **Deployment type:** Windows PC + Office LAN + HTTPS + Employee PWA  
> **Intended users:** System administrator / deployment technician
>
> This guide describes how to install and configure the application on the client's Windows PC, starting from an existing Laravel Herd installation through Caddy, HTTPS, automatic server startup, and employee mobile access.
>
> **Important:** Client-specific Windows paths, IP addresses, usernames, database credentials, and network details must be verified during installation. Do not blindly copy development-machine settings.

---

# 1. Deployment Architecture

## 1.1 How the system works

The application runs on one Windows PC inside the office network. Employee phones access it through the office Wi-Fi.

The architecture is:

```text
                  OFFICE LAN / WI-FI
                          |
             +------------+------------+
             |                         |
        SERVER PC                  EMPLOYEE PHONES
        Windows 11                  Android / iPhone
             |                         |
        +----+----+                    |
        |         |                    |
      Herd      Caddy                  |
      PHP       HTTPS                  |
        |         |                    |
        |      Port 8443 <-------------+
        |         |
        |     Reverse Proxy
        |         |
        +----> Port 8080
                  |
             Laravel 13
                  |
          +-------+-------+
          |               |
        MySQL          Storage
        Port 3306       Files
```

## 1.2 Components and responsibilities

| Component | Responsibility |
|---|---|
| Windows 10/11 | Operating system |
| Laravel Herd | PHP runtime and local development environment |
| PHP 8.4 | Runs Laravel |
| Composer | PHP dependency management |
| Node.js / npm | Frontend dependency installation and production build |
| MySQL | Application database |
| Laravel Artisan | Starts Laravel HTTP server |
| Caddy | HTTPS server and reverse proxy |
| mkcert | Generates locally trusted development/LAN certificates |
| Windows Task Scheduler | Automatically starts the application |
| Windows Firewall | Restricts network access to the office LAN |

## 1.3 Reference configuration

These are the values used on the development laptop. They are examples, not mandatory client-PC values.

| Setting | Development configuration |
|---|---|
| Project folder | `C:\Users\chint\Herd\krishna-engineers` |
| Local Herd URL | `http://krishna-engineers.test` |
| PHP | Herd PHP 8.4 |
| Laravel HTTP port | `8080` |
| Caddy HTTPS port | `8443` |
| MySQL port | `3306` |
| Development LAN IP | `192.168.1.67` |
| Mobile application URL | `https://192.168.1.67:8443` |
| Caddy configuration | `Caddyfile` |
| Startup script | `start-krishna-engineers.bat` |

---

# 2. Prepare the Client PC

Before installing anything, inspect the existing Windows environment.

## 2.1 Confirm Windows information

Open PowerShell using the Windows account that will run the application.

Use a normal PowerShell window initially. Administrator permissions will be required for certain installation and firewall operations.

Run:

```powershell
Write-Host "`n--- Windows account ---"
whoami

Write-Host "`n--- Windows version ---"
Get-CimInstance Win32_OperatingSystem |
    Select-Object Caption, Version, OSArchitecture

Write-Host "`n--- User profile ---"
$env:USERPROFILE

Write-Host "`n--- Computer name ---"
$env:COMPUTERNAME
```

## 2.2 Check existing network configuration

```powershell
Get-NetIPAddress -AddressFamily IPv4 |
    Where-Object {
        $_.IPAddress -notlike "127.*" -and
        $_.IPAddress -notlike "169.254.*"
    } |
    Select-Object InterfaceAlias, IPAddress
```

Record the Ethernet/Wi-Fi address that will be used by employee phones.

## 2.3 Check installed software

```powershell
Write-Host "`n--- PHP ---"
Get-Command php -ErrorAction SilentlyContinue

Write-Host "`n--- Composer ---"
Get-Command composer -ErrorAction SilentlyContinue

Write-Host "`n--- Node ---"
Get-Command node -ErrorAction SilentlyContinue

Write-Host "`n--- npm ---"
Get-Command npm -ErrorAction SilentlyContinue

Write-Host "`n--- Caddy ---"
Get-Command caddy -ErrorAction SilentlyContinue

Write-Host "`n--- MySQL ---"
Get-Service |
    Where-Object {
        $_.Name -match "mysql|maria"
    }
```

Do not install another copy of software that is already installed and working.

**Completion condition:** Windows version, account, network interface, and installed software have been identified.

---

# 3. Install and Configure Laravel Herd

Laravel Herd provides the PHP runtime required by the application.

## 3.1 Download Laravel Herd

Official website:

https://herd.laravel.com/

1. Open the official Laravel Herd website.
2. Download the Windows installer.
3. Run the installer.
4. Complete the installation.
5. Start Laravel Herd.
6. Allow any required Windows permissions.

Herd should run under the same Windows account that will run the application.

## 3.2 Configure PHP 8.4

Open Herd and verify that PHP 8.4 is installed and selected.

Open PowerShell and run:

```powershell
php -v
```

Expected result:

```text
PHP 8.4.x (cli)
```

Check the actual PHP executable:

```powershell
(Get-Command php).Source
```

It should point to the Herd PHP installation.

Do not hardcode the development laptop's PHP path. The client PC may have a different Windows username and Herd installation location.

## 3.3 Configure Herd to start with Windows

1. Open Laravel Herd.
2. Open its settings/preferences.
3. Enable the available Windows startup option, if not already enabled.
4. Confirm that Herd starts when the designated Windows user logs in.
5. Restart Windows and verify Herd is available.

The startup script depends on the Herd PHP executable being available in the user's PATH.

If PHP is not found after login, inspect:

```powershell
$env:Path -split ';'
```

Also check:

```powershell
Get-Command php -ErrorAction SilentlyContinue
```

Do not continue until `php -v` works in a new PowerShell window.

## 3.4 Verify Composer

Run:

```powershell
composer --version
```

If Composer is missing, install it using:

https://getcomposer.org/download/

During installation, select the Herd PHP executable when the installer asks for PHP.

## 3.5 Verify Node.js and npm

Run:

```powershell
node -v
npm -v
```

If missing, install the supported Node.js LTS version from:

https://nodejs.org/

The exact Node version should also be checked against the application's dependencies.

---

# 4. Install Caddy on Windows

Caddy will provide HTTPS and reverse-proxy traffic to Laravel.

Unlike Herd, Caddy is a separate executable.

## 4.1 Download Caddy

Official download:

https://caddyserver.com/download

Alternative official release page:

https://github.com/caddyserver/caddy/releases

Installation procedure:

1. Open the official Caddy download page.
2. Select Windows.
3. Select the appropriate architecture, normally AMD64/x86_64 for standard Windows PCs.
4. Download the Caddy executable.
5. Create the following directory:

```text
C:\Tools\Caddy
```

6. Copy the downloaded executable into that folder.
7. Rename it to:

```text
caddy.exe
```

Final path:

```text
C:\Tools\Caddy\caddy.exe
```

## 4.2 Add Caddy to Windows PATH

Open PowerShell as Administrator.

Run:

```powershell
$machinePath = [Environment]::GetEnvironmentVariable(
    "Path",
    "Machine"
)

if (($machinePath -split ';') -notcontains 'C:\Tools\Caddy') {
    [Environment]::SetEnvironmentVariable(
        "Path",
        "$machinePath;C:\Tools\Caddy",
        "Machine"
    )
}
```

Close existing PowerShell windows and open a new one.

Verify:

```powershell
caddy version
```

Also verify:

```powershell
(Get-Command caddy).Source
```

Expected executable:

```text
C:\Tools\Caddy\caddy.exe
```

## 4.3 Validate Caddy

Run:

```powershell
caddy help
```

If the command works, Caddy is installed.

**Important:** We will not install Caddy as a Windows service in this deployment. Our BAT startup script will start Caddy in the background, and Windows Task Scheduler will handle automatic startup after login.

Do not configure two separate mechanisms to start Caddy.

---

# 5. Install mkcert and Prepare HTTPS Certificates

We use mkcert to generate certificates for the server's LAN IP address.

The purpose is to allow employee phones to access the application over HTTPS.

## 5.1 Download mkcert

Official project:

https://github.com/FiloSottile/mkcert/releases

1. Open the official releases page.
2. Download the Windows AMD64 executable.
3. Rename it to:

```text
mkcert.exe
```

4. Place it in:

```text
C:\Tools\mkcert
```

5. Add `C:\Tools\mkcert` to Windows PATH using the same procedure used for Caddy.

Verify:

```powershell
mkcert -version
```

## 5.2 Install the local certificate authority

Open PowerShell using the designated Windows account.

Run:

```powershell
mkcert -install
```

This creates a local certificate authority and installs its root certificate into the Windows trust store for that account.

Find the certificate authority directory:

```powershell
mkcert -CAROOT
```

The directory contains:

```text
rootCA.pem
rootCA-key.pem
```

**Security warning:** Never distribute `rootCA-key.pem`. It is the private key of the local certificate authority.

Only the public `rootCA.pem` is needed for installing trust on employee devices.

## 5.3 Create the project certificate directory

Inside the application project, create:

```text
certificates
```

Example:

```text
krishna-engineers/
    app/
    bootstrap/
    certificates/
    config/
    database/
    public/
    resources/
    routes/
    storage/
    artisan
    Caddyfile
```

## 5.4 Generate the server certificate

First, determine the client's final LAN IP address.

For example:

```text
192.168.1.100
```

Replace this example with the actual server IP.

From the project root, run:

```powershell
mkcert `
    -cert-file certificates/krishna-engineers.pem `
    -key-file certificates/krishna-engineers-key.pem `
    192.168.1.100 localhost 127.0.0.1
```

This creates:

```text
certificates/
    krishna-engineers.pem
    krishna-engineers-key.pem
```

The IP address in the certificate must match the address employees use to access the application.

If the server's IP changes, generate a new certificate containing the new IP.

## 5.5 Obtain the public root certificate

Run:

```powershell
$rootCA = mkcert -CAROOT

Copy-Item `
    "$rootCA\rootCA.pem" `
    ".\certificates\rootCA.pem"
```

The directory should now contain:

```text
certificates/
    krishna-engineers.pem
    krishna-engineers-key.pem
    rootCA.pem
```

Never copy or distribute the root CA private key.

## 5.6 Important certificate security considerations

- Keep the certificate private key protected.
- Do not commit private keys or certificate files to Git.
- Do not send `rootCA-key.pem` to employee phones.
- Install only the public root CA certificate on devices that need to trust this local HTTPS connection.
- User-installed certificate authorities may not be trusted by every mobile application, particularly banking applications. Test affected applications before deployment.
- For a long-term production deployment, consider a properly configured domain with a publicly trusted certificate and private office DNS.

## 5.7 Install the public root certificate on employee phones

Android/Samsung procedure can vary by One UI version.

On a Samsung phone, check:

1. Open Settings.
2. Go to Security and privacy.
3. Open More security settings.
4. Open Install from device storage / Install a certificate.
5. Select the CA certificate option.
6. Select `rootCA.pem`.
7. Complete the certificate installation.

On newer Android versions, the exact menu wording may differ.

After installation, open the application URL in Chrome.

For the reference server:

```text
https://192.168.1.100:8443
```

Confirm that HTTPS works without a certificate warning.

**Important:** Do not assume that successful browser access means every mobile application trusts the installed CA. Test banking applications and other sensitive apps separately.

---

# 6. Prepare the Application Deployment Folder

## 6.1 Choose a deployment location

Use a dedicated folder on the client's C: drive.

For example:

```text
C:\KrishnaEngineersApp
```

This is an example only. Record the actual location.

Avoid placing the application inside a temporary Downloads folder.

## 6.2 Copy the project

Copy the application source code from the approved release/repository to the deployment folder.

Exclude unnecessary development files and local machine-specific files.

Do not blindly copy:

- Development `.env`
- Existing local database files
- Development certificates
- Local machine-specific configuration
- Unnecessary test data

The deployment should use its own environment configuration.

## 6.3 Verify the project structure

The project root should contain:

```text
C:\KrishnaEngineersApp\
    app\
    bootstrap\
    config\
    database\
    public\
    resources\
    routes\
    storage\
    vendor\
    node_modules\       (optional after build)
    artisan
    composer.json
    package.json
    vite.config.ts
    Caddyfile
    start-krishna-engineers.bat
    certificates\
    logs\
```

The exact folders depend on the release and build procedure.

## 6.4 Open the project directory

```powershell
cd C:\KrishnaEngineersApp
```

Verify:

```powershell
Test-Path .\artisan
Test-Path .\composer.json
Test-Path .\package.json
```

All three should return:

```text
True
```

---

# 7. Install Dependencies and Build the Application

## 7.1 Install PHP dependencies

From the project root:

```powershell
composer install --no-dev --optimize-autoloader
```

This installs the dependencies required to run Laravel.

If the application uses additional Composer packages, verify they are included in the approved release.

## 7.2 Install frontend dependencies

```powershell
npm ci
```

Use `npm ci` when the release includes a valid `package-lock.json`.

## 7.3 Build production assets

```powershell
npm run build
```

Verify the build output exists:

```powershell
Test-Path .\public\build
```

Expected:

```text
True
```

The production deployment must use built assets rather than relying on the Vite development server.

## 7.4 Verify application permissions

Laravel needs write access to:

```text
storage\
bootstrap\cache\
```

The Windows account running the application must have appropriate permissions.

Do not grant unrestricted write access to the entire project directory.

---

# 8. Configure the Production Environment

## 8.1 Create the environment file

Create `.env` in the project root.

Use the application's actual database credentials and configuration.

Example:

```dotenv
APP_NAME="Krishna Engineers"
APP_ENV=production
APP_KEY=
APP_DEBUG=false
APP_URL=https://192.168.1.100:8443

LOG_CHANNEL=stack
LOG_LEVEL=warning

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=krishna_engineers
DB_USERNAME=your_database_username
DB_PASSWORD=your_database_password

SESSION_SECURE_COOKIE=true
```

Replace the example IP, database name, username, and password with the actual values.

Retain other environment variables required by the project.

Do not use these example credentials.

## 8.2 Generate the application key

Only if this is a new deployment and no existing application key needs to be preserved:

```powershell
php artisan key:generate
```

Do not regenerate an existing production application's key casually. Doing so can invalidate encrypted data and existing sessions.

## 8.3 Configure the database

First, inspect existing MySQL installations and services.

Run:

```powershell
Get-Service |
    Where-Object {
        $_.Name -match "mysql|maria"
    } |
    Format-Table Name, Status, StartType
```

If MySQL is already installed:

1. Identify the correct database service.
2. Confirm that it is running.
3. Confirm that it starts automatically with Windows.
4. Confirm the database exists.
5. Confirm the application's database credentials work.

If MySQL is not installed, install an appropriate supported MySQL Server version from:

https://dev.mysql.com/downloads/mysql/

Do not install a second database server if an existing working instance is available.

## 8.4 Database migration

For a new installation, after confirming the database is configured and backed up appropriately:

```powershell
php artisan migrate --force
```

Use the approved database import procedure if an existing production database must be restored.

Do not run migrations blindly against an existing database without checking its state and backup.

## 8.5 Laravel production optimizations

After configuring the environment:

```powershell
php artisan optimize
```

Verify:

```powershell
php artisan about
```

Check that the application is in production mode and debug mode is disabled.

## 8.6 Configure HTTPS reverse-proxy handling

Caddy forwards HTTPS requests to Laravel over local HTTP.

Laravel must correctly recognize the original request as HTTPS.

Verify the trusted proxy configuration in:

```text
bootstrap/app.php
```

Use Laravel's supported trusted-proxy middleware configuration for the installed framework version. Since Caddy is the local reverse proxy, trust only the intended proxy path rather than blindly trusting arbitrary external proxies.

Test:

- HTTPS redirects
- Secure session cookies
- Authentication
- QR code endpoints
- PWA installation
- API requests

Do not enable `SESSION_SECURE_COOKIE=true` without verifying that the application is actually accessed over HTTPS.

---

# 9. Configure Caddy

Caddy will listen on port `8443` and forward requests to Laravel on port `8080`.

## 9.1 Create the Caddyfile

Create the following file in the project root:

```text
C:\KrishnaEngineersApp\Caddyfile
```

Example configuration:

```caddyfile
:8443 {
    tls certificates/krishna-engineers.pem certificates/krishna-engineers-key.pem

    encode zstd gzip

    reverse_proxy 127.0.0.1:8080
}
```

This configuration:

- Listens on port 8443.
- Uses the generated TLS certificate.
- Enables compression.
- Forwards incoming requests to Laravel.
- Keeps Laravel's HTTP server accessible on the local network only through the intended firewall configuration.

## 9.2 Validate Caddy configuration

Open PowerShell in the project directory.

Run:

```powershell
caddy validate --config Caddyfile
```

Expected result:

```text
Valid configuration
```

If validation fails, check:

- Caddyfile syntax.
- Certificate file names.
- Certificate file paths.
- Private key file paths.
- Whether the certificate matches the server IP.

## 9.3 Test Caddy manually

Before creating automatic startup, test Caddy manually.

Terminal 1:

```powershell
cd C:\KrishnaEngineersApp

php artisan serve --host=127.0.0.1 --port=8080
```

Terminal 2:

```powershell
cd C:\KrishnaEngineersApp

caddy run --config Caddyfile
```

Open:

```text
https://127.0.0.1:8443
```

Then test:

```text
https://192.168.1.100:8443
```

Replace the example IP with the actual server IP.

Stop the manual processes with `Ctrl+C` before proceeding to the startup automation.

**Important:** The manual test binds Laravel to localhost intentionally. The final automated setup uses the LAN binding described in the next section.

---

# 10. Create the Laravel and Caddy Startup Script

We use one BAT file to start Laravel and Caddy together.

Both processes run hidden in the background.

## 10.1 Create the startup file

In the project root, create:

```text
start-krishna-engineers.bat
```

The final file should be:

```text
C:\KrishnaEngineersApp\start-krishna-engineers.bat
```

## 10.2 Add the startup script

Use the following startup script:

```bat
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
```

## 10.3 How the script works

| Function | Description |
|---|---|
| Project detection | Detects the directory containing the BAT file |
| Laravel validation | Checks `artisan` and `vendor/autoload.php` |
| Caddy validation | Checks that `Caddyfile` exists |
| Certificate validation | Checks the certificate and private key |
| PHP detection | Checks whether Herd PHP is available |
| Caddy detection | Checks whether Caddy is available |
| Laravel startup | Starts Artisan on port 8080 |
| Caddy startup | Starts Caddy on port 8443 |
| Background execution | Runs both processes hidden |
| Duplicate prevention | Checks whether ports 8080 and 8443 are already listening |
| Logging | Saves output and errors inside the `logs` folder |

**Startup verification note:** This version submits background startup requests and checks whether the ports were already occupied. Its success message does not guarantee that the new processes successfully reached the listening state. Check the logs and test the URLs after startup. Port checks also cannot identify whether an existing listener belongs to this application.

## 10.4 Expected log directory

The script creates:

```text
logs/
    laravel.log
    laravel-error.log
    caddy.log
    caddy-error.log
    startup.log
```

These files help identify startup problems.

## 10.5 Test the BAT file manually

Double-click:

```text
start-krishna-engineers.bat
```

Or run from PowerShell:

```powershell
.\start-krishna-engineers.bat
```

Expected message:

```text
Krishna Engineers startup commands submitted.
```

Open Task Manager and check that the PHP/CMD and Caddy processes are running.

Check listening ports:

```powershell
Get-NetTCPConnection -State Listen |
    Where-Object {
        $_.LocalPort -in 8080, 8443
    } |
    Select-Object LocalAddress, LocalPort, OwningProcess
```

Check logs:

```powershell
Get-Content .\logs\startup.log -Tail 20
```

Check error logs:

```powershell
Get-Content .\logs\laravel-error.log -Tail 30
Get-Content .\logs\caddy-error.log -Tail 30
```

**Important:** Do not run the BAT file repeatedly if a server is already running. First inspect the ports and logs.

---

# 11. Configure Windows Task Scheduler

The BAT file can start both servers manually. We now configure Windows to execute it automatically when the designated Windows user logs in.

We will use Windows Task Scheduler rather than installing a separate Windows service.

## 11.1 Open Task Scheduler

1. Press `Win + R`.
2. Enter:

```text
taskschd.msc
```

3. Press Enter.
4. Open Task Scheduler.

## 11.2 Create a task

Select:

```text
Create Task
```

Avoid using the simpler Create Basic Task option because we need to configure additional settings.

## 11.3 General tab

Configure:

| Setting | Value |
|---|---|
| Name | Krishna Engineers Server |
| Description | Starts Laravel and Caddy for the Krishna Engineers LAN application |
| User account | Designated application Windows account |
| Run only when user is logged on | Selected |
| Run with highest privileges | Not required normally |

Why use **Run only when user is logged on**?

- Herd runs under the designated user's account.
- PHP must be available in that user's environment.
- mkcert's local CA belongs to the designated user.
- The startup script uses the user's PATH.

This is the simplest configuration for the existing Herd-based deployment.

## 11.4 Triggers tab

Select New.

Configure:

| Setting | Value |
|---|---|
| Begin the task | At log on |
| Specific user | Designated application Windows account |
| Enabled | Yes |

If the option is available, configure a delay of approximately 30 seconds.

This allows Windows and Herd to initialize before the startup script runs.

Click OK.

## 11.5 Actions tab

Select New.

Configure:

**Program/script:**

```text
C:\Windows\System32\cmd.exe
```

**Add arguments:**

Replace the example path with the actual project path:

```text
/c ""C:\KrishnaEngineersApp\start-krishna-engineers.bat""
```

**Start in:**

```text
C:\KrishnaEngineersApp
```

Do not include quotation marks in the Start in field.

Click OK.

## 11.6 Conditions tab

Review the following:

- Do not require the computer to be on AC power if the server is intended to run on battery.
- Do not configure an unnecessary idle condition.
- Do not restrict the task to a particular network condition unless there is a specific requirement.

For an office server PC, keeping the machine connected to power is recommended.

## 11.7 Settings tab

Recommended settings:

| Setting | Configuration |
|---|---|
| Allow task to be run on demand | Enabled |
| Run task as soon as possible after a scheduled start is missed | Enabled |
| If task fails, restart every | 1 minute |
| Attempt restart up to | 3 times |
| If task is already running | Do not start a new instance |

The task restart setting only restarts the task when the task itself reports failure. The current BAT script exits after submitting startup requests; it does not monitor the Laravel and Caddy processes continuously.

Click OK to save.

## 11.8 Test the scheduled task

In Task Scheduler:

1. Find `Krishna Engineers Server`.
2. Right-click it.
3. Select Run.
4. Wait for startup.
5. Check the server ports.
6. Open the application URL.

Check task status:

```powershell
Get-ScheduledTask -TaskName "Krishna Engineers Server" |
    Format-List TaskName, State
```

Check the last execution:

```powershell
Get-ScheduledTaskInfo -TaskName "Krishna Engineers Server" |
    Format-List LastRunTime, LastTaskResult, NextRunTime
```

A successful Task Scheduler result does not necessarily prove that both web servers are healthy. Verify the ports and application.

---

# 12. Configure Windows Firewall

The application should be accessible only from the office network.

Do not expose Laravel, Caddy, or MySQL to the public internet.

## 12.1 Identify the network profile

Run:

```powershell
Get-NetConnectionProfile
```

Check whether the office network is configured as Private or Public.

Only change a network profile to Private when it is a trusted office network and the network administrator approves.

## 12.2 Allow HTTPS traffic

Open PowerShell as Administrator.

Add the firewall rule:

```powershell
New-NetFirewallRule `
    -DisplayName "Krishna Engineers HTTPS LAN" `
    -Direction Inbound `
    -Protocol TCP `
    -LocalPort 8443 `
    -Action Allow `
    -Profile Private `
    -RemoteAddress LocalSubnet
```

This allows HTTPS connections from the local subnet on a Private network.

## 12.3 Restrict Laravel's HTTP port

Laravel listens on:

```text
0.0.0.0:8080
```

This is required by the current startup script, but employee phones should access the application through Caddy, not directly through port 8080.

A stricter long-term configuration is to change the Laravel binding to:

```text
127.0.0.1:8080
```

Then Laravel accepts connections only from the server PC, and Caddy forwards requests locally.

If the current LAN binding is retained, do not create an inbound firewall allow rule for port 8080. Add an explicit inbound block for unauthorized LAN access if needed, and verify the effective firewall policy.

## 12.4 Protect MySQL

MySQL should listen locally:

```text
127.0.0.1:3306
```

Do not allow employee phones to connect directly to MySQL.

Do not create an inbound firewall rule for port 3306.

## 12.5 Verify firewall rules

```powershell
Get-NetFirewallRule |
    Where-Object {
        $_.DisplayName -like "Krishna Engineers*"
    } |
    Format-Table DisplayName, Enabled, Direction, Action
```

---

# 13. Configure a Stable LAN IP Address

Employee phones need a consistent server address.

## 13.1 Recommended method: Router DHCP reservation

The preferred method is to reserve the server PC's IP address in the office router.

1. Log in to the office router.
2. Find the DHCP reservation / Address Reservation section.
3. Locate the server PC using its MAC address.
4. Reserve an unused IP address.
5. Save the configuration.
6. Restart the network connection if required.
7. Verify the new address.

This avoids manually configuring a static IP inside Windows.

## 13.2 Verify the address

Run:

```powershell
Get-NetIPAddress -AddressFamily IPv4 |
    Where-Object {
        $_.IPAddress -notlike "127.*" -and
        $_.IPAddress -notlike "169.254.*"
    } |
    Select-Object InterfaceAlias, IPAddress
```

Record the final address.

## 13.3 Update configuration when the IP changes

If the server IP changes, review:

1. Caddy certificate SAN.
2. `APP_URL` in `.env`.
3. Employee application URL.
4. PWA installation URL.
5. Any IP-specific settings.

Generate a new certificate if the new IP is not included in the existing certificate.

---

# 14. Employee Mobile Access and PWA Installation

The employee phones must connect to the same office Wi-Fi/LAN as the server.

## 14.1 Application URL

Use:

```text
https://SERVER-LAN-IP:8443
```

Example:

```text
https://192.168.1.100:8443
```

Replace the example address with the actual reserved server IP.

## 14.2 Verify certificate trust

On an employee phone:

1. Confirm the phone is connected to the office Wi-Fi.
2. Confirm the public root CA is installed if using the mkcert certificate.
3. Open Chrome.
4. Enter the HTTPS application URL.
5. Verify there is no certificate warning.

Do not ask employees to bypass certificate warnings.

## 14.3 Verify PWA functionality

Test:

- Application opens successfully.
- Login works.
- Manifest loads.
- Application icon appears correctly.
- Install option is available.
- Application launches in standalone mode.
- QR scanner works.
- Attendance pages work.
- Production pages work for authorized roles.
- Offline page appears when the server cannot be reached.

The application should not expose authenticated API responses through service-worker caching.

## 14.4 Install the PWA

On supported Android browsers:

1. Open the application.
2. Open the browser menu.
3. Select Install app / Add to Home screen.
4. Complete installation.
5. Open the application from its home-screen icon.

Test the experience on the actual employee devices.

## 14.5 Test QR functionality

Use a test employee account.

Verify:

1. Active employee QR is displayed.
2. Inactive employees do not receive a usable QR.
3. QR scanning opens the expected flow.
4. The validation state is displayed.
5. Invalid or expired tokens show an appropriate error.
6. Authentication and permissions remain enforced.

---

# 15. Restart and Automatic Startup Testing

This is an important deployment acceptance test.

## 15.1 Restart Windows

1. Save all configuration.
2. Restart the server PC.
3. Log in using the designated Windows account.
4. Allow Herd and Task Scheduler to initialize.
5. Wait approximately 30–60 seconds.

## 15.2 Verify PHP availability

Open PowerShell:

```powershell
php -v
```

## 15.3 Verify Laravel and Caddy ports

```powershell
Get-NetTCPConnection -State Listen |
    Where-Object {
        $_.LocalPort -in 8080, 8443
    } |
    Select-Object LocalAddress, LocalPort, OwningProcess
```

Both ports should be listening when using the current configuration.

## 15.4 Verify the application

On the server PC, open:

```text
https://SERVER-LAN-IP:8443
```

On an employee phone, open the same URL while connected to office Wi-Fi.

## 15.5 Verify Task Scheduler

```powershell
Get-ScheduledTask -TaskName "Krishna Engineers Server" |
    Format-List TaskName, State
```

Check logs:

```powershell
Get-Content .\logs\startup.log -Tail 30
```

## 15.6 Test network disconnection

1. Open the application on a phone.
2. Disconnect the phone from office Wi-Fi.
3. Verify that the application cannot access the office server.
4. Verify that the PWA displays its intended offline experience.
5. Reconnect to office Wi-Fi.
6. Verify the application becomes available again.

The office application is LAN-only. It should not be accessible from the public internet.

---

# 16. Routine Maintenance

## 16.1 Start the application manually

From the project root:

```powershell
.\start-krishna-engineers.bat
```

## 16.2 Check server ports

```powershell
Get-NetTCPConnection -State Listen |
    Where-Object {
        $_.LocalPort -in 8080, 8443
    }
```

## 16.3 Check Laravel logs

```powershell
Get-Content .\storage\logs\laravel.log -Tail 50
```

## 16.4 Check startup logs

```powershell
Get-Content .\logs\startup.log -Tail 50
```

## 16.5 Check Caddy errors

```powershell
Get-Content .\logs\caddy-error.log -Tail 50
```

## 16.6 Clear Laravel caches after configuration changes

When environment/configuration changes are made:

```powershell
php artisan optimize:clear
php artisan optimize
```

Do not clear production caches unnecessarily during normal operation.

## 16.7 Application updates

Recommended update procedure:

1. Schedule a maintenance window.
2. Back up the database.
3. Back up the current application and `.env`.
4. Stop the existing Laravel and Caddy processes.
5. Deploy the approved release.
6. Install/update dependencies.
7. Build frontend assets.
8. Run reviewed database migrations.
9. Rebuild Laravel caches.
10. Start the application.
11. Verify employee access, attendance, production, and other important functions.

Do not replace the `.env` file with the development version during updates.

---

# 17. Troubleshooting

## 17.1 PHP command not found

Error:

```text
PHP not found in PATH
```

Check:

```powershell
Get-Command php
```

Possible solution:

- Start Herd.
- Verify PHP 8.4 is installed.
- Verify Herd PHP is in the Windows user's PATH.
- Open a new PowerShell window.
- Test `php -v` again.

## 17.2 Caddy command not found

Error:

```text
Caddy not found in PATH
```

Check:

```powershell
Test-Path C:\Tools\Caddy\caddy.exe
```

Then:

```powershell
Get-Command caddy
```

Verify that `C:\Tools\Caddy` is included in the system PATH.

## 17.3 Port 8080 already in use

Run:

```powershell
Get-NetTCPConnection -State Listen -LocalPort 8080 |
    Select-Object LocalAddress, LocalPort, OwningProcess
```

Identify the process:

```powershell
Get-Process -Id PROCESS_ID
```

Replace `PROCESS_ID` with the actual process ID.

Do not terminate an unknown process without checking what it does.

## 17.4 Port 8443 already in use

Run:

```powershell
Get-NetTCPConnection -State Listen -LocalPort 8443 |
    Select-Object LocalAddress, LocalPort, OwningProcess
```

Check whether another Caddy instance is already running.

Do not start a second Caddy instance on the same port.

## 17.5 HTTPS certificate error

Check:

- Certificate file exists.
- Private key file exists.
- Certificate contains the server's current IP address.
- Caddyfile points to the correct certificate paths.
- Public root CA is trusted on the employee device.
- Phone date and time are correct.

Validate:

```powershell
caddy validate --config Caddyfile
```

## 17.6 Caddy starts but application does not open

Check Laravel:

```powershell
Get-NetTCPConnection -State Listen -LocalPort 8080
```

Check Laravel errors:

```powershell
Get-Content .\logs\laravel-error.log -Tail 50
```

Check Caddy errors:

```powershell
Get-Content .\logs\caddy-error.log -Tail 50
```

Also verify the reverse-proxy destination in the Caddyfile.

## 17.7 Application works on PC but not on phones

Check:

1. Phone and server are on the same office LAN.
2. Server IP is correct.
3. Caddy listens on port 8443.
4. Windows Firewall allows TCP 8443 from the local subnet.
5. Office router does not isolate wireless clients.
6. Certificate trust is correctly configured.
7. No guest Wi-Fi restrictions prevent device-to-device communication.

## 17.8 Application does not start after Windows login

Check:

1. Herd starts correctly.
2. PHP works in a new PowerShell window.
3. Caddy is available in PATH.
4. Task Scheduler task is enabled.
5. Correct Windows account is selected.
6. BAT file path is correct.
7. Task Scheduler's Last Run Result.
8. Startup log and error logs.

---

# 18. Deployment Security Checklist

Before handing over the application, verify:

- [ ] `APP_ENV=production`
- [ ] `APP_DEBUG=false`
- [ ] Production `.env` configured.
- [ ] Database credentials secured.
- [ ] Application key preserved.
- [ ] HTTPS enabled.
- [ ] Correct certificate generated for the LAN IP.
- [ ] Certificate private key protected.
- [ ] Root CA private key not distributed.
- [ ] MySQL not accessible from employee phones.
- [ ] Port 8080 not exposed through an inbound firewall allow rule.
- [ ] Port 8443 restricted to the office LAN.
- [ ] No public router port forwarding configured.
- [ ] Herd PHP 8.4 working.
- [ ] Caddy working.
- [ ] Windows Task Scheduler configured.
- [ ] Automatic startup tested after reboot.
- [ ] Employee mobile access tested.
- [ ] PWA installation tested.
- [ ] QR scanner tested.
- [ ] Database backup procedure established.
- [ ] Logs checked.
- [ ] Existing sensitive data protected.

---

# 19. Final Deployment Information

Complete this table during client-PC installation.

| Item | Actual client configuration |
|---|---|
| Windows edition | To be recorded |
| Windows account | To be recorded |
| Computer name | To be recorded |
| Project directory | To be recorded |
| Herd installation | To be recorded |
| PHP version | To be recorded |
| Caddy executable | `C:\Tools\Caddy\caddy.exe` |
| mkcert executable | `C:\Tools\mkcert\mkcert.exe` |
| Laravel port | `8080` |
| Caddy port | `8443` |
| MySQL service | To be recorded |
| MySQL database | To be recorded |
| Server LAN IP | To be recorded |
| Application URL | To be recorded |
| Caddyfile location | Project root |
| Startup BAT | `start-krishna-engineers.bat` |
| Task Scheduler task | `Krishna Engineers Server` |
| Certificate expiry | To be recorded |
| Deployment date | To be recorded |

---

# 20. Final Architecture and Operational Summary

After successful deployment, the following process should happen:

1. Windows starts.
2. The designated Windows user logs in.
3. Laravel Herd starts.
4. Windows Task Scheduler runs `start-krishna-engineers.bat`.
5. The BAT file starts Laravel in the background.
6. The BAT file starts Caddy in the background.
7. Caddy listens on HTTPS port `8443`.
8. Caddy forwards requests to Laravel on port `8080`.
9. Laravel communicates with the local MySQL database.
10. Employee phones access the application over office Wi-Fi.

**Employee application URL:**

```text
https://SERVER-LAN-IP:8443
```

**Manual startup command:**

```powershell
.\start-krishna-engineers.bat
```

**Scheduled task name:**

```text
Krishna Engineers Server
```

**Startup log directory:**

```text
PROJECT_ROOT\logs
```

The deployment is complete only after a full Windows restart test and successful employee-phone access test.

---

# 21. Instructions for Continuing This Project with AI

The following prompt can be reused when continuing deployment work in a future conversation.

## Project context

We are deploying the Krishna Engineers Laravel application on a client's Windows PC.

Current development environment:

- Laravel 13.
- Laravel Herd.
- PHP 8.4.
- Inertia.js + Vue.
- shadcn-vue.
- Tailwind CSS.
- MySQL.
- PWA for employee phones.
- Local development URL: `http://krishna-engineers.test`.
- Laravel LAN server: `php artisan serve --host=0.0.0.0 --port=8080`.
- Caddy HTTPS port: `8443`.
- Employee access through the office LAN.
- Caddy reverse-proxies to Laravel.
- Windows Task Scheduler starts the application after login.
- Startup file: `start-krishna-engineers.bat`.

## Working rules

1. Do not make assumptions about the client's PC.
2. Ask for actual command output before suggesting machine-specific configuration changes.
3. Provide PowerShell commands compatible with Windows PowerShell 5.1 unless a newer version is explicitly required.
4. Give installation and configuration steps one at a time when working interactively.
5. Do not change existing MySQL configuration without inspecting it first.
6. Do not expose the application or database to the public internet.
7. Do not replace Herd with another PHP runtime without a confirmed reason.
8. Preserve the existing Laravel application architecture.
9. Keep the project deployment path configurable.
10. Verify every configuration change before moving to the next step.
11. Treat the certificate authority private key as sensitive.
12. Distinguish between the development laptop configuration and the actual client-PC configuration.

## Current deployment progress

The following still needs to be verified on the client PC:

- Windows configuration.
- Herd installation and PHP 8.4.
- Composer and Node.js.
- MySQL installation and database.
- Caddy installation.
- mkcert installation and certificate generation.
- Application deployment and `.env`.
- Caddyfile.
- Startup BAT file.
- Windows Task Scheduler.
- Windows Firewall.
- Stable LAN IP.
- Employee mobile HTTPS access.
- PWA installation.
- Full reboot testing.

**Start by asking which deployment step has been completed and requesting the actual PowerShell output needed for the next step. Do not repeat completed work or assume the client PC matches the development laptop.**
