package ru.zvorykin.readings.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class DirectionRequest {

    @NotBlank(message = "Код направления обязателен")
    private String code;

    @NotBlank(message = "Название направления обязательно")
    private String name;

    private String description;

    private Long reviewerId;
}
