package ru.zvorykin.readings.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ru.zvorykin.readings.domain.entity.Direction;
import ru.zvorykin.readings.domain.entity.User;
import ru.zvorykin.readings.domain.enums.Role;
import ru.zvorykin.readings.dto.request.DirectionRequest;
import ru.zvorykin.readings.dto.response.DirectionResponse;
import ru.zvorykin.readings.exception.BusinessException;
import ru.zvorykin.readings.exception.ResourceNotFoundException;
import ru.zvorykin.readings.repository.DirectionRepository;
import ru.zvorykin.readings.repository.UserRepository;

import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class DirectionService {

    private final DirectionRepository directionRepository;
    private final UserRepository userRepository;
    private final UserMapper userMapper;

    @Transactional(readOnly = true)
    public List<DirectionResponse> findAll() {
        return directionRepository.findAll().stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public DirectionResponse findById(Long id) {
        return toResponse(getOrThrow(id));
    }

    @Transactional
    public DirectionResponse create(DirectionRequest request) {
        if (directionRepository.existsByCode(request.getCode())) {
            throw new BusinessException("Направление с кодом " + request.getCode() + " уже существует");
        }

        Direction direction = Direction.builder()
                .code(request.getCode().toUpperCase())
                .name(request.getName())
                .description(request.getDescription())
                .build();

        if (request.getReviewerId() != null) {
            User reviewer = getReviewer(request.getReviewerId());
            direction.getReviewers().add(reviewer);
        }

        return toResponse(directionRepository.save(direction));
    }

    @Transactional
    public DirectionResponse update(Long id, DirectionRequest request) {
        Direction direction = getOrThrow(id);
        direction.setName(request.getName());
        direction.setDescription(request.getDescription());

        if (request.getReviewerId() != null) {
            User reviewer = getReviewer(request.getReviewerId());
            direction.getReviewers().add(reviewer);
        }

        return toResponse(directionRepository.save(direction));
    }

    @Transactional
    public void delete(Long id) {
        if (!directionRepository.existsById(id)) {
            throw new ResourceNotFoundException("Направление не найдено: " + id);
        }
        directionRepository.deleteById(id);
    }

    @Transactional
    public DirectionResponse assignReviewer(Long directionId, Long reviewerId) {
        Direction direction = getOrThrow(directionId);
        User reviewer = getReviewer(reviewerId);
        direction.getReviewers().add(reviewer);
        return toResponse(directionRepository.save(direction));
    }

    @Transactional
    public DirectionResponse removeReviewer(Long directionId, Long reviewerId) {
        Direction direction = getOrThrow(directionId);
        Set<User> reviewers = direction.getReviewers();
        reviewers.removeIf(u -> u != null && u.getId() != null && u.getId().equals(reviewerId));
        return toResponse(directionRepository.save(direction));
    }

    private Direction getOrThrow(Long id) {
        return directionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Направление не найдено: " + id));
    }

    private User getReviewer(Long reviewerId) {
        User reviewer = userRepository.findById(reviewerId)
                .orElseThrow(() -> new ResourceNotFoundException("Рецензент не найден: " + reviewerId));
        if (reviewer.getRole() != Role.REVIEWER && reviewer.getRole() != Role.ADMIN) {
            throw new BusinessException("Пользователь не является рецензентом");
        }
        return reviewer;
    }

    public DirectionResponse toResponse(Direction direction) {
        return DirectionResponse.builder()
                .id(direction.getId())
                .code(direction.getCode())
                .name(direction.getName())
                .description(direction.getDescription())
                .reviewers(direction.getReviewers() == null ? List.of() : direction.getReviewers().stream()
                        .map(userMapper::toResponse)
                        .toList())
                .build();
    }
}
