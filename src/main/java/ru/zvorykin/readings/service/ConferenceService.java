package ru.zvorykin.readings.service;

import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import ru.zvorykin.readings.domain.entity.Conference;
import ru.zvorykin.readings.domain.entity.ConferenceFile;
import ru.zvorykin.readings.domain.entity.Direction;
import ru.zvorykin.readings.domain.entity.User;
import ru.zvorykin.readings.domain.entity.Work;
import ru.zvorykin.readings.domain.enums.ConferenceStatus;
import ru.zvorykin.readings.domain.enums.WorkStatus;
import ru.zvorykin.readings.dto.request.ConferenceRequest;
import ru.zvorykin.readings.dto.response.ConferenceResponse;
import ru.zvorykin.readings.exception.BusinessException;
import ru.zvorykin.readings.exception.ResourceNotFoundException;
import ru.zvorykin.readings.repository.ConferenceFileRepository;
import ru.zvorykin.readings.repository.ConferenceRepository;
import ru.zvorykin.readings.repository.DirectionRepository;
import ru.zvorykin.readings.repository.WorkRepository;
import ru.zvorykin.readings.security.SecurityUtils;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ConferenceService {

    private static final Logger log = LoggerFactory.getLogger(ConferenceService.class);

    /** Комментарий к работе при автоотклонении в момент начала чтений */
    private static final String AUTO_REJECT_READINGS_STARTED_COMMENT =
            "Автоматическое отклонение: к началу чтений работа не была одобрена рецензентом.";

    private final ConferenceRepository conferenceRepository;
    private final ConferenceFileRepository conferenceFileRepository;
    private final DirectionRepository directionRepository;
    private final WorkRepository workRepository;
    private final FileStorageService fileStorageService;
    private final EmailService emailService;
    private final SecurityUtils securityUtils;
    private final ConferenceMapper conferenceMapper;

    // ─── CRUD ────────────────────────────────────────────────────────────────

    @Transactional(readOnly = true)
    public List<ConferenceResponse> findAll() {
        return conferenceRepository.findAll().stream()
                .map(conferenceMapper::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ConferenceResponse> findByStatus(ConferenceStatus status) {
        return conferenceRepository.findAllByStatus(status).stream()
                .map(conferenceMapper::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ConferenceResponse> findByDirection(Long directionId) {
        return conferenceRepository.findAllByDirectionId(directionId).stream()
                .map(conferenceMapper::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public ConferenceResponse findById(Long id) {
        return conferenceMapper.toResponse(getOrThrow(id));
    }

    @Transactional
    public ConferenceResponse create(ConferenceRequest request) {
        validateDates(request);
        Direction direction = getDirectionOrThrow(request.getDirectionId());

        Conference conference = new Conference();
        conference.setTitle(request.getTitle());
        conference.setDescription(request.getDescription());
        conference.setDirection(direction);
        conference.setSubmissionStartDate(request.getSubmissionStartDate());
        conference.setSubmissionEndDate(request.getSubmissionEndDate());
        conference.setReadingStartDate(request.getReadingStartDate());
        conference.setReadingEndDate(request.getReadingEndDate());
        conference.setStatus(ConferenceStatus.DRAFT);

        return conferenceMapper.toResponse(conferenceRepository.save(conference));
    }

    @Transactional
    public ConferenceResponse update(Long id, ConferenceRequest request) {
        Conference conference = getOrThrow(id);

        if (conference.getStatus() != ConferenceStatus.DRAFT) {
            throw new BusinessException("Редактировать можно только чтения в статусе DRAFT");
        }

        validateDates(request);
        Direction direction = getDirectionOrThrow(request.getDirectionId());

        conference.setTitle(request.getTitle());
        conference.setDescription(request.getDescription());
        conference.setDirection(direction);
        conference.setSubmissionStartDate(request.getSubmissionStartDate());
        conference.setSubmissionEndDate(request.getSubmissionEndDate());
        conference.setReadingStartDate(request.getReadingStartDate());
        conference.setReadingEndDate(request.getReadingEndDate());

        return conferenceMapper.toResponse(conferenceRepository.save(conference));
    }

    @Transactional
    public void delete(Long id) {
        Conference conference = getOrThrow(id);
        conferenceFileRepository.findAllByConferenceId(id)
                .forEach(f -> fileStorageService.delete(f.getFilePath()));
        conferenceRepository.delete(conference);
    }

    // ─── Файлы чтений ────────────────────────────────────────────────────────

    @Transactional
    public ConferenceResponse uploadFile(Long conferenceId, MultipartFile file, String description) {
        Conference conference = getOrThrow(conferenceId);

        String storedName = fileStorageService.store(file, conferenceId);

        ConferenceFile cf = new ConferenceFile();
        cf.setConference(conference);
        cf.setOriginalFilename(file.getOriginalFilename());
        cf.setFilePath(storedName);
        cf.setDescription(description);
        cf.setUploadedBy(securityUtils.getCurrentUser());

        conferenceFileRepository.save(cf);
        return conferenceMapper.toResponse(conference);
    }

    @Transactional
    public void deleteFile(Long conferenceId, Long fileId) {
        getOrThrow(conferenceId);

        ConferenceFile cf = conferenceFileRepository.findById(fileId)
                .orElseThrow(() -> new ResourceNotFoundException("Файл не найден: " + fileId));

        fileStorageService.delete(cf.getFilePath());
        conferenceFileRepository.delete(cf);
    }

    // ─── Смена статусов (вызывается планировщиком и вручную) ─────────────────

    /**
     * Открывает приём работ для всех чтений, у которых наступил submissionStartDate.
     */
    @Transactional
    public void openSubmissions() {
        List<Conference> list = conferenceRepository.findToOpen(java.time.LocalDateTime.now());
        list.forEach(c -> {
            c.setStatus(ConferenceStatus.ACCEPTING_SUBMISSIONS);
            log.info("Чтения #{} '{}': открыт приём работ", c.getId(), c.getTitle());
        });
        conferenceRepository.saveAll(list);
    }

    /**
     * Закрывает приём работ и переводит чтения в этап финальных проверок.
     */
    @Transactional
    public void closeSubmissionsAndBuildWorkList() {
        List<Conference> list = conferenceRepository.findToCloseSubmissions(java.time.LocalDateTime.now());

        list.forEach(c -> {
            c.setStatus(ConferenceStatus.FINAL_REVIEW);
            log.info("Чтения #{} '{}': приём закрыт, начат этап финальных проверок",
                    c.getId(), c.getTitle());
        });

        conferenceRepository.saveAll(list);
    }

    /**
     * Завершает финальные проверки и формирует итоговый список одобренных работ.
     */
    @Transactional
    public void finalizeBeforeReading() {
        List<Conference> list = conferenceRepository.findToFinalizeBeforeReading(java.time.LocalDateTime.now());

        list.forEach(c -> {
            c.setStatus(ConferenceStatus.SUBMISSIONS_CLOSED);

            long linkedApproved = workRepository.findAllByConferenceId(c.getId()).stream()
                    .filter(w -> w.getStatus() == WorkStatus.APPROVED)
                    .count();

            List<Work> legacyAttach = workRepository.findAllByDirectionId(c.getDirection().getId())
                    .stream()
                    .filter(w -> w.getStatus() == WorkStatus.APPROVED
                            && w.getConferenceId() == null
                            && w.getSubmittedAt() != null
                            && !w.getSubmittedAt().isBefore(c.getSubmissionStartDate())
                            && w.getSubmittedAt().isBefore(c.getReadingStartDate()))
                    .toList();
            legacyAttach.forEach(w -> w.setConferenceId(c.getId()));
            workRepository.saveAll(legacyAttach);

            log.info("Чтения #{} '{}': финальные проверки завершены, одобренных по привязке: {}, "
                            + "добавлено из legacy (без conference_id): {}",
                    c.getId(), c.getTitle(), linkedApproved, legacyAttach.size());
        });

        conferenceRepository.saveAll(list);
    }

    /**
     * Переводит чтения в статус IN_PROGRESS когда наступает readingStartDate.
     */
    @Transactional
    public void startReadings() {
        List<Conference> list = conferenceRepository.findToStartReading(LocalDateTime.now());
        list.forEach(c -> {
            rejectWorksNotApprovedBeforeReadingsStart(c);
            c.setStatus(ConferenceStatus.IN_PROGRESS);
            notifyParticipantsReadingsStarted(c);
            log.info("Чтения #{} '{}': начались", c.getId(), c.getTitle());
        });
        conferenceRepository.saveAll(list);
    }

    /**
     * Завершает чтения.
     */
    @Transactional
    public void completeReadings() {
        List<Conference> list = conferenceRepository.findToComplete(java.time.LocalDateTime.now());
        list.forEach(c -> {
            c.setStatus(ConferenceStatus.COMPLETED);
            notifyParticipantsReadingsCompleted(c);
            log.info("Чтения #{} '{}': завершены", c.getId(), c.getTitle());
        });
        conferenceRepository.saveAll(list);
    }

    /**
     * Ручное переключение статуса администратором (для тестирования / исключительных случаев).
     */
    @Transactional
    public ConferenceResponse forceSetStatus(Long id, ConferenceStatus newStatus) {
        Conference conference = getOrThrow(id);
        conference.setStatus(newStatus);

        if (newStatus == ConferenceStatus.SUBMISSIONS_CLOSED) {
            buildWorkListForConference(conference);
        }

        if (newStatus == ConferenceStatus.IN_PROGRESS) {
            rejectWorksNotApprovedBeforeReadingsStart(conference);
        }

        return conferenceMapper.toResponse(conferenceRepository.save(conference));
    }

    // ─── Вспомогательные ─────────────────────────────────────────────────────

    private void buildWorkListForConference(Conference c) {
        List<Work> approved = workRepository.findAllByDirectionId(c.getDirection().getId())
                .stream()
                .filter(w -> w.getStatus() == WorkStatus.APPROVED && w.getConferenceId() == null)
                .toList();

        approved.forEach(w -> w.setConferenceId(c.getId()));
        workRepository.saveAll(approved);

        log.info("Чтения #{}: список вручную сформирован, {} работ", c.getId(), approved.size());
    }

    /**
     * Все работы, привязанные к этим чтениям, кроме уже одобренных и уже отклонённых,
     * переводятся в REJECTED с пояснением (начались чтения без одобрения).
     */
    private void rejectWorksNotApprovedBeforeReadingsStart(Conference c) {
        LocalDateTime now = LocalDateTime.now();
        List<Work> works = workRepository.findAllByConferenceId(c.getId());
        int changed = 0;
        for (Work w : works) {
            if (w.getStatus() == WorkStatus.APPROVED || w.getStatus() == WorkStatus.REJECTED) {
                continue;
            }
            w.setStatus(WorkStatus.REJECTED);
            w.setReviewerComment(AUTO_REJECT_READINGS_STARTED_COMMENT);
            w.setReviewedAt(now);
            changed++;
        }
        if (changed > 0) {
            workRepository.saveAll(works);
            log.info("Чтения #{} '{}': к началу чтений автоматически отклонено работ: {}",
                    c.getId(), c.getTitle(), changed);
        }
    }

    public Conference getOrThrow(Long id) {
        return conferenceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Чтения не найдены: " + id));
    }

    private Direction getDirectionOrThrow(Long id) {
        return directionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Направление не найдено: " + id));
    }

    private void validateDates(ConferenceRequest r) {
        if (!r.getSubmissionStartDate().isBefore(r.getSubmissionEndDate())) {
            throw new BusinessException("Дата начала приёма должна быть раньше даты окончания");
        }
        if (!r.getSubmissionEndDate().isBefore(r.getReadingStartDate())) {
            throw new BusinessException("Приём работ должен завершиться до начала чтений");
        }
        if (!r.getReadingStartDate().isBefore(r.getReadingEndDate())) {
            throw new BusinessException("Дата начала чтений должна быть раньше даты окончания");
        }
    }

    private void notifyParticipantsReadingsStarted(Conference conference) {
        String title = conference.getTitle();
        String directionName = conference.getDirection().getName();
        var readingStart = conference.getReadingStartDate();
        workRepository.findAllByConferenceId(conference.getId()).stream()
                .map(Work::getAuthor)
                .map(User::getEmail)
                .distinct()
                .forEach(email ->
                        emailService.sendConferenceStarted(email, title, directionName, readingStart));
    }

    private void notifyParticipantsReadingsCompleted(Conference conference) {
        String title = conference.getTitle();
        var readingEnd = conference.getReadingEndDate();
        workRepository.findAllByConferenceId(conference.getId()).stream()
                .map(Work::getAuthor)
                .map(User::getEmail)
                .distinct()
                .forEach(email -> emailService.sendConferenceCompleted(email, title, readingEnd));
    }
}
