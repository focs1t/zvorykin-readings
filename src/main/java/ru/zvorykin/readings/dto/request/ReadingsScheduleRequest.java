package ru.zvorykin.readings.dto.request;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.time.LocalDateTime;

@Data
public class ReadingsScheduleRequest {

    @NotNull(message = "Дата открытия приёма обязательна")
    private LocalDateTime submissionOpen;

    @NotNull(message = "Дата закрытия приёма обязательна")
    private LocalDateTime submissionClose;

    @NotNull(message = "Дата начала чтений обязательна")
    private LocalDateTime readingStart;

    @NotNull(message = "Дата завершения чтений обязательна")
    private LocalDateTime readingEnd;
}
