package ru.zvorykin.readings.domain.enums;

public enum WorkStatus {
    /** Черновик — автор ещё не отправил на проверку */
    DRAFT,

    /** Отправлено на проверку рецензенту */
    SUBMITTED,

    /** Рецензент взял в работу */
    UNDER_REVIEW,

    /** Требует исправлений — рецензент отклонил с комментарием */
    REVISION_REQUIRED,

    /** Одобрено рецензентом */
    APPROVED,

    /** Отклонено (финальный отказ) */
    REJECTED
}
