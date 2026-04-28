package ru.zvorykin.readings.service;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import ru.zvorykin.readings.domain.entity.Direction;
import ru.zvorykin.readings.domain.entity.User;
import ru.zvorykin.readings.domain.entity.Work;
import ru.zvorykin.readings.domain.enums.WorkStatus;
import ru.zvorykin.readings.dto.request.WorkCreateRequest;
import ru.zvorykin.readings.dto.response.PageResponse;
import ru.zvorykin.readings.dto.response.PublicWorkResponse;
import ru.zvorykin.readings.dto.response.UserResponse;
import ru.zvorykin.readings.dto.response.WorkResponse;
import ru.zvorykin.readings.exception.AccessDeniedException;
import ru.zvorykin.readings.exception.BusinessException;
import ru.zvorykin.readings.exception.ResourceNotFoundException;
import ru.zvorykin.readings.repository.DirectionRepository;
import ru.zvorykin.readings.repository.UserRepository;
import ru.zvorykin.readings.repository.WorkRepository;
import ru.zvorykin.readings.security.SecurityUtils;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class WorkService {

    private final WorkRepository workRepository;
    private final DirectionRepository directionRepository;
    private final FileStorageService fileStorageService;
    private final EmailService emailService;
    private final SecurityUtils securityUtils;
    private final WorkMapper workMapper;
    private final ReadingsScheduleService readingsScheduleService;
    private final UserRepository userRepository;
    private final UserMapper userMapper;
    private final DirectionService directionService;

    @Transactional
    public WorkResponse createWork(WorkCreateRequest request) {
        readingsScheduleService.requireSubmissionAllowed();

        User author = securityUtils.getCurrentUser();
        Direction direction = directionRepository.findById(request.getDirectionId())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Секция не найдена: " + request.getDirectionId()));

        if (workRepository.existsByAuthor_IdAndDirection_Id(author.getId(), direction.getId())) {
            throw new BusinessException(
                    "В этой секции у вас уже есть работа. Разрешена только одна работа на секцию.");
        }

        Work work = Work.builder()
                .title(request.getTitle())
                .annotation(request.getAnnotation())
                .authorsLine(trimToNull(request.getAuthorsLine()))
                .university(trimToNull(request.getUniversity()))
                .city(trimToNull(request.getCity()))
                .author(author)
                .direction(direction)
                .conferenceId(null)
                .status(WorkStatus.DRAFT)
                .build();

        if (direction.getReviewer() != null) {
            work.setReviewer(direction.getReviewer());
        }

        return workMapper.toResponse(workRepository.save(work));
    }

    @Transactional
    public WorkResponse createAndSubmitWork(WorkCreateRequest request, MultipartFile file) {
        readingsScheduleService.requireSubmissionAllowed();

        User author = securityUtils.getCurrentUser();
        Direction direction = directionRepository.findById(request.getDirectionId())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Секция не найдена: " + request.getDirectionId()));

        if (workRepository.existsByAuthor_IdAndDirection_Id(author.getId(), direction.getId())) {
            throw new BusinessException(
                    "В этой секции у вас уже есть работа. Разрешена только одна работа на секцию.");
        }

        Work work = Work.builder()
                .title(request.getTitle())
                .annotation(request.getAnnotation())
                .authorsLine(trimToNull(request.getAuthorsLine()))
                .university(trimToNull(request.getUniversity()))
                .city(trimToNull(request.getCity()))
                .author(author)
                .direction(direction)
                .conferenceId(null)
                .status(WorkStatus.SUBMITTED)
                .submittedAt(LocalDateTime.now())
                .build();

        if (direction.getReviewer() != null) {
            work.setReviewer(direction.getReviewer());
        }

        Work saved = workRepository.save(work);
        String storedFilename = fileStorageService.store(file, saved.getId());
        saved.setFilePath(storedFilename);
        saved.setOriginalFilename(file.getOriginalFilename());
        saved.setReviewerComment(null);
        saved = workRepository.save(saved);

        notifyReviewerWorkSubmitted(saved);
        return workMapper.toResponse(saved);
    }

    @Transactional
    public WorkResponse uploadFile(Long workId, MultipartFile file) {
        User currentUser = securityUtils.getCurrentUser();
        Work work = getWorkOrThrow(workId);

        ensureAuthorOwnsWork(currentUser, work);

        if (work.getStatus() != WorkStatus.REVISION_REQUIRED) {
            readingsScheduleService.requireSubmissionAllowed();
        }

        if (work.getStatus() != WorkStatus.DRAFT && work.getStatus() != WorkStatus.REVISION_REQUIRED) {
            throw new BusinessException(
                    "Загрузка файла доступна только для работ в статусе 'Черновик' или 'Требует исправлений'");
        }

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

        if (work.getStatus() != WorkStatus.REVISION_REQUIRED) {
            readingsScheduleService.requireSubmissionAllowed();
        }

        if (work.getFilePath() == null) {
            throw new BusinessException("Перед отправкой необходимо загрузить файл работы");
        }

        if (work.getStatus() != WorkStatus.DRAFT && work.getStatus() != WorkStatus.REVISION_REQUIRED) {
            throw new BusinessException("Работа уже была отправлена на проверку");
        }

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
    public PublicWorkResponse getApprovedWorkPublic(Long workId) {
        Work work = getWorkOrThrow(workId);
        if (work.getStatus() != WorkStatus.APPROVED) {
            throw new ResourceNotFoundException("Работа не найдена: " + workId);
        }
        return PublicWorkResponse.builder()
                .id(work.getId())
                .title(work.getTitle())
                .annotation(work.getAnnotation())
                .authorsLine(work.getAuthorsLine())
                .university(work.getUniversity())
                .city(work.getCity())
                .direction(directionService.toResponse(work.getDirection()))
                .originalFilename(work.getOriginalFilename())
                .createdAt(work.getCreatedAt())
                .submittedAt(work.getSubmittedAt())
                .reviewedAt(work.getReviewedAt())
                .build();
    }

    @Transactional(readOnly = true)
    public Work getApprovedWorkEntityOrThrow(Long workId) {
        Work work = getWorkOrThrow(workId);
        if (work.getStatus() != WorkStatus.APPROVED) {
            throw new ResourceNotFoundException("Работа не найдена: " + workId);
        }
        return work;
    }

    @Transactional(readOnly = true)
    public List<UserResponse> searchCoauthors(String query) {
        User currentUser = securityUtils.getCurrentUser();
        String q = query == null ? "" : query.trim();
        if (q.length() < 2) {
            return List.of();
        }
        return userRepository.searchActiveAuthors(q, currentUser.getId()).stream()
                .limit(12)
                .map(userMapper::toResponse)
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

    private void ensureAuthorOwnsWork(User user, Work work) {
        if (!work.getAuthor().getId().equals(user.getId())) {
            throw new AccessDeniedException("Нет прав на редактирование данной работы");
        }
    }

    private static String trimToNull(String s) {
        if (s == null) return null;
        String t = s.trim();
        return t.isEmpty() ? null : t;
    }
}
