package com.tde.gestaoavaliacao.api.dto;

import com.tde.gestaoavaliacao.api.model.Curso;
import com.tde.gestaoavaliacao.api.model.FormatoAula;

public record CursoResponseDTO(
        Long id,
        String nome,
        String descricao,
        FormatoAula formatoAula
) {
    public static CursoResponseDTO fromEntity(Curso curso) {
        return new CursoResponseDTO(
                curso.getId(),
                curso.getNome(),
                curso.getDescricao(),
                curso.getFormatoAula()
        );
    }
}
