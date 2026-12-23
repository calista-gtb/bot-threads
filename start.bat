@echo off
title Bot Threads - Launcher

echo.
echo  =========================================
echo   BOT THREADS - Starting Services...
echo  =========================================
echo.

REM ── Cek MySQL (port 3306) ─────────────────────────────────────────────────
echo [1/3] Memeriksa MySQL...
netstat -ano | findstr ":3306" >nul 2>&1
if %errorlevel% NEQ 0 (
    echo.
    echo  [!] WARNING: MySQL tidak terdeteksi di port 3306.
    echo      Pastikan MySQL sudah berjalan sebelum melanjutkan.
    echo      Tekan sembarang tombol untuk tetap lanjutkan, atau
    echo      tutup window ini dan jalankan MySQL terlebih dahulu.
    echo.
    pause
)

REM ── Jalankan Backend ─────────────────────────────────────────────────────
echo [2/3] Menjalankan Backend (FastAPI port 8000)...
start "Bot Threads - Backend" cmd /k "cd /d %~dp0backend && venv\Scripts\uvicorn.exe app.main:app --reload --port 8000"

REM Tunggu 3 detik agar backend sempat startup sebelum frontend dijalankan
timeout /t 3 /nobreak >nul

REM ── Jalankan Frontend ────────────────────────────────────────────────────
echo [3/3] Menjalankan Frontend (React + Vite port 5173)...
start "Bot Threads - Frontend" cmd /k "cd /d %~dp0frontend && npm run dev"

REM ── Selesai ──────────────────────────────────────────────────────────────
echo.
echo  =========================================
echo   Semua service sedang berjalan!
echo  =========================================
echo.
echo   Frontend  : http://localhost:5173
echo   Backend   : http://localhost:8000
echo   API Docs  : http://localhost:8000/docs
echo.
echo  Tutup window Backend dan Frontend untuk menghentikan.
echo.
pause
