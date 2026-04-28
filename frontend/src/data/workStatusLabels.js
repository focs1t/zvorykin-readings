/** Подписи статусов работ для автора и публичного каталога */
export const WORK_STATUS_RU = {
  DRAFT: 'Черновик',
  SUBMITTED: 'Отправлено на проверку',
  UNDER_REVIEW: 'На проверке',
  REVISION_REQUIRED: 'Требуются исправления',
  APPROVED: 'Одобрено',
  REJECTED: 'Отклонено',
};

/** Расшифровки для блока «о статусах» на странице чтений */
export const WORK_STATUS_CATALOG_HINTS = [
  {
    code: 'SUBMITTED',
    label: WORK_STATUS_RU.SUBMITTED,
    hint: 'Ожидает начала проверки.',
  },
  {
    code: 'UNDER_REVIEW',
    label: WORK_STATUS_RU.UNDER_REVIEW,
    hint: 'Рецензент рассматривает материал.',
  },
  {
    code: 'REVISION_REQUIRED',
    label: WORK_STATUS_RU.REVISION_REQUIRED,
    hint: 'Нужно исправить замечания и отправить работу повторно.',
  },
  {
    code: 'APPROVED',
    label: WORK_STATUS_RU.APPROVED,
    hint: 'Работа допущена; при одобрении может попасть в каталог чтений.',
  },
  {
    code: 'REJECTED',
    label: WORK_STATUS_RU.REJECTED,
    hint: 'Финальный отказ в допуске.',
  },
];
