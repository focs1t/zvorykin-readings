package ru.zvorykin.readings.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import ru.zvorykin.readings.domain.entity.Conference;
import ru.zvorykin.readings.domain.entity.ConferenceFile;
import ru.zvorykin.readings.domain.enums.WorkStatus;
import ru.zvorykin.readings.dto.response.ConferenceFileResponse;
import ru.zvorykin.readings.dto.response.ConferenceResponse;
import ru.zvorykin.readings.repository.ConferenceFileRepository;
import ru.zvorykin.readings.repository.WorkRepository;

import java.util.List;

@Component
@RequiredArgsConstructor
public class ConferenceMapper {

    private final DirectionService directionService;
    private final WorkMapper workMapper;
    private final UserMapper userMapper;
    private final WorkRepository workRepository;
    private final ConferenceFileRepository conferenceFileRepository;

    public ConferenceResponse toResponse(Conference c) {
        List<ru.zvorykin.readings.dto.response.WorkResponse> approvedWorks =
                workRepository.findAllByConferenceId(c.getId()).stream()
                        .filter(w -> w.getStatus() == WorkStatus.APPROVED)
                        .map(workMapper::toResponse)
                        .toList();

        List<ConferenceFileResponse> files =
                conferenceFileRepository.findAllByConferenceId(c.getId()).stream()
                        .map(this::toFileResponse)
                        .toList();

        return ConferenceResponse.builder()
                .id(c.getId())
                .title(c.getTitle())
                .description(c.getDescription())
                .direction(directionService.toResponse(c.getDirection()))
                .status(c.getStatus())
                .submissionStartDate(c.getSubmissionStartDate())
                .submissionEndDate(c.getSubmissionEndDate())
                .readingStartDate(c.getReadingStartDate())
                .readingEndDate(c.getReadingEndDate())
                .createdAt(c.getCreatedAt())
                .submissionOpen(c.isSubmissionOpen())
                .files(files)
                .approvedWorks(approvedWorks)
                .build();
    }

    public ConferenceFileResponse toFileResponse(ConferenceFile f) {
        return ConferenceFileResponse.builder()
                .id(f.getId())
                .originalFilename(f.getOriginalFilename())
                .description(f.getDescription())
                .uploadedBy(userMapper.toResponse(f.getUploadedBy()))
                .uploadedAt(f.getUploadedAt())
                .build();
    }
}
