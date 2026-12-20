@echo off
setlocal
cd /d "%~dp0"
where ollama >nul 2>nul || goto :missing
if exist ".venv\Scripts\python.exe" goto :install
where py >nul 2>nul
if errorlevel 1 (
  python -m venv .venv
) else (
  py -3 -m venv .venv
)
if errorlevel 1 goto :missing
:install
set "MM_PYTHON=%CD%\.venv\Scripts\python.exe"
"%MM_PYTHON%" -m pip install -r requirements-strands.txt || goto :failed
if not defined OLLAMA_MODEL set "OLLAMA_MODEL=qwen2.5:0.5b"
ollama pull "%OLLAMA_MODEL%" || goto :failed
node check-strands.cjs || goto :failed
echo Select AI planner and choose Strands + Ollama in Interpreter.
call start.cmd
exit /b
:missing
echo Install Python 3.12 and Ollama for Windows. Open Ollama and restart PowerShell.
:failed
echo Setup stopped. Check the error above. No seating changes were saved.
pause
exit /b 1
