-- Привязка тезиса к фрагменту PDF и замечание рецензента
ALTER TABLE theses ADD COLUMN reviewer_note TEXT;
ALTER TABLE theses ADD COLUMN source_page INTEGER;
ALTER TABLE theses ADD COLUMN source_rect TEXT;
