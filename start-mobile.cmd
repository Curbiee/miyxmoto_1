@echo off
title MiyxMoto Admin Mobile App (Expo)
set "PATH=%LOCALAPPDATA%\Programs\nodejs;%PATH%"
cd /d "%~dp0"

echo Starting Expo for MiyxMoto Admin Mobile App...
echo Scan the QR code with the Expo Go app on your Android/iPhone.
echo.
npm run dev:mobile
pause
