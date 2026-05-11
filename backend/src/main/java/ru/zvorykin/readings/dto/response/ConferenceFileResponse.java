package ru.zvorykin.readings.dto.response;

import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@Builder
public class ConferenceFileResponse {

    private Long id;
    private String originalFilename;
    private String description;
    private UserResponse uploadedBy;
    private LocalDateTime uploadedAt;
}
