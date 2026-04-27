package ru.zvorykin.readings.domain.entity;

import jakarta.persistence.*;
import lombok.*;
import ru.zvorykin.readings.domain.enums.WorkStatus;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "works")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Work {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String annotation;

    /** Отображаемые авторы (несколько ФИО — строка из каталога чтений) */
    @Column(name = "authors_line", length = 2000)
    private String authorsLine;

    @Column(length = 500)
    private String university;

    @Column(length = 200)
    private String city;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "author_id", nullable = false)
    private User author;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "direction_id", nullable = false)
    private Direction direction;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reviewer_id")
    private User reviewer;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private WorkStatus status = WorkStatus.DRAFT;

    /** Путь/имя файла в хранилище */
    @Column(name = "file_path")
    private String filePath;

    /** Оригинальное имя загруженного файла */
    @Column(name = "original_filename")
    private String originalFilename;

    /** Комментарий рецензента при отклонении / запросе правок */
    @Column(name = "reviewer_comment", columnDefinition = "TEXT")
    private String reviewerComment;

    @Column(nullable = false, updatable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();

    private LocalDateTime submittedAt;

    private LocalDateTime reviewedAt;

    /** Версия документа (увеличивается при повторной подаче) */
    @Column(nullable = false)
    @Builder.Default
    private Integer version = 1;

    /** ID чтений, в которые включена эта работа (заполняется при закрытии приёма) */
    @Column(name = "conference_id")
    private Long conferenceId;

    @OneToMany(mappedBy = "work", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private List<Thesis> theses = new ArrayList<>();
}
