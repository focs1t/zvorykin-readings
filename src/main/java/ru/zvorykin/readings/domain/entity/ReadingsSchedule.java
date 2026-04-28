package ru.zvorykin.readings.domain.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Table(name = "readings_schedule")
@Getter
@Setter
@NoArgsConstructor
public class ReadingsSchedule {

    @Id
    private Long id = 1L;

    @Column(name = "submission_open")
    private LocalDateTime submissionOpen;

    @Column(name = "submission_close")
    private LocalDateTime submissionClose;

    @Column(name = "reading_start")
    private LocalDateTime readingStart;

    @Column(name = "reading_end")
    private LocalDateTime readingEnd;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    @PreUpdate
    void touchUpdatedAt() {
        this.updatedAt = LocalDateTime.now();
    }
}
