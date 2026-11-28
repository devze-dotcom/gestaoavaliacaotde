package com.tde.gestaoavaliacao.api.repository;

import com.tde.gestaoavaliacao.api.model.Questao;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface QuestaoRepository extends JpaRepository<Questao, Long> {

    Page<Questao> findByDisciplinaId(Long disciplinaId, Pageable pageable);

    boolean existsByDisciplinaId(Long disciplinaId);

    boolean existsByAutorId(Long autorId);
}
