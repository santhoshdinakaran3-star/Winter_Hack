@echo off
cd /d "%~dp0"
call npm ci --ignore-scripts && call npm test && node deploy.cjs
pause
