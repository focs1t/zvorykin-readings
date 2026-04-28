package ru.zvorykin.readings.dto.response;

import lombok.Builder;
import lombok.Value;

import java.time.LocalDateTime;

@Value
@Builder
public class PublicWorkResponse {
    Long id;
    String title;
    String annotation;
    String authorsLine;
    String university;
    String city;
    DirectionResponse direction;
    String originalFilename;
    LocalDateTime createdAt;
    LocalDateTime submittedAt;
    LocalDateTime reviewedAt;
}

