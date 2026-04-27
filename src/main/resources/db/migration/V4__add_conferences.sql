-- Таблица чтений (конференционных сессий)
CREATE TABLE conferences (
    id                    BIGSERIAL PRIMARY KEY,
    title                 VARCHAR(500) NOT NULL,
    description           TEXT,
    direction_id          BIGINT       NOT NULL REFERENCES directions(id),
    submission_start_date TIMESTAMP    NOT NULL,
    submission_end_date   TIMESTAMP    NOT NULL,
    reading_start_date    TIMESTAMP    NOT NULL,
    reading_end_date      TIMESTAMP    NOT NULL,
    status                VARCHAR(30)  NOT NULL DEFAULT 'DRAFT'
                              CHECK (status IN ('DRAFT','ACCEPTING_SUBMISSIONS','SUBMISSIONS_CLOSED','IN_PROGRESS','COMPLETED')),
    created_at            TIMESTAMP    NOT NULL DEFAULT NOW()
);

-- Файлы, прикреплённые к чтениям
CREATE TABLE conference_files (
    id                BIGSERIAL PRIMARY KEY,
    conference_id     BIGINT       NOT NULL REFERENCES conferences(id) ON DELETE CASCADE,
    original_filename VARCHAR(500) NOT NULL,
    file_path         VARCHAR(500) NOT NULL,
    description       VARCHAR(500),
    uploaded_by_id    BIGINT       NOT NULL REFERENCES users(id),
    uploaded_at       TIMESTAMP    NOT NULL DEFAULT NOW()
);

-- Связь работы с чтениями (заполняется при закрытии приёма)
ALTER TABLE works ADD COLUMN conference_id BIGINT REFERENCES conferences(id) ON DELETE SET NULL;

-- Индексы
CREATE INDEX idx_conferences_direction ON conferences(direction_id);
CREATE INDEX idx_conferences_status    ON conferences(status);
CREATE INDEX idx_conf_files_conf       ON conference_files(conference_id);
CREATE INDEX idx_works_conference      ON works(conference_id);
