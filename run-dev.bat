@echo off
title EVE Industry Desk (dev)
cd /d "%~dp0"
if not exist node_modules call npm install
call npm start
