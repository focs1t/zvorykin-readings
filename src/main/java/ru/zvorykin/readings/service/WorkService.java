package ru.zvorykin.readings.service;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import ru.zvorykin.readings.domain.entity.Conference;
import ru.zvorykin.readings.domain.entity.Direction;
import ru.zvorykin.readings.domain.entity.User;
import ru.zvorykin.readings.domain.entity.Work;
import ru.zvorykin.readings.domain.enums.ConferenceStatus;
import ru.zvorykin.readings.domain.enums.WorkStatus;
import ru.zvorykin.readings.dto.request.WorkCreateRequest;
import ru.zvorykin.readings.dto.response.PageResponse;
import ru.zvorykin.readings.dto.response.WorkResponse;
import ru.zvorykin.readings.exception.AccessDeniedException;
import ru.zvorykin.readings.exception.BusinessException;
import ru.zvorykin.readings.exception.ResourceNotFoundException;
import ru.zvorykin.readings.repository.ConferenceRepository;
import ru.zvorykin.readings.repository.DirectionRepository;
import ru.zvorykin.readings.repository.WorkRepository;
import ru.zvorykin.readings.security.SecurityUtils;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class WorkService {

    private final WorkRepository workRepository;
    private final DirectionRepository directionRepository;
    private final ConferenceRepository conferenceRepository;
    private final FileStorageService fileStorageService;
    private final EmailService emailService;
    private final SecurityUtils securityUtils;
    private final WorkMapper workMapper;

    @Transactional
    public WorkResponse createWork(WorkCreateRequest request) {
        User author = securityUtils.getCurrentUser();
        Conference conference = conferenceRepository.findById(request.getConferenceId())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Чтения не найдены: " + request.getConferenceId()));

        if (!conference.isSubmissionOpen()) {
            throw new BusinessException(
                    "Сейчас нельзя подать работу на чтения «" + conference.getTitle()
                            + "»: приём не открыт или срок истёк.");
        }

        if (workRepository.existsByAuthor_IdAndConferenceId(author.getId(), conference.getId())) {
            throw new BusinessException(
                    "На эти чтения у вас уже есть работа. Разрешена только одна работа на одно чтение.");
        }

        Direction direction = conference.getDirection();

        Work work = Work.builder()
                .title(request.getTitle())
                .annotation(request.getAnnotation())
                .author(author)
                .direction(direction)
                .conferenceId(conference.getId())
                .status(WorkStatus.DRAFT)
                .build();

        if (direction.getReviewer() != null) {
            work.setReviewer(direction.getReviewer());
        }

        return workMapper.toResponse(workRepository.save(work));
    }

    @Transactional
    public WorkResponse uploadFile(Long workId, MultipartFile file) {
        User currentUser = securityUtils.getCurrentUser();
        Work work = getWorkOrThrow(workId);

        ensureAuthorOwnsWork(currentUser, work);

        if (work.getStatus() != WorkStatus.DRAFT && work.getStatus() != WorkStatus.REVISION_REQUIRED) {
            throw new BusinessException(
                    "Загрузка файла доступна только для работ в статусе 'Черновик' или 'Требует исправлений'");
        }

        checkSubmissionDeadline(work);

        if (work.getFilePath() != null) {
            fileStorageService.delete(work.getFilePath());
        }

        String storedFilename = fileStorageService.store(file, workId);
        work.setFilePath(storedFilename);
        work.setOriginalFilename(file.getOriginalFilename());

        return workMapper.toResponse(workRepository.save(work));
    }

    @Transactional
    public WorkResponse submitWork(Long workId) {
        User currentUser = securityUtils.getCurrentUser();
        Work work = getWorkOrThrow(workId);

        ensureAuthorOwnsWork(currentUser, work);

        if (work.getFilePath() == null) {
            throw new BusinessException("Перед отправкой необходимо загрузить файл работы");
        }

        if (work.getStatus() != WorkStatus.DRAFT && work.getStatus() != WorkStatus.REVISION_REQUIRED) {
            throw new BusinessException("Работа уже была отправлена на проверку");
        }

        checkSubmissionDeadline(work);

        work.setStatus(WorkStatus.SUBMITTED);
        work.setSubmittedAt(LocalDateTime.now());
        work.setReviewerComment(null);

        Work saved = workRepository.save(work);

        notifyReviewerWorkSubmitted(saved);

        return workMapper.toResponse(saved);
    }

    /** Данные для письма читаем здесь, в транзакции; в @Async передаём только строки. */
    private void notifyReviewerWorkSubmitted(Work work) {
        if (work.getReviewer() == null) {
            return;
        }
        emailService.sendWorkSubmittedToReviewer(
                work.getReviewer().getEmail(),
                work.getReviewer().getFullName(),
                work.getAuthor().getFullName(),
                work.getTitle(),
                work.getDirection().getName()
        );
    }

    @Transactional(readOnly = true)
    public List<WorkResponse> getMyWorks() {
        User currentUser = securityUtils.getCurrentUser();
        return workRepository.findAllByAuthor(currentUser).stream()
                .map(workMapper::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<WorkResponse> getApprovedWorks() {
        return workRepository.findAllApproved().stream()
                .map(workMapper::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public WorkResponse getWorkById(Long workId) {
        User currentUser = securityUtils.getCurrentUser();
        Work work = getWorkOrThrow(workId);

        switch (currentUser.getRole()) {
            case AUTHOR -> {
                if (!work.getAuthor().getId().equals(currentUser.getId())) {
                    throw new AccessDeniedException("Нет доступа к данной работе");
                }
            }
            case REVIEWER -> {
                boolean isAssigned = work.getReviewer() != null &&
                        work.getReviewer().getId().equals(currentUser.getId());
                if (!isAssigned) {
                    throw new AccessDeniedException("Работа не назначена этому рецензенту");
                }
            }
            case ADMIN -> { /* администратор видит всё */ }
        }

        return workMapper.toResponse(work);
    }

    @Transactional(readOnly = true)
    public PageResponse<WorkResponse> getAllWorksForAdmin(Pageable pageable) {
        Page<Work> page = workRepository.findAll(pageable);
        return toPageResponse(page);
    }

    private PageResponse<WorkResponse> toPageResponse(Page<Work> page) {
        return PageResponse.<WorkResponse>builder()
                .content(page.getContent().stream().map(workMapper::toResponse).toList())
                .pageNumber(page.getNumber())
                .pageSize(page.getSize())
                .totalElements(page.getTotalElements())
                .totalPages(page.getTotalPages())
                .last(page.isLast())
                .build();
    }

    @Transactional
    public void deleteWork(Long workId) {
        Work work = getWorkOrThrow(workId);
        if (work.getFilePath() != null) {
            fileStorageService.delete(work.getFilePath());
        }
        workRepository.delete(work);
    }

    public Work getWorkOrThrow(Long workId) {
        return workRepository.findById(workId)
                .orElseThrow(() -> new ResourceNotFoundException("Работа не найдена: " + workId));
    }

    private Direction getDirectionOrThrow(Long directionId) {
        return directionRepository.findById(directionId)
                .orElseThrow(() -> new ResourceNotFoundException("Направление не найдено: " + directionId));
    }

    private void ensureAuthorOwnsWork(User user, Work work) {
        if (!work.getAuthor().getId().equals(user.getId())) {
            throw new AccessDeniedException("Нет прав на редактирование данной работы");
        }
    }

    /**
     * Проверка по чтениям, к которым привязана работа. У старых записей без {@code conferenceId}
     * сохраняется прежняя логика «по направлению».
     */
    private void checkSubmissionDeadline(Work work) {
        Long conferenceId = work.getConferenceId();
        if (conferenceId == null) {
            checkSubmissionDeadlineLegacyByDirection(work);
            return;
        }

        Conference c = conferenceRepository.findById(conferenceId)
                .orElseThrow(() -> new ResourceNotFoundException("Чтения не найдены: " + conferenceId));

        if (c.isSubmissionOpen()) {
            return;
        }

        LocalDateTime now = LocalDateTime.now();
        if (c.getStatus() == ConferenceStatus.ACCEPTING_SUBMISSIONS && now.isAfter(c.getSubmissionEndDate())) {
            throw new BusinessException(
                    "Срок подачи работ для чтений «" + c.getTitle() + "» истёк "
                            + c.getSubmissionEndDate().toLocalDate());
        }

        throw new BusinessException(
                "Приём работ для чтений «" + c.getTitle() + "» закрыт "
                        + c.getSubmissionEndDate().toLocalDate()
                        + ". Подача новых файлов невозможна.");
    }

    /** Старые работы без {@code conference_id}: прежняя проверка по направлению. */
    private void checkSubmissionDeadlineLegacyByDirection(Work work) {
        Long directionId = work.getDirection().getId();
        conferenceRepository.findAllByDirectionId(directionId).stream()
                .filter(c -> c.getStatus() == ConferenceStatus.FINAL_REVIEW
                        || c.getStatus() == ConferenceStatus.SUBMISSIONS_CLOSED
                        || c.getStatus() == ConferenceStatus.IN_PROGRESS
                        || c.getStatus() == ConferenceStatus.COMPLETED)
                .findFirst()
                .ifPresent(c -> {
                    throw new BusinessException(
                            "Приём работ для направления «" + work.getDirection().getName()
                                    + "» закрыт " + c.getSubmissionEndDate().toLocalDate()
                                    + ". Подача новых файлов невозможна.");
                });

        conferenceRepository.findAllByDirectionId(directionId).stream()
                .filter(c -> c.getStatus() == ConferenceStatus.ACCEPTING_SUBMISSIONS
                        && LocalDateTime.now().isAfter(c.getSubmissionEndDate()))
                .findFirst()
                .ifPresent(c -> {
                    throw new BusinessException(
                            "Срок подачи работ истёк " + c.getSubmissionEndDate().toLocalDate());
                });
    }
}
