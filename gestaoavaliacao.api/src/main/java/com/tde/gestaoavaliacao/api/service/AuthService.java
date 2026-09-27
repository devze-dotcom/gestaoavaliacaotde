package com.tde.gestaoavaliacao.api.service;

import com.tde.gestaoavaliacao.api.dto.LoginRequestDTO;
import com.tde.gestaoavaliacao.api.dto.LoginResponseDTO;
import com.tde.gestaoavaliacao.api.exception.BusinessException;
import com.tde.gestaoavaliacao.api.model.User;
import com.tde.gestaoavaliacao.api.repository.UserRepository;
import com.tde.gestaoavaliacao.api.security.JwtService;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final AuthenticationManager authenticationManager;
    private final UserRepository userRepository;
    private final JwtService jwtService;
    private final PasswordEncoder passwordEncoder;

    public AuthService(AuthenticationManager authenticationManager,
                       UserRepository userRepository,
                       JwtService jwtService,
                       PasswordEncoder passwordEncoder) {
        this.authenticationManager = authenticationManager;
        this.userRepository = userRepository;
        this.jwtService = jwtService;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public LoginResponseDTO login(LoginRequestDTO dto) {
        User user = userRepository.findByEmail(dto.getEmail())
                .orElseThrow(() -> new BadCredentialsException("Credenciais inválidas. Verifique seu e-mail e senha."));

        if (user.getAtivo() != null && !user.getAtivo()) {
            throw new BusinessException("Utilizador inativo. Contacte o administrador.");
        }

        try {
            authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(dto.getEmail(), dto.getSenha())
            );
        } catch (BadCredentialsException ex) {
            throw new BadCredentialsException("Credenciais inválidas. Verifique seu e-mail e senha.");
        }

        // Se a senha armazenada ainda for em texto simples (ex: seed), atualiza para hash BCrypt
        if (user.getSenha() != null && !user.getSenha().startsWith("$2a$") && !user.getSenha().startsWith("$2b$") && !user.getSenha().startsWith("$2y$")) {
            user.setSenha(passwordEncoder.encode(dto.getSenha()));
            userRepository.save(user);
        }

        String token = jwtService.generateToken(user);

        return new LoginResponseDTO(
                token,
                user.getId(),
                user.getNome(),
                user.getEmail(),
                user.getTipo()
        );
    }
}
