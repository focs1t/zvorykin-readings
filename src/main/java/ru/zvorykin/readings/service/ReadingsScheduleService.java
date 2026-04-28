package ru.zvorykin.readings.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ru.zvorykin.readings.config.ReadingsScheduleProperties;
import ru.zvorykin.readings.domain.entity.ReadingsSchedule;
import ru.zvorykin.readings.domain.enums.ReadingsCatalogPhase;
import ru.zvorykin.readings.dto.request.ReadingsScheduleRequest;
import ru.zvorykin.readings.dto.response.ReadingsScheduleResponse;
import ru.zvorykin.readings.exception.BusinessException;
import ru.zvorykin.readings.repository.ReadingsScheduleRepository;

import java.time.LocalDateTime;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class ReadingsScheduleService {

    private static final long SINGLETON_ID = 1L;

    private final ReadingsScheduleRepository readingsScheduleRepository;
    private final ReadingsScheduleProperties properties;

    private static boolean isComplete(LocalDateTime submissionOpen,
                                      LocalDateTime submissionClose,
                                      LocalDateTime readingStart,
                                      LocalDateTime readingEnd) {
        return submissionOpen != null
                && submissionClose != null
                && readingStart != null
                && readingEnd != null
                && !submissionClose.isBefore(submissionOpen)
                && !readingEnd.isBefore(readingStart);
    }

    private ReadingsSchedule currentOrDefault() {
        Optional<ReadingsSchedule> fromDb = readingsScheduleRepository.findById(SINGLETON_ID);
        if (fromDb.isPresent()) return fromDb.get();

        ReadingsSchedule fallback = new ReadingsSchedule();
        fallback.setId(SINGLETON_ID);
        fallback.setSubmissionOpen(properties.getSubmissionOpen());
        fallback.setSubmissionClose(properties.getSubmissionClose());
        fallback.setReadingStart(properties.getReadingStart());
        fallback.setReadingEnd(properties.getReadingEnd());
        return fallback;
    }

    public ReadingsCatalogPhase resolvePhase(LocalDateTime now, ReadingsSchedule schedule) {
        if (!isComplete(
                schedule.getSubmissionOpen(),
                schedule.getSubmissionClose(),
                schedule.getReadingStart(),
                schedule.getReadingEnd()
        )) {
            return ReadingsCatalogPhase.SCHEDULE_NOT_SET;
        }

        LocalDateTime open = schedule.getSubmissionOpen();
        LocalDateTime close = schedule.getSubmissionClose();
        LocalDateTime rStart = schedule.getReadingStart();
        LocalDateTime rEnd = schedule.getReadingEnd();

        if (now.isBefore(open)) {
            return ReadingsCatalogPhase.PRE_SUBMISSION;
        }
        if (!now.isBefore(open) && !now.isAfter(close)) {
            return ReadingsCatalogPhase.SUBMISSION_OPEN;
        }
        if (now.isBefore(rStart)) {
            return ReadingsCatalogPhase.BETWEEN_SUBMISSION_AND_READING;
        }
        if (!now.isBefore(rStart) && !now.isAfter(rEnd)) {
            return ReadingsCatalogPhase.READING_ONGOING;
        }
        return ReadingsCatalogPhase.READINGS_FINISHED;
    }

    /**
     * При полном расписании приём разрешён только в фазе {@link ReadingsCatalogPhase#SUBMISSION_OPEN}.
     * Если расписание не задано — подача не блокируется.
     */
    public boolean isSubmissionAllowed() {
        ReadingsSchedule schedule = currentOrDefault();
        return !isComplete(
                schedule.getSubmissionOpen(),
                schedule.getSubmissionClose(),
                schedule.getReadingStart(),
                schedule.getReadingEnd()
        ) || resolvePhase(LocalDateTime.now(), schedule) == ReadingsCatalogPhase.SUBMISSION_OPEN;
    }

    public void requireSubmissionAllowed() {
        ReadingsSchedule schedule = currentOrDefault();
        boolean configured = isComplete(
                schedule.getSubmissionOpen(),
                schedule.getSubmissionClose(),
                schedule.getReadingStart(),
                schedule.getReadingEnd()
        );
        if (!configured) {
            throw new BusinessException(
                    "Даты приёма и чтений не настроены. Обратитесь к администратору.");
        }
        if (!isSubmissionAllowed()) {
            throw new BusinessException(
                    "Сейчас не идёт приём работ по расписанию конференции. Подробности — на странице «Чтения».");
        }
    }

    @Transactional
    public ReadingsScheduleResponse updateSchedule(ReadingsScheduleRequest request) {
        if (request.getSubmissionClose().isBefore(request.getSubmissionOpen())) {
            throw new BusinessException("Дата закрытия приёма не может быть раньше даты открытия");
        }
        if (request.getReadingEnd().isBefore(request.getReadingStart())) {
            throw new BusinessException("Дата завершения чтений не может быть раньше даты начала");
        }
        if (request.getReadingStart().isBefore(request.getSubmissionOpen())) {
            throw new BusinessException("Дата начала чтений не может быть раньше открытия приёма");
        }

        ReadingsSchedule schedule = readingsScheduleRepository.findById(SINGLETON_ID).orElseGet(ReadingsSchedule::new);
        schedule.setId(SINGLETON_ID);
        schedule.setSubmissionOpen(request.getSubmissionOpen());
        schedule.setSubmissionClose(request.getSubmissionClose());
        schedule.setReadingStart(request.getReadingStart());
        schedule.setReadingEnd(request.getReadingEnd());
        readingsScheduleRepository.save(schedule);
        return toResponse(schedule, LocalDateTime.now());
    }

    private ReadingsScheduleResponse toResponse(ReadingsSchedule schedule, LocalDateTime now) {
        ReadingsCatalogPhase phase = resolvePhase(now, schedule);

        boolean configured = isComplete(
                schedule.getSubmissionOpen(),
                schedule.getSubmissionClose(),
                schedule.getReadingStart(),
                schedule.getReadingEnd()
        );
        Integer editionYear = configured ? schedule.getSubmissionOpen().getYear() : null;
        boolean submissionAllowed = configured && phase == ReadingsCatalogPhase.SUBMISSION_OPEN;

        return ReadingsScheduleResponse.builder()
                .scheduleConfigured(configured)
                .phase(phase.name())
                .editionYear(editionYear)
                .submissionOpen(schedule.getSubmissionOpen())
                .submissionClose(schedule.getSubmissionClose())
                .readingStart(schedule.getReadingStart())
                .readingEnd(schedule.getReadingEnd())
                .submissionAllowed(submissionAllowed)
                .now(now)
                .build();
    }

    public ReadingsScheduleResponse getSchedule() {
        LocalDateTime now = LocalDateTime.now();
        ReadingsSchedule schedule = currentOrDefault();
        return toResponse(schedule, now);
    }
}
