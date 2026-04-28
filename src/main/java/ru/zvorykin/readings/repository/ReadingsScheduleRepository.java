package ru.zvorykin.readings.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import ru.zvorykin.readings.domain.entity.ReadingsSchedule;

@Repository
public interface ReadingsScheduleRepository extends JpaRepository<ReadingsSchedule, Long> {
}
