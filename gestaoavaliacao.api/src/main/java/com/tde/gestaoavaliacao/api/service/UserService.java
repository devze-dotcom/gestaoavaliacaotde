package com.tde.gestaoavaliacao.api.service;

import com.tde.gestaoavaliacao.api.dto.MessageResponseDTO;
import com.tde.gestaoavaliacao.api.dto.PageResponseDTO;
import com.tde.gestaoavaliacao.api.dto.RedefinirSenhaRequestDTO;
import com.tde.gestaoavaliacao.api.dto.UserCreateRequestDTO;
import com.tde.gestaoavaliacao.api.dto.UserResponseDTO;
import com.tde.gestaoavaliacao.api.dto.UserUpdateRequestDTO;
import com.tde.gestaoavaliacao.api.exception.BusinessException;
import com.tde.gestaoavaliacao.api.exception.ForbiddenException;
import com.tde.gestaoavaliacao.api.exception.ResourceNotFoundException;
import com.tde.gestaoavaliacao.api.model.Curso;
import com.tde.gestaoavaliacao.api.model.Disciplina;
import com.tde.gestaoavaliacao.api.model.User;
import com.tde.gestaoavaliacao.api.repository.AvaliacaoRepository;
import com.tde.gestaoavaliacao.api.repository.CursoRepository;
import com.tde.gestaoavaliacao.api.repository.DisciplinaRepository;
import com.tde.gestaoavaliacao.api.repository.QuestaoRepository;
import com.tde.gestaoavaliacao.api.repository.UserRepository;
import com.tde.gestaoavaliacao.api.security.SecurityUtils;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final CursoRepository cursoRepository;
    private final DisciplinaRepository disciplinaRepository;
    private final QuestaoRepository questaoRepository;
    private final AvaliacaoRepository avaliacaoRepository;
    private final PasswordEncoder passwordEncoder;
    private final SecurityUtils securityUtils;
    private final String defaultResetPassword;

    public UserService(UserRepository userRepository,
                       CursoRepository cursoRepository,
                       DisciplinaRepository disciplinaRepository,
                       QuestaoRepository questaoRepository,
                       AvaliacaoRepository avaliacaoRepository,
                       PasswordEncoder passwordEncoder,
                       SecurityUtils securityUtils,
                       @Value("${api.security.default-reset-password}") String defaultResetPassword) {
        this.userRepository = userRepository;
        this.cursoRepository = cursoRepository;
        this.disciplinaRepository = disciplinaRepository;
        this.questaoRepository = questaoRepository;
        this.avaliacaoRepository = avaliacaoRepository;
        this.passwordEncoder = passwordEncoder;
        this.securityUtils = securityUtils;
        this.defaultResetPassword = defaultResetPassword;
    }

    @Transactional(readOnly = true)
    public PageResponseDTO<UserResponseDTO> findAll(Pageable pageable) {
        User currentUser = securityUtils.getCurrentUser();
        if (!currentUser.isAdmin()) {
            throw new ForbiddenException("Apenas usuários com perfil ADMIN podem consultar a listagem geral de usuários.");
        }
        Page<User> page = userRepository.findAll(pageable);
        return PageResponseDTO.fromPage(page, UserResponseDTO::fromEntity);
    }

    @Transactional(readOnly = true)
    public UserResponseDTO findById(Long id) {
        User currentUser = securityUtils.getCurrentUser();
        if (!currentUser.isAdmin() && !currentUser.getId().equals(id)) {
            throw new ForbiddenException("Você só pode consultar suas próprias informações.");
        }
        User user = findEntityById(id);
        return UserResponseDTO.fromEntity(user);
    }

    @Transactional(readOnly = true)
    public UserResponseDTO getMe() {
        return UserResponseDTO.fromEntity(securityUtils.getCurrentUser());
    }

    @Transactional
    public UserResponseDTO create(UserCreateRequestDTO dto) {
        User currentUser = securityUtils.getCurrentUser();
        if (!currentUser.isAdmin()) {
            throw new ForbiddenException("Apenas usuários com perfil ADMIN podem cadastrar novos usuários.");
        }

        String emailNormalizado = dto.email().trim().toLowerCase();
        if (userRepository.existsByEmail(emailNormalizado)) {
            throw new BusinessException("Já existe um usuário cadastrado com o e-mail: " + emailNormalizado);
        }

        User user = new User();
        user.setNome(dto.nome().trim());
        user.setEmail(emailNormalizado);
        user.setSenha(passwordEncoder.encode(dto.senha()));
        user.setTipo(dto.tipo());

        if (dto.cursoIds() != null) {
            for (Long cursoId : dto.cursoIds()) {
                Curso curso = cursoRepository.findById(cursoId)
                        .orElseThrow(() -> new ResourceNotFoundException("Curso não encontrado com o ID: " + cursoId));
                user.getCursos().add(curso);
            }
        }

        if (dto.disciplinaIds() != null) {
            for (Long disciplinaId : dto.disciplinaIds()) {
                Disciplina disciplina = disciplinaRepository.findById(disciplinaId)
                        .orElseThrow(() -> new ResourceNotFoundException("Disciplina não encontrada com o ID: " + disciplinaId));
                user.getDisciplinas().add(disciplina);
                user.getCursos().add(disciplina.getCurso());
            }
        }

        return UserResponseDTO.fromEntity(userRepository.save(user));
    }

    @Transactional
    public UserResponseDTO updateOwnInfo(Long id, UserUpdateRequestDTO dto) {
        User currentUser = securityUtils.getCurrentUser();
        if (!currentUser.getId().equals(id)) {
            throw new ForbiddenException("Apenas o próprio usuário pode alterar suas próprias informações.");
        }

        User user = findEntityById(id);
        String emailNormalizado = dto.email().trim().toLowerCase();
        if (userRepository.existsByEmailAndIdNot(emailNormalizado, id)) {
            throw new BusinessException("Já existe outro usuário cadastrado com o e-mail: " + emailNormalizado);
        }

        user.setNome(dto.nome().trim());
        user.setEmail(emailNormalizado);
        return UserResponseDTO.fromEntity(userRepository.save(user));
    }

    @Transactional
    public MessageResponseDTO redefinirPropriaSenha(Long id, RedefinirSenhaRequestDTO dto) {
        User currentUser = securityUtils.getCurrentUser();
        if (!currentUser.getId().equals(id)) {
            throw new ForbiddenException("Apenas o próprio usuário pode redefinir sua própria senha.");
        }

        User user = findEntityById(id);
        if (!passwordEncoder.matches(dto.senhaAnterior(), user.getSenha())) {
            throw new BusinessException("A senha anterior informada está incorreta.");
        }

        user.setSenha(passwordEncoder.encode(dto.novaSenha()));
        userRepository.save(user);
        return new MessageResponseDTO("Senha redefinida com sucesso.");
    }

    @Transactional
    public MessageResponseDTO resetarSenhaOutroUsuario(Long id) {
        User currentUser = securityUtils.getCurrentUser();
        if (!currentUser.isAdmin()) {
            throw new ForbiddenException("Apenas um usuário ADMIN pode resetar a senha de outro usuário.");
        }
        if (currentUser.getId().equals(id)) {
            throw new BusinessException("O reset para senha padrão destina-se apenas a outro usuário. Utilize a redefinição de própria senha.");
        }

        User target = findEntityById(id);
        target.setSenha(passwordEncoder.encode(defaultResetPassword));
        userRepository.save(target);
        return new MessageResponseDTO("Senha do usuário '" + target.getEmail() + "' resetada para a senha padrão com sucesso.");
    }

    @Transactional
    public MessageResponseDTO delete(Long id) {
        User currentUser = securityUtils.getCurrentUser();
        if (!currentUser.isAdmin()) {
            throw new ForbiddenException("Apenas um usuário ADMIN pode remover outro usuário.");
        }
        if (currentUser.getId().equals(id)) {
            throw new BusinessException("Um usuário ADMIN não pode remover a si mesmo.");
        }

        User target = findEntityById(id);
        if (questaoRepository.existsByAutorId(id) || avaliacaoRepository.existsByAutorId(id)) {
            throw new BusinessException("Não é possível remover o usuário pois ele possui questões e/ou avaliações criadas no sistema.");
        }

        target.getCursos().clear();
        target.getDisciplinas().clear();
        userRepository.delete(target);
        return new MessageResponseDTO("Usuário com ID " + id + " removido com sucesso.");
    }

    @Transactional
    public UserResponseDTO associarCurso(Long userId, Long cursoId) {
        requireAdmin();
        User user = findEntityById(userId);
        Curso curso = cursoRepository.findById(cursoId)
                .orElseThrow(() -> new ResourceNotFoundException("Curso não encontrado com o ID: " + cursoId));
        user.getCursos().add(curso);
        return UserResponseDTO.fromEntity(userRepository.save(user));
    }

    @Transactional
    public UserResponseDTO desassociarCurso(Long userId, Long cursoId) {
        requireAdmin();
        User user = findEntityById(userId);
        Curso curso = cursoRepository.findById(cursoId)
                .orElseThrow(() -> new ResourceNotFoundException("Curso não encontrado com o ID: " + cursoId));
        user.getCursos().remove(curso);
        return UserResponseDTO.fromEntity(userRepository.save(user));
    }

    @Transactional
    public UserResponseDTO associarDisciplina(Long userId, Long disciplinaId) {
        requireAdmin();
        User user = findEntityById(userId);
        Disciplina disciplina = disciplinaRepository.findById(disciplinaId)
                .orElseThrow(() -> new ResourceNotFoundException("Disciplina não encontrada com o ID: " + disciplinaId));
        user.getDisciplinas().add(disciplina);
        user.getCursos().add(disciplina.getCurso());
        return UserResponseDTO.fromEntity(userRepository.save(user));
    }

    @Transactional
    public UserResponseDTO desassociarDisciplina(Long userId, Long disciplinaId) {
        requireAdmin();
        User user = findEntityById(userId);
        Disciplina disciplina = disciplinaRepository.findById(disciplinaId)
                .orElseThrow(() -> new ResourceNotFoundException("Disciplina não encontrada com o ID: " + disciplinaId));
        user.getDisciplinas().remove(disciplina);
        return UserResponseDTO.fromEntity(userRepository.save(user));
    }

    private void requireAdmin() {
        if (!securityUtils.getCurrentUser().isAdmin()) {
            throw new ForbiddenException("Operação permitida apenas para usuários com perfil ADMIN.");
        }
    }

    private User findEntityById(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Usuário não encontrado com o ID: " + id));
    }
}
