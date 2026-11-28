package com.tde.gestaoavaliacao.api.service;

import com.tde.gestaoavaliacao.api.dto.AssociarQuestoesRequestDTO;
import com.tde.gestaoavaliacao.api.dto.AvaliacaoRequestDTO;
import com.tde.gestaoavaliacao.api.dto.AvaliacaoResponseDTO;
import com.tde.gestaoavaliacao.api.dto.MessageResponseDTO;
import com.tde.gestaoavaliacao.api.dto.PageResponseDTO;
import com.tde.gestaoavaliacao.api.dto.QuestaoValorRequestDTO;
import com.tde.gestaoavaliacao.api.exception.BusinessException;
import com.tde.gestaoavaliacao.api.exception.ForbiddenException;
import com.tde.gestaoavaliacao.api.exception.ResourceNotFoundException;
import com.tde.gestaoavaliacao.api.model.Avaliacao;
import com.tde.gestaoavaliacao.api.model.AvaliacaoQuestao;
import com.tde.gestaoavaliacao.api.model.Curso;
import com.tde.gestaoavaliacao.api.model.Disciplina;
import com.tde.gestaoavaliacao.api.model.Questao;
import com.tde.gestaoavaliacao.api.model.Template;
import com.tde.gestaoavaliacao.api.model.TipoQuestao;
import com.tde.gestaoavaliacao.api.model.User;
import com.tde.gestaoavaliacao.api.repository.AvaliacaoQuestaoRepository;
import com.tde.gestaoavaliacao.api.repository.AvaliacaoRepository;
import com.tde.gestaoavaliacao.api.repository.CursoRepository;
import com.tde.gestaoavaliacao.api.repository.DisciplinaRepository;
import com.tde.gestaoavaliacao.api.repository.QuestaoRepository;
import com.tde.gestaoavaliacao.api.repository.UserRepository;
import com.tde.gestaoavaliacao.api.security.SecurityUtils;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Service
public class AvaliacaoService {

    private final AvaliacaoRepository avaliacaoRepository;
    private final AvaliacaoQuestaoRepository avaliacaoQuestaoRepository;
    private final CursoRepository cursoRepository;
    private final DisciplinaRepository disciplinaRepository;
    private final QuestaoRepository questaoRepository;
    private final UserRepository userRepository;
    private final TemplateService templateService;
    private final PdfGeneratorService pdfGeneratorService;
    private final SecurityUtils securityUtils;

    public AvaliacaoService(AvaliacaoRepository avaliacaoRepository,
                            AvaliacaoQuestaoRepository avaliacaoQuestaoRepository,
                            CursoRepository cursoRepository,
                            DisciplinaRepository disciplinaRepository,
                            QuestaoRepository questaoRepository,
                            UserRepository userRepository,
                            TemplateService templateService,
                            PdfGeneratorService pdfGeneratorService,
                            SecurityUtils securityUtils) {
        this.avaliacaoRepository = avaliacaoRepository;
        this.avaliacaoQuestaoRepository = avaliacaoQuestaoRepository;
        this.cursoRepository = cursoRepository;
        this.disciplinaRepository = disciplinaRepository;
        this.questaoRepository = questaoRepository;
        this.userRepository = userRepository;
        this.templateService = templateService;
        this.pdfGeneratorService = pdfGeneratorService;
        this.securityUtils = securityUtils;
    }

    @Transactional(readOnly = true)
    public PageResponseDTO<AvaliacaoResponseDTO> listarGeralAdmin(Pageable pageable) {
        User currentUser = securityUtils.getCurrentUser();
        if (!currentUser.isAdmin()) {
            throw new ForbiddenException("Apenas usuários com perfil ADMIN podem acessar a listagem geral de avaliações.");
        }
        Page<Avaliacao> page = avaliacaoRepository.findAll(pageable);
        return PageResponseDTO.fromPage(page, AvaliacaoResponseDTO::fromEntity);
    }

