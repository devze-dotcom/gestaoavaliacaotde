package com.tde.gestaoavaliacao.api.dto;

import com.tde.gestaoavaliacao.api.model.TurnoDisciplina;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record DisciplinaRequestDTO(
        @NotBlank(message = "O nome da disciplina é obrigatório.")
        @Size(min = 2, max = 255, message = "O nome da disciplina deve ter entre 2 e 255 caracteres.")
        String nome,

        String descricao,

        @NotNull(message = "A carga horária da disciplina é obrigatória.")
        @Positive(message = "A carga horária deve ser maior que zero.")
        Integer cargaHoraria,

        @NotNull(message = "O turno da disciplina é obrigatório (VESPERTINO ou NOTURNO).")
        TurnoDisciplina turno,

        @NotNull(message = "O curso ao qual a disciplina faz parte é obrigatório.")
        Long cursoId
) {
}
