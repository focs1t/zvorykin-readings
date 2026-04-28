-- Демоданные каталога: несколько одобренных работ за разные годы.

INSERT INTO users (first_name, last_name, middle_name, email, password, role, organization, enabled)
VALUES
    ('Иван', 'Петров', NULL, 'demo.author1@zvorykin.ru', '$2a$10$abcdefghijklmnopqrstuv', 'AUTHOR', 'МИ ВлГУ', TRUE),
    ('Мария', 'Сидорова', NULL, 'demo.author2@zvorykin.ru', '$2a$10$abcdefghijklmnopqrstuv', 'AUTHOR', 'МИ ВлГУ', TRUE)
ON CONFLICT (email) DO NOTHING;

INSERT INTO works (
    title, annotation, author_id, direction_id, reviewer_id, status,
    file_path, original_filename, reviewer_comment, version, created_at, submitted_at, reviewed_at,
    conference_id, authors_line, university, city
)
SELECT
    s.title,
    s.annotation,
    u.id,
    d.id,
    NULL,
    'APPROVED',
    NULL,
    NULL,
    'Демо: одобрено',
    1,
    s.created_at,
    s.submitted_at,
    s.reviewed_at,
    NULL,
    s.authors_line,
    s.university,
    s.city
FROM (
         VALUES
             ('Автоматизация контроля качества в машиностроении', 'Демо-работа для каталога', 'demo.author1@zvorykin.ru', 'SEC03', 'Петров И.И.', 'МИ ВлГУ', 'Муром',
              TIMESTAMP '2022-03-12 10:00:00', TIMESTAMP '2022-03-20 09:00:00', TIMESTAMP '2022-03-25 15:00:00'),
             ('Экономические модели устойчивого развития региона', 'Демо-работа для каталога', 'demo.author2@zvorykin.ru', 'SEC05', 'Сидорова М.А.', 'МИ ВлГУ', 'Владимир',
              TIMESTAMP '2023-03-10 11:30:00', TIMESTAMP '2023-03-18 10:00:00', TIMESTAMP '2023-03-24 16:20:00'),
             ('Применение ИИ в техническом образовании', 'Демо-работа для каталога', 'demo.author1@zvorykin.ru', 'SEC01', 'Петров И.И., Смирнова Е.К.', 'МИ ВлГУ', 'Муром',
              TIMESTAMP '2024-03-08 12:00:00', TIMESTAMP '2024-03-15 09:45:00', TIMESTAMP '2024-03-22 14:10:00'),
             ('Правовые аспекты цифровой среды в вузе', 'Демо-работа для каталога', 'demo.author2@zvorykin.ru', 'SEC06', 'Сидорова М.А.', 'МИ ВлГУ', 'Владимир',
              TIMESTAMP '2025-03-11 09:10:00', TIMESTAMP '2025-03-19 13:40:00', TIMESTAMP '2025-03-27 17:00:00')
     ) AS s(title, annotation, email, direction_code, authors_line, university, city, created_at, submitted_at, reviewed_at)
         JOIN users u ON u.email = s.email
         JOIN directions d ON d.code = s.direction_code
WHERE NOT EXISTS (
    SELECT 1
    FROM works w
    WHERE w.title = s.title
      AND w.author_id = u.id
);
