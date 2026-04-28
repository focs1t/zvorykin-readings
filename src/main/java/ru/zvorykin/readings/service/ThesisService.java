package ru.zvorykin.readings.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ru.zvorykin.readings.domain.entity.Thesis;
import ru.zvorykin.readings.domain.entity.User;
import ru.zvorykin.readings.domain.entity.Work;
import ru.zvorykin.readings.domain.enums.Role;
import ru.zvorykin.readings.domain.enums.WorkStatus;
import ru.zvorykin.readings.dto.request.ThesisRequest;
import ru.zvorykin.readings.dto.response.ThesisResponse;
import ru.zvorykin.readings.exception.AccessDeniedException;
import ru.zvorykin.readings.exception.BusinessException;
import ru.zvorykin.readings.exception.ResourceNotFoundException;
import ru.zvorykin.readings.repository.ThesisRepository;
import ru.zvorykin.readings.security.SecurityUtils;

import java.util.List;

@Service
@RequiredArgsConstructor
public class ThesisService {

    private final ThesisRepository thesisRepository;
    private final WorkService workService;
    private final SecurityUtils securityUtils;
    private final ThesisMapper thesisMapper;

    @Transactional(readOnly = true)
    public List<ThesisResponse> getThesesByWork(Long workId) {
        return thesisRepository.findAllByWorkIdOrderByOrderIndex(workId).stream()
                .map(thesisMapper::toResponse)
                .toList();
    }

    @Transactional
    public ThesisResponse createThesis(ThesisRequest request) {
        User currentUser = securityUtils.getCurrentUser();
        Work work = workService.getWorkOrThrow(request.getWorkId());

        if (work.getStatus() != WorkStatus.UNDER_REVIEW && work.getStatus() != WorkStatus.APPROVED) {
            throw new BusinessException("Тезисы можно выписывать только для работ, находящихся на проверке или одобренных");
        }

        validateReviewerOrAdminCanAccessWork(currentUser, work);

        int nextOrder = request.getOrderIndex() != null
                ? request.getOrderIndex()
                : thesisRepository.findMaxOrderIndexByWorkId(work.getId()) + 1;

        Thesis thesis = Thesis.builder()
                .work(work)
                .content(request.getContent())
                .reviewerNote(blankToNull(request.getReviewerNote()))
                .sourcePage(request.getSourcePage())
                .sourceRect(blankToNull(request.getSourceRect()))
                .orderIndex(nextOrder)
                .createdBy(currentUser)
                .build();

        return thesisMapper.toResponse(thesisRepository.save(thesis));
    }

    @Transactional
    public ThesisResponse updateThesis(Long thesisId, ThesisRequest request) {
        User currentUser = securityUtils.getCurrentUser();
        Thesis thesis = getThesisOrThrow(thesisId);

        validateReviewerOrAdminCanAccessWork(currentUser, thesis.getWork());

        thesis.setContent(request.getContent());
        thesis.setReviewerNote(blankToNull(request.getReviewerNote()));
        thesis.setSourcePage(request.getSourcePage());
        thesis.setSourceRect(blankToNull(request.getSourceRect()));
        if (request.getOrderIndex() != null) {
            thesis.setOrderIndex(request.getOrderIndex());
        }

        return thesisMapper.toResponse(thesisRepository.save(thesis));
    }

    @Transactional
    public void deleteThesis(Long thesisId) {
        User currentUser = securityUtils.getCurrentUser();
        Thesis thesis = getThesisOrThrow(thesisId);

        validateReviewerOrAdminCanAccessWork(currentUser, thesis.getWork());

        thesisRepository.delete(thesis);
    }

    private void validateReviewerOrAdminCanAccessWork(User user, Work work) {
        if (user.getRole() == Role.ADMIN) {
            return;
        }
        if (user.getRole() != Role.REVIEWER) {
            throw new AccessDeniedException("Недостаточно прав");
        }
        if (work.getStatus() == WorkStatus.UNDER_REVIEW) {
            if (work.getReviewer() == null || !work.getReviewer().getId().equals(user.getId())) {
                throw new AccessDeniedException(
                        "Тезисы по этой работе может править только рецензент, взявший её на проверку");
            }
            return;
        }
        boolean isDirectionReviewer = work.getDirection().getReviewers() != null
                && work.getDirection().getReviewers().stream()
                .anyMatch(u -> u != null && u.getId() != null && u.getId().equals(user.getId()));
        if (!isDirectionReviewer) {
            throw new AccessDeniedException("Нет доступа к тезисам этой работы");
        }
    }

    private Thesis getThesisOrThrow(Long thesisId) {
        return thesisRepository.findById(thesisId)
                .orElseThrow(() -> new ResourceNotFoundException("Тезис не найден: " + thesisId));
    }

    private static String blankToNull(String s) {
        if (s == null || s.isBlank()) {
            return null;
        }
        return s.trim();
    }
}
