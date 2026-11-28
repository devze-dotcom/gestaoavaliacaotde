package com.tde.gestaoavaliacao.api.repository;

import com.tde.gestaoavaliacao.api.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    boolean existsByEmailAndIdNot(String email, Long id);

    boolean existsByCursosId(Long cursoId);

    boolean existsByDisciplinasId(Long disciplinaId);

    boolean existsByIdAndDisciplinasId(Long userId, Long disciplinaId);
}
