package com.tde.gestaoavaliacao.api.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

public record QuestaoValorRequestDTO(
        @NotNull(message = "O ID da questão (questaoId) é obrigatório.")
        Long questaoId,

        @NotNull(message = "O valor da questão (valorQuestao) é obrigatório.")
        @DecimalMin(value = "0.01", message = "O valor da questão deve ser maior que zero.")
        BigDecimal valorQuestao
) {
}
