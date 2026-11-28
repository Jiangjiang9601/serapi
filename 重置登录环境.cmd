@echo off
setlocal
cd /d "%~dp0"

echo ==========================================================
echo   Serapi - reset local browser session
echo ==========================================================
echo   This clears ONLY local browser state: cookies, cache,
echo   service workers and the saved cookie snapshot.
echo   Your server address, settings and memoQ account are kept.
echo   You will need to log in to memoQ once more.
echo ==========================================================
echo.

tasklist /FI "IMAGENAME eq electron.exe" 2>nul | find /I "electron.exe" >nul
if not errorlevel 1 (
  echo [STOP] Serapi is still running.
  echo        Quit it first: tray icon at the bottom-right ^(maybe under ^^) -
  echo        right click - Exit. If you cannot find the icon, use Task Manager
  echo        and end all "electron" tasks.
  echo.
  pause
  exit /b 1
)
tasklist /FI "IMAGENAME eq Serapi.exe" 2>nul | find /I "Serapi.exe" >nul
if not errorlevel 1 (
  echo [STOP] The packaged Serapi is still running. Quit it from the tray first.
  echo.
  pause
  exit /b 1
)

echo Clearing...
if exist "%LOCALAPPDATA%\Serapi" rd /s /q "%LOCALAPPDATA%\Serapi"
if exist "%~dp0electron\node_modules\electron\dist\SerapiSession" rd /s /q "%~dp0electron\node_modules\electron\dist\SerapiSession"
if exist "%~dp0electron\dist\win-unpacked\SerapiSession" rd /s /q "%~dp0electron\dist\win-unpacked\SerapiSession"
if exist "%USERPROFILE%\Documents\Serapi\cookies.json" del /q "%USERPROFILE%\Documents\Serapi\cookies.json"
if exist "%USERPROFILE%\.serapi\cookies.json" del /q "%USERPROFILE%\.serapi\cookies.json"
if exist "%~dp0electron\node_modules\electron\dist\serapi-cookies.json" del /q "%~dp0electron\node_modules\electron\dist\serapi-cookies.json"
if exist "%TEMP%\serapi-cookies.json" del /q "%TEMP%\serapi-cookies.json"
echo Done.
echo.

if not exist "%~dp0electron\node_modules\electron\dist\electron.exe" (
  echo [ERROR] Electron not found. Run "npm install" in the electron folder first.
  echo.
  pause
  exit /b 1
)

set "URL="
for /f "usebackq delims=" %%U in (`powershell -NoProfile -ExecutionPolicy Bypass -Command "$p=Join-Path $env:USERPROFILE '.memodesk\app.json'; if(Test-Path $p){ (Get-Content $p -Raw | ConvertFrom-Json).memoq_url }"`) do set "URL=%%U"

echo Starting Serapi (latest source) with a clean session...
echo   Log in to memoQ once; the login will then be remembered.
echo.

cd /d "%~dp0electron"
set "ELECTRON_RUN_AS_NODE="
if defined URL (
  set "SERAPI_ENGINE_URL=%URL%"
  set "SERAPI_ENGINE_SHOW=1"
)

"node_modules\electron\dist\electron.exe" . --no-sandbox
set "CODE=%ERRORLEVEL%"

echo.
echo Serapi exited (code %CODE%).
pause
