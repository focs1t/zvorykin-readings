DROP INDEX IF EXISTS ux_works_author_conference;

CREATE UNIQUE INDEX ux_works_author_direction ON works (author_id, direction_id);
