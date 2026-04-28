package ru.zvorykin.readings.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import ru.zvorykin.readings.domain.entity.User;
import ru.zvorykin.readings.domain.enums.Role;

import java.util.List;
import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    List<User> findAllByRole(Role role);

    List<User> findAllByRoleAndEnabled(Role role, boolean enabled);

    List<User> findAllByEnabled(boolean enabled);

    @Query("""
            SELECT u FROM User u
            WHERE u.role = ru.zvorykin.readings.domain.enums.Role.AUTHOR
              AND u.enabled = true
              AND u.id <> :excludeUserId
              AND (
                    LOWER(u.lastName) LIKE LOWER(CONCAT('%', :q, '%'))
                 OR LOWER(u.firstName) LIKE LOWER(CONCAT('%', :q, '%'))
                 OR LOWER(COALESCE(u.middleName, '')) LIKE LOWER(CONCAT('%', :q, '%'))
                 OR LOWER(u.email) LIKE LOWER(CONCAT('%', :q, '%'))
              )
            ORDER BY u.lastName ASC, u.firstName ASC
            """)
    List<User> searchActiveAuthors(@Param("q") String q, @Param("excludeUserId") Long excludeUserId);
}
