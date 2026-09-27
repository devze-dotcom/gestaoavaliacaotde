package com.tde.gestaoavaliacao.api.service;

import com.tde.gestaoavaliacao.api.dto.MessageResponseDTO;
import com.tde.gestaoavaliacao.api.dto.UserRequestDTO;
import com.tde.gestaoavaliacao.api.dto.UserResponseDTO;
import com.tde.gestaoavaliacao.api.dto.UserUpdateDTO;
import com.tde.gestaoavaliacao.api.exception.BusinessException;
import com.tde.gestaoavaliacao.api.exception.ResourceNotFoundException;
import com.tde.gestaoavaliacao.api.model.User;
import com.tde.gestaoavaliacao.api.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public UserService(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional(readOnly = true)
    public List<UserResponseDTO> findAll() {
        return userRepository.findAll().stream()
                .map(UserResponseDTO::new)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public UserResponseDTO findById(Long id) {
        User user = findEntityById(id);
        return new UserResponseDTO(user);
    }

    @Transactional
    public UserResponseDTO create(UserRequestDTO dto) {
        String emailNormalizado = dto.getEmail().trim().toLowerCase();
        if (userRepository.existsByEmail(emailNormalizado)) {
            throw new BusinessException("Já existe um utilizador registado com o e-mail: " + emailNormalizado);
        }

        User user = new User();
        user.setNome(dto.getNome().trim());
        user.setEmail(emailNormalizado);
        user.setTipo(dto.getTipo().trim().toUpperCase());
        user.setSenha(passwordEncoder.encode(dto.getSenha()));
        user.setAtivo(true);

        User savedUser = userRepository.save(user);
        return new UserResponseDTO(savedUser);
    }

    @Transactional
    public UserResponseDTO update(Long id, UserUpdateDTO dto) {
        User user = findEntityById(id);

        String emailNormalizado = dto.getEmail().trim().toLowerCase();
        if (userRepository.existsByEmailAndIdNot(emailNormalizado, id)) {
            throw new BusinessException("Já existe outro utilizador registado com o e-mail: " + emailNormalizado);
        }

        user.setNome(dto.getNome().trim());
        user.setEmail(emailNormalizado);
        user.setTipo(dto.getTipo().trim().toUpperCase());

        if (dto.getSenha() != null && !dto.getSenha().isBlank()) {
            user.setSenha(passwordEncoder.encode(dto.getSenha()));
        }

        if (dto.getAtivo() != null) {
            user.setAtivo(dto.getAtivo());
        }

        User updatedUser = userRepository.save(user);
        return new UserResponseDTO(updatedUser);
    }

    @Transactional
    public UserResponseDTO inactivate(Long id) {
        User user = findEntityById(id);
        user.setAtivo(false);
        User savedUser = userRepository.save(user);
        return new UserResponseDTO(savedUser);
    }

    @Transactional
    public MessageResponseDTO delete(Long id) {
        User user = findEntityById(id);
        userRepository.delete(user);
        return new MessageResponseDTO("Utilizador com ID " + id + " eliminado fisicamente da base de dados com sucesso.");
    }

    private User findEntityById(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Utilizador não encontrado com o ID: " + id));
    }
}
