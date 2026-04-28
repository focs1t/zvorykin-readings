package ru.zvorykin.readings.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ru.zvorykin.readings.domain.entity.User;
import ru.zvorykin.readings.domain.entity.Work;
import ru.zvorykin.readings.domain.enums.Role;
import ru.zvorykin.readings.domain.enums.WorkStatus;
import ru.zvorykin.readings.dto.request.ReviewDecisionRequest;
import ru.zvorykin.readings.dto.response.WorkResponse;
import ru.zvorykin.readings.exception.AccessDeniedException;
import ru.zvorykin.readings.exception.BusinessException;
import ru.zvorykin.readings.repository.WorkRepository;
import ru.zvorykin.readings.security.SecurityUtils;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ReviewService {

    private final WorkRepository workRepository;
    private final EmailService emailService;
    private final SecurityUtils securityUtils;
    private final WorkService workService;
    private final WorkMapper workMapper;

    @Transactional(readOnly = true)
    public List<WorkResponse> getWorksForReview() {
        User reviewer = securityUtils.getCurrentUser();

        List<WorkStatus> visibleStatuses = List.of(
                WorkStatus.SUBMITTED, WorkStatus.UNDER_REVIEW,
                WorkStatus.APPROVED, WorkStatus.REVISION_REQUIRED, WorkStatus.REJECTED
        );

        return workRepository
                .findByReviewerDirectionAndStatuses(reviewer.getId(), visibleStatuses)
                .stream()
                .filter(w -> reviewerMaySeeWorkInQueue(reviewer, w))
                .map(workMapper::toResponse)
                .toList();
    }

    /**
     * Работа «на проверке» у конкретного рецензента не показывается другим рецензентам того же направления.
     * Администратор видит всё.
     */
    private boolean reviewerMaySeeWorkInQueue(User current, Work w) {
        if (current.getRole() == Role.ADMIN) {
            return true;
        }
        if (w.getStatus() != WorkStatus.UNDER_REVIEW) {
            return true;
        }
        if (w.getReviewer() == null) {
            return true;
        }
        return w.getReviewer().getId().equals(current.getId());
    }

    @Transactional
    public WorkResponse takeIntoReview(Long workId) {
        User reviewer = securityUtils.getCurrentUser();
        Work work = workService.getWorkOrThrow(workId);

        validateReviewerAccess(reviewer, work);

        if (work.getStatus() == WorkStatus.UNDER_REVIEW) {
            if (work.getReviewer() != null && work.getReviewer().getId().equals(reviewer.getId())) {
                throw new BusinessException("Вы уже взяли эту работу на проверку");
            }
            throw new BusinessException("Работа уже взята на проверку другим рецензентом");
        }

        if (work.getStatus() != WorkStatus.SUBMITTED) {
            throw new BusinessException("Взять в работу можно только работу со статусом 'Отправлено'");
        }

        work.setStatus(WorkStatus.UNDER_REVIEW);
        work.setReviewer(reviewer);
        Work saved = workRepository.save(work);

        emailService.sendWorkUnderReview(
                saved.getAuthor().getEmail(),
                saved.getAuthor().getFullName(),
                saved.getTitle()
        );

        return workMapper.toResponse(saved);
    }

    @Transactional
    public WorkResponse makeDecision(Long workId, ReviewDecisionRequest request) {
        User reviewer = securityUtils.getCurrentUser();
        Work work = workService.getWorkOrThrow(workId);

        validateReviewerAccess(reviewer, work);

        if (reviewer.getRole() != Role.ADMIN) {
            if (work.getStatus() != WorkStatus.UNDER_REVIEW) {
                throw new BusinessException("Сначала возьмите работу на проверку");
            }
            if (work.getReviewer() == null || !work.getReviewer().getId().equals(reviewer.getId())) {
                throw new AccessDeniedException("Решение может вынести только рецензент, взявший работу на проверку");
            }
        } else {
            if (work.getStatus() != WorkStatus.UNDER_REVIEW && work.getStatus() != WorkStatus.SUBMITTED) {
                throw new BusinessException("Вынести решение можно по работе со статусом «Отправлено» или «На проверке»");
            }
        }

        WorkStatus decision = request.getDecision();

        if (decision != WorkStatus.APPROVED
                && decision != WorkStatus.REVISION_REQUIRED
                && decision != WorkStatus.REJECTED) {
            throw new BusinessException("Недопустимое решение. Допустимые: APPROVED, REVISION_REQUIRED, REJECTED");
        }

        if ((decision == WorkStatus.REVISION_REQUIRED || decision == WorkStatus.REJECTED)
                && (request.getComment() == null || request.getComment().isBlank())) {
            throw new BusinessException("Необходимо указать комментарий при отклонении или запросе правок");
        }

        work.setStatus(decision);
        work.setReviewerComment(request.getComment());
        work.setReviewedAt(LocalDateTime.now());

        Work saved = workRepository.save(work);

        String authorEmail = saved.getAuthor().getEmail();
        String authorName = saved.getAuthor().getFullName();
        String title = saved.getTitle();
        String comment = saved.getReviewerComment();

        switch (decision) {
            case APPROVED -> emailService.sendWorkApproved(authorEmail, authorName, title);
            case REVISION_REQUIRED ->
                    emailService.sendWorkRevisionRequired(authorEmail, authorName, title, comment);
            case REJECTED -> emailService.sendWorkRejected(authorEmail, authorName, title, comment);
            default -> { }
        }

        return workMapper.toResponse(saved);
    }

    private void validateReviewerAccess(User reviewer, Work work) {
        if (reviewer.getRole() == Role.ADMIN) return;

        if (work.getReviewer() == null ||
                !work.getReviewer().getId().equals(reviewer.getId())) {

            boolean isDirectionReviewer = work.getDirection().getReviewers() != null
                    && work.getDirection().getReviewers().stream()
                    .anyMatch(u -> u != null && u.getId() != null && u.getId().equals(reviewer.getId()));

            if (!isDirectionReviewer) {
                throw new AccessDeniedException("Эта работа не относится к вашему направлению");
            }
        }
    }
}
