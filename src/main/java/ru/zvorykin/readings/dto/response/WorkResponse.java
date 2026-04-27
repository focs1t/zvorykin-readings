package ru.zvorykin.readings.dto.response;

import lombok.Builder;
import lombok.Data;
import ru.zvorykin.readings.domain.enums.WorkStatus;

import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
public class WorkResponse {

    private Long id;
    private String title;
    private String annotation;
    private String authorsLine;
    private String university;
    private String city;
    private UserResponse author;
    private DirectionResponse direction;
    private UserResponse reviewer;
    private WorkStatus status;
    private String originalFilename;
    private String reviewerComment;
    private Integer version;
    private Long conferenceId;
    private LocalDateTime createdAt;
    private LocalDateTime submittedAt;
    private LocalDateTime reviewedAt;
    private List<ThesisResponse> theses;
}
