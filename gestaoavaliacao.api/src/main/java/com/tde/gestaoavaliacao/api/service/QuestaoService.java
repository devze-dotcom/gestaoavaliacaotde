package com.tde.gestaoavaliacao.api.service;

import com.tde.gestaoavaliacao.api.dto.MessageResponseDTO;
import com.tde.gestaoavaliacao.api.dto.PageResponseDTO;
import com.tde.gestaoavaliacao.api.dto.QuestaoRequestDTO;
import com.tde.gestaoavaliacao.api.dto.QuestaoResponseDTO;
import com.tde.gestaoavaliacao.api.exception.BusinessException;
import com.tde.gestaoavaliacao.api.exception.ForbiddenException;
import com.tde.gestaoavaliacao.api.exception.ResourceNotFoundException;
import com.tde.gestaoavaliacao.api.model.Disciplina;
import com.tde.gestaoavaliacao.api.model.Questao;
import com.tde.gestaoavaliacao.api.model.TipoQuestao;
import com.tde.gestaoavaliacao.api.model.User;
import com.tde.gestaoavaliacao.api.repository.AvaliacaoQuestaoRepository;
import com.tde.gestaoavaliacao.api.repository.DisciplinaRepository;
import com.tde.gestaoavaliacao.api.repository.QuestaoRepository;
import com.tde.gestaoavaliacao.api.repository.UserRepository;
import com.tde.gestaoavaliacao.api.security.SecurityUtils;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

@Service
public class QuestaoService {

    private final QuestaoRepository questaoRepository;
    private final DisciplinaRepository disciplinaRepository;
    private final AvaliacaoQuestaoRepository avaliacaoQuestaoRepository;
    private final UserRepository userRepository;
    private final SecurityUtils securityUtils;

    public QuestaoService(QuestaoRepository questaoRepository,
                          DisciplinaRepository disciplinaRepository,
                          AvaliacaoQuestaoRepository avaliacaoQuestaoRepository,
                          UserRepository userRepository,
                          SecurityUtils securityUtils) {
        this.questaoRepository = questaoRepository;
        this.disciplinaRepository = disciplinaRepository;
        this.avaliacaoQuestaoRepository = avaliacaoQuestaoRepository;
        this.userRepository = userRepository;
        this.securityUtils = securityUtils;
    }

    @Transactional(readOnly = true)
    public PageResponseDTO<QuestaoResponseDTO> findByDisciplina(Long disciplinaId, Pageable pageable) {
        if (!disciplinaRepository.existsById(disciplinaId)) {
            throw new ResourceNotFoundException("Disciplina não encontrada com o ID: " + disciplinaId);
        }

        User currentUser = securityUtils.getCurrentUser();
        if (!currentUser.isAdmin() && !userRepository.existsByIdAndDisciplinasId(currentUser.getId(), disciplinaId)) {
            throw new ForbiddenException("Apenas usuários associados à disciplina solicitada podem consultar suas questões.");
        }

        Page<Questao> page = questaoRepository.findByDisciplinaId(disciplinaId, pageable);
        return PageResponseDTO.fromPage(page, QuestaoResponseDTO::fromEntity);
    }

    @Transactional(readOnly = true)
    public QuestaoResponseDTO findById(Long id) {
        Questao questao = findEntityById(id);
        User currentUser = securityUtils.getCurrentUser();
        if (!currentUser.isAdmin() && !userRepository.existsByIdAndDisciplinasId(currentUser.getId(), questao.getDisciplina().getId())) {
            throw new ForbiddenException("Você precisa estar associado à disciplina desta questão para visualizá-la.");
        }
        return QuestaoResponseDTO.fromEntity(questao);
    }

    @Transactional
    public QuestaoResponseDTO create(QuestaoRequestDTO dto) {
        User currentUser = securityUtils.getCurrentUser();
        if (!currentUser.isAutor()) {
            throw new ForbiddenException("Apenas usuários do tipo AUTOR podem cadastrar uma questão.");
        }

        Disciplina disciplina = disciplinaRepository.findById(dto.disciplinaId())
                .orElseThrow(() -> new ResourceNotFoundException("Disciplina não encontrada com o ID: " + dto.disciplinaId()));

        if (!userRepository.existsByIdAndDisciplinasId(currentUser.getId(), disciplina.getId())) {
            throw new ForbiddenException("O autor deve estar associado à disciplina para elaborar questões nela.");
        }

        Questao questao = new Questao();
        questao.setAutor(currentUser);
        aplicarDadosQuestao(questao, dto, disciplina);

        return QuestaoResponseDTO.fromEntity(questaoRepository.save(questao));
    }

