package com.tde.gestaoavaliacao.api.dto;

import com.tde.gestaoavaliacao.api.model.Curso;
import com.tde.gestaoavaliacao.api.model.FormatoAula;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CursoRequestDTO(
        @NotBlank(message = "O nome do curso é obrigatório.")
        @Size(min = 2, max = 255, message = "O nome do curso deve ter entre 2 e 255 caracteres.")
        String nome,

        String descricao,

        @NotNull(message = "O formato de aula é obrigatório (PRESENCIAL, EAD ou SEMI-PRESENCIAL).")
        FormatoAula formatoAula
) {
    public static CursoResponseDTO toResponse(Curso curso) {
        return new CursoResponseDTO(
                curso.getId(),
                curso.getNome(),
                curso.getDescricao(),
                curso.getFormatoAula()
        );
    }
}
