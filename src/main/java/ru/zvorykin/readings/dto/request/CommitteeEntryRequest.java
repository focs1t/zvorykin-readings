package ru.zvorykin.readings.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CommitteeEntryRequest {

    @NotBlank
    private String groupTitle;

    @NotBlank
    private String personName;

    private String personInfo;

    @NotNull
    private Integer orderIndex;
}

