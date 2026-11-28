package com.tde.gestaoavaliacao.api.repository;

import com.tde.gestaoavaliacao.api.model.Avaliacao;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface AvaliacaoRepository extends JpaRepository<Avaliacao, Long> {

    Page<Avaliacao> findByDisciplinaId(Long disciplinaId, Pageable pageable);

    Page<Avaliacao> findByAutorId(Long autorId, Pageable pageable);

    Page<Avaliacao> findByDisciplinaIdAndAutorId(Long disciplinaId, Long autorId, Pageable pageable);

    boolean existsByCursoId(Long cursoId);

    boolean existsByDisciplinaId(Long disciplinaId);

    boolean existsByAutorId(Long autorId);
}
