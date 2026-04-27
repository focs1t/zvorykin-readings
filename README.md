# Зворыкинские чтения — Backend API

REST API на Spring Boot 3 для системы управления научными работами конференции.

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
- Загрузка файла (PDF/DOC/DOCX, до 20 МБ)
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

### 1. Требования
- Java 17+
- PostgreSQL 15+
- Maven 3.9+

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
| `FILE_UPLOAD_DIR` | `./uploads` | Папка для файлов работ |

### 4. Сборка и запуск
```bash
mvn clean package -DskipTests
java -jar target/readings-1.0.0.jar
```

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
