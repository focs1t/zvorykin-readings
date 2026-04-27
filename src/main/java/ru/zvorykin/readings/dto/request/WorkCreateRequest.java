package ru.zvorykin.readings.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class WorkCreateRequest {

    @NotBlank(message = "Название работы обязательно")
    private String title;

    private String annotation;

    @NotNull(message = "Чтения обязательны")
    private Long conferenceId;
}
