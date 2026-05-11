package ru.zvorykin.readings.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import ru.zvorykin.readings.domain.entity.Thesis;
import ru.zvorykin.readings.dto.response.ThesisResponse;

@Component
@RequiredArgsConstructor
public class ThesisMapper {

    private final UserMapper userMapper;

    public ThesisResponse toResponse(Thesis thesis) {
        return ThesisResponse.builder()
                .id(thesis.getId())
                .workId(thesis.getWork().getId())
                .content(thesis.getContent())
                .reviewerNote(thesis.getReviewerNote())
                .sourcePage(thesis.getSourcePage())
                .sourceRect(thesis.getSourceRect())
                .orderIndex(thesis.getOrderIndex())
                .createdBy(userMapper.toResponse(thesis.getCreatedBy()))
                .createdAt(thesis.getCreatedAt())
                .updatedAt(thesis.getUpdatedAt())
                .build();
    }
}
