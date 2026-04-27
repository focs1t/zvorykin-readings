package ru.zvorykin.readings.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import ru.zvorykin.readings.domain.entity.Work;
import ru.zvorykin.readings.dto.response.WorkResponse;

@Component
@RequiredArgsConstructor
public class WorkMapper {

    private final UserMapper userMapper;
    private final DirectionService directionService;
    private final ThesisMapper thesisMapper;

    public WorkResponse toResponse(Work work) {
        return WorkResponse.builder()
                .id(work.getId())
                .title(work.getTitle())
                .annotation(work.getAnnotation())
                .authorsLine(work.getAuthorsLine())
                .university(work.getUniversity())
                .city(work.getCity())
                .author(userMapper.toResponse(work.getAuthor()))
                .direction(directionService.toResponse(work.getDirection()))
                .reviewer(userMapper.toResponse(work.getReviewer()))
                .status(work.getStatus())
                .originalFilename(work.getOriginalFilename())
                .reviewerComment(work.getReviewerComment())
                .version(work.getVersion())
                .conferenceId(work.getConferenceId())
                .createdAt(work.getCreatedAt())
                .submittedAt(work.getSubmittedAt())
                .reviewedAt(work.getReviewedAt())
                .theses(work.getTheses().stream().map(thesisMapper::toResponse).toList())
                .build();
    }
}
