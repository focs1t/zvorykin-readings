package ru.zvorykin.readings.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import ru.zvorykin.readings.domain.entity.Direction;
import ru.zvorykin.readings.domain.entity.User;

import java.util.List;
import java.util.Optional;

@Repository
public interface DirectionRepository extends JpaRepository<Direction, Long> {

    Optional<Direction> findByCode(String code);

    boolean existsByCode(String code);

    List<Direction> findAllByReviewersContaining(User reviewer);
}
