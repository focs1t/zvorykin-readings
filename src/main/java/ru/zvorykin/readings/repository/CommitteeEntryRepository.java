package ru.zvorykin.readings.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import ru.zvorykin.readings.domain.entity.CommitteeEntry;
import ru.zvorykin.readings.domain.enums.CommitteeType;

import java.util.List;

public interface CommitteeEntryRepository extends JpaRepository<CommitteeEntry, Long> {

    List<CommitteeEntry> findAllByCommitteeTypeAndYearOrderByOrderIndexAsc(CommitteeType type, Integer year);

    void deleteAllByCommitteeTypeAndYear(CommitteeType type, Integer year);

    @Query("select distinct e.year from CommitteeEntry e order by e.year desc")
    List<Integer> findDistinctYearsDesc();

    @Query("select count(e) from CommitteeEntry e where e.committeeType = :type and e.year = :year")
    long countByTypeAndYear(@Param("type") CommitteeType type, @Param("year") Integer year);
}

