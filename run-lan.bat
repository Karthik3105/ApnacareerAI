@echo off
title ApnaCareerAI Expo Launcher (LAN)
cls
echo ========================================================
echo       ApnaCareerAI - Local Wi-Fi (LAN) Launcher
echo ========================================================
echo.
echo [1/2] Freeing port 8081...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":8081" ^| findstr "LISTENING"') do (
    taskkill /f /pid %%a >nul 2>&1
)

echo [2/2] Starting Expo on LAN...
echo.
npx expo start -c --host lan

pause
