package ru.zvorykin.readings.dto.response;

import lombok.*;
import ru.zvorykin.readings.domain.enums.CommitteeType;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CommitteeEntryResponse {
    private Long id;
    private Integer year;
    private CommitteeType committeeType;
    private String groupTitle;
    private String personName;
    private String personInfo;
    private Integer orderIndex;
}

