@echo off
setlocal
cd /d "%~dp0electron"

if not exist "node_modules\electron\dist\electron.exe" (
  echo [ERROR] Electron not found: node_modules\electron\dist\electron.exe
  echo Run "npm install" in the electron folder first.
  echo.
  pause
  exit /b 1
)

set "VER=unknown"
if exist "node_modules\electron\dist\version" set /p VER=<"node_modules\electron\dist\version"

echo ==========================================================
echo   Serapi DEV build (latest source) - Electron %VER%
echo ==========================================================
echo   Keep this window open. Closing it quits Serapi.
echo   If the window closes at once, another Serapi is already
echo   running: quit it from the tray icon first.
echo   Quit Serapi: tray icon - right click - Exit
echo ==========================================================
echo.

rem Some shells export ELECTRON_RUN_AS_NODE=1; electron would then run as
rem plain node and die with "app.getPath". The packaged launcher clears it.
set "ELECTRON_RUN_AS_NODE="

"node_modules\electron\dist\electron.exe" . --no-sandbox
set "CODE=%ERRORLEVEL%"

echo.
echo Serapi exited (code %CODE%).
pause
