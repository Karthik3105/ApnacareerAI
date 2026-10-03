@echo off
title ApnaCareerAI Expo Launcher
cls
echo ========================================================
echo       ApnaCareerAI - Mobile Dev Server Launcher
echo ========================================================
echo.
echo [1/2] Freeing port 8081 and configuring USB ADB bridge...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":8081" ^| findstr "LISTENING"') do (
    taskkill /f /pid %%a >nul 2>&1
)
adb reverse tcp:8081 tcp:8081 >nul 2>&1

echo [2/2] Launching Fast Local Dev Server...
echo.
echo ========================================================
echo  Scan the QR code below with your Expo Go app:
echo ========================================================
echo.
call npx expo start -c

pause
