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

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HexFormat;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.apache.pdfbox.io.MemoryUsageSetting;
import org.apache.pdfbox.multipdf.PDFMergerUtility;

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
        throw new BusinessException("Черновики не поддерживаются. Используйте отправку работы на проверку.");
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
                .authorsLine(trimToNull(request.getAuthorsLine()))
                .university(trimToNull(request.getUniversity()))
                .city(trimToNull(request.getCity()))
                .author(author)
                .direction(direction)
                .conferenceId(null)
                .status(WorkStatus.SUBMITTED)
                .submittedAt(LocalDateTime.now())
                .build();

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

        if (work.getStatus() != WorkStatus.REVISION_REQUIRED) {
            throw new BusinessException(
                    "Загрузка файла доступна только для работ в статусе 'Требует исправлений'");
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
    public byte[] buildApprovedWorksBundlePdf(int year, Long directionId) {
        if (year < 2000 || year > 3000) {
            throw new BusinessException("Некорректный год: " + year);
        }
        if (directionId == null || directionId <= 0) {
            throw new BusinessException("Некорректная секция");
        }

        List<Work> sorted = workRepository.findAllApprovedFetchAuthorAndDirection().stream()
                .filter(w -> getWorkYear(w) == year)
                .filter(w -> w.getDirection() != null && directionId.equals(w.getDirection().getId()))
                .filter(w -> w.getFilePath() != null)
                .filter(w -> isPdfFilename(w.getOriginalFilename()))
                .sorted(Comparator.comparing(Work::getId))
                .toList();

        List<Work> works;
        try {
            works = dedupeByAuthorIdKeepFirst(
                    dedupeByContentSha256(
                            dedupeByResolvedStoragePath(
                                    dedupeByWorkId(sorted))));
        } catch (IOException e) {
            throw new BusinessException("Не удалось подготовить список файлов для сборника: " + describeThrowable(e));
        }

        if (works.isEmpty()) {
            throw new ResourceNotFoundException("Одобренных PDF-работ за " + year + " год нет");
        }

        try {
            return mergeApprovedPdfs(works);
        } catch (IOException e) {
            throw new BusinessException("Не удалось собрать сборник PDF: " + describeThrowable(e));
        }
    }

    /**
     * Одна работа — отдаём байты файла как есть (без PDFBox), чтобы не ловить баги shallow-copy у importPage.
     * Несколько — {@link PDFMergerUtility} (корректно читает каждый файл целиком), не importPage + ранний close.
     */
    private byte[] mergeApprovedPdfs(List<Work> works) throws IOException {
        if (works.size() == 1) {
            Work w = works.get(0);
            Path path = fileStorageService.load(w.getFilePath());
            if (!Files.isRegularFile(path) || !Files.isReadable(path)) {
                throw new IOException("Работа id=" + w.getId() + ": файл недоступен по пути " + path);
            }
            return Files.readAllBytes(path);
        }

        PDFMergerUtility merger = new PDFMergerUtility();
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        merger.setDestinationStream(out);
        for (Work w : works) {
            Path path = fileStorageService.load(w.getFilePath());
            if (!Files.isRegularFile(path) || !Files.isReadable(path)) {
                throw new IOException("Работа id=" + w.getId() + ": файл недоступен по пути " + path);
            }
            merger.addSource(path.toFile());
        }
        merger.mergeDocuments(MemoryUsageSetting.setupMainMemoryOnly());
        return out.toByteArray();
    }

    private static String describeThrowable(Throwable e) {
        StringBuilder sb = new StringBuilder();
        Throwable cur = e;
        for (int depth = 0; cur != null && depth < 6; depth++) {
            String m = cur.getMessage();
            String part = cur.getClass().getSimpleName();
            if (m != null && !m.isBlank()) {
                part += ": " + m;
            }
            if (sb.length() > 0) {
                sb.append(" ← ");
            }
            sb.append(part);
            cur = cur.getCause();
        }
        return sb.length() > 0 ? sb.toString() : "неизвестная ошибка";
    }

    private static boolean isPdfFilename(String name) {
        return name != null && name.toLowerCase().endsWith(".pdf");
    }

    private static int getWorkYear(Work w) {
        LocalDateTime t = w.getReviewedAt();
        if (t == null) t = w.getSubmittedAt();
        if (t == null) t = w.getCreatedAt();
        return t != null ? t.getYear() : -1;
    }

    private static List<Work> dedupeByWorkId(List<Work> works) {
        Map<Long, Work> byId = new LinkedHashMap<>();
        for (Work w : works) {
            byId.putIfAbsent(w.getId(), w);
        }
        return new ArrayList<>(byId.values());
    }

    /** Совпадающее содержимое файла (разные имена на диске) — в сборнике один раз. */
    private List<Work> dedupeByContentSha256(List<Work> works) throws IOException {
        Set<String> seen = new HashSet<>();
        List<Work> out = new ArrayList<>();
        for (Work w : works) {
            Path p = fileStorageService.load(w.getFilePath());
            if (!Files.isRegularFile(p) || !Files.isReadable(p)) {
                throw new IOException("Работа id=" + w.getId() + ": файл недоступен для проверки дубликатов: " + p);
            }
            String hex = sha256Hex(p);
            if (seen.add(hex)) {
                out.add(w);
            }
        }
        return out;
    }

    private static String sha256Hex(Path path) throws IOException {
        final MessageDigest md;
        try {
            md = MessageDigest.getInstance("SHA-256");
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
        byte[] buf = new byte[65536];
        try (InputStream in = Files.newInputStream(path)) {
            int r;
            while ((r = in.read(buf)) != -1) {
                md.update(buf, 0, r);
            }
        }
        return HexFormat.of().formatHex(md.digest());
    }

    /** Один и тот же файл на диске (разные строки в БД или относительные пути) — только один раз. */
    private List<Work> dedupeByResolvedStoragePath(List<Work> works) {
        Set<String> seen = new HashSet<>();
        List<Work> out = new ArrayList<>();
        for (Work w : works) {
            String fp = w.getFilePath();
            if (fp == null) {
                continue;
            }
            String key = fileStorageService.load(fp.trim()).toAbsolutePath().normalize().toString();
            if (seen.add(key)) {
                out.add(w);
            }
        }
        return out;
    }

    /**
     * В одной секции у автора не больше одной подачи; при дубликатах строк в БД оставляем запись с меньшим id
     * (список уже отсортирован по id).
     */
    private static List<Work> dedupeByAuthorIdKeepFirst(List<Work> works) {
        Set<Long> seenAuthors = new HashSet<>();
        List<Work> out = new ArrayList<>();
        for (Work w : works) {
            if (w.getAuthor() == null || w.getAuthor().getId() == null) {
                continue;
            }
            if (seenAuthors.add(w.getAuthor().getId())) {
                out.add(w);
            }
        }
        return out;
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
