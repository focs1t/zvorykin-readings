# Зворыкинские чтения

Монорепозиторий: **backend** (Spring Boot) и **frontend** (React + Vite).

| Каталог | Описание |
|--------|----------|
| [`uploads/`](uploads/) | Файлы работ (PDF и т.д.): по умолчанию backend пишет сюда при запуске из `backend/` (`../uploads`). См. [backend/README.md](backend/README.md). |
| [`backend/`](backend/) | REST API, PostgreSQL, Flyway, JWT. Подробности — [backend/README.md](backend/README.md). |
| [`frontend/`](frontend/) | SPA, прокси на API в dev. Подробности — [frontend/README.md](frontend/README.md). |
| [`scripts/`](scripts/) | `start-backend.cmd`, `start-frontend.cmd` — быстрый запуск из Windows (нужны установленные Java, Maven, Node.js — см. ниже). |

---

## Что нужно установить на компьютер

Ниже — минимум для **локального запуска** backend и frontend вместе. Версии ориентировочные; точные требования см. в README соответствующей части.

### Обязательно для backend

| Программа | Зачем | Где взять |
|-----------|--------|-----------|
| **JDK 17** | компиляция и запуск Spring Boot | [Adoptium Temurin 17](https://adoptium.net/) или [Oracle JDK 17](https://www.oracle.com/java/technologies/downloads/#java17) |
| **Apache Maven 3.9+** | сборка `pom.xml` (в репозитории нет `mvnw`) | [maven.apache.org/download](https://maven.apache.org/download.cgi) |
| **PostgreSQL 15+** | база данных приложения | [postgresql.org/download](https://www.postgresql.org/download/) |

После установки в терминале должны работовать команды `java -version` (17.x), `mvn -version`, а сервер PostgreSQL — принимать подключения (по умолчанию порт **5432**).

### Обязательно для frontend

| Программа | Зачем | Где взять |
|-----------|--------|-----------|
| **Node.js 18+** (LTS) | `npm install`, Vite, сборка React | [nodejs.org](https://nodejs.org/) или через **winget**: `winget install OpenJS.NodeJS.LTS` |

Проверка: `node -v` и `npm -v`.

### Необязательно, но удобно

- **Git** — клонирование репозитория: [git-scm.com](https://git-scm.com/downloads).
- **IDE** — IntelliJ IDEA / Cursor / VS Code для Java и JavaScript.
- **Клиент PostgreSQL** — pgAdmin, DBeaver и т.п. для просмотра БД.

### Порядок первого запуска

1. Создать БД в PostgreSQL (имя и пользователь — в [backend/README.md](backend/README.md), раздел про БД и переменные окружения).
2. Запустить **backend** на порту **8080** (из каталога `backend` или `mvn -f backend/pom.xml spring-boot:run` из корня репозитория).
3. В каталоге `frontend` выполнить `npm install`, затем `npm run dev` и открыть **http://localhost:5173** (Vite проксирует `/api` на 8080).

Подробные команды, переменные окружения и описание API — в [backend/README.md](backend/README.md) и [frontend/README.md](frontend/README.md).
