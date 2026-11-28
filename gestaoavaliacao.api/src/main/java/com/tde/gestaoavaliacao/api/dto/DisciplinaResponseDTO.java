package com.tde.gestaoavaliacao.api.dto;

import com.tde.gestaoavaliacao.api.model.Disciplina;
import com.tde.gestaoavaliacao.api.model.TurnoDisciplina;

public record DisciplinaResponseDTO(
        Long id,
        String nome,
        String descricao,
        Integer cargaHoraria,
        TurnoDisciplina turno,
        Long cursoId,
        String cursoNome
) {
    public static DisciplinaResponseDTO fromEntity(Disciplina d) {
        return new DisciplinaResponseDTO(
                d.getId(),
                d.getNome(),
                d.getDescricao(),
                d.getCargaHoraria(),
                d.getTurno(),
                d.getCurso().getId(),
                d.getCurso().getNome()
        );
    }
}
