package com.tde.gestaoavaliacao.api.config;

import com.tde.gestaoavaliacao.api.model.User;
import com.tde.gestaoavaliacao.api.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
@Profile("!test")
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public DataInitializer(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        if (!userRepository.existsByEmail("admin@projeto.com")) {
            User admin = new User(
                    null,
                    "ADMIN",
                    "Administrador",
                    passwordEncoder.encode("123456"),
                    "admin@projeto.com",
                    true
            );
            userRepository.save(admin);
        }
    }
}
