@echo off
setlocal
cd /d "%~dp0electron"

if not exist "node_modules\electron\dist\electron.exe" (
  echo [ERROR] Electron not found. Run "npm install" in the electron folder first.
  echo.
  pause
  exit /b 1
)

set "URL="
for /f "usebackq delims=" %%U in (`powershell -NoProfile -ExecutionPolicy Bypass -Command "$p=Join-Path $env:USERPROFILE '.memodesk\app.json'; if(Test-Path $p){ (Get-Content $p -Raw | ConvertFrom-Json).memoq_url }"`) do set "URL=%%U"
if not defined URL (
  echo [ERROR] No saved server address. Open Serapi once and connect first.
  echo.
  pause
  exit /b 1
)

set "SESS=%LOCALAPPDATA%\Serapi\diag-session"
set "LOG=%~dp0login-net-clean.log"
if exist "%SESS%" rd /s /q "%SESS%"
if exist "%LOG%" del "%LOG%" >nul 2>nul

echo ==========================================================
echo   Serapi CLEAN-ROOM login test - Electron 45.5.0
echo ==========================================================
echo   Fresh browser profile: no saved cookies, no cache.
echo   The memoQ login page opens directly - try to log in.
echo   Your normal profile and cookie snapshot are NOT touched.
echo   Log: %LOG%
echo ==========================================================
echo.

set "ELECTRON_RUN_AS_NODE="
set "SERAPI_ENGINE_URL=%URL%"
set "SERAPI_ENGINE_SHOW=1"
set "SERAPI_ISOLATED_PROFILE=1"
set "SERAPI_SESSION_DIR=%SESS%"
set "SERAPI_NET_LOG=%LOG%"

"node_modules\electron\dist\electron.exe" . --no-sandbox
set "CODE=%ERRORLEVEL%"

echo.
echo Serapi exited (code %CODE%).
echo Log file: %LOG%
pause
