@echo off
cd /d "%~dp0"
if not exist node_modules\@aws-lambda-powertools\metrics call npm ci --ignore-scripts
if errorlevel 1 exit /b 1
start "" /b powershell.exe -NoProfile -Command "Start-Sleep -Seconds 2; Start-Process 'http://127.0.0.1:5173/events'"
node serve.cjs
pause
