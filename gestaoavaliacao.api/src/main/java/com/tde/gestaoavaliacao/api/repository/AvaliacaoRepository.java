package com.tde.gestaoavaliacao.api.repository;

import com.tde.gestaoavaliacao.api.model.Avaliacao;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AvaliacaoRepository extends JpaRepository<Avaliacao, Long> {

    List<Avaliacao> findByDisciplinaId(Long disciplinaId);

    List<Avaliacao> findByUserId(Long userId);

    List<Avaliacao> findBySemestre(Integer semestre);

    List<Avaliacao> findByTipo(String tipo);
}