    @Transactional(readOnly = true)
    public PageResponseDTO<AvaliacaoResponseDTO> listarPorDisciplinaAdmin(Long disciplinaId, Pageable pageable) {
        User currentUser = securityUtils.getCurrentUser();
        if (!currentUser.isAdmin()) {
            throw new ForbiddenException("Apenas usuários com perfil ADMIN podem acessar a listagem geral de avaliações por disciplina.");
        }
        if (!disciplinaRepository.existsById(disciplinaId)) {
            throw new ResourceNotFoundException("Disciplina não encontrada com o ID: " + disciplinaId);
        }
        Page<Avaliacao> page = avaliacaoRepository.findByDisciplinaId(disciplinaId, pageable);
        return PageResponseDTO.fromPage(page, AvaliacaoResponseDTO::fromEntity);
    }

    @Transactional(readOnly = true)
    public PageResponseDTO<AvaliacaoResponseDTO> listarDoProprioAutor(Pageable pageable) {
        User currentUser = securityUtils.getCurrentUser();
        Page<Avaliacao> page = avaliacaoRepository.findByAutorId(currentUser.getId(), pageable);
        return PageResponseDTO.fromPage(page, AvaliacaoResponseDTO::fromEntity);
    }

    @Transactional(readOnly = true)
    public PageResponseDTO<AvaliacaoResponseDTO> listarPorAutorId(Long autorId, Pageable pageable) {
        User currentUser = securityUtils.getCurrentUser();
        if (!currentUser.getId().equals(autorId)) {
            throw new ForbiddenException("Você só pode consultar a listagem de avaliações das quais seja o próprio autor.");
        }
        Page<Avaliacao> page = avaliacaoRepository.findByAutorId(autorId, pageable);
        return PageResponseDTO.fromPage(page, AvaliacaoResponseDTO::fromEntity);
    }

    @Transactional(readOnly = true)
    public PageResponseDTO<AvaliacaoResponseDTO> listarPorDisciplinaDoProprioAutor(Long disciplinaId, Pageable pageable) {
        User currentUser = securityUtils.getCurrentUser();
        if (!disciplinaRepository.existsById(disciplinaId)) {
            throw new ResourceNotFoundException("Disciplina não encontrada com o ID: " + disciplinaId);
        }
        Page<Avaliacao> page = avaliacaoRepository.findByDisciplinaIdAndAutorId(disciplinaId, currentUser.getId(), pageable);
        return PageResponseDTO.fromPage(page, AvaliacaoResponseDTO::fromEntity);
    }

    @Transactional(readOnly = true)
    public AvaliacaoResponseDTO findById(Long id) {
        Avaliacao avaliacao = findEntityById(id);
        User currentUser = securityUtils.getCurrentUser();
        if (!currentUser.isAdmin() && !avaliacao.getAutor().getId().equals(currentUser.getId())) {
            throw new ForbiddenException("Apenas um usuário ADMIN ou o próprio autor da avaliação pode visualizá-la.");
        }
        return AvaliacaoResponseDTO.fromEntity(avaliacao);
    }

    @Transactional
    public AvaliacaoResponseDTO create(AvaliacaoRequestDTO dto) {
        User currentUser = securityUtils.getCurrentUser();
        if (!currentUser.isAutor()) {
            throw new ForbiddenException("Apenas usuários do tipo AUTOR podem elaborar uma avaliação.");
        }

        Curso curso = cursoRepository.findById(dto.cursoId())
                .orElseThrow(() -> new ResourceNotFoundException("Curso não encontrado com o ID: " + dto.cursoId()));

        Disciplina disciplina = disciplinaRepository.findById(dto.disciplinaId())
                .orElseThrow(() -> new ResourceNotFoundException("Disciplina não encontrada com o ID: " + dto.disciplinaId()));

        if (!disciplina.getCurso().getId().equals(curso.getId())) {
            throw new BusinessException("A disciplina informada não pertence ao curso selecionado.");
        }

        if (!userRepository.existsByIdAndDisciplinasId(currentUser.getId(), disciplina.getId())) {
            throw new ForbiddenException("O autor deve estar associado à disciplina para elaborar uma avaliação nela.");
        }

        validarQuantidadesQuestoes(dto);

        Avaliacao avaliacao = new Avaliacao();
        avaliacao.setAutor(currentUser);
        avaliacao.setCurso(curso);
        avaliacao.setDisciplina(disciplina);
        avaliacao.setSemestre(dto.semestre().trim());
        avaliacao.setDocente(dto.docente().trim());
        avaliacao.setDataAvaliacao(dto.dataAvaliacao());
        avaliacao.setDataElaboracao(dto.dataElaboracao() != null ? dto.dataElaboracao() : LocalDateTime.now());
        avaliacao.setTipo(dto.tipo());
        avaliacao.setValorAvaliacao(dto.valorAvaliacao());
        avaliacao.setQuantidadeQuestoesMultiplaEscolha(dto.quantidadeQuestoesMultiplaEscolha());
        avaliacao.setQuantidadeQuestoesAbertas(dto.quantidadeQuestoesAbertas());

        return AvaliacaoResponseDTO.fromEntity(avaliacaoRepository.save(avaliacao));
    }

