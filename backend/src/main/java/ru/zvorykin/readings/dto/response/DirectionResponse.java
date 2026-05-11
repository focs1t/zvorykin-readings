package ru.zvorykin.readings.dto.response;

import lombok.Builder;
import lombok.Data;

import java.util.List;

@Data
@Builder
public class DirectionResponse {

    private Long id;
    private String code;
    private String name;
    private String description;
    private List<UserResponse> reviewers;
}
