@echo off
title Install or update EVE Industry Desk
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 goto :nonode

echo Installing build tools (first time takes a few minutes)...
call npm install
if errorlevel 1 goto :fail

:build
echo.
echo Building the installer...
call npm run build:installer
if errorlevel 1 goto :fail

echo.
echo Closing EVE Industry Desk if it is running...
taskkill /IM "EVE Industry Desk.exe" /F >nul 2>nul
timeout /t 2 /nobreak >nul

echo Installing...
start "" /wait "%~dp0release\EVE-Industry-Desk-Setup.exe" /S --force-run
if errorlevel 1 goto :fail

echo.
echo Done. EVE Industry Desk is installed and starting. Your pilots, saved jobs and settings are kept.
echo Use the desktop or Start menu shortcut from now on.
timeout /t 6
exit /b 0

:nonode
echo Node.js is not installed.
echo Install the LTS version from https://nodejs.org then run this file again.
start "" https://nodejs.org
pause
exit /b 1

:fail
echo.
echo Something went wrong. See the messages above.
pause
exit /b 1