    @Transactional
    public AvaliacaoResponseDTO update(Long id, AvaliacaoRequestDTO dto) {
        Avaliacao avaliacao = findEntityById(id);
        validarPermissaoAdminOuAutor(avaliacao);

        Curso curso = cursoRepository.findById(dto.cursoId())
                .orElseThrow(() -> new ResourceNotFoundException("Curso não encontrado com o ID: " + dto.cursoId()));

        Disciplina disciplina = disciplinaRepository.findById(dto.disciplinaId())
                .orElseThrow(() -> new ResourceNotFoundException("Disciplina não encontrada com o ID: " + dto.disciplinaId()));

        if (!disciplina.getCurso().getId().equals(curso.getId())) {
            throw new BusinessException("A disciplina informada não pertence ao curso selecionado.");
        }

        User currentUser = securityUtils.getCurrentUser();
        if (currentUser.isAutor() && !userRepository.existsByIdAndDisciplinasId(currentUser.getId(), disciplina.getId())) {
            throw new ForbiddenException("O autor deve estar associado à disciplina informada.");
        }

        validarQuantidadesQuestoes(dto);

        boolean mudouDisciplina = !avaliacao.getDisciplina().getId().equals(disciplina.getId());
        if (mudouDisciplina && !avaliacao.getQuestoesAssociadas().isEmpty()) {
            avaliacao.getQuestoesAssociadas().clear();
            avaliacaoRepository.flush();
        }

        avaliacao.setCurso(curso);
        avaliacao.setDisciplina(disciplina);
        avaliacao.setSemestre(dto.semestre().trim());
        avaliacao.setDocente(dto.docente().trim());
        avaliacao.setDataAvaliacao(dto.dataAvaliacao());
        if (dto.dataElaboracao() != null) {
            avaliacao.setDataElaboracao(dto.dataElaboracao());
        }
        avaliacao.setTipo(dto.tipo());
        avaliacao.setValorAvaliacao(dto.valorAvaliacao());
        avaliacao.setQuantidadeQuestoesMultiplaEscolha(dto.quantidadeQuestoesMultiplaEscolha());
        avaliacao.setQuantidadeQuestoesAbertas(dto.quantidadeQuestoesAbertas());

        return AvaliacaoResponseDTO.fromEntity(avaliacaoRepository.save(avaliacao));
    }

    @Transactional
    public MessageResponseDTO delete(Long id) {
        Avaliacao avaliacao = findEntityById(id);
        validarPermissaoAdminOuAutor(avaliacao);
        avaliacaoRepository.delete(avaliacao);
        return new MessageResponseDTO("Avaliação com ID " + id + " removida com sucesso.");
    }

