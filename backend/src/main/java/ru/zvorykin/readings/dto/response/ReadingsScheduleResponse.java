package ru.zvorykin.readings.dto.response;

import lombok.Builder;
import lombok.Value;

import java.time.LocalDateTime;

@Value
@Builder
public class ReadingsScheduleResponse {

    boolean scheduleConfigured;
    /** Имя {@link ru.zvorykin.readings.domain.enums.ReadingsCatalogPhase} */
    String phase;
    Integer editionYear;

    LocalDateTime submissionOpen;
    LocalDateTime submissionClose;
    LocalDateTime readingStart;
    LocalDateTime readingEnd;

    /** Можно ли подавать новые работы (по расписанию) */
    boolean submissionAllowed;

    /** Серверное «сейчас» — для отладки и проверки границ */
    LocalDateTime now;
}
