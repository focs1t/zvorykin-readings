-- Аннотации убраны из модели: удаляем колонку из works
ALTER TABLE works
    DROP COLUMN IF EXISTS annotation;

