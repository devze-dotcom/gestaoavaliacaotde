package com.tde.gestaoavaliacao.api.repository;

import com.tde.gestaoavaliacao.api.model.Curso;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface CursoRepository extends JpaRepository<Curso, Long> {

    List<Curso> findByNomeContainingIgnoreCase(String nome);

    List<Curso> findByTipo(String tipo);
}
