@echo off
setlocal
cd /d "%~dp0electron"

if not exist "node_modules\electron\dist\electron.exe" (
  echo [ERROR] Electron not found. Run "npm install" in the electron folder first.
  echo.
  pause
  exit /b 1
)

set "VER=unknown"
if exist "node_modules\electron\dist\version" set /p VER=<"node_modules\electron\dist\version"

set "LOG=%~dp0login-net.log"
if exist "%LOG%" del "%LOG%" >nul 2>nul

echo ==========================================================
echo   Serapi login diagnosis - Electron %VER%
echo ==========================================================
echo   1. Try to log in to memoQ once in the window that opens.
echo   2. Come back to this window and press any key to close.
echo   3. The request log is: %LOG%
echo      (hosts masked, query strings and GUIDs redacted)
echo   Keep this window open while Serapi runs.
echo ==========================================================
echo.

set "ELECTRON_RUN_AS_NODE="
set "SERAPI_NET_LOG=%LOG%"

"node_modules\electron\dist\electron.exe" . --no-sandbox
set "CODE=%ERRORLEVEL%"

echo.
echo Serapi exited (code %CODE%).
echo Log file: %LOG%
pause
