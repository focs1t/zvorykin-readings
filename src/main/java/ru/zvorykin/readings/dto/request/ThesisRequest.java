package ru.zvorykin.readings.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class ThesisRequest {

    @NotNull(message = "ID работы обязателен")
    private Long workId;

    @NotBlank(message = "Текст тезиса обязателен")
    private String content;

    private Integer orderIndex;

    /** Замечание: в чём ошибка у фрагмента */
    private String reviewerNote;

    private Integer sourcePage;

    /** JSON области выделения на странице (доли 0–1) */
    private String sourceRect;
}
