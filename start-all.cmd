@echo off
title MiyxMoto Shop Launcher
set "PATH=%LOCALAPPDATA%\Programs\nodejs;%PATH%"
cd /d "%~dp0"

echo Starting MiyxMoto Shop Backend API (Port 4000)...
start "MiyxMoto Backend API" cmd /k "set PATH=%LOCALAPPDATA%\Programs\nodejs;%PATH% && npm run dev:api"

timeout /t 3 /nobreak >nul

echo Starting MiyxMoto Website & Admin Dashboard (Port 3000)...
start "MiyxMoto Website & Admin" cmd /k "set PATH=%LOCALAPPDATA%\Programs\nodejs;%PATH% && npm run dev:web"

timeout /t 4 /nobreak >nul

echo Opening MiyxMoto Shop in your browser...
start http://localhost:3000
echo.
echo Both servers are starting!
echo - Customer Storefront: http://localhost:3000
echo - Admin Web Dashboard: http://localhost:3000/admin
echo - Admin Login: admin@miyxmoto.shop / MiyxMoto2026!
pause
