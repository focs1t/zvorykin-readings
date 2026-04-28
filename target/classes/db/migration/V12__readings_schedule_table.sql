CREATE TABLE readings_schedule (
    id BIGINT PRIMARY KEY CHECK (id = 1),
    submission_open TIMESTAMP,
    submission_close TIMESTAMP,
    reading_start TIMESTAMP,
    reading_end TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

INSERT INTO readings_schedule (id, submission_open, submission_close, reading_start, reading_end)
VALUES (
    1,
    '2026-02-01 09:00:00',
    '2026-03-31 23:59:59',
    '2026-04-01 09:00:00',
    '2026-04-30 18:00:00'
)
ON CONFLICT (id) DO NOTHING;
