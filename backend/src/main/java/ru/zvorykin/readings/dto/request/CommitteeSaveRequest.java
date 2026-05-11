package ru.zvorykin.readings.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.*;
import ru.zvorykin.readings.domain.enums.CommitteeType;

import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CommitteeSaveRequest {

    @NotNull
    private Integer year;

    @NotNull
    private CommitteeType committeeType;

    @Valid
    @NotEmpty
    private List<CommitteeEntryRequest> entries;
}

