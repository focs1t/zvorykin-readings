package ru.zvorykin.readings.dto.request;

import jakarta.validation.constraints.NotNull;
import lombok.Data;
import ru.zvorykin.readings.domain.enums.WorkStatus;

@Data
public class ReviewDecisionRequest {

    /**
     * Допустимые значения: APPROVED, REVISION_REQUIRED, REJECTED
     */
    @NotNull(message = "Статус решения обязателен")
    private WorkStatus decision;

    /** Обязателен при REVISION_REQUIRED и REJECTED */
    private String comment;
}
