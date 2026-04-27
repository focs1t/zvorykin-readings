package ru.zvorykin.readings.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.time.LocalDateTime;

@Data
public class ConferenceRequest {

    @NotBlank(message = "Тема чтений обязательна")
    private String title;

    private String description;

    @NotNull(message = "Направление обязательно")
    private Long directionId;

    @NotNull(message = "Дата начала приёма работ обязательна")
    private LocalDateTime submissionStartDate;

    @NotNull(message = "Дата окончания приёма работ обязательна")
    private LocalDateTime submissionEndDate;

    @NotNull(message = "Дата начала чтений обязательна")
    private LocalDateTime readingStartDate;

    @NotNull(message = "Дата окончания чтений обязательна")
    private LocalDateTime readingEndDate;
}
