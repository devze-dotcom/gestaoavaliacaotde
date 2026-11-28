package com.tde.gestaoavaliacao.api.repository;

import com.tde.gestaoavaliacao.api.model.AvaliacaoQuestao;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AvaliacaoQuestaoRepository extends JpaRepository<AvaliacaoQuestao, Long> {

    boolean existsByQuestaoId(Long questaoId);

    List<AvaliacaoQuestao> findByAvaliacaoIdOrderByOrdemAscIdAsc(Long avaliacaoId);

    void deleteByAvaliacaoId(Long avaliacaoId);
}
