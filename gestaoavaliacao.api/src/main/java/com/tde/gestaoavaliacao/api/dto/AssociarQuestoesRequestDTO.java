package com.tde.gestaoavaliacao.api.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;

import java.util.List;

public record AssociarQuestoesRequestDTO(
        @NotNull(message = "A lista de questões para associação é obrigatória.")
        @Valid
        List<QuestaoValorRequestDTO> questoes
) {
}
