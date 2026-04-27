package ru.zvorykin.readings.domain.entity;

import jakarta.persistence.*;
import lombok.*;
import ru.zvorykin.readings.domain.enums.ConferenceStatus;

import java.time.LocalDateTime;

@Entity
@Table(name = "conferences")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Conference {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String description;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "direction_id", nullable = false)
    private Direction direction;

    @Column(nullable = false)
    private LocalDateTime submissionStartDate;

    @Column(nullable = false)
    private LocalDateTime submissionEndDate;

    @Column(nullable = false)
    private LocalDateTime readingStartDate;

    @Column(nullable = false)
    private LocalDateTime readingEndDate;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private ConferenceStatus status = ConferenceStatus.DRAFT;

    @Column(nullable = false, updatable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();

    public boolean isSubmissionOpen() {
        LocalDateTime now = LocalDateTime.now();
        return status == ConferenceStatus.ACCEPTING_SUBMISSIONS
                && now.isAfter(submissionStartDate)
                && now.isBefore(submissionEndDate);
    }
}
