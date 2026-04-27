package ru.zvorykin.readings.dto.response;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class DirectionResponse {

    private Long id;
    private String code;
    private String name;
    private String description;
    private UserResponse reviewer;
}
