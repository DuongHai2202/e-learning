@echo off
setlocal
cd /d "%~dp0"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0start-all.ps1" -Target EEL %*
if errorlevel 1 (
  echo.
  echo EEL khong the khoi dong. Kiem tra thong bao o tren.
  pause
)
endlocal
