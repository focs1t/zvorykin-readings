package ru.zvorykin.readings.dto.response;

import lombok.Builder;
import lombok.Data;
import ru.zvorykin.readings.domain.enums.Role;

import java.time.LocalDateTime;

@Data
@Builder
public class UserResponse {

    private Long id;
    private String firstName;
    private String lastName;
    private String middleName;
    private String email;
    private Role role;
    private String organization;
    private LocalDateTime createdAt;
    private boolean enabled;
}
