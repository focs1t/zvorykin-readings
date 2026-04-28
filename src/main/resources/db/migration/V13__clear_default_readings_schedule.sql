-- Убираем предзаполненные даты расписания: администратор задаёт их вручную в админ-панели.
UPDATE readings_schedule
SET submission_open = NULL,
    submission_close = NULL,
    reading_start = NULL,
    reading_end = NULL,
    updated_at = NOW()
WHERE id = 1;
