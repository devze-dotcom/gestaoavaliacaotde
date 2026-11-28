package com.tde.gestaoavaliacao.api.dto;

import com.tde.gestaoavaliacao.api.model.NivelDificuldade;
import com.tde.gestaoavaliacao.api.model.Questao;
import com.tde.gestaoavaliacao.api.model.TipoQuestao;

import java.util.List;

public record QuestaoResponseDTO(
        Long id,
        TipoQuestao tipo,
        NivelDificuldade nivelDificuldade,
        String descricao,
        Long disciplinaId,
        String disciplinaNome,
        Long autorId,
        String autorNome,
        Integer quantidadeOpcoes,
        List<String> opcoes,
        String opcaoCorreta
) {
    public static QuestaoResponseDTO fromEntity(Questao q) {
        return new QuestaoResponseDTO(
                q.getId(),
                q.getTipo(),
                q.getNivelDificuldade(),
                q.getDescricao(),
                q.getDisciplina().getId(),
                q.getDisciplina().getNome(),
                q.getAutor().getId(),
                q.getAutor().getNome(),
                q.getQuantidadeOpcoes(),
                q.getOpcoes() == null ? List.of() : List.copyOf(q.getOpcoes()),
                q.getOpcaoCorreta()
        );
    }
}
