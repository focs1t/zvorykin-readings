-- Пользователи системы
CREATE TABLE users (
    id           BIGSERIAL PRIMARY KEY,
    first_name   VARCHAR(100) NOT NULL,
    last_name    VARCHAR(100) NOT NULL,
    middle_name  VARCHAR(100),
    email        VARCHAR(255) NOT NULL UNIQUE,
    password     VARCHAR(255) NOT NULL,
    role         VARCHAR(20)  NOT NULL CHECK (role IN ('AUTHOR', 'REVIEWER', 'ADMIN')),
    organization VARCHAR(255),
    created_at   TIMESTAMP    NOT NULL DEFAULT NOW(),
    enabled      BOOLEAN      NOT NULL DEFAULT TRUE
);

-- Направления / факультеты
CREATE TABLE directions (
    id          BIGSERIAL PRIMARY KEY,
    code        VARCHAR(20)  NOT NULL UNIQUE,
    name        VARCHAR(255) NOT NULL,
    description TEXT,
    reviewer_id BIGINT REFERENCES users(id) ON DELETE SET NULL
);

-- Работы авторов
CREATE TABLE works (
    id                BIGSERIAL PRIMARY KEY,
    title             VARCHAR(500) NOT NULL,
    annotation        TEXT,
    author_id         BIGINT       NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    direction_id      BIGINT       NOT NULL REFERENCES directions(id),
    reviewer_id       BIGINT       REFERENCES users(id) ON DELETE SET NULL,
    status            VARCHAR(30)  NOT NULL DEFAULT 'DRAFT'
                          CHECK (status IN ('DRAFT','SUBMITTED','UNDER_REVIEW','REVISION_REQUIRED','APPROVED','REJECTED')),
    file_path         VARCHAR(500),
    original_filename VARCHAR(500),
    reviewer_comment  TEXT,
    version           INTEGER      NOT NULL DEFAULT 1,
    created_at        TIMESTAMP    NOT NULL DEFAULT NOW(),
    submitted_at      TIMESTAMP,
    reviewed_at       TIMESTAMP
);

-- Тезисы, выписанные из работ
CREATE TABLE theses (
    id            BIGSERIAL PRIMARY KEY,
    work_id       BIGINT  NOT NULL REFERENCES works(id) ON DELETE CASCADE,
    content       TEXT    NOT NULL,
    order_index   INTEGER NOT NULL DEFAULT 1,
    created_by_id BIGINT  NOT NULL REFERENCES users(id),
    created_at    TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMP
);

-- Индексы для частых запросов
CREATE INDEX idx_works_author      ON works(author_id);
CREATE INDEX idx_works_reviewer    ON works(reviewer_id);
CREATE INDEX idx_works_direction   ON works(direction_id);
CREATE INDEX idx_works_status      ON works(status);
CREATE INDEX idx_theses_work       ON theses(work_id);
CREATE INDEX idx_directions_reviewer ON directions(reviewer_id);
