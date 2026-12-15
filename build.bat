@echo off
title Build EVE Industry Desk
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 goto :nonode

if exist node_modules goto :build
echo Installing build tools. First time only, this takes a few minutes...
call npm install
if errorlevel 1 goto :fail

:build
echo.
echo Building EVE Industry Desk.exe ...
call npm run build
if errorlevel 1 goto :fail
if /i "%~1"=="installer" call npm run build:installer
if errorlevel 1 goto :fail
echo.
echo Done. Your app is in the "release" folder.
start "" explorer "%~dp0release"
pause
exit /b 0

:nonode
echo Node.js is not installed.
echo Install the LTS version from https://nodejs.org then run this file again.
start "" https://nodejs.org
pause
exit /b 1

:fail
echo.
echo The build failed. See the messages above.
pause
exit /b 1
