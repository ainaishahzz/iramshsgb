@echo off
cd /d "%~dp0"
title IRAMS - Hospital Sungai Buloh (Local Dev Server)

echo ==================================================
echo   IRAMS - IT Request and Management System (HSgB)
echo ==================================================
echo.

if not exist "node_modules\" (
    echo Installing dependencies...
    call npm install
    if errorlevel 1 (
        echo Failed to install dependencies.
        pause
        exit /b 1
    )
)

echo Starting Next.js development server at http://localhost:3000 ...
echo Press Ctrl+C in this window to stop the server.
echo.

start "" cmd /c "timeout /t 3 /nobreak >nul && start http://localhost:3000"
call npm run dev
pause
