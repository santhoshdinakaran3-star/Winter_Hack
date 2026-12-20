@echo off
cd /d "%~dp0"
where ollama >nul 2>nul
if errorlevel 1 (
echo Install and open Ollama for Windows from https://ollama.com/download/windows and run this file again.
pause
exit /b 1
)
if not defined OLLAMA_MODEL set OLLAMA_MODEL=qwen2.5:3b
echo Downloading or updating %OLLAMA_MODEL% with Ollama.
ollama pull "%OLLAMA_MODEL%"
if errorlevel 1 (
echo Open the Ollama app and verify your connection, then retry.
pause
exit /b 1
)
node live.cjs
pause
