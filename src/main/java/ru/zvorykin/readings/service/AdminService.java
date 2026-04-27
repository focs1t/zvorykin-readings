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
        return userRepository.findAllByRole(Role.REVIEWER).stream()
                .map(userMapper::toResponse)
                .toList();
    }

    @Transactional
    public UserResponse createReviewer(CreateReviewerRequest request) {
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new BusinessException("Пользователь с email " + request.getEmail() + " уже существует");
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

        if (request.getDirectionId() != null) {
            Direction direction = directionRepository.findById(request.getDirectionId())
                    .orElseThrow(() -> new ResourceNotFoundException(
                            "Направление не найдено: " + request.getDirectionId()));
            direction.setReviewer(reviewer);
            directionRepository.save(direction);
        }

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

        directionRepository.findAllByReviewer(user).forEach(d -> d.setReviewer(null));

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
