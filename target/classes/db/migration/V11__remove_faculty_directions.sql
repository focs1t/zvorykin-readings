-- Устаревшие секции факультетов из V2 (ГФ, ИТ, ЭФ, ЕНФ, ЮФ): перенос в тематические SEC01–SEC08 и удаление строк.
-- При нескольких работах одного автора в одном факультете остаётся работа с минимальным id (остальные удаляются; тезисы CASCADE).

DELETE
FROM works
WHERE id IN (
    SELECT dedup.id
    FROM (
             SELECT w.id,
                    ROW_NUMBER() OVER (
                        PARTITION BY w.author_id, d.code
                        ORDER BY w.id
                        ) AS rn
             FROM works w
                      INNER JOIN directions d ON d.id = w.direction_id
             WHERE d.code IN ('ГФ', 'ИТ', 'ЭФ', 'ЕНФ', 'ЮФ')
         ) AS dedup
    WHERE dedup.rn > 1
);

UPDATE works
SET direction_id = (SELECT id FROM directions WHERE code = 'SEC08' LIMIT 1)
WHERE direction_id IN (SELECT id FROM directions WHERE code = 'ГФ')
  AND EXISTS (SELECT 1 FROM directions WHERE code = 'SEC08');

UPDATE works
SET direction_id = (SELECT id FROM directions WHERE code = 'SEC01' LIMIT 1)
WHERE direction_id IN (SELECT id FROM directions WHERE code = 'ИТ')
  AND EXISTS (SELECT 1 FROM directions WHERE code = 'SEC01');

UPDATE works
SET direction_id = (SELECT id FROM directions WHERE code = 'SEC05' LIMIT 1)
WHERE direction_id IN (SELECT id FROM directions WHERE code = 'ЭФ')
  AND EXISTS (SELECT 1 FROM directions WHERE code = 'SEC05');

UPDATE works
SET direction_id = (SELECT id FROM directions WHERE code = 'SEC03' LIMIT 1)
WHERE direction_id IN (SELECT id FROM directions WHERE code = 'ЕНФ')
  AND EXISTS (SELECT 1 FROM directions WHERE code = 'SEC03');

UPDATE works
SET direction_id = (SELECT id FROM directions WHERE code = 'SEC06' LIMIT 1)
WHERE direction_id IN (SELECT id FROM directions WHERE code = 'ЮФ')
  AND EXISTS (SELECT 1 FROM directions WHERE code = 'SEC06');

UPDATE conferences
SET direction_id = (SELECT id FROM directions WHERE code = 'SEC08' LIMIT 1)
WHERE direction_id IN (SELECT id FROM directions WHERE code = 'ГФ')
  AND EXISTS (SELECT 1 FROM directions WHERE code = 'SEC08');

UPDATE conferences
SET direction_id = (SELECT id FROM directions WHERE code = 'SEC01' LIMIT 1)
WHERE direction_id IN (SELECT id FROM directions WHERE code = 'ИТ')
  AND EXISTS (SELECT 1 FROM directions WHERE code = 'SEC01');

UPDATE conferences
SET direction_id = (SELECT id FROM directions WHERE code = 'SEC05' LIMIT 1)
WHERE direction_id IN (SELECT id FROM directions WHERE code = 'ЭФ')
  AND EXISTS (SELECT 1 FROM directions WHERE code = 'SEC05');

UPDATE conferences
SET direction_id = (SELECT id FROM directions WHERE code = 'SEC03' LIMIT 1)
WHERE direction_id IN (SELECT id FROM directions WHERE code = 'ЕНФ')
  AND EXISTS (SELECT 1 FROM directions WHERE code = 'SEC03');

UPDATE conferences
SET direction_id = (SELECT id FROM directions WHERE code = 'SEC06' LIMIT 1)
WHERE direction_id IN (SELECT id FROM directions WHERE code = 'ЮФ')
  AND EXISTS (SELECT 1 FROM directions WHERE code = 'SEC06');

DELETE
FROM directions
WHERE code IN ('ГФ', 'ИТ', 'ЭФ', 'ЕНФ', 'ЮФ');
