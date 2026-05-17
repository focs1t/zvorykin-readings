# Зворыкинские чтения — Backend API

REST API на Spring Boot 3 для системы управления научными работами конференции.

Этот каталог — **backend** монорепозитория `zvorykin-readings`. Веб-интерфейс (React + Vite) лежит рядом: [`../frontend/README.md`](../frontend/README.md).

---

## Технологический стек

| Слой | Технология |
|---|---|
| Язык | Java 17 |
| Фреймворк | Spring Boot 3.2 |
| Безопасность | Spring Security + JWT (jjwt) |
| Хранилище данных | PostgreSQL 15 |
| Миграции БД | Flyway |
| ORM | Spring Data JPA / Hibernate |
| Валидация | Jakarta Validation |
| Email | Spring Mail (SMTP) |
| Документация | Springdoc OpenAPI (Swagger UI) |
| Сборка | Maven |

---

## Роли пользователей

### AUTHOR (Автор)
- Регистрация самостоятельно через `/api/auth/register`
- Создание работы, выбор направления
- Загрузка файла (PDF, до 20 МБ)
- Отправка работы на проверку
- Просмотр статуса своих работ
- Повторная подача после запроса правок

### REVIEWER (Рецензент)
- Создаётся только администратором
- Закреплён за одним или несколькими направлениями
- Берёт работу в проверку (`SUBMITTED → UNDER_REVIEW`)
- Выносит решение: `APPROVED` / `REVISION_REQUIRED` / `REJECTED`
- Оставляет комментарий при отклонении/запросе правок
- Выписывает тезисы из работ

### ADMIN (Администратор)
- Создаётся через миграцию `V2__seed_data.sql`
- Просматривает все работы по всем направлениям
- Управляет пользователями (создание рецензентов, удаление, блокировка)
- Управляет направлениями и назначает рецензентов
- Полные права на работы (просмотр, удаление)
- Выписывает тезисы из любой работы

---

## Статусы работы

```
DRAFT  →  SUBMITTED  →  UNDER_REVIEW  →  APPROVED
                                      →  REVISION_REQUIRED  →  SUBMITTED (повторно)
                                      →  REJECTED
```

---

## Быстрый старт

### 1. Что скачать и установить

Перед клонированием репозитория или распаковкой архива установите инструменты (официальные установщики подходят для Windows и Linux).

