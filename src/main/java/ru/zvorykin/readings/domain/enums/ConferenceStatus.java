package ru.zvorykin.readings.domain.enums;

public enum ConferenceStatus {
    /** Создана, приём работ ещё не открыт */
    DRAFT,

    /** Идёт приём работ (submissionStartDate <= now <= submissionEndDate) */
    ACCEPTING_SUBMISSIONS,

    /** Приём работ закрыт, идёт этап финальных проверок рецензентами */
    FINAL_REVIEW,

    /** Финальные проверки завершены, итоговый список работ сформирован */
    SUBMISSIONS_CLOSED,

    /** Чтения идут (readingStartDate <= now <= readingEndDate) */
    IN_PROGRESS,

    /** Чтения завершены */
    COMPLETED
}
