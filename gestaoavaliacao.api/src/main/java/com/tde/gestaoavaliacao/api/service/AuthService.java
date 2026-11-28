package com.tde.gestaoavaliacao.api.service;

import com.tde.gestaoavaliacao.api.dto.LoginRequestDTO;
import com.tde.gestaoavaliacao.api.dto.LoginResponseDTO;
import com.tde.gestaoavaliacao.api.model.User;
import com.tde.gestaoavaliacao.api.repository.UserRepository;
import com.tde.gestaoavaliacao.api.security.JwtService;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final AuthenticationManager authenticationManager;
    private final UserRepository userRepository;
    private final JwtService jwtService;

    public AuthService(AuthenticationManager authenticationManager,
                       UserRepository userRepository,
                       JwtService jwtService) {
        this.authenticationManager = authenticationManager;
        this.userRepository = userRepository;
        this.jwtService = jwtService;
    }

    @Transactional(readOnly = true)
    public LoginResponseDTO login(LoginRequestDTO dto) {
        String email = dto.email().trim().toLowerCase();
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new BadCredentialsException("Credenciais inválidas. Verifique seu e-mail e senha."));

        try {
            authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(email, dto.senha())
            );
        } catch (BadCredentialsException ex) {
            throw new BadCredentialsException("Credenciais inválidas. Verifique seu e-mail e senha.");
        }

        String token = jwtService.generateToken(user);
        return new LoginResponseDTO(token, user.getId(), user.getNome(), user.getEmail(), user.getTipo());
    }
}
