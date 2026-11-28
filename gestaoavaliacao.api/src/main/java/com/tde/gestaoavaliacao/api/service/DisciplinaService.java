package com.tde.gestaoavaliacao.api.service;

import com.tde.gestaoavaliacao.api.dto.DisciplinaRequestDTO;
import com.tde.gestaoavaliacao.api.dto.DisciplinaResponseDTO;
import com.tde.gestaoavaliacao.api.dto.MessageResponseDTO;
import com.tde.gestaoavaliacao.api.dto.PageResponseDTO;
import com.tde.gestaoavaliacao.api.exception.BusinessException;
import com.tde.gestaoavaliacao.api.exception.ForbiddenException;
import com.tde.gestaoavaliacao.api.exception.ResourceNotFoundException;
import com.tde.gestaoavaliacao.api.model.Curso;
import com.tde.gestaoavaliacao.api.model.Disciplina;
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

@Service
public class DisciplinaService {

    private final DisciplinaRepository disciplinaRepository;
    private final CursoRepository cursoRepository;
    private final QuestaoRepository questaoRepository;
    private final AvaliacaoRepository avaliacaoRepository;
    private final UserRepository userRepository;
    private final SecurityUtils securityUtils;

    public DisciplinaService(DisciplinaRepository disciplinaRepository,
                             CursoRepository cursoRepository,
                             QuestaoRepository questaoRepository,
                             AvaliacaoRepository avaliacaoRepository,
                             UserRepository userRepository,
                             SecurityUtils securityUtils) {
        this.disciplinaRepository = disciplinaRepository;
        this.cursoRepository = cursoRepository;
        this.questaoRepository = questaoRepository;
        this.avaliacaoRepository = avaliacaoRepository;
        this.userRepository = userRepository;
        this.securityUtils = securityUtils;
    }

    @Transactional(readOnly = true)
    public PageResponseDTO<DisciplinaResponseDTO> findAll(Pageable pageable) {
        Page<Disciplina> page = disciplinaRepository.findAll(pageable);
        return PageResponseDTO.fromPage(page, DisciplinaResponseDTO::fromEntity);
    }

    @Transactional(readOnly = true)
    public PageResponseDTO<DisciplinaResponseDTO> findByCurso(Long cursoId, Pageable pageable) {
        if (!cursoRepository.existsById(cursoId)) {
            throw new ResourceNotFoundException("Curso não encontrado com o ID: " + cursoId);
        }
        Page<Disciplina> page = disciplinaRepository.findByCursoId(cursoId, pageable);
        return PageResponseDTO.fromPage(page, DisciplinaResponseDTO::fromEntity);
    }

    @Transactional(readOnly = true)
    public DisciplinaResponseDTO findById(Long id) {
        return DisciplinaResponseDTO.fromEntity(findEntityById(id));
    }

    @Transactional
    public DisciplinaResponseDTO create(DisciplinaRequestDTO dto) {
        requireAdmin();
        Curso curso = cursoRepository.findById(dto.cursoId())
                .orElseThrow(() -> new ResourceNotFoundException("Curso não encontrado com o ID: " + dto.cursoId()));

        String nome = dto.nome().trim();
        if (disciplinaRepository.existsByNomeIgnoreCaseAndCursoId(nome, curso.getId())) {
            throw new BusinessException("Já existe uma disciplina '" + nome + "' cadastrada neste curso.");
        }

        Disciplina disciplina = new Disciplina();
        disciplina.setNome(nome);
        disciplina.setDescricao(dto.descricao());
        disciplina.setCargaHoraria(dto.cargaHoraria());
        disciplina.setTurno(dto.turno());
        disciplina.setCurso(curso);

        return DisciplinaResponseDTO.fromEntity(disciplinaRepository.save(disciplina));
    }

    @Transactional
    public DisciplinaResponseDTO update(Long id, DisciplinaRequestDTO dto) {
        requireAdmin();
        Disciplina disciplina = findEntityById(id);
        Curso curso = cursoRepository.findById(dto.cursoId())
                .orElseThrow(() -> new ResourceNotFoundException("Curso não encontrado com o ID: " + dto.cursoId()));

        String nome = dto.nome().trim();
        if (disciplinaRepository.existsByNomeIgnoreCaseAndCursoIdAndIdNot(nome, curso.getId(), id)) {
            throw new BusinessException("Já existe outra disciplina '" + nome + "' cadastrada neste curso.");
        }

        disciplina.setNome(nome);
        disciplina.setDescricao(dto.descricao());
        disciplina.setCargaHoraria(dto.cargaHoraria());
        disciplina.setTurno(dto.turno());
        disciplina.setCurso(curso);

        return DisciplinaResponseDTO.fromEntity(disciplinaRepository.save(disciplina));
    }

    @Transactional
    public MessageResponseDTO delete(Long id) {
        requireAdmin();
        Disciplina disciplina = findEntityById(id);

        if (questaoRepository.existsByDisciplinaId(id)
                || avaliacaoRepository.existsByDisciplinaId(id)
                || userRepository.existsByDisciplinasId(id)) {
            throw new BusinessException("A disciplina não pode ser removida pois existem questões, avaliações e/ou usuários associados a ela.");
        }

        disciplinaRepository.delete(disciplina);
        return new MessageResponseDTO("Disciplina com ID " + id + " removida com sucesso.");
    }

    private void requireAdmin() {
        if (!securityUtils.getCurrentUser().isAdmin()) {
            throw new ForbiddenException("Apenas usuários com perfil ADMIN podem criar, editar ou remover disciplinas.");
        }
    }

    private Disciplina findEntityById(Long id) {
        return disciplinaRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Disciplina não encontrada com o ID: " + id));
    }
}
