package com.tde.gestaoavaliacao.api.dto;

import com.tde.gestaoavaliacao.api.model.NivelDificuldade;
import com.tde.gestaoavaliacao.api.model.TipoQuestao;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.util.List;

public record QuestaoRequestDTO(
        @NotNull(message = "O tipo da questão é obrigatório (ABERTA ou MULTIPLA_ESCOLHA).")
        TipoQuestao tipo,

        @NotNull(message = "O nível de dificuldade é obrigatório (FACIL, MEDIA ou DIFICIL).")
        NivelDificuldade nivelDificuldade,

        @NotBlank(message = "A descrição (enunciado) da questão é obrigatória.")
        String descricao,

        @NotNull(message = "A disciplina da questão é obrigatória.")
        Long disciplinaId,

        Integer quantidadeOpcoes,
        List<String> opcoes,
        String opcaoCorreta
) {
}
