@echo off
setlocal
cd /d "%~dp0"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0start-all.ps1" %*
if errorlevel 1 (
  echo.
  echo Khong the khoi dong du an. Kiem tra thong bao o tren.
  pause
)
endlocal
