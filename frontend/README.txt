Зворыкинские чтения — тестовый UI (React + Vite)

Требования: Node.js 18+ (в комплекте идёт npm).

Установка Node.js на Windows (если команда npm не находится):
  winget install OpenJS.NodeJS.LTS --accept-package-agreements --accept-source-agreements
  либо установщик с https://nodejs.org/ (вариант LTS).

После установки обязательно закройте и снова откройте терминал и Cursor — иначе PATH не обновится
и PowerShell по-прежнему не увидит npm.

Если npm есть, а при npm install падает esbuild с текстом «node is not recognized» — в сессии PowerShell выполните:
  $env:PATH = "C:\Program Files\nodejs;" + $env:PATH
  затем снова npm install

Запуск в режиме разработки:
  cd frontend
  npm install
  npm run dev

Откройте http://localhost:5173 — запросы к API проксируются на http://localhost:8080 (см. vite.config.js).

Сначала запустите Spring Boot бэкенд на порту 8080.

Переменная окружения (опционально):
  VITE_API_BASE=http://localhost:8080
Используется, если открываете собранный фронт без прокси Vite.

Сборка:
  npm run build
  npm run preview
