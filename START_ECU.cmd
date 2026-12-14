@echo off
setlocal
cd /d "%~dp0"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0start-all.ps1" -Target ECU %*
if errorlevel 1 (
  echo.
  echo ECU khong the khoi dong. Kiem tra thong bao o tren.
  pause
)
endlocal
