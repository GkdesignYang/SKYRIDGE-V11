@echo off
cd /d "%~dp0"
py -3 -c "import sys; sys.exit(sys.version_info < (3, 7))" >nul 2>&1
if not errorlevel 1 (
  py -3 start-local.py
  if errorlevel 1 pause
  exit /b
)
python -c "import sys; sys.exit(sys.version_info < (3, 7))" >nul 2>&1
if not errorlevel 1 (
  python start-local.py
  if errorlevel 1 pause
  exit /b
)
echo Python 3.7 or newer is required for this local launcher.
echo Install Python 3 or open the GitHub Pages version in your browser.
pause
exit /b 1