| Компонент | Минимальная версия | Назначение | Ссылка для загрузки |
|-----------|-------------------|------------|---------------------|
| **JDK** | **17** | запуск Spring Boot и `mvn` | [Eclipse Temurin 17 (LTS)](https://adoptium.net/temurin/releases/?version=17) |
| **Apache Maven** | **3.9+** | сборка проекта (`pom.xml`); обёртки `mvnw` в репозитории нет | [Apache Maven](https://maven.apache.org/download.cgi) |
| **PostgreSQL** | **15+** | хранение данных, миграции Flyway | [PostgreSQL Downloads](https://www.postgresql.org/download/) |

Проверка в терминале:

```bash
java -version   # должна быть 17.x
mvn -version     # Maven 3.9+
psql --version   # клиент PostgreSQL (сервер должен быть запущен как служба)
```

Убедитесь, что служба PostgreSQL запущена и порт **5432** (или ваш) доступен. Письма по SMTP для локальной отладки можно не настраивать, если не тестируете рассылку (см. переменные `MAIL_*` ниже).

### 2. База данных
```sql
CREATE DATABASE zvorykin_readings;
```

### 3. Настройка переменных окружения

| Переменная | По умолчанию | Описание |
|---|---|---|
| `DB_USERNAME` | `postgres` | Логин PostgreSQL |
| `DB_PASSWORD` | `postgres` | Пароль PostgreSQL |
| `JWT_SECRET` | (встроенный) | Base64-секрет для JWT |
| `JWT_EXPIRATION_MS` | `86400000` | Время жизни токена (мс) |
| `MAIL_HOST` | `smtp.gmail.com` | SMTP-сервер |
| `MAIL_PORT` | `587` | Порт SMTP |
| `MAIL_USERNAME` | — | Email отправителя |
| `MAIL_PASSWORD` | — | Пароль SMTP |
| `FILE_UPLOAD_DIR` | не задано → авто | Явный каталог загрузок. Если **не** задано: при запуске из `backend/` используется **`../uploads`** (корень монорепо, рядом с `backend`); при запуске из корня репозитория — **`./uploads`**. Иначе задайте абсолютный путь. |
| `APP_PLACEHOLDER_MISSING_WORK_FILES` | `false` | Если `true` — при старте создавать минимальные PDF для записей без файла на диске (**только локально**, см. §4 переноса) |

### 4. Сборка и запуск

Из каталога `backend` (или с указанием POM из корня репозитория):

```bash
cd backend
mvn clean package -DskipTests
java -jar target/readings-1.0.0.jar
```

Из корня репозитория:

```bash
mvn -f backend/pom.xml clean package -DskipTests
java -jar backend/target/readings-1.0.0.jar
```

Для разработки без JAR (тот же порт **8080**):

```bash
cd backend
mvn spring-boot:run
```

Либо из корня: `mvn -f backend/pom.xml spring-boot:run` — рабочая директория обычно **корень репозитория**, файлы попадут в **`uploads/`** там же. Если запускаете из каталога **`backend/`**, по умолчанию используется **`../uploads/`** (тот же каталог в корне монорепо). Явный путь — переменная **`FILE_UPLOAD_DIR`**.

#### Перенос проекта и ответ API «Файл недоступен на сервере…»

В таблице `works` в колонке `file_path` хранится **только имя файла** в каталоге загрузок (например `work_12_a1b2….pdf`), а не полный путь. При переносе репозитория на другой ПК или папку:

1. **Скопируйте каталог с файлами** с прежней машины в **`uploads/` в корне монорепозитория** (рядом с `backend/` и `frontend/`), если не задавали свой `FILE_UPLOAD_DIR`.
2. Укажите **`FILE_UPLOAD_DIR`** на эту папку (желательно **абсолютный** путь, например `D:\data\zvorykin-uploads`), чтобы путь не зависел от того, из `backend` вы запускаете процесс или из корня репозитория.
3. Если БД восстановили из дампа, а файлы не перенесли, записи о работах останутся, но скачивание вернёт ошибку — нужны оба: база и файлы.
4. **Временная заглушка только для локальной отладки:** задайте переменную окружения `APP_PLACEHOLDER_MISSING_WORK_FILES=true` и перезапустите backend. При старте для каждой работы с непустым `file_path`, если файла в `FILE_UPLOAD_DIR` нет, будет создан минимальный PDF (содержимое не совпадает с реальной работой). В **продакшене этот флаг включать нельзя**.

### 5. Swagger UI
```
http://localhost:8080/swagger-ui.html
```

---

## Структура API

### Аутентификация
| Метод | URL | Роль | Описание |
|---|---|---|---|
| POST | `/api/auth/register` | Публичный | Регистрация автора |
| POST | `/api/auth/login` | Публичный | Вход, получение JWT |

### Направления
| Метод | URL | Роль | Описание |
|---|---|---|---|
| GET | `/api/directions` | Публичный | Список всех направлений |
| GET | `/api/directions/{id}` | Публичный | Направление по ID |

### Работы (Автор)
| Метод | URL | Роль | Описание |
|---|---|---|---|
| POST | `/api/works` | AUTHOR | Создать работу (черновик) |
| POST | `/api/works/{id}/file` | AUTHOR | Загрузить файл |
| POST | `/api/works/{id}/submit` | AUTHOR | Отправить на проверку |
| GET | `/api/works/my` | AUTHOR | Мои работы |
| GET | `/api/works/approved` | Все авторизованные | Одобренные работы |
| GET | `/api/works/{id}` | Все авторизованные | Работа по ID |
| GET | `/api/works/{id}/download` | Все авторизованные | Скачать файл |

### Рецензирование
| Метод | URL | Роль | Описание |
|---|---|---|---|
| GET | `/api/review/works` | REVIEWER/ADMIN | Работы для проверки |
| PATCH | `/api/review/works/{id}/take` | REVIEWER/ADMIN | Взять в проверку |
| PATCH | `/api/review/works/{id}/decision` | REVIEWER/ADMIN | Вынести решение |

### Тезисы
| Метод | URL | Роль | Описание |
|---|---|---|---|
| GET | `/api/theses/work/{workId}` | REVIEWER/ADMIN | Тезисы по работе |
| POST | `/api/theses` | REVIEWER/ADMIN | Создать тезис |
| PUT | `/api/theses/{id}` | REVIEWER/ADMIN | Обновить тезис |
| DELETE | `/api/theses/{id}` | REVIEWER/ADMIN | Удалить тезис |

### Администрирование
| Метод | URL | Роль | Описание |
|---|---|---|---|
| GET | `/api/admin/users` | ADMIN | Все пользователи |
| GET | `/api/admin/users/reviewers` | ADMIN | Все рецензенты |
| POST | `/api/admin/users/reviewers` | ADMIN | Создать рецензента |
| DELETE | `/api/admin/users/{id}` | ADMIN | Удалить пользователя |
| PATCH | `/api/admin/users/{id}/toggle-enabled` | ADMIN | Блокировка/разблокировка |
| GET | `/api/admin/works` | ADMIN | Все работы (с пагинацией) |
| GET | `/api/admin/works/{id}` | ADMIN | Работа по ID |
| DELETE | `/api/admin/works/{id}` | ADMIN | Удалить работу |
| GET | `/api/admin/directions` | ADMIN | Все направления |
| POST | `/api/admin/directions` | ADMIN | Создать направление |
| PUT | `/api/admin/directions/{id}` | ADMIN | Обновить направление |
| PATCH | `/api/admin/directions/{id}/reviewer/{reviewerId}` | ADMIN | Назначить рецензента |
| DELETE | `/api/admin/directions/{id}` | ADMIN | Удалить направление |

---

## Уведомления по email

Система автоматически отправляет письма при:
- Отправке работы на проверку (рецензенту)
- Взятии работы в работу (автору)
- Одобрении работы (автору)
- Запросе правок (автору с комментарием)
- Отклонении работы (автору с причиной)

---

## Структура проекта

```
src/main/java/ru/zvorykin/readings/
├── config/           # SecurityConfig, OpenApiConfig, FileStorageConfig
├── controller/       # REST-контроллеры
├── domain/
│   ├── entity/       # JPA-сущности: User, Direction, Work, Thesis
│   └── enums/        # Role, WorkStatus
├── dto/
│   ├── request/      # Входящие DTO
│   └── response/     # Исходящие DTO
├── exception/        # Кастомные исключения, GlobalExceptionHandler
├── repository/       # Spring Data JPA репозитории
├── security/         # JWT, фильтры, UserDetailsService, SecurityUtils
└── service/          # Бизнес-логика
```

---

## Учётные данные по умолчанию (после миграции V2)

| Email | Пароль | Роль |
|---|---|---|
| admin@zvorykin.ru | Admin@12345 | ADMIN |
