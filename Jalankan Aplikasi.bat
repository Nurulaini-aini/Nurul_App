@echo off
rem Menjalankan Aplikasi Keuangan Personal (Next.js + Supabase)
rem Klik dua kali file ini, lalu buka http://localhost:3000
cd /d "%~dp0keuangan"
if not exist package.json (
  echo Folder keuangan tidak ditemukan. Letakkan file ini di folder yang sama dengan folder "keuangan".
  pause
  exit /b 1
)
echo ============================================
echo   Aplikasi Keuangan Personal
echo   Buka browser di: http://localhost:3000
echo   Berhenti: tekan Ctrl+C di jendela ini
echo ============================================
npm run dev
pause
