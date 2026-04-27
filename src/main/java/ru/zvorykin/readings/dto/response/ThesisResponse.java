package ru.zvorykin.readings.dto.response;

import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@Builder
public class ThesisResponse {

    private Long id;
    private Long workId;
    private String content;
    private String reviewerNote;
    private Integer sourcePage;
    private String sourceRect;
    private Integer orderIndex;
    private UserResponse createdBy;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
