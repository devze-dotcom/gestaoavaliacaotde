package com.tde.gestaoavaliacao.api.repository;

import com.tde.gestaoavaliacao.api.model.Questao;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface QuestaoRepository extends JpaRepository<Questao, Long> {

    List<Questao> findByTipo(String tipo);

    List<Questao> findByNivel(String nivel);
}
