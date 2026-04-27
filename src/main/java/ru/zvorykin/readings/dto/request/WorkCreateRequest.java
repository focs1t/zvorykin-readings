package ru.zvorykin.readings.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class WorkCreateRequest {

    @NotBlank(message = "Название работы обязательно")
    private String title;

    private String annotation;

    /** Авторы для публикации (несколько через запятую или с новой строки) */
    private String authorsLine;

    private String university;

    private String city;

    @NotNull(message = "Секция обязательна")
    private Long directionId;
}
