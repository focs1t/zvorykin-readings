package ru.zvorykin.readings.domain.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "theses")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Thesis {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "work_id", nullable = false)
    private Work work;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String content;

    /** Замечание рецензента (в чём ошибка) */
    @Column(name = "reviewer_note", columnDefinition = "TEXT")
    private String reviewerNote;

    /** Номер страницы PDF для перехода по ссылке */
    @Column(name = "source_page")
    private Integer sourcePage;

    /** JSON: {left,top,width,height} в долях 0–1 относительно страницы */
    @Column(name = "source_rect", columnDefinition = "TEXT")
    private String sourceRect;

    @Column(nullable = false)
    @Builder.Default
    private Integer orderIndex = 0;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "created_by_id", nullable = false)
    private User createdBy;

    @Column(nullable = false, updatable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();

    private LocalDateTime updatedAt;

    @PreUpdate
    private void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }
}
