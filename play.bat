@echo off
setlocal
cd /d "%~dp0"
title Helios: Medley

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js was not found.
  echo Install Node.js from https://nodejs.org and run play.bat again.
  pause
  exit /b 1
)

if not exist "node_modules\vite\bin\vite.js" (
  echo First run: installing packages. This takes a minute...
  call npm install
  if errorlevel 1 goto fail
)

echo Building Helios: Medley...
call npm run build
if errorlevel 1 goto fail

echo Starting the game server at http://127.0.0.1:4173
start "Helios Medley server" /min /d "%~dp0" cmd /c node node_modules\vite\bin\vite.js preview --host 127.0.0.1 --port 4173 --strictPort
timeout /t 3 /nobreak >nul
start "" "http://127.0.0.1:4173/"

echo.
echo The home page is open in your browser: http://127.0.0.1:4173/
echo Press Play Game to start.
echo Keep the small "Helios Medley server" window open while you play.
echo Close that window to stop the server.
timeout /t 5 /nobreak >nul
exit /b 0

:fail
echo.
echo Something went wrong. Check that Node.js version 18 or newer is installed.
pause
exit /b 1
