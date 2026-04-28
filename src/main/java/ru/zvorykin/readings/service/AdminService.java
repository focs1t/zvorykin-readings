package ru.zvorykin.readings.service;

import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ru.zvorykin.readings.domain.entity.Direction;
import ru.zvorykin.readings.domain.entity.User;
import ru.zvorykin.readings.domain.enums.Role;
import ru.zvorykin.readings.dto.request.CreateReviewerRequest;
import ru.zvorykin.readings.dto.response.UserResponse;
import ru.zvorykin.readings.exception.BusinessException;
import ru.zvorykin.readings.exception.ResourceNotFoundException;
import ru.zvorykin.readings.repository.DirectionRepository;
import ru.zvorykin.readings.repository.UserRepository;
import ru.zvorykin.readings.security.SecurityUtils;

import java.util.List;

@Service
@RequiredArgsConstructor
public class AdminService {

    private final UserRepository userRepository;
    private final DirectionRepository directionRepository;
    private final PasswordEncoder passwordEncoder;
    private final SecurityUtils securityUtils;
    private final UserMapper userMapper;

    @Transactional(readOnly = true)
    public List<UserResponse> getAllUsers() {
        return userRepository.findAll().stream()
                .map(userMapper::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<UserResponse> getAllReviewers() {
        return userRepository.findAllByRoleAndEnabled(Role.REVIEWER, true).stream()
                .map(userMapper::toResponse)
                .toList();
    }

    @Transactional
    public UserResponse archiveReviewer(Long reviewerId) {
        User user = userRepository.findById(reviewerId)
                .orElseThrow(() -> new ResourceNotFoundException("Пользователь не найден: " + reviewerId));
        if (user.getRole() != Role.REVIEWER) {
            throw new BusinessException("Можно архивировать только рецензента");
        }

        // Снимаем с секций, чтобы можно было назначить другого рецензента
        directionRepository.findAllByReviewersContaining(user).forEach(d -> d.getReviewers().remove(user));

        // Не удаляем запись — чтобы не ломать ссылки в работах
        user.setEnabled(false);
        return userMapper.toResponse(userRepository.save(user));
    }

    @Transactional
    public UserResponse archiveUser(Long userId) {
        User currentUser = securityUtils.getCurrentUser();
        if (currentUser.getId().equals(userId)) {
            throw new BusinessException("Администратор не может архивировать свой собственный аккаунт");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Пользователь не найден: " + userId));

        if (user.getRole() == Role.ADMIN) {
            throw new BusinessException("Нельзя архивировать администратора");
        }

        if (user.getRole() == Role.REVIEWER) {
            directionRepository.findAllByReviewersContaining(user).forEach(d -> d.getReviewers().remove(user));
        }

        user.setEnabled(false);
        return userMapper.toResponse(userRepository.save(user));
    }

    @Transactional
    public UserResponse createReviewer(CreateReviewerRequest request) {
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new BusinessException("Пользователь с email " + request.getEmail() + " уже существует");
        }
        if (request.getDirectionId() == null) {
            throw new BusinessException("Секция обязательна для рецензента");
        }

        User reviewer = User.builder()
                .firstName(request.getFirstName())
                .lastName(request.getLastName())
                .middleName(request.getMiddleName())
                .email(request.getEmail())
                .password(passwordEncoder.encode(request.getPassword()))
                .role(Role.REVIEWER)
                .organization(request.getOrganization())
                .build();

        reviewer = userRepository.save(reviewer);

        Direction direction = directionRepository.findById(request.getDirectionId())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Направление не найдено: " + request.getDirectionId()));
        direction.getReviewers().add(reviewer);
        directionRepository.save(direction);

        return userMapper.toResponse(reviewer);
    }

    @Transactional
    public void deleteUser(Long userId) {
        User currentUser = securityUtils.getCurrentUser();
        if (currentUser.getId().equals(userId)) {
            throw new BusinessException("Администратор не может удалить свой собственный аккаунт");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Пользователь не найден: " + userId));

        directionRepository.findAllByReviewersContaining(user).forEach(d -> d.getReviewers().remove(user));

        userRepository.delete(user);
    }

    @Transactional
    public UserResponse toggleUserEnabled(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Пользователь не найден: " + userId));

        user.setEnabled(!user.isEnabled());
        return userMapper.toResponse(userRepository.save(user));
    }
}
