-- Не более одной работы автора на одно чтение (NULL conference_id — старые записи, без ограничения)
CREATE UNIQUE INDEX IF NOT EXISTS ux_works_author_conference
    ON works (author_id, conference_id)
    WHERE conference_id IS NOT NULL;
