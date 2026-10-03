@echo off
title ApnaCareerAI Expo Tunnel Launcher
cls
echo ========================================================
echo       ApnaCareerAI - Expo Tunnel Launcher
echo ========================================================
echo.
echo [1/2] Freeing port 8081 and stopping stale processes...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":8081" ^| findstr "LISTENING"') do (
    taskkill /f /pid %%a >nul 2>&1
)

echo [2/2] Launching Expo in Tunnel Mode (Connecting ngrok)...
echo.
call npx expo start -c --tunnel

pause
