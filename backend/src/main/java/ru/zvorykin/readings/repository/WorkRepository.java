package ru.zvorykin.readings.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import ru.zvorykin.readings.domain.entity.User;
import ru.zvorykin.readings.domain.entity.Work;
import ru.zvorykin.readings.domain.enums.WorkStatus;

import java.util.List;

@Repository
public interface WorkRepository extends JpaRepository<Work, Long> {

    List<Work> findAllByAuthor(User author);

    List<Work> findAllByAuthorAndStatus(User author, WorkStatus status);

    List<Work> findAllByReviewer(User reviewer);

    List<Work> findAllByReviewerAndStatus(User reviewer, WorkStatus status);

    Page<Work> findAllByStatus(WorkStatus status, Pageable pageable);

    @Query("SELECT w FROM Work w WHERE w.direction.id = :directionId")
    List<Work> findAllByDirectionId(@Param("directionId") Long directionId);

    @Query("""
            SELECT distinct w FROM Work w
            join w.direction d
            join d.reviewers r
            WHERE r.id = :reviewerId
              AND w.status IN :statuses
            """)
    List<Work> findByReviewerDirectionAndStatuses(
            @Param("reviewerId") Long reviewerId,
            @Param("statuses") List<WorkStatus> statuses
    );

    @Query("SELECT w FROM Work w WHERE w.status = 'APPROVED'")
    List<Work> findAllApproved();

    /** Для сборника: сразу подгружаем автора и секцию (и не смешиваем с join fetch коллекций). */
    @EntityGraph(attributePaths = {"author", "direction"})
    @Query("SELECT w FROM Work w WHERE w.status = 'APPROVED'")
    List<Work> findAllApprovedFetchAuthorAndDirection();

    @Query("""
            SELECT w FROM Work w
            WHERE w.status = 'APPROVED'
              AND w.reviewerComment = 'Демо: одобрено'
              AND (w.filePath IS NULL OR w.originalFilename IS NULL)
            ORDER BY w.id ASC
            """)
    List<Work> findDemoApprovedWorksMissingFiles();

    List<Work> findAllByConferenceId(Long conferenceId);

    @Query("""
            SELECT w FROM Work w
            WHERE w.filePath IS NOT NULL AND TRIM(w.filePath) <> ''
            ORDER BY w.id ASC
            """)
    List<Work> findAllWithStoredFilename();

    Page<Work> findAll(Pageable pageable);

    boolean existsByAuthor_IdAndConferenceId(Long authorId, Long conferenceId);

    boolean existsByAuthor_IdAndDirection_Id(Long authorId, Long directionId);
}
