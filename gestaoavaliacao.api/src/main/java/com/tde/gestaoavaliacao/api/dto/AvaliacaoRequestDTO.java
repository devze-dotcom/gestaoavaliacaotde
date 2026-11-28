package com.tde.gestaoavaliacao.api.dto;

import com.tde.gestaoavaliacao.api.model.TipoAvaliacao;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

public record AvaliacaoRequestDTO(
        @NotNull(message = "O curso da avaliação (cursoId) é obrigatório.")
        Long cursoId,

        @NotNull(message = "A disciplina da avaliação (disciplinaId) é obrigatória.")
        Long disciplinaId,

        @NotBlank(message = "O semestre da avaliação é obrigatório.")
        String semestre,

        @NotBlank(message = "O nome do docente é obrigatório.")
        String docente,

        @NotNull(message = "A data da avaliação (dataAvaliacao) é obrigatória.")
        LocalDate dataAvaliacao,

        LocalDateTime dataElaboracao,

        @NotNull(message = "O tipo da avaliação é obrigatório.")
        TipoAvaliacao tipo,

        @NotNull(message = "O valor da avaliação (valorAvaliacao) é obrigatório.")
        @DecimalMin(value = "0.01", message = "O valor da avaliação deve ser maior que zero.")
        BigDecimal valorAvaliacao,

        @NotNull(message = "A quantidade de questões de múltipla escolha é obrigatória.")
        @Min(value = 0, message = "A quantidade de questões de múltipla escolha não pode ser negativa.")
        Integer quantidadeQuestoesMultiplaEscolha,

        @NotNull(message = "A quantidade de questões abertas é obrigatória.")
        @Min(value = 0, message = "A quantidade de questões abertas não pode ser negativa.")
        Integer quantidadeQuestoesAbertas
) {
}