    @Transactional
    public AvaliacaoResponseDTO associarTodasQuestoes(Long avaliacaoId, AssociarQuestoesRequestDTO dto) {
        Avaliacao avaliacao = findEntityById(avaliacaoId);
        validarPermissaoAdminOuAutor(avaliacao);

        List<QuestaoValorRequestDTO> itens = dto.questoes();
        Set<Long> idsUnicos = new HashSet<>();
        int countMultipla = 0;
        int countAberta = 0;
        BigDecimal somaValores = BigDecimal.ZERO;

        List<AvaliacaoQuestao> novasAssociacoes = new ArrayList<>();
        int ordem = 1;

        for (QuestaoValorRequestDTO item : itens) {
            if (!idsUnicos.add(item.questaoId())) {
                throw new BusinessException("A questão de ID " + item.questaoId() + " foi informada em duplicidade.");
            }
            Questao questao = questaoRepository.findById(item.questaoId())
                    .orElseThrow(() -> new ResourceNotFoundException("Questão não encontrada com o ID: " + item.questaoId()));

            if (!questao.getDisciplina().getId().equals(avaliacao.getDisciplina().getId())) {
                throw new BusinessException("A questão de ID " + questao.getId() + " não pertence à disciplina desta avaliação (" + avaliacao.getDisciplina().getNome() + ").");
            }

            if (questao.getTipo() == TipoQuestao.MULTIPLA_ESCOLHA) {
                countMultipla++;
            } else {
                countAberta++;
            }

            somaValores = somaValores.add(item.valorQuestao());
            novasAssociacoes.add(new AvaliacaoQuestao(avaliacao, questao, item.valorQuestao(), ordem++));
        }

        if (countMultipla != avaliacao.getQuantidadeQuestoesMultiplaEscolha()) {
            throw new BusinessException(String.format(
                    "A quantidade de questões de múltipla escolha associadas (%d) deve ser exatamente igual ao valor informado na avaliação (%d).",
                    countMultipla, avaliacao.getQuantidadeQuestoesMultiplaEscolha()
            ));
        }

        if (countAberta != avaliacao.getQuantidadeQuestoesAbertas()) {
            throw new BusinessException(String.format(
                    "A quantidade de questões abertas associadas (%d) deve ser exatamente igual ao valor informado na avaliação (%d).",
                    countAberta, avaliacao.getQuantidadeQuestoesAbertas()
            ));
        }

        if (somaValores.compareTo(avaliacao.getValorAvaliacao()) != 0) {
            throw new BusinessException(String.format(
                    "A soma dos valores das questões (%s) deve ser igual ao valor total da avaliação (%s).",
                    somaValores.toPlainString(), avaliacao.getValorAvaliacao().toPlainString()
            ));
        }

        avaliacao.getQuestoesAssociadas().clear();
        avaliacaoRepository.flush();
        avaliacao.getQuestoesAssociadas().addAll(novasAssociacoes);

        return AvaliacaoResponseDTO.fromEntity(avaliacaoRepository.save(avaliacao));
    }

