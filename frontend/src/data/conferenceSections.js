/**
 * Эталонный перечень секций (страница «Секции», каталог чтений).
 * Поле code — для сопоставления с API/БД; в интерфейсе показывают только title.
 */
export const CONFERENCE_SECTIONS = [
  { code: 'SEC01', title: 'Информационные технологии в производстве и в образовании' },
  { code: 'SEC02', title: 'Радиотехнические системы и приборостроение' },
  { code: 'SEC03', title: 'Машиностроение и материаловедение' },
  { code: 'SEC04', title: 'Техносферная безопасность' },
  { code: 'SEC05', title: 'Экономика и финансы' },
  { code: 'SEC06', title: 'Правовые аспекты жизни человека и общества' },
  { code: 'SEC07', title: 'Актуальные проблемы лингвистики и обучения иностранным языкам' },
  { code: 'SEC08', title: 'Социально-гуманитарные и педагогические исследования' },
];

export function normalizeSectionTitle(s) {
  return (s || '').trim().replace(/\s+/g, ' ').toLowerCase();
}

/** Запись Direction из API соответствует пункту перечня (по коду или названию). */
export function directionMatchesCatalogSection(direction, section) {
  if (!direction) return false;
  if (section.code && direction.code && String(direction.code).toUpperCase() === String(section.code).toUpperCase()) {
    return true;
  }
  return normalizeSectionTitle(direction.name) === normalizeSectionTitle(section.title);
}

/** Совместимость: по старому имени секции. */
export function directionBelongsToSection(direction, sectionTitle) {
  return normalizeSectionTitle(direction?.name) === normalizeSectionTitle(sectionTitle);
}

export function displaySectionLabelForDirection(direction) {
  const raw = (direction?.name || '').trim();
  if (!raw) return 'Без секции';
  const byCode = direction.code
    ? CONFERENCE_SECTIONS.find((s) => s.code === String(direction.code).toUpperCase())
    : null;
  if (byCode) return byCode.title;
  const n = normalizeSectionTitle(raw);
  const found = CONFERENCE_SECTIONS.find((s) => normalizeSectionTitle(s.title) === n);
  return found ? found.title : raw;
}

export function displaySectionLabelForWork(work) {
  return displaySectionLabelForDirection(work?.direction);
}
