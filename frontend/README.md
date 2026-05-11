# Зворыкинские чтения — веб-интерфейс

React 18 + Vite 5, маршрутизация React Router. Каталог **`frontend`** в монорепозитории `zvorykin-readings`; API — в [`../backend/README.md`](../backend/README.md).

## Что нужно установить

| Компонент | Зачем | Где скачать |
|-----------|--------|-------------|
| **Node.js 18+** (LTS) | среда выполнения и **npm** для зависимостей и Vite | [nodejs.org — LTS](https://nodejs.org/) |

После установки в терминале должны работать `node -v` (v18 или выше) и `npm -v`. Отдельно Java, Maven или PostgreSQL для **этого** каталога не нужны — они нужны только для [backend](../backend/README.md).

### Windows: если `npm` не находится

```text
winget install OpenJS.NodeJS.LTS --accept-package-agreements --accept-source-agreements
```

либо установщик LTS с [nodejs.org](https://nodejs.org/).

После установки перезапустите терминал и Cursor, чтобы обновился `PATH`.

Если при `npm install` падает esbuild с текстом «node is not recognized»:

```powershell
$env:PATH = "C:\Program Files\nodejs;" + $env:PATH
```

затем снова `npm install`.

## Разработка

Из **этого каталога** (`frontend`):

```bash
npm install
npm run dev
```

Откройте [http://localhost:5173](http://localhost:5173). Запросы к `/api` проксируются на [http://localhost:8080](http://localhost:8080) (см. `vite.config.js`).

Сначала запустите backend на порту **8080** (из `../backend` или `scripts/start-backend.cmd`).

## Переменные окружения

| Переменная | Назначение |
|------------|------------|
| `VITE_API_BASE` | Базовый URL API (например `http://localhost:8080`), если открываете **собранный** фронт без прокси Vite. В dev обычно не нужна. |

## Сборка

```bash
npm run build
npm run preview
```
