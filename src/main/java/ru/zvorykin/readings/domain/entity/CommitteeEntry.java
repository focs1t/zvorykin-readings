package ru.zvorykin.readings.domain.entity;

import jakarta.persistence.*;
import lombok.*;
import ru.zvorykin.readings.domain.enums.CommitteeType;

@Entity
@Table(
        name = "committee_entries",
        indexes = {
                @Index(name = "ix_committee_entries_year_type_order", columnList = "year,committee_type,order_index")
        }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CommitteeEntry {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "year", nullable = false)
    private Integer year;

    @Enumerated(EnumType.STRING)
    @Column(name = "committee_type", nullable = false, length = 20)
    private CommitteeType committeeType;

    /**
     * Например: "Председатель", "Заместители председателя", "Учёный секретарь", "Члены программного комитета"
     */
    @Column(name = "group_title", nullable = false)
    private String groupTitle;

    @Column(name = "person_name", nullable = false)
    private String personName;

    @Column(name = "person_info", columnDefinition = "TEXT")
    private String personInfo;

    @Column(name = "order_index", nullable = false)
    private Integer orderIndex;
}