    @Transactional
    public AvaliacaoResponseDTO associarPorTipo(Long avaliacaoId, TipoQuestao tipoAlvo, AssociarQuestoesRequestDTO dto) {
        Avaliacao avaliacao = findEntityById(avaliacaoId);
        validarPermissaoAdminOuAutor(avaliacao);

        int quantidadeEsperada = (tipoAlvo == TipoQuestao.MULTIPLA_ESCOLHA)
                ? avaliacao.getQuantidadeQuestoesMultiplaEscolha()
                : avaliacao.getQuantidadeQuestoesAbertas();

        List<QuestaoValorRequestDTO> itens = dto.questoes();
        if (itens.size() != quantidadeEsperada) {
            throw new BusinessException(String.format(
                    "A quantidade de questões do tipo %s (%d) deve ser exatamente igual ao valor configurado na avaliação (%d).",
                    tipoAlvo.getValor(), itens.size(), quantidadeEsperada
            ));
        }

        Set<Long> idsUnicos = new HashSet<>();
        List<AvaliacaoQuestao> mantidas = avaliacao.getQuestoesAssociadas().stream()
                .filter(aq -> aq.getQuestao().getTipo() != tipoAlvo)
                .toList();

        List<AvaliacaoQuestao> combinadas = new ArrayList<>();
        int ordem = 1;
        BigDecimal somaTotal = BigDecimal.ZERO;

        for (AvaliacaoQuestao existente : mantidas) {
            idsUnicos.add(existente.getQuestao().getId());
            somaTotal = somaTotal.add(existente.getValorQuestao());
            combinadas.add(new AvaliacaoQuestao(avaliacao, existente.getQuestao(), existente.getValorQuestao(), ordem++));
        }

        for (QuestaoValorRequestDTO item : itens) {
            if (!idsUnicos.add(item.questaoId())) {
                throw new BusinessException("A questão de ID " + item.questaoId() + " foi informada em duplicidade.");
            }
            Questao questao = questaoRepository.findById(item.questaoId())
                    .orElseThrow(() -> new ResourceNotFoundException("Questão não encontrada com o ID: " + item.questaoId()));

            if (questao.getTipo() != tipoAlvo) {
                throw new BusinessException("A questão de ID " + questao.getId() + " não é do tipo " + tipoAlvo.getValor() + ".");
            }
            if (!questao.getDisciplina().getId().equals(avaliacao.getDisciplina().getId())) {
                throw new BusinessException("A questão de ID " + questao.getId() + " não pertence à disciplina desta avaliação.");
            }

            somaTotal = somaTotal.add(item.valorQuestao());
            combinadas.add(new AvaliacaoQuestao(avaliacao, questao, item.valorQuestao(), ordem++));
        }

        int totalEsperadoGeral = avaliacao.getQuantidadeQuestoesMultiplaEscolha() + avaliacao.getQuantidadeQuestoesAbertas();
        if (combinadas.size() == totalEsperadoGeral && somaTotal.compareTo(avaliacao.getValorAvaliacao()) != 0) {
            throw new BusinessException(String.format(
                    "A soma dos valores de todas as questões associadas (%s) deve ser igual ao valor total da avaliação (%s).",
                    somaTotal.toPlainString(), avaliacao.getValorAvaliacao().toPlainString()
            ));
        }

        avaliacao.getQuestoesAssociadas().clear();
        avaliacaoRepository.flush();
        avaliacao.getQuestoesAssociadas().addAll(combinadas);

        return AvaliacaoResponseDTO.fromEntity(avaliacaoRepository.save(avaliacao));
    }

    @Transactional(readOnly = true)
    public byte[] gerarPdf(Long avaliacaoId, Long templateId) {
        Avaliacao avaliacao = findEntityById(avaliacaoId);
        User currentUser = securityUtils.getCurrentUser();

        if (!avaliacao.getAutor().getId().equals(currentUser.getId())) {
            throw new ForbiddenException("Apenas o próprio autor da avaliação pode gerar o PDF desta avaliação.");
        }

        Template template = templateService.findEntityById(templateId);

        long qtdMultipla = avaliacao.getQuestoesAssociadas().stream()
                .filter(aq -> aq.getQuestao().getTipo() == TipoQuestao.MULTIPLA_ESCOLHA)
                .count();
        long qtdAberta = avaliacao.getQuestoesAssociadas().stream()
                .filter(aq -> aq.getQuestao().getTipo() == TipoQuestao.ABERTA)
                .count();

        if (qtdMultipla != avaliacao.getQuantidadeQuestoesMultiplaEscolha()
                || qtdAberta != avaliacao.getQuantidadeQuestoesAbertas()) {
            throw new BusinessException("Para gerar o PDF, a avaliação deve possuir todas as questões abertas e de múltipla escolha devidamente associadas.");
        }

        return pdfGeneratorService.gerarPdfAvaliacao(avaliacao, template);
    }

    private void validarQuantidadesQuestoes(AvaliacaoRequestDTO dto) {
        if (dto.quantidadeQuestoesMultiplaEscolha() + dto.quantidadeQuestoesAbertas() <= 0) {
            throw new BusinessException("A avaliação deve possuir ao menos uma questão (múltipla escolha ou aberta).");
        }
    }

    private void validarPermissaoAdminOuAutor(Avaliacao avaliacao) {
        User currentUser = securityUtils.getCurrentUser();
        if (!currentUser.isAdmin() && !avaliacao.getAutor().getId().equals(currentUser.getId())) {
            throw new ForbiddenException("Apenas um usuário ADMIN ou o próprio autor da avaliação pode executar esta operação.");
        }
    }

    private Avaliacao findEntityById(Long id) {
        return avaliacaoRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Avaliação não encontrada com o ID: " + id));
    }
}
