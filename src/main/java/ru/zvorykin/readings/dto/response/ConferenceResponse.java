package ru.zvorykin.readings.dto.response;

import lombok.Builder;
import lombok.Data;
import ru.zvorykin.readings.domain.enums.ConferenceStatus;

import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
public class ConferenceResponse {

    private Long id;
    private String title;
    private String description;
    private DirectionResponse direction;
    private ConferenceStatus status;

    private LocalDateTime submissionStartDate;
    private LocalDateTime submissionEndDate;
    private LocalDateTime readingStartDate;
    private LocalDateTime readingEndDate;
    private LocalDateTime createdAt;

    /** Флаг: можно ли сейчас отправлять работы */
    private boolean submissionOpen;

    /** Файлы-материалы чтений */
    private List<ConferenceFileResponse> files;

    /** Список одобренных работ (заполняется после закрытия приёма) */
    private List<WorkResponse> approvedWorks;
}
