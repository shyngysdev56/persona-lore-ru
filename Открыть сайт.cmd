@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 goto nonode
node scripts\open.ts
pause
exit /b
:nonode
echo Node.js 22.23.4 or newer is required: https://nodejs.org
pause
