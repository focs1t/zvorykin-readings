-- Добавляем этап FINAL_REVIEW в допустимые статусы чтений
ALTER TABLE conferences DROP CONSTRAINT IF EXISTS conferences_status_check;

ALTER TABLE conferences
    ADD CONSTRAINT conferences_status_check
    CHECK (status IN (
        'DRAFT',
        'ACCEPTING_SUBMISSIONS',
        'FINAL_REVIEW',
        'SUBMISSIONS_CLOSED',
        'IN_PROGRESS',
        'COMPLETED'
    ));
