package com.tde.gestaoavaliacao.api.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.tde.gestaoavaliacao.api.model.Avaliacao;
import com.tde.gestaoavaliacao.api.model.AvaliacaoQuestao;
import com.tde.gestaoavaliacao.api.model.NivelDificuldade;
import com.tde.gestaoavaliacao.api.model.TipoAvaliacao;
import com.tde.gestaoavaliacao.api.model.TipoQuestao;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public record AvaliacaoResponseDTO(
        Long id,
        Long cursoId,
        String cursoNome,
        Long disciplinaId,
        String disciplinaNome,
        Long autorId,
        String autorNome,
        String semestre,
        String docente,
        @JsonFormat(shape = JsonFormat.Shape.STRING, pattern = "yyyy-MM-dd")
        LocalDate dataAvaliacao,
        @JsonFormat(shape = JsonFormat.Shape.STRING, pattern = "yyyy-MM-dd'T'HH:mm:ss")
        LocalDateTime dataElaboracao,
        TipoAvaliacao tipo,
        BigDecimal valorAvaliacao,
        Integer quantidadeQuestoesMultiplaEscolha,
        Integer quantidadeQuestoesAbertas,
        List<QuestaoAssociadaResponseDTO> questoes
) {
    public record QuestaoAssociadaResponseDTO(
            Long associacaoId,
            Integer ordem,
            Long questaoId,
            TipoQuestao tipo,
            NivelDificuldade nivelDificuldade,
            String descricao,
            List<String> opcoes,
            BigDecimal valorQuestao
    ) {
        public static QuestaoAssociadaResponseDTO fromEntity(AvaliacaoQuestao aq) {
            return new QuestaoAssociadaResponseDTO(
                    aq.getId(),
                    aq.getOrdem(),
                    aq.getQuestao().getId(),
                    aq.getQuestao().getTipo(),
                    aq.getQuestao().getNivelDificuldade(),
                    aq.getQuestao().getDescricao(),
                    aq.getQuestao().getOpcoes() == null ? List.of() : List.copyOf(aq.getQuestao().getOpcoes()),
                    aq.getValorQuestao()
            );
        }
    }

    public static AvaliacaoResponseDTO fromEntity(Avaliacao a) {
        List<QuestaoAssociadaResponseDTO> questoesList = a.getQuestoesAssociadas() == null ? List.of() :
                a.getQuestoesAssociadas().stream()
                        .map(QuestaoAssociadaResponseDTO::fromEntity)
                        .toList();

        return new AvaliacaoResponseDTO(
                a.getId(),
                a.getCurso().getId(),
                a.getCurso().getNome(),
                a.getDisciplina().getId(),
                a.getDisciplina().getNome(),
                a.getAutor().getId(),
                a.getAutor().getNome(),
                a.getSemestre(),
                a.getDocente(),
                a.getDataAvaliacao(),
                a.getDataElaboracao(),
                a.getTipo(),
                a.getValorAvaliacao(),
                a.getQuantidadeQuestoesMultiplaEscolha(),
                a.getQuantidadeQuestoesAbertas(),
                questoesList
        );
    }
}
