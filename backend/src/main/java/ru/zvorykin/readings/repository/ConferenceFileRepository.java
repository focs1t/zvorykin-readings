package ru.zvorykin.readings.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import ru.zvorykin.readings.domain.entity.ConferenceFile;

import java.util.List;

@Repository
public interface ConferenceFileRepository extends JpaRepository<ConferenceFile, Long> {

    List<ConferenceFile> findAllByConferenceId(Long conferenceId);

    void deleteAllByConferenceId(Long conferenceId);
}
