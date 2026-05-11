package ru.zvorykin.readings.service;

import org.springframework.stereotype.Component;
import ru.zvorykin.readings.domain.entity.User;
import ru.zvorykin.readings.dto.response.UserResponse;

@Component
public class UserMapper {

    public UserResponse toResponse(User user) {
        if (user == null) return null;
        return UserResponse.builder()
                .id(user.getId())
                .firstName(user.getFirstName())
                .lastName(user.getLastName())
                .middleName(user.getMiddleName())
                .email(user.getEmail())
                .role(user.getRole())
                .organization(user.getOrganization())
                .createdAt(user.getCreatedAt())
                .enabled(user.isEnabled())
                .build();
    }
}
