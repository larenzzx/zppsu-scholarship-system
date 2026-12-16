@echo off
rem Starts the ZPPSU Scholarship System: the server (port 5000) and the website (port 5173),
rem each in its own window. Close both windows (or press Ctrl+C in them) to stop the system.
rem First-time setup comes first: see LOCAL_SETUP_GUIDE.md.
cd /d "%~dp0"
if not exist "server\.env" (
  echo server\.env is missing. Follow Part 3 of LOCAL_SETUP_GUIDE.md first.
  pause
  exit /b 1
)
start "ZPPSU server (keep open)" cmd /k "cd /d "%~dp0server" && npm run dev"
start "ZPPSU website (keep open)" cmd /k "cd /d "%~dp0client" && npm run dev"
echo Starting... the website opens in your browser in a few seconds.
timeout /t 10 /nobreak >nul
start "" http://localhost:5173
