package ru.zvorykin.readings.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import ru.zvorykin.readings.domain.entity.Conference;
import ru.zvorykin.readings.domain.enums.ConferenceStatus;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface ConferenceRepository extends JpaRepository<Conference, Long> {

    List<Conference> findAllByStatus(ConferenceStatus status);

    List<Conference> findAllByDirectionId(Long directionId);

    /** Чтения, у которых приём должен открыться (статус DRAFT, startDate уже прошёл) */
    @Query("SELECT c FROM Conference c WHERE c.status = 'DRAFT' AND c.submissionStartDate <= :now")
    List<Conference> findToOpen(@Param("now") LocalDateTime now);

    /** Чтения, у которых приём должен закрыться (статус ACCEPTING_SUBMISSIONS, endDate прошёл) */
    @Query("SELECT c FROM Conference c WHERE c.status = 'ACCEPTING_SUBMISSIONS' AND c.submissionEndDate <= :now")
    List<Conference> findToCloseSubmissions(@Param("now") LocalDateTime now);

    /** Чтения, которые должны перейти в итоговый список (из FINAL_REVIEW в SUBMISSIONS_CLOSED) */
    @Query("SELECT c FROM Conference c WHERE c.status = 'FINAL_REVIEW' AND c.readingStartDate <= :now")
    List<Conference> findToFinalizeBeforeReading(@Param("now") LocalDateTime now);

    /** Чтения, которые должны стартовать (статус SUBMISSIONS_CLOSED, readingStartDate наступил) */
    @Query("SELECT c FROM Conference c WHERE c.status = 'SUBMISSIONS_CLOSED' AND c.readingStartDate <= :now")
    List<Conference> findToStartReading(@Param("now") LocalDateTime now);

    /** Чтения, которые должны завершиться (статус IN_PROGRESS, readingEndDate прошёл) */
    @Query("SELECT c FROM Conference c WHERE c.status = 'IN_PROGRESS' AND c.readingEndDate <= :now")
    List<Conference> findToComplete(@Param("now") LocalDateTime now);
}
