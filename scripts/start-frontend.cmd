@echo off
set "PATH=C:\Program Files\nodejs;%PATH%"
cd /d "%~dp0..\frontend"
if not exist "node_modules" (
  echo Сначала: npm install
  call npm install
)
echo Запуск Vite на http://localhost:5173
echo Остановка: Ctrl+C
call npm run dev
