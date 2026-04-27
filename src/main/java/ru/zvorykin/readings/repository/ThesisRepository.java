package ru.zvorykin.readings.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import ru.zvorykin.readings.domain.entity.Thesis;

import java.util.List;

@Repository
public interface ThesisRepository extends JpaRepository<Thesis, Long> {

    List<Thesis> findAllByWorkIdOrderByOrderIndex(Long workId);

    void deleteAllByWorkId(Long workId);

    @Query("SELECT COALESCE(MAX(t.orderIndex), 0) FROM Thesis t WHERE t.work.id = :workId")
    Integer findMaxOrderIndexByWorkId(@Param("workId") Long workId);
}
