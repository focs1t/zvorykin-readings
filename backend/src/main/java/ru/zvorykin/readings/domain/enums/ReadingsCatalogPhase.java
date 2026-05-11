package ru.zvorykin.readings.domain.enums;

/**
 * Фаза конференции для публичного каталога чтений (даты из {@code app.readings.*}).
 */
public enum ReadingsCatalogPhase {
    /** Расписание в конфиге не задано — подача работ не ограничена по времени */
    SCHEDULE_NOT_SET,

    /** До даты открытия приёма */
    PRE_SUBMISSION,

    /** Открыт приём работ */
    SUBMISSION_OPEN,

    /** Приём закрыт, до начала чтений (подготовка программы и проверки) */
    BETWEEN_SUBMISSION_AND_READING,

    /** Идут чтения */
    READING_ONGOING,

    /** Чтения завершены */
    READINGS_FINISHED
}
