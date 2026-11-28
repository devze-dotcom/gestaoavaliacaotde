package com.tde.gestaoavaliacao.api.repository;

import com.tde.gestaoavaliacao.api.model.Disciplina;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface DisciplinaRepository extends JpaRepository<Disciplina, Long> {

    Page<Disciplina> findByCursoId(Long cursoId, Pageable pageable);

    boolean existsByCursoId(Long cursoId);

    boolean existsByNomeIgnoreCaseAndCursoId(String nome, Long cursoId);

    boolean existsByNomeIgnoreCaseAndCursoIdAndIdNot(String nome, Long cursoId, Long id);
}