    @Transactional
    public QuestaoResponseDTO update(Long id, QuestaoRequestDTO dto) {
        Questao questao = findEntityById(id);
        User currentUser = securityUtils.getCurrentUser();

        if (!currentUser.isAdmin() && !questao.getAutor().getId().equals(currentUser.getId())) {
            throw new ForbiddenException("Apenas o próprio autor da questão ou um usuário ADMIN podem alterar uma questão.");
        }

        Disciplina disciplina = disciplinaRepository.findById(dto.disciplinaId())
                .orElseThrow(() -> new ResourceNotFoundException("Disciplina não encontrada com o ID: " + dto.disciplinaId()));

        if (currentUser.isAutor() && !userRepository.existsByIdAndDisciplinasId(currentUser.getId(), disciplina.getId())) {
            throw new ForbiddenException("O autor deve estar associado à disciplina informada.");
        }

        if (avaliacaoQuestaoRepository.existsByQuestaoId(id)) {
            if (!questao.getDisciplina().getId().equals(disciplina.getId()) || questao.getTipo() != dto.tipo()) {
                throw new BusinessException("Não é permitido alterar o tipo ou a disciplina de uma questão já utilizada em uma avaliação.");
            }
        }

        aplicarDadosQuestao(questao, dto, disciplina);
        return QuestaoResponseDTO.fromEntity(questaoRepository.save(questao));
    }

    @Transactional
    public MessageResponseDTO delete(Long id) {
        Questao questao = findEntityById(id);
        User currentUser = securityUtils.getCurrentUser();

        if (!currentUser.isAdmin() && !questao.getAutor().getId().equals(currentUser.getId())) {
            throw new ForbiddenException("Apenas o próprio autor da questão ou um usuário ADMIN podem apagar uma questão.");
        }

        if (avaliacaoQuestaoRepository.existsByQuestaoId(id)) {
            throw new BusinessException("A questão não pode ser apagada pois já foi utilizada em pelo menos uma avaliação.");
        }

        questaoRepository.delete(questao);
        return new MessageResponseDTO("Questão com ID " + id + " removida com sucesso.");
    }

    private void aplicarDadosQuestao(Questao questao, QuestaoRequestDTO dto, Disciplina disciplina) {
        questao.setTipo(dto.tipo());
        questao.setNivelDificuldade(dto.nivelDificuldade());
        questao.setDescricao(dto.descricao().trim());
        questao.setDisciplina(disciplina);

        if (dto.tipo() == TipoQuestao.MULTIPLA_ESCOLHA) {
            if (dto.quantidadeOpcoes() == null || dto.quantidadeOpcoes() < 2) {
                throw new BusinessException("Questões de múltipla escolha devem informar quantidadeOpcoes >= 2.");
            }
            if (dto.opcoes() == null || dto.opcoes().size() != dto.quantidadeOpcoes()) {
                throw new BusinessException("A lista de opções deve conter exatamente a quantidade informada em quantidadeOpcoes (" + dto.quantidadeOpcoes() + ").");
            }

            List<String> opcoesLimpas = new ArrayList<>();
            for (String op : dto.opcoes()) {
                if (op == null || op.isBlank()) {
                    throw new BusinessException("Nenhuma opção de marcação pode estar em branco.");
                }
                opcoesLimpas.add(op.trim());
            }

            if (dto.opcaoCorreta() == null || dto.opcaoCorreta().isBlank()) {
                throw new BusinessException("Questões de múltipla escolha devem informar a opção correta (opcaoCorreta).");
            }

            String correta = dto.opcaoCorreta().trim();
            boolean correspondeTexto = opcoesLimpas.stream().anyMatch(o -> o.equalsIgnoreCase(correta));
            boolean correspondeLetra = false;
            if (correta.length() == 1) {
                char letra = Character.toUpperCase(correta.charAt(0));
                correspondeLetra = letra >= 'A' && (letra - 'A') < opcoesLimpas.size();
            }

            if (!correspondeTexto && !correspondeLetra) {
                throw new BusinessException("A opção correta deve corresponder a uma das opções informadas ou à sua letra (ex: A, B, C...).");
            }

            questao.setQuantidadeOpcoes(dto.quantidadeOpcoes());
            questao.getOpcoes().clear();
            questao.getOpcoes().addAll(opcoesLimpas);
            questao.setOpcaoCorreta(correta);
        } else {
            questao.setQuantidadeOpcoes(null);
            questao.getOpcoes().clear();
            questao.setOpcaoCorreta(null);
        }
    }

    private Questao findEntityById(Long id) {
        return questaoRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Questão não encontrada com o ID: " + id));
    }
}
