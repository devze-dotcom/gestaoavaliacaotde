package com.tde.gestaoavaliacao.api.service;

import com.tde.gestaoavaliacao.api.dto.CursoRequestDTO;
import com.tde.gestaoavaliacao.api.dto.CursoResponseDTO;
import com.tde.gestaoavaliacao.api.dto.MessageResponseDTO;
import com.tde.gestaoavaliacao.api.dto.PageResponseDTO;
import com.tde.gestaoavaliacao.api.exception.BusinessException;
import com.tde.gestaoavaliacao.api.exception.ForbiddenException;
import com.tde.gestaoavaliacao.api.exception.ResourceNotFoundException;
import com.tde.gestaoavaliacao.api.model.Curso;
import com.tde.gestaoavaliacao.api.repository.AvaliacaoRepository;
import com.tde.gestaoavaliacao.api.repository.CursoRepository;
import com.tde.gestaoavaliacao.api.repository.DisciplinaRepository;
import com.tde.gestaoavaliacao.api.repository.UserRepository;
import com.tde.gestaoavaliacao.api.security.SecurityUtils;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CursoService {

    private final CursoRepository cursoRepository;
    private final DisciplinaRepository disciplinaRepository;
    private final AvaliacaoRepository avaliacaoRepository;
    private final UserRepository userRepository;
    private final SecurityUtils securityUtils;

    public CursoService(CursoRepository cursoRepository,
                        DisciplinaRepository disciplinaRepository,
                        AvaliacaoRepository avaliacaoRepository,
                        UserRepository userRepository,
                        SecurityUtils securityUtils) {
        this.cursoRepository = cursoRepository;
        this.disciplinaRepository = disciplinaRepository;
        this.avaliacaoRepository = avaliacaoRepository;
        this.userRepository = userRepository;
        this.securityUtils = securityUtils;
    }

    @Transactional(readOnly = true)
    public PageResponseDTO<CursoResponseDTO> findAll(Pageable pageable) {
        Page<Curso> page = cursoRepository.findAll(pageable);
        return PageResponseDTO.fromPage(page, CursoResponseDTO::fromEntity);
    }

    @Transactional(readOnly = true)
    public CursoResponseDTO findById(Long id) {
        return CursoResponseDTO.fromEntity(findEntityById(id));
    }

    @Transactional
    public CursoResponseDTO create(CursoRequestDTO dto) {
        requireAdmin();
        String nome = dto.nome().trim();
        if (cursoRepository.existsByNomeIgnoreCase(nome)) {
            throw new BusinessException("Já existe um curso cadastrado com o nome: " + nome);
        }

        Curso curso = new Curso();
        curso.setNome(nome);
        curso.setDescricao(dto.descricao());
        curso.setFormatoAula(dto.formatoAula());

        return CursoResponseDTO.fromEntity(cursoRepository.save(curso));
    }

    @Transactional
    public CursoResponseDTO update(Long id, CursoRequestDTO dto) {
        requireAdmin();
        Curso curso = findEntityById(id);
        String nome = dto.nome().trim();
        if (cursoRepository.existsByNomeIgnoreCaseAndIdNot(nome, id)) {
            throw new BusinessException("Já existe outro curso cadastrado com o nome: " + nome);
        }

        curso.setNome(nome);
        curso.setDescricao(dto.descricao());
        curso.setFormatoAula(dto.formatoAula());

        return CursoResponseDTO.fromEntity(cursoRepository.save(curso));
    }

    @Transactional
    public MessageResponseDTO delete(Long id) {
        requireAdmin();
        Curso curso = findEntityById(id);

        if (disciplinaRepository.existsByCursoId(id)
                || avaliacaoRepository.existsByCursoId(id)
                || userRepository.existsByCursosId(id)) {
            throw new BusinessException("O curso não pode ser removido pois existem disciplinas, avaliações e/ou usuários associados a ele.");
        }

        cursoRepository.delete(curso);
        return new MessageResponseDTO("Curso com ID " + id + " removido com sucesso.");
    }

    private void requireAdmin() {
        if (!securityUtils.getCurrentUser().isAdmin()) {
            throw new ForbiddenException("Apenas usuários com perfil ADMIN podem criar, editar ou remover cursos.");
        }
    }

    private Curso findEntityById(Long id) {
        return cursoRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Curso não encontrado com o ID: " + id));
    }
}
